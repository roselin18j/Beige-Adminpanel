
import React, { useCallback, useEffect, useMemo, useState } from "react";
import DataTable from "react-data-table-component";
import { toast } from "react-toastify";
import {
  FaHistory,
  FaSearch,
  FaEye,
  FaSyncAlt,
  FaTimes,
  FaFilter,
  FaUserShield,
  FaCalendarAlt,
  FaGlobe,
  FaInfoCircle,
} from "react-icons/fa";
import { makeApiRequest } from "../../AxiosServices/apiCall";


const MODULES = [
  "PRODUCT",
  "CATEGORY",
  "COLLECTION",
  "INVENTORY",
  "WAREHOUSE",
  "ORDERS",
  "RETURNS",
  "PAYMENTS",
  "CUSTOMERS",
  "MARKETING",
  "COUPON",
  "OFFERS",
  "CONTENT",
  "CMS",
  "NOTIFICATIONS",
  "REPORTS",
  "SETTINGS",
  "ADMIN",
  "AUDIT_LOG",
];

const ACTIONS = [
  "CREATE",
  "UPDATE",
  "DELETE",
  "REFUND",
  "RULE_CHANGE",
  "SETTING_CHANGE",
  "EXPORT",
  "LOGIN",
  "LOGOUT",
];


const unwrapResponse = (response) => {
  let result = response?.data ?? response;

  if (result?.data !== undefined) {
    result = result.data;
  }

  return result || {};
};

