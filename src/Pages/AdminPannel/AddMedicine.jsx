import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import List from "./List";
import TopBarAdmin from "./TopBarAdmin";
import { useAuth } from "../../store/auth";

const initialForm = {
  manufacturer_name: "",
  brand_name: "",
  generic_drug_name: "",
  medicine_name: "",
  strength: "",
  dosage_form: "",
  pack_size: "",
  ptr_price: "",
  ptc_price: "",
  description: "",
  status: "active",
};

function AddMedicine() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { API, authorizationToken } = useAuth();
  const [formData, setFormData] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(Boolean(id));

  useEffect(() => {
    const fetchMedicine = async () => {
      if (!id || !authorizationToken) return;
      try {
        setFetching(true);
        const response = await fetch(`${API}/api/adminv14/medicines/${id}`, {
          method: "GET",
          headers: { Authorization: authorizationToken },
        });
        const data = await response.json().catch(() => ({}));
        if (response.ok && data.medicine) {
          const m = data.medicine;
          setFormData({
            manufacturer_name: m.manufacturer_name || "",
            brand_name: m.brand_name || "",
            generic_drug_name: m.generic_drug_name || "",
            medicine_name: m.medicine_name || "",
            strength: m.strength || "",
            dosage_form: m.dosage_form || "",
            pack_size: m.pack_size || "",
            ptr_price: m.ptr_price ?? "",
            ptc_price: m.ptc_price ?? "",
            description: m.description || "",
            status: m.status === "inactive" ? "inactive" : "active",
          });
        } else {
          toast.error(data?.message || "Failed to fetch medicine");
          navigate("/manage-medicine");
        }
      } catch (error) {
        console.error("Fetch medicine error:", error);
        toast.error("Failed to fetch medicine");
        navigate("/manage-medicine");
      } finally {
        setFetching(false);
      }
    };
    fetchMedicine();
  }, [id, API, authorizationToken, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!authorizationToken) {
      toast.error("Please login again.");
      return;
    }

    const payload = {
      ...formData,
      ptr_price: formData.ptr_price === "" ? "" : Number(formData.ptr_price),
      ptc_price: formData.ptc_price === "" ? "" : Number(formData.ptc_price),
    };

    try {
      setLoading(true);
      const url = id
        ? `${API}/api/adminv14/medicines/${id}`
        : `${API}/api/adminv14/medicines`;
      const method = id ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          Authorization: authorizationToken,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        toast.success(data?.message || (id ? "Medicine updated successfully" : "Medicine added successfully"));
        navigate("/manage-medicine");
      } else {
        const errMsg = Array.isArray(data?.errors) ? data.errors.join(", ") : data?.message;
        toast.error(errMsg || "Failed to save medicine");
      }
    } catch (error) {
      console.error("Save medicine error:", error);
      toast.error("Failed to save medicine");
    } finally {
      setLoading(false);
    }
  };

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
                    {id ? "Edit Medicine" : "Add Medicine"}
                    <Link to="/manage-medicine" className="btn btn-light ss">
                      View Medicines
                    </Link>
                  </h2>

                  {fetching ? (
                    <p className="text-center py-4">Loading medicine details...</p>
                  ) : (
                    <form onSubmit={handleSubmit}>
                      <div className="row mt-4">
                        <div className="col-md-6">
                          <label htmlFor="manufacturer_name" className="form-label">Manufacturer Name</label>
                          <input id="manufacturer_name" name="manufacturer_name" className="form-control" value={formData.manufacturer_name} onChange={handleChange} required />
                        </div>
                        <div className="col-md-6">
                          <label htmlFor="brand_name" className="form-label">Brand Name</label>
                          <input id="brand_name" name="brand_name" className="form-control" value={formData.brand_name} onChange={handleChange} required />
                        </div>
                      </div>

                      <div className="row mt-4">
                        <div className="col-md-6">
                          <label htmlFor="generic_drug_name" className="form-label">Generic Drug Name</label>
                          <input id="generic_drug_name" name="generic_drug_name" className="form-control" value={formData.generic_drug_name} onChange={handleChange} required />
                        </div>
                        <div className="col-md-6">
                          <label htmlFor="medicine_name" className="form-label">Medicine Name</label>
                          <input id="medicine_name" name="medicine_name" className="form-control" value={formData.medicine_name} onChange={handleChange} required />
                        </div>
                      </div>

                      <div className="row mt-4">
                        <div className="col-md-4">
                          <label htmlFor="strength" className="form-label">Strength</label>
                          <input id="strength" name="strength" className="form-control" value={formData.strength} onChange={handleChange} required placeholder="e.g. 500 mg" />
                        </div>
                        <div className="col-md-4">
                          <label htmlFor="dosage_form" className="form-label">Dosage Form</label>
                          <input id="dosage_form" name="dosage_form" className="form-control" value={formData.dosage_form} onChange={handleChange} required placeholder="e.g. Tablet, Capsule" />
                        </div>
                        <div className="col-md-4">
                          <label htmlFor="pack_size" className="form-label">Pack Size</label>
                          <input id="pack_size" name="pack_size" className="form-control" value={formData.pack_size} onChange={handleChange} required placeholder="e.g. 10 Tablets" />
                        </div>
                      </div>

                      <div className="row mt-4">
                        <div className="col-md-4">
                          <label htmlFor="ptr_price" className="form-label">PTR Price (Price to Retail)</label>
                          <input id="ptr_price" name="ptr_price" type="number" min="0" step="0.01" className="form-control" value={formData.ptr_price} onChange={handleChange} required />
                        </div>
                        <div className="col-md-4">
                          <label htmlFor="ptc_price" className="form-label">PTC Price (Price to Consumer)</label>
                          <input id="ptc_price" name="ptc_price" type="number" min="0" step="0.01" className="form-control" value={formData.ptc_price} onChange={handleChange} required />
                        </div>
                        <div className="col-md-4">
                          <label htmlFor="status" className="form-label">Status</label>
                          <select id="status" name="status" className="form-control" value={formData.status} onChange={handleChange}>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                          </select>
                        </div>
                      </div>

                      <div className="row mt-4">
                        <div className="col-md-12">
                          <label htmlFor="description" className="form-label">Description (Optional)</label>
                          <textarea id="description" name="description" className="form-control" rows="4" value={formData.description} onChange={handleChange} placeholder="Optional medicine description" />
                        </div>
                      </div>

                      <div className="row mt-4">
                        <div className="col-md-12">
                          <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                            {loading ? "Saving..." : id ? "Update Medicine" : "Add Medicine"}
                          </button>
                        </div>
                      </div>
                    </form>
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

export default AddMedicine;
