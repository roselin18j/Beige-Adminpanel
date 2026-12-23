import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DataTable from "react-data-table-component";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { toast } from "react-toastify";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPenToSquare,
  faTrash,
  faPlus,
  faArrowLeft,
} from "@fortawesome/free-solid-svg-icons";

const initialValues = {
  product: "",
  mrp: "",
  sellingPrice: "",
  gstRate: "",
  hsnCode: "",
  costPrice: "",
};

function ProductPricing() {
  const navigate = useNavigate();
  const { productId, id } = useParams();

  const isWizard = Boolean(productId);

  const isEditWizard = Boolean(id);

  const activeProductId = productId || id;

  const [pricingList, setPricingList] = useState([]);
  const [products, setProducts] = useState([]);

  const [formData, setFormData] = useState(initialValues);
  const [editId, setEditId] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // =====================================
  // GET ALL PRODUCT PRICING
  // =====================================

  const getAllProductPricing = async () => {
    try {
      setLoading(true);

      const result = await makeApiRequest({
        url: "getproduct-pricing",
        method: "GET",
      });

      console.log("PRICING API RESULT:", result);

      if (result?.status && Array.isArray(result.data)) {
        setPricingList(result.data);

        // EDIT WIZARD: Load existing pricing for this product
        if (isEditWizard && id) {
          const existingPricing = result.data.find((item) => {
            const existingProductId =
              item.product?._id ||
              item.productId?._id ||
              item.productDetails?._id ||
              item.productId ||
              item.product;

            return (
              String(existingProductId) === String(id)
            );
          });

          if (existingPricing) {
            setEditId(existingPricing._id);

            setFormData({
              product: id,
              mrp: existingPricing.mrp ?? "",
              sellingPrice: existingPricing.sellingPrice ?? "",
              gstRate: existingPricing.gstRate ?? "",
              hsnCode: existingPricing.hsnCode ?? "",
              costPrice: existingPricing.costPrice ?? "",
            });
          } else {
            toast.error(
              "Pricing details not found for this product"
            );
          }
        }
      } else {
        setPricingList([]);
        toast.error(
          result?.message || "Failed to fetch pricing"
        );
      }
    } catch (error) {
      console.log("Get pricing error:", error);

      toast.error(
        error?.response?.data?.message ||
        "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // GET ALL PRODUCTS
  // =====================================

  const getAllProducts = async () => {
    try {
      const result = await makeApiRequest({
        url: "getproduct?limit=10000",
        method: "GET",
      });

      console.log("PRODUCT API RESULT:", result);

      if (result?.status && Array.isArray(result.data)) {
        setProducts(result.data);
      } else {
        setProducts([]);
        toast.error(
          result?.message || "Products not found"
        );
      }
    } catch (error) {
      console.log("Get products error:", error);

      toast.error(
        error?.response?.data?.message ||
        "Failed to fetch products"
      );
    }
  };

  // =====================================
  // INITIAL LOAD
  // =====================================

  useEffect(() => {
    const loadData = async () => {
      if (isWizard || isEditWizard) {
        setShowForm(true);
        setEditId(null);

        setFormData({
          ...initialValues,
          product: activeProductId,
        });
      }

      await getAllProductPricing();
      await getAllProducts();
    };

    loadData();
  }, [productId, id]);

  // =====================================
  // HANDLE INPUT CHANGE
  // =====================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // =====================================
  // OPEN CREATE FORM
  // =====================================

  const handleAdd = () => {
    setEditId(null);
    setFormData(initialValues);
    setShowForm(true);
  };

  // =====================================
  // OPEN UPDATE FORM
  // =====================================

  const handleEdit = (row) => {
    setEditId(row._id);

    setFormData({
      product:
        typeof row.product === "object"
          ? row.product?._id || ""
          : row.product || "",
      mrp: row.mrp ?? "",
      sellingPrice: row.sellingPrice ?? "",
      gstRate: row.gstRate ?? "",
      hsnCode: row.hsnCode ?? "",
      costPrice: row.costPrice ?? "",
    });

    setShowForm(true);
  };

  // =====================================
  // BACK / CANCEL
  // =====================================

  const handleCancel = () => {
    if (isEditWizard) {
      navigate(`/edit-product/${id}/basic`);
      return;
    }

    if (isWizard) {
      navigate(`/add-product/${productId}/basic`);
      return;
    }

    setShowForm(false);
    setEditId(null);
    setFormData(initialValues);
  };

  // =====================================
  // VALIDATE FORM
  // =====================================

  const validateForm = () => {
    if (!formData.product) {
      toast.error("Please select a product");
      return false;
    }

    if (
      formData.mrp === "" ||
      formData.sellingPrice === "" ||
      formData.gstRate === "" ||
      formData.costPrice === ""
    ) {
      toast.error("Please fill all pricing fields");
      return false;
    }

    const mrp = Number(formData.mrp);
    const sellingPrice = Number(formData.sellingPrice);
    const gstRate = Number(formData.gstRate);
    const costPrice = Number(formData.costPrice);

    if (
      ![mrp, sellingPrice, gstRate, costPrice].every(
        Number.isFinite
      )
    ) {
      toast.error("Enter valid numeric values");
      return false;
    }

    if (
      mrp < 0 ||
      sellingPrice < 0 ||
      costPrice < 0
    ) {
      toast.error("Prices cannot be negative");
      return false;
    }

    if (gstRate < 0 || gstRate > 100) {
      toast.error("GST must be between 0 and 100");
      return false;
    }

    if (!formData.hsnCode.trim()) {
      toast.error("Please enter HSN code");
      return false;
    }

    return true;
  };

  // =====================================
  // CREATE / UPDATE PRICING
  // =====================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submitting) return;

    if (!validateForm()) return;

    try {
      setSubmitting(true);

      const payload = {
        productId: formData.product,
        mrp: Number(formData.mrp),
        sellingPrice: Number(formData.sellingPrice),
        gstRate: Number(formData.gstRate),
        hsnCode: formData.hsnCode.trim(),
        costPrice: Number(formData.costPrice),
      };

      const result = await makeApiRequest({
        url: editId
          ? `updateproduct-pricing/${editId}`
          : "createproduct-pricing",

        method: editId ? "PUT" : "POST",

        data: payload,
      });

      if (result?.status) {
        toast.success(
          result.message ||
          (editId
            ? "Pricing updated successfully"
            : "Pricing created successfully")
        );

        // EDIT WIZARD: Update and return to View Product
        if (isEditWizard) {
          navigate("/view-product");
          return;
        }

        // CREATE WIZARD: Save and move to next module
        if (isWizard) {
          navigate(`/add-product/${productId}/media`);
          return;
        }

        // STANDALONE: Refresh table
        setShowForm(false);
        setEditId(null);
        setFormData(initialValues);

        getAllProductPricing();
      } else {
        toast.error(
          result?.message || "Operation failed"
        );
      }
    } catch (error) {
      console.log("Save pricing error:", error);

      toast.error(
        error?.response?.data?.message ||
        "Something went wrong"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // =====================================
  // DELETE PRICING
  // =====================================

  const handleDelete = async (pricingId) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this pricing?"
      )
    ) {
      return;
    }

    try {
      const response = await makeApiRequest({
        url: `/admin/deleteproductpricing/${pricingId}`,
        method: "DELETE",
      });

      const result = response?.data ?? response;

      if (result?.status) {
        toast.success(
          result.message || "Pricing deleted successfully"
        );

        getAllProductPricing();
      } else {
        toast.error(
          result?.message || "Delete failed"
        );
      }
    } catch (error) {
      console.log("Delete pricing error:", error);

      toast.error(
        error?.response?.data?.message ||
        "Something went wrong"
      );
    }
  };

  // =====================================
  // DATATABLE COLUMNS
  // =====================================

  const columns = [
    {
      name: "S.No",
      width: "75px",
      cell: (row, index) => index + 1,
    },
    {
      name: "Product Name",
      selector: (row) => row.productDetails?.name || "-",
      sortable: true,
      width: "180px",
    },
    {
      name: "MRP",
      selector: (row) => row.mrp,
      sortable: true,
      cell: (row) => `₹${row.mrp}`,
    },
    {
      name: "Selling Price",
      selector: (row) => row.sellingPrice,
      sortable: true,
      cell: (row) => `₹${row.sellingPrice}`,
    },
    {
      name: "GST (%)",
      selector: (row) => row.gstRate,
      sortable: true,
      cell: (row) => `${row.gstRate}%`,
    },
    {
      name: "HSN Code",
      selector: (row) => row.hsnCode,
      sortable: true,
    },
    {
      name: "Cost Price",
      selector: (row) => row.costPrice,
      sortable: true,
      cell: (row) => `₹${row.costPrice}`,
    },
    {
      name: "Actions",
      width: "130px",
      center: true,
      ignoreRowClick: true,
      allowOverflow: true,
      cell: (row) => (
        <div
          className="pricing-action-buttons"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            width: "100%",
          }}
        >
          <button
            type="button"
            onClick={() => handleEdit(row)}
            title="Edit Pricing"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "32px",
              height: "32px",
              border: "none",
              borderRadius: "4px",
              backgroundColor: "#6f533b",
              color: "#ffffff",
              cursor: "pointer",
            }}
          >
            <FontAwesomeIcon icon={faPenToSquare} />
          </button>

          <button
            type="button"
            onClick={() => handleDelete(row._id)}
            title="Delete Pricing"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "32px",
              height: "32px",
              border: "none",
              borderRadius: "4px",
              backgroundColor: "#fdeaea",
              color: "#b3333f",
              cursor: "pointer",
            }}
          >
            <FontAwesomeIcon icon={faTrash} />
          </button>
        </div>
      ),
    },
  ];

  // =====================================
  // MAIN UI
  // =====================================

  return (
    <div className="container-fluid py-3">
      {/* HEADER */}

      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="mb-0">
          Product Pricing
        </h1>

        {!showForm && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleAdd}
          >
            <FontAwesomeIcon
              icon={faPlus}
              className="me-2"
            />
            Add Pricing
          </button>
        )}

        {showForm && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleCancel}
          >
            <FontAwesomeIcon
              icon={faArrowLeft}
              className="me-2"
            />
            Back
          </button>
        )}
      </div>

      {/* CREATE / UPDATE FORM */}

      {showForm ? (
        <div className="card shadow-sm">
          <div className="card-header bg-white">
            <h5 className="mb-0">
              {editId
                ? "Update Product Pricing"
                : "Create Product Pricing"}
            </h5>
          </div>

          <div className="card-body">
            <form onSubmit={handleSubmit}>
              <div className="row">
                {/* PRODUCT */}

                {!isWizard && !isEditWizard && (
                  <div className="col-md-6 mb-3">
                    <label htmlFor="productpricing-product" className="form-label">
                      Product{" "}
                      <span className="text-danger">*</span>
                    </label>

                    <select id="productpricing-product"
                      className="form-select"
                      name="product"
                      value={formData.product}
                      onChange={handleChange}
                      required
                    >
                      <option value="">
                        Select Product
                      </option>

                      {products.map((item) => (
                        <option
                          key={item._id}
                          value={item._id}
                        >
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* MRP */}

                <div className="col-md-6 mb-3">
                  <label htmlFor="productpricing-mrp" className="form-label">
                    MRP{" "}
                    <span className="text-danger">*</span>
                  </label>

                  <input id="productpricing-mrp"
                    type="number"
                    className="form-control"
                    name="mrp"
                    placeholder="Enter MRP"
                    min="0"
                    step="0.01"
                    value={formData.mrp}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* SELLING PRICE */}

                <div className="col-md-6 mb-3">
                  <label htmlFor="productpricing-selling-price" className="form-label">
                    Selling Price{" "}
                    <span className="text-danger">*</span>
                  </label>

                  <input id="productpricing-selling-price"
                    type="number"
                    className="form-control"
                    name="sellingPrice"
                    placeholder="Enter Selling Price"
                    min="0"
                    step="0.01"
                    value={formData.sellingPrice}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* GST */}

                <div className="col-md-6 mb-3">
                  <label htmlFor="productpricing-gst-rate" className="form-label">
                    GST Rate (%){" "}
                    <span className="text-danger">*</span>
                  </label>

                  <input id="productpricing-gst-rate"
                    type="number"
                    className="form-control"
                    name="gstRate"
                    placeholder="Enter GST Rate"
                    min="0"
                    max="100"
                    step="0.01"
                    value={formData.gstRate}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* HSN CODE */}

                <div className="col-md-6 mb-3">
                  <label htmlFor="productpricing-hsn-code" className="form-label">
                    HSN Code{" "}
                    <span className="text-danger">*</span>
                  </label>

                  <input id="productpricing-hsn-code"
                    type="text"
                    className="form-control"
                    name="hsnCode"
                    placeholder="Enter HSN Code"
                    value={formData.hsnCode}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* COST PRICE */}

                <div className="col-md-6 mb-3">
                  <label htmlFor="productpricing-cost-price" className="form-label">
                    Cost Price{" "}
                    <span className="text-danger">*</span>
                  </label>

                  <input id="productpricing-cost-price"
                    type="number"
                    className="form-control"
                    name="costPrice"
                    placeholder="Enter Cost Price"
                    min="0"
                    step="0.01"
                    value={formData.costPrice}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              {/* BUTTONS */}

              <div className="d-flex gap-2 mt-3">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting
                    ? "Saving..."
                    : editId
                      ? "Update Pricing"
                      : "Create Pricing"}
                </button>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleCancel}
                  disabled={submitting}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        /* VIEW ALL PRICING */

        <div className="card shadow-sm">
          <div className="card-body">
            <DataTable
              columns={columns}
              data={pricingList}
              progressPending={loading}
              pagination
              paginationPerPage={10}
              paginationRowsPerPageOptions={[10, 25, 50]}
              highlightOnHover
              responsive
              persistTableHead
              noDataComponent="No product pricing found"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductPricing;
