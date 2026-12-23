// import React, { useEffect, useState } from "react";
// import { useNavigate, useParams } from "react-router-dom";
// import { toast } from "react-toastify";
// import { makeApiRequest } from "../../AxiosServices/apiCall";
// import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
// import { faArrowLeft, faSave } from "@fortawesome/free-solid-svg-icons";

// // ================= TAILWIND CLASS HELPERS =================

// const btnPrimary =
//   "rounded-md bg-[#6f533b] px-[18px] py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#6f533b] disabled:cursor-not-allowed disabled:opacity-60";

// const btnGhost =
//   "rounded-md border border-[#e0d3c5] bg-white px-[18px] py-2.5 text-[13px] font-semibold text-[#5a432f] transition hover:border-[#6f533b] hover:bg-[#faf6f0] disabled:cursor-not-allowed disabled:opacity-60";

// const fieldClass =
//   "w-full rounded-md border border-[#e0d3c5] bg-white px-3 py-2.5 text-[13px] text-[#2f2822] outline-none transition focus:border-[#6f533b] focus:ring-4 focus:ring-[#6f533b]/30";

// const labelClass = "text-xs font-semibold text-[#5a432f]";

// const initialValues = {
//   productId: "",
//   variantType: "",
//   variantName: "",
//   sku: "",
//   price: "",
//   stock: 0,
//   barcode: "",
// };

// function CreateProductVariant() {
//   const navigate = useNavigate();

//   const { productId: wizardProductId, id } = useParams();

//   // Create wizard
//   const isWizard = Boolean(wizardProductId);

//   // Edit wizard
//   const isEditWizard = Boolean(id);

//   const activeProductId = wizardProductId || id;

//   const [formData, setFormData] = useState({
//     ...initialValues,
//     productId: activeProductId || "",
//   });

//   const [products, setProducts] = useState([]);
//   const [variantId, setVariantId] = useState(null);

//   const [submitting, setSubmitting] = useState(false);
//   const [loading, setLoading] = useState(false);

//   // =====================================
//   // GET PRODUCTS
//   // =====================================

//   const getProducts = async () => {
//     try {
//       const result = await makeApiRequest({
//         url: "getproduct",
//         method: "GET",
//       });

//       if (result?.status && Array.isArray(result.data)) {
//         setProducts(result.data);
//       } else {
//         setProducts([]);
//         toast.error(result?.message || "Failed to fetch products");
//       }
//     } catch (error) {
//       console.log("Get products error:", error);
//       toast.error("Failed to fetch products");
//     }
//   };

//   // =====================================
//   // GET EXISTING VARIANT FOR PRODUCT
//   // =====================================

//   const getProductVariant = async (selectedProductId) => {
//     if (!selectedProductId) return;

//     try {
//       setLoading(true);

//       const result = await makeApiRequest({
//         url: "getproduct-variant",
//         method: "GET",
//       });

//       console.log("PRODUCT VARIANTS RESULT:", result);

//       if (result?.status && Array.isArray(result.data)) {
//         const existingVariant = result.data.find((item) => {
//           const existingProductId =
//             item.product?._id ||
//             item.productId?._id ||
//             item.productId ||
//             item.product;

//           return String(existingProductId) === String(selectedProductId);
//         });

//         if (existingVariant) {
//           setVariantId(existingVariant._id);

//           setFormData({
//             productId: selectedProductId,
//             variantType: existingVariant.variantType || "",
//             variantName: existingVariant.variantName || "",
//             sku: existingVariant.sku || "",
//             price: existingVariant.price ?? "",
//             stock: existingVariant.stock ?? 0,
//             barcode: existingVariant.barcode || "",
//           });
//         } else {
//           setVariantId(null);
//           setFormData({
//             ...initialValues,
//             productId: selectedProductId,
//           });

//           toast.info("No existing variant found for this product");
//         }
//       } else {
//         toast.error(result?.message || "Failed to fetch variants");
//       }
//     } catch (error) {
//       console.log("Get variant error:", error);

//       toast.error(
//         error?.response?.data?.message || "Failed to fetch product variant"
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   // =====================================
//   // INITIAL LOAD
//   // =====================================

