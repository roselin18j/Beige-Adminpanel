import React, { useCallback, useEffect, useState } from "react";

import {
  FaBell as Bell,
  FaPlus as Plus,
  FaFileAlt as FileText,
  FaChartLine as Activity,
  FaSearch as Search,
  FaSyncAlt as RefreshCw,
  FaCheckCircle as CheckCircle2,
  FaPaperPlane as Send,
  FaTimesCircle as XCircle,
} from "react-icons/fa";

import { toast } from "react-toastify";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import NotificationTemplates from "./NotificationTemplates";
import NotificationDeliveryLogs from "./NotificationDeliveryLogs";
import NotificationTemplateModal from "./NotificationTemplateModal";
import SendTestModal from "./SendTestModal";

import {
  EVENTS,
  CHANNELS,
  eventLabels,
  channelLabels,
  initialForm,
} from "./NotificationData";

import {
  inputCls,
  primaryBtn,
  secondaryBtn,
  StatCard,
} from "./NotificationHelpers";

// ======================================================
// RESPONSE HELPERS
// ======================================================

const getPayload = (response) => response?.data ?? {};

const getTemplatesArray = (response) => {
  const payload = getPayload(response);

  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.templates)) return payload.templates;
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(response?.templates)) return response.templates;

  return [];
};

const buildListUrl = (path, { page, limit, search, event, channel, status }) => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search.trim()) params.set("search", search.trim());
  if (event !== "ALL") params.set("event", event);
  if (channel !== "ALL") params.set("channel", channel);
  if (status && status !== "ALL") params.set("status", status);
  return `${path}?${params.toString()}`;
};

