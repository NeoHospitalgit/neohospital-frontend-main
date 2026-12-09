import React, { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet";
import { Link } from "react-router-dom";
import { FiSearch } from "react-icons/fi";
import "./MedicinePriceList.css";

const PAGE_SIZE = 10;
const API_BASE = process.env.REACT_APP_API_URL || "https://api.neohospital.com";

const formatPrice = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return "-";
  return `₹${num.toFixed(2)}`;
};

function MedicinePriceList() {
  const [medicines, setMedicines] = useState([]);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [sortBy, setSortBy] = useState("medicine_name");
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();

    const fetchMedicines = async () => {
      setLoading(true);
      setError("");

      try {
        const apiSortBy =
          sortBy === "brand_name"
            ? "brand_name"
            : sortBy === "ptr_price"
              ? "ptr_price"
              : sortBy === "ptc_price"
                ? "ptc_price"
                : "medicine_name";
        const params = new URLSearchParams({
          page: String(currentPage),
          limit: String(PAGE_SIZE),
          sortBy: apiSortBy,
          sortOrder: "asc",
        });
        if (debouncedQuery) params.set("search", debouncedQuery);

        const response = await fetch(`${API_BASE}/api/medicines?${params.toString()}`, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch medicines");
        }

        const normalized = (Array.isArray(data.medicines) ? data.medicines : []).map((medicine, index) => ({
          ...medicine,
          s_no: ((data.pagination?.page || currentPage) - 1) * PAGE_SIZE + index + 1,
          subgroup_name: medicine.dosage_form || "",
          item_name: medicine.medicine_name || medicine.brand_name || "",
          salt_name: medicine.generic_drug_name || "",
          selling_price: medicine.ptc_price,
        }));

        setMedicines(normalized);
        setTotal(data.pagination?.total || 0);
        setTotalPages(Math.max(data.pagination?.totalPages || 1, 1));
      } catch (fetchError) {
        if (fetchError.name !== "AbortError") {
          setMedicines([]);
          setTotal(0);
          setTotalPages(1);
          setError(fetchError.message || "Failed to load medicines.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchMedicines();
    return () => controller.abort();
  }, [currentPage, debouncedQuery, sortBy]);

  const startItem = total === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endItem = total === 0 ? 0 : Math.min((currentPage - 1) * PAGE_SIZE + medicines.length, total);

  const pageNumbers = useMemo(() => {
    const pages = [];
    const maxButtons = 5;
    let start = Math.max(1, currentPage - Math.floor(maxButtons / 2));
    let end = Math.min(totalPages, start + maxButtons - 1);
    if (end - start + 1 < maxButtons) {
      start = Math.max(1, end - maxButtons + 1);
    }
    for (let i = start; i <= end; i += 1) pages.push(i);
    return pages;
  }, [currentPage, totalPages]);

  return (
    <>
      <Helmet>
        <title>Medicine Price List | Neo Hospital</title>
        <meta
          name="description"
          content="View Neo Hospital pharmacy medicine prices including manufacturer, brand, generic drug name, PTR and PTC."
        />
      </Helmet>
      <section className="medicine-price-page">
        <div className="medicine-price-shell">
          <div className="medicine-price-header">
            <div>
              <p className="medicine-price-eyebrow">Pharmacy Information</p>
              <h1 className="medicine-price-title">Medicine Price List</h1>
              <p className="medicine-price-subtitle">
                Search and view medicine pricing details as per hospital pharmacy display requirements.
              </p>
            </div>
            <div className="medicine-price-count" aria-live="polite">
              {total} Medicines
            </div>
          </div>

          <div className="medicine-price-controls">
            <label className="medicine-price-search" htmlFor="medicine-search">
              <FiSearch aria-hidden="true" />
              <input
                id="medicine-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by item name, subgroup or salt name..."
                aria-label="Search by item name, subgroup or salt name"
              />
            </label>
            <label className="medicine-price-sort" htmlFor="medicine-sort">
              <span className="medicine-price-sort-label">Sort:</span>
              <select
                id="medicine-sort"
                value={sortBy}
                onChange={(event) => {
                  setSortBy(event.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Sort medicines"
              >
                <option value="medicine_name">Medicine name</option>
                <option value="brand_name">Sub-group name</option>
                <option value="ptr_price">PTR (Low to High)</option>
                <option value="ptc_price">PTC (Low to High)</option>
              </select>
            </label>
          </div>

          <div className="medicine-price-note" role="note">
            <strong>PTR (Price to Retail):</strong> Price at which the hospital pharmacy purchases medicines from the
            Manufacturer/Marketer. <strong>PTC (Price to Consumer):</strong> Price fixed by the hospital pharmacy for
            selling medicines to patients.
          </div>

          <div className="medicine-table-wrap">
            <table className="medicine-table">
              <thead>
                <tr>
                  <th>S.No.</th>
                  <th>Sub-Group</th>
                  <th>Item Name</th>
                  <th>Manufacturer</th>
                  <th>Salt Name</th>
                  <th>Unit Price</th>
                  <th>Selling Price</th>
                  <th className="medicine-table-action-col">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="8" className="medicine-table-empty">
                      Loading medicines...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan="8" className="medicine-table-empty">
                      {error}
                    </td>
                  </tr>
                ) : medicines.length > 0 ? (
                  medicines.map((medicine) => (
                    <tr key={medicine._id || medicine.id}>
                      <td data-label="S.No.">{medicine.s_no}</td>
                      <td data-label="Sub-Group">{medicine.subgroup_name}</td>
                      <td data-label="Item Name">
                        <div className="medicine-table-name">
                          {medicine.item_name}
                        </div>
                      </td>
                      <td data-label="Manufacturer">{medicine.manufacturer_name || "-"}</td>
                      <td data-label="Salt Name">{medicine.salt_name || "-"}</td>
                      <td data-label="Unit Price">{formatPrice(medicine.ptr_price)}</td>
                      <td data-label="Selling Price">{formatPrice(medicine.selling_price ?? medicine.ptc_price)}</td>
                      <td data-label="Action" className="medicine-table-action-col">
                        <Link
                          className="medicine-table-link"
                          to={`/medicine-price-list/${medicine.slug || medicine._id}`}
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" className="medicine-table-empty">
                      {debouncedQuery
                        ? `No medicines found for "${debouncedQuery}".`
                        : "No medicines are currently available."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="medicine-pagination" aria-label="Medicine table pagination">
            <p className="medicine-pagination-info">
              Showing {startItem}-{endItem} of {total}
            </p>
            <div className="medicine-pagination-controls">
              <button
                type="button"
                className="medicine-pagination-btn"
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={currentPage === 1 || loading}
              >
                Previous
              </button>
              {pageNumbers.map((pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  className={`medicine-pagination-btn${currentPage === pageNumber ? " is-active" : ""}`}
                  onClick={() => setCurrentPage(pageNumber)}
                  aria-current={currentPage === pageNumber ? "page" : undefined}
                  disabled={loading}
                >
                  {pageNumber}
                </button>
              ))}
              <button
                type="button"
                className="medicine-pagination-btn"
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                disabled={currentPage === totalPages || loading}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export default MedicinePriceList;
