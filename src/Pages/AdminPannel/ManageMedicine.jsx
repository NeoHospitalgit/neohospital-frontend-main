import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import List from "./List";
import TopBarAdmin from "./TopBarAdmin";
import { useAuth } from "../../store/auth";

const PAGE_LIMIT = 10;

function ManageMedicine() {
  const { API, authorizationToken } = useAuth();
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [page, setPage] = useState(1);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef(null);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: PAGE_LIMIT, totalPages: 1 });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchMedicines = useCallback(async () => {
    if (!authorizationToken) return;
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_LIMIT),
        sortBy,
        sortOrder,
      });
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (statusFilter !== "all") params.set("status", statusFilter);

      const response = await fetch(`${API}/api/adminv14/view-medicines?${params.toString()}`, {
        method: "GET",
        headers: {
          Authorization: authorizationToken,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        setMedicines(Array.isArray(data.medicines) ? data.medicines : []);
        setPagination(data.pagination || { total: 0, page: 1, limit: PAGE_LIMIT, totalPages: 1 });
      } else if (response.status === 401) {
        toast.error("Session expired. Please login again.");
        setMedicines([]);
      } else {
        setMedicines([]);
        setPagination({ total: 0, page: 1, limit: PAGE_LIMIT, totalPages: 1 });
        if (response.status !== 404) {
          toast.error(data?.message || "Failed to fetch medicines");
        }
      }
    } catch (error) {
      console.error("Fetch medicines error:", error);
      toast.error("Failed to fetch medicines");
      setMedicines([]);
    } finally {
      setLoading(false);
    }
  }, [API, authorizationToken, page, debouncedSearch, statusFilter, sortBy, sortOrder]);

  useEffect(() => {
    fetchMedicines();
  }, [fetchMedicines]);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this medicine? This action cannot be undone.")) return;
    try {
      const response = await fetch(`${API}/api/adminv14/medicines/${id}`, {
        method: "DELETE",
        headers: { Authorization: authorizationToken },
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        toast.success(data?.message || "Medicine deleted successfully");
        fetchMedicines();
      } else {
        toast.error(data?.message || "Failed to delete medicine");
      }
    } catch (error) {
      console.error("Delete medicine error:", error);
      toast.error("Failed to delete medicine");
    }
  };

  const handleStatusToggle = async (medicine) => {
    const nextStatus = medicine.status === "active" ? "inactive" : "active";
    try {
      const response = await fetch(`${API}/api/adminv14/medicines/${medicine._id}/status`, {
        method: "PATCH",
        headers: {
          Authorization: authorizationToken,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        toast.success(data?.message || "Medicine status updated");
        fetchMedicines();
      } else {
        toast.error(data?.message || "Failed to update status");
      }
    } catch (error) {
      console.error("Update status error:", error);
      toast.error("Failed to update status");
    }
  };

  const handleCsvImport = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Please select a CSV file");
      return;
    }

    try {
      setImporting(true);
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API}/api/adminv14/medicines/import-csv`, {
        method: "POST",
        headers: { Authorization: authorizationToken },
        body: formData,
      });
      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        toast.success(data.message || "CSV imported successfully");
        if (Array.isArray(data.invalid) && data.invalid.length > 0) {
          toast.warn(`${data.invalid.length} rows were invalid`);
        }
        setPage(1);
        fetchMedicines();
      } else {
        toast.error(data?.message || "Failed to import CSV");
      }
    } catch (error) {
      console.error("CSV import error:", error);
      toast.error("Failed to import CSV");
    } finally {
      setImporting(false);
    }
  };

  const downloadCsvTemplate = () => {
    const headers = [
      "manufacturer_name",
      "brand_name",
      "generic_drug_name",
      "medicine_name",
      "strength",
      "dosage_form",
      "pack_size",
      "ptr_price",
      "ptc_price",
      "description",
      "status",
    ];
    const csv = `${headers.join(",")}\n`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "medicine-import-template.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const totalPages = Math.max(pagination.totalPages || 1, 1);

  return (
    <>
      <TopBarAdmin />
      <main>
        <div className="container-fluid">
          <div className="row">
            <div className="col-md-3 adminleft">
              <List />
            </div>
            <div className="col-md-9 adminright">
              <div className="addblog">
                <div className="addblogform">
                  <h2>
                    Medicine Price List Management
                    <Link to="/add-medicine" className="btn btn-light ss">
                      Add Medicine
                    </Link>
                  </h2>

                  <div className="d-flex flex-wrap gap-2 mb-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleCsvImport}
                      hidden
                    />
                    <button
                      type="button"
                      className="btn btn-success"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={importing}
                    >
                      {importing ? "Importing..." : "Import CSV"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-light"
                      onClick={downloadCsvTemplate}
                    >
                      Download CSV Template
                    </button>
                  </div>

                  <div className="row g-2 mb-3">
                    <div className="col-md-4">
                      <input
                        type="search"
                        className="form-control"
                        placeholder="Search medicine, brand, generic, manufacturer..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        aria-label="Search medicines"
                      />
                    </div>
                    <div className="col-md-2">
                      <select className="form-control" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                        <option value="all">All Status</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                    <div className="col-md-3">
                      <select className="form-control" value={sortBy} onChange={(e) => { setSortBy(e.target.value); setPage(1); }}>
                        <option value="createdAt">Sort: Created Date</option>
                        <option value="medicine_name">Sort: Medicine Name</option>
                        <option value="brand_name">Sort: Brand Name</option>
                        <option value="manufacturer_name">Sort: Manufacturer</option>
                        <option value="generic_drug_name">Sort: Generic Name</option>
                        <option value="ptr_price">Sort: PTR Price</option>
                        <option value="ptc_price">Sort: PTC Price</option>
                        <option value="status">Sort: Status</option>
                      </select>
                    </div>
                    <div className="col-md-2">
                      <select className="form-control" value={sortOrder} onChange={(e) => { setSortOrder(e.target.value); setPage(1); }}>
                        <option value="desc">Descending</option>
                        <option value="asc">Ascending</option>
                      </select>
                    </div>
                    <div className="col-md-1 d-flex align-items-center">
                      <span className="text-muted small">{pagination.total} total</span>
                    </div>
                  </div>

                  {loading ? (
                    <p className="text-center py-4">Loading medicines...</p>
                  ) : medicines.length > 0 ? (
                    <>
                      <div className="table-responsive">
                        <table className="table table-dark">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Medicine Name</th>
                              <th>Brand Name</th>
                              <th>Manufacturer</th>
                              <th>Generic Name</th>
                              <th>PTR</th>
                              <th>PTC</th>
                              <th>Status</th>
                              <th>Created</th>
                              <th>Update</th>
                              <th>Delete</th>
                            </tr>
                          </thead>
                          <tbody>
                            {medicines.map((medicine, index) => (
                              <tr key={medicine._id}>
                                <td className="ptd">{(page - 1) * PAGE_LIMIT + index + 1}</td>
                                <td className="ptd">{medicine.medicine_name}</td>
                                <td className="ptd">{medicine.brand_name}</td>
                                <td className="ptd">{medicine.manufacturer_name}</td>
                                <td className="ptd">{medicine.generic_drug_name}</td>
                                <td className="ptd">₹{Number(medicine.ptr_price).toFixed(2)}</td>
                                <td className="ptd">₹{Number(medicine.ptc_price).toFixed(2)}</td>
                                <td className="ptd">
                                  <button
                                    type="button"
                                    className={`btn btn-sm ${medicine.status === "active" ? "btn-success" : "btn-secondary"}`}
                                    onClick={() => handleStatusToggle(medicine)}
                                  >
                                    {medicine.status === "active" ? "Active" : "Inactive"}
                                  </button>
                                </td>
                                <td className="ptd">
                                  {medicine.createdAt ? new Date(medicine.createdAt).toLocaleDateString() : "-"}
                                </td>
                                <td className="updatebtn pbtn">
                                  <Link to={`/add-medicine/${medicine._id}`}>
                                    <i className="fa fa-edit text-light"></i>
                                  </Link>
                                </td>
                                <td className="deletebtn pbtn">
                                  <button className="btn" onClick={() => handleDelete(medicine._id)}>
                                    Delete
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="d-flex justify-content-between align-items-center mt-3">
                        <span className="text-muted small">
                          Page {pagination.page} of {totalPages}
                        </span>
                        <div className="d-flex gap-2">
                          <button
                            type="button"
                            className="btn btn-outline-light btn-sm"
                            disabled={page <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                          >
                            Previous
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-light btn-sm"
                            disabled={page >= totalPages}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <h3 className="text-danger text-center py-5">No medicines found</h3>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

export default ManageMedicine;