//   useEffect(() => {
//     getProducts();

//     if (activeProductId) {
//       setFormData((prev) => ({
//         ...prev,
//         productId: activeProductId,
//       }));

//       if (isEditWizard) {
//         getProductVariant(activeProductId);
//       }
//     }
//   }, [wizardProductId, id]);

//   // =====================================
//   // HANDLE INPUT CHANGE
//   // =====================================

//   const handleChange = (e) => {
//     const { name, value } = e.target;

//     setFormData((prev) => ({
//       ...prev,
//       [name]: value,
//     }));
//   };

//   // =====================================
//   // BACK
//   // =====================================

//   const handleBack = () => {
//     if (isEditWizard) {
//       navigate(`/edit-product/${id}/media`);
//       return;
//     }

//     if (isWizard) {
//       navigate(`/add-product/${wizardProductId}/media`);
//       return;
//     }

//     navigate("/add-product/variants");
//   };

//   // =====================================
//   // CANCEL
//   // =====================================

//   const handleCancel = () => {
//     if (isEditWizard) {
//       navigate("/view-product");
//       return;
//     }

//     if (isWizard) {
//       navigate(`/add-product/${wizardProductId}/media`);
//       return;
//     }

//     navigate("/product-variants");
//   };

//   // =====================================
//   // VALIDATION
//   // =====================================

//   const validateForm = () => {
//     if (
//       !formData.productId ||
//       !formData.variantType ||
//       !formData.variantName.trim() ||
//       !formData.sku.trim() ||
//       formData.price === ""
//     ) {
//       toast.error("Please fill all required fields");
//       return false;
//     }

//     if (Number(formData.price) < 0 || Number(formData.stock) < 0) {
//       toast.error("Price and stock cannot be negative");
//       return false;
//     }

//     return true;
//   };

//   // =====================================
//   // CREATE / UPDATE VARIANT
//   // =====================================

//   const handleSubmit = async (e) => {
//     e.preventDefault();

//     if (submitting) return;

//     if (!validateForm()) return;

//     try {
//       setSubmitting(true);

//       const payload = {
//         productId: formData.productId,
//         variantType: formData.variantType,
//         variantName: formData.variantName.trim(),
//         sku: formData.sku.trim().toUpperCase(),
//         price: Number(formData.price),
//         stock: Number(formData.stock || 0),
//         barcode: formData.barcode.trim(),
//       };

//       const result = await makeApiRequest({
//         url: isEditWizard
//           ? `updateproduct-variant/${variantId}`
//           : "createproduct-variant",

//         method: isEditWizard ? "PUT" : "POST",

//         data: payload,
//       });

//       if (result?.status) {
//         toast.success(
//           result.message ||
//             (isEditWizard
//               ? "Variant updated successfully"
//               : "Variant created successfully")
//         );

//         // EDIT: Return to product list
//         if (isEditWizard) {
//           navigate("/view-product");
//           return;
//         }

//         // CREATE: Move to ingredients
//         if (isWizard) {
//           navigate(`/add-product/${wizardProductId}/ingredients`);
//           return;
//         }

//         navigate("/product-variants");
//       } else {
//         toast.error(result?.message || "Failed to save variant");
//       }
//     } catch (error) {
//       console.log("Save variant error:", error);

//       toast.error(
//         error?.response?.data?.message || "Failed to save product variant"
//       );
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   // =====================================
//   // UI
//   // =====================================

//   return (
//     <div className="min-h-screen bg-[#faf7f3] p-4 text-[#2f2822] md:p-7">
//       {/* HEADER */}
//       <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
//         <div>
//           <h1 className="mb-1.5 text-[28px] font-bold text-[#6f533b]">
//             {isEditWizard ? "Update Product Variant" : "Create Product Variant"}
//           </h1>
//           <p className="text-sm text-[#75695f]">
//             Add size, volume or shade options with price and stock.
//           </p>
//         </div>

//         <button type="button" className={btnGhost} onClick={handleBack}>
//           <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
//           Back
//         </button>
//       </div>

