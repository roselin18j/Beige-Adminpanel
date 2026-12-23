import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import * as XLSX from "xlsx";

const REPORT_CONFIG = {
  sales: {
    title: "Sales Report",
    endpoint: "reports/sales",
    icon: "fa-chart-line",
    stats: [
      {
        key: "totalRevenue",
        label: "Total Revenue",
        icon: "fa-indian-rupee-sign",
        color: "#23965e",
        bg: "#e4f7ed",
        type: "currency",
      },
      {
        key: "totalOrders",
        label: "Total Orders",
        icon: "fa-shopping-cart",
        color: "#6f533b",
        bg: "#f3ebe0",
        type: "number",
      },
      {
        key: "averageOrderValue",
        label: "Average Order Value",
        icon: "fa-chart-line",
        color: "#218cac",
        bg: "#e1f4fb",
        type: "currency",
      },
      {
        key: "totalDiscount",
        label: "Total Discounts",
        icon: "fa-tags",
        color: "#b7791f",
        bg: "#fff3d6",
        type: "currency",
      },
    ],
  },

  products: {
    title: "Products Report",
    endpoint: "reports/products",
    icon: "fa-box",
    stats: [
      {
        key: "totalProductsSold",
        label: "Products Sold",
        icon: "fa-box",
        color: "#23965e",
        bg: "#e4f7ed",
        type: "number",
      },
      {
        key: "bestSellerCount",
        label: "Best Sellers",
        icon: "fa-star",
        color: "#6f533b",
        bg: "#f3ebe0",
        type: "number",
      },
      {
        key: "slowMoverCount",
        label: "Slow Movers",
        icon: "fa-hourglass-half",
        color: "#b7791f",
        bg: "#fff3d6",
        type: "number",
      },
      {
        key: "totalStockValue",
        label: "Stock Value",
        icon: "fa-warehouse",
        color: "#218cac",
        bg: "#e1f4fb",
        type: "currency",
      },
    ],
  },

  customers: {
    title: "Customers Report",
    endpoint: "reports/customers",
    icon: "fa-users",
    stats: [
      {
        key: "totalCustomers",
        label: "Total Customers",
        icon: "fa-users",
        color: "#23965e",
        bg: "#e4f7ed",
        type: "number",
      },
      {
        key: "newCustomers",
        label: "New Customers",
        icon: "fa-user-plus",
        color: "#6f533b",
        bg: "#f3ebe0",
        type: "number",
      },
      {
        key: "returningCustomers",
        label: "Returning Customers",
        icon: "fa-repeat",
        color: "#218cac",
        bg: "#e1f4fb",
        type: "number",
      },
      {
        key: "totalLifetimeValue",
        label: "Lifetime Value",
        icon: "fa-indian-rupee-sign",
        color: "#b7791f",
        bg: "#fff3d6",
        type: "currency",
      },
    ],
  },

  ai: {
    title: "AI Scans and Saved Assessment Conversion",
    endpoint: "reports/ai",
    icon: "fa-brain",
    stats: [
      { key: "totalScans", label: "Skin assessments", icon: "fa-camera", color: "#23965e", bg: "#e4f7ed", type: "number" },
      { key: "totalLookSessions", label: "Makeup assessments", icon: "fa-palette", color: "#6f533b", bg: "#f3ebe0", type: "number" },
      { key: "totalFeedback", label: "With feedback", icon: "fa-comment", color: "#218cac", bg: "#e1f4fb", type: "number" },
      { key: "flaggedScans", label: "Flagged", icon: "fa-flag", color: "#b7791f", bg: "#fff3d6", type: "number" },
      { key: "scanToCart", label: "Saved assessment to bag", icon: "fa-cart-shopping", color: "#6f533b", bg: "#f3ebe0", type: "percentage" },
      { key: "scanToPurchase", label: "Saved assessment to paid order", icon: "fa-receipt", color: "#23965e", bg: "#e4f7ed", type: "percentage" },
    ],
  },

  marketing: {
    title: "Marketing Report",
    endpoint: "reports/marketing",
    icon: "fa-bullhorn",
    stats: [
      {
        key: "totalCouponsUsed",
        label: "Coupons Used",
        icon: "fa-ticket",
        color: "#23965e",
        bg: "#e4f7ed",
        type: "number",
      },
      {
        key: "couponOrders",
        label: "Coupon Orders",
        icon: "fa-shopping-cart",
        color: "#6f533b",
        bg: "#f3ebe0",
        type: "number",
      },
      {
        key: "couponRevenue",
        label: "Coupon Revenue",
        icon: "fa-indian-rupee-sign",
        color: "#218cac",
        bg: "#e1f4fb",
        type: "currency",
      },
      {
        key: "totalDiscountGiven",
        label: "Discount Given",
        icon: "fa-tags",
        color: "#b7791f",
        bg: "#fff3d6",
        type: "currency",
      },
    ],
  },

  gst: {
    title: "GST Report",
    endpoint: "reports/gst",
    icon: "fa-file-invoice",
    stats: [
      {
        key: "totalTaxableValue",
        label: "Taxable Value",
        icon: "fa-file-invoice",
        color: "#23965e",
        bg: "#e4f7ed",
        type: "currency",
      },
      {
        key: "totalCGST",
        label: "Total CGST",
        icon: "fa-percent",
        color: "#6f533b",
        bg: "#f3ebe0",
        type: "currency",
      },
      {
        key: "totalSGST",
        label: "Total SGST",
        icon: "fa-percent",
        color: "#218cac",
        bg: "#e1f4fb",
        type: "currency",
      },
      {
        key: "totalGST",
        label: "Total GST",
        icon: "fa-file-invoice-dollar",
        color: "#b7791f",
        bg: "#fff3d6",
        type: "currency",
      },
    ],
  },
};

