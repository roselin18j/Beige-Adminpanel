import React, {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";
import DataTable from "react-data-table-component";
import { toast } from "react-toastify";
import {
    FaSyncAlt,
    FaStar,
    FaCheckCircle,
    FaTimesCircle,
    FaEye,
    FaReply,
    FaImage,
    FaFlag,
    FaThumbtack,
    FaSearch,
    FaUser,
    FaShoppingBag,
} from "react-icons/fa";
import { makeApiRequest } from "../../AxiosServices/apiCall";


const theme = {
    headBg: "#f0e5d3",
    headText: "#6f533b",
    navy: "#2f2822",
    muted: "#75695f",
    border: "#ebe3d9",
};

const inputCls =
    "w-full rounded-[10px] border border-[#ebe3d9] bg-[#faf7f3] px-3.5 py-2.5 text-sm text-[#2f2822] outline-none transition placeholder:text-[#a3958a] disabled:cursor-not-allowed disabled:bg-[#ebe3d9]";

const labelCls =
    "mb-1.5 block text-[13px] font-semibold text-[#2f2822]";

const btnBase =
    "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-[18px] py-[9px] text-[13px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-60";

const btnPrimary =
    `${btnBase} bg-[#6f533b] text-white shadow-[0_6px_14px_rgba(111,83,59,0.2)]`;

const btnOutline =
    `${btnBase} border border-[#ebe3d9] bg-white text-[#5a432f] hover:border-[#6f533b] hover:bg-[#fff9ef]`;

const actBase =
    "inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition";

const detailLabel = "text-[13px] font-bold text-[#2f2822]";
const detailValue = "mt-1 break-words text-sm text-[#5a432f]";

// ================= STATUS =================

const statusColors = {
    PENDING: "bg-[#fff3d6] text-[#b7791f]",
    APPROVED: "bg-[#e1f6ea] text-[#1f9d62]",
    REJECTED: "bg-[#fdeaea] text-[#d64550]",
};

const renderStatus = (value) => {
    const key = String(value || "").toUpperCase();

    return (
        <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[12px] font-bold tracking-wide ${statusColors[key] || "bg-[#ebe3d9] text-[#75695f]"
                }`}
        >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {key || "N/A"}
        </span>
    );
};

// ================= TABLE STYLES =================

const tableCustomStyles = {
    table: {
        style: {
            backgroundColor: "#ffffff",
        },
    },
    headRow: {
        style: {
            backgroundColor: theme.headBg,
            borderBottom: "none",
            minHeight: "50px",
        },
    },
    headCells: {
        style: {
            fontSize: "12px",
            fontWeight: "700",
            letterSpacing: "0.05em",
            textTransform: "uppercase",
            color: theme.headText,
            paddingLeft: "14px",
            paddingRight: "14px",
        },
    },
    rows: {
        style: {
            minHeight: "78px",
            fontSize: "13px",
            color: theme.navy,
            "&:not(:last-of-type)": {
                borderBottom: `1px solid ${theme.border}`,
            },
        },
        highlightOnHoverStyle: {
            backgroundColor: "#fff9ef",
            transitionDuration: "0.15s",
            outline: "none",
        },
    },
    cells: {
        style: {
            paddingLeft: "14px",
            paddingRight: "14px",
        },
    },
    pagination: {
        style: {
            borderTop: `1px solid ${theme.border}`,
            minHeight: "58px",
            fontSize: "13px",
            color: theme.muted,
        },
    },
};

// ================= HELPERS =================

const getPayload = (response) =>
    response?.data?.data ?? response?.data ?? response ?? {};

const getArray = (payload) => {
    if (Array.isArray(payload)) return payload;

    for (const key of ["reviews", "items", "data"]) {
        if (Array.isArray(payload?.[key])) return payload[key];
    }

    return [];
};

const normalize = (value) =>
    String(value || "").toUpperCase();

const dateTime = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
};

const useDebouncedValue = (value, delay = 400) => {
    const [debounced, setDebounced] = useState(value);

    useEffect(() => {
        const timer = setTimeout(
            () => setDebounced(value),
            delay
        );

        return () => clearTimeout(timer);
    }, [value, delay]);

    return debounced;
};

const getId = (value) =>
    typeof value === "object"
        ? value?._id
        : value;

const getProductName = (row) =>
    row.productId?.productname ||
    row.product?.productname ||
    row.productName ||
    "N/A";

const getCustomerName = (row) => {
    const customer =
        row.userId ||
        row.customer ||
        row.user ||
        {};

    return (
        customer.username ||
        customer.name ||
        [customer.firstname, customer.lastname]
            .filter(Boolean)
            .join(" ") ||
        row.customerName ||
        "N/A"
    );
};

const getCustomerEmail = (row) =>
    row.userId?.email ||
    row.customer?.email ||
    row.user?.email ||
    row.customerEmail ||
    "N/A";

const getPhotos = (row) =>
    Array.isArray(row.photos)
        ? row.photos
        : Array.isArray(row.images)
            ? row.images
            : [];

// ================= STAR RATING =================

const StarRating = ({ rating = 0 }) => {
    const value = Math.max(
        0,
        Math.min(5, Number(rating) || 0)
    );

    return (
        <div className="flex items-center gap-1 whitespace-nowrap">
            <div className="flex gap-0.5 text-[#d69a36]">
                {[1, 2, 3, 4, 5].map((star) => (
                    <FaStar
                        key={star}
                        size={13}
                        className={
                            star <= value
                                ? "text-[#d69a36]"
                                : "text-[#ebe3d9]"
                        }
                    />
                ))}
            </div>

            <span className="text-xs font-semibold text-[#5a432f]">
                {value.toFixed(1)}
            </span>
        </div>
    );
};

// ================= MODAL =================

function Modal({
    title,
    onClose,
    size = "max-w-2xl",
    children,
    footer,
}) {
    return (
        <div
            className="fixed inset-0 z-[1050] flex items-center justify-center overflow-y-auto bg-[#2f2822]/45 p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <div
                className={`w-full ${size} overflow-hidden rounded-2xl bg-white shadow-[0_20px_50px_rgba(60,45,32,0.2)]`}
            >
                <div className="flex items-center justify-between bg-[#5a432f] px-6 py-[18px]">
                    <h5 className="text-lg font-bold text-white">
                        {title}
                    </h5>

                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer text-2xl leading-none text-white"
                    >
                        &times;
                    </button>
                </div>

                <div className="max-h-[70vh] overflow-y-auto p-6">
                    {children}
                </div>

                <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#ebe3d9] px-6 py-4">
                    {footer}
                </div>
            </div>
        </div>
    );
}

// ================= FILTER CONFIG =================

const EMPTY_FILTERS = {
    search: "",
    status: "",
    rating: "",
    startDate: "",
    endDate: "",
};

const FILTER_CONFIG = {
    all: {
        label: "All Reviews",
    },
    pending: {
        label: "Pending Reviews",
    },
    approved: {
        label: "Approved Reviews",
    },
    rejected: {
        label: "Rejected Reviews",
    },
    flagged: {
        label: "Flagged Reviews",
    },
    featured: {
        label: "Featured Reviews",
    },
};

const buildQuery = (filters, tab) => {
    const params = new URLSearchParams();
    const tabStatus = {
        pending: "PENDING",
        approved: "APPROVED",
        rejected: "REJECTED",
    }[tab];

    if (filters.search.trim()) {
        params.set("search", filters.search.trim());
    }

    if (tabStatus) {
        params.set("status", tabStatus);
    } else if (filters.status) {
        params.set("status", filters.status);
    }

    if (filters.rating) {
        params.set("rating", filters.rating);
    }

    if (filters.startDate) {
        params.set("startDate", filters.startDate);
    }

    if (filters.endDate) {
        params.set("endDate", filters.endDate);
    }

    if (tab === "flagged") {
        params.set("isFlagged", "true");
    }

    if (tab === "featured") {
        params.set("isFeatured", "true");
    }

    const query = params.toString();

    return query ? `?${query}` : "";
};

// ================= FILTER CARD =================

const FilterCard = ({
    values,
    onChange,
    onClear,
}) => {
    const hasFilters = Object.values(values).some(
        (value) => String(value).trim() !== ""
    );

    return (
        <div className="mb-4 rounded-2xl border border-[#ebe3d9] bg-white p-6 shadow-[0_4px_18px_rgba(60,45,32,0.04)]">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div className="w-full max-w-[400px]">
                    <label htmlFor="reviewsmanagement-search-reviews" className={labelCls}>
                        Search Reviews
                    </label>

                    <div className="relative">
                        <FaSearch className="absolute left-3 top-3.5 text-[#a3958a]" />

                        <input id="reviewsmanagement-search-reviews"
                            type="text"
                            className={`${inputCls} pl-9`}
                            placeholder="Search product, customer or review..."
                            value={values.search}
                            onChange={(event) =>
                                onChange("search", event.target.value)
                            }
                        />
                    </div>
                </div>

                <button
                    type="button"
                    className={btnOutline}
                    onClick={onClear}
                    disabled={!hasFilters}
                >
                    <FaSyncAlt size={12} />
                    Clear Filters
                </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <div>
                    <label htmlFor="reviewsmanagement-review-status" className={labelCls}>
                        Review Status
                    </label>

                    <select id="reviewsmanagement-review-status"
                        className={inputCls}
                        value={values.status}
                        onChange={(event) =>
                            onChange("status", event.target.value)
                        }
                    >
                        <option value="">All Status</option>
                        <option value="PENDING">Pending</option>
                        <option value="APPROVED">Approved</option>
                        <option value="REJECTED">Rejected</option>
                    </select>
                </div>

                <div>
                    <label htmlFor="reviewsmanagement-star-rating" className={labelCls}>
                        Star Rating
                    </label>

                    <select id="reviewsmanagement-star-rating"
                        className={inputCls}
                        value={values.rating}
                        onChange={(event) =>
                            onChange("rating", event.target.value)
                        }
                    >
                        <option value="">All Ratings</option>
                        {[5, 4, 3, 2, 1].map((rating) => (
                            <option key={rating} value={rating}>
                                {rating} Stars
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label htmlFor="reviewsmanagement-from-date" className={labelCls}>
                        From Date
                    </label>

                    <input id="reviewsmanagement-from-date"
                        type="date"
                        className={inputCls}
                        value={values.startDate}
                        max={values.endDate || undefined}
                        onChange={(event) =>
                            onChange("startDate", event.target.value)
                        }
                    />
                </div>

                <div>
                    <label htmlFor="reviewsmanagement-to-date" className={labelCls}>
                        To Date
                    </label>

                    <input id="reviewsmanagement-to-date"
                        type="date"
                        className={inputCls}
                        value={values.endDate}
                        min={values.startDate || undefined}
                        onChange={(event) =>
                            onChange("endDate", event.target.value)
                        }
                    />
                </div>
            </div>
        </div>
    );
};

// ================= TABLE CARD =================

const TableCard = ({
    title,
    description,
    count,
    children,
}) => (
    <div className="overflow-hidden rounded-2xl border border-[#ebe3d9] bg-white shadow-[0_4px_18px_rgba(60,45,32,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#ebe3d9] px-6 py-[18px]">
            <div>
                <h5 className="text-lg font-bold text-[#2f2822]">
                    {title}
                </h5>

                {description && (
                    <p className="mt-0.5 text-xs text-[#75695f]">
                        {description}
                    </p>
                )}
            </div>

            <span className="rounded-[10px] bg-[#f0e5d3] px-3.5 py-1.5 text-xs font-bold text-[#6f533b]">
                Total Records: {count}
            </span>
        </div>

        {children}
    </div>
);

// ================= MAIN COMPONENT =================

const ReviewsManagement = () => {
    const [reviews, setReviews] = useState([]);

    const [loading, setLoading] = useState(false);

    const [actionLoading, setActionLoading] = useState(false);

    const [activeTab, setActiveTab] = useState("all");

    const [filters, setFilters] = useState({
        ...EMPTY_FILTERS,
    });

    const [selectedReview, setSelectedReview] =
        useState(null);

    const [showReplyModal, setShowReplyModal] =
        useState(false);

    const [replyMessage, setReplyMessage] = useState("");

    const [replyReview, setReplyReview] = useState(null);

    const [showRejectModal, setShowRejectModal] =
        useState(false);

    const [rejectReason, setRejectReason] = useState("");

    const [rejectReview, setRejectReview] = useState(null);

    const debouncedFilters = useDebouncedValue(filters, 400);

    // ================= FILTER HANDLERS =================

    const updateFilter = (key, value) => {
        setFilters((prev) => ({
            ...prev,
            [key]: value,
        }));
    };

    const clearFilters = () => {
        setFilters({ ...EMPTY_FILTERS });
    };

    const query = useMemo(
        () => buildQuery(debouncedFilters, activeTab),
        [debouncedFilters, activeTab]
    );

    // A new filter or tab starts from page 1 again.
    const [paging, setPaging] = useState({ query, page: 1 });
    const [pageSize, setPageSize] = useState(10);
    const [total, setTotal] = useState(0);
    const [summary, setSummary] = useState({});
    const page = paging.query === query ? paging.page : 1;

    // ================= FETCH REVIEWS =================

    const fetchReviews = useCallback(async () => {
        setLoading(true);

        try {
            const response = await makeApiRequest({
                url: `reviews${query ? `${query}&` : "?"}page=${page}&limit=${pageSize}`,
                method: "GET",
            });

            const payload = getPayload(response);

            setReviews(getArray(payload));
            setTotal(response?.pagination?.total ?? 0);
            setSummary(response?.summary || {});
        } catch (error) {
            console.error("Reviews fetch error:", error);

            toast.error(
                error?.response?.data?.message ||
                error?.message ||
                "Unable to load reviews"
            );
        } finally {
            setLoading(false);
        }
    }, [query, page, pageSize]);

    useEffect(() => {
        fetchReviews();
    }, [fetchReviews]);

    // ================= REVIEW ACTIONS =================

    const handleApprove = async (review) => {
        if (!window.confirm("Are you sure you want to approve this review?")) {
            return;
        }

        setActionLoading(true);

        try {
            const response = await makeApiRequest({
                url: `reviews/approve/${review._id}`,
                method: "PATCH",
            });

            toast.success(
                getPayload(response)?.message ||
                "Review approved successfully"
            );

            setSelectedReview(null);

            await fetchReviews();
        } catch (error) {
            console.error("Approve review error:", error);

            toast.error(
                error?.response?.data?.message ||
                "Unable to approve review"
            );
        } finally {
            setActionLoading(false);
        }
    };

    const openRejectModal = (review) => {
        setRejectReview(review);
        setRejectReason("");
        setShowRejectModal(true);
    };

    const handleReject = async (event) => {
        event.preventDefault();

        if (!rejectReview) return;

        if (!rejectReason.trim()) {
            toast.error("Please enter a rejection reason");
            return;
        }

        setActionLoading(true);

        try {
            const response = await makeApiRequest({
                url: `reviews/reject/${rejectReview._id}`,
                method: "PATCH",
                data: {
                    reason: rejectReason.trim(),
                },
            });

            toast.success(
                getPayload(response)?.message ||
                "Review rejected successfully"
            );

            setShowRejectModal(false);
            setRejectReview(null);
            setSelectedReview(null);

            await fetchReviews();
        } catch (error) {
            console.error("Reject review error:", error);

            toast.error(
                error?.response?.data?.message ||
                "Unable to reject review"
            );
        } finally {
            setActionLoading(false);
        }
    };

    // ================= PUBLIC REPLY =================

    const openReplyModal = (review) => {
        setReplyReview(review);
        setReplyMessage(review.adminReply?.message || "");
        setShowReplyModal(true);
    };

    const handlePublicReply = async (event) => {
        event.preventDefault();

        if (!replyReview) return;

        if (!replyMessage.trim()) {
            toast.error("Please enter your reply");
            return;
        }

        setActionLoading(true);

        try {
            const response = await makeApiRequest({
                url: `reviews/reply/${replyReview._id}`,
                method: "POST",
                data: {
                    message: replyMessage.trim(),
                },
            });

            toast.success(
                getPayload(response)?.message ||
                "Public reply submitted successfully"
            );

            setShowReplyModal(false);
            setReplyReview(null);
            setReplyMessage("");

            await fetchReviews();
        } catch (error) {
            console.error("Review reply error:", error);

            toast.error(
                error?.response?.data?.message ||
                "Unable to submit reply"
            );
        } finally {
            setActionLoading(false);
        }
    };

    // ================= FEATURE REVIEW =================

    const handleFeature = async (review) => {
        const nextValue = !review.isFeatured;

        setActionLoading(true);

        try {
            const response = await makeApiRequest({
                url: `reviews/feature/${review._id}`,
                method: "PATCH",
                data: {
                    isFeatured: nextValue,
                },
            });

            toast.success(
                getPayload(response)?.message ||
                (nextValue
                    ? "Review featured successfully"
                    : "Review removed from featured reviews")
            );

            setSelectedReview(null);

            await fetchReviews();
        } catch (error) {
            console.error("Feature review error:", error);

            toast.error(
                error?.response?.data?.message ||
                "Unable to update featured review"
            );
        } finally {
            setActionLoading(false);
        }
    };

    // ================= VIEW DETAILS =================

    const openDetails = (review) => {
        setSelectedReview(review);
    };

    const closeDetails = () => {
        setSelectedReview(null);
    };

    // ================= TABLE COLUMNS =================

    const columns = [
        {
            name: "Product",
            minWidth: "140px",
            selector: (row) => getProductName(row),
            cell: (row) => (
                <div>
                    <p className="font-bold text-[#6f533b]">
                        {getProductName(row)}
                    </p>

                </div>
            ),
        },

        {
            name: "Customer",
            minWidth: "185px",
            selector: (row) => getCustomerName(row),
            cell: (row) => (
                <div>
                    <p className="font-semibold text-[#2f2822]">
                        {getCustomerName(row)}
                    </p>

                    <p className="mt-1 text-[12px] text-[#75695f]">
                        {getCustomerEmail(row)}
                    </p>
                </div>
            ),
        },

        {
            name: "Rating",
            minWidth: "125px",
            selector: (row) => Number(row.rating || 0),
            cell: (row) => (
                <StarRating rating={row.rating} />
            ),
        },

        {
            name: "Review",
            minWidth: "165px",
            selector: (row) => row.reviewText || row.comment || "",
            cell: (row) => (
                <p
                    className="max-w-[220px] truncate text-xs text-[#5a432f]"
                    title={row.reviewText || row.comment || ""}
                >
                    {row.reviewText || row.comment || "No review text"}
                    {getPhotos(row).length > 0 && <span className="mt-1 flex items-center gap-1 text-[#6f533b]"><FaImage /> {getPhotos(row).length}</span>}
                </p>
            ),
        },


        {
            name: "Purchase",
            minWidth: "110px",
            cell: (row) =>
                row.isVerifiedPurchase ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#e1f6ea] px-2.5 py-1 text-[12px] font-bold text-[#1f9d62]">
                        <FaCheckCircle />
                        Verified
                    </span>
                ) : (
                    <span className="rounded-full bg-[#ebe3d9] px-2.5 py-1 text-[12px] font-bold text-[#75695f]">
                        Unverified
                    </span>
                ),
        },

        {
            name: "Status",
            minWidth: "130px",
            selector: (row) => row.status || "PENDING",
            cell: (row) => (
                <div className="flex flex-col items-start gap-1 py-1">
                    {renderStatus(row.status)}
                    {row.isFlagged && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#fdeaea] px-2.5 py-1 text-[12px] font-bold text-[#d64550]">
                            <FaFlag /> Flagged
                        </span>
                    )}
                </div>
            ),
        },


        {
            name: "Date",
            minWidth: "100px",
            selector: (row) => row.createdAt || "",
            cell: (row) => (
                <span className="text-xs text-[#75695f]">
                    {dateTime(row.createdAt).split(",")[0]}
                </span>
            ),
        },

        {
            name: "Actions",
            minWidth: "155px",
            cell: (row) => (
                <div className="flex gap-1.5">
                    <button
                        type="button"
                        onClick={() => openDetails(row)}
                        className={`${actBase} border border-[#ebe3d9] bg-white text-[#6f533b] hover:bg-[#fff9ef]`}
                        title="View review"
                    >
                        <FaEye />
                        View
                    </button>

                    {normalize(row.status) === "PENDING" && (
                        <>
                            <button
                                type="button"
                                onClick={() => handleApprove(row)}
                                disabled={actionLoading}
                                className={`${actBase} bg-[#e1f6ea] text-[#1f9d62]`}
                                title="Approve review"
                            >
                                <FaCheckCircle />
                            </button>

                            <button
                                type="button"
                                onClick={() => openRejectModal(row)}
                                disabled={actionLoading}
                                className={`${actBase} bg-[#fdeaea] text-[#d64550]`}
                                title="Reject review"
                            >
                                <FaTimesCircle />
                            </button>
                        </>
                    )}

                    {normalize(row.status) === "APPROVED" && (
                        <button
                            type="button"
                            onClick={() => openReplyModal(row)}
                            disabled={actionLoading}
                            className={`${actBase} bg-[#f0e5d3] text-[#6f533b]`}
                            title="Public reply"
                        >
                            <FaReply />
                        </button>
                    )}
                </div>
            ),
        },
    ];

    // ================= TABLE PROPS =================

    const tableProps = {
        customStyles: tableCustomStyles,
        progressPending: loading,
        progressComponent: (
            <div className="p-[30px] text-[#75695f]">
                Loading reviews...
            </div>
        ),
        pagination: true,
        paginationServer: true,
        paginationTotalRows: total,
        paginationPerPage: pageSize,
        paginationDefaultPage: page,
        paginationResetDefaultPage: page === 1,
        onChangePage: (next) => setPaging({ query, page: next }),
        onChangeRowsPerPage: (size) => { setPageSize(size); setPaging({ query, page: 1 }); },
        paginationRowsPerPageOptions: [10, 20, 50],
        highlightOnHover: true,
        responsive: true,
        persistTableHead: true,
    };

    // ================= SUMMARY CARDS =================

    const summaryCards = [
        {
            title: "Total Reviews",
            value: summary.totalReviews ?? 0,
            icon: FaStar,
            color: "bg-[#f0e5d3] text-[#6f533b]",
            tab: "all",
        },
        {
            title: "Pending Reviews",
            value: summary.pending ?? 0,
            icon: FaEye,
            color: "bg-[#fff3d6] text-[#b7791f]",
            tab: "pending",
        },
        {
            title: "Approved Reviews",
            value: summary.approved ?? 0,
            icon: FaCheckCircle,
            color: "bg-[#e1f6ea] text-[#1f9d62]",
            tab: "approved",
        },
        {
            title: "Flagged Reviews",
            value: summary.flagged ?? 0,
            icon: FaFlag,
            color: "bg-[#fdeaea] text-[#d64550]",
            tab: "flagged",
        },
    ];

    const tabs = [
        { key: "all", label: "All Reviews" },
        { key: "pending", label: "Pending" },
        { key: "approved", label: "Approved" },
        { key: "rejected", label: "Rejected" },
        { key: "flagged", label: "Flagged" },
        { key: "featured", label: "Featured" },
    ];

    // ================= DETAILS =================

    const photos = selectedReview
        ? getPhotos(selectedReview)
        : [];

    // ================= RENDER =================

    return (
        <div className="min-h-screen bg-[#faf7f3] p-4 text-[#2f2822] md:p-7">

            {/* HEADER */}

            <div className="mb-6 flex flex-wrap items-start justify-between gap-3.5">
                <div>
                    <h1 className="mb-1 text-[28px] font-bold text-black">
                        Reviews Management
                    </h1>

                    <p className="text-sm text-black">
                        Manage customer reviews, ratings, moderation and public replies
                    </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                    <button
                        type="button"
                        className={btnOutline}
                        onClick={fetchReviews}
                        disabled={loading}
                    >
                        <FaSyncAlt
                            size={12}
                            className={loading ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>
                </div>
            </div>

            {/* SUMMARY CARDS */}

            <div className="mb-5 stat-grid grid grid-cols-2 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {summaryCards.map((card) => {
                    const Icon = card.icon;

                    return (
                        <div
                            key={card.title}
                            onClick={() => {
                                setActiveTab(card.tab);
                                setFilters({ ...EMPTY_FILTERS });
                            }}
                            className="cursor-pointer rounded-2xl border border-[#ebe3d9] bg-white p-5 shadow-[0_4px_18px_rgba(60,45,32,0.04)] transition hover:border-[#6f533b]"
                        >
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-semibold text-[#75695f]">
                                        {card.title}
                                    </p>

                                    <h3 className="mt-2 text-2xl font-bold text-[#2f2822]">
                                        {card.value}
                                    </h3>
                                </div>

                                <div
                                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${card.color}`}
                                >
                                    <Icon size={20} />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* TABS */}

            <div className="mb-4 flex gap-2 overflow-x-auto rounded-2xl border border-[#ebe3d9] bg-white p-2 shadow-[0_4px_18px_rgba(60,45,32,0.04)]">
                {tabs.map(({ key, label }) => {
                    const active = activeTab === key;

                    return (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setActiveTab(key)}
                            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-[10px] px-[18px] py-[9px] text-[13px] font-semibold transition ${active
                                ? "bg-[#6f533b] text-white shadow-[0_6px_14px_rgba(111,83,59,0.2)]"
                                : "text-[#5a432f] hover:bg-[#fff9ef]"
                                }`}
                        >
                            {label}
                        </button>
                    );
                })}
            </div>

            {/* FILTERS */}

            <FilterCard
                values={filters}
                onChange={updateFilter}
                onClear={clearFilters}
            />

            {/* REVIEW TABLE */}

            <TableCard
                title={FILTER_CONFIG[activeTab].label}
                description="Customer product reviews, ratings, purchase verification and moderation status."
                count={total}
            >
                <DataTable
                    {...tableProps}
                    columns={columns}
                    data={reviews}
                    noDataComponent={
                        <div className="p-10 text-[#75695f]">
                            No reviews found
                        </div>
                    }
                />
            </TableCard>

            {/* ================= REVIEW DETAILS MODAL ================= */}

            {selectedReview && (
                <Modal
                    title="Review Details"
                    size="max-w-3xl"
                    onClose={closeDetails}
                    footer={
                        <>
                            <button
                                type="button"
                                className={btnOutline}
                                onClick={closeDetails}
                            >
                                Close
                            </button>

                            {normalize(selectedReview.status) === "PENDING" && (
                                <>
                                    <button
                                        type="button"
                                        className={`${btnBase} bg-[#fdeaea] text-[#d64550]`}
                                        onClick={() => openRejectModal(selectedReview)}
                                        disabled={actionLoading}
                                    >
                                        <FaTimesCircle />
                                        Reject
                                    </button>

                                    <button
                                        type="button"
                                        className={btnPrimary}
                                        onClick={() => handleApprove(selectedReview)}
                                        disabled={actionLoading}
                                    >
                                        <FaCheckCircle />
                                        Approve Review
                                    </button>
                                </>
                            )}
                        </>
                    }
                >
                    <div className="space-y-5">

                        {/* CUSTOMER AND PRODUCT */}

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                            <div className="rounded-xl border border-[#ebe3d9] p-4">
                                <div className="mb-2 flex items-center gap-2 text-[#6f533b]">
                                    <FaUser />
                                    <p className={detailLabel}>Customer Details</p>
                                </div>

                                <p className={detailValue}>
                                    {getCustomerName(selectedReview)}
                                </p>

                                <p className={detailValue}>
                                    {getCustomerEmail(selectedReview)}
                                </p>

                                <div className="mt-3">
                                    {selectedReview.isVerifiedPurchase ? (
                                        <span className="rounded-full bg-[#e1f6ea] px-3 py-1 text-[12px] font-bold text-[#1f9d62]">
                                            <FaCheckCircle className="mr-1 inline" />
                                            Verified Purchase
                                        </span>
                                    ) : (
                                        <span className="rounded-full bg-[#ebe3d9] px-3 py-1 text-[12px] font-bold text-[#75695f]">
                                            Unverified Purchase
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="rounded-xl border border-[#ebe3d9] p-4">
                                <div className="mb-2 flex items-center gap-2 text-[#6f533b]">
                                    <FaShoppingBag />
                                    <p className={detailLabel}>Product Details</p>
                                </div>

                                <p className={detailValue}>
                                    {getProductName(selectedReview)}
                                </p>

                                <p className={detailValue}>
                                    Product ID:{" "}
                                    {getId(selectedReview.productId) || "N/A"}
                                </p>

                                <p className={detailValue}>
                                    Review Date: {dateTime(selectedReview.createdAt)}
                                </p>
                            </div>
                        </div>

                        {/* RATING */}

                        <div className="rounded-xl border border-[#ebe3d9] p-4">
                            <p className={detailLabel}>Customer Rating</p>

                            <div className="mt-2">
                                <StarRating rating={selectedReview.rating} />
                            </div>
                        </div>

                        {/* REVIEW TEXT */}

                        <div className="rounded-xl border border-[#ebe3d9] p-4">
                            <p className={detailLabel}>Review Description</p>

                            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#5a432f]">
                                {selectedReview.reviewText ||
                                    selectedReview.comment ||
                                    "No review description"}
                            </p>
                        </div>

                        {/* CUSTOMER PHOTOS */}

                        {photos.length > 0 && (
                            <div className="rounded-xl border border-[#ebe3d9] p-4">
                                <p className={detailLabel}>
                                    Customer Photos ({photos.length})
                                </p>

                                <div className="mt-3 flex flex-wrap gap-3">
                                    {photos.map((photo, index) => {
                                        const imageUrl =
                                            typeof photo === "string"
                                                ? photo
                                                : photo?.url || photo?.media;

                                        return imageUrl ? (
                                            <a
                                                key={index}
                                                href={imageUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="block"
                                            >
                                                <img
                                                    src={imageUrl}
                                                    alt={`Review ${index + 1}`}
                                                    className="h-24 w-24 rounded-xl border border-[#ebe3d9] object-cover"
                                                />
                                            </a>
                                        ) : null;
                                    })}
                                </div>
                            </div>
                        )}

                        {/* MODERATION */}

                        <div className="rounded-xl border border-[#ebe3d9] p-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <p className={detailLabel}>Review Status</p>
                                    <div className="mt-2">
                                        {renderStatus(selectedReview.status)}
                                    </div>
                                </div>

                                <div>
                                    <p className={detailLabel}>Moderation</p>

                                    <div className="mt-2">
                                        {selectedReview.isFlagged ? (
                                            <span className="rounded-full bg-[#fdeaea] px-3 py-1 text-[12px] font-bold text-[#d64550]">
                                                <FaFlag className="mr-1 inline" />
                                                Flagged
                                            </span>
                                        ) : (
                                            <span className="rounded-full bg-[#e1f6ea] px-3 py-1 text-[12px] font-bold text-[#1f9d62]">
                                                Clear
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {selectedReview.isFlagged && (
                                <div className="mt-3 rounded-lg bg-[#fff3d6] p-3">
                                    <p className="text-xs font-bold text-[#b7791f]">
                                        Moderation Warning
                                    </p>

                                    <p className="mt-1 text-xs text-[#5a432f]">
                                        {(selectedReview.flagReason || []).join(", ") ||
                                            selectedReview.flagReason ||
                                            "This review has been flagged for admin verification."}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* FEATURE REVIEW */}

                        {normalize(selectedReview.status) === "APPROVED" && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ebe3d9] p-4">
                                <div>
                                    <p className={detailLabel}>
                                        Featured Review
                                    </p>

                                    <p className="mt-1 text-xs text-[#75695f]">
                                        Highlight this review on the product page.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    disabled={actionLoading}
                                    onClick={() => handleFeature(selectedReview)}
                                    className={btnPrimary}
                                >
                                    <FaThumbtack />
                                    {selectedReview.isFeatured
                                        ? "Remove Featured"
                                        : "Feature Review"}
                                </button>
                            </div>
                        )}

                        {/* EXISTING PUBLIC REPLY */}

                        {selectedReview.adminReply?.message && (
                            <div className="rounded-xl border border-[#ebe3d9] bg-[#fff9ef] p-4">
                                <p className={detailLabel}>
                                    Admin Public Reply
                                </p>

                                <p className="mt-2 text-sm text-[#5a432f]">
                                    {selectedReview.adminReply.message}
                                </p>

                                <p className="mt-2 text-[12px] text-[#75695f]">
                                    {dateTime(selectedReview.adminReply.repliedAt)}
                                </p>
                            </div>
                        )}

                        {normalize(selectedReview.status) === "APPROVED" && (
                            <button
                                type="button"
                                onClick={() => openReplyModal(selectedReview)}
                                className={btnPrimary}
                            >
                                <FaReply />
                                {selectedReview.adminReply?.message
                                    ? "Update Public Reply"
                                    : "Reply Publicly"}
                            </button>
                        )}
                    </div>
                </Modal>
            )}

            {/* ================= REPLY MODAL ================= */}

            {showReplyModal && replyReview && (
                <Modal
                    title="Reply to Customer Review"
                    size="max-w-xl"
                    onClose={() => {
                        if (actionLoading) return;
                        setShowReplyModal(false);
                        setReplyReview(null);
                    }}
                    footer={
                        <>
                            <button
                                type="button"
                                className={btnOutline}
                                disabled={actionLoading}
                                onClick={() => {
                                    setShowReplyModal(false);
                                    setReplyReview(null);
                                }}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                form="review-reply-form"
                                className={btnPrimary}
                                disabled={actionLoading}
                            >
                                <FaReply />
                                {actionLoading ? "Submitting..." : "Submit Reply"}
                            </button>
                        </>
                    }
                >
                    <form
                        id="review-reply-form"
                        onSubmit={handlePublicReply}
                        className="space-y-4"
                    >
                        <div className="rounded-xl bg-[#faf7f3] p-4">
                            <p className={detailLabel}>
                                Customer Review
                            </p>

                            <p className="mt-2 text-sm text-[#5a432f]">
                                {replyReview.reviewText ||
                                    replyReview.comment ||
                                    "No review text"}
                            </p>
                        </div>

                        <div>
                            <label htmlFor="reviewsmanagement-public-reply" className={labelCls}>
                                Public Reply *
                            </label>

                            <textarea id="reviewsmanagement-public-reply"
                                className={inputCls}
                                rows={5}
                                placeholder="Write your reply to the customer..."
                                value={replyMessage}
                                onChange={(event) =>
                                    setReplyMessage(event.target.value)
                                }
                                required
                            />
                        </div>

                        <p className="text-xs text-[#75695f]">
                            This response will be visible publicly below the customer review.
                        </p>
                    </form>
                </Modal>
            )}


            {showRejectModal && rejectReview && (
                <Modal
                    title="Reject Customer Review"
                    size="max-w-xl"
                    onClose={() => {
                        if (actionLoading) return;
                        setShowRejectModal(false);
                        setRejectReview(null);
                    }}
                    footer={
                        <>
                            <button
                                type="button"
                                className={btnOutline}
                                disabled={actionLoading}
                                onClick={() => {
                                    setShowRejectModal(false);
                                    setRejectReview(null);  
                                }}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                form="review-reject-form"
                                className={`${btnBase} bg-[#d64550] text-white`}
                                disabled={actionLoading}
                            >
                                <FaTimesCircle />
                                {actionLoading ? "Rejecting..." : "Reject Review"}
                            </button>
                        </>
                    }
                >
                    <form
                        id="review-reject-form"
                        onSubmit={handleReject}
                        className="space-y-4"
                    >
                        <div className="rounded-xl bg-[#faf7f3] p-4">
                            <p className={detailLabel}>
                                Product: {getProductName(rejectReview)}
                            </p>

                            <p className="mt-2 text-sm text-[#5a432f]">
                                {rejectReview.reviewText ||
                                    rejectReview.comment ||
                                    "No review text"}
                            </p>
                        </div>

                        <div>
                            <label htmlFor="reviewsmanagement-rejection-reason" className={labelCls}>
                                Rejection Reason *
                            </label>

                            <textarea id="reviewsmanagement-rejection-reason"
                                className={inputCls}
                                rows={4}
                                placeholder="Enter the reason for rejecting this review..."
                                value={rejectReason}
                                onChange={(event) =>
                                    setRejectReason(event.target.value)
                                }
                                required
                            />
                        </div>
                    </form>
                </Modal>
            )}
        </div>
    );
};

export default ReviewsManagement;
