
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import DataTable from "react-data-table-component";
import { toast } from "react-toastify";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import useRecordQuery from "../useRecordQuery";

const theme = {
  headBg: "#f0e5d3",
  headText: "#6f533b",
  brown: "#5a432f",
  primary: "#6f533b",
  navy: "#2f2822",
  muted: "#75695f",
  border: "#ebe3d9",
  inputBg: "#faf7f3",
  hover: "#fff9ef",
};

const inputCls =
  "w-full rounded-[10px] border border-[#ebe3d9] bg-[#faf7f3] px-3 py-2.5 text-sm text-[#2f2822] outline-none focus:border-[#6f533b] focus:ring-1 focus:ring-[#6f533b]";

const labelCls =
  "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#75695f]";

const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

const btnPrimary =
  `${btnBase} bg-[#6f533b] text-white hover:bg-[#5a432f]`;

const btnOutline =
  `${btnBase} border border-[#ebe3d9] bg-white text-[#5a432f] hover:bg-[#fff9ef]`;

const getPayload = (response) =>
  response?.data?.data || response?.data || response || {};

const getArray = (payload, keys = []) => {
  if (Array.isArray(payload)) return payload;

  for (const key of keys) {
    if (Array.isArray(payload?.[key])) return payload[key];
  }

  return [];
};

