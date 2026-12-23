import React, { useEffect, useState } from "react";
import DataTable from "react-data-table-component";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faEye,
  faPenToSquare,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { makeApiRequest } from "../../AxiosServices/apiCall";

function ProductIngredients() {
  const navigate = useNavigate();

  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getIngredients();
  }, []);

  const getIngredients = async () => {
    try {
      setLoading(true);

      const [productResponse, ingredientResponse] = await Promise.all([
        makeApiRequest({ url: "getproduct?limit=10000", method: "GET" }),
        makeApiRequest({ url: "getproduct-ingredients", method: "GET" }),
      ]);

      if (
        !productResponse?.status ||
        !Array.isArray(productResponse.data)
      ) {
        setIngredients([]);
        toast.error(productResponse?.message || "Products not found");
        return;
      }

      const byProduct = new Map((ingredientResponse?.data || []).map((item) => [String(item.productId), item]));

      setIngredients(
        productResponse.data
          .filter((product) => byProduct.has(String(product._id)))
          .map((product) => ({
            ...byProduct.get(String(product._id)),
            productId: {
              _id: product._id,
              name: product.name || product.productname || "N/A",
              type: product.type || product.productType || "N/A",
            },
          }))
      );
    } catch (error) {
      console.error("Get ingredients error:", error);

      setIngredients([]);

      toast.error(
        error?.response?.data?.message ||
          "Failed to fetch product ingredients"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (productId) => {
    if (
      !window.confirm(
        "Are you sure you want to delete these ingredients?"
      )
    ) {
      return;
    }

    try {
      const response = await makeApiRequest({
        url: `deleteproduct-ingredients/${productId}`,
        method: "DELETE",
      });

      if (response?.status) {
        toast.success(
          response.message || "Ingredients deleted successfully"
        );

        getIngredients();
      } else {
        toast.error(
          response?.message || "Failed to delete ingredients"
        );
      }
    } catch (error) {
      console.error("Delete ingredients error:", error);

      toast.error(
        error?.response?.data?.message ||
          "Failed to delete ingredients"
      );
    }
  };

  const columns = [
    {
      name: "S.No",
      width: "60px",
      center: true,
      cell: (row, index) => index + 1,
    },
    {
      name: "Product Name",
      selector: (row) => row.productId?.name || "N/A",
      sortable: true,
      minWidth: "180px",
    },
    {
      name: "Product Type",
      selector: (row) => row.productId?.type || "N/A",
      sortable: true,
    },
    {
      name: "Ingredients",
      selector: (row) => row.ingredientList?.length || 0,
      center: true,
      sortable: true,
    },
    {
      name: "Key Actives",
      selector: (row) => row.keyActives?.length || 0,
      center: true,
      sortable: true,
    },
    {
      name: "Fragrance Free",
      center: true,
      cell: (row) => (
        <span
          className={`badge ${
            row.freeFrom?.fragranceFree
              ? "bg-success"
              : "bg-secondary"
          }`}
        >
          {row.freeFrom?.fragranceFree ? "Yes" : "No"}
        </span>
      ),
    },
    {
      name: "Paraben Free",
      center: true,
      cell: (row) => (
        <span
          className={`badge ${
            row.freeFrom?.parabenFree
              ? "bg-success"
              : "bg-secondary"
          }`}
        >
          {row.freeFrom?.parabenFree ? "Yes" : "No"}
        </span>
      ),
    },
    {
      name: "Actions",
      width: "150px",
      center: true,
      cell: (row) => {
        const productId = row.productId?._id;

        return (
          <div className="d-flex align-items-center justify-content-center gap-2">
            <button
              type="button"
              title="View"
              onClick={() =>
                navigate(`/view-product-ingredients/${productId}`)
              }
              style={{
                width: "34px",
                height: "34px",
                border: "none",
                borderRadius: "5px",
                backgroundColor: "#f3ebe0",
                color: "#5a432f",
              }}
            >
              <FontAwesomeIcon icon={faEye} />
            </button>

            <button
              type="button"
              title="Edit"
              onClick={() =>
                navigate(`/edit-product-ingredients/${productId}`)
              }
              style={{
                width: "34px",
                height: "34px",
                border: "none",
                borderRadius: "5px",
                backgroundColor: "#6f533b",
                color: "#fff",
              }}
            >
              <FontAwesomeIcon icon={faPenToSquare} />
            </button>

            <button
              type="button"
              title="Delete"
              onClick={() => handleDelete(productId)}
              style={{
                width: "34px",
                height: "34px",
                border: "none",
                borderRadius: "5px",
                backgroundColor: "#fdeaea",
                color: "#b3333f",
              }}
            >
              <FontAwesomeIcon icon={faTrash} />
            </button>
          </div>
        );
      },
      ignoreRowClick: true,
      allowOverflow: true,
      button: true,
    },
  ];

  return (
    <div className="container-fluid mt-3">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="mb-0">Product Ingredients</h1>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate("/create-product-ingredients")}
        >
          <FontAwesomeIcon icon={faPlus} className="me-2" />
          Add Ingredients
        </button>
      </div>

      <div className="card shadow-sm">
        <div className="card-body">
          <DataTable
            columns={columns}
            data={ingredients}
            keyField="_id"
            progressPending={loading}
            pagination
            highlightOnHover
            responsive
            persistTableHead
            noDataComponent="No product ingredients found"
          />
        </div>
      </div>
    </div>
  );
}

export default ProductIngredients;

