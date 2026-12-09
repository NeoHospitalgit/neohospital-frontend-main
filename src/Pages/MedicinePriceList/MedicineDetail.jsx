import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { Link, useParams } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import NotFound from "../NotFound";
import { staticMedicines } from "../../Data/staticMedicines";
import "./MedicineDetail.css";

const API_BASE = process.env.REACT_APP_API_URL || "https://api.neohospital.com";

const formatPrice = (value) => {
  if (value === null || value === undefined || value === "") return "-";
  const num = Number(value);
  if (!Number.isFinite(num)) return "-";
  return `₹${num.toFixed(2)}`;
};

function MedicineDetail() {
  const { slug } = useParams();
  const [medicine, setMedicine] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const fetchMedicine = async () => {
      const staticMedicine = staticMedicines.find(
        (item) =>
          item._id === decodeURIComponent(slug) ||
          item._id === slug ||
          `${item.item_name}-${item.subgroup_name}`
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "") === slug
      );
      if (staticMedicine) {
        setMedicine({
          medicine_name: staticMedicine.item_name,
          brand_name: staticMedicine.item_name,
          generic_drug_name: staticMedicine.salt_name,
          manufacturer_name: staticMedicine.manufacturer_name || "",
          strength: "",
          dosage_form: staticMedicine.subgroup_name,
          pack_size: "",
          ptr_price: staticMedicine.ptr_price,
          ptc_price: staticMedicine.selling_price ?? staticMedicine.ptc_price,
          description: "",
        });
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setError("");
        setNotFound(false);

        const response = await fetch(`${API_BASE}/api/medicines/${encodeURIComponent(slug)}`);
        const data = await response.json().catch(() => ({}));

        if (response.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch medicine details");
        }

        if (!cancelled) {
          setMedicine(data.medicine || null);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Medicine detail fetch error:", err);
          setError(err.message || "Failed to load medicine details. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (slug) {
      fetchMedicine();
    } else {
      setNotFound(true);
      setLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <section className="medicine-detail-page">
        <div className="medicine-detail-shell">
          <div className="medicine-detail-state" aria-live="polite">
            Loading medicine details...
          </div>
        </div>
      </section>
    );
  }

  if (notFound) return <NotFound />;

  if (error) {
    return (
      <section className="medicine-detail-page">
        <div className="medicine-detail-shell">
          <Link to="/medicine-price-list" className="medicine-detail-back">
            <FiArrowLeft aria-hidden="true" />
            <span>Back to Medicine List</span>
          </Link>
          <div className="medicine-detail-state medicine-detail-state-error" role="alert">
            <p>{error}</p>
            <button type="button" className="medicine-detail-retry" onClick={() => window.location.reload()}>
              Retry
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!medicine) return <NotFound />;

  const detailRows = [
    { label: "Manufacturer Name", value: medicine.manufacturer_name },
    { label: "Brand Name", value: medicine.brand_name },
    { label: "Generic Drug Name", value: medicine.generic_drug_name },
    { label: "Strength", value: medicine.strength },
    { label: "Dosage Form", value: medicine.dosage_form },
    { label: "Pack Information", value: medicine.pack_size },
    { label: "PTR (Price to Retail - Hospital)", value: formatPrice(medicine.ptr_price) },
    { label: "PTC (Price to Consumer)", value: formatPrice(medicine.ptc_price), accent: true },
  ];

  if (medicine.description) {
    detailRows.push({ label: "Description", value: medicine.description });
  }

  return (
    <>
      <Helmet>
        <title>{`${medicine.brand_name || medicine.medicine_name} | Medicine Price | Neo Hospital`}</title>
        <meta
          name="description"
          content={`View medicine details for ${medicine.brand_name || medicine.medicine_name}, including manufacturer, generic drug name, PTR and PTC.`}
        />
      </Helmet>
      <section className="medicine-detail-page">
        <div className="medicine-detail-shell">
          <Link to="/medicine-price-list" className="medicine-detail-back">
            <FiArrowLeft aria-hidden="true" />
            <span>Back to Medicine List</span>
          </Link>
          <div className="medicine-detail-card">
            <p className="medicine-detail-eyebrow">Medicine Details</p>
            <h1 className="medicine-detail-title">{medicine.medicine_name}</h1>
            <p className="medicine-detail-subtitle">
              {medicine.generic_drug_name} · {medicine.brand_name}
            </p>
            <div className="medicine-detail-note" role="note">
              PTR (Price to Retail): Price at which the hospital pharmacy purchases medicines from the
              Manufacturer/Marketer. PTC (Price to Consumer): Price fixed by the hospital pharmacy for selling medicines to
              patients.
            </div>
            <dl className="medicine-detail-grid">
              {detailRows.map((row) => (
                <div key={row.label} className={`medicine-detail-row${row.accent ? " is-accent" : ""}`}>
                  <dt>{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </>
  );
}

export default MedicineDetail;
