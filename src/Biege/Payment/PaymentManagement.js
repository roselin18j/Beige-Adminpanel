import React, { useCallback, useEffect, useMemo, useState } from "react";
import DataTable from "react-data-table-component";
import { toast } from "react-toastify";
import {
  FaSyncAlt,
  FaDownload,
  FaCreditCard,
  FaCheckCircle,
  FaTimesCircle,
  FaUndo,
  FaUniversity,
  FaEye,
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

const labelCls = "mb-1.5 block text-[13px] font-semibold text-[#2f2822]";

const btnBase =
  "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-[18px] py-[9px] text-[13px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-60";

const btnPrimary = `${btnBase} bg-[#6f533b] text-white shadow-[0_6px_14px_rgba(111,83,59,0.2)]`;

const btnOutline = `${btnBase} border border-[#ebe3d9] bg-white text-[#5a432f] hover:border-[#6f533b] hover:bg-[#fff9ef]`;

const actBase =
  "inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition";

const detailLabel = "text-[13px] font-bold text-[#2f2822]";
const detailValue = "mt-1 break-words text-sm text-[#5a432f]";



const statusColors = {
  // success
  PAID: "bg-[#e1f6ea] text-[#1f9d62]",
  SUCCESS: "bg-[#e1f6ea] text-[#1f9d62]",
  PROCESSED: "bg-[#e1f6ea] text-[#1f9d62]",
  SETTLED: "bg-[#e1f6ea] text-[#1f9d62]",
  CAPTURED: "bg-[#e1f6ea] text-[#1f9d62]",
  REFUNDED: "bg-[#e1f6ea] text-[#1f9d62]",
  // failed
  FAILED: "bg-[#fdeaea] text-[#d64550]",
  REJECTED: "bg-[#fdeaea] text-[#d64550]",
  CANCELLED: "bg-[#fdeaea] text-[#d64550]",
  // waiting
  PENDING: "bg-[#fff3d6] text-[#b7791f]",
  PROCESSING: "bg-[#fff3d6] text-[#b7791f]",
  CREATED: "bg-[#fff3d6] text-[#b7791f]",
  INITIATED: "bg-[#f3ebe0] text-[#6f533b]",
};

const renderStatus = (value) => {
  const key = String(value || "").toUpperCase();
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[12px] font-bold tracking-wide ${
        statusColors[key] || "bg-[#ebe3d9] text-[#75695f]"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {key ? key.replaceAll("_", " ") : "N/A"}
    </span>
  );
};

const tableCustomStyles = {
  table: { style: { backgroundColor: "#ffffff" } },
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



function Modal({ title, onClose, size = "max-w-lg", children, footer }) {
  return (
    <div
      className="fixed inset-0 z-[1050] flex items-center justify-center overflow-y-auto bg-[#2f2822]/45 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${size} overflow-hidden rounded-2xl bg-white shadow-[0_20px_50px_rgba(60,45,32,0.2)]`}
      >
        <div className="flex items-center justify-between bg-[#5a432f] px-6 py-[18px]">
          <h5 className="text-lg font-bold text-white">{title}</h5>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="cursor-pointer text-2xl leading-none text-white"
          >
            &times;
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto p-6">{children}</div>

        <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#ebe3d9] px-6 py-4">
          {footer}
        </div>
      </div>
    </div>
  );
}



const getPayload = (response) =>
  response?.data?.data ?? response?.data ?? response ?? {};

const getArray = (payload, keys = []) => {
  if (Array.isArray(payload)) return payload;
  for (const key of keys) {
    if (Array.isArray(payload?.[key])) return payload[key];
  }
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const money = (value, currency = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency || "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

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

const normalize = (value) => String(value || "").toUpperCase();

const useDebouncedValue = (value, delay = 400) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
};



const METHOD_OPTIONS = [
  { value: "card", label: "Card" },
  { value: "netbanking", label: "Net Banking" },
  { value: "upi", label: "UPI" },
  { value: "wallet", label: "Wallet" },
  { value: "emi", label: "EMI" },
];

const FILTER_CONFIG = {
  transactions: {
    endpoint: "payments",
    arrayKeys: ["payments", "transactions", "paymentDetails"],
    searchLabel: "Search Transactions",
    searchPlaceholder: "Search order ID, payment ID or gateway reference",
    statusLabel: "Payment Status",
    statusAll: "All Status",
    statusOptions: [
      { value: "PENDING", label: "Pending" },
      { value: "PAID", label: "Paid" },
      { value: "FAILED", label: "Failed" },
      { value: "REFUNDED", label: "Refunded" },
    ],
    methodOptions: METHOD_OPTIONS,
  },
  refunds: {
    endpoint: "refunds",
    arrayKeys: ["refunds", "returns", "items"],
    searchLabel: "Search Refunds",
    searchPlaceholder: "Search return ID, order ID or gateway refund ID",
    statusLabel: "Refund Status",
    statusAll: "All Status",
    statusOptions: [
      { value: "INITIATED", label: "Initiated" },
      { value: "PROCESSING", label: "Processing" },
      { value: "PROCESSED", label: "Processed" },
      { value: "FAILED", label: "Failed" },
    ],
    methodOptions: null,
  },
  settlements: {
    endpoint: "settlements",
    arrayKeys: ["settlements", "items"],
    searchLabel: "Search Settlements",
    searchPlaceholder: "Search settlement ID or UTR",
    statusLabel: "Settlement Status",
    statusAll: "All Status",
    statusOptions: [
      { value: "created", label: "Created" },
      { value: "processed", label: "Processed" },
      { value: "failed", label: "Failed" },
    ],
    methodOptions: null,
  },
  failed: {
    endpoint: "failed-payments",
    arrayKeys: ["failedPayments", "payments", "paymentDetails"],
    searchLabel: "Search Failed Payments",
    searchPlaceholder: "Search order ID, payment ID or failure reason",
    statusLabel: null,
    statusAll: null,
    statusOptions: null,
    methodOptions: METHOD_OPTIONS,
  },
};

const EMPTY_FILTERS = { search: "", status: "", method: "", startDate: "", endDate: "" };

const buildQuery = (filters) => {
  const params = new URLSearchParams();
  if (filters.search.trim()) params.set("search", filters.search.trim());
  if (filters.status) params.set("status", filters.status);
  if (filters.method) params.set("method", filters.method);
  if (filters.startDate) params.set("startDate", filters.startDate);
  if (filters.endDate) params.set("endDate", filters.endDate);
  const query = params.toString();
  return query ? `?${query}` : "";
};

const hasActiveFilters = (filters) =>
  Object.values(filters).some((value) => String(value).trim() !== "");

const GRID_COLS = {
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
  4: "md:grid-cols-4",
};


const FilterCard = ({ config, values, onChange, onClear }) => {
  const fieldCount =
    2 + (config.statusOptions ? 1 : 0) + (config.methodOptions ? 1 : 0);

  return (
    <div className="mb-4 rounded-2xl border border-[#ebe3d9] bg-white p-6 shadow-[0_4px_18px_rgba(60,45,32,0.04)]">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="w-full max-w-[400px]">
          <label htmlFor="payment-search" className={labelCls}>{config.searchLabel}</label>
          <input
            id="payment-search"
            type="text"
            className={inputCls}
            placeholder={config.searchPlaceholder}
            value={values.search}
            onChange={(event) => onChange("search", event.target.value)}
          />
        </div>

        <button
          type="button"
          className={btnOutline}
          onClick={onClear}
          disabled={!hasActiveFilters(values)}
        >
          <FaSyncAlt size={12} />
          Clear Filters
        </button>
      </div>

      <div className={`grid grid-cols-1 gap-4 ${GRID_COLS[fieldCount]}`}>
        {config.statusOptions && (
          <div>
            <label htmlFor="payment-status" className={labelCls}>{config.statusLabel}</label>
            <select
              id="payment-status"
              className={inputCls}
              value={values.status}
              onChange={(event) => onChange("status", event.target.value)}
            >
              <option value="">{config.statusAll}</option>
              {config.statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {config.methodOptions && (
          <div>
            <label htmlFor="paymentmanagement-payment-method" className={labelCls}>Payment Method</label>
            <select id="paymentmanagement-payment-method"
              className={inputCls}
              value={values.method}
              onChange={(event) => onChange("method", event.target.value)}
            >
              <option value="">All Methods</option>
              {config.methodOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="paymentmanagement-from-date" className={labelCls}>From Date</label>
          <input id="paymentmanagement-from-date"
            type="date"
            className={inputCls}
            value={values.startDate}
            max={values.endDate || undefined}
            onChange={(event) => onChange("startDate", event.target.value)}
          />
        </div>

        <div>
          <label htmlFor="paymentmanagement-to-date" className={labelCls}>To Date</label>
          <input id="paymentmanagement-to-date"
            type="date"
            className={inputCls}
            value={values.endDate}
            min={values.startDate || undefined}
            onChange={(event) => onChange("endDate", event.target.value)}
          />
        </div>
      </div>
    </div>
  );
};


const TableCard = ({ title, description, count, action, children }) => (
  <div className="overflow-hidden rounded-2xl border border-[#ebe3d9] bg-white shadow-[0_4px_18px_rgba(60,45,32,0.04)]">
    <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#ebe3d9] px-6 py-[18px]">
      <div>
        <h5 className="text-lg font-bold text-[#2f2822]">{title}</h5>
        {description && (
          <p className="mt-0.5 text-xs text-[#75695f]">{description}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {action}
        <span className="rounded-[10px] bg-[#f0e5d3] px-3.5 py-1.5 text-xs font-bold text-[#6f533b]">
          Total Records: {count}
        </span>
      </div>
    </div>
    {children}
  </div>
);



const PaymentManagement = () => {
  const [transactions, setTransactions] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [failedPayments, setFailedPayments] = useState([]);
  const [loadingTabs, setLoadingTabs] = useState({
    transactions: false,
    refunds: false,
    settlements: false,
    failed: false,
  });
  const [syncing, setSyncing] = useState(false);

  const [activeTab, setActiveTab] = useState("transactions");


  const [filters, setFilters] = useState({
    transactions: { ...EMPTY_FILTERS },
    refunds: { ...EMPTY_FILTERS },
    settlements: { ...EMPTY_FILTERS },
    failed: { ...EMPTY_FILTERS },
  });

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [selectedType, setSelectedType] = useState("");

  const updateFilter = (tab, key, value) =>
    setFilters((prev) => ({ ...prev, [tab]: { ...prev[tab], [key]: value } }));

  const clearFilters = (tab) =>
    setFilters((prev) => ({ ...prev, [tab]: { ...EMPTY_FILTERS } }));


  const debouncedFilters = useDebouncedValue(filters, 400);

  const queries = useMemo(
    () => ({
      transactions: buildQuery(debouncedFilters.transactions),
      refunds: buildQuery(debouncedFilters.refunds),
      settlements: buildQuery(debouncedFilters.settlements),
      failed: buildQuery(debouncedFilters.failed),
    }),
    [debouncedFilters]
  );

  const setters = useMemo(
    () => ({
      transactions: setTransactions,
      refunds: setRefunds,
      settlements: setSettlements,
      failed: setFailedPayments,
    }),
    []
  );

  const fetchTab = useCallback(
    async (tab, query) => {
      const config = FILTER_CONFIG[tab];
      setLoadingTabs((prev) => ({ ...prev, [tab]: true }));
      try {
        const response = await makeApiRequest({
          url: `${config.endpoint}${query}`,
          method: "GET",
        });
        setters[tab](getArray(getPayload(response), config.arrayKeys));
      } catch (error) {
        console.error(`${tab} fetch error:`, error);
        toast.error(
          error?.response?.data?.message || error?.message || `Unable to load ${tab}`
        );
      } finally {
        setLoadingTabs((prev) => ({ ...prev, [tab]: false }));
      }
    },
    [setters]
  );

  useEffect(() => { fetchTab("transactions", queries.transactions); }, [fetchTab, queries.transactions]);
  useEffect(() => { fetchTab("refunds", queries.refunds); }, [fetchTab, queries.refunds]);
  // Settlements come from Razorpay: ask only when that tab is open.
  useEffect(() => { if (activeTab === "settlements") fetchTab("settlements", queries.settlements); }, [activeTab, fetchTab, queries.settlements]);
  useEffect(() => { fetchTab("failed", queries.failed); }, [fetchTab, queries.failed]);

  const refreshAll = () => {
    Object.keys(FILTER_CONFIG)
      .filter((tab) => tab !== "settlements" || activeTab === "settlements")
      .forEach((tab) => fetchTab(tab, queries[tab]));
  };

  const anyLoading = Object.values(loadingTabs).some(Boolean);

  const syncSettlements = async () => {
    setSyncing(true);
    try {
      const body = {};
      if (filters.settlements.startDate) body.from = filters.settlements.startDate;
      if (filters.settlements.endDate) body.to = filters.settlements.endDate;

      const response = await makeApiRequest({
        url: "settlements/sync",
        method: "POST",
        data: body,
      });

      const payload = getPayload(response);
      toast.success(payload?.message || "Settlement sync completed");
      await fetchTab("settlements", queries.settlements);
    } catch (error) {
      console.error("Settlement sync error:", error);
      toast.error(
        error?.response?.data?.message || error?.message || "Settlement sync failed"
      );
    } finally {
      setSyncing(false);
    }
  };

  const openDetails = (record, type) => {
    setSelectedRecord(record);
    setSelectedType(type);
  };

  const closeDetails = () => {
    setSelectedRecord(null);
    setSelectedType("");
  };

  const exportTransactions = () => {
    const rows = transactions.map((item) => ({
      Order_ID: item.orderId || "",
      Payment_ID: item.paymentId || item.gatewayReference || "",
      Gateway: item.gateway || "",
      Method: item.paymentMethod || "",
      Amount: item.amount ?? "",
      Currency: item.currency || "INR",
      Status: item.paymentStatus || "",
      Paid_At: item.paidAt || "",
      Created_At: item.createdAt || "",
    }));

    if (!rows.length) {
      toast.info("No transaction records to export");
      return;
    }

    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(","),
      ...rows.map((row) =>
        headers.map((header) => `"${String(row[header]).replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "payment-transactions.csv";
    link.click();
    URL.revokeObjectURL(url);
  };


  const ViewButton = ({ row, type, title }) => (
    <button
      type="button"
      onClick={() => openDetails(row, type)}
      title={title}
      className={`${actBase} border border-[#ebe3d9] bg-white text-[#6f533b] hover:bg-[#fff9ef]`}
    >
      <FaEye size={12} />
      View
    </button>
  );

  const idChip = (value) => (
    <span className="rounded-md bg-[#f0e5d3] px-2.5 py-1 font-mono text-xs text-[#6f533b]">
      {value || "N/A"}
    </span>
  );

  const dateCell = (value) => (
    <span className="text-xs text-[#75695f]">{dateTime(value)}</span>
  );


  const transactionColumns = [
    {
      name: "Order ID",
      selector: (row) => row.orderId || "—",
      sortable: true,
      minWidth: "150px",
      cell: (row) => <span className="font-bold text-[#6f533b]">{row.orderId || "N/A"}</span>,
    },
    {
      name: "Gateway Payment ID",
      selector: (row) => row.paymentId || row.gatewayReference || "—",
      sortable: true,
      minWidth: "200px",
      cell: (row) => idChip(row.paymentId || row.gatewayReference),
    },
    {
      name: "Gateway",
      selector: (row) => row.gateway || "—",
      sortable: true,
      cell: (row) => <span className="font-semibold text-[#2f2822]">{row.gateway || "N/A"}</span>,
    },
    {
      name: "Method",
      selector: (row) => row.paymentMethod || "—",
      sortable: true,
      cell: (row) => <span className="text-xs text-[#5a432f]">{row.paymentMethod || "N/A"}</span>,
    },
    {
      name: "Amount",
      selector: (row) => Number(row.amount || 0),
      sortable: true,
      minWidth: "130px",
      cell: (row) => <strong className="text-[#2f2822]">{money(row.amount, row.currency)}</strong>,
    },
    {
      name: "Status",
      selector: (row) => row.paymentStatus || "—",
      sortable: true,
      minWidth: "140px",
      cell: (row) => renderStatus(row.paymentStatus),
    },
    {
      name: "Date",
      selector: (row) => row.paidAt || row.createdAt || "",
      sortable: true,
      minWidth: "165px",
      cell: (row) => dateCell(row.paidAt || row.createdAt),
    },
    {
      name: "Action",
      minWidth: "110px",
      center: true,
      cell: (row) => <ViewButton row={row} type="transaction" title="View details" />,
    },
  ];

  const refundColumns = [
    {
      name: "Return ID",
      selector: (row) => row.returnId || row._id || "—",
      sortable: true,
      minWidth: "160px",
      cell: (row) => <span className="font-bold text-[#6f533b]">{row.returnId || row._id || "N/A"}</span>,
    },
    {
      name: "Order ID",
      selector: (row) => row.orderNumber || row.orderId?.orderId || row.orderId || "—",
      sortable: true,
      minWidth: "150px",
      cell: (row) => idChip(row.orderNumber || row.orderId?.orderId || row.orderId),
    },
    {
      name: "Gateway Refund ID",
      selector: (row) => row.refund?.gatewayRefundId || "—",
      minWidth: "190px",
      cell: (row) => idChip(row.refund?.gatewayRefundId),
    },
    {
      name: "Refund Type",
      selector: (row) => row.refund?.refundType || "—",
      sortable: true,
      cell: (row) => <span className="text-xs text-[#5a432f]">{row.refund?.refundType || "N/A"}</span>,
    },
    {
      name: "Amount",
      selector: (row) => Number(row.refund?.amount || 0),
      sortable: true,
      minWidth: "130px",
      cell: (row) => <strong className="text-[#2f2822]">{money(row.refund?.amount)}</strong>,
    },
    {
      name: "Status",
      selector: (row) => row.refund?.status || "NOT_INITIATED",
      sortable: true,
      minWidth: "160px",
      cell: (row) => renderStatus(row.refund?.status || "NOT_INITIATED"),
    },
    {
      name: "Date",
      selector: (row) => row.refund?.processedAt || row.updatedAt || row.createdAt || "",
      sortable: true,
      minWidth: "165px",
      cell: (row) => dateCell(row.refund?.processedAt || row.updatedAt || row.createdAt),
    },
    {
      name: "Action",
      minWidth: "110px",
      center: true,
      cell: (row) => <ViewButton row={row} type="refund" title="View refund" />,
    },
  ];

  const settlementColumns = [
    {
      name: "Settlement ID",
      selector: (row) => row.id || row.settlementId || "—",
      sortable: true,
      minWidth: "190px",
      cell: (row) => idChip(row.id || row.settlementId),
    },
    {
      name: "Amount",
      selector: (row) => Number(row.amount || 0),
      sortable: true,
      minWidth: "130px",
      cell: (row) => <strong className="text-[#2f2822]">{money(row.amount, row.currency)}</strong>,
    },
    {
      name: "Fees",
      selector: (row) => Number(row.fees || 0),
      sortable: true,
      cell: (row) => <span className="text-[#5a432f]">{money(row.fees, row.currency)}</span>,
    },
    {
      name: "Tax",
      selector: (row) => Number(row.tax || 0),
      sortable: true,
      cell: (row) => <span className="text-[#5a432f]">{money(row.tax, row.currency)}</span>,
    },
    {
      name: "UTR",
      selector: (row) => row.utr || "—",
      minWidth: "160px",
      cell: (row) => <span className="font-mono text-xs text-[#5a432f]">{row.utr || "N/A"}</span>,
    },
    {
      name: "Status",
      selector: (row) => row.status || "—",
      sortable: true,
      minWidth: "140px",
      cell: (row) => renderStatus(row.status),
    },
    {
      name: "Settled Date",
      selector: (row) => row.created_at || row.settledAt || "",
      sortable: true,
      minWidth: "165px",
      cell: (row) =>
        dateCell(row.created_at ? new Date(row.created_at * 1000) : row.settledAt),
    },
  ];

  const failedColumns = [
    {
      name: "Order ID",
      selector: (row) => row.orderId || "—",
      sortable: true,
      minWidth: "150px",
      cell: (row) => <span className="font-bold text-[#6f533b]">{row.orderId || "N/A"}</span>,
    },
    {
      name: "Payment ID",
      selector: (row) => row.paymentId || row.gatewayReference || "—",
      minWidth: "200px",
      cell: (row) => idChip(row.paymentId || row.gatewayReference),
    },
    {
      name: "Method",
      selector: (row) => row.paymentMethod || "—",
      sortable: true,
      cell: (row) => <span className="text-xs text-[#5a432f]">{row.paymentMethod || "N/A"}</span>,
    },
    {
      name: "Amount",
      selector: (row) => Number(row.amount || 0),
      sortable: true,
      minWidth: "130px",
      cell: (row) => <strong className="text-[#2f2822]">{money(row.amount, row.currency)}</strong>,
    },
    {
      name: "Failure Reason",
      selector: (row) => row.failureReason || "Not provided",
      wrap: true,
      minWidth: "210px",
      cell: (row) => (
        <span className="py-2 text-xs text-[#d64550]">
          {row.failureReason || "Not provided"}
        </span>
      ),
    },
    {
      name: "Date",
      selector: (row) => row.createdAt || "",
      sortable: true,
      minWidth: "165px",
      cell: (row) => dateCell(row.createdAt),
    },
    {
      name: "Action",
      minWidth: "110px",
      center: true,
      cell: (row) => <ViewButton row={row} type="failed" title="View details" />,
    },
  ];

  const tabs = [
    { key: "transactions", label: "Transactions", icon: FaCreditCard, count: transactions.length },
    { key: "refunds", label: "Refunds", icon: FaUndo, count: refunds.length },
    { key: "settlements", label: "Settlements", icon: FaUniversity, count: settlements.length },
    { key: "failed", label: "Failed Payments", icon: FaTimesCircle, count: failedPayments.length },
  ];

  const tableProps = (tab) => ({
    customStyles: tableCustomStyles,
    progressPending: loadingTabs[tab],
    progressComponent: (
      <div className="p-[30px] text-[#75695f]">Loading records...</div>
    ),
    pagination: true,
    paginationPerPage: 10,
    paginationRowsPerPageOptions: [10, 20, 50],
    highlightOnHover: true,
    responsive: true,
    persistTableHead: true,
  });

  const renderFilterCard = (tab) => (
    <FilterCard
      config={FILTER_CONFIG[tab]}
      values={filters[tab]}
      onChange={(key, value) => updateFilter(tab, key, value)}
      onClear={() => clearFilters(tab)}
    />
  );

  const noData = (text) => <div className="p-10 text-[#75695f]">{text}</div>;

  const successfulCount = transactions.filter(
    (item) => normalize(item.paymentStatus) === "PAID"
  ).length;
  const totalAmount = transactions.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const summaryCards = [
    {
      title: "Total Transactions",
      value: transactions.length,
      hint: `Total value: ${money(totalAmount)}`,
      icon: FaCreditCard,
      color: "bg-[#f0e5d3] text-[#6f533b]",
      tab: "transactions",
    },
    {
      title: "Successful Payments",
      value: successfulCount,
      icon: FaCheckCircle,
      color: "bg-[#e1f6ea] text-[#1f9d62]",
      tab: "transactions",
    },
    {
      title: "Failed Payments",
      value: failedPayments.length,
      icon: FaTimesCircle,
      color: "bg-[#fdeaea] text-[#d64550]",
      tab: "failed",
    },
    {
      title: "Refund Records",
      value: refunds.length,
      icon: FaUndo,
      color: "bg-[#f3ebe0] text-[#6f533b]",
      tab: "refunds",
    },
  ];

  const isRefund = selectedType === "refund";

  const detailFields = selectedRecord
    ? isRefund
      ? [
          ["Return ID", selectedRecord.returnId || selectedRecord._id],
          ["Order ID", selectedRecord.orderNumber || selectedRecord.orderId?.orderId || selectedRecord.orderId],
          ["Refund ID", selectedRecord.refund?.gatewayRefundId],
          ["Refund Type", selectedRecord.refund?.refundType],
          ["Refund Method", selectedRecord.refund?.refundMethod],
          ["Refund Amount", money(selectedRecord.refund?.amount)],
          ["Refund Status", selectedRecord.refund?.status],
          ["Reason", selectedRecord.refund?.reason || selectedRecord.reason],
          ["Processed At", dateTime(selectedRecord.refund?.processedAt)],
        ]
      : [
          ["Order ID", selectedRecord.orderId],
          ["Payment ID", selectedRecord.paymentId],
          ["Gateway Reference", selectedRecord.gatewayReference],
          ["Gateway", selectedRecord.gateway],
          ["Payment Method", selectedRecord.paymentMethod],
          ["Amount", money(selectedRecord.amount, selectedRecord.currency)],
          ["Currency", selectedRecord.currency],
          ["Payment Status", selectedRecord.paymentStatus],
          ["Failure Reason", selectedRecord.failureReason],
          ["Paid At", dateTime(selectedRecord.paidAt)],
          ["Created At", dateTime(selectedRecord.createdAt)],
        ]
    : [];

  const modalTitle = isRefund
    ? "Refund Details"
    : selectedType === "failed"
    ? "Failed Payment Details"
    : "Transaction Details";

  const modalHeadingId = selectedRecord
    ? isRefund
      ? selectedRecord.returnId || selectedRecord._id
      : selectedRecord.orderId
    : "";

  const modalStatus = selectedRecord
    ? isRefund
      ? selectedRecord.refund?.status || "NOT_INITIATED"
      : selectedRecord.paymentStatus
    : "";

  return (
    <div className="min-h-screen bg-[#faf7f3] p-4 text-[#2f2822] md:p-7">
      {/* HEADER */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3.5">
        <div>
          <h1 className="mb-1 text-[28px] font-bold text-black">Payment Management</h1>
          <p className="text-sm text-black">
            Manage transactions, refunds, Razorpay settlements and failed payments
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            className={btnOutline}
            onClick={refreshAll}
            disabled={anyLoading}
          >
            <FaSyncAlt size={12} className={anyLoading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button type="button" className={btnPrimary} onClick={exportTransactions}>
            <FaDownload size={12} />
            Export Transactions
          </button>
        </div>
      </div>


      <div className="mb-5 stat-grid grid grid-cols-2 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              onClick={() => setActiveTab(card.tab)}
              className="cursor-pointer rounded-2xl border border-[#ebe3d9] bg-white p-5 shadow-[0_4px_18px_rgba(60,45,32,0.04)] transition hover:border-[#6f533b]"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#75695f]">{card.title}</p>
                  <h3 className="mt-2 text-2xl font-bold text-[#2f2822]">{card.value}</h3>
                  {card.hint && (
                    <p className="mt-1 text-[12px] text-[#75695f]">{card.hint}</p>
                  )}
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
        {tabs.map(({ key, label, icon: Icon, count }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-[10px] px-[18px] py-[9px] text-[13px] font-semibold transition ${
                active
                  ? "bg-[#6f533b] text-white shadow-[0_6px_14px_rgba(111,83,59,0.2)]"
                  : "text-[#5a432f] hover:bg-[#fff9ef]"
              }`}
            >
              <Icon size={13} />
              {label}
              <span
                className={`rounded-full px-2 py-0.5 text-[12px] font-bold ${
                  active ? "bg-white/25 text-white" : "bg-[#f0e5d3] text-[#6f533b]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>


      {activeTab === "transactions" && (
        <>
          {renderFilterCard("transactions")}
          <TableCard
            title="Transaction List"
            description="Payment records stored in your PaymentDetail collection. Gateway references only, no card data stored."
            count={transactions.length}
          >
            <DataTable
              {...tableProps("transactions")}
              columns={transactionColumns}
              data={transactions}
              noDataComponent={noData("No transactions found")}
            />
          </TableCard>
        </>
      )}

      {activeTab === "refunds" && (
        <>
          {renderFilterCard("refunds")}
          <TableCard
            title="Refund List"
            description="Refund information is read from the refund subdocument in your Return collection."
            count={refunds.length}
          >
            <DataTable
              {...tableProps("refunds")}
              columns={refundColumns}
              data={refunds}
              noDataComponent={noData("No refund records found")}
            />
          </TableCard>
        </>
      )}

      {activeTab === "settlements" && (
        <>
          {renderFilterCard("settlements")}
          <TableCard
            title="Razorpay Settlement Reports"
            description="Settlement information is retrieved from Razorpay by your backend."
            count={settlements.length}
            action={
              <button
                type="button"
                className={btnPrimary}
                onClick={syncSettlements}
                disabled={syncing}
              >
                <FaSyncAlt size={12} className={syncing ? "animate-spin" : ""} />
                {syncing ? "Syncing..." : "Sync Razorpay"}
              </button>
            }
          >
            <DataTable
              {...tableProps("settlements")}
              progressPending={loadingTabs.settlements || syncing}
              columns={settlementColumns}
              data={settlements}
              noDataComponent={noData(
                "No settlement reports found. Use Sync Razorpay to fetch available reports."
              )}
            />
          </TableCard>
        </>
      )}

      {activeTab === "failed" && (
        <>
          {renderFilterCard("failed")}
          <TableCard
            title="Failed Payments"
            description="PaymentDetail records with paymentStatus FAILED."
            count={failedPayments.length}
          >
            <DataTable
              {...tableProps("failed")}
              columns={failedColumns}
              data={failedPayments}
              noDataComponent={noData("No failed payments found")}
            />
          </TableCard>
        </>
      )}

      {/* DETAILS MODAL */}
      {selectedRecord && (
        <Modal
          title={modalTitle}
          size="max-w-2xl"
          onClose={closeDetails}
          footer={
            <button type="button" className={btnOutline} onClick={closeDetails}>
              Close
            </button>
          }
        >
          <div className="space-y-5">
            <div className="rounded-xl border border-[#ebe3d9] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#75695f]">
                    {isRefund ? "Return ID" : "Order ID"}
                  </p>
                  <h3 className="font-bold text-[#6f533b]">{modalHeadingId || "N/A"}</h3>
                </div>

                {renderStatus(modalStatus)}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#ebe3d9] p-4 sm:grid-cols-2">
              {detailFields.map(([label, value]) => (
                <div key={label}>
                  <p className={detailLabel}>{label}</p>
                  <p className={detailValue}>{value || "N/A"}</p>
                </div>
              ))}
            </div>

            {!isRefund && selectedRecord.signature && (
              <div className="rounded-xl border border-[#ebe3d9] p-4">
                <p className={detailLabel}>Signature</p>
                <p className="mt-1 break-all font-mono text-xs text-[#5a432f]">
                  {selectedRecord.signature}
                </p>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default PaymentManagement;