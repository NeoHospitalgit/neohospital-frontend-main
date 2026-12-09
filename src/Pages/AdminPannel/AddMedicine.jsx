import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import List from "./List";
import TopBarAdmin from "./TopBarAdmin";
import { useAuth } from "../../store/auth";

const initialForm = {
  drug_name: "",
  manufacturer_name: "",
  generic_name: "",
  unit_price: "",
  selling_price: "",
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
          headers: { Authorization: authorizationToken },
        });
        const data = await response.json().catch(() => ({}));
        if (response.ok && data.medicine) {
          const medicine = data.medicine;
          setFormData({
            drug_name: medicine.drug_name || "",
            manufacturer_name: medicine.manufacturer_name || "",
            generic_name: medicine.generic_name || "",
            unit_price: medicine.unit_price ?? "",
            selling_price: medicine.selling_price ?? "",
          });
        } else {
          toast.error(data.message || "Failed to fetch medicine");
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

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!authorizationToken) {
      toast.error("Please login again.");
      return;
    }

    const payload = {
      ...formData,
      unit_price: formData.unit_price === "" ? null : Number(formData.unit_price),
      selling_price: formData.selling_price === "" ? null : Number(formData.selling_price),
    };

    try {
      setLoading(true);
      const response = await fetch(
        id ? `${API}/api/adminv14/medicines/${id}` : `${API}/api/adminv14/medicines`,
        {
          method: id ? "PUT" : "POST",
          headers: {
            Authorization: authorizationToken,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        toast.success(data.message || (id ? "Medicine updated successfully" : "Medicine added successfully"));
        navigate("/manage-medicine");
      } else {
        const message = Array.isArray(data.errors) ? data.errors.join(", ") : data.message;
        toast.error(message || "Failed to save medicine");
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
                          <label htmlFor="drug_name" className="form-label">Drug Name</label>
                          <input id="drug_name" name="drug_name" className="form-control" value={formData.drug_name} onChange={handleChange} required />
                        </div>
                        <div className="col-md-6">
                          <label htmlFor="manufacturer_name" className="form-label">Manufacturer Name</label>
                          <input id="manufacturer_name" name="manufacturer_name" className="form-control" value={formData.manufacturer_name} onChange={handleChange} />
                        </div>
                      </div>

                      <div className="row mt-4">
                        <div className="col-md-4">
                          <label htmlFor="generic_name" className="form-label">Generic Name</label>
                          <input id="generic_name" name="generic_name" className="form-control" value={formData.generic_name} onChange={handleChange} />
                        </div>
                        <div className="col-md-4">
                          <label htmlFor="unit_price" className="form-label">Unit Price</label>
                          <input id="unit_price" name="unit_price" type="number" min="0" step="0.01" className="form-control" value={formData.unit_price} onChange={handleChange} />
                        </div>
                        <div className="col-md-4">
                          <label htmlFor="selling_price" className="form-label">Selling Price</label>
                          <input id="selling_price" name="selling_price" type="number" min="0" step="0.01" className="form-control" value={formData.selling_price} onChange={handleChange} />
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
