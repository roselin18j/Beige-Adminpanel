import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { makeApiRequest } from "../../AxiosServices/apiCall";

const initialValues = {
  name: "",
  image: "",
  sku: "",
  category: "",
  type: "",
  price: "",
  stock: "",
  status: "DRAFT",
};

function EditProduct() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [formData, setFormData] = useState(initialValues);
  const [categories, setCategories] = useState([]);
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [previewImage, setPreviewImage] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);

  // GET ACTIVE CATEGORIES
  const getCategories = useCallback(async () => {
    try {
      setCategoryLoading(true);

      const response = await makeApiRequest({
        url: "get-categories?status=ACTIVE&limit=500&page=1",
        method: "GET",
      });

      if (response?.status) {
        const categoryData = Array.isArray(response.data) ? response.data : [];
        setCategories(categoryData);
        return categoryData;
      }

      setCategories([]);
      toast.error(response?.message || "Failed to fetch categories");
      return [];
    } catch (error) {
      console.error("Get Categories Error:", error);
      setCategories([]);
      toast.error(error.response?.data?.message || "Unable to load categories");
      return [];
    } finally {
      setCategoryLoading(false);
    }
  }, []);

  // GET PRODUCT BY ID
  const getProductById = useCallback(async () => {
    try {
      setFetchLoading(true);

      const activeCategories = await getCategories();

      const response = await makeApiRequest({
        url: `/getproduct/${id}`,
        method: "GET",
      });

      if (!response?.status || !response.data) {
        toast.error(response?.message || "Failed to fetch product");
        return;
      }

      const productData = response.data;
      const category = productData.categoryId;
      const categoryId = String(category?._id || category || "");

      // Keep the current category even if it is inactive
      if (
        categoryId &&
        !activeCategories.some((item) => String(item._id) === categoryId)
      ) {
        setCategories((prev) => [
          ...prev,
          {
            _id: categoryId,
            name: category?.name || productData.category || "Current category",
          },
        ]);
      }

      const image = productData.productimages?.[0]?.media || "";

      setFormData({
        name: productData.productname || "",
        image,
        sku: productData.sku || "",
        category: categoryId,
        type: productData.productType || "",
        price: productData.price ?? "",
        stock: productData.quantity ?? "",
        status: productData.status || "DRAFT",
      });

      setPreviewImage(image);
    } catch (error) {
      console.error("Get Product Error:", error);
      toast.error(
        error.response?.data?.message || "Unable to fetch product details"
      );
    } finally {
      setFetchLoading(false);
    }
  }, [id, getCategories]);

  useEffect(() => {
    if (!id) {
      setFetchLoading(false);
      toast.error("Invalid product ID");
      return;
    }

    getProductById();
  }, [id, getProductById]);

  // IMAGE PREVIEW AND CLEANUP
  useEffect(() => {
    if (!imageFile) return;

    const previewUrl = URL.createObjectURL(imageFile);
    setPreviewImage(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [imageFile]);

  // HANDLE INPUT CHANGES
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  // HANDLE IMAGE FILE SELECTION
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size should not exceed 5MB");
      e.target.value = "";
      return;
    }

    setImageFile(file);
    setErrors((prev) => ({ ...prev, image: "" }));
  };

  // FORM VALIDATION
  const validateForm = () => {
    const newErrors = {};
    const price = Number(formData.price);
    const stock = Number(formData.stock);

    if (!formData.name.trim()) newErrors.name = "Product name is required";
    if (!formData.sku.trim()) newErrors.sku = "SKU is required";
    if (!formData.category) newErrors.category = "Category is required";
    if (!formData.type) newErrors.type = "Please select product type";
    if (formData.price === "" || !Number.isFinite(price) || price < 0) {
      newErrors.price = "Enter a valid price";
    }
    if (formData.stock === "" || !Number.isInteger(stock) || stock < 0) {
      newErrors.stock = "Enter a valid stock quantity";
    }
    if (!formData.status) newErrors.status = "Please select product status";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // UPDATE PRODUCT
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Please check the required fields");
      return;
    }

    try {
      setLoading(true);

      const selected = categories.find(
        (item) => String(item._id) === formData.category
      );

      const payload = {
        productname: formData.name.trim(),
        sku: formData.sku.trim().toUpperCase(),
        categoryId: formData.category,
        category: selected?.name || "",
        productType: formData.type,
        price: Number(formData.price),
        sellingPrice: Number(formData.price),
        quantity: Number(formData.stock),
        status: formData.status,
      };

      let response;

      if (imageFile) {
        const formDataToSend = new FormData();

        Object.entries(payload).forEach(([key, value]) => {
          formDataToSend.append(key, value);
        });

        formDataToSend.append("image", imageFile);

        response = await makeApiRequest({
          url: `/updateproduct/${id}`,
          method: "PUT",
          data: formDataToSend,
          header: "image",
        });
      } else {
        response = await makeApiRequest({
          url: `/updateproduct/${id}`,
          method: "PUT",
          data: payload,
        });
      }

      if (response?.status) {
        toast.success(response.message || "Product updated successfully");
        navigate("/view-product");
      } else {
        toast.error(response?.message || "Failed to update product");
      }
    } catch (error) {
      console.error("Update Product Error:", error);
      toast.error(
        error.response?.data?.message ||
          "Something went wrong while updating product"
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (name, base = "form-control") =>
    `${base} ${errors[name] ? "is-invalid" : ""}`;

  const showError = (name) =>
    errors[name] && <div className="invalid-feedback">{errors[name]}</div>;

  // LOADING SCREEN
  if (fetchLoading) {
    return (
      <div className="container-fluid py-5 text-center">
        <div className="spinner-border text-primary"></div>
        <p className="text-muted mt-2">Loading product details...</p>
      </div>
    );
  }

  return (
    <div className="container-fluid py-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="mb-0">Edit Product</h1>
          <p className="text-muted mb-0">Update your product information</p>
        </div>

        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={() => navigate(-1)}
          disabled={loading}
        >
          <i className="fa-solid fa-arrow-left me-2"></i>
          Back
        </button>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <form onSubmit={handleSubmit} noValidate>
            <div className="row g-4">
              {/* Product Name */}
              <div className="col-md-6">
                <label htmlFor="editproduct-product-name" className="form-label fw-semibold">
                  Product Name <span className="text-danger">*</span>
                </label>
                <input id="editproduct-product-name"
                  type="text"
                  name="name"
                  className={inputClass("name")}
                  placeholder="Enter product name"
                  value={formData.name}
                  onChange={handleChange}
                />
                {showError("name")}
              </div>

              {/* SKU */}
              <div className="col-md-6">
                <label htmlFor="editproduct-sku" className="form-label fw-semibold">
                  SKU <span className="text-danger">*</span>
                </label>
                <input id="editproduct-sku"
                  type="text"
                  name="sku"
                  className={inputClass("sku")}
                  placeholder="Enter product SKU"
                  value={formData.sku}
                  onChange={handleChange}
                />
                {showError("sku")}
              </div>

              {/* Product Image */}
              <div className="col-md-12">
                <label htmlFor="editproduct-product-image" className="form-label fw-semibold">Product Image</label>
                <input id="editproduct-product-image"
                  type="file"
                  name="image"
                  accept="image/png,image/jpeg,image/jpg,image/webp"
                  className={inputClass("image")}
                  onChange={handleImageChange}
                />
                {showError("image")}

                {previewImage && (
                  <div className="mt-3">
                    <img
                      src={previewImage}
                      alt="Product preview"
                      style={{
                        width: "120px",
                        height: "120px",
                        objectFit: "cover",
                        borderRadius: "8px",
                        border: "1px solid #ddd",
                      }}
                    />
                  </div>
                )}

                <small className="text-muted">
                  Leave unchanged to keep the existing image. Maximum size: 5MB.
                </small>
              </div>

              {/* Category */}
              <div className="col-md-6">
                <label htmlFor="editproduct-category" className="form-label fw-semibold">
                  Category <span className="text-danger">*</span>
                </label>
                <select id="editproduct-category"
                  name="category"
                  className={inputClass("category", "form-select")}
                  value={formData.category}
                  onChange={handleChange}
                  disabled={categoryLoading || categories.length === 0}
                >
                  <option value="">
                    {categoryLoading
                      ? "Loading categories..."
                      : categories.length === 0
                        ? "No categories available"
                        : "Select category"}
                  </option>
                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
                </select>
                {showError("category")}
              </div>

              {/* Product Type */}
              <div className="col-md-6">
                <label htmlFor="editproduct-product-type" className="form-label fw-semibold">
                  Product Type <span className="text-danger">*</span>
                </label>
                <select id="editproduct-product-type"
                  name="type"
                  className={inputClass("type", "form-select")}
                  value={formData.type}
                  onChange={handleChange}
                >
                  <option value="">Select product type</option>
                  <option value="SKIN_CARE">Skin Care</option>
                  <option value="BEAUTY">Beauty</option>
                </select>
                {showError("type")}
              </div>

              {/* Price */}
              <div className="col-md-6">
                <label htmlFor="editproduct-price" className="form-label fw-semibold">
                  Price (₹) <span className="text-danger">*</span>
                </label>
                <input id="editproduct-price"
                  type="number"
                  name="price"
                  min="0"
                  step="0.01"
                  className={inputClass("price")}
                  placeholder="Enter price"
                  value={formData.price}
                  onChange={handleChange}
                />
                {showError("price")}
              </div>

              {/* Stock */}
              <div className="col-md-6">
                <label htmlFor="editproduct-stock" className="form-label fw-semibold">
                  Stock <span className="text-danger">*</span>
                </label>
                <input id="editproduct-stock"
                  type="number"
                  name="stock"
                  min="0"
                  step="1"
                  className={inputClass("stock")}
                  placeholder="Enter stock"
                  value={formData.stock}
                  onChange={handleChange}
                />
                {showError("stock")}
              </div>

              {/* Status */}
              <div className="col-md-6">
                <label htmlFor="editproduct-status" className="form-label fw-semibold">
                  Status <span className="text-danger">*</span>
                </label>
                <select id="editproduct-status"
                  name="status"
                  className={inputClass("status", "form-select")}
                  value={formData.status}
                  onChange={handleChange}
                >
                  <option value="DRAFT">Draft</option>
                  <option value="ACTIVE">Active</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
                {showError("status")}
              </div>

              {/* Submit Buttons */}
              <div className="col-12">
                <hr />
                <div className="d-flex justify-content-end gap-2">
                  <button
                    type="button"
                    className="btn btn-light border px-4"
                    onClick={() => navigate(-1)}
                    disabled={loading}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="btn btn-primary px-4"
                    disabled={loading || categoryLoading}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Updating...
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-floppy-disk me-2"></i>
                        Update Product
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default EditProduct;