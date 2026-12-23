
import { readableLabel } from "../labels";
import React, { useEffect, useState } from "react";
import DataTable from "react-data-table-component";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTrash,
  faPlus,
} from "@fortawesome/free-solid-svg-icons";
import { FaEdit } from "react-icons/fa";

function ProductBasics() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  // Fetch all basic products
  const getProducts = async () => {
    try {
      setLoading(true);

      const response = await makeApiRequest({
        url: "getproduct-basics",
        method: "GET",
      });

      const result = response?.data.data || response;

      if (result?.status) {
        setProducts(result.data || []);
      } else {
        toast.error(result?.message || "Failed to fetch products");
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getProducts();
  }, []);

  // Add Basic Product
  const handleAdd = () => {
    navigate("/add-product-basic");
  };

  // Delete Basic Product


  // const handleDelete = async (id) => {
  //   const confirmDelete = window.confirm(
  //     "Are you sure you want to delete this product?"
  //   );

  //   if (!confirmDelete) return;

  //   try {
  //     const response = await makeApiRequest({
  //       url: `deleteproduct-basics/${id}`,
  //       method: "DELETE",
  //     });

  //     const result = response?.data.data || response;

  //     if (result?.status) {
  //       toast.success("Product basics deleted successfully");
  //       getProducts();
  //     } else {
  //       toast.error(result?.message || "Delete failed");
  //     }
  //   } catch (error) {
  //     toast.error(
  //       error?.response?.data?.message || "Delete failed"
  //     );
  //   }
  // };

  
  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this product basic?"
    );

    if (!confirmDelete) return;

    try {
      const response = await makeApiRequest({
        url: `deleteproduct-basics/${id}`,
        method: "DELETE",
      });

      const result = response?.data?.data || response;

      if (result?.status) {
        toast.success(
          result.message || "Product basics deleted successfully"
        );
        getProducts();
      } else {
        toast.error(result?.message || "Delete failed");
      }
    } catch (error) {
      console.error("Delete product basics error:", error);

      toast.error(
        error?.response?.data?.message || "Delete failed"
      );
    }
  };
  // Search
  const filteredProducts = products.filter((product) => {
    const searchValue = search.toLowerCase();
    const parentProduct = product.productId || {};

    return (
      parentProduct.name?.toLowerCase().includes(searchValue) ||
      parentProduct.sku?.toLowerCase().includes(searchValue) ||
      parentProduct.category?.toLowerCase().includes(searchValue) ||
      parentProduct.type?.toLowerCase().includes(searchValue) ||
      product.slug?.toLowerCase().includes(searchValue) ||
      product.brandLine?.toLowerCase().includes(searchValue)
    );
  });

  // Table columns
  const columns = [
    {
      name: "S.No",
      width: "60px",
      cell: (row) => (
        <span>{filteredProducts.indexOf(row) + 1}</span>
      ),
    },
    {
      name: "Product Name",
      minWidth: "190px",
      selector: (row) => row.productId?.name || row.productId?.productname || "Deleted product",
      cell: (row) => (
        <div className="py-2">
          <div className="fw-semibold">{row.productId?.name || row.productId?.productname || "Deleted product"}</div>
          <div className="small text-secondary">{row.productId?.sku || row.slug}</div>
        </div>
      ),
      sortable: true,
    },
    {
      name: "Type",
      minWidth: "105px",
      selector: (row) => readableLabel(row.productId?.type || row.productId?.productType) || "-",
      sortable: true,
    },
    {
      name: "Brand Line",
      minWidth: "105px",
      selector: (row) => row.brandLine || "-",
      sortable: true,
    },
    {
      name: "Category",
      minWidth: "115px",
      selector: (row) => row.productId?.category || "-",
      sortable: true,
    },
    {
      name: "Collections",
      minWidth: "160px",
      cell: (row) =>
        Array.isArray(row.collections)
          ? row.collections.join(", ")
          : "-",
    },
    {
      name: "Status",
      minWidth: "100px",
      cell: (row) => {
        const status = row.productId?.status;

        return (
          <span
            className={`badge ${status === "ACTIVE"
              ? "bg-success"
              : status === "ARCHIVED"
                ? "bg-danger"
                : "bg-warning text-dark"
              }`}
          >
            {status || "-"}
          </span>
        );
      },
      sortable: true,
    },
    {
      name: "Action",
      width: "180px",
      minWidth: "180px",
      grow: 0,
      allowOverflow: true,
      ignoreRowClick: true,
      cell: (row) => (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-start",
            gap: "8px",
            width: "100%",
            flexWrap: "nowrap",
          }}
        >
          <button
            type="button"
            onClick={() =>
              navigate(`/edit-product-basic/${row.productId?._id}`)
            }
            style={{
              flexShrink: 0,
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              padding: "6px 10px",
              backgroundColor: "#6f533b",
              color: "#fff",
              border: "none",
              borderRadius: "4px",
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            <FaEdit />
            Edit
          </button>

          <button
            type="button"
            onClick={() => handleDelete(row.productId?._id)}
            style={{
              flexShrink: 0,
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              padding: "6px 10px",
              backgroundColor: "#fdeaea",
              color: "#b3333f",
              border: "none",
              borderRadius: "4px",
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            <FontAwesomeIcon icon={faTrash} />
            Delete
          </button>
        </div>
      ),
    },
  ];

  const handleBack = () => {
    navigate("/view-product");
  };

  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="mb-0">Product Basic Details</h1>

        <div className="d-flex gap-2">
          <button type="button" className="btn btn-outline-secondary" onClick={handleBack}>
            <i className="fa fa-arrow-left me-2"></i>
            Back
          </button>
          <button type="button" className="btn btn-primary" onClick={handleAdd}>
            <FontAwesomeIcon icon={faPlus} className="me-2" />
            Add Basics
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="row mb-3">
            <div className="col-md-4">
              <input aria-label="Search product"
                type="text"
                className="form-control"
                placeholder="Search product..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <DataTable
            columns={columns}
            data={filteredProducts}
            progressPending={loading}
            pagination
            paginationPerPage={10}
            paginationRowsPerPageOptions={[10, 25, 50]}
            highlightOnHover
            responsive
            striped
            persistTableHead
            noDataComponent="No basic products found"
          />
        </div>
      </div>
    </div>
  );
}

export default ProductBasics;