//       {/* CARD */}
//       <div className="rounded-[13px] border border-[#ebe3d9] bg-white p-5 shadow-[0_3px_12px_rgba(30,40,70,0.035)] sm:p-6">
//         {loading ? (
//           <div className="py-10 text-center text-[#75695f]">
//             <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-[3px] border-[#e0d3c5] border-t-[#6f533b]" />
//             <p className="text-sm">Loading product variant...</p>
//           </div>
//         ) : (
//           <form onSubmit={handleSubmit}>
//             <div className="grid grid-cols-1 gap-x-5 gap-y-[18px] md:grid-cols-2">
//               {/* PRODUCT */}

//               {!isWizard && !isEditWizard && (
//                 <div className="flex flex-col gap-[7px]">
//                   <label className={labelClass}>
//                     Product <span className="text-red-600">*</span>
//                   </label>

//                   <select
//                     name="productId"
//                     className={fieldClass}
//                     value={formData.productId}
//                     onChange={handleChange}
//                     required
//                   >
//                     <option value="">Select Product</option>

//                     {products.map((product) => (
//                       <option key={product._id} value={product._id}>
//                         {product.name}
//                       </option>
//                     ))}
//                   </select>
//                 </div>
//               )}

//               {/* VARIANT TYPE */}

//               <div className="flex flex-col gap-[7px]">
//                 <label className={labelClass}>
//                   Variant Type <span className="text-red-600">*</span>
//                 </label>

//                 <select
//                   name="variantType"
//                   className={fieldClass}
//                   value={formData.variantType}
//                   onChange={handleChange}
//                   required
//                 >
//                   <option value="">Select Variant Type</option>
//                   <option value="SIZE">Size</option>
//                   <option value="VOLUME">Volume</option>
//                   <option value="SHADE">Shade</option>
//                 </select>
//               </div>

//               {/* VARIANT NAME */}

//               <div className="flex flex-col gap-[7px]">
//                 <label className={labelClass}>
//                   Variant Name <span className="text-red-600">*</span>
//                 </label>

//                 <input
//                   type="text"
//                   name="variantName"
//                   className={fieldClass}
//                   placeholder="Example: 50ml, Large, Rose Pink"
//                   value={formData.variantName}
//                   onChange={handleChange}
//                   required
//                 />
//               </div>

//               {/* SKU */}

//               <div className="flex flex-col gap-[7px]">
//                 <label className={labelClass}>
//                   SKU <span className="text-red-600">*</span>
//                 </label>

//                 <input
//                   type="text"
//                   name="sku"
//                   className={fieldClass}
//                   placeholder="Enter SKU"
//                   value={formData.sku}
//                   onChange={handleChange}
//                   required
//                 />
//               </div>

//               {/* PRICE */}

//               <div className="flex flex-col gap-[7px]">
//                 <label className={labelClass}>
//                   Price <span className="text-red-600">*</span>
//                 </label>

//                 <input
//                   type="number"
//                   name="price"
//                   className={fieldClass}
//                   placeholder="Enter price"
//                   min="0"
//                   step="0.01"
//                   value={formData.price}
//                   onChange={handleChange}
//                   required
//                 />
//               </div>

//               {/* STOCK */}

//               <div className="flex flex-col gap-[7px]">
//                 <label className={labelClass}>Stock</label>

//                 <input
//                   type="number"
//                   name="stock"
//                   className={fieldClass}
//                   placeholder="Enter stock"
//                   min="0"
//                   value={formData.stock}
//                   onChange={handleChange}
//                 />
//               </div>

//               {/* BARCODE */}

//               <div className="flex flex-col gap-[7px]">
//                 <label className={labelClass}>Barcode</label>

//                 <input
//                   type="text"
//                   name="barcode"
//                   className={fieldClass}
//                   placeholder="Enter barcode"
//                   value={formData.barcode}
//                   onChange={handleChange}
//                 />
//               </div>
//             </div>

//             {/* BUTTONS */}

//             <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-[#ebe3d9] pt-5">
//               <button
//                 type="button"
//                 className={btnGhost}
//                 onClick={handleCancel}
//                 disabled={submitting}
//               >
//                 Cancel
//               </button>