const formatDate = (date) => {
  if (!date) return "-";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "-";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const getCustomerName = (customer) =>
  customer?.name ||
  [customer?.username, customer?.lastname].filter(Boolean).join(" ") ||
  customer?.fullName ||
  "-";

const maskEmail = (email) => {
  if (!email || !email.includes("@")) return email || "-";

  const [name, domain] = email.split("@");

  return `${name.slice(0, 2)}***@${domain}`;
};

const maskPhone = (phone) => {
  if (!phone) return "-";

  const value = String(phone);

  return value.length > 4
    ? `${value.slice(0, 2)}******${value.slice(-2)}`
    : value;
};

const StatusBadge = ({ status }) => {
  const value = String(status || "ACTIVE").toUpperCase();

  const styles = {
    ACTIVE: "bg-green-50 text-green-700",
    INACTIVE: "bg-gray-100 text-gray-600",
    BLOCKED: "bg-red-50 text-red-700",
    PENDING: "bg-amber-50 text-amber-700",
    COMPLETED: "bg-green-50 text-green-700",
    PROCESSING: "bg-[#f3ebe0] text-[#5a432f]",
    FAILED: "bg-red-50 text-red-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[value] || "bg-gray-100 text-gray-600"
        }`}
    >
      {value.replaceAll("_", " ")}
    </span>
  );
};

const Modal = ({
  title,
  children,
  onClose,
  footer,
  size = "max-w-5xl",
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2f2822]/45 p-3 sm:p-5">
    <div
      className={`flex max-h-[92vh] w-full ${size} flex-col overflow-hidden rounded-2xl bg-white shadow-2xl`}
    >
      <div className="flex items-center justify-between bg-[#5a432f] px-5 py-4 text-white">
        <h2 className="text-lg font-semibold">{title}</h2>

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg px-3 py-1 text-xl text-white hover:bg-white/10"
        >
          ×
        </button>
      </div>

      <div className="overflow-y-auto p-5">{children}</div>

      {footer && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-[#ebe3d9] bg-white px-5 py-4">
          {footer}
        </div>
      )}
    </div>
  </div>
);

const SummaryCard = ({ title, value, icon, description }) => (
  <div className="rounded-xl border border-[#ebe3d9] bg-white p-4 shadow-sm">
    <div className="flex items-center justify-between">
      <p className="text-sm font-medium text-[#75695f]">{title}</p>
      <span className="text-xl">{icon}</span>
    </div>

    <h3 className="mt-2 text-2xl font-bold text-[#2f2822]">
      {value ?? 0}
    </h3>

    {description && (
      <p className="mt-1 text-xs text-[#75695f]">{description}</p>
    )}
  </div>
);

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalRows, setTotalRows] = useState(0);

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerId, selectCustomer, navigationKey] = useRecordQuery("customerId");
  const [customerDetails, setCustomerDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  const [note, setNote] = useState("");
  const [selectedTag, setSelectedTag] = useState("VIP");
  const [actionLoading, setActionLoading] = useState(false);

  // --------------------------------------------------
  // GET CUSTOMERS
  // --------------------------------------------------

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);

      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });

      if (search.trim()) params.append("search", search.trim());
      if (status) params.append("status", status);

      const response = await makeApiRequest({
        url: `customers?${params.toString()}`,
        method: "GET",
      });

      const payload = getPayload(response);

      const rows = getArray(payload, [
        "customers",
        "items",
        "users",
        "data",
      ]);

      setCustomers(rows);

      setTotalRows(
        payload?.total ??
        payload?.totalCustomers ??
        payload?.totalRecords ??
        rows.length
      );

      setSummary(payload?.summary || payload?.stats || {});
    } catch (error) {
      console.error("Fetch customers error:", error);
      toast.error(
        error?.response?.data?.message || "Failed to fetch customers"
      );
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, status]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  // --------------------------------------------------
  // CUSTOMER DETAILS
  // --------------------------------------------------

  const openCustomer = useCallback(async (customer, signal) => {
    const customerId = customer?._id || customer?.id;

    if (!customerId) {
      toast.error("Customer ID not found");
      return;
    }

    setSelectedCustomer(customer);
    setCustomerDetails(null);
    setActiveTab("overview");
    setDetailsLoading(true);

    try {
      const response = await makeApiRequest({
        url: `customers/${encodeURIComponent(customerId)}`,
        method: "GET",
        signal,
      });

      if (signal?.aborted) return;
      const payload = getPayload(response);

      setCustomerDetails(payload?.customer || payload);
    } catch (error) {
      if (signal?.aborted) return;
      console.error("Customer details error:", error);
      toast.error(
        error?.response?.data?.message ||
        "Failed to fetch customer details"
      );
    } finally {
      if (!signal?.aborted) setDetailsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!customerId) return;
    const controller = new AbortController();
    openCustomer({ _id: customerId }, controller.signal);
    return () => controller.abort();
  }, [customerId, navigationKey, openCustomer]);

  const closeCustomer = () => {
    selectCustomer(null);
    setSelectedCustomer(null);
    setCustomerDetails(null);
    setNote("");
  };

  // --------------------------------------------------
  // CUSTOMER ACTIONS
  // --------------------------------------------------

  const handleBlockToggle = async () => {
    const customer = customerDetails || selectedCustomer;
    const customerId = customer?._id || customer?.id;

    if (!customerId) return;

    const isBlocked =
      customer?.status === "BLOCKED" || customer?.isBlocked === true;

    const endpoint = isBlocked
      ? `customers/${customerId}/unblock`
      : `customers/${customerId}/block`;

    try {
      setActionLoading(true);

      const response = await makeApiRequest({
        url: endpoint,
        method: "POST",
        data: {},
      });

      const payload = getPayload(response);

      toast.success(
        payload?.message ||
        (isBlocked
          ? "Customer unblocked successfully"
          : "Customer blocked successfully")
      );

      await fetchCustomers();
      await openCustomer(selectedCustomer);
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Customer status update failed"
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleResetPassword = async () => {
    const customer = customerDetails || selectedCustomer;
    const customerId = customer?._id || customer?.id;

    if (!customerId) return;

    if (
      !window.confirm(
        "Send a password reset link to this customer's registered email?"
      )
    ) {
      return;
    }

    try {
      setActionLoading(true);

      const response = await makeApiRequest({
        url: `customers/${customerId}/reset-password`,
        method: "POST",
        data: {},
      });

      const payload = getPayload(response);

      toast.success(
        payload?.message || "Password reset link sent successfully"
      );
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
        "Failed to send password reset link"
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();

    const customerId =
      customerDetails?._id ||
      customerDetails?.id ||
      selectedCustomer?._id;

    if (!customerId || !note.trim()) {
      toast.error("Please enter a note");
      return;
    }

    try {
      setActionLoading(true);

      const response = await makeApiRequest({
        url: `customers/${customerId}/notes`,
        method: "POST",
        data: { note: note.trim() },
      });

      const payload = getPayload(response);

      toast.success(payload?.message || "Note added successfully");
      setNote("");

      await openCustomer(selectedCustomer);
      setActiveTab("notes");
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to add note"
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddTag = async () => {
    const customerId =
      customerDetails?._id ||
      customerDetails?.id ||
      selectedCustomer?._id;

    if (!customerId || !selectedTag) return;

    try {
      setActionLoading(true);

      const existingTags = customerDetails?.tags || [];
      const updatedTags = [...new Set([...existingTags, selectedTag])];

      const response = await makeApiRequest({
        url: `customers/${customerId}/tags`,
        method: "PUT",
        data: { tags: updatedTags },
      });

      const payload = getPayload(response);

      toast.success(payload?.message || "Customer tag updated");

      await openCustomer(selectedCustomer);
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Failed to update customer tag"
      );
    } finally {
      setActionLoading(false);
    }
  };



  const handlePrivacyRequest = async (type) => {
    const customerId =
      customerDetails?._id ||
      customerDetails?.id ||
      selectedCustomer?._id;

    if (!customerId) return;

    const isExport = type === "export";

    const message = isExport
      ? "Create a customer data export?"
      : "Request deletion of this customer account and associated face data?";

    if (!window.confirm(message)) return;

    try {
      setActionLoading(true);

      const response = await makeApiRequest({
        url: `customers/${encodeURIComponent(customerId)}/privacy/${type}`,
        method: "POST",
        data: {},
      });

      const payload = getPayload(response);

      if (isExport) {
        if (!payload?.requestId || !payload?.downloadUrl) {
          throw new Error("The server did not return the export request details");
        }

        let exportStatus = "PENDING";
        for (let attempt = 0; attempt < 120; attempt += 1) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          const statusResponse = await makeApiRequest({
            url: `customers/privacy/export/${encodeURIComponent(payload.requestId)}/status`,
            method: "GET",
          });
          const statusPayload = getPayload(statusResponse);
          exportStatus = statusPayload?.status;

          if (exportStatus === "COMPLETED") break;
          if (exportStatus === "REJECTED") {
            throw new Error(statusPayload?.message || "The server could not prepare this customer export");
          }
        }

        if (exportStatus !== "COMPLETED") {
          throw new Error("Export is taking longer than expected. Please try again shortly.");
        }

        toast.success("Customer data export is ready");
        // Download through a hidden frame so the customer page stays open and
        // no about:blank tab is created. The endpoint responds with attachment
        // headers, which trigger the browser's normal file download flow.
        const downloadFrame = document.createElement("iframe");
        downloadFrame.hidden = true;
        downloadFrame.src = payload.downloadUrl;
        document.body.appendChild(downloadFrame);
        window.setTimeout(() => downloadFrame.remove(), 60_000);
      } else {
        toast.success(payload?.message || "Customer deletion request submitted");
      }
    } catch (error) {
      console.error("Privacy request error:", error);

      toast.error(
        error?.response?.data?.message ||
        error?.data?.message ||
        error?.message ||
        "Privacy request could not be completed"
      );
    } finally {
      setActionLoading(false);
    }
  };


  const columns = useMemo(
    () => [
      {
        name: "CUSTOMER",
        minWidth: "210px",
        selector: (row) => getCustomerName(row),
        cell: (row) => (
          <div className="flex items-center gap-3 py-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f0e5d3] font-bold text-[#6f533b]">
              {getCustomerName(row)?.charAt(0)?.toUpperCase() || "C"}
            </div>

            <div className="min-w-0">
              <p className="truncate font-semibold text-[#2f2822]">
                {getCustomerName(row)}
              </p>
              <p className="text-xs text-[#75695f]">
                {row?.customerId || row?._id || "-"}
              </p>
            </div>
          </div>
        ),
      },
      {
        name: "EMAIL",
        minWidth: "190px",
        selector: (row) => row?.email || "-",
        cell: (row) => (
          <span className="text-sm text-[#2f2822]">
            {row?.email || "-"}
          </span>
        ),
      },
      {
        name: "PHONE",
        minWidth: "130px",
        selector: (row) => row?.mobile || row?.phone || "-",
        cell: (row) => (
          <span className="text-sm text-[#2f2822]">
            {row?.mobile || row?.phone || "-"}
          </span>
        ),
      },
      {
        name: "SIGN-UP DATE",
        minWidth: "125px",
        selector: (row) => row?.createdAt || "",
        cell: (row) => (
          <span className="text-sm text-[#2f2822]">
            {formatDate(row?.createdAt)}
          </span>
        ),
      },
      {
        name: "ORDERS",
        width: "95px",
        selector: (row) =>
          row?.ordersCount ?? row?.totalOrders ?? row?.orderCount ?? 0,
        cell: (row) => (
          <span className="font-semibold text-[#2f2822]">
            {row?.ordersCount ?? row?.totalOrders ?? row?.orderCount ?? 0}
          </span>
        ),
      },
      {
        name: "TOTAL SPEND",
        minWidth: "130px",
        selector: (row) => row?.totalSpend ?? row?.totalAmount ?? 0,
        cell: (row) => (
          <span className="font-semibold text-[#6f533b]">
            {formatCurrency(row?.totalSpend ?? row?.totalAmount)}
          </span>
        ),
      },
      {
        name: "LAST ORDER",
        minWidth: "120px",
        selector: (row) => row?.lastOrderDate || "",
        cell: (row) => (
          <span className="text-sm text-[#2f2822]">
            {formatDate(row?.lastOrderDate)}
          </span>
        ),
      },
      {
        name: "AI SCANS",
        width: "100px",
        selector: (row) => row?.aiScansCount ?? row?.aiScanCount ?? 0,
        cell: (row) => (
          <span className="rounded-lg bg-[#f0e5d3] px-3 py-1 font-semibold text-[#6f533b]">
            {row?.aiScansCount ?? row?.aiScanCount ?? 0}
          </span>
        ),
      },
      {
        name: "STATUS",
        width: "115px",
        cell: (row) => (
          <StatusBadge
            status={
              row?.status ||
              (row?.isBlocked ? "BLOCKED" : "ACTIVE")
            }
          />
        ),
      },
      {
        name: "ACTION",
        width: "110px",
        button: true,
        cell: (row) => (
          <button
            type="button"
            onClick={() => selectCustomer(row._id || row.id)}
            className="rounded-lg border border-[#ebe3d9] bg-white px-3 py-2 text-xs font-semibold text-[#6f533b] hover:bg-[#fff9ef]"
          >
            View
          </button>
        ),
      },
    ],
    [selectCustomer]
  );

  const customStyles = {
    table: {
      style: {
        backgroundColor: "#ffffff",
      },
    },
    headRow: {
      style: {
        minHeight: "48px",
        backgroundColor: theme.headBg,
        borderBottom: `1px solid ${theme.border}`,
      },
    },
    headCells: {
      style: {
        color: theme.headText,
        fontSize: "11px",
        fontWeight: "700",
        letterSpacing: "0.5px",
      },
    },
    rows: {
      style: {
        minHeight: "72px",
        borderBottom: `1px solid ${theme.border}`,
        color: theme.navy,
        fontSize: "13px",
      },
      highlightOnHoverStyle: {
        backgroundColor: theme.hover,
        transition: "0.2s",
        outline: "none",
      },
    },
    pagination: {
      style: {
        borderTop: `1px solid ${theme.border}`,
        color: theme.muted,
        fontSize: "12px",
      },
    },
  };

  // --------------------------------------------------
  // PROFILE TAB CONTENT
  // --------------------------------------------------

  const profile = customerDetails || selectedCustomer || {};

  const renderOverview = () => (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          title="Total Orders"
          value={
            profile?.ordersCount ??
            profile?.totalOrders ??
            profile?.orders?.length ??
            0
          }
          icon={<i className="fa-solid fa-bag-shopping text-[#6f533b]" aria-hidden="true"></i>}
        />

        <SummaryCard
          title="Total Spend"
          value={formatCurrency(profile?.totalSpend)}
          icon={<i className="fa-solid fa-indian-rupee-sign text-[#6f533b]" aria-hidden="true"></i>}
        />

        <SummaryCard
          title="AI Scans"
          value={profile?.aiScansCount ?? profile?.aiScanCount ?? 0}
          icon={<i className="fa-solid fa-wand-magic-sparkles text-[#6f533b]" aria-hidden="true"></i>}
        />

        <SummaryCard
          title="Wishlist Items"
          value={profile?.wishlistCount ?? profile?.wishlist?.length ?? 0}
          icon={<i className="fa-solid fa-heart text-[#6f533b]" aria-hidden="true"></i>}
        />
      </div>

      {profile.privacyRequests?.length > 0 && (
        <section className="rounded-xl border border-[#ebe3d9] p-4">
          <h3 className="mb-2 font-semibold">Privacy requests</h3>
          <ul className="space-y-2 text-sm">
            {profile.privacyRequests.map((request) => (
              <li key={request._id}>
                {request.type === "DELETE" ? "Account deletion" : "Data export"}
                {" · "}{request.status.toLowerCase()}{" · "}{new Date(request.createdAt).toLocaleDateString()}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="rounded-xl border border-[#ebe3d9] p-4">
        <h3 className="mb-4 font-semibold text-[#5a432f]">
          Customer Information
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className={labelCls}>Full Name</p>
            <p className="text-sm font-medium text-[#2f2822]">
              {getCustomerName(profile)}
            </p>
          </div>

          <div>
            <p className={labelCls}>Email</p>
            <p className="text-sm font-medium text-[#2f2822]">
              {profile?.email || "-"}
            </p>
          </div>

          <div>
            <p className={labelCls}>Phone</p>
            <p className="text-sm font-medium text-[#2f2822]">
              {profile?.mobile || profile?.phone || "-"}
            </p>
          </div>

          <div>
            <p className={labelCls}>Sign-up Date</p>
            <p className="text-sm font-medium text-[#2f2822]">
              {formatDate(profile?.createdAt)}
            </p>
          </div>

          <div>
            <p className={labelCls}>Last Order</p>
            <p className="text-sm font-medium text-[#2f2822]">
              {formatDate(profile?.lastOrderDate)}
            </p>
          </div>

          <div>
            <p className={labelCls}>Customer Status</p>
            <StatusBadge
              status={
                profile?.status ||
                (profile?.isBlocked ? "BLOCKED" : "ACTIVE")
              }
            />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#ebe3d9] p-4">
        <h3 className="mb-3 font-semibold text-[#5a432f]">
          Customer Tags
        </h3>

        <div className="mb-4 flex flex-wrap gap-2">
          {(profile?.tags || []).length ? (
            profile.tags.map((tag, index) => (
              <span
                key={`${tag}-${index}`}
                className="rounded-full bg-[#f0e5d3] px-3 py-1 text-xs font-semibold text-[#6f533b]"
              >
                {tag}
              </span>
            ))
          ) : (
            <p className="text-sm text-[#75695f]">No tags assigned</p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            className={`${inputCls} max-w-[180px]`}
            value={selectedTag}
            onChange={(e) => setSelectedTag(e.target.value)}
          >
            <option value="VIP">VIP</option>
            <option value="WHOLESALE">Wholesale</option>
          </select>

          <button
            type="button"
            className={btnOutline}
            onClick={handleAddTag}
            disabled={actionLoading}
          >
            + Add Tag
          </button>
        </div>
      </div>
    </div>
  );

  const renderOrders = () => {
    const orders = getArray(profile, ["orders"]);

    return (
      <div className="overflow-x-auto rounded-xl border border-[#ebe3d9]">
        <table className="w-full min-w-[650px] text-left text-sm">
          <thead className="bg-[#f0e5d3] text-xs uppercase text-[#6f533b]">
            <tr>
              <th className="p-3">Order ID</th>
              <th className="p-3">Date</th>
              <th className="p-3">Amount</th>
              <th className="p-3">Payment</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>

          <tbody>
            {orders.length ? (
              orders.map((order, index) => (
                <tr
                  key={order?._id || index}
                  className="border-t border-[#ebe3d9]"
                >
                  <td className="p-3 font-semibold text-[#2f2822]">
                    {order?.orderId || order?.orderNumber || order?._id}
                  </td>
                  <td className="p-3">
                    {formatDate(order?.createdAt)}
                  </td>
                  <td className="p-3">
                    {formatCurrency(order?.totalAmount || order?.amount)}
                  </td>
                  <td className="p-3">
                    <StatusBadge status={order?.paymentStatus} />
                  </td>
                  <td className="p-3">
                    <StatusBadge status={order?.orderStatus || order?.status} />
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="p-8 text-center text-[#75695f]">
                  No orders found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    );
  };

  const renderAddresses = () => {
    const addresses = getArray(profile, ["addresses", "address"]);

    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {addresses.length ? (
          addresses.map((address, index) => (
            <div
              key={address?._id || index}
              className="rounded-xl border border-[#ebe3d9] p-4"
            >
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-semibold text-[#5a432f]">
                  {address?.addressType || address?.type || "Address"}
                </h3>

                {address?.isDefault && (
                  <span className="rounded-full bg-green-50 px-2 py-1 text-xs text-green-700">
                    Default
                  </span>
                )}
              </div>

              <p className="text-sm font-medium text-[#2f2822]">
                {address?.name || getCustomerName(profile)}
              </p>

              <p className="mt-2 text-sm leading-6 text-[#75695f]">
                {[
                  address?.address,
                  address?.street,
                  address?.city,
                  address?.state,
                  address?.pincode || address?.postalCode,
                  address?.country,
                ]
                  .filter(Boolean)
                  .join(", ") || "Address details unavailable"}
              </p>

              <p className="mt-2 text-sm text-[#2f2822]">
                {address?.mobile || address?.phone || ""}
              </p>
            </div>
          ))
        ) : (
          <p className="col-span-full py-10 text-center text-sm text-[#75695f]">
            No addresses found
          </p>
        )}
      </div>
    );
  };

  const renderAIHistory = () => {
    const history = getArray(profile, [
      "aiHistory",
      "skinAIHistory",
      "lookAIHistory",
      "aiScans",
    ]);

    return (
      <div className="space-y-3">
        {history.length ? (
          history.map((item, index) => (
            <div
              key={item?._id || index}
              className="rounded-xl border border-[#ebe3d9] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-[#5a432f]">
                  {item?.type ||
                    item?.scanType ||
                    item?.service ||
                    "AI Scan"}
                </h3>

                <span className="text-xs text-[#75695f]">
                  {formatDate(item?.createdAt)}
                </span>
              </div>

              <p className="mt-2 text-sm text-[#75695f]">
                {item?.result || item?.description || item?.summary || "AI analysis"}
              </p>

              {item?.customerOptedIn === true &&
                (item?.image || item?.imageUrl) && (
                  <img
                    src={item.image || item.imageUrl}
                    alt="Customer AI scan"
                    className="mt-3 h-36 w-36 rounded-xl border border-[#ebe3d9] object-cover"
                  />
                )}

              {item?.customerOptedIn !== true && (
                <p className="mt-3 text-xs text-[#75695f]">
                  Customer has not opted in to display images.
                </p>
              )}
            </div>
          ))
        ) : (
          <p className="py-10 text-center text-sm text-[#75695f]">
            No AI history found
          </p>
        )}
      </div>
    );
  };

  const renderWishlist = () => {
    const wishlist = getArray(profile, ["wishlist"]);

    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {wishlist.length ? (
          wishlist.map((item, index) => {
            const product = item?.productId || item?.product || item;

            return (
              <div
                key={item?._id || index}
                className="rounded-xl border border-[#ebe3d9] p-3"
              >
                {(product?.productimages?.[0]?.media ||
                  product?.image ||
                  product?.imageUrl) && (
                    <img
                      src={
                        product?.productimages?.[0]?.media ||
                        product?.image ||
                        product?.imageUrl
                      }
                      alt={product?.productname || product?.name || "Product"}
                      className="mb-3 h-36 w-full rounded-lg object-cover"
                    />
                  )}

                <p className="font-semibold text-[#2f2822]">
                  {product?.productname || product?.name || "Product"}
                </p>

                <p className="mt-1 text-sm text-[#6f533b]">
                  {formatCurrency(product?.price)}
                </p>
              </div>
            );
          })
        ) : (
          <p className="col-span-full py-10 text-center text-sm text-[#75695f]">
            No wishlist items found
          </p>
        )}
      </div>
    );
  };

  const renderReviews = () => {
    const reviews = getArray(profile, ["reviews"]);

    return (
      <div className="space-y-3">
        {reviews.length ? (
          reviews.map((review, index) => (
            <div
              key={review?._id || index}
              className="rounded-xl border border-[#ebe3d9] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-[#5a432f]">
                  {review?.productName ||
                    review?.product?.productname ||
                    "Product Review"}
                </p>

                <span className="text-sm font-semibold text-amber-600">
                  ★ {review?.rating ?? "-"}
                </span>
              </div>

              <p className="mt-2 text-sm text-[#2f2822]">
                {review?.comment || review?.review || "No review comment"}
              </p>

              <p className="mt-2 text-xs text-[#75695f]">
                {formatDate(review?.createdAt)}
              </p>
            </div>
          ))
        ) : (
          <p className="py-10 text-center text-sm text-[#75695f]">
            No reviews found
          </p>
        )}
      </div>
    );
  };

  const renderNotes = () => {
    const notes = getArray(profile, ["supportNotes", "notes"]);

    return (
      <div className="space-y-4">
        <form
          onSubmit={handleAddNote}
          className="rounded-xl border border-[#ebe3d9] bg-[#fffdf9] p-4"
        >
          <label className={labelCls}>Add Support Note</label>

          <textarea
            rows={3}
            className={inputCls}
            placeholder="Enter internal customer note..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              className={btnPrimary}
              disabled={actionLoading || !note.trim()}
            >
              Add Note
            </button>
          </div>
        </form>

        <div className="space-y-3">
          {notes.length ? (
            notes.map((item, index) => (
              <div
                key={item?._id || index}
                className="rounded-xl border border-[#ebe3d9] p-4"
              >
                <p className="text-sm text-[#2f2822]">
                  {item?.note || item?.message || "-"}
                </p>

                <p className="mt-2 text-xs text-[#75695f]">
                  {item?.createdBy?.name || item?.createdBy || "Admin"} ·{" "}
                  {formatDate(item?.createdAt)}
                </p>
              </div>
            ))
          ) : (
            <p className="py-6 text-center text-sm text-[#75695f]">
              No support notes added
            </p>
          )}
        </div>
      </div>
    );
  };

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "orders", label: "Orders" },
    { id: "addresses", label: "Addresses" },
    { id: "ai-history", label: "AI History" },
    { id: "wishlist", label: "Wishlist" },
    { id: "reviews", label: "Reviews" },
    { id: "notes", label: "Support Notes" },
  ];

  const renderActiveTab = () => {
    if (detailsLoading) {
      return (
        <div className="py-16 text-center text-sm text-[#75695f]">
          Loading customer details...
        </div>
      );
    }

    switch (activeTab) {
      case "orders":
        return renderOrders();
      case "addresses":
        return renderAddresses();
      case "ai-history":
        return renderAIHistory();
      case "wishlist":
        return renderWishlist();
      case "reviews":
        return renderReviews();
      case "notes":
        return renderNotes();
      default:
        return renderOverview();
    }
  };

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <div className="min-h-screen space-y-5 bg-[#faf7f3] p-4 md:p-7">
      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#5a432f]">
            Customers
          </h1>

          <p className="mt-1 text-sm text-[#75695f]">
            Manage customer profiles, orders, activity and privacy requests
          </p>
        </div>

        <button
          type="button"
          className={btnOutline}
          onClick={fetchCustomers}
          disabled={loading}
        >
          <i className="fa-solid fa-rotate mr-2" aria-hidden="true"></i>Refresh
        </button>
      </div>

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Customers"
          value={summary?.totalCustomers ?? totalRows}
          icon={<i className="fa-solid fa-users text-[#6f533b]" aria-hidden="true"></i>}
        />

        <SummaryCard
          title="Active Customers"
          value={summary?.activeCustomers ?? 0}
          icon={<i className="fa-solid fa-circle-check text-[#6f533b]" aria-hidden="true"></i>}
        />

        <SummaryCard
          title="Blocked Customers"
          value={summary?.blockedCustomers ?? 0}
          icon={<i className="fa-solid fa-ban text-[#6f533b]" aria-hidden="true"></i>}
        />

        <SummaryCard
          title="Total Customer Spend"
          value={formatCurrency(summary?.totalSpend)}
          icon={<i className="fa-solid fa-indian-rupee-sign text-[#6f533b]" aria-hidden="true"></i>}
        />
      </div>

      {/* FILTERS */}

      <div className="rounded-xl border border-[#ebe3d9] bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="md:col-span-2">
            <label className={labelCls}>Search Customers</label>

            <input
              type="text"
              className={inputCls}
              placeholder="Search name, email, phone..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div>
            <label className={labelCls}>Customer Status</label>

            <select
              className={inputCls}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Customers</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="BLOCKED">Blocked</option>
            </select>
          </div>
        </div>
      </div>

      {/* CUSTOMER TABLE */}

      <div className="overflow-hidden rounded-xl border border-[#ebe3d9] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ebe3d9] px-4 py-4">
          <div>
            <h2 className="font-semibold text-[#5a432f]">
              Customer List
            </h2>

            <p className="mt-1 text-xs text-[#75695f]">
              View and manage registered customers
            </p>
          </div>

          <span className="rounded-lg bg-[#f0e5d3] px-3 py-1.5 text-xs font-semibold text-[#6f533b]">
            {totalRows} Customers
          </span>
        </div>

        <DataTable
          columns={columns}
          data={customers}
          customStyles={customStyles}
          progressPending={loading}
          pagination
          paginationServer
          paginationTotalRows={totalRows}
          paginationDefaultPage={page}
          paginationPerPage={limit}
          paginationRowsPerPageOptions={[10, 20, 50, 100]}
          onChangePage={(newPage) => setPage(newPage)}
          onChangeRowsPerPage={(newLimit, newPage) => {
            setLimit(newLimit);
            setPage(newPage);
          }}
          highlightOnHover
          responsive
          persistTableHead
          noDataComponent={
            <div className="py-12 text-center text-sm text-[#75695f]">
              No customers found
            </div>
          }
        />
      </div>

      {/* CUSTOMER PROFILE MODAL */}

      {selectedCustomer && selectedCustomer._id === customerId && (
        <Modal
          title="Customer Profile"
          onClose={closeCustomer}
          size="max-w-6xl"
          footer={
            <>
              <button
                type="button"
                className={btnOutline}
                onClick={handleResetPassword}
                disabled={actionLoading}
              >
                Reset Password Link
              </button>

              <button
                type="button"
                className={`${btnBase} ${profile?.status === "BLOCKED" || profile?.isBlocked
                    ? "bg-green-600 text-white hover:bg-green-700"
                    : "bg-red-600 text-white hover:bg-red-700"
                  }`}
                onClick={handleBlockToggle}
                disabled={actionLoading}
              >
                {profile?.status === "BLOCKED" || profile?.isBlocked
                  ? "Unblock Customer"
                  : "Block Customer"}
              </button>

              <button
                type="button"
                className={btnPrimary}
                onClick={closeCustomer}
              >
                Close
              </button>
            </>
          }
        >
          {/* PROFILE HEADER */}

          <div className="mb-5 flex flex-col justify-between gap-4 rounded-xl border border-[#ebe3d9] bg-[#fffdf9] p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#f0e5d3] text-xl font-bold text-[#6f533b]">
                {getCustomerName(profile)?.charAt(0)?.toUpperCase() || "C"}
              </div>

              <div>
                <h3 className="text-lg font-bold text-[#2f2822]">
                  {getCustomerName(profile)}
                </h3>

                <p className="text-sm text-[#75695f]">
                  {profile?.email || "-"}
                </p>

                <div className="mt-2">
                  <StatusBadge
                    status={
                      profile?.status ||
                      (profile?.isBlocked ? "BLOCKED" : "ACTIVE")
                    }
                  />
                </div>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs text-[#75695f]">Customer Since</p>
              <p className="mt-1 font-semibold text-[#5a432f]">
                {formatDate(profile?.createdAt)}
              </p>
            </div>
          </div>

          {/* PROFILE TABS */}

          <div className="mb-5 flex gap-2 overflow-x-auto border-b border-[#ebe3d9] pb-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 rounded-lg px-4 py-2 text-sm font-semibold transition ${activeTab === tab.id
                    ? "bg-[#6f533b] text-white"
                    : "bg-[#faf7f3] text-[#6f533b] hover:bg-[#f0e5d3]"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* ACTIVE TAB */}

          <div className="min-h-[250px]">
            {renderActiveTab()}
          </div>

          {/* PRIVACY REQUESTS */}

          <div className="mt-6 rounded-xl border border-[#ebe3d9] p-4">
            <div className="mb-3">
              <h3 className="font-semibold text-[#5a432f]">
                Privacy Requests (DPDP)
              </h3>

              <p className="mt-1 text-xs text-[#75695f]">
                Customer data export and account/face-data deletion requests
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={btnOutline}
                onClick={() => handlePrivacyRequest("export")}
                disabled={actionLoading}
              >
                Export Customer Data
              </button>

              <button
                type="button"
                className={`${btnBase} border border-red-200 bg-red-50 text-red-700 hover:bg-red-100`}
                onClick={() => handlePrivacyRequest("delete")}
                disabled={actionLoading}
              >
                Request Account & Face Data Deletion
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Customers;