const REPORT_TABS = Object.entries(REPORT_CONFIG).map(([key, config]) => ({
  key,
  label: config.title,
  icon: config.icon,
}));

const formatDateInput = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getDefaultDates = () => {
  const end = new Date();
  const start = new Date();

  start.setDate(start.getDate() - 30);

  return {
    startDate: formatDateInput(start),
    endDate: formatDateInput(end),
  };
};

const btnPrimary =
  "rounded-md bg-[#5a432f] px-[18px] py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#5a432f] disabled:cursor-not-allowed disabled:opacity-50";

const btnGhost =
  "rounded-md border border-[#e0d3c5] bg-white px-[18px] py-2.5 text-[13px] font-semibold text-[#6f533b] transition hover:border-[#6f533b] hover:bg-[#faf6f0] disabled:cursor-not-allowed disabled:opacity-50";

const fieldCore =
  "w-full rounded-md border border-[#e0d3c5] bg-white px-3 py-2.5 text-[13px] text-[#2f2822] outline-none transition focus:border-[#6f533b] focus:ring-[#6f533b]/30";

const thClass =
  "whitespace-nowrap px-4 py-3.5 text-left text-[12px] font-bold uppercase tracking-widest text-[#6f533b]";

const tdClass =
  "border-b border-[#ebe3d9] px-4 py-3.5 align-middle text-[13px] text-[#2f2822]";

const unwrapResponse = (response) => {
  let result = response?.data;

  if (result?.data !== undefined) {
    result = result.data;
  }

  return result || {};
};

const extractRows = (result) => {
  if (Array.isArray(result)) return result;

  const candidates = [
    result?.rows,
    result?.records,
    result?.items,
    result?.reports,
    result?.results,
    result?.list,
    result?.data,
  ];

  return candidates.find(Array.isArray) || [];
};

const extractSummary = (result) => {
  return (
    result?.summary ||
    result?.statistics ||
    result?.stats ||
    result?.totals ||
    {}
  );
};

const formatLabel = (value) =>
  String(value || "")
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();

const formatCurrency = (value) => {
  const number = Number(value || 0);

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(number);
};

const formatNumber = (value) => {
  return new Intl.NumberFormat("en-IN").format(Number(value || 0));
};

const formatCellValue = (value) => {
  if (value === null || value === undefined || value === "") return "-";

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (Array.isArray(value)) {
    return value.map(formatCellValue).join(", ");
  }

  if (typeof value === "object") {
    if (value.name) return value.name;
    if (value.productname) return value.productname;
    if (value.title) return value.title;
    if (value._id) return String(value._id);

    return JSON.stringify(value);
  }

  return String(value);
};