//               <button
//                 type="submit"
//                 className={btnPrimary}
//                 disabled={submitting || (isEditWizard && !variantId)}
//               >
//                 <FontAwesomeIcon icon={faSave} className="mr-2" />

//                 {submitting
//                   ? "Saving..."
//                   : isEditWizard
//                   ? "Update Variant"
//                   : "Create Variant"}
//               </button>
//             </div>
//           </form>
//         )}
//       </div>
//     </div>
//   );
// }

// export default CreateProductVariant;




import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faSave } from "@fortawesome/free-solid-svg-icons";

// ================= TAILWIND CLASS HELPERS =================

const btnPrimary =
  "rounded-md bg-[#6f533b] px-[18px] py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#6f533b] disabled:cursor-not-allowed disabled:opacity-60";

const btnGhost =
  "rounded-md border border-[#e0d3c5] bg-white px-[18px] py-2.5 text-[13px] font-semibold text-[#5a432f] transition hover:border-[#6f533b] hover:bg-[#faf6f0] disabled:cursor-not-allowed disabled:opacity-60";

const fieldClass =
  "w-full rounded-md border border-[#e0d3c5] bg-white px-3 py-2.5 text-[13px] text-[#2f2822] outline-none transition focus:border-[#6f533b] focus:ring-4 focus:ring-[#6f533b]/30";

const labelClass = "text-xs font-semibold text-[#5a432f]";

// ================= DEFAULT SHADE PROFILE =================

const defaultShadeProfile = {
  hex: "#000000",
  lab: {
    l: 0,
    a: 0,
    b: 0,
  },
  undertone: "neutral",
  colorFamily: "",
  depth: 1,
  finish: "matte",
  swatchUrl: "",
};

const initialValues = {
  productId: "",
  variantType: "",
  variantName: "",
  sku: "",
  price: "",
  stock: 0,
  barcode: "",
  shadeProfile: { ...defaultShadeProfile },
};