const getLogsArray = (response) => {
  const payload = getPayload(response);

  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.logs)) return payload.logs;
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(response?.logs)) return response.logs;

  return [];
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function NotificationManagement() {
  const [activeTab, setActiveTab] = useState("templates");

  const [templates, setTemplates] = useState([]);
  const [logs, setLogs] = useState([]);

  const [loading, setLoading] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [eventFilter, setEventFilter] = useState("ALL");
  const [channelFilter, setChannelFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [showModal, setShowModal] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);

  const [editingTemplate, setEditingTemplate] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);

  const [form, setForm] = useState({ ...initialForm });
  const [testRecipient, setTestRecipient] = useState("");
  const [testLoading, setTestLoading] = useState(false);
  const pageSize = 10;
  const [templatePage, setTemplatePage] = useState(1);
  const [logsPage, setLogsPage] = useState(1);
  const [templateTotal, setTemplateTotal] = useState(0);
  const [logsTotal, setLogsTotal] = useState(0);

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    delivered: 0,
    failed: 0,
  });

  // ====================================================
  // GET NOTIFICATION TEMPLATES
  // ====================================================

  const fetchTemplates = useCallback(async () => {
    try {
      setLoading(true);

      const response = await makeApiRequest({
        url: buildListUrl("notifications/templates", {
          page: templatePage,
          limit: pageSize,
          search,
          event: eventFilter,
          channel: channelFilter,
        }),
        method: "GET",
      });

      if (response?.status) {
        const list = getTemplatesArray(response);

        setTemplates(
          list.map((item) => ({
            ...item,
            id: item._id || item.id,
          }))
        );
        setTemplateTotal(Number(response.total) || 0);
        const totalPages = Number(response.totalPages) || 0;
        if (totalPages > 0 && templatePage > totalPages) setTemplatePage(totalPages);
      } else {
        setTemplates([]);
        setTemplateTotal(0);
        toast.error(
          response?.message || "Failed to fetch notification templates"
        );
      }
    } catch (error) {
      console.error("Get notification templates error:", error);

      setTemplates([]);
      setTemplateTotal(0);

      toast.error(
        getErrorMessage(error, "Failed to fetch notification templates")
      );
    } finally {
      setLoading(false);
    }
  }, [templatePage, pageSize, search, eventFilter, channelFilter]);

  // ====================================================
  // GET NOTIFICATION DELIVERY LOGS
  // ====================================================

  const fetchLogs = useCallback(async () => {
    try {
      setLogsLoading(true);

      const response = await makeApiRequest({
        url: buildListUrl("notifications/logs", {
          page: logsPage,
          limit: pageSize,
          search,
          event: eventFilter,
          channel: channelFilter,
          status: statusFilter,
        }),
        method: "GET",
      });

      if (response?.status) {
        const list = getLogsArray(response);

        setLogs(
          list.map((item) => ({
            ...item,
            id: item._id || item.id,
            customer:
              item.customer ||
              item.customerName ||
              item.customerId?.name ||
              "Customer",
            email:
              item.email ||
              item.customerId?.email ||
              item.recipient ||
              "",
            date: item.date || item.sentAt || item.createdAt,
            message: item.message || item.body || "",
          }))
        );
        setLogsTotal(Number(response.total) || 0);
        const totalPages = Number(response.totalPages) || 0;
        if (totalPages > 0 && logsPage > totalPages) setLogsPage(totalPages);
      } else {
        setLogs([]);
        setLogsTotal(0);
        toast.error(
          response?.message || "Failed to fetch notification logs"
        );
      }
    } catch (error) {
      console.error("Get notification logs error:", error);

      setLogs([]);
      setLogsTotal(0);

      toast.error(
        getErrorMessage(error, "Failed to fetch notification logs")
      );
    } finally {
      setLogsLoading(false);
    }
  }, [logsPage, pageSize, search, eventFilter, channelFilter, statusFilter]);

  // ====================================================
  // GET NOTIFICATION STATISTICS
  // ====================================================

  const fetchStats = useCallback(async () => {
    try {
      const response = await makeApiRequest({
        url: "notifications/stats",
        method: "GET",
      });

      if (response?.status) {
        const payload = getPayload(response);
        const data = payload.stats || payload;

        setStats({
          total:
            data.total ??
            data.totalTemplates ??
            data.totalCount ??
            0,

          active:
            data.active ??
            data.activeTemplates ??
            0,

          delivered:
            data.delivered ??
            data.deliveredCount ??
            0,

          failed:
            data.failed ??
            data.failedCount ??
            0,
        });
      }
    } catch (error) {
      console.error("Notification statistics error:", error);
    }
  }, []);

  // ====================================================
  // INITIAL DATA LOAD
  // ====================================================

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (activeTab !== "templates") return undefined;
    const timer = window.setTimeout(fetchTemplates, 250);
    return () => window.clearTimeout(timer);
  }, [activeTab, fetchTemplates]);

  // Fetch logs when the Delivery Logs tab is opened.
  useEffect(() => {
    if (activeTab !== "logs") return undefined;
    const timer = window.setTimeout(fetchLogs, 250);
    return () => window.clearTimeout(timer);
  }, [activeTab, fetchLogs]);

  // ====================================================
  // SEARCH AND FILTER
  // ====================================================

  // ====================================================
  // RESET FILTERS
  // ====================================================

  const resetFilters = () => {
    setSearch("");
    setEventFilter("ALL");
    setChannelFilter("ALL");
    setStatusFilter("ALL");
    setTemplatePage(1);
    setLogsPage(1);
  };

  // ====================================================
  // CREATE TEMPLATE
  // ====================================================

  const openCreateModal = () => {
    setEditingTemplate(null);
    setForm({ ...initialForm });
    setShowModal(true);
  };

  // ====================================================
  // EDIT TEMPLATE
  // ====================================================

  const openEditModal = (item) => {
    setEditingTemplate(item);

    setForm({
      ...initialForm,
      ...item,
      id: item._id || item.id,
    });

    setShowModal(true);
  };

  const handleFormChange = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // ====================================================
  // CREATE / UPDATE TEMPLATE
  // ====================================================

  const handleSaveTemplate = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      return toast.error("Please enter template name");
    }

    if (!form.body.trim()) {
      return toast.error("Please enter message body");
    }

    if (form.channel === "EMAIL" && !form.subject.trim()) {
      return toast.error("Please enter email subject");
    }

    if (
      form.channel !== "EMAIL" &&
      !form.providerTemplateName.trim()
    ) {
      return toast.error(
        "Please enter the approved provider template name"
      );
    }

    const payload = {
      event: form.event,
      channel: form.channel,
      name: form.name.trim(),
      subject: form.subject || "",
      body: form.body,
      active: form.active,
      providerTemplateName: form.providerTemplateName || "",
      providerTemplateId: form.providerTemplateId || "",
      language: form.language || "en",
    };

    try {
      setActionLoading(true);

      const response = await makeApiRequest({
        url: editingTemplate
          ? `notifications/templates/${editingTemplate._id || editingTemplate.id}`
          : "notifications/templates",
        method: editingTemplate ? "PUT" : "POST",
        data: payload,
      });

      if (response?.status) {
        toast.success(
          response.message ||
            (editingTemplate
              ? "Notification template updated successfully"
              : "Notification template created successfully")
        );

        setShowModal(false);
        setEditingTemplate(null);
        setForm({ ...initialForm });
        setTemplatePage(1);

        await Promise.all([fetchTemplates(), fetchStats()]);
      } else {
        toast.error(response?.message || "Unable to save template");
      }
    } catch (error) {
      console.error("Save notification template error:", error);

      toast.error(
        getErrorMessage(error, "Unable to save notification template")
      );
    } finally {
      setActionLoading(false);
    }
  };

  // ====================================================
  // ACTIVE / INACTIVE TEMPLATE
  // ====================================================

  const toggleTemplate = async (id) => {
    const selected = templates.find(
      (item) => String(item.id) === String(id)
    );

    if (!selected) return;

    try {
      setActionLoading(true);

      const response = await makeApiRequest({
        url: `notifications/templates/${id}/status`,
        method: "PATCH",
        data: {
          active: !selected.active,
        },
      });

      if (response?.status) {
        toast.success(
          response.message || "Template status updated successfully"
        );

        await Promise.all([fetchTemplates(), fetchStats()]);
      } else {
        toast.error(response?.message || "Unable to update template status");
      }
    } catch (error) {
      console.error("Toggle notification template error:", error);

      toast.error(
        getErrorMessage(error, "Unable to update template status")
      );
    } finally {
      setActionLoading(false);
    }
  };

  // ====================================================
  // DELETE TEMPLATE
  // ====================================================

  const deleteTemplate = async (id) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this notification template?"
      )
    ) {
      return;
    }

    try {
      setActionLoading(true);

      const response = await makeApiRequest({
        url: `notifications/templates/${id}`,
        method: "DELETE",
      });

      if (response?.status) {
        toast.success(
          response.message || "Notification template deleted successfully"
        );

        await Promise.all([fetchTemplates(), fetchStats()]);
      } else {
        toast.error(response?.message || "Unable to delete template");
      }
    } catch (error) {
      console.error("Delete notification template error:", error);

      toast.error(
        getErrorMessage(error, "Unable to delete notification template")
      );
    } finally {
      setActionLoading(false);
    }
  };

  // ====================================================
  // OPEN TEST MODAL
  // ====================================================

  const openTestModal = (item) => {
    setSelectedTemplate(item);
    setTestRecipient("");
    setShowTestModal(true);
  };

  // ====================================================
  // SEND TEST NOTIFICATION
  // ====================================================

  const handleSendTest = async (e) => {
    e.preventDefault();

    if (!selectedTemplate) {
      return toast.error("Please select a notification template");
    }

    if (!testRecipient.trim()) {
      return toast.error("Enter a test recipient");
    }

    if (
      selectedTemplate.channel === "EMAIL" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testRecipient)
    ) {
      return toast.error("Enter a valid email address");
    }

    try {
      setTestLoading(true);

      const response = await makeApiRequest({
        url: "notifications/send-test",
        method: "POST",
        data: {
          templateId: selectedTemplate._id || selectedTemplate.id,
          recipient: testRecipient.trim(),
        },
      });

      if (response?.status) {
        toast.success(
          response.message || "Test notification sent successfully"
        );

        setShowTestModal(false);
        setSelectedTemplate(null);
        setTestRecipient("");

        await Promise.all([fetchLogs(), fetchStats()]);
      } else {
        toast.error(
          response?.message || "Unable to send test notification"
        );
      }
    } catch (error) {
      console.error("Send test notification error:", error);
      await Promise.all([fetchLogs(), fetchStats()]);

      toast.error(
        getErrorMessage(error, "Unable to send test notification")
      );
    } finally {
      setTestLoading(false);
    }
  };

  // ====================================================
  // REFRESH ALL DATA
  // ====================================================

  const refreshData = async () => {
    await Promise.all([
      fetchTemplates(),
      fetchLogs(),
      fetchStats(),
    ]);

    toast.success("Notification data refreshed");
  };

  // ====================================================
  // UI
  // ====================================================

  return (
    <div className="min-h-screen bg-[#faf7f3] p-4 text-[#2f2822] md:p-7">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Bell size={21} className="text-[#6f533b]" />
            <h1>
              Notifications
            </h1>
          </div>

          <p className="mt-1 text-[12px] text-[#75695f]">
            Manage email, SMS and WhatsApp notification templates.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={refreshData}
            disabled={loading || logsLoading || actionLoading}
            className={secondaryBtn}
          >
            <RefreshCw
              size={14}
              className={
                loading || logsLoading ? "animate-spin" : ""
              }
            />
            Refresh
          </button>

          {activeTab === "templates" && (
            <button
              type="button"
              onClick={openCreateModal}
              className={primaryBtn}
            >
              <Plus size={15} />
              Add Template
            </button>
          )}
        </div>
      </div>

      {/* STATISTICS */}

      <div className="mb-6 stat-grid grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Templates"
          value={stats.total}
          icon={FileText}
          color="brown"
        />

        <StatCard
          title="Active Templates"
          value={stats.active}
          icon={CheckCircle2}
          color="green"
        />

        <StatCard
          title="Delivered"
          value={stats.delivered}
          icon={Send}
          color="blue"
        />

        <StatCard
          title="Failed"
          value={stats.failed}
          icon={XCircle}
          color="red"
        />
      </div>

      {/* TABS */}

      <div className="mb-5 flex flex-wrap items-center gap-2 border-b border-[#ebe3d9]">
        <button
          type="button"
          onClick={() => {
            setActiveTab("templates");
            resetFilters();
          }}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-[12px] font-medium transition ${
            activeTab === "templates"
              ? "border-[#6f533b] text-[#6f533b]"
              : "border-transparent text-[#75695f] hover:text-[#5a432f]"
          }`}
        >
          <FileText size={15} />
          Templates

          <span className="rounded-full bg-[#f0e5d3] px-2 py-0.5 text-[12px]">
            {templateTotal}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("logs");
            resetFilters();
          }}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-[12px] font-medium transition ${
            activeTab === "logs"
              ? "border-[#6f533b] text-[#6f533b]"
              : "border-transparent text-[#75695f] hover:text-[#5a432f]"
          }`}
        >
          <Activity size={15} />
          Delivery Logs

          <span className="rounded-full bg-[#f0e5d3] px-2 py-0.5 text-[12px]">
            {logsTotal}
          </span>
        </button>
      </div>

      {/* FILTERS */}

      <div className="mb-5 rounded-lg border border-[#ebe3d9] bg-white p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#75695f]"
            />

            <input
              aria-label="Search"
              placeholder={
                activeTab === "templates"
                  ? "Search templates..."
                  : "Search customer or event..."
              }
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setTemplatePage(1);
                setLogsPage(1);
              }}
              className={`${inputCls} notification-search`}
            />
          </div>

          <select
            aria-label="Event"
            value={eventFilter}
            onChange={(e) => {
              setEventFilter(e.target.value);
              setTemplatePage(1);
              setLogsPage(1);
            }}
            className={inputCls}
          >
            <option value="ALL">All Events</option>

            {EVENTS.map((event) => (
              <option key={event} value={event}>
                {eventLabels[event]}
              </option>
            ))}
          </select>

          <select
            aria-label="Channel"
            value={channelFilter}
            onChange={(e) => {
              setChannelFilter(e.target.value);
              setTemplatePage(1);
              setLogsPage(1);
            }}
            className={inputCls}
          >
            <option value="ALL">All Channels</option>

            {CHANNELS.map((channel) => (
              <option key={channel} value={channel}>
                {channelLabels[channel]}
              </option>
            ))}
          </select>

          {activeTab === "logs" ? (
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setLogsPage(1);
              }}
              className={inputCls}
            >
              <option value="ALL">All Statuses</option>
              <option value="SENT">Sent</option>
              <option value="DELIVERED">Delivered</option>
              <option value="FAILED">Failed</option>
            </select>
          ) : (
            <button
              type="button"
              onClick={resetFilters}
              className={secondaryBtn}
            >
              <RefreshCw size={14} />
              Reset Filters
            </button>
          )}
        </div>

        {activeTab === "logs" && (
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={resetFilters}
              className="text-[12px] text-[#6f533b] underline"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* TEMPLATE TABLE / DELIVERY LOG TABLE */}

      {activeTab === "templates" ? (
        loading ? (
          <div className="rounded-lg border border-[#ebe3d9] bg-white p-10 text-center text-sm text-[#75695f]">
            Loading notification templates...
          </div>
        ) : (
      <NotificationTemplates
            templates={templates}
            onEdit={openEditModal}
            onDelete={deleteTemplate}
            onToggle={toggleTemplate}
            onTest={openTestModal}
            disabled={actionLoading}
            totalCount={templateTotal}
          />
        )
      ) : logsLoading ? (
        <div className="rounded-lg border border-[#ebe3d9] bg-white p-10 text-center text-sm text-[#75695f]">
          Loading notification delivery logs...
        </div>
      ) : (
        <NotificationDeliveryLogs logs={logs} totalCount={logsTotal} />
      )}

      {!loading && activeTab === "templates" && <ListPagination
        page={templatePage}
        pageSize={pageSize}
        total={templateTotal}
        onPageChange={setTemplatePage}
      />}
      {!logsLoading && activeTab === "logs" && <ListPagination
        page={logsPage}
        pageSize={pageSize}
        total={logsTotal}
        onPageChange={setLogsPage}
      />}

      {/* CREATE / EDIT MODAL */}

      <NotificationTemplateModal
        open={showModal}
        form={form}
        editingTemplate={editingTemplate}
        saving={actionLoading}
        onChange={handleFormChange}
        onClose={() => {
          setShowModal(false);
          setEditingTemplate(null);
        }}
        onSubmit={handleSaveTemplate}
      />

      {/* SEND TEST MODAL */}

      <SendTestModal
        open={showTestModal}
        template={selectedTemplate}
        recipient={testRecipient}
        setRecipient={setTestRecipient}
        loading={testLoading}
        onClose={() => {
          setShowTestModal(false);
          setSelectedTemplate(null);
        }}
        onSubmit={handleSendTest}
      />
    </div>
  );
}

function ListPagination({ page, pageSize, total, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return <div className="mt-4 flex items-center justify-between rounded-lg border border-[#ebe3d9] bg-white px-4 py-3 text-xs text-[#75695f]">
    <span>{total ? `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} of ${total}` : "0 records"}</span>
    <div className="flex items-center gap-3">
      <span>Page {page} of {totalPages}</span>
      <button type="button" disabled={page <= 1} onClick={() => onPageChange((current) => Math.max(1, current - 1))} className={secondaryBtn}>Previous</button>
      <button type="button" disabled={page >= totalPages} onClick={() => onPageChange((current) => Math.min(totalPages, current + 1))} className={secondaryBtn}>Next</button>
    </div>
  </div>;
}
