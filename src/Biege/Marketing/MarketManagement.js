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
    FaPlus,
    FaEdit,
    FaTrash,
    FaEye,
    FaSearch,
    FaTicketAlt,
    FaPercent,
    FaGift,
    FaShoppingCart,
    FaEnvelope,
    FaWhatsapp,
    FaUserFriends,
    FaChartBar,
    FaCheckCircle,
    FaTimesCircle,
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

const btnDanger =
    `${btnBase} bg-[#d64550] text-white`;

const actBase =
    "inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition";

const detailLabel = "text-[13px] font-bold text-[#2f2822]";
const detailValue = "mt-1 break-words text-sm text-[#5a432f]";

// ================= STATUS =================

const statusColors = {
    ACTIVE: "bg-[#e1f6ea] text-[#1f9d62]",
    INACTIVE: "bg-[#ebe3d9] text-[#75695f]",
    EXPIRED: "bg-[#fdeaea] text-[#d64550]",
    SCHEDULED: "bg-[#fff3d6] text-[#b7791f]",
    REMINDED: "bg-[#fff3d6] text-[#b7791f]",
    RECOVERED: "bg-[#e1f6ea] text-[#1f9d62]",
    ABANDONED: "bg-[#fdeaea] text-[#d64550]",
    PENDING: "bg-[#fff3d6] text-[#b7791f]",
    REWARDED: "bg-[#e1f6ea] text-[#1f9d62]",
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
            minHeight: "72px",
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

const baseTableProps = (loading, label) => ({
    customStyles: tableCustomStyles,
    progressPending: loading,
    progressComponent: (
        <div className="p-[30px] text-[#75695f]">
            Loading {label}...
        </div>
    ),
    pagination: true,
    paginationPerPage: 10,
    paginationRowsPerPageOptions: [10, 20, 50],
    highlightOnHover: true,
    responsive: true,
    persistTableHead: true,
    noDataComponent: (
        <div className="p-10 text-[#75695f]">
            No {label} found
        </div>
    ),
});

// ================= HELPERS =================

const getPayload = (response) =>
    response?.data?.data ?? response?.data ?? response ?? {};

const getArray = (payload, extraKeys = []) => {
    if (Array.isArray(payload)) return payload;

    for (const key of [...extraKeys, "items", "data"]) {
        if (Array.isArray(payload?.[key])) return payload[key];
    }

    return [];
};

const normalize = (value) =>
    String(value || "").toUpperCase();

const errMsg = (error, fallback) =>
    error?.response?.data?.message ||
    error?.message ||
    fallback;

const money = (value) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(Number(value) || 0);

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

const dateOnly = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
};

const toInputDate = (value) => {
    if (!value) return "";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? ""
        : date.toISOString().slice(0, 10);
};

const num = (value) =>
    value === "" || value === null || value === undefined
        ? undefined
        : Number(value);

const getId = (value) =>
    value && typeof value === "object"
        ? value._id || (typeof value.toString === "function" ? value.toString() : value)
        : value;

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

const getCustomerPhone = (row) =>
    row.userId?.phone ||
    row.userId?.mobile ||
    row.userId?.mobilenumber ||
    row.customer?.phone ||
    row.customer?.mobile ||
    row.customer?.mobilenumber ||
    row.user?.phone ||
    row.user?.mobile ||
    row.user?.mobilenumber ||
    row.customerPhone ||
    "";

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

const getCouponStatus = (row) => {
    if (!row.isActive) return "INACTIVE";

    const now = Date.now();

    if (row.validTo && new Date(row.validTo).getTime() < now) {
        return "EXPIRED";
    }

    if (row.validFrom && new Date(row.validFrom).getTime() > now) {
        return "SCHEDULED";
    }

    return "ACTIVE";
};

const COUPON_TYPES = {
    PERCENTAGE: "Percentage",
    FLAT: "Flat Amount",
    FREE_SHIPPING: "Free Shipping",
    BUY_X_GET_Y: "Buy X Get Y",
};

const formatCouponValue = (row) => {
    switch (row.type) {
        case "PERCENTAGE":
            return `${row.value}% off`;
        case "FLAT":
            return `${money(row.value)} off`;
        case "FREE_SHIPPING":
            return "Free shipping";
        case "BUY_X_GET_Y":
            return `Buy ${row.buyQty || 0} Get ${row.getQty || 0}`;
        default:
            return "—";
    }
};