const exportCSV = (rows, filename) => {
  if (!rows.length) {
    toast.info("No records available to export");
    return;
  }

  const headers = Object.keys(rows[0]);

  const escapeValue = (value) => {
    const text = formatCellValue(value);
    return `"${String(text).replace(/"/g, '""')}"`;
  };

  const csv = [
    headers.map(escapeValue).join(","),
    ...rows.map((row) =>
      headers.map((header) => escapeValue(row[header])).join(","),
    ),
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
};

const exportExcel = (rows, filename) => {
  if (!rows.length) {
    toast.info("No records available to export");
    return;
  }

  try {
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Report");

    XLSX.writeFile(workbook, `${filename}.xlsx`);
  } catch (error) {
    console.error("Excel export error:", error);
    toast.error("Unable to export Excel file");
  }
};

function StatCard({ card, value }) {
  return (
    <div className="flex items-start justify-between rounded-[13px] border border-[#ebe3d9] bg-white px-[22px] py-5 shadow-[0_3px_12px_rgba(30,40,70,0.035)]">
      <div className="min-w-0">
        <div className="mb-2 text-sm text-[#75695f]">{card.label}</div>

        <div className="break-words text-[27px] font-bold leading-tight text-[#2f2822]">
          {value}
        </div>
      </div>

      <div
        className="ml-3 flex h-[46px] w-[46px] min-w-[46px] items-center justify-center rounded-xl text-[19px]"
        style={{
          background: card.bg,
          color: card.color,
        }}
      >
        <i className={`fa ${card.icon}`}></i>
      </div>
    </div>
  );
}

function Reports({ canExport = false }) {
  const initialDates = getDefaultDates();

  const [activeReport, setActiveReport] = useState("sales");

  const [startDate, setStartDate] = useState(initialDates.startDate);
  const [endDate, setEndDate] = useState(initialDates.endDate);

  const [reportData, setReportData] = useState([]);
  const [summary, setSummary] = useState({});

  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchReport = useCallback(
    async (customDates) => {
      const from = customDates?.startDate || startDate;
      const to = customDates?.endDate || endDate;

      if (!from || !to) {
        toast.error("Please select a date range");
        return;
      }

      if (new Date(from) > new Date(to)) {
        toast.error("Start date cannot be after end date");
        return;
      }

      try {
        setLoading(true);

        const config = REPORT_CONFIG[activeReport];

        const response = await makeApiRequest({
          url: `${config.endpoint}?startDate=${encodeURIComponent(
            from,
          )}&endDate=${encodeURIComponent(to)}`,
          method: "GET",
        });

        if (response?.data?.status === false || response?.status === false) {
          throw new Error(response?.data?.message || "Report request failed");
        }

        const result = unwrapResponse(response);

        const rows = extractRows(result);
        const reportSummary = extractSummary(result);

        setReportData(Array.isArray(rows) ? rows : []);
        setSummary(
          reportSummary && typeof reportSummary === "object"
            ? reportSummary
            : {},
        );

        setLastUpdated(new Date());
      } catch (error) {
        console.error("Fetch report error:", error);

        setReportData([]);
        setSummary({});

        toast.error(
          error?.response?.data?.message ||
            error.message ||
            "Failed to fetch report",
        );
      } finally {
        setLoading(false);
      }
    },
    [activeReport, startDate, endDate],
  );

  useEffect(() => {
    fetchReport();
  }, [activeReport]);

  const handleApplyFilter = () => {
    fetchReport();
  };

  const handleResetDates = () => {
    const dates = getDefaultDates();

    setStartDate(dates.startDate);
    setEndDate(dates.endDate);

    fetchReport(dates);
  };

  const handleQuickDate = (type) => {
    const today = new Date();
    const start = new Date();

    if (type === "TODAY") {
      // Keep today's date.
    } else if (type === "7D") {
      start.setDate(today.getDate() - 6);
    } else if (type === "30D") {
      start.setDate(today.getDate() - 29);
    } else if (type === "90D") {
      start.setDate(today.getDate() - 89);
    } else if (type === "YEAR") {
      start.setMonth(0, 1);
    }

    const dates = {
      startDate: formatDateInput(start),
      endDate: formatDateInput(today),
    };

    setStartDate(dates.startDate);
    setEndDate(dates.endDate);

    fetchReport(dates);
  };

  const columns = useMemo(() => {
    if (!reportData.length) return [];

    return Object.keys(reportData[0]).filter(
      (key) => !["_id", "__v", "password", "updatedAt"].includes(key),
    );
  }, [reportData]);

  const filteredRows = useMemo(() => {
    let rows = [...reportData];

    if (statusFilter !== "ALL") {
      rows = rows.filter(
        (row) => String(row.status || "").toUpperCase() === statusFilter,
      );
    }

    const query = search.trim().toLowerCase();

    if (query) {
      rows = rows.filter((row) =>
        Object.values(row).some((value) =>
          formatCellValue(value).toLowerCase().includes(query),
        ),
      );
    }

    return rows;
  }, [reportData, search, statusFilter]);

  const statCards = useMemo(() => {
    const config = REPORT_CONFIG[activeReport];

    return config.stats.map((card) => {
      const rawValue = summary[card.key];

      let value = "-";

      if (rawValue !== undefined && rawValue !== null) {
        if (card.type === "currency") {
          value = formatCurrency(rawValue);
        } else if (card.type === "percentage") {
          value = `${Number(rawValue).toFixed(2)}%`;
        } else {
          value = formatNumber(rawValue);
        }
      }

      return {
        ...card,
        value,
      };
    });
  }, [activeReport, summary]);

  const filename = `beige-${activeReport}-report-${startDate}-to-${endDate}`;

  const handleExportCSV = () => {
    if (!filteredRows.length) {
      toast.info("No report records available");
      return;
    }

    exportCSV(filteredRows, filename);
    toast.success("CSV exported successfully");
  };

  const handleExportExcel = () => {
    if (!filteredRows.length) {
      toast.info("No report records available");
      return;
    }

    exportExcel(filteredRows, filename);
    toast.success("Excel exported successfully");
  };

  const handleTabChange = (key) => {
    if (key === activeReport) return;

    setActiveReport(key);
    setSearch("");
    setStatusFilter("ALL");
  };

  const activeConfig = REPORT_CONFIG[activeReport];

  const hasStatusColumn = columns.some(
    (column) => column.toLowerCase() === "status",
  );

  return (
    <div className="min-h-screen bg-[#faf7f3] p-4 text-[#2f2822] md:p-7">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="mb-1.5 text-[28px] font-bold text-[#000]">Reports</h1>

          <p className="text-sm text-[#000]">
            Analyze your Beige store performance and export business reports.
          </p>
        </div>
      </div>

      <div className="mb-5 rounded-[13px] border border-[#ebe3d9] bg-white p-5 shadow-[0_3px_12px_rgba(30,40,70,0.035)]">
        <div className="mb-4 flex items-center gap-2">
          <i className="fa fa-calendar-alt text-[#6f533b]"></i>

          <h4 className="text-sm font-bold text-[#2f2822]">Filter Reports</h4>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {[
            { label: "Today", value: "TODAY" },
            { label: "Last 7 Days", value: "7D" },
            { label: "Last 30 Days", value: "30D" },
            { label: "Last 90 Days", value: "90D" },
            { label: "This Year", value: "YEAR" },
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => handleQuickDate(item.value)}
              disabled={loading}
              className={btnGhost}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="flex min-w-[180px] flex-col gap-1.5">
            <label htmlFor="reports-start-date" className="text-xs font-semibold text-[#5a432f]">
              Start Date
            </label>

            <input id="reports-start-date"
              type="date"
              value={startDate}
              max={endDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={fieldCore}
            />
          </div>

          <div className="flex min-w-[180px] flex-col gap-1.5">
            <label htmlFor="reports-end-date" className="text-xs font-semibold text-[#5a432f]">
              End Date
            </label>

            <input id="reports-end-date"
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={fieldCore}
            />
          </div>

          <button
            type="button"
            onClick={handleApplyFilter}
            disabled={loading}
            className={btnPrimary}
          >
            <i className="fa fa-filter mr-2"></i>
            Apply Filter
          </button>

          <button
            type="button"
            onClick={handleResetDates}
            disabled={loading}
            className={btnGhost}
          >
            <i className="fa fa-rotate-left mr-2"></i>
            Reset
          </button>
        </div>
      </div>

      <div className="mb-5 overflow-x-auto rounded-[13px] border border-[#ebe3d9] bg-white p-2 shadow-[0_3px_12px_rgba(30,40,70,0.035)]">
        <div className="flex min-w-max gap-2">
          {REPORT_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabChange(tab.key)}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-3 text-[13px] font-semibold transition ${
                activeReport === tab.key
                  ? "bg-[#6f533b] text-white shadow-sm"
                  : "bg-white text-[#6f533b] hover:bg-[#fff9ef]"
              }`}
            >
              <i className={`fa ${tab.icon}`}></i>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-5 stat-grid grid grid-cols-2 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => (
          <StatCard key={card.key} card={card} value={card.value} />
        ))}
      </div>

      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-lg font-bold text-[#2f2822]">
            {activeConfig.title}
          </h4>

          <p className="mt-0.5 text-xs text-[#75695f]">
            {startDate} to {endDate}
          </p>

          {lastUpdated && (
            <p className="mt-1 text-[12px] text-[#75695f]">
              Last updated: {lastUpdated.toLocaleString("en-IN")}
            </p>
          )}
        </div>

        {canExport && <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={btnGhost}
            onClick={handleExportCSV}
            disabled={loading || !filteredRows.length}
          >
            <i className="fa fa-file-csv mr-2"></i>
            Export CSV
          </button>

          <button
            type="button"
            className={btnPrimary}
            onClick={handleExportExcel}
            disabled={loading || !filteredRows.length}
          >
            <i className="fa fa-file-excel mr-2"></i>
            Export Excel
          </button>
        </div>}
      </div>

      <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
        <input aria-label="Search report records"
          type="text"
          placeholder="Search report records..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${fieldCore} report-search`}
        />

        {hasStatusColumn && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Status"
            className={`${fieldCore} report-status`}
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="DELIVERED">Delivered</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="SUCCESS">Success</option>
            <option value="FAILED">Failed</option>
          </select>
        )}

        <div className="flex-1"></div>

        <button
          type="button"
          onClick={() => fetchReport()}
          disabled={loading}
          className={btnGhost}
        >
          <i className="fa fa-refresh mr-2"></i>
          Refresh
        </button>
      </div>

      <div className="overflow-hidden rounded-[13px] border border-[#ebe3d9] bg-white shadow-[0_3px_12px_rgba(30,40,70,0.035)]">
        {loading ? (
          <div className="px-5 py-[60px] text-center text-[#75695f]">
            <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-[3px] border-[#e0d3c5] border-t-[#6f533b]"></div>

            <p className="text-sm">
              Loading {activeConfig.title.toLowerCase()}...
            </p>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="px-5 py-[60px] text-center text-[#75695f]">
            <div className="mb-3 text-4xl text-[#e0d3c5]">
              <i className="fa fa-chart-bar"></i>
            </div>

            <h3 className="mb-1.5 text-[22px] font-bold text-[#2f2822]">
              {reportData.length
                ? "No matching records"
                : "No report data found"}
            </h3>

            <p className="text-sm">
              {reportData.length
                ? "Try changing your search or status filter."
                : "There are no records for the selected date range."}
            </p>

            <button
              type="button"
              onClick={() => fetchReport()}
              className={`${btnGhost} mt-4`}
            >
              <i className="fa fa-refresh mr-2"></i>
              Try Again
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse">
              <thead className="bg-[#f0e5d3]">
                <tr>
                  <th className={thClass}>S.No</th>

                  {columns.map((column) => (
                    <th key={column} className={thClass}>
                      {formatLabel(column)}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredRows.map((row, index) => (
                  <tr
                    key={row._id || row.id || index}
                    className="transition-colors hover:bg-[#fff9ef]"
                  >
                    <td className={tdClass}>{index + 1}</td>

                    {columns.map((column) => {
                      const value = row[column];

                      const isStatus = column.toLowerCase() === "status";

                      return (
                        <td key={column} className={tdClass}>
                          {isStatus ? (
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-bold ${
                                [
                                  "ACTIVE",
                                  "DELIVERED",
                                  "SUCCESS",
                                  "PAID",
                                  "CONFIRMED",
                                  "SHIPPED",
                                  "APPROVED",
                                ].includes(String(value).toUpperCase())
                                  ? "bg-[#e3f2e8] text-[#2f6b46]"
                                  : ["PENDING", "PROCESSING"].includes(
                                        String(value).toUpperCase(),
                                      )
                                    ? "bg-[#fff3d6] text-[#95630c]"
                                    : "bg-[#fdecea] text-[#b42318]"
                              }`}
                            >
                              {formatCellValue(value)}
                            </span>
                          ) : (
                            <span className="break-words">
                              {formatCellValue(value)}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#75695f]">
        <p>
          Showing {filteredRows.length} of {reportData.length} records
        </p>

        <p>Report: {activeConfig.title}</p>
      </div>
    </div>
  );
}

export default Reports;
