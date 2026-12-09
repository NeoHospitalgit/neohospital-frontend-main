import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { Link, useParams } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import NotFound from "../NotFound";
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
    { label: "Drug Name", value: medicine.drug_name },
    { label: "Manufacturer Name", value: medicine.manufacturer_name },
    { label: "Generic Name", value: medicine.generic_name },
    { label: "Unit Price", value: formatPrice(medicine.unit_price) },
    { label: "Selling Price", value: formatPrice(medicine.selling_price), accent: true },
  ];

  return (
    <>
      <Helmet>
        <title>{`${medicine.drug_name} | Medicine Price | Neo Hospital`}</title>
        <meta
          name="description"
          content={`View medicine details for ${medicine.drug_name}, including manufacturer, generic name and prices.`}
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
            <h1 className="medicine-detail-title">{medicine.drug_name}</h1>
            <p className="medicine-detail-subtitle">
              {medicine.generic_name || "Generic name not provided"}
            </p>
            <dl className="medicine-detail-grid">
              {detailRows.map((row) => (
                <div key={row.label} className={`medicine-detail-row${row.accent ? " is-accent" : ""}`}>
                  <dt>{row.label}</dt>
                  <dd>{row.value || "-"}</dd>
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