function CreateProductVariant() {
  const navigate = useNavigate();

  const { productId: wizardProductId, id } = useParams();

  const isWizard = Boolean(wizardProductId);
  const isEditWizard = Boolean(id);

  const activeProductId = wizardProductId || id;

  const [formData, setFormData] = useState({
    ...initialValues,
    productId: activeProductId || "",
  });

  const [products, setProducts] = useState([]);
  const [variantId, setVariantId] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);

  // =====================================
  // GET PRODUCTS
  // =====================================

  const getProducts = async () => {
    try {
      const result = await makeApiRequest({
        url: "getproduct?limit=10000",
        method: "GET",
      });

      if (result?.status && Array.isArray(result.data)) {
        setProducts(result.data);
      } else {
        setProducts([]);
        toast.error(result?.message || "Failed to fetch products");
      }
    } catch (error) {
      console.log("Get products error:", error);
      toast.error("Failed to fetch products");
    }
  };

  // =====================================
  // GET EXISTING VARIANT FOR PRODUCT
  // =====================================

  const getProductVariant = async (selectedProductId) => {
    if (!selectedProductId) return;

    try {
      setLoading(true);

      const result = await makeApiRequest({
        url: "getproduct-variant",
        method: "GET",
      });

      console.log("PRODUCT VARIANTS RESULT:", result);

      if (result?.status && Array.isArray(result.data)) {
        const existingVariant = result.data.find((item) => {
          const existingProductId =
            item.product?._id ||
            item.productId?._id ||
            item.productId ||
            item.product;

          return (
            String(existingProductId) === String(selectedProductId)
          );
        });

        if (existingVariant) {
          setVariantId(existingVariant._id);

          setFormData({
            productId: selectedProductId,
            variantType: existingVariant.variantType || "",
            variantName: existingVariant.variantName || "",
            sku: existingVariant.sku || "",
            price: existingVariant.price ?? "",
            stock: existingVariant.stock ?? 0,
            barcode: existingVariant.barcode || "",

            shadeProfile: {
              ...defaultShadeProfile,
              ...(existingVariant.shadeProfile || {}),
              lab: {
                ...defaultShadeProfile.lab,
                ...(existingVariant.shadeProfile?.lab || {}),
              },
            },
          });
        } else {
          setVariantId(null);

          setFormData({
            ...initialValues,
            productId: selectedProductId,
          });

          toast.info("No existing variant found for this product");
        }
      } else {
        toast.error(result?.message || "Failed to fetch variants");
      }
    } catch (error) {
      console.log("Get variant error:", error);

      toast.error(
        error?.response?.data?.message ||
          "Failed to fetch product variant"
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // INITIAL LOAD
  // =====================================

  useEffect(() => {
    getProducts();

    if (activeProductId) {
      setFormData((prev) => ({
        ...prev,
        productId: activeProductId,
      }));

      if (isEditWizard) {
        getProductVariant(activeProductId);
      }
    }
  }, [wizardProductId, id]);

  // =====================================
  // HANDLE NORMAL INPUT CHANGE
  // =====================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "variantType" && value !== "SHADE"
        ? { shadeProfile: { ...defaultShadeProfile } }
        : {}),
    }));
  };

  // =====================================
  // HANDLE SHADE PROFILE CHANGE
  // =====================================

  const handleShadeChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      shadeProfile: {
        ...prev.shadeProfile,
        [name]: value,
      },
    }));
  };

  // =====================================
  // HANDLE LAB CHANGE
  // =====================================

  const handleLabChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      shadeProfile: {
        ...prev.shadeProfile,
        lab: {
          ...prev.shadeProfile.lab,
          [name]: value === "" ? "" : Number(value),
        },
      },
    }));
  };

  // =====================================
  // BACK
  // =====================================

  const handleBack = () => {
    if (isEditWizard) {
      navigate(`/edit-product/${id}/media`);
      return;
    }

    if (isWizard) {
      navigate(`/add-product/${wizardProductId}/media`);
      return;
    }

    navigate("/add-product/variants");
  };

  // =====================================
  // CANCEL
  // =====================================

  const handleCancel = () => {
    if (isEditWizard) {
      navigate("/view-product");
      return;
    }

    if (isWizard) {
      navigate(`/add-product/${wizardProductId}/media`);
      return;
    }

    navigate("/product-variants");
  };

  // =====================================
  // VALIDATION
  // =====================================

  const validateForm = () => {
    if (
      !formData.productId ||
      !formData.variantType ||
      !formData.variantName.trim() ||
      !formData.sku.trim() ||
      formData.price === ""
    ) {
      toast.error("Please fill all required fields");
      return false;
    }

    if (
      !Number.isFinite(Number(formData.price)) ||
      Number(formData.price) < 0 ||
      !Number.isFinite(Number(formData.stock)) ||
      Number(formData.stock) < 0
    ) {
      toast.error("Price and stock cannot be negative");
      return false;
    }

    if (formData.variantType === "SHADE") {
      const shade = formData.shadeProfile;

      const hexValid = /^#[0-9a-fA-F]{6}$/.test(shade.hex);

      const labValid = ["l", "a", "b"].every((key) => {
        return (
          shade.lab[key] !== "" &&
          Number.isFinite(Number(shade.lab[key]))
        );
      });

      if (!hexValid) {
        toast.error("Please enter a valid HEX color");
        return false;
      }

      if (!labValid) {
        toast.error("Please enter valid LAB values");
        return false;
      }

      if (
        Number(shade.lab.l) < 0 ||
        Number(shade.lab.l) > 100
      ) {
        toast.error("LAB L value must be between 0 and 100");
        return false;
      }

      if (
        !["warm", "cool", "neutral", "olive"].includes(
          shade.undertone
        )
      ) {
        toast.error("Please select a valid undertone");
        return false;
      }

      if (
        !Number.isInteger(Number(shade.depth)) ||
        Number(shade.depth) < 1 ||
        Number(shade.depth) > 10
      ) {
        toast.error("Depth must be between 1 and 10");
        return false;
      }

      if (
        !["matte", "dewy", "satin", "shimmer", "natural"].includes(
          shade.finish
        )
      ) {
        toast.error("Please select a valid finish");
        return false;
      }

      if (shade.swatchUrl?.trim()) {
        try {
          const url = new URL(shade.swatchUrl.trim());

          if (!["http:", "https:"].includes(url.protocol)) {
            throw new Error("Invalid URL");
          }
        } catch {
          toast.error("Please enter a valid swatch image URL");
          return false;
        }
      }
    }

    return true;
  };

  // =====================================
  // CREATE / UPDATE VARIANT
  // =====================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submitting) return;

    if (!validateForm()) return;

    try {
      setSubmitting(true);

      const payload = {
        productId: formData.productId,
        variantType: formData.variantType,
        variantName: formData.variantName.trim(),
        sku: formData.sku.trim().toUpperCase(),
        price: Number(formData.price),
        stock: Number(formData.stock || 0),
        barcode: formData.barcode.trim(),

        ...(formData.variantType === "SHADE" && {
          shadeProfile: {
            hex: formData.shadeProfile.hex.toUpperCase(),

            lab: {
              l: Number(formData.shadeProfile.lab.l),
              a: Number(formData.shadeProfile.lab.a),
              b: Number(formData.shadeProfile.lab.b),
            },

            undertone: formData.shadeProfile.undertone,
            colorFamily: formData.shadeProfile.colorFamily.trim(),
            depth: Number(formData.shadeProfile.depth),
            finish: formData.shadeProfile.finish,
            swatchUrl: formData.shadeProfile.swatchUrl.trim(),
          },
        }),
      };

      const result = await makeApiRequest({
        url: isEditWizard
          ? `updateproduct-variant/${variantId}`
          : "createproduct-variant",

        method: isEditWizard ? "PUT" : "POST",

        data: payload,
      });

      if (result?.status) {
        toast.success(
          result.message ||
            (isEditWizard
              ? "Variant updated successfully"
              : "Variant created successfully")
        );

        if (isEditWizard) {
          navigate("/view-product");
          return;
        }

        if (isWizard) {
          navigate(`/add-product/${wizardProductId}/ingredients`);
          return;
        }

        navigate("/product-variants");
      } else {
        toast.error(result?.message || "Failed to save variant");
      }
    } catch (error) {
      console.log("Save variant error:", error);

      toast.error(
        error?.response?.data?.message ||
          "Failed to save product variant"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // =====================================
  // UI
  // =====================================

  return (
    <div className="min-h-screen bg-[#faf7f3] p-4 text-[#2f2822] md:p-7">

      {/* HEADER */}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="mb-1.5 text-[28px] font-bold text-[#6f533b]">
            {isEditWizard
              ? "Update Product Variant"
              : "Create Product Variant"}
          </h1>

          <p className="text-sm text-[#75695f]">
            Add size, volume or shade options with price and stock.
          </p>
        </div>

        <button
          type="button"
          className={btnGhost}
          onClick={handleBack}
        >
          <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />
          Back
        </button>
      </div>

      {/* CARD */}

      <div className="rounded-[13px] border border-[#ebe3d9] bg-white p-5 shadow-[0_3px_12px_rgba(30,40,70,0.035)] sm:p-6">

        {loading ? (
          <div className="py-10 text-center text-[#75695f]">
            <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-[3px] border-[#e0d3c5] border-t-[#6f533b]" />
            <p className="text-sm">Loading product variant...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>

            <div className="grid grid-cols-1 gap-x-5 gap-y-[18px] md:grid-cols-2">

              {/* PRODUCT */}

              {!isWizard && !isEditWizard && (
                <div className="flex flex-col gap-[7px]">
                  <label htmlFor="createproductvariant-product" className={labelClass}>
                    Product <span className="text-red-600">*</span>
                  </label>

                  <select id="createproductvariant-product"
                    name="productId"
                    className={fieldClass}
                    value={formData.productId}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Product</option>

                    {products.map((product) => (
                      <option key={product._id} value={product._id}>
                        {product.productname || product.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* VARIANT TYPE */}

              <div className="flex flex-col gap-[7px]">
                <label htmlFor="createproductvariant-variant-type" className={labelClass}>
                  Variant Type <span className="text-red-600">*</span>
                </label>

                <select id="createproductvariant-variant-type"
                  name="variantType"
                  className={fieldClass}
                  value={formData.variantType}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Variant Type</option>
                  <option value="SIZE">Size</option>
                  <option value="VOLUME">Volume</option>
                  <option value="SHADE">Shade</option>
                </select>
              </div>

              {/* VARIANT NAME */}

              <div className="flex flex-col gap-[7px]">
                <label htmlFor="createproductvariant-variant-name" className={labelClass}>
                  Variant Name <span className="text-red-600">*</span>
                </label>

                <input id="createproductvariant-variant-name"
                  type="text"
                  name="variantName"
                  className={fieldClass}
                  placeholder="Example: 50ml, Large, Rose Pink"
                  value={formData.variantName}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* SKU */}

              <div className="flex flex-col gap-[7px]">
                <label htmlFor="createproductvariant-sku" className={labelClass}>
                  SKU <span className="text-red-600">*</span>
                </label>

                <input id="createproductvariant-sku"
                  type="text"
                  name="sku"
                  className={fieldClass}
                  placeholder="Enter SKU"
                  value={formData.sku}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* PRICE */}

              <div className="flex flex-col gap-[7px]">
                <label htmlFor="createproductvariant-price" className={labelClass}>
                  Price <span className="text-red-600">*</span>
                </label>

                <input id="createproductvariant-price"
                  type="number"
                  name="price"
                  className={fieldClass}
                  placeholder="Enter price"
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* STOCK */}

              <div className="flex flex-col gap-[7px]">
                <label htmlFor="createproductvariant-stock" className={labelClass}>Stock</label>

                <input id="createproductvariant-stock"
                  type="number"
                  name="stock"
                  className={fieldClass}
                  placeholder="Enter stock"
                  min="0"
                  value={formData.stock}
                  onChange={handleChange}
                />
              </div>

              {/* BARCODE */}

              <div className="flex flex-col gap-[7px]">
                <label htmlFor="createproductvariant-barcode" className={labelClass}>Barcode</label>

                <input id="createproductvariant-barcode"
                  type="text"
                  name="barcode"
                  className={fieldClass}
                  placeholder="Enter barcode"
                  value={formData.barcode}
                  onChange={handleChange}
                />
              </div>

              {/* SHADE PROFILE */}

              {formData.variantType === "SHADE" && (
                <div className="md:col-span-2 mt-2 rounded-lg border border-[#e0d3c5] bg-[#fffafb] p-4">

                  <h4 className="mb-4 text-sm font-bold text-[#5a432f]">
                    Shade Profile
                  </h4>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                    {/* HEX */}

                    <div className="flex flex-col gap-2">
                      <label htmlFor="createproductvariant-hex-color" className={labelClass}>
                        HEX Color *
                      </label>

                      <div className="flex items-center gap-3">
                        <input id="createproductvariant-hex-color"
                          type="color"
                          name="hex"
                          value={formData.shadeProfile.hex}
                          onChange={handleShadeChange}
                          className="h-11 w-16 cursor-pointer rounded border"
                        />

                        <input aria-label="#C9A080"
                          type="text"
                          name="hex"
                          value={formData.shadeProfile.hex}
                          onChange={handleShadeChange}
                          placeholder="#C9A080"
                          className={fieldClass}
                        />
                      </div>
                    </div>

                    {/* UNDERTONE */}

                    <div className="flex flex-col gap-[7px]">
                      <label htmlFor="createproductvariant-undertone" className={labelClass}>
                        Undertone *
                      </label>

                      <select id="createproductvariant-undertone"
                        name="undertone"
                        value={formData.shadeProfile.undertone}
                        onChange={handleShadeChange}
                        className={fieldClass}
                      >
                        <option value="warm">Warm</option>
                        <option value="cool">Cool</option>
                        <option value="neutral">Neutral</option>
                        <option value="olive">Olive</option>
                      </select>
                    </div>

                    {/* COLOR FAMILY */}

                    <div className="flex flex-col gap-[7px]">
                      <label htmlFor="createproductvariant-color-family" className={labelClass}>
                        Color Family
                      </label>

                      <input id="createproductvariant-color-family"
                        type="text"
                        name="colorFamily"
                        value={formData.shadeProfile.colorFamily}
                        onChange={handleShadeChange}
                        placeholder="Example: brown, pink, bronze"
                        className={fieldClass}
                      />
                    </div>

                    {/* DEPTH */}

                    <div className="flex flex-col gap-[7px]">
                      <label htmlFor="createproductvariant-depth-1-10" className={labelClass}>
                        Depth (1 - 10) *
                      </label>

                      <input id="createproductvariant-depth-1-10"
                        type="number"
                        min="1"
                        max="10"
                        step="1"
                        name="depth"
                        value={formData.shadeProfile.depth}
                        onChange={handleShadeChange}
                        className={fieldClass}
                      />
                    </div>

                    {/* FINISH */}

                    <div className="flex flex-col gap-[7px]">
                      <label htmlFor="createproductvariant-finish" className={labelClass}>
                        Finish *
                      </label>

                      <select id="createproductvariant-finish"
                        name="finish"
                        value={formData.shadeProfile.finish}
                        onChange={handleShadeChange}
                        className={fieldClass}
                      >
                        <option value="matte">Matte</option>
                        <option value="dewy">Dewy</option>
                        <option value="satin">Satin</option>
                        <option value="shimmer">Shimmer</option>
                        <option value="natural">Natural</option>
                      </select>
                    </div>

                    {/* SWATCH URL */}

                    <div className="flex flex-col gap-[7px]">
                      <label htmlFor="createproductvariant-swatch-image-url" className={labelClass}>
                        Swatch Image URL
                      </label>

                      <input id="createproductvariant-swatch-image-url"
                        type="url"
                        name="swatchUrl"
                        value={formData.shadeProfile.swatchUrl}
                        onChange={handleShadeChange}
                        placeholder="https://example.com/shade.jpg"
                        className={fieldClass}
                      />
                    </div>

                    {/* LAB L */}

                    <div className="flex flex-col gap-[7px]">
                      <label htmlFor="createproductvariant-lab-l" className={labelClass}>LAB - L *</label>

                      <input id="createproductvariant-lab-l"
                        type="number"
                        step="0.01"
                        name="l"
                        min="0"
                        max="100"
                        value={formData.shadeProfile.lab.l}
                        onChange={handleLabChange}
                        className={fieldClass}
                      />
                    </div>

                    {/* LAB A */}

                    <div className="flex flex-col gap-[7px]">
                      <label htmlFor="createproductvariant-lab-a" className={labelClass}>LAB - A *</label>

                      <input id="createproductvariant-lab-a"
                        type="number"
                        step="0.01"
                        name="a"
                        value={formData.shadeProfile.lab.a}
                        onChange={handleLabChange}
                        className={fieldClass}
                      />
                    </div>

                    {/* LAB B */}

                    <div className="flex flex-col gap-[7px]">
                      <label htmlFor="createproductvariant-lab-b" className={labelClass}>LAB - B *</label>

                      <input id="createproductvariant-lab-b"
                        type="number"
                        step="0.01"
                        name="b"
                        value={formData.shadeProfile.lab.b}
                        onChange={handleLabChange}
                        className={fieldClass}
                      />
                    </div>

                  </div>
                </div>
              )}
            </div>

            {/* BUTTONS */}

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-[#ebe3d9] pt-5">

              <button
                type="button"
                className={btnGhost}
                onClick={handleCancel}
                disabled={submitting}
              >
                Cancel
              </button>

              <button
                type="submit"
                className={btnPrimary}
                disabled={submitting || (isEditWizard && !variantId)}
              >
                <FontAwesomeIcon icon={faSave} className="mr-2" />

                {submitting
                  ? "Saving..."
                  : isEditWizard
                  ? "Update Variant"
                  : "Create Variant"}
              </button>

            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default CreateProductVariant;
