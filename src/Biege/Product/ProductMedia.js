
import React, { useEffect, useState } from "react";
import DataTable from "react-data-table-component";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faEye,
  faPenToSquare,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";

function ProductMedia() {
  const navigate = useNavigate();

  const [mediaList, setMediaList] = useState([]);
  const [loading, setLoading] = useState(false);

  const getAllProductMedia = async () => {
    try {
      setLoading(true);

      const [productResult, mediaResult] = await Promise.all([
        makeApiRequest({ url: "getproduct?limit=10000", method: "GET" }),
        makeApiRequest({ url: "getproduct-media-list", method: "GET" }),
      ]);

      if (!productResult?.status || !Array.isArray(productResult.data)) {
        setMediaList([]);
        toast.error(productResult?.message || "Products not found");
        return;
      }

      const mediaByProduct = new Map((mediaResult?.data || []).map((media) => [String(media.productId), media]));

      // A product without media is left out of the list.
      setMediaList(
        productResult.data
          .filter((product) => mediaByProduct.has(String(product._id)))
          .map((product) => ({
            ...mediaByProduct.get(String(product._id)),
            productId: product._id,
            productDetails: { _id: product._id, name: product.name || product.productname || "-" },
          }))
      );
    } catch (error) {
      console.log("Get product media error:", error);

      setMediaList([]);

      toast.error(
        error?.response?.data?.message || "Failed to fetch product media"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getAllProductMedia();
  }, []);

  const handleDelete = async (productId) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this product media?"
      )
    ) {
      return;
    }

    try {
      const result = await makeApiRequest({
        url: `deleteproduct-media/${productId}`,
        method: "DELETE",
      });

      if (result?.status) {
        toast.success(
          result.message || "Product media deleted successfully"
        );

        getAllProductMedia();
      } else {
        toast.error(result?.message || "Delete failed");
      }
    } catch (error) {
      console.log("Delete media error:", error);

      toast.error(
        error?.response?.data?.message || "Failed to delete product media"
      );
    }
  };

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
      minWidth: "180px",
    },
    {
      name: "Main Image",
      width: "120px",
      cell: (row) =>
        row.mainImage ? (
          <img
            src={row.mainImage}
            alt={row.productDetails?.name || "Product"}
            style={{
              width: "55px",
              height: "55px",
              objectFit: "contain",
              borderRadius: "5px",
            }}
          />
        ) : (
          "-"
        ),
    },
    {
      name: "Total Images",
      selector: (row) => row.images?.length || 0,
      sortable: true,
      width: "120px",
    },
    {
      name: "Video",
      width: "130px",
      cell: (row) =>
        row.video ? (
          <a href={row.video} target="_blank" rel="noreferrer">
            View Video
          </a>
        ) : (
          "-"
        ),
    },
    {
      name: "Actions",
      width: "190px",
      center: true,
      cell: (row) => {
        const productId = row.productId;

        return (
          <div
            className="d-flex align-items-center justify-content-center"
            style={{ gap: "8px", minWidth: "150px" }}
          >
            <button
              type="button"
              title="Edit Media"
              onClick={() =>
                navigate(`/edit-product-media/${productId}`)
              }
              style={{
                width: "34px",
                height: "34px",
                border: "none",
                borderRadius: "4px",
                backgroundColor: "#6f533b",
                color: "#ffffff",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                fontSize: "15px",
              }}
            >
              <FontAwesomeIcon icon={faPenToSquare} />
            </button>

            <button
              type="button"
              title="View Media"
              onClick={() =>
                navigate(`/view-product-media/${productId}`)
              }
              style={{
                width: "34px",
                height: "34px",
                border: "none",
                borderRadius: "4px",
                backgroundColor: "#f3ebe0",
                color: "#5a432f",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                fontSize: "15px",
              }}
            >
              <FontAwesomeIcon icon={faEye} />
            </button>

            <button
              type="button"
              title="Delete Media"
              onClick={() => handleDelete(productId)}
              style={{
                width: "34px",
                height: "34px",
                border: "none",
                borderRadius: "4px",
                backgroundColor: "#fdeaea",
                color: "#b3333f",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                fontSize: "15px",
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
    <div className="container-fluid py-3">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="mb-0">Product Media</h1>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate("/create-product-media")}
        >
          <FontAwesomeIcon icon={faPlus} className="me-2" />
          Add Media
        </button>
      </div>

      <div className="card shadow-sm">
        <div className="card-body">
          <DataTable
            columns={columns}
            data={mediaList}
            keyField="productId"
            progressPending={loading}
            pagination
            paginationPerPage={10}
            paginationRowsPerPageOptions={[10, 25, 50]}
            highlightOnHover
            responsive
            persistTableHead
            noDataComponent="No product media found"
          />
        </div>
      </div>
    </div>
  );
}

export default ProductMedia;