// ================= REUSABLE UI =================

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

                {footer && (
                    <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#ebe3d9] px-6 py-4">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}

const TableCard = ({
    title,
    description,
    count,
    action,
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

            <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-[10px] bg-[#f0e5d3] px-3.5 py-1.5 text-xs font-bold text-[#6f533b]">
                    Total Records: {count}
                </span>

                {action}
            </div>
        </div>

        {children}
    </div>
);

const SummaryCards = ({ cards }) => (
    <div className="mb-5 stat-grid grid grid-cols-2 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
            const Icon = card.icon;

            return (
                <div
                    key={card.title}
                    className="rounded-2xl border border-[#ebe3d9] bg-white p-5 shadow-[0_4px_18px_rgba(60,45,32,0.04)]"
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
);

const SearchBar = ({ value, onChange, placeholder, onRefresh, loading, children }) => (
    <div className="mb-4 rounded-2xl border border-[#ebe3d9] bg-white p-6 shadow-[0_4px_18px_rgba(60,45,32,0.04)]">
        <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="w-full max-w-[400px]">
                <label htmlFor="marketmanagement-search" className={labelCls}>Search</label>

                <div className="relative">
                    <FaSearch className="absolute left-3 top-3.5 text-[#a3958a]" />

                    <input id="marketmanagement-search"
                        type="text"
                        className={`${inputCls} pl-9`}
                        placeholder={placeholder}
                        value={value}
                        onChange={(event) => onChange(event.target.value)}
                    />
                </div>
            </div>

            <div className="flex flex-wrap items-end gap-2.5">
                {children}

                <button
                    type="button"
                    className={btnOutline}
                    onClick={onRefresh}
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
    </div>
);

const Toggle = ({ checked, onChange, label, hint }) => (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#ebe3d9] p-3.5">
        <input
            type="checkbox"
            className="mt-1 h-4 w-4 accent-[#6f533b]"
            checked={checked}
            onChange={(event) => onChange(event.target.checked)}
        />

        <span>
            <span className="block text-[13px] font-semibold text-[#2f2822]">
                {label}
            </span>

            {hint && (
                <span className="mt-0.5 block text-xs text-[#75695f]">
                    {hint}
                </span>
            )}
        </span>
    </label>
);

// Checkbox list used for applicable products / categories / bundle items
const MultiPicker = ({
    label,
    options,
    selected,
    onChange,
    hint,
}) => {
    const [term, setTerm] = useState("");

    const filtered = options.filter((option) =>
        option.label.toLowerCase().includes(term.toLowerCase())
    );

    const toggle = (id) =>
        onChange(
            selected.includes(id)
                ? selected.filter((item) => item !== id)
                : [...selected, id]
        );

    return (
        <div>
            <label className={labelCls}>
                {label}{" "}
                <span className="font-normal text-[#75695f]">
                    ({selected.length} selected)
                </span>
            </label>

            <input aria-label="Filter"
                type="text"
                className={`${inputCls} mb-2`}
                placeholder="Filter..."
                value={term}
                onChange={(event) => setTerm(event.target.value)}
            />

            <div className="max-h-40 space-y-1 overflow-y-auto rounded-[10px] border border-[#ebe3d9] p-2">
                {filtered.length === 0 && (
                    <p className="p-2 text-xs text-[#75695f]">
                        Nothing to show
                    </p>
                )}

                {filtered.map((option) => (
                    <label
                        key={option.id}
                        className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-[#5a432f] hover:bg-[#fff9ef]"
                    >
                        <input
                            type="checkbox"
                            className="accent-[#6f533b]"
                            checked={selected.includes(option.id)}
                            onChange={() => toggle(option.id)}
                        />
                        {option.label}
                    </label>
                ))}
            </div>

            {hint && (
                <p className="mt-1 text-xs text-[#75695f]">{hint}</p>
            )}
        </div>
    );
};

// Loads product / category options once for the pickers
const useCatalogOptions = () => {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);

    useEffect(() => {
        const load = async () => {
            try {
                const [productRes, categoryRes] = await Promise.all([
                    makeApiRequest({ url: "getproduct?limit=10000", method: "GET" }),
                    makeApiRequest({ url: "get-categories", method: "GET" }),
                ]);

                setProducts(
                    getArray(getPayload(productRes), ["products"]).map((item) => ({
                        id: item._id,
                        label: item.productname || item.name || "Untitled product",
                    }))
                );

                setCategories(
                    getArray(getPayload(categoryRes), ["categories"]).map((item) => ({
                        id: item._id,
                        label: item.categoryname || item.name || "Untitled category",
                    }))
                );
            } catch (error) {
                console.error("Catalog options error:", error);
                toast.error(errMsg(error, "Unable to load products and categories"));
            }
        };

        load();
    }, []);

    return { products, categories };
};

// ================= 1. COUPONS =================

const EMPTY_COUPON = {
    code: "",
    type: "PERCENTAGE",
    value: "",
    buyQty: "",
    getQty: "",
    minOrderValue: "",
    maxDiscount: "",
    validFrom: "",
    validTo: "",
    totalUsageLimit: "",
    perCustomerLimit: "",
    applicableProducts: [],
    applicableCategories: [],
    firstOrderOnly: false,
    isActive: true,
};

const CouponsTab = () => {
    const [coupons, setCoupons] = useState([]);
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({ ...EMPTY_COUPON });

    const [usageCoupon, setUsageCoupon] = useState(null);
    const [usage, setUsage] = useState({ summary: {}, usages: [] });
    const [usageLoading, setUsageLoading] = useState(false);

    const debouncedSearch = useDebouncedValue(search, 400);
    const { products, categories } = useCatalogOptions();

    const setField = (key, value) =>
        setForm((prev) => ({ ...prev, [key]: value }));

    // ---------- fetch ----------

    const fetchCoupons = useCallback(async () => {
        setLoading(true);

        try {
            const params = new URLSearchParams();

            if (debouncedSearch.trim()) {
                params.set("search", debouncedSearch.trim());
            }

            const query = params.toString();

            const response = await makeApiRequest({
                url: `marketing/coupons${query ? `?${query}` : ""}`,
                method: "GET",
            });

            setCoupons(getArray(getPayload(response), ["coupons"]));
        } catch (error) {
            console.error("Coupons fetch error:", error);
            toast.error(errMsg(error, "Unable to load coupons"));
        } finally {
            setLoading(false);
        }
    }, [debouncedSearch]);

    useEffect(() => {
        fetchCoupons();
    }, [fetchCoupons]);

    const visibleCoupons = useMemo(
        () =>
            statusFilter
                ? coupons.filter((item) => getCouponStatus(item) === statusFilter)
                : coupons,
        [coupons, statusFilter]
    );

    // ---------- form ----------

    const openCreate = () => {
        setEditing(null);
        setForm({ ...EMPTY_COUPON });
        setShowForm(true);
    };

    const openEdit = (coupon) => {
        setEditing(coupon);
        setForm({
            ...EMPTY_COUPON,
            ...coupon,
            value: coupon.value ?? "",
            buyQty: coupon.buyQty ?? "",
            getQty: coupon.getQty ?? "",
            minOrderValue: coupon.minOrderValue ?? "",
            maxDiscount: coupon.maxDiscount ?? "",
            totalUsageLimit: coupon.totalUsageLimit ?? "",
            perCustomerLimit: coupon.perCustomerLimit ?? "",
            validFrom: toInputDate(coupon.validFrom),
            validTo: toInputDate(coupon.validTo),
            applicableProducts: (coupon.applicableProducts || []).map(getId),
            applicableCategories: (coupon.applicableCategories || []).map(getId),
        });
        setShowForm(true);
    };

    const closeForm = () => {
        if (actionLoading) return;
        setShowForm(false);
        setEditing(null);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const code = form.code.trim().toUpperCase();

        if (!code) {
            toast.error("Please enter a coupon code");
            return;
        }

        if (/\s/.test(code)) {
            toast.error("Coupon code cannot contain spaces");
            return;
        }

        if (form.type === "PERCENTAGE" || form.type === "FLAT") {
            if (!num(form.value) || num(form.value) <= 0) {
                toast.error("Please enter a valid discount value");
                return;
            }

            if (form.type === "PERCENTAGE" && num(form.value) > 100) {
                toast.error("Percentage cannot be more than 100");
                return;
            }
        }

        if (form.type === "BUY_X_GET_Y" && (!num(form.buyQty) || !num(form.getQty))) {
            toast.error("Please enter both buy and get quantities");
            return;
        }

        if (!form.validFrom || !form.validTo) {
            toast.error("Please select the validity dates");
            return;
        }

        if (form.validTo < form.validFrom) {
            toast.error("Valid-to date cannot be before valid-from date");
            return;
        }

        const payload = {
            code,
            type: form.type,
            value: form.type === "FREE_SHIPPING" || form.type === "BUY_X_GET_Y"
                ? undefined
                : num(form.value),
            buyQty: form.type === "BUY_X_GET_Y" ? num(form.buyQty) : undefined,
            getQty: form.type === "BUY_X_GET_Y" ? num(form.getQty) : undefined,
            minOrderValue: num(form.minOrderValue),
            maxDiscount: form.type === "PERCENTAGE" ? num(form.maxDiscount) : undefined,
            validFrom: form.validFrom,
            validTo: form.validTo,
            totalUsageLimit: num(form.totalUsageLimit),
            perCustomerLimit: num(form.perCustomerLimit),
            applicableProducts: form.applicableProducts,
            applicableCategories: form.applicableCategories,
            firstOrderOnly: form.firstOrderOnly,
            isActive: form.isActive,
        };

        setActionLoading(true);

        try {
            const response = await makeApiRequest({
                url: editing ? `marketing/coupons/${editing._id}` : "marketing/coupons",
                method: editing ? "PUT" : "POST",
                data: payload,
            });

            toast.success(
                getPayload(response)?.message ||
                (editing ? "Coupon updated successfully" : "Coupon created successfully")
            );

            setShowForm(false);
            setEditing(null);

            await fetchCoupons();
        } catch (error) {
            console.error("Save coupon error:", error);
            toast.error(errMsg(error, "Unable to save coupon"));
        } finally {
            setActionLoading(false);
        }
    };

    // ---------- row actions ----------

    const handleToggle = async (coupon) => {
        setActionLoading(true);

        try {
            const response = await makeApiRequest({
                url: `marketing/coupons/${coupon._id}/status`,
                method: "PATCH",
                data: { isActive: !coupon.isActive },
            });

            toast.success(
                getPayload(response)?.message ||
                (coupon.isActive ? "Coupon deactivated" : "Coupon activated")
            );

            await fetchCoupons();
        } catch (error) {
            console.error("Toggle coupon error:", error);
            toast.error(errMsg(error, "Unable to update coupon"));
        } finally {
            setActionLoading(false);
        }
    };

    const handleDelete = async (coupon) => {
        if (!window.confirm(`Delete coupon ${coupon.code}? This cannot be undone.`)) {
            return;
        }

        setActionLoading(true);

        try {
            const response = await makeApiRequest({
                url: `marketing/coupons/${coupon._id}`,
                method: "DELETE",
            });

            toast.success(getPayload(response)?.message || "Coupon deleted successfully");

            await fetchCoupons();
        } catch (error) {
            console.error("Delete coupon error:", error);
            toast.error(errMsg(error, "Unable to delete coupon"));
        } finally {
            setActionLoading(false);
        }
    };

    // ---------- usage report ----------

    const openUsage = async (coupon) => {
        setUsageCoupon(coupon);
        setUsage({ summary: {}, usages: [] });
        setUsageLoading(true);

        try {
            const response = await makeApiRequest({
                url: `marketing/coupons/${coupon._id}/usage-report`,
                method: "GET",
            });

            const payload = getPayload(response);

            setUsage({
                summary: payload?.summary || {},
                usages: getArray(payload, ["usages"]),
            });
        } catch (error) {
            console.error("Coupon usage error:", error);
            toast.error(errMsg(error, "Unable to load usage report"));
        } finally {
            setUsageLoading(false);
        }
    };

    // ---------- columns ----------

    const columns = [
        {
            name: "Code",
            selector: (row) => row.code || "",
            sortable: true,
            minWidth: "130px",
            cell: (row) => (
                <div>
                    <p className="font-bold tracking-wide text-[#6f533b]">
                        {row.code}
                    </p>

                    {row.firstOrderOnly && (
                        <p className="mt-1 text-[12px] text-[#b7791f]">
                            First order only
                        </p>
                    )}
                </div>
            ),
        },
        {
            name: "Type",
            selector: (row) => row.type,
            sortable: true,
            minWidth: "125px",
            cell: (row) => COUPON_TYPES[row.type] || row.type,
        },
        {
            name: "Discount",
            minWidth: "120px",
            cell: (row) => (
                <div>
                    <p className="font-semibold">{formatCouponValue(row)}</p>

                    {row.type === "PERCENTAGE" && row.maxDiscount ? (
                        <p className="mt-1 text-[12px] text-[#75695f]">
                            Max {money(row.maxDiscount)}
                        </p>
                    ) : null}
                </div>
            ),
        },
        {
            name: "Min Order",
            selector: (row) => Number(row.minOrderValue || 0),
            sortable: true,
            minWidth: "105px",
            cell: (row) => (row.minOrderValue ? money(row.minOrderValue) : "—"),
        },
        {
            name: "Validity",
            minWidth: "175px",
            cell: (row) => (
                <span className="text-xs text-[#75695f]">
                    {dateOnly(row.validFrom)} – {dateOnly(row.validTo)}
                </span>
            ),
        },
        {
            name: "Usage",
            selector: (row) => Number(row.usedCount || 0),
            sortable: true,
            minWidth: "120px",
            cell: (row) => (
                <div>
                    <p className="font-semibold">
                        {row.usedCount || 0}
                        {row.totalUsageLimit ? ` / ${row.totalUsageLimit}` : ""}
                    </p>

                    {row.perCustomerLimit ? (
                        <p className="mt-1 text-[12px] text-[#75695f]">
                            {row.perCustomerLimit} per customer
                        </p>
                    ) : null}
                </div>
            ),
        },
        {
            name: "Status",
            selector: (row) => getCouponStatus(row),
            sortable: true,
            minWidth: "120px",
            cell: (row) => renderStatus(getCouponStatus(row)),
        },
        {
            name: "Actions",
            minWidth: "245px",
            cell: (row) => (
                <div className="flex gap-1.5">
                    <button
                        type="button"
                        onClick={() => openUsage(row)}
                        className={`${actBase} border border-[#ebe3d9] bg-white text-[#6f533b] hover:bg-[#fff9ef]`}
                        title="Usage report"
                    >
                        <FaChartBar />
                        Usage
                    </button>

                    <button
                        type="button"
                        onClick={() => openEdit(row)}
                        className={`${actBase} bg-[#f0e5d3] text-[#6f533b]`}
                        title="Edit coupon"
                    >
                        <FaEdit />
                    </button>

                    <button
                        type="button"
                        onClick={() => handleToggle(row)}
                        disabled={actionLoading}
                        className={`${actBase} ${row.isActive
                            ? "bg-[#fff3d6] text-[#b7791f]"
                            : "bg-[#e1f6ea] text-[#1f9d62]"
                            }`}
                        title={row.isActive ? "Deactivate" : "Activate"}
                    >
                        {row.isActive ? <FaTimesCircle /> : <FaCheckCircle />}
                    </button>

                    <button
                        type="button"
                        onClick={() => handleDelete(row)}
                        disabled={actionLoading}
                        className={`${actBase} bg-[#fdeaea] text-[#d64550]`}
                        title="Delete coupon"
                    >
                        <FaTrash />
                    </button>
                </div>
            ),
        },
    ];

    const usageColumns = [
        {
            name: "Customer",
            selector: (row) => getCustomerName(row),
            sortable: true,
            minWidth: "170px",
            cell: (row) => (
                <div>
                    <p className="font-semibold">{getCustomerName(row)}</p>
                    <p className="mt-1 text-[12px] text-[#75695f]">
                        {getCustomerEmail(row)}
                    </p>
                </div>
            ),
        },
        {
            name: "Order",
            minWidth: "130px",
            cell: (row) => row.orderNumber || getId(row.orderId) || "—",
        },
        {
            name: "Discount",
            selector: (row) => Number(row.discountAmount || 0),
            sortable: true,
            minWidth: "110px",
            cell: (row) => money(row.discountAmount),
        },
        {
            name: "Used On",
            selector: (row) => row.usedAt || row.createdAt || "",
            sortable: true,
            minWidth: "160px",
            cell: (row) => (
                <span className="text-xs text-[#75695f]">
                    {dateTime(row.usedAt || row.createdAt)}
                </span>
            ),
        },
    ];

    const summary = [
        {
            title: "Total Coupons",
            value: coupons.length,
            icon: FaTicketAlt,
            color: "bg-[#f0e5d3] text-[#6f533b]",
        },
        {
            title: "Active Coupons",
            value: coupons.filter((item) => getCouponStatus(item) === "ACTIVE").length,
            icon: FaCheckCircle,
            color: "bg-[#e1f6ea] text-[#1f9d62]",
        },
        {
            title: "Expired Coupons",
            value: coupons.filter((item) => getCouponStatus(item) === "EXPIRED").length,
            icon: FaTimesCircle,
            color: "bg-[#fdeaea] text-[#d64550]",
        },
        {
            title: "Total Redemptions",
            value: coupons.reduce((sum, item) => sum + (Number(item.usedCount) || 0), 0),
            icon: FaChartBar,
            color: "bg-[#fff3d6] text-[#b7791f]",
        },
    ];

    return (
        <>
            <SummaryCards cards={summary} />

            <SearchBar
                value={search}
                onChange={setSearch}
                placeholder="Search by coupon code..."
                onRefresh={fetchCoupons}
                loading={loading}
            >
                <div>
                    <label htmlFor="marketmanagement-status" className={labelCls}>Status</label>

                    <select id="marketmanagement-status"
                        className={inputCls}
                        value={statusFilter}
                        onChange={(event) => setStatusFilter(event.target.value)}
                    >
                        <option value="">All Status</option>
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                        <option value="SCHEDULED">Scheduled</option>
                        <option value="EXPIRED">Expired</option>
                    </select>
                </div>
            </SearchBar>

            <TableCard
                title="Coupons"
                description="Discount codes with limits, validity and applicable products."
                count={visibleCoupons.length}
                action={
                    <button type="button" className={btnPrimary} onClick={openCreate}>
                        <FaPlus size={12} />
                        Create Coupon
                    </button>
                }
            >
                <DataTable
                    {...baseTableProps(loading, "coupons")}
                    columns={columns}
                    data={visibleCoupons}
                />
            </TableCard>

            {/* ================= COUPON FORM MODAL ================= */}

            {showForm && (
                <Modal
                    title={editing ? "Edit Coupon" : "Create Coupon"}
                    size="max-w-3xl"
                    onClose={closeForm}
                    footer={
                        <>
                            <button
                                type="button"
                                className={btnOutline}
                                disabled={actionLoading}
                                onClick={closeForm}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                form="coupon-form"
                                className={btnPrimary}
                                disabled={actionLoading}
                            >
                                {actionLoading
                                    ? "Saving..."
                                    : editing
                                        ? "Update Coupon"
                                        : "Create Coupon"}
                            </button>
                        </>
                    }
                >
                    <form
                        id="coupon-form"
                        onSubmit={handleSubmit}
                        className="space-y-5"
                    >
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                                <label htmlFor="marketmanagement-coupon-code" className={labelCls}>Coupon Code *</label>

                                <input id="marketmanagement-coupon-code"
                                    type="text"
                                    className={`${inputCls} uppercase`}
                                    placeholder="e.g. WELCOME10"
                                    value={form.code}
                                    onChange={(event) =>
                                        setField("code", event.target.value.toUpperCase())
                                    }
                                    required
                                />
                            </div>

                            <div>
                                <label htmlFor="marketmanagement-coupon-type" className={labelCls}>Coupon Type *</label>

                                <select id="marketmanagement-coupon-type"
                                    className={inputCls}
                                    value={form.type}
                                    onChange={(event) => setField("type", event.target.value)}
                                >
                                    {Object.entries(COUPON_TYPES).map(([key, label]) => (
                                        <option key={key} value={key}>
                                            {label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {(form.type === "PERCENTAGE" || form.type === "FLAT") && (
                                <div>
                                    <label className={labelCls}>
                                        {form.type === "PERCENTAGE"
                                            ? "Discount Percentage *"
                                            : "Discount Amount (₹) *"}
                                    </label>

                                    <input
                                        type="number"
                                        min="0"
                                        max={form.type === "PERCENTAGE" ? 100 : undefined}
                                        className={inputCls}
                                        value={form.value}
                                        onChange={(event) => setField("value", event.target.value)}
                                    />
                                </div>
                            )}

                            {form.type === "PERCENTAGE" && (
                                <div>
                                    <label htmlFor="marketmanagement-max-discount" className={labelCls}>Max Discount (₹)</label>

                                    <input id="marketmanagement-max-discount"
                                        type="number"
                                        min="0"
                                        className={inputCls}
                                        placeholder="No cap"
                                        value={form.maxDiscount}
                                        onChange={(event) =>
                                            setField("maxDiscount", event.target.value)
                                        }
                                    />
                                </div>
                            )}

                            {form.type === "BUY_X_GET_Y" && (
                                <>
                                    <div>
                                        <label htmlFor="marketmanagement-buy-quantity-x" className={labelCls}>Buy Quantity (X) *</label>

                                        <input id="marketmanagement-buy-quantity-x"
                                            type="number"
                                            min="1"
                                            className={inputCls}
                                            value={form.buyQty}
                                            onChange={(event) =>
                                                setField("buyQty", event.target.value)
                                            }
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="marketmanagement-get-free-quantity-y" className={labelCls}>Get Free Quantity (Y) *</label>

                                        <input id="marketmanagement-get-free-quantity-y"
                                            type="number"
                                            min="1"
                                            className={inputCls}
                                            value={form.getQty}
                                            onChange={(event) =>
                                                setField("getQty", event.target.value)
                                            }
                                        />
                                    </div>
                                </>
                            )}

                            <div>
                                <label htmlFor="marketmanagement-minimum-order-value" className={labelCls}>Minimum Order Value (₹)</label>

                                <input id="marketmanagement-minimum-order-value"
                                    type="number"
                                    min="0"
                                    className={inputCls}
                                    placeholder="No minimum"
                                    value={form.minOrderValue}
                                    onChange={(event) =>
                                        setField("minOrderValue", event.target.value)
                                    }
                                />
                            </div>

                            <div>
                                <label htmlFor="marketmanagement-valid-from" className={labelCls}>Valid From *</label>

                                <input id="marketmanagement-valid-from"
                                    type="date"
                                    className={inputCls}
                                    value={form.validFrom}
                                    max={form.validTo || undefined}
                                    onChange={(event) =>
                                        setField("validFrom", event.target.value)
                                    }
                                />
                            </div>

                            <div>
                                <label htmlFor="marketmanagement-valid-to" className={labelCls}>Valid To *</label>

                                <input id="marketmanagement-valid-to"
                                    type="date"
                                    className={inputCls}
                                    value={form.validTo}
                                    min={form.validFrom || undefined}
                                    onChange={(event) =>
                                        setField("validTo", event.target.value)
                                    }
                                />
                            </div>

                            <div>
                                <label htmlFor="marketmanagement-total-usage-limit" className={labelCls}>Total Usage Limit</label>

                                <input id="marketmanagement-total-usage-limit"
                                    type="number"
                                    min="0"
                                    className={inputCls}
                                    placeholder="Unlimited"
                                    value={form.totalUsageLimit}
                                    onChange={(event) =>
                                        setField("totalUsageLimit", event.target.value)
                                    }
                                />
                            </div>

                            <div>
                                <label htmlFor="marketmanagement-per-customer-limit" className={labelCls}>Per-Customer Limit</label>

                                <input id="marketmanagement-per-customer-limit"
                                    type="number"
                                    min="0"
                                    className={inputCls}
                                    placeholder="Unlimited"
                                    value={form.perCustomerLimit}
                                    onChange={(event) =>
                                        setField("perCustomerLimit", event.target.value)
                                    }
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <MultiPicker
                                label="Applicable Products"
                                options={products}
                                selected={form.applicableProducts}
                                onChange={(value) => setField("applicableProducts", value)}
                                hint="Leave empty to apply to all products."
                            />

                            <MultiPicker
                                label="Applicable Categories"
                                options={categories}
                                selected={form.applicableCategories}
                                onChange={(value) => setField("applicableCategories", value)}
                                hint="Leave empty to apply to all categories."
                            />
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <Toggle
                                checked={form.firstOrderOnly}
                                onChange={(value) => setField("firstOrderOnly", value)}
                                label="First order only"
                                hint="Only customers placing their first order can use this code."
                            />

                            <Toggle
                                checked={form.isActive}
                                onChange={(value) => setField("isActive", value)}
                                label="Active"
                                hint="Inactive coupons cannot be redeemed."
                            />
                        </div>
                    </form>
                </Modal>
            )}

            {/* ================= USAGE REPORT MODAL ================= */}

            {usageCoupon && (
                <Modal
                    title={`Usage Report — ${usageCoupon.code}`}
                    size="max-w-3xl"
                    onClose={() => setUsageCoupon(null)}
                    footer={
                        <button
                            type="button"
                            className={btnOutline}
                            onClick={() => setUsageCoupon(null)}
                        >
                            Close
                        </button>
                    }
                >
                    <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        {[
                            ["Total Redemptions", usage.summary.totalUses ?? usage.usages.length],
                            ["Unique Customers", usage.summary.uniqueCustomers ?? "—"],
                            ["Total Discount Given", money(usage.summary.totalDiscount)],
                        ].map(([label, value]) => (
                            <div
                                key={label}
                                className="rounded-xl border border-[#ebe3d9] p-4"
                            >
                                <p className={detailLabel}>{label}</p>
                                <p className="mt-1 text-xl font-bold text-[#6f533b]">
                                    {value}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="overflow-hidden rounded-xl border border-[#ebe3d9]">
                        <DataTable
                            {...baseTableProps(usageLoading, "redemptions")}
                            paginationPerPage={5}
                            paginationRowsPerPageOptions={[5, 10, 20]}
                            columns={usageColumns}
                            data={usage.usages}
                        />
                    </div>
                </Modal>
            )}
        </>
    );
};

// ================= 2. OFFERS =================

const OFFER_TYPES = {
    AUTOMATIC: "Automatic Discount",
    BUNDLE: "Bundle Pricing",
};

const OFFER_TARGETS = {
  //  SKINAI_ROUTINE: "Full SkinAI routine",
 //   LOOKAI_KIT: "LookAI look kit",
    CATEGORY: "Selected categories",
    PRODUCTS: "Selected products",
  //  CART: "Entire cart",
};

const EMPTY_OFFER = {
    name: "",
    description: "",
    offerType: "AUTOMATIC",
    target: "SKINAI_ROUTINE",
    discountType: "PERCENTAGE",
    value: "",
    minItems: "",
    bundlePrice: "",
    bundleProducts: [],
    applicableProducts: [],
    applicableCategories: [],
    validFrom: "",
    validTo: "",
    isActive: true,
};

const OffersTab = () => {
    const [offers, setOffers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [search, setSearch] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({ ...EMPTY_OFFER });

    const debouncedSearch = useDebouncedValue(search, 400);
    const { products, categories } = useCatalogOptions();

    const setField = (key, value) =>
        setForm((prev) => ({ ...prev, [key]: value }));

    const fetchOffers = useCallback(async () => {
        setLoading(true);

        try {
            const params = new URLSearchParams();

            if (debouncedSearch.trim()) {
                params.set("search", debouncedSearch.trim());
            }

            const query = params.toString();

            const response = await makeApiRequest({
                url: `marketing/offers${query ? `?${query}` : ""}`,
                method: "GET",
            });

            setOffers(getArray(getPayload(response), ["offers"]));
        } catch (error) {
            console.error("Offers fetch error:", error);
            toast.error(errMsg(error, "Unable to load offers"));
        } finally {
            setLoading(false);
        }
    }, [debouncedSearch]);

    useEffect(() => {
        fetchOffers();
    }, [fetchOffers]);

    const openCreate = () => {
        setEditing(null);
        setForm({ ...EMPTY_OFFER });
        setShowForm(true);
    };

    const openEdit = (offer) => {
        setEditing(offer);
        setForm({
            ...EMPTY_OFFER,
            ...offer,
            value: offer.value ?? "",
            minItems: offer.minItems ?? "",
            bundlePrice: offer.bundlePrice ?? "",
            validFrom: toInputDate(offer.validFrom),
            validTo: toInputDate(offer.validTo),
            bundleProducts: (offer.bundleProducts || []).map(getId),
            applicableProducts: (offer.applicableProducts || []).map(getId),
            applicableCategories: (offer.applicableCategories || []).map(getId),
        });
        setShowForm(true);
    };

    const closeForm = () => {
        if (actionLoading) return;
        setShowForm(false);
        setEditing(null);
    };

    const isBundle = form.offerType === "BUNDLE";

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!form.name.trim()) {
            toast.error("Please enter an offer name");
            return;
        }

        if (isBundle) {
            if (form.bundleProducts.length < 2) {
                toast.error("Select at least two products for the bundle");
                return;
            }

            if (!num(form.bundlePrice) || num(form.bundlePrice) <= 0) {
                toast.error("Please enter a valid bundle price");
                return;
            }
        } else {
            if (!num(form.value) || num(form.value) <= 0) {
                toast.error("Please enter a valid discount value");
                return;
            }

            if (form.discountType === "PERCENTAGE" && num(form.value) > 100) {
                toast.error("Percentage cannot be more than 100");
                return;
            }

            if (form.minItems && (!Number.isInteger(num(form.minItems)) || num(form.minItems) < 1)) {
                toast.error("Minimum items must be a positive whole number");
                return;
            }

            if (form.target === "CATEGORY" && form.applicableCategories.length === 0) {
                toast.error("Select at least one category");
                return;
            }

            if (form.target === "PRODUCTS" && form.applicableProducts.length === 0) {
                toast.error("Select at least one product");
                return;
            }
        }

        if (!form.validFrom || !form.validTo) {
            toast.error("Please select the validity dates");
            return;
        }

        if (form.validTo < form.validFrom) {
            toast.error("Valid-to date cannot be before valid-from date");
            return;
        }

        const payload = {
            name: form.name.trim(),
            description: form.description.trim(),
            offerType: form.offerType,
            target: isBundle ? "LOOKAI_KIT" : form.target,
            discountType: isBundle ? undefined : form.discountType,
            value: isBundle ? undefined : num(form.value),
            minItems: isBundle ? undefined : num(form.minItems),
            bundlePrice: isBundle ? num(form.bundlePrice) : undefined,
            bundleProducts: isBundle ? form.bundleProducts : undefined,
            applicableCategories:
                !isBundle && form.target === "CATEGORY"
                    ? form.applicableCategories
                    : undefined,
            applicableProducts:
                !isBundle && form.target === "PRODUCTS"
                    ? form.applicableProducts
                    : undefined,
            validFrom: form.validFrom,
            validTo: form.validTo,
            isActive: form.isActive,
        };

        setActionLoading(true);

        try {
            const response = await makeApiRequest({
                url: editing ? `marketing/offers/${editing._id}` : "marketing/offers",
                method: editing ? "PUT" : "POST",
                data: payload,
            });

            toast.success(
                getPayload(response)?.message ||
                (editing ? "Offer updated successfully" : "Offer created successfully")
            );

            setShowForm(false);
            setEditing(null);

            await fetchOffers();
        } catch (error) {
            console.error("Save offer error:", error);
            toast.error(errMsg(error, "Unable to save offer"));
        } finally {
            setActionLoading(false);
        }
    };

    const handleToggle = async (offer) => {
        setActionLoading(true);

        try {
            const response = await makeApiRequest({
                url: `marketing/offers/${offer._id}/status`,
                method: "PATCH",
                data: { isActive: !offer.isActive },
            });

            toast.success(
                getPayload(response)?.message ||
                (offer.isActive ? "Offer deactivated" : "Offer activated")
            );

            await fetchOffers();
        } catch (error) {
            console.error("Toggle offer error:", error);
            toast.error(errMsg(error, "Unable to update offer"));
        } finally {
            setActionLoading(false);
        }
    };

    const handleDelete = async (offer) => {
        if (!window.confirm(`Delete offer "${offer.name}"? This cannot be undone.`)) {
            return;
        }

        setActionLoading(true);

        try {
            const response = await makeApiRequest({
                url: `marketing/offers/${offer._id}`,
                method: "DELETE",
            });

            toast.success(getPayload(response)?.message || "Offer deleted successfully");

            await fetchOffers();
        } catch (error) {
            console.error("Delete offer error:", error);
            toast.error(errMsg(error, "Unable to delete offer"));
        } finally {
            setActionLoading(false);
        }
    };

    const columns = [
        {
            name: "Offer",
            selector: (row) => row.name || "",
            sortable: true,
            minWidth: "230px",
            cell: (row) => (
                <div>
                    <p className="font-bold text-[#6f533b]">{row.name}</p>

                    <p className="mt-1 max-w-[220px] truncate text-[12px] text-[#75695f]">
                        {row.description || "No description"}
                    </p>
                </div>
            ),
        },
        {
            name: "Type",
            selector: (row) => row.offerType,
            sortable: true,
            minWidth: "160px",
            cell: (row) => OFFER_TYPES[row.offerType] || row.offerType,
        },
        {
            name: "Applies To",
            minWidth: "170px",
            cell: (row) => OFFER_TARGETS[row.target] || "—",
        },
        {
            name: "Benefit",
            minWidth: "160px",
            cell: (row) =>
                row.offerType === "BUNDLE" ? (
                    <div>
                        <p className="font-semibold">{money(row.bundlePrice)}</p>
                        <p className="mt-1 text-[12px] text-[#75695f]">
                            {(row.bundleProducts || []).length} products
                        </p>
                    </div>
                ) : (
                    <div>
                        <p className="font-semibold">
                            {row.discountType === "PERCENTAGE"
                                ? `${row.value}% off`
                                : `${money(row.value)} off`}
                        </p>

                        {row.minItems ? (
                            <p className="mt-1 text-[12px] text-[#75695f]">
                                Min {row.minItems} items
                            </p>
                        ) : null}
                    </div>
                ),
        },
        {
            name: "Validity",
            minWidth: "185px",
            cell: (row) => (
                <span className="text-xs text-[#75695f]">
                    {dateOnly(row.validFrom)} – {dateOnly(row.validTo)}
                </span>
            ),
        },
        {
            name: "Status",
            selector: (row) => getCouponStatus(row),
            sortable: true,
            minWidth: "130px",
            cell: (row) => renderStatus(getCouponStatus(row)),
        },
        {
            name: "Actions",
            minWidth: "170px",
            cell: (row) => (
                <div className="flex flex-wrap gap-1.5">
                    <button
                        type="button"
                        onClick={() => openEdit(row)}
                        className={`${actBase} bg-[#f0e5d3] text-[#6f533b]`}
                        title="Edit offer"
                    >
                        <FaEdit />
                    </button>

                    <button
                        type="button"
                        onClick={() => handleToggle(row)}
                        disabled={actionLoading}
                        className={`${actBase} ${row.isActive
                            ? "bg-[#fff3d6] text-[#b7791f]"
                            : "bg-[#e1f6ea] text-[#1f9d62]"
                            }`}
                        title={row.isActive ? "Deactivate" : "Activate"}
                    >
                        {row.isActive ? <FaTimesCircle /> : <FaCheckCircle />}
                    </button>

                    <button
                        type="button"
                        onClick={() => handleDelete(row)}
                        disabled={actionLoading}
                        className={`${actBase} bg-[#fdeaea] text-[#d64550]`}
                        title="Delete offer"
                    >
                        <FaTrash />
                    </button>
                </div>
            ),
        },
    ];

    return (
        <>
            <SearchBar
                value={search}
                onChange={setSearch}
                placeholder="Search offers by name..."
                onRefresh={fetchOffers}
                loading={loading}
            />

            <TableCard
                title="Offers"
                description="Automatic discounts and bundle pricing applied without a code."
                count={offers.length}
                action={
                    <button type="button" className={btnPrimary} onClick={openCreate}>
                        <FaPlus size={12} />
                        Create Offer
                    </button>
                }
            >
                <DataTable
                    {...baseTableProps(loading, "offers")}
                    columns={columns}
                    data={offers}
                />
            </TableCard>

            {showForm && (
                <Modal
                    title={editing ? "Edit Offer" : "Create Offer"}
                    size="max-w-3xl"
                    onClose={closeForm}
                    footer={
                        <>
                            <button
                                type="button"
                                className={btnOutline}
                                disabled={actionLoading}
                                onClick={closeForm}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                form="offer-form"
                                className={btnPrimary}
                                disabled={actionLoading}
                            >
                                {actionLoading
                                    ? "Saving..."
                                    : editing
                                        ? "Update Offer"
                                        : "Create Offer"}
                            </button>
                        </>
                    }
                >
                    <form
                        id="offer-form"
                        onSubmit={handleSubmit}
                        className="space-y-5"
                    >
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                                <label htmlFor="marketmanagement-offer-name" className={labelCls}>Offer Name *</label>

                                <input id="marketmanagement-offer-name"
                                    type="text"
                                    className={inputCls}
                                    placeholder="e.g. Complete SkinAI routine — 10% off"
                                    value={form.name}
                                    onChange={(event) => setField("name", event.target.value)}
                                    required
                                />
                            </div>

                            <div>
                                <label htmlFor="marketmanagement-offer-type" className={labelCls}>Offer Type *</label>

                                <select id="marketmanagement-offer-type"
                                    className={inputCls}
                                    value={form.offerType}
                                    onChange={(event) => setField("offerType", event.target.value)}
                                >
                                    {Object.entries(OFFER_TYPES).map(([key, label]) => (
                                        <option key={key} value={key}>
                                            {label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="md:col-span-2">
                                <label htmlFor="marketmanagement-description" className={labelCls}>Description</label>

                                <textarea id="marketmanagement-description"
                                    className={inputCls}
                                    rows={2}
                                    placeholder="Shown to customers where the offer applies"
                                    value={form.description}
                                    onChange={(event) =>
                                        setField("description", event.target.value)
                                    }
                                />
                            </div>

                            {!isBundle && (
                                <>
                                    <div>
                                        <label htmlFor="marketmanagement-applies-to" className={labelCls}>Applies To *</label>

                                        <select id="marketmanagement-applies-to"
                                            className={inputCls}
                                            value={form.target}
                                            onChange={(event) =>
                                                setField("target", event.target.value)
                                            }
                                        >
                                            {Object.entries(OFFER_TARGETS)
                                                .filter(([key]) => key !== "LOOKAI_KIT")
                                                .map(([key, label]) => (
                                                    <option key={key} value={key}>
                                                        {label}
                                                    </option>
                                                ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label htmlFor="marketmanagement-minimum-items-in-cart" className={labelCls}>Minimum Items in Cart</label>

                                        <input id="marketmanagement-minimum-items-in-cart"
                                            type="number"
                                            min="0"
                                            className={inputCls}
                                            placeholder="No minimum"
                                            value={form.minItems}
                                            onChange={(event) =>
                                                setField("minItems", event.target.value)
                                            }
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="marketmanagement-discount-type" className={labelCls}>Discount Type *</label>

                                        <select id="marketmanagement-discount-type"
                                            className={inputCls}
                                            value={form.discountType}
                                            onChange={(event) =>
                                                setField("discountType", event.target.value)
                                            }
                                        >
                                            <option value="PERCENTAGE">Percentage</option>
                                            <option value="FLAT">Flat Amount</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className={labelCls}>
                                            {form.discountType === "PERCENTAGE"
                                                ? "Discount Percentage *"
                                                : "Discount Amount (₹) *"}
                                        </label>

                                        <input
                                            type="number"
                                            min="0"
                                            max={form.discountType === "PERCENTAGE" ? 100 : undefined}
                                            className={inputCls}
                                            value={form.value}
                                            onChange={(event) =>
                                                setField("value", event.target.value)
                                            }
                                        />
                                    </div>
                                </>
                            )}

                            {isBundle && (
                                <div>
                                    <label htmlFor="marketmanagement-bundle-price" className={labelCls}>Bundle Price (₹) *</label>

                                    <input id="marketmanagement-bundle-price"
                                        type="number"
                                        min="0"
                                        className={inputCls}
                                        value={form.bundlePrice}
                                        onChange={(event) =>
                                            setField("bundlePrice", event.target.value)
                                        }
                                    />
                                </div>
                            )}

                            <div>
                                <label htmlFor="marketmanagement-valid-from-2" className={labelCls}>Valid From *</label>

                                <input id="marketmanagement-valid-from-2"
                                    type="date"
                                    className={inputCls}
                                    value={form.validFrom}
                                    max={form.validTo || undefined}
                                    onChange={(event) =>
                                        setField("validFrom", event.target.value)
                                    }
                                />
                            </div>

                            <div>
                                <label htmlFor="marketmanagement-valid-to-2" className={labelCls}>Valid To *</label>

                                <input id="marketmanagement-valid-to-2"
                                    type="date"
                                    className={inputCls}
                                    value={form.validTo}
                                    min={form.validFrom || undefined}
                                    onChange={(event) =>
                                        setField("validTo", event.target.value)
                                    }
                                />
                            </div>
                        </div>

                        {isBundle && (
                            <MultiPicker
                                label="LookAI Kit Products"
                                options={products}
                                selected={form.bundleProducts}
                                onChange={(value) => setField("bundleProducts", value)}
                                hint="Customers pay the bundle price when all selected products are in the cart."
                            />
                        )}

                        {!isBundle && form.target === "CATEGORY" && (
                            <MultiPicker
                                label="Categories"
                                options={categories}
                                selected={form.applicableCategories}
                                onChange={(value) => setField("applicableCategories", value)}
                            />
                        )}

                        {!isBundle && form.target === "PRODUCTS" && (
                            <MultiPicker
                                label="Products"
                                options={products}
                                selected={form.applicableProducts}
                                onChange={(value) => setField("applicableProducts", value)}
                                hint="The discount applies to these selected products."
                            />
                        )}

                        <Toggle
                            checked={form.isActive}
                            onChange={(value) => setField("isActive", value)}
                            label="Active"
                            hint="Inactive offers are not applied at checkout."
                        />
                    </form>
                </Modal>
            )}
        </>
    );
};

// ================= 3. ABANDONED CARTS =================

const EMPTY_CART_FILTERS = {
    search: "",
    status: "",
    startDate: "",
    endDate: "",
};

const getCartItems = (row) =>
    Array.isArray(row.items)
        ? row.items
        : Array.isArray(row.products)
            ? row.products
            : [];

const getItemName = (item) =>
    item.productId?.productname ||
    item.product?.productname ||
    item.productName ||
    item.name ||
    "Item";

const getCartValue = (row) =>
    Number(row.cartValue ?? row.totalValue ?? 0) ||
    getCartItems(row).reduce(
        (sum, item) =>
            sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
        0
    );

const AbandonedCartsTab = () => {
    const [carts, setCarts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [filters, setFilters] = useState({ ...EMPTY_CART_FILTERS });

    const [viewCart, setViewCart] = useState(null);
    const [reminderCart, setReminderCart] = useState(null);
    const [channel, setChannel] = useState("EMAIL");
    const [reminderMessage, setReminderMessage] = useState("");

    const debouncedFilters = useDebouncedValue(filters, 400);

    const updateFilter = (key, value) =>
        setFilters((prev) => ({ ...prev, [key]: value }));

    const hasFilters = Object.values(filters).some(
        (value) => String(value).trim() !== ""
    );

    const fetchCarts = useCallback(async () => {
        setLoading(true);

        try {
            const params = new URLSearchParams();

            if (debouncedFilters.search.trim()) {
                params.set("search", debouncedFilters.search.trim());
            }

            ["status", "startDate", "endDate"].forEach((key) => {
                if (debouncedFilters[key]) params.set(key, debouncedFilters[key]);
            });

            const query = params.toString();

            const response = await makeApiRequest({
                url: `marketing/abandoned-carts${query ? `?${query}` : ""}`,
                method: "GET",
            });

            setCarts(getArray(getPayload(response), ["carts"]));
        } catch (error) {
            console.error("Abandoned carts fetch error:", error);
            toast.error(errMsg(error, "Unable to load abandoned carts"));
        } finally {
            setLoading(false);
        }
    }, [debouncedFilters]);

    useEffect(() => {
        fetchCarts();
    }, [fetchCarts]);

    const openReminder = (cart) => {
        setReminderCart(cart);
        setChannel(getCustomerPhone(cart) ? channel : "EMAIL");
        setReminderMessage("");
    };

    const closeReminder = () => {
        if (actionLoading) return;
        setReminderCart(null);
    };

    const handleSendReminder = async (event) => {
        event.preventDefault();

        if (!reminderCart) return;

        if (channel === "WHATSAPP" && !getCustomerPhone(reminderCart)) {
            toast.error("This customer has no phone number for WhatsApp");
            return;
        }

        setActionLoading(true);

        try {
            const response = await makeApiRequest({
                url: `marketing/abandoned-carts/${reminderCart._id}/reminder`,
                method: "POST",
                data: {
                    channel,
                    message: reminderMessage.trim() || undefined,
                },
            });

            toast.success(
                getPayload(response)?.message || "Reminder sent successfully"
            );

            setReminderCart(null);

            await fetchCarts();
        } catch (error) {
            console.error("Send reminder error:", error);
            toast.error(errMsg(error, "Unable to send reminder"));
        } finally {
            setActionLoading(false);
        }
    };

    const columns = [
        {
            name: "Customer",
            selector: (row) => getCustomerName(row),
            sortable: true,
            minWidth: "190px",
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
            name: "Items",
            selector: (row) => getCartItems(row).length,
            sortable: true,
            minWidth: "230px",
            cell: (row) => {
                const items = getCartItems(row);

                return (
                    <div>
                        <p className="max-w-[210px] truncate text-xs text-[#5a432f]">
                            {items.slice(0, 2).map(getItemName).join(", ") || "No items"}
                        </p>

                        {items.length > 2 && (
                            <p className="mt-1 text-[12px] text-[#75695f]">
                                +{items.length - 2} more
                            </p>
                        )}
                    </div>
                );
            },
        },
        {
            name: "Cart Value",
            selector: (row) => getCartValue(row),
            sortable: true,
            minWidth: "120px",
            cell: (row) => (
                <span className="font-bold text-[#6f533b]">
                    {money(getCartValue(row))}
                </span>
            ),
        },
        {
            name: "Last Activity",
            selector: (row) => row.lastActivityAt || row.updatedAt || "",
            sortable: true,
            minWidth: "160px",
            cell: (row) => (
                <span className="text-xs text-[#75695f]">
                    {dateTime(row.lastActivityAt || row.updatedAt)}
                </span>
            ),
        },
        {
            name: "Reminders",
            selector: (row) => Number(row.reminderCount || 0),
            sortable: true,
            minWidth: "130px",
            cell: (row) => (
                <div>
                    <p className="font-semibold">{row.reminderCount || 0} sent</p>

                    {row.lastReminderAt && (
                        <p className="mt-1 text-[12px] text-[#75695f]">
                            {dateTime(row.lastReminderAt)}
                        </p>
                    )}
                </div>
            ),
        },
        {
            name: "Status",
            selector: (row) => row.status || "ABANDONED",
            sortable: true,
            minWidth: "135px",
            cell: (row) => renderStatus(row.status || "ABANDONED"),
        },
        {
            name: "Actions",
            minWidth: "190px",
            cell: (row) => (
                <div className="flex flex-wrap gap-1.5">
                    <button
                        type="button"
                        onClick={() => setViewCart(row)}
                        className={`${actBase} border border-[#ebe3d9] bg-white text-[#6f533b] hover:bg-[#fff9ef]`}
                        title="View cart"
                    >
                        <FaEye />
                        View
                    </button>

                    {normalize(row.status) !== "RECOVERED" && (
                        <button
                            type="button"
                            onClick={() => openReminder(row)}
                            disabled={actionLoading}
                            className={`${actBase} bg-[#f0e5d3] text-[#6f533b]`}
                            title="Send reminder"
                        >
                            <FaEnvelope />
                            Remind
                        </button>
                    )}
                </div>
            ),
        },
    ];

    const lostValue = carts
        .filter((item) => normalize(item.status) !== "RECOVERED")
        .reduce((sum, item) => sum + getCartValue(item), 0);

    const summary = [
        {
            title: "Abandoned Carts",
            value: carts.length,
            icon: FaShoppingCart,
            color: "bg-[#f0e5d3] text-[#6f533b]",
        },
        {
            title: "Value at Risk",
            value: money(lostValue),
            icon: FaChartBar,
            color: "bg-[#fdeaea] text-[#d64550]",
        },
        {
            title: "Reminded",
            value: carts.filter((item) => normalize(item.status) === "REMINDED").length,
            icon: FaEnvelope,
            color: "bg-[#fff3d6] text-[#b7791f]",
        },
        {
            title: "Recovered",
            value: carts.filter((item) => normalize(item.status) === "RECOVERED").length,
            icon: FaCheckCircle,
            color: "bg-[#e1f6ea] text-[#1f9d62]",
        },
    ];

    return (
        <>
            <SummaryCards cards={summary} />

            <div className="mb-4 rounded-2xl border border-[#ebe3d9] bg-white p-6 shadow-[0_4px_18px_rgba(60,45,32,0.04)]">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                    <div className="w-full max-w-[400px]">
                        <label htmlFor="marketmanagement-search-carts" className={labelCls}>Search Carts</label>

                        <div className="relative">
                            <FaSearch className="absolute left-3 top-3.5 text-[#a3958a]" />

                            <input id="marketmanagement-search-carts"
                                type="text"
                                className={`${inputCls} pl-9`}
                                placeholder="Search customer name or email..."
                                value={filters.search}
                                onChange={(event) =>
                                    updateFilter("search", event.target.value)
                                }
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                        <button
                            type="button"
                            className={btnOutline}
                            onClick={() => setFilters({ ...EMPTY_CART_FILTERS })}
                            disabled={!hasFilters}
                        >
                            Clear Filters
                        </button>

                        <button
                            type="button"
                            className={btnOutline}
                            onClick={fetchCarts}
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

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div>
                        <label htmlFor="marketmanagement-status-2" className={labelCls}>Status</label>

                        <select id="marketmanagement-status-2"
                            className={inputCls}
                            value={filters.status}
                            onChange={(event) => updateFilter("status", event.target.value)}
                        >
                            <option value="">All Status</option>
                            <option value="ABANDONED">Abandoned</option>
                            <option value="REMINDED">Reminded</option>
                            <option value="RECOVERED">Recovered</option>
                        </select>
                    </div>

                    <div>
                        <label htmlFor="marketmanagement-from-date" className={labelCls}>From Date</label>

                        <input id="marketmanagement-from-date"
                            type="date"
                            className={inputCls}
                            value={filters.startDate}
                            max={filters.endDate || undefined}
                            onChange={(event) =>
                                updateFilter("startDate", event.target.value)
                            }
                        />
                    </div>

                    <div>
                        <label htmlFor="marketmanagement-to-date" className={labelCls}>To Date</label>

                        <input id="marketmanagement-to-date"
                            type="date"
                            className={inputCls}
                            value={filters.endDate}
                            min={filters.startDate || undefined}
                            onChange={(event) =>
                                updateFilter("endDate", event.target.value)
                            }
                        />
                    </div>
                </div>
            </div>

            <TableCard
                title="Abandoned Carts"
                description="Customers who added items but did not complete checkout."
                count={carts.length}
            >
                <DataTable
                    {...baseTableProps(loading, "abandoned carts")}
                    columns={columns}
                    data={carts}
                />
            </TableCard>

            {/* ================= CART DETAILS MODAL ================= */}

            {viewCart && (
                <Modal
                    title="Cart Details"
                    size="max-w-2xl"
                    onClose={() => setViewCart(null)}
                    footer={
                        <>
                            <button
                                type="button"
                                className={btnOutline}
                                onClick={() => setViewCart(null)}
                            >
                                Close
                            </button>

                            {normalize(viewCart.status) !== "RECOVERED" && (
                                <button
                                    type="button"
                                    className={btnPrimary}
                                    onClick={() => {
                                        const cart = viewCart;
                                        setViewCart(null);
                                        openReminder(cart);
                                    }}
                                >
                                    <FaEnvelope />
                                    Send Reminder
                                </button>
                            )}
                        </>
                    }
                >
                    <div className="space-y-5">
                        <div className="rounded-xl border border-[#ebe3d9] p-4">
                            <p className={detailLabel}>Customer</p>
                            <p className={detailValue}>{getCustomerName(viewCart)}</p>
                            <p className={detailValue}>{getCustomerEmail(viewCart)}</p>

                            {getCustomerPhone(viewCart) && (
                                <p className={detailValue}>{getCustomerPhone(viewCart)}</p>
                            )}
                        </div>

                        <div className="rounded-xl border border-[#ebe3d9] p-4">
                            <p className={detailLabel}>
                                Items ({getCartItems(viewCart).length})
                            </p>

                            <div className="mt-3 divide-y divide-[#ebe3d9]">
                                {getCartItems(viewCart).map((item, index) => (
                                    <div
                                        key={index}
                                        className="flex items-center justify-between gap-3 py-2.5 text-sm"
                                    >
                                        <div>
                                            <p className="font-semibold text-[#2f2822]">
                                                {getItemName(item)}
                                            </p>

                                            <p className="text-xs text-[#75695f]">
                                                Qty {item.quantity || 1}
                                            </p>
                                        </div>

                                        <p className="font-semibold text-[#6f533b]">
                                            {money((Number(item.price) || 0) * (Number(item.quantity) || 1))}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-3 flex items-center justify-between border-t border-[#ebe3d9] pt-3">
                                <p className={detailLabel}>Cart Total</p>
                                <p className="text-lg font-bold text-[#6f533b]">
                                    {money(getCartValue(viewCart))}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ebe3d9] p-4">
                            <div>
                                <p className={detailLabel}>Status</p>
                                <div className="mt-2">
                                    {renderStatus(viewCart.status || "ABANDONED")}
                                </div>
                            </div>

                            <div>
                                <p className={detailLabel}>Last Activity</p>
                                <p className={detailValue}>
                                    {dateTime(viewCart.lastActivityAt || viewCart.updatedAt)}
                                </p>
                            </div>
                        </div>
                    </div>
                </Modal>
            )}

            {/* ================= REMINDER MODAL ================= */}

            {reminderCart && (
                <Modal
                    title="Send Cart Reminder"
                    size="max-w-xl"
                    onClose={closeReminder}
                    footer={
                        <>
                            <button
                                type="button"
                                className={btnOutline}
                                disabled={actionLoading}
                                onClick={closeReminder}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                form="cart-reminder-form"
                                className={btnPrimary}
                                disabled={actionLoading}
                            >
                                {channel === "EMAIL" ? <FaEnvelope /> : <FaWhatsapp />}
                                {actionLoading ? "Sending..." : "Send Reminder"}
                            </button>
                        </>
                    }
                >
                    <form
                        id="cart-reminder-form"
                        onSubmit={handleSendReminder}
                        className="space-y-4"
                    >
                        <div className="rounded-xl bg-[#faf7f3] p-4">
                            <p className={detailLabel}>{getCustomerName(reminderCart)}</p>

                            <p className="mt-1 text-sm text-[#5a432f]">
                                {getCartItems(reminderCart).length} items ·{" "}
                                {money(getCartValue(reminderCart))}
                            </p>
                        </div>

                        <div>
                            <label className={labelCls}>Channel *</label>

                            <div className="grid grid-cols-2 gap-3">
                                {[
                                    ["EMAIL", "Email", FaEnvelope, getCustomerEmail(reminderCart)],
                                    ["WHATSAPP", "WhatsApp", FaWhatsapp, getCustomerPhone(reminderCart)],
                                ].map(([key, label, Icon, target]) => {
                                    const unavailable = !target || target === "N/A";

                                    return (
                                        <button
                                            key={key}
                                            type="button"
                                            disabled={unavailable}
                                            onClick={() => setChannel(key)}
                                            className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${channel === key
                                                ? "border-[#6f533b] bg-[#fff9ef]"
                                                : "border-[#ebe3d9] bg-white"
                                                }`}
                                        >
                                            <Icon className="text-[#6f533b]" size={18} />

                                            <span>
                                                <span className="block text-[13px] font-semibold text-[#2f2822]">
                                                    {label}
                                                </span>

                                                <span className="block text-xs text-[#75695f]">
                                                    {unavailable ? "Not available" : target}
                                                </span>
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div>
                            <label htmlFor="marketmanagement-custom-message" className={labelCls}>Custom Message</label>

                            <textarea id="marketmanagement-custom-message"
                                className={inputCls}
                                rows={4}
                                placeholder="Leave empty to use the default reminder template"
                                value={reminderMessage}
                                onChange={(event) => setReminderMessage(event.target.value)}
                            />
                        </div>
                    </form>
                </Modal>
            )}
        </>
    );
};

// ================= 4. REFERRAL PROGRAM (LATER PHASE) =================

const EMPTY_REFERRAL = {
    isEnabled: false,
    referrerRewardType: "FLAT",
    referrerRewardValue: "",
    refereeRewardType: "FLAT",
    refereeRewardValue: "",
    minOrderValue: "",
    maxReferralsPerUser: "",
};

const ReferralTab = () => {
    const [settings, setSettings] = useState({ ...EMPTY_REFERRAL });
    const [referrals, setReferrals] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const setField = (key, value) =>
        setSettings((prev) => ({ ...prev, [key]: value }));

    const fetchAll = useCallback(async () => {
        setLoading(true);

        try {
            const [settingsRes, listRes] = await Promise.all([
                makeApiRequest({ url: "marketing/referrals/settings", method: "GET" }),
                makeApiRequest({ url: "marketing/referrals", method: "GET" }),
            ]);

            const saved = getPayload(settingsRes);

            setSettings({
                ...EMPTY_REFERRAL,
                ...saved,
                referrerRewardValue: saved?.referrerRewardValue ?? "",
                refereeRewardValue: saved?.refereeRewardValue ?? "",
                minOrderValue: saved?.minOrderValue ?? "",
                maxReferralsPerUser: saved?.maxReferralsPerUser ?? "",
            });

            setReferrals(getArray(getPayload(listRes), ["referrals"]));
        } catch (error) {
            console.error("Referral fetch error:", error);
            toast.error(errMsg(error, "Unable to load referral program"));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAll();
    }, [fetchAll]);

    const handleSave = async (event) => {
        event.preventDefault();

        if (
            settings.isEnabled &&
            (!num(settings.referrerRewardValue) || !num(settings.refereeRewardValue))
        ) {
            toast.error("Please enter both reward values");
            return;
        }

        setSaving(true);

        try {
            const response = await makeApiRequest({
                url: "marketing/referrals/settings",
                method: "PUT",
                data: {
                    isEnabled: settings.isEnabled,
                    referrerRewardType: settings.referrerRewardType,
                    referrerRewardValue: num(settings.referrerRewardValue),
                    refereeRewardType: settings.refereeRewardType,
                    refereeRewardValue: num(settings.refereeRewardValue),
                    minOrderValue: num(settings.minOrderValue),
                    maxReferralsPerUser: num(settings.maxReferralsPerUser),
                },
            });

            toast.success(
                getPayload(response)?.message || "Referral settings saved"
            );

            await fetchAll();
        } catch (error) {
            console.error("Save referral settings error:", error);
            toast.error(errMsg(error, "Unable to save referral settings"));
        } finally {
            setSaving(false);
        }
    };

    const rewardField = (prefix, title) => (
        <div className="grid grid-cols-2 gap-3">
            <div>
                <label className={labelCls}>{title} Reward Type</label>

                <select
                    className={inputCls}
                    value={settings[`${prefix}RewardType`]}
                    onChange={(event) =>
                        setField(`${prefix}RewardType`, event.target.value)
                    }
                >
                    <option value="FLAT">Flat (₹)</option>
                    <option value="PERCENTAGE">Percentage (%)</option>
                </select>
            </div>

            <div>
                <label className={labelCls}>{title} Reward Value</label>

                <input
                    type="number"
                    min="0"
                    className={inputCls}
                    value={settings[`${prefix}RewardValue`]}
                    onChange={(event) =>
                        setField(`${prefix}RewardValue`, event.target.value)
                    }
                />
            </div>
        </div>
    );

    const columns = [
        {
            name: "Referrer",
            selector: (row) => row.referrer?.username || row.referrer?.name || "",
            sortable: true,
            minWidth: "180px",
            cell: (row) => (
                <div>
                    <p className="font-semibold">
                        {row.referrer?.username || row.referrer?.name || "N/A"}
                    </p>

                    <p className="mt-1 text-[12px] text-[#75695f]">
                        {row.referrer?.email || ""}
                    </p>
                </div>
            ),
        },
        {
            name: "Referred Customer",
            selector: (row) => row.referee?.username || row.referee?.name || "",
            sortable: true,
            minWidth: "180px",
            cell: (row) => (
                <div>
                    <p className="font-semibold">
                        {row.referee?.username || row.referee?.name || "N/A"}
                    </p>

                    <p className="mt-1 text-[12px] text-[#75695f]">
                        {row.referee?.email || ""}
                    </p>
                </div>
            ),
        },
        {
            name: "Code",
            selector: (row) => row.referralCode || "",
            minWidth: "130px",
            cell: (row) => (
                <span className="font-bold tracking-wide text-[#6f533b]">
                    {row.referralCode || "—"}
                </span>
            ),
        },
        {
            name: "Reward",
            selector: (row) => Number(row.rewardAmount || 0),
            sortable: true,
            minWidth: "110px",
            cell: (row) => (row.rewardAmount ? money(row.rewardAmount) : "—"),
        },
        {
            name: "Status",
            selector: (row) => row.status || "PENDING",
            sortable: true,
            minWidth: "130px",
            cell: (row) => renderStatus(row.status || "PENDING"),
        },
        {
            name: "Date",
            selector: (row) => row.createdAt || "",
            sortable: true,
            minWidth: "155px",
            cell: (row) => (
                <span className="text-xs text-[#75695f]">
                    {dateTime(row.createdAt)}
                </span>
            ),
        },
    ];

    return (
        <>
            <div className="mb-4 rounded-2xl border border-[#ebe3d9] bg-white p-6 shadow-[0_4px_18px_rgba(60,45,32,0.04)]">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h5 className="text-lg font-bold text-[#2f2822]">
                            Referral Program Settings
                        </h5>

                        <p className="mt-0.5 text-xs text-[#75695f]">
                            Reward customers who bring in new customers. Optional — planned for a later phase.
                        </p>
                    </div>

                    {renderStatus(settings.isEnabled ? "ACTIVE" : "INACTIVE")}
                </div>

                <form onSubmit={handleSave} className="space-y-4">
                    <Toggle
                        checked={settings.isEnabled}
                        onChange={(value) => setField("isEnabled", value)}
                        label="Enable referral program"
                        hint="Customers get a personal referral code once this is on."
                    />

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {rewardField("referrer", "Referrer")}
                        {rewardField("referee", "New Customer")}

                        <div>
                            <label htmlFor="marketmanagement-minimum-order-value-2" className={labelCls}>Minimum Order Value (₹)</label>

                            <input id="marketmanagement-minimum-order-value-2"
                                type="number"
                                min="0"
                                className={inputCls}
                                placeholder="No minimum"
                                value={settings.minOrderValue}
                                onChange={(event) =>
                                    setField("minOrderValue", event.target.value)
                                }
                            />
                        </div>

                        <div>
                            <label htmlFor="marketmanagement-max-referrals-per-customer" className={labelCls}>Max Referrals per Customer</label>

                            <input id="marketmanagement-max-referrals-per-customer"
                                type="number"
                                min="0"
                                className={inputCls}
                                placeholder="Unlimited"
                                value={settings.maxReferralsPerUser}
                                onChange={(event) =>
                                    setField("maxReferralsPerUser", event.target.value)
                                }
                            />
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button type="submit" className={btnPrimary} disabled={saving}>
                            {saving ? "Saving..." : "Save Settings"}
                        </button>
                    </div>
                </form>
            </div>

            <TableCard
                title="Referrals"
                description="Every referral made through the program and its reward status."
                count={referrals.length}
                action={
                    <button
                        type="button"
                        className={btnOutline}
                        onClick={fetchAll}
                        disabled={loading}
                    >
                        <FaSyncAlt
                            size={12}
                            className={loading ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>
                }
            >
                <DataTable
                    {...baseTableProps(loading, "referrals")}
                    columns={columns}
                    data={referrals}
                />
            </TableCard>
        </>
    );
};


const TABS = [
    { key: "coupons", label: "Coupons", icon: FaTicketAlt },
    { key: "offers", label: "Offers", icon: FaPercent },
    { key: "carts", label: "Abandoned Carts", icon: FaShoppingCart },
    { key: "referral", label: "Referral Program", icon: FaUserFriends },
];

const HEADINGS = {
    coupons: "Create discount codes and track how they are used.",
    offers: "Set up automatic discounts and bundle pricing.",
    carts: "Win back customers who left items in their cart.",
    referral: "Reward customers for referring new customers.",
};

const MarketingManagement = () => {
    const [activeTab, setActiveTab] = useState("coupons");

    return (
        <div className="min-h-screen bg-[#faf7f3] p-4 text-[#2f2822] md:p-7">

            {/* HEADER */}

            <div className="mb-6">
                <h1 className="mb-1 text-[28px] font-bold text-black">
                    Marketing
                </h1>

                <p className="text-sm text-black">
                    {HEADINGS[activeTab]}
                </p>
            </div>

            {/* TABS */}

            <div className="mb-4 flex gap-2 overflow-x-auto rounded-2xl border border-[#ebe3d9] bg-white p-2 shadow-[0_4px_18px_rgba(60,45,32,0.04)]">
                {TABS.map(({ key, label, icon: Icon }) => {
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
                            <Icon size={13} />
                            {label}
                        </button>
                    );
                })}
            </div>

            {/* ACTIVE TAB (unmounted when inactive so each tab refetches fresh data) */}

            {activeTab === "coupons" && <CouponsTab />}
            {activeTab === "offers" && <OffersTab />}
            {activeTab === "carts" && <AbandonedCartsTab />}
            {activeTab === "referral" && <ReferralTab />}
        </div>
    );
};

export default MarketingManagement;