const formatDate = (date) => {
  if (!date) return "-";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "-";

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatValue = (value) => {
  if (value === null || value === undefined) return "-";

  if (typeof value === "string") return value;

  return JSON.stringify(value, null, 2);
};

const getActionColor = (action) => {
  switch (String(action || "").toUpperCase()) {
    case "CREATE":
      return "bg-green-100 text-green-700";

    case "UPDATE":
      return "bg-[#f3ebe0] text-[#5a432f]";

    case "DELETE":
      return "bg-red-100 text-red-700";

    case "REFUND":
      return "bg-orange-100 text-orange-700";

    case "EXPORT":
      return "bg-[#f3ebe0] text-[#5a432f]";

    case "SETTING_CHANGE":
    case "RULE_CHANGE":
      return "bg-amber-100 text-amber-700";

    case "LOGIN":
      return "bg-emerald-100 text-emerald-700";

    case "LOGOUT":
      return "bg-gray-100 text-gray-700";

    default:
      return "bg-gray-100 text-gray-700";
  }
};


const customStyles = {
  table: {
    style: {
      minHeight: "68px",
      backgroundColor: "#ffffff",
    },
  },

  headRow: {
    style: {
      backgroundColor: "#f0e5d3",
      borderBottom: "1px solid #ebe3d9",
      minHeight: "52px",
    },
  },

  headCells: {
    style: {
      color: "#6f533b",
      fontSize: "13px",
      fontWeight: "700",
      paddingLeft: "16px",
      paddingRight: "16px",
    },
  },

  rows: {
    style: {
      minHeight: "62px",
      fontSize: "13px",
      color: "#2f2822",
      borderBottom: "1px solid #f0f0f0",
      "&:hover": {
        backgroundColor: "#fff9ef",
      },
    },
  },

  cells: {
    style: {
      paddingLeft: "16px",
      paddingRight: "16px",
    },
  },

  pagination: {
    style: {
      borderTop: "1px solid #ebe3d9",
      color: "#5a432f",
      minHeight: "56px",
    },
  },
};


const AuditLog = () => {

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  const [totalRows, setTotalRows] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const [searchText, setSearchText] = useState("");

  const [filters, setFilters] = useState({
    user: "",
    module: "",
    action: "",
    fromDate: "",
    toDate: "",
  });

  const [appliedFilters, setAppliedFilters] = useState({
    user: "",
    module: "",
    action: "",
    fromDate: "",
    toDate: "",
    search: "",
  });

  const [selectedLog, setSelectedLog] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [showDetails, setShowDetails] = useState(false);


  const [todayCount, setTodayCount] = useState(0);

  const fetchAuditLogs = useCallback(async () => {
    try {
      setLoading(true);

      const today = new Date().toISOString().slice(0, 10);
      makeApiRequest({ url: `audit-logs?page=1&limit=1&fromDate=${today}&toDate=${today}`, method: "GET" })
        .then((response) => setTodayCount(unwrapResponse(response).totalRows || 0))
        .catch(() => setTodayCount(0));

      const query = new URLSearchParams({
        page: String(currentPage),
        limit: String(perPage),
      });

      if (appliedFilters.user) {
        query.append("user", appliedFilters.user);
      }

      if (appliedFilters.module) {
        query.append("module", appliedFilters.module);
      }

      if (appliedFilters.action) {
        query.append("action", appliedFilters.action);
      }

      if (appliedFilters.fromDate) {
        query.append("fromDate", appliedFilters.fromDate);
      }

      if (appliedFilters.toDate) {
        query.append("toDate", appliedFilters.toDate);
      }

      if (appliedFilters.search) {
        query.append("search", appliedFilters.search);
      }

      const response = await makeApiRequest({
        url: `audit-logs?${query.toString()}`,
        method: "GET",
      });

      const result = unwrapResponse(response);

      if (result.status === false) {
        throw new Error(result.message || "Failed to fetch audit logs");
      }

      const records =
        result.logs ||
        result.auditLogs ||
        result.items ||
        [];

      setLogs(Array.isArray(records) ? records : []);

      setTotalRows(
        Number(
          result.totalRows ??
          result.total ??
          result.pagination?.total ??
          0
        )
      );
    } catch (error) {
      console.error("Fetch audit logs error:", error);

      setLogs([]);
      setTotalRows(0);

      toast.error(
        error?.message || "Unable to fetch audit logs"
      );
    } finally {
      setLoading(false);
    }
  }, [currentPage, perPage, appliedFilters]);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  // ================= FILTER HANDLERS =================

  const handleFilterChange = (e) => {
    const { name, value } = e.target;

    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSearch = () => {
    setCurrentPage(1);

    setAppliedFilters({
      ...filters,
      search: searchText.trim(),
    });
  };

  const handleResetFilters = () => {
    const emptyFilters = {
      user: "",
      module: "",
      action: "",
      fromDate: "",
      toDate: "",
    };

    setFilters(emptyFilters);
    setSearchText("");
    setCurrentPage(1);

    setAppliedFilters({
      ...emptyFilters,
      search: "",
    });
  };

  const handleRefresh = () => {
    fetchAuditLogs();
  };

  // ================= VIEW AUDIT DETAILS =================

  const handleViewDetails = async (row) => {
    try {
      setSelectedLog(row);
      setShowDetails(true);
      setDetailLoading(true);

      if (!row?._id) return;

      const response = await makeApiRequest({
        url: `audit-logs/${row._id}`,
        method: "GET",
      });

      const result = unwrapResponse(response);

      if (result.status === false) {
        throw new Error(
          result.message || "Unable to fetch audit details"
        );
      }

      const detail =
        result.log ||
        result.auditLog ||
        result;

      setSelectedLog(detail);
    } catch (error) {
      console.error("Audit detail error:", error);

      toast.error(
        error?.message || "Unable to fetch audit details"
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetails = () => {
    setShowDetails(false);
    setSelectedLog(null);
  };

  // ================= TABLE COLUMNS =================

  const columns = useMemo(
    () => [
      {
        name: "S.No",
        width: "60px",
        cell: (row, index) => (
          <span className="font-semibold text-[#6f533b]">
            {(currentPage - 1) * perPage + index + 1}
          </span>
        ),
      },

      {
        name: "DATE & TIME",
        minWidth: "135px",
        selector: (row) => row.createdAt,
        sortable: true,
        cell: (row) => (
          <div className="flex flex-col gap-1">
            <span className="font-medium text-[#2f2822]">
              {formatDate(row.createdAt)}
            </span>
          </div>
        ),
      },

      {
        name: "USER",
        minWidth: "230px",
        cell: (row) => (
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-[#f0e5d3] flex items-center justify-center text-[#6f533b]">
              <FaUserShield />
            </div>

            <div className="flex flex-col">
              <span className="font-semibold text-[#2f2822]">
                {row.adminName ||
                  row.userName ||
                  row.admin?.name ||
                  "Unknown User"}
              </span>

              <span className="text-xs text-[#75695f]">
                {row.adminEmail ||
                  row.userEmail ||
                  row.admin?.email ||
                  "-"}
              </span>
            </div>
          </div>
        ),
      },

      {
        name: "MODULE",
        minWidth: "115px",
        selector: (row) => row.module,
        sortable: true,
        cell: (row) => (
          <span className="px-3 py-1 rounded-full bg-[#faf7f3] text-[#5a432f] text-xs font-semibold">
            {row.module || "-"}
          </span>
        ),
      },

      {
        name: "ACTION",
        minWidth: "125px",
        selector: (row) => row.action,
        sortable: true,
        cell: (row) => (
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold ${getActionColor(
              row.action
            )}`}
          >
            {row.action || "-"}
          </span>
        ),
      },

      {
        name: "DESCRIPTION",
        minWidth: "190px",
        selector: (row) => row.description,
        cell: (row) => (
          <span
            className="text-[#5a432f] max-w-[250px] truncate"
            title={row.description}
          >
            {row.description || "-"}
          </span>
        ),
      },

      {
        name: "IP ADDRESS",
        minWidth: "100px",
        selector: (row) => row.ipAddress,
        cell: (row) => (
          <span className="text-[#75695f] text-xs">
            {row.ipAddress || "-"}
          </span>
        ),
      },

      {
        name: "DETAILS",
        width: "100px",
        center: true,
        cell: (row) => (
          <button
            type="button"
            onClick={() => handleViewDetails(row)}
            className="w-9 h-9 rounded-lg bg-[#f0e5d3] text-[#6f533b] hover:bg-[#6f533b] hover:text-white transition flex items-center justify-center"
            title="View audit details"
          >
            <FaEye />
          </button>
        ),
      },
    ],
    [currentPage, perPage]
  );

  // ================= STATISTICS =================


  // ================= UI =================

  return (
    <div className="min-h-screen bg-[#faf7f3] p-4 text-[#2f2822] md:p-7">

      {/* ================= HEADER ================= */}

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">

        <div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#f0e5d3] text-[#6f533b] flex items-center justify-center text-xl">
              <FaHistory />
            </div>

            <div>
              <h1 className="mb-1">Audit Log</h1>

              <p className="text-sm text-[#75695f]">
                Monitor and track all admin activities
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-2 rounded-lg bg-green-100 text-green-700 text-xs font-semibold">
            READ ONLY
          </span>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6f533b] text-white hover:bg-[#5a432f] transition disabled:opacity-50"
          >
            <FaSyncAlt className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

      </div>

      {/* ================= STAT CARDS ================= */}

      <div className="stat-grid grid grid-cols-2 gap-3 mb-5">

        <div className="bg-white rounded-xl border border-[#ebe3d9] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[#75695f]">
                Total Activities
              </p>

              <h3 className="text-2xl font-bold text-[#2f2822] mt-2">
                {totalRows.toLocaleString("en-IN")}
              </h3>
            </div>

            <div className="w-12 h-12 rounded-xl bg-[#f0e5d3] text-[#6f533b] flex items-center justify-center text-xl">
              <FaHistory />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#ebe3d9] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[#75695f]">
                Today's Activities
              </p>

              <h3 className="text-2xl font-bold text-[#2f2822] mt-2">
                {todayCount}
              </h3>
            </div>

            <div className="w-12 h-12 rounded-xl bg-[#f3ebe0] text-[#2f2822] flex items-center justify-center text-xl">
              <FaCalendarAlt />
            </div>
          </div>
        </div>

      </div>

      {/* ================= FILTER SECTION ================= */}

      <div className="bg-white rounded-xl border border-[#ebe3d9] shadow-sm p-4 md:p-5 mb-6">

        <div className="flex items-center gap-2 mb-4">
          <FaFilter className="text-[#6f533b]" />

          <h3 className="font-bold text-[#5a432f]">
            Filter Audit Logs
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">

          {/* Search */}

          <div>
            <label htmlFor="auditlog-search" className="block text-sm font-semibold text-[#5a432f] mb-2">
              Search
            </label>

            <div className="relative">
              <FaSearch className="absolute left-3 top-3.5 text-[#75695f]" />

              <input id="auditlog-search"
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSearch();
                }}
                placeholder="Search user or description..."
                className="w-full pl-10 pr-3 py-3 rounded-lg border border-[#ebe3d9] bg-[#faf7f3] text-sm outline-none focus:border-[#6f533b]"
              />
            </div>
          </div>

          {/* User */}

          <div>
            <label htmlFor="auditlog-user" className="block text-sm font-semibold text-[#5a432f] mb-2">
              User
            </label>

            <input id="auditlog-user"
              type="text"
              name="user"
              value={filters.user}
              onChange={handleFilterChange}
              placeholder="Admin name or email"
              className="w-full px-3 py-3 rounded-lg border border-[#ebe3d9] bg-[#faf7f3] text-sm outline-none focus:border-[#6f533b]"
            />
          </div>

          {/* Module */}

          <div>
            <label htmlFor="auditlog-module" className="block text-sm font-semibold text-[#5a432f] mb-2">
              Module
            </label>

            <select id="auditlog-module"
              name="module"
              value={filters.module}
              onChange={handleFilterChange}
              className="w-full px-3 py-3 rounded-lg border border-[#ebe3d9] bg-[#faf7f3] text-sm outline-none focus:border-[#6f533b]"
            >
              <option value="">All Modules</option>

              {MODULES.map((module) => (
                <option key={module} value={module}>
                  {module.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </div>

          {/* Action */}

          <div>
            <label htmlFor="auditlog-action" className="block text-sm font-semibold text-[#5a432f] mb-2">
              Action
            </label>

            <select id="auditlog-action"
              name="action"
              value={filters.action}
              onChange={handleFilterChange}
              className="w-full px-3 py-3 rounded-lg border border-[#ebe3d9] bg-[#faf7f3] text-sm outline-none focus:border-[#6f533b]"
            >
              <option value="">All Actions</option>

              {ACTIONS.map((action) => (
                <option key={action} value={action}>
                  {action.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </div>

          {/* From Date */}

          <div>
            <label htmlFor="auditlog-from-date" className="block text-sm font-semibold text-[#5a432f] mb-2">
              From Date
            </label>

            <input id="auditlog-from-date"
              type="date"
              name="fromDate"
              value={filters.fromDate}
              onChange={handleFilterChange}
              className="w-full px-3 py-3 rounded-lg border border-[#ebe3d9] bg-[#faf7f3] text-sm outline-none focus:border-[#6f533b]"
            />
          </div>

          {/* To Date */}

          <div>
            <label htmlFor="auditlog-to-date" className="block text-sm font-semibold text-[#5a432f] mb-2">
              To Date
            </label>

            <input id="auditlog-to-date"
              type="date"
              name="toDate"
              value={filters.toDate}
              min={filters.fromDate || undefined}
              onChange={handleFilterChange}
              className="w-full px-3 py-3 rounded-lg border border-[#ebe3d9] bg-[#faf7f3] text-sm outline-none focus:border-[#6f533b]"
            />
          </div>

        </div>

        <div className="flex flex-wrap justify-end gap-3 mt-5">

          <button
            type="button"
            onClick={handleResetFilters}
            className="px-5 py-2.5 rounded-lg border border-[#ebe3d9] text-[#5a432f] hover:bg-[#fff9ef] text-sm font-semibold transition"
          >
            Reset
          </button>

          <button
            type="button"
            onClick={handleSearch}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#6f533b] text-white hover:bg-[#5a432f] text-sm font-semibold transition"
          >
            <FaSearch />
            Apply Filters
          </button>

        </div>

      </div>

      {/* ================= AUDIT TABLE ================= */}

      <div className="bg-white rounded-xl border border-[#ebe3d9] shadow-sm overflow-hidden">

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 md:p-5 border-b border-[#ebe3d9]">

          <div>
            <h3 className="text-lg font-bold text-[#5a432f]">
              Activity History
            </h3>

            <p className="text-xs text-[#75695f] mt-1">
              All administrative activities are recorded here.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-green-700 bg-green-50 px-3 py-2 rounded-lg">
            <FaInfoCircle />
            Records cannot be modified or deleted
          </div>

        </div>

        <DataTable
          columns={columns}
          data={logs}
          customStyles={customStyles}
          progressPending={loading}
          pagination
          paginationServer
          paginationTotalRows={totalRows}
          paginationDefaultPage={1}
          paginationPerPage={perPage}
          paginationRowsPerPageOptions={[10, 20, 50, 100]}
          onChangePage={(page) => setCurrentPage(page)}
          onChangeRowsPerPage={(newPerPage, page) => {
            setPerPage(newPerPage);
            setCurrentPage(page);
          }}
          highlightOnHover
          responsive
          striped={false}
          persistTableHead
          noDataComponent={
            <div className="py-12 text-center">
              <FaHistory className="mx-auto text-4xl text-[#a3958a] mb-3" />

              <p className="font-semibold text-[#5a432f]">
                No audit records found
              </p>

              <p className="text-sm text-[#75695f] mt-1">
                Activities will appear here when admin actions are recorded.
              </p>
            </div>
          }
        />

      </div>

      {/* ================= DETAILS MODAL ================= */}

      {showDetails && (
        <div className="fixed inset-0 z-50 bg-[#2f2822]/45 flex items-center justify-center p-3 md:p-5">

          <div className="bg-white w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl">

            {/* Modal Header */}

            <div className="sticky top-0 z-10 bg-[#f0e5d3] px-5 py-4 flex items-center justify-between border-b border-[#ebe3d9]">

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-white text-[#6f533b] flex items-center justify-center">
                  <FaHistory />
                </div>

                <div>
                  <h3 className="text-lg font-bold text-[#5a432f]">
                    Audit Log Details
                  </h3>

                  <p className="text-xs text-[#75695f]">
                    Read-only activity information
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeDetails}
                className="w-9 h-9 rounded-lg hover:bg-white/70 text-[#5a432f] flex items-center justify-center"
              >
                <FaTimes />
              </button>

            </div>

            {detailLoading ? (
              <div className="py-16 text-center text-[#75695f]">
                <FaSyncAlt className="animate-spin text-2xl mx-auto mb-3" />
                Loading audit details...
              </div>
            ) : selectedLog ? (

              <div className="p-5 space-y-6">

                {/* Basic Information */}

                <div>
                  <h4 className="font-bold text-[#5a432f] mb-3">
                    Activity Information
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                    <div className="bg-[#faf7f3] rounded-lg p-3">
                      <p className="text-xs text-[#75695f] mb-1">
                        User
                      </p>

                      <p className="font-semibold text-[#2f2822]">
                        {selectedLog.adminName ||
                          selectedLog.userName ||
                          selectedLog.admin?.name ||
                          "Unknown User"}
                      </p>

                      <p className="text-xs text-[#75695f] mt-1">
                        {selectedLog.adminEmail ||
                          selectedLog.userEmail ||
                          selectedLog.admin?.email ||
                          "-"}
                      </p>
                    </div>

                    <div className="bg-[#faf7f3] rounded-lg p-3">
                      <p className="text-xs text-[#75695f] mb-1">
                        Date & Time
                      </p>

                      <p className="font-semibold text-[#2f2822]">
                        {formatDate(selectedLog.createdAt)}
                      </p>
                    </div>

                    <div className="bg-[#faf7f3] rounded-lg p-3">
                      <p className="text-xs text-[#75695f] mb-1">
                        Module
                      </p>

                      <p className="font-semibold text-[#2f2822]">
                        {selectedLog.module || "-"}
                      </p>
                    </div>

                    <div className="bg-[#faf7f3] rounded-lg p-3">
                      <p className="text-xs text-[#75695f] mb-1">
                        Action
                      </p>

                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${getActionColor(
                          selectedLog.action
                        )}`}
                      >
                        {selectedLog.action || "-"}
                      </span>
                    </div>

                    <div className="bg-[#faf7f3] rounded-lg p-3 sm:col-span-2">
                      <p className="text-xs text-[#75695f] mb-1">
                        Description
                      </p>

                      <p className="font-medium text-[#2f2822]">
                        {selectedLog.description || "-"}
                      </p>
                    </div>

                    <div className="bg-[#faf7f3] rounded-lg p-3">
                      <p className="text-xs text-[#75695f] mb-1 flex items-center gap-2">
                        <FaGlobe />
                        IP Address
                      </p>

                      <p className="font-semibold text-[#2f2822]">
                        {selectedLog.ipAddress || "-"}
                      </p>
                    </div>

                    <div className="bg-[#faf7f3] rounded-lg p-3">
                      <p className="text-xs text-[#75695f] mb-1">
                        User Agent
                      </p>

                      <p className="text-sm text-[#2f2822] break-all">
                        {selectedLog.userAgent || "-"}
                      </p>
                    </div>

                  </div>
                </div>

                {/* Before and After */}

                <div>
                  <h4 className="font-bold text-[#5a432f] mb-3">
                    Before & After Changes
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    <div className="border border-red-200 rounded-xl overflow-hidden">

                      <div className="bg-red-50 px-4 py-3 border-b border-red-200">
                        <h5 className="font-bold text-red-700">
                          Before
                        </h5>

                        <p className="text-xs text-red-500">
                          Previous values
                        </p>
                      </div>

                      <pre className="p-4 text-xs text-[#2f2822] overflow-x-auto whitespace-pre-wrap break-words max-h-80">
                        {formatValue(selectedLog.before)}
                      </pre>

                    </div>

                    <div className="border border-green-200 rounded-xl overflow-hidden">

                      <div className="bg-green-50 px-4 py-3 border-b border-green-200">
                        <h5 className="font-bold text-green-700">
                          After
                        </h5>

                        <p className="text-xs text-green-600">
                          Updated values
                        </p>
                      </div>

                      <pre className="p-4 text-xs text-[#2f2822] overflow-x-auto whitespace-pre-wrap break-words max-h-80">
                        {formatValue(selectedLog.after)}
                      </pre>

                    </div>

                  </div>
                </div>

                {/* Additional Information */}

                {selectedLog.targetId && (
                  <div className="bg-[#faf7f3] rounded-lg p-3">
                    <p className="text-xs text-[#75695f] mb-1">
                      Target Record ID
                    </p>

                    <p className="text-sm font-medium text-[#2f2822] break-all">
                      {String(selectedLog.targetId)}
                    </p>
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={closeDetails}
                    className="px-6 py-2.5 rounded-lg bg-[#6f533b] text-white hover:bg-[#5a432f] font-semibold transition"
                  >
                    Close
                  </button>
                </div>

              </div>

            ) : (
              <div className="p-10 text-center text-[#75695f]">
                No audit details available.
              </div>
            )}

          </div>

        </div>
      )}

    </div>
  );
};

export default AuditLog;
