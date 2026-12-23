import React, { useId, useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { makeApiRequest } from "../../AxiosServices/apiCall";

const SETTINGS_TABS = [
  { key: "store", label: "Store", icon: "fa-store" },
  { key: "tax", label: "Tax", icon: "fa-percent" },
  { key: "shipping", label: "Shipping", icon: "fa-truck" },
  { key: "payments", label: "Payments", icon: "fa-credit-card" },
  { key: "integrations", label: "Integrations", icon: "fa-plug" },
  { key: "policies", label: "Policies", icon: "fa-file-contract" },
  { key: "privacy", label: "AI Privacy", icon: "fa-shield-halved" },
];

const SETTINGS_API = {
  get: "settings/get-settings",
  update: "settings/update-settings",
  testConnection: "settings/test-connection",
  uploadLogo: "settings/upload-logo",
};

const DEFAULT_SETTINGS = {
  store: {
    storeName: "Beige",
    logo: "",
    contactEmail: "",
    contactPhone: "",
    address: "",
    gstin: "",
    invoicePrefix: "BEI",
    currency: "INR",
    timeZone: "Asia/Kolkata",
  },

  tax: {
    rates: [],
  },

  shipping: {
    zones: [],
    freeShippingThreshold: 999,
    codEnabled: true,
    codLimit: 5000,
    courier: "SHIPROCKET",
    shiprocketEmail: "",
    shiprocketPassword: "",
    pickupLocation: "",
  },

  payments: {
    gateway: "RAZORPAY",
    keyId: "",
    keySecret: "",
    enabledMethods: ["UPI", "CARDS", "NETBANKING", "COD"],
    gatewayEnabled: true,
  },

  integrations: {
    sms: {
      provider: "",
      apiKey: "",
      senderId: "",
      enabled: false,
    },
    whatsapp: {
      provider: "",
      apiKey: "",
      phoneNumberId: "",
      enabled: false,
    },
    email: {
      provider: "SMTP",
      host: "",
      port: 587,
      username: "",
      password: "",
      fromEmail: "",
      enabled: false,
    },
    aiVendor: {
      provider: "",
      apiKey: "",
      endpoint: "",
      enabled: false,
    },
    llm: {
      provider: "",
      model: "",
      apiKey: "",
      endpoint: "",
      enabled: false,
    },
    analytics: {
      provider: "",
      trackingId: "",
      apiKey: "",
      enabled: false,
    },
  },

  policies: {
    returnWindowDays: 7,
    allowCancellation: true,
    cancellationBeforeShipping: true,
    requireUnopenedProducts: true,
    refundProcessingDays: 7,
  },

  privacy: {
    faceImageRetentionDays: 0,
    defaultStorageEnabled: false,
    requireImageConsent: true,
    deleteAfterProcessing: true,
  },
};

const btnPrimary =
  "rounded-md bg-[#5a432f] px-[18px] py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#5a432f] disabled:cursor-not-allowed disabled:opacity-50";

const btnGhost =
  "rounded-md border border-[#e0d3c5] bg-white px-[18px] py-2.5 text-[13px] font-semibold text-[#6f533b] transition hover:border-[#6f533b] hover:bg-[#faf6f0] disabled:cursor-not-allowed disabled:opacity-50";

const fieldCore =
  "w-full rounded-md border border-[#e0d3c5] bg-white px-3 py-2.5 text-[13px] text-[#2f2822] outline-none transition focus:border-[#6f533b] focus:ring-2 focus:ring-[#6f533b]/20 disabled:cursor-not-allowed disabled:bg-[#faf7f3]";

const labelClass = "mb-1.5 block text-xs font-semibold text-[#5a432f]";

const cardClass =
  "rounded-[13px] border border-[#ebe3d9] bg-white p-5 shadow-[0_3px_12px_rgba(30,40,70,0.035)]";

const unwrapResponse = (response) => {
  let result = response?.data;

  if (result?.data !== undefined) {
    result = result.data;
  }

  return result || {};
};

const cloneDefaults = () => JSON.parse(JSON.stringify(DEFAULT_SETTINGS));

const mergeSettings = (defaults, incoming) => {
  if (!incoming || typeof incoming !== "object") return defaults;

  const merged = { ...defaults };

  Object.keys(incoming).forEach((key) => {
    const value = incoming[key];

    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      defaults[key] &&
      typeof defaults[key] === "object" &&
      !Array.isArray(defaults[key])
    ) {
      merged[key] = mergeSettings(defaults[key], value);
    } else {
      merged[key] = value;
    }
  });

  return merged;
};

const formatLabel = (value) =>
  String(value || "")
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

function FormField({
  label,
  name,
  value,
  onChange,
  type = "text",
  placeholder = "",
  required = false,
  disabled = false,
  options = [],
  min,
  max,
  step,
  helpText,
}) {
  const fieldId = useId();

  return (
    <div className="min-w-0">
      <label htmlFor={fieldId} className={labelClass}>
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>

      {type === "select" ? (
        <select
          id={fieldId}
          name={name}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className={fieldCore}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={fieldId}
          name={name}
          type={type}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          min={min}
          max={max}
          step={step}
          className={fieldCore}
        />
      )}

      {helpText && (
        <p className="mt-1.5 text-[12px] text-[#75695f]">{helpText}</p>
      )}
    </div>
  );
}

function ToggleField({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-[#ebe3d9] bg-[#fffdfa] p-4">
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-[#2f2822]">{label}</p>
        {description && (
          <p className="mt-1 text-xs text-[#75695f]">{description}</p>
        )}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={Boolean(checked)}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 min-w-11 rounded-full transition ${
          checked ? "bg-[#6f533b]" : "bg-[#a3958a]"
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

function SectionHeader({ icon, title, description }) {
  return (
    <div className="mb-5 flex items-start gap-3 border-b border-[#ebe3d9] pb-4">
      <div className="flex h-10 w-10 min-w-10 items-center justify-center rounded-lg bg-[#f0e5d3] text-[#6f533b]">
        <i className={`fa ${icon}`}></i>
      </div>

      <div>
        <h4 className="text-base font-bold text-[#2f2822]">{title}</h4>
        <p className="mt-1 text-xs text-[#75695f]">{description}</p>
      </div>
    </div>
  );
}

function SaveButton({ loading, onClick }) {
  return (
    <div className="mt-6 flex justify-end border-t border-[#ebe3d9] pt-4">
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        className={btnPrimary}
      >
        {loading ? (
          <>
            <i className="fa fa-spinner fa-spin mr-2"></i>
            Saving...
          </>
        ) : (
          <>
            <i className="fa fa-save mr-2"></i>
            Save Settings
          </>
        )}
      </button>
    </div>
  );
}

function StatusBadge({ status }) {
  const success = status === "SUCCESS";

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[12px] font-bold ${
        success
          ? "bg-[#e3f2e8] text-[#2f6b46]"
          : status === "FAILED"
            ? "bg-[#fdecea] text-[#b42318]"
            : "bg-[#fff3d6] text-[#95630c]"
      }`}
    >
      {status === "SUCCESS"
        ? "Connected"
        : status === "FAILED"
          ? "Failed"
          : "Not tested"}
    </span>
  );
}

function Settings() {
  const [activeTab, setActiveTab] = useState("store");

  const [settings, setSettings] = useState(cloneDefaults());

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [savingSection, setSavingSection] = useState("");

  const [connectionStatus, setConnectionStatus] = useState({});

  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");

  const fetchSettings = useCallback(async () => {
    try {
      setInitialLoading(true);

      const response = await makeApiRequest({
        url: SETTINGS_API.get,
        method: "GET",
      });

      if (response?.data?.status === false || response?.status === false) {
        throw new Error(response?.data?.message || "Failed to fetch settings");
      }

      const result = unwrapResponse(response);

      const incoming = result?.settings || result?.data || result;

      setSettings((prev) => mergeSettings(prev, incoming));

      if (incoming?.store?.logo) {
        setLogoPreview(incoming.store.logo);
      }
    } catch (error) {
      console.error("Fetch settings error:", error);

      toast.error(getErrorMessage(error, "Failed to load settings"));
    } finally {
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const updateField = (section, field, value) => {
    setSettings((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
  };

  const updateNestedField = (section, group, field, value) => {
    setSettings((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [group]: {
          ...prev[section][group],
          [field]: value,
        },
      },
    }));
  };

  const saveSection = async (section) => {
    try {
      setSavingSection(section);

      const payload = {
        section,
        settings: {
          [section]: settings[section],
        },
      };

      const response = await makeApiRequest({
        url: SETTINGS_API.update,
        method: "PUT",
        data: payload,
      });

      if (response?.data?.status === false || response?.status === false) {
        throw new Error(response?.data?.message || "Unable to save settings");
      }

      toast.success(`${formatLabel(section)} settings saved successfully`);

      await fetchSettings();
    } catch (error) {
      console.error("Save settings error:", error);

      toast.error(getErrorMessage(error, "Failed to save settings"));
    } finally {
      setSavingSection("");
    }
  };

  // ================= LOGO UPLOAD =================

  const handleLogoChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      toast.error("Only PNG, JPG and WEBP images are allowed");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Logo image must be below 2MB");
      event.target.value = "";
      return;
    }

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const uploadLogo = async () => {
    if (!logoFile) {
      toast.info("Please select a logo image first");
      return;
    }

    try {
      setUploadingLogo(true);

      const formData = new FormData();
      formData.append("logo", logoFile);

      const response = await makeApiRequest({
        url: SETTINGS_API.uploadLogo,
        method: "POST",
        data: formData,
      });

      if (response?.data?.status === false || response?.status === false) {
        throw new Error(response?.data?.message || "Logo upload failed");
      }

      const result = unwrapResponse(response);

      const logoUrl =
        result?.logo || result?.logoUrl || result?.url || result?.media;

      if (!logoUrl) {
        throw new Error("Upload succeeded but no logo URL was returned");
      }

      updateField("store", "logo", logoUrl);

      setLogoPreview(logoUrl);
      setLogoFile(null);

      toast.success("Store logo uploaded successfully");
    } catch (error) {
      console.error("Logo upload error:", error);

      toast.error(getErrorMessage(error, "Failed to upload logo"));
    } finally {
      setUploadingLogo(false);
    }
  };

  // ================= TAX RATE MANAGEMENT =================

  const addTaxRate = () => {
    const newRate = {
      _id: `temp-${Date.now()}`,
      hsnCode: "",
      name: "",
      gstRate: 18,
      cgst: 9,
      sgst: 9,
      igst: 18,
      status: "ACTIVE",
    };

    updateField("tax", "rates", [...(settings.tax.rates || []), newRate]);
  };

  const updateTaxRate = (index, field, value) => {
    const rates = [...(settings.tax.rates || [])];

    rates[index] = {
      ...rates[index],
      [field]: value,
    };

    if (field === "gstRate") {
      const rate = Number(value || 0);

      rates[index].cgst = rate / 2;
      rates[index].sgst = rate / 2;
      rates[index].igst = rate;
    }

    updateField("tax", "rates", rates);
  };

  const removeTaxRate = (index) => {
    const rates = [...(settings.tax.rates || [])];

    rates.splice(index, 1);

    updateField("tax", "rates", rates);

    toast.info("Tax rate removed from the form. Save to apply changes.");
  };

  // ================= SHIPPING ZONE MANAGEMENT =================

  const addShippingZone = () => {
    const newZone = {
      _id: `temp-${Date.now()}`,
      zoneName: "",
      pincodes: "",
      shippingRate: 50,
      status: "ACTIVE",
    };

    updateField("shipping", "zones", [
      ...(settings.shipping.zones || []),
      newZone,
    ]);
  };

  const updateShippingZone = (index, field, value) => {
    const zones = [...(settings.shipping.zones || [])];

    zones[index] = {
      ...zones[index],
      [field]: value,
    };

    updateField("shipping", "zones", zones);
  };

  const removeShippingZone = (index) => {
    const zones = [...(settings.shipping.zones || [])];

    zones.splice(index, 1);

    updateField("shipping", "zones", zones);

    toast.info("Shipping zone removed. Save to apply changes.");
  };

  // ================= PAYMENT METHODS =================

  const PAYMENT_METHODS = [
    { key: "UPI", label: "UPI", icon: "fa-mobile-screen-button" },
    { key: "CARDS", label: "Credit / Debit Cards", icon: "fa-credit-card" },
    { key: "NETBANKING", label: "Net Banking", icon: "fa-building-columns" },
    { key: "WALLET", label: "Wallet", icon: "fa-wallet" },
    { key: "COD", label: "Cash on Delivery", icon: "fa-money-bill-wave" },
  ];

  const togglePaymentMethod = (method) => {
    const methods = settings.payments.enabledMethods || [];

    const updated = methods.includes(method)
      ? methods.filter((item) => item !== method)
      : [...methods, method];

    updateField("payments", "enabledMethods", updated);
  };

  // ================= INTEGRATION TEST =================

  const testConnection = async (integration) => {
    try {
      setConnectionStatus((prev) => ({
        ...prev,
        [integration]: "TESTING",
      }));

      const payload = {
        integration,
        config: settings.integrations[integration],
      };

      const response = await makeApiRequest({
        url: SETTINGS_API.testConnection,
        method: "POST",
        data: payload,
      });

      if (response?.data?.status === false || response?.status === false) {
        throw new Error(response?.data?.message || "Connection test failed");
      }

      const result = unwrapResponse(response);

      if (result?.success === false || result?.connected === false) {
        throw new Error(result?.message || "Connection test failed");
      }

      setConnectionStatus((prev) => ({
        ...prev,
        [integration]: "SUCCESS",
      }));

      toast.success(
        result?.message || `${formatLabel(integration)} connected successfully`,
      );
    } catch (error) {
      console.error(`${integration} connection error:`, error);

      setConnectionStatus((prev) => ({
        ...prev,
        [integration]: "FAILED",
      }));

      toast.error(
        getErrorMessage(error, `${formatLabel(integration)} connection failed`),
      );
    }
  };

  // ================= TAB CHANGE =================

  const activeTabConfig = useMemo(
    () => SETTINGS_TABS.find((tab) => tab.key === activeTab),
    [activeTab],
  );

  const handleTabChange = (key) => {
    setActiveTab(key);
  };

  // ================= LOADING SCREEN =================

  if (initialLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center bg-[#faf7f3]">
        <div className="text-center text-[#75695f]">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-[3px] border-[#e0d3c5] border-t-[#6f533b]"></div>
          <p className="text-sm">Loading Beige settings...</p>
        </div>
      </div>
    );
  }

  // ================= MAIN RENDER =================

  return (
    <div className="min-h-screen bg-[#faf7f3] p-4 text-[#2f2822] md:p-7">
      {/* PAGE HEADER */}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="mb-1.5 text-[28px] font-bold text-[#000]">Settings</h1>

          <p className="text-sm text-[#000]">
            Manage your Beige store configuration, payments, shipping,
            integrations and privacy settings.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchSettings}
          disabled={loading || Boolean(savingSection)}
          className={btnGhost}
        >
          <i className="fa fa-refresh mr-2"></i>
          Refresh Settings
        </button>
      </div>

      {/* SETTINGS TABS */}

      <div className="mb-5 overflow-x-auto rounded-[13px] border border-[#ebe3d9] bg-white p-2 shadow-[0_3px_12px_rgba(30,40,70,0.035)]">
        <div className="flex min-w-max gap-2">
          {SETTINGS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabChange(tab.key)}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-3 text-[13px] font-semibold transition ${
                activeTab === tab.key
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

      {/* ACTIVE SECTION HEADER */}

      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f0e5d3] text-lg text-[#6f533b]">
          <i className={`fa ${activeTabConfig?.icon}`}></i>
        </div>

        <div>
          <h4 className="text-lg font-bold text-[#2f2822]">
            {activeTabConfig?.label} Settings
          </h4>

          <p className="text-xs text-[#75695f]">
            Configure and manage your {activeTabConfig?.label.toLowerCase()}{" "}
            preferences.
          </p>
        </div>
      </div>

      {/* =====================================================
          1. STORE SETTINGS
      ====================================================== */}

      {activeTab === "store" && (
        <div className={cardClass}>
          <SectionHeader
            icon="fa-store"
            title="Store Information"
            description="Manage your business information and invoice configuration."
          />

          {/* LOGO */}

          <div className="mb-6 flex flex-wrap items-center gap-5">
            <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#d8c5b1] bg-[#fff9ef]">
              {logoPreview ? (
                <img
                  src={logoPreview}
                  alt="Store logo"
                  className="h-full w-full object-contain p-2"
                />
              ) : (
                <div className="text-center text-[#987b61]">
                  <i className="fa fa-image mb-2 text-2xl"></i>
                  <p className="text-[12px]">No Logo</p>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-[#2f2822]">Store Logo</p>

              <p className="text-xs text-[#75695f]">
                PNG, JPG or WEBP. Maximum file size: 2MB.
              </p>

              <div className="flex flex-wrap gap-2">
                <label className={`${btnGhost} cursor-pointer`}>
                  <i className="fa fa-upload mr-2"></i>
                  Choose Logo
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={uploadLogo}
                  disabled={!logoFile || uploadingLogo}
                  className={btnPrimary}
                >
                  {uploadingLogo ? "Uploading..." : "Upload Logo"}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <FormField
              label="Store Name"
              value={settings.store.storeName}
              onChange={(v) => updateField("store", "storeName", v)}
              placeholder="Beige"
              required
            />

            <FormField
              label="Contact Email"
              type="email"
              value={settings.store.contactEmail}
              onChange={(v) => updateField("store", "contactEmail", v)}
              placeholder="support@beige.com"
            />

            <FormField
              label="Contact Phone"
              type="tel"
              value={settings.store.contactPhone}
              onChange={(v) => updateField("store", "contactPhone", v)}
              placeholder="+91 9876543210"
            />

            <FormField
              label="GSTIN"
              value={settings.store.gstin}
              onChange={(v) => updateField("store", "gstin", v.toUpperCase())}
              placeholder="Enter registered GSTIN"
            />

            <FormField
              label="Invoice Prefix"
              value={settings.store.invoicePrefix}
              onChange={(v) => updateField("store", "invoicePrefix", v)}
              placeholder="BEI"
              required
            />

            <FormField
              label="Currency"
              type="select"
              value={settings.store.currency}
              onChange={(v) => updateField("store", "currency", v)}
              options={[
                { value: "INR", label: "INR - Indian Rupee" },
                { value: "USD", label: "USD - US Dollar" },
                { value: "EUR", label: "EUR - Euro" },
                { value: "GBP", label: "GBP - British Pound" },
              ]}
            />

            <FormField
              label="Time Zone"
              type="select"
              value={settings.store.timeZone}
              onChange={(v) => updateField("store", "timeZone", v)}
              options={[
                { value: "Asia/Kolkata", label: "India - Asia/Kolkata" },
                { value: "Asia/Dubai", label: "Dubai - Asia/Dubai" },
                { value: "UTC", label: "UTC" },
                { value: "Europe/London", label: "Europe/London" },
              ]}
            />

            <div className="md:col-span-2 xl:col-span-3">
              <FormField
                label="Store Address"
                value={settings.store.address}
                onChange={(v) => updateField("store", "address", v)}
                placeholder="Enter complete registered business address"
              />
            </div>
          </div>

          <SaveButton
            loading={savingSection === "store"}
            onClick={() => saveSection("store")}
          />
        </div>
      )}

      {/* =====================================================
          2. TAX SETTINGS
      ====================================================== */}

      {activeTab === "tax" && (
        <div className={cardClass}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <SectionHeader
              icon="fa-percent"
              title="GST Configuration"
              description="Manage GST rates based on product HSN codes."
            />

            <button type="button" onClick={addTaxRate} className={btnPrimary}>
              <i className="fa fa-plus mr-2"></i>
              Add Tax Rate
            </button>
          </div>

          <div className="mb-5 rounded-lg border border-[#f0dfc5] bg-[#fff9ef] p-4">
            <div className="flex gap-3">
              <i className="fa fa-info-circle mt-0.5 text-[#a47a35]"></i>

              <p className="text-xs leading-5 text-[#765b34]">
                Configure HSN codes and applicable GST rates. CGST and SGST are
                calculated as half of the GST rate for applicable intra-state
                transactions. IGST is used for applicable inter-state
                transactions.
              </p>
            </div>
          </div>

          {(settings.tax.rates || []).length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#e0d3c5] py-12 text-center">
              <i className="fa fa-percent mb-3 text-3xl text-[#c7ad98]"></i>

              <h4 className="font-bold text-[#2f2822]">No GST Rates Found</h4>

              <p className="mt-1 text-xs text-[#75695f]">
                Add your first HSN tax configuration.
              </p>

              <button
                type="button"
                onClick={addTaxRate}
                className={`${btnPrimary} mt-4`}
              >
                <i className="fa fa-plus mr-2"></i>
                Add Tax Rate
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {settings.tax.rates.map((rate, index) => (
                <div
                  key={rate._id || index}
                  className="rounded-xl border border-[#ebe3d9] bg-[#fffdfa] p-4"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <h5 className="text-sm font-bold text-[#2f2822]">
                      Tax Configuration #{index + 1}
                    </h5>

                    <button
                      type="button"
                      onClick={() => removeTaxRate(index)}
                      className="rounded-md p-2 text-red-500 transition hover:bg-red-50"
                      title="Remove tax rate"
                    >
                      <i className="fa fa-trash"></i>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    <FormField
                      label="HSN Code"
                      value={rate.hsnCode}
                      onChange={(v) => updateTaxRate(index, "hsnCode", v)}
                      placeholder="Example: 330499"
                      required
                    />

                    <FormField
                      label="Tax Name"
                      value={rate.name}
                      onChange={(v) => updateTaxRate(index, "name", v)}
                      placeholder="Beauty Products"
                      required
                    />

                    <FormField
                      label="GST Rate (%)"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={rate.gstRate}
                      onChange={(v) => updateTaxRate(index, "gstRate", v)}
                    />

                    <FormField
                      label="CGST (%)"
                      type="number"
                      value={rate.cgst}
                      disabled
                      onChange={() => {}}
                    />

                    <FormField
                      label="SGST (%)"
                      type="number"
                      value={rate.sgst}
                      disabled
                      onChange={() => {}}
                    />

                    <FormField
                      label="IGST (%)"
                      type="number"
                      value={rate.igst}
                      disabled
                      onChange={() => {}}
                    />

                    <FormField
                      label="Status"
                      type="select"
                      value={rate.status}
                      onChange={(v) => updateTaxRate(index, "status", v)}
                      options={[
                        { value: "ACTIVE", label: "Active" },
                        { value: "INACTIVE", label: "Inactive" },
                      ]}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <SaveButton
            loading={savingSection === "tax"}
            onClick={() => saveSection("tax")}
          />
        </div>
      )}

      {/* =====================================================
          3. SHIPPING SETTINGS
      ====================================================== */}

      {activeTab === "shipping" && (
        <div className="space-y-5">
          <div className={cardClass}>
            <SectionHeader
              icon="fa-truck"
              title="Shipping Zones and Rates"
              description="Configure delivery pincodes and shipping charges."
            />

            <div className="mb-5 flex justify-end">
              <button
                type="button"
                onClick={addShippingZone}
                className={btnPrimary}
              >
                <i className="fa fa-plus mr-2"></i>
                Add Shipping Zone
              </button>
            </div>

            {(settings.shipping.zones || []).length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#e0d3c5] py-10 text-center">
                <i className="fa fa-map-location-dot mb-3 text-3xl text-[#c7ad98]"></i>

                <h4 className="font-bold text-[#2f2822]">No Shipping Zones</h4>

                <p className="mt-1 text-xs text-[#75695f]">
                  Add pincodes and configure their delivery charges.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {settings.shipping.zones.map((zone, index) => (
                  <div
                    key={zone._id || index}
                    className="rounded-xl border border-[#ebe3d9] p-4"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <h5 className="text-sm font-bold text-[#2f2822]">
                        Shipping Zone #{index + 1}
                      </h5>

                      <button
                        type="button"
                        onClick={() => removeShippingZone(index)}
                        className="rounded-md p-2 text-red-500 hover:bg-red-50"
                      >
                        <i className="fa fa-trash"></i>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                      <FormField
                        label="Zone Name"
                        value={zone.zoneName}
                        onChange={(v) =>
                          updateShippingZone(index, "zoneName", v)
                        }
                        placeholder="Kerala"
                        required
                      />

                      <FormField
                        label="Pincodes"
                        value={zone.pincodes}
                        onChange={(v) =>
                          updateShippingZone(index, "pincodes", v)
                        }
                        placeholder="691001, 691002"
                        helpText="Separate multiple pincodes with commas."
                      />

                      <FormField
                        label="Shipping Rate (₹)"
                        type="number"
                        min="0"
                        value={zone.shippingRate}
                        onChange={(v) =>
                          updateShippingZone(index, "shippingRate", v)
                        }
                      />

                      <FormField
                        label="Status"
                        type="select"
                        value={zone.status}
                        onChange={(v) => updateShippingZone(index, "status", v)}
                        options={[
                          { value: "ACTIVE", label: "Active" },
                          { value: "INACTIVE", label: "Inactive" },
                        ]}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={cardClass}>
            <SectionHeader
              icon="fa-box-open"
              title="Shipping Preferences"
              description="Set free shipping threshold and cash-on-delivery rules."
            />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField
                label="Free Shipping Threshold (₹)"
                type="number"
                min="0"
                value={settings.shipping.freeShippingThreshold}
                onChange={(v) =>
                  updateField("shipping", "freeShippingThreshold", v)
                }
                helpText="Orders at or above this amount qualify for free shipping."
              />

              <FormField
                label="Maximum COD Order Amount (₹)"
                type="number"
                min="0"
                value={settings.shipping.codLimit}
                onChange={(v) => updateField("shipping", "codLimit", v)}
                helpText="Maximum order value allowed for COD."
              />
            </div>

            <div className="mt-4">
              <ToggleField
                label="Cash on Delivery"
                description="Allow customers to pay after receiving their orders."
                checked={settings.shipping.codEnabled}
                onChange={(v) => updateField("shipping", "codEnabled", v)}
              />
            </div>
          </div>

          <div className={cardClass}>
            <SectionHeader
              icon="fa-truck-fast"
              title="Shiprocket Configuration"
              description="Connect your Beige store with the Shiprocket courier service."
            />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormField
                label="Courier Provider"
                type="select"
                value={settings.shipping.courier}
                onChange={(v) => updateField("shipping", "courier", v)}
                options={[
                  { value: "SHIPROCKET", label: "Shiprocket" },
                  { value: "MANUAL", label: "Manual Shipping" },
                ]}
              />

              <FormField
                label="Shiprocket Email"
                type="email"
                value={settings.shipping.shiprocketEmail}
                onChange={(v) => updateField("shipping", "shiprocketEmail", v)}
                placeholder="Shiprocket account email"
              />

              <FormField
                label="Shiprocket Password / API Credential"
                type="password"
                value={settings.shipping.shiprocketPassword}
                onChange={(v) =>
                  updateField("shipping", "shiprocketPassword", v)
                }
                placeholder="Enter new credential if changing"
                helpText="Leave blank to retain an existing saved credential."
              />

              <FormField
                label="Pickup Location"
                value={settings.shipping.pickupLocation}
                onChange={(v) => updateField("shipping", "pickupLocation", v)}
                placeholder="Beige Warehouse"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => saveSection("shipping")}
              disabled={savingSection === "shipping"}
              className={btnPrimary}
            >
              <i className="fa fa-save mr-2"></i>
              {savingSection === "shipping"
                ? "Saving..."
                : "Save Shipping Settings"}
            </button>
          </div>
        </div>
      )}

      {/* =====================================================
          4. PAYMENT SETTINGS
      ====================================================== */}

      {activeTab === "payments" && (
        <div className={cardClass}>
          <SectionHeader
            icon="fa-credit-card"
            title="Payment Gateway"
            description="Manage Razorpay credentials and supported customer payment methods."
          />

          <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField
              label="Payment Gateway"
              type="select"
              value={settings.payments.gateway}
              onChange={(v) => updateField("payments", "gateway", v)}
              options={[
                { value: "RAZORPAY", label: "Razorpay" },
                { value: "STRIPE", label: "Stripe" },
                { value: "CASHFREE", label: "Cashfree" },
              ]}
            />

            <div className="flex items-end">
              <ToggleField
                label="Gateway Enabled"
                description="Allow online payments through the selected gateway."
                checked={settings.payments.gatewayEnabled}
                onChange={(v) => updateField("payments", "gatewayEnabled", v)}
              />
            </div>

            <FormField
              label="Gateway Key ID"
              value={settings.payments.keyId}
              onChange={(v) => updateField("payments", "keyId", v)}
              placeholder="Enter gateway key ID"
            />

            <FormField
              label="Gateway Key Secret"
              type="password"
              value={settings.payments.keySecret}
              onChange={(v) => updateField("payments", "keySecret", v)}
              placeholder="Enter new secret if changing"
              helpText="Leave blank to retain the existing saved secret."
            />
          </div>

          <div className="border-t border-[#ebe3d9] pt-5">
            <h5 className="mb-3 text-sm font-bold text-[#2f2822]">
              Enabled Payment Methods
            </h5>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {PAYMENT_METHODS.map((method) => (
                <ToggleField
                  key={method.key}
                  label={
                    <span>
                      <i
                        className={`fa ${method.icon} mr-2 text-[#6f533b]`}
                      ></i>
                      {method.label}
                    </span>
                  }
                  description={`Allow customers to pay using ${method.label}.`}
                  checked={(settings.payments.enabledMethods || []).includes(
                    method.key,
                  )}
                  onChange={() => togglePaymentMethod(method.key)}
                />
              ))}
            </div>
          </div>

          <SaveButton
            loading={savingSection === "payments"}
            onClick={() => saveSection("payments")}
          />
        </div>
      )}

      {/* =====================================================
          5. INTEGRATIONS
      ====================================================== */}

      {activeTab === "integrations" && (
        <div className="space-y-5">
          {/* SMS */}

          <IntegrationCard
            title="SMS Integration"
            icon="fa-comment-sms"
            description="Configure SMS provider for OTP and order notifications."
            integrationKey="sms"
            config={settings.integrations.sms}
            status={connectionStatus.sms}
            onChange={(field, value) =>
              updateNestedField("integrations", "sms", field, value)
            }
            onTest={() => testConnection("sms")}
            saving={savingSection === "integrations"}
            onSave={() => saveSection("integrations")}
            fields={[
              {
                name: "provider",
                label: "SMS Provider",
                placeholder: "Twilio / MSG91",
              },
              {
                name: "apiKey",
                label: "API Key",
                type: "password",
                placeholder: "Enter new API key if changing",
              },
              { name: "senderId", label: "Sender ID", placeholder: "BEIGES" },
            ]}
          />

          {/* WHATSAPP */}

          <IntegrationCard
            title="WhatsApp Integration"
            icon="fa-whatsapp"
            description="Configure WhatsApp Business API for order and marketing messages."
            integrationKey="whatsapp"
            config={settings.integrations.whatsapp}
            status={connectionStatus.whatsapp}
            onChange={(field, value) =>
              updateNestedField("integrations", "whatsapp", field, value)
            }
            onTest={() => testConnection("whatsapp")}
            saving={savingSection === "integrations"}
            onSave={() => saveSection("integrations")}
            fields={[
              {
                name: "provider",
                label: "WhatsApp Provider",
                placeholder: "Meta WhatsApp Cloud API",
              },
              {
                name: "apiKey",
                label: "Access Token",
                type: "password",
                placeholder: "Enter new token if changing",
              },
              {
                name: "phoneNumberId",
                label: "Phone Number ID",
                placeholder: "Enter WhatsApp phone number ID",
              },
            ]}
          />

          {/* EMAIL */}

          <IntegrationCard
            title="Email Integration"
            icon="fa-envelope"
            description="Configure SMTP for welcome emails, invoices and order updates."
            integrationKey="email"
            config={settings.integrations.email}
            status={connectionStatus.email}
            onChange={(field, value) =>
              updateNestedField("integrations", "email", field, value)
            }
            onTest={() => testConnection("email")}
            saving={savingSection === "integrations"}
            onSave={() => saveSection("integrations")}
            fields={[
              { name: "provider", label: "Provider", placeholder: "SMTP" },
              {
                name: "host",
                label: "SMTP Host",
                placeholder: "smtp.gmail.com",
              },
              {
                name: "port",
                label: "SMTP Port",
                type: "number",
                placeholder: "587",
              },
              {
                name: "username",
                label: "SMTP Username",
                placeholder: "Email username",
              },
              {
                name: "password",
                label: "SMTP Password",
                type: "password",
                placeholder: "Enter new password if changing",
              },
              {
                name: "fromEmail",
                label: "From Email",
                placeholder: "support@beige.com",
              },
            ]}
          />

          {/* AI VENDOR */}

          <IntegrationCard
            title="AI Vendor Integration"
            icon="fa-brain"
            description="Configure the external AI service used by SkinAI and LookAI."
            integrationKey="aiVendor"
            config={settings.integrations.aiVendor}
            status={connectionStatus.aiVendor}
            onChange={(field, value) =>
              updateNestedField("integrations", "aiVendor", field, value)
            }
            onTest={() => testConnection("aiVendor")}
            saving={savingSection === "integrations"}
            onSave={() => saveSection("integrations")}
            fields={[
              {
                name: "provider",
                label: "AI Provider",
                placeholder: "Enter AI provider",
              },
              {
                name: "apiKey",
                label: "API Key",
                type: "password",
                placeholder: "Enter new API key if changing",
              },
              {
                name: "endpoint",
                label: "API Endpoint",
                placeholder: "https://api.example.com",
              },
            ]}
          />

          {/* LLM */}

          <IntegrationCard
            title="LLM Integration"
            icon="fa-robot"
            description="Configure the language model provider and model settings."
            integrationKey="llm"
            config={settings.integrations.llm}
            status={connectionStatus.llm}
            onChange={(field, value) =>
              updateNestedField("integrations", "llm", field, value)
            }
            onTest={() => testConnection("llm")}
            saving={savingSection === "integrations"}
            onSave={() => saveSection("integrations")}
            fields={[
              {
                name: "provider",
                label: "LLM Provider",
                placeholder: "OpenAI / Other",
              },
              {
                name: "model",
                label: "Model Name",
                placeholder: "Enter model name",
              },
              {
                name: "apiKey",
                label: "API Key",
                type: "password",
                placeholder: "Enter new API key if changing",
              },
              {
                name: "endpoint",
                label: "API Endpoint",
                placeholder: "Enter API endpoint",
              },
            ]}
          />

          {/* ANALYTICS */}

          <IntegrationCard
            title="Analytics Integration"
            icon="fa-chart-line"
            description="Configure analytics to monitor Beige website traffic and conversions."
            integrationKey="analytics"
            config={settings.integrations.analytics}
            status={connectionStatus.analytics}
            onChange={(field, value) =>
              updateNestedField("integrations", "analytics", field, value)
            }
            onTest={() => testConnection("analytics")}
            saving={savingSection === "integrations"}
            onSave={() => saveSection("integrations")}
            fields={[
              {
                name: "provider",
                label: "Analytics Provider",
                placeholder: "Google Analytics",
              },
              {
                name: "trackingId",
                label: "Tracking ID",
                placeholder: "G-XXXXXXXXXX",
              },
              {
                name: "apiKey",
                label: "API Key",
                type: "password",
                placeholder: "Enter new API key if changing",
              },
            ]}
          />

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => saveSection("integrations")}
              disabled={savingSection === "integrations"}
              className={btnPrimary}
            >
              <i className="fa fa-save mr-2"></i>
              {savingSection === "integrations"
                ? "Saving..."
                : "Save All Integrations"}
            </button>
          </div>
        </div>
      )}

      {/* =====================================================
          6. POLICIES
      ====================================================== */}

      {activeTab === "policies" && (
        <div className={cardClass}>
          <SectionHeader
            icon="fa-file-contract"
            title="Return and Cancellation Policies"
            description="Manage customer return eligibility and order cancellation rules."
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField
              label="Return Window (Days)"
              type="number"
              min="0"
              max="365"
              value={settings.policies.returnWindowDays}
              onChange={(v) => updateField("policies", "returnWindowDays", v)}
              helpText="Number of days after delivery during which a return request can be submitted."
            />

            <FormField
              label="Refund Processing Days"
              type="number"
              min="0"
              max="90"
              value={settings.policies.refundProcessingDays}
              onChange={(v) =>
                updateField("policies", "refundProcessingDays", v)
              }
              helpText="Expected number of days to process an approved refund."
            />
          </div>

          <div className="mt-5 space-y-3">
            <ToggleField
              label="Allow Order Cancellation"
              description="Allow customers to request cancellation of eligible orders."
              checked={settings.policies.allowCancellation}
              onChange={(v) => updateField("policies", "allowCancellation", v)}
            />

            <ToggleField
              label="Cancellation Before Shipping Only"
              description="Restrict cancellation to orders that have not yet been shipped."
              checked={settings.policies.cancellationBeforeShipping}
              onChange={(v) =>
                updateField("policies", "cancellationBeforeShipping", v)
              }
            />

            <ToggleField
              label="Require Unopened Products"
              description="Require eligible skincare products to be unopened for returns."
              checked={settings.policies.requireUnopenedProducts}
              onChange={(v) =>
                updateField("policies", "requireUnopenedProducts", v)
              }
            />
          </div>

          <SaveButton
            loading={savingSection === "policies"}
            onClick={() => saveSection("policies")}
          />
        </div>
      )}

      {/* =====================================================
          7. AI PRIVACY
      ====================================================== */}

      {activeTab === "privacy" && (
        <div className={cardClass}>
          <SectionHeader
            icon="fa-shield-halved"
            title="AI Image Privacy Settings"
            description="Control face image storage, retention and customer consent for SkinAI and LookAI."
          />

          <div className="mb-5 rounded-lg border border-[#f0dfc5] bg-[#fff9ef] p-4">
            <div className="flex gap-3">
              <i className="fa fa-shield-halved mt-0.5 text-[#a47a35]"></i>

              <div>
                <h5 className="text-sm font-bold text-[#765b34]">
                  Privacy First Configuration
                </h5>

                <p className="mt-1 text-xs leading-5 text-[#765b34]">
                  Beige should process customer face images only for the
                  requested AI functionality. Retention and storage settings
                  must also be enforced by the backend and connected storage
                  providers.
                </p>
              </div>
            </div>
          </div>

          <div className="mb-5">
            <FormField
              label="Face Image Retention Period (Days)"
              type="number"
              min="0"
              max="365"
              value={settings.privacy.faceImageRetentionDays}
              onChange={(v) =>
                updateField("privacy", "faceImageRetentionDays", v)
              }
              helpText="Use 0 for no persistent retention after processing. Confirm temporary-file deletion is also implemented."
            />
          </div>

          <div className="space-y-3">
            <ToggleField
              label="Default Image Storage"
              description="Allow face images to be stored by default. Keep disabled for privacy-first operation."
              checked={settings.privacy.defaultStorageEnabled}
              onChange={(v) =>
                updateField("privacy", "defaultStorageEnabled", v)
              }
            />

            <ToggleField
              label="Require Customer Image Consent"
              description="Require appropriate customer consent before processing uploaded face images."
              checked={settings.privacy.requireImageConsent}
              onChange={(v) => updateField("privacy", "requireImageConsent", v)}
            />

            <ToggleField
              label="Delete Image After Processing"
              description="Request deletion of temporary face images after AI processing completes."
              checked={settings.privacy.deleteAfterProcessing}
              onChange={(v) =>
                updateField("privacy", "deleteAfterProcessing", v)
              }
            />
          </div>

          <div className="mt-5 rounded-lg border border-[#ebe3d9] bg-[#fffdfa] p-4">
            <h5 className="mb-2 text-sm font-bold text-[#2f2822]">
              Current Privacy Configuration
            </h5>

            <div className="space-y-2 text-xs text-[#75695f]">
              <p>
                <i className="fa fa-clock mr-2 text-[#6f533b]"></i>
                Retention: {settings.privacy.faceImageRetentionDays} days
              </p>

              <p>
                <i className="fa fa-database mr-2 text-[#6f533b]"></i>
                Default storage:{" "}
                {settings.privacy.defaultStorageEnabled
                  ? "Enabled"
                  : "Disabled"}
              </p>

              <p>
                <i className="fa fa-user-check mr-2 text-[#6f533b]"></i>
                Customer consent:{" "}
                {settings.privacy.requireImageConsent
                  ? "Required"
                  : "Not required"}
              </p>
            </div>
          </div>

          <SaveButton
            loading={savingSection === "privacy"}
            onClick={() => saveSection("privacy")}
          />
        </div>
      )}
    </div>
  );
}

function IntegrationCard({
  title,
  icon,
  description,
  integrationKey,
  config,
  status,
  onChange,
  onTest,
  fields,
}) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 min-w-10 items-center justify-center rounded-lg bg-[#f0e5d3] text-[#6f533b]">
            <i className={`fa ${icon}`}></i>
          </div>

          <div>
            <h4 className="text-sm font-bold text-[#2f2822]">{title}</h4>
            <p className="mt-1 text-xs text-[#75695f]">{description}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={status || "NOT_TESTED"} />

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="rounded-md border border-[#e0d3c5] px-3 py-2 text-xs text-[#6f533b] hover:bg-[#fff9ef]"
          >
            <i className={`fa fa-chevron-${expanded ? "up" : "down"}`}></i>
          </button>
        </div>
      </div>

      {expanded && (
        <>
          <div className="my-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {fields.map((field) => (
              <FormField
                key={field.name}
                label={field.label}
                type={field.type || "text"}
                value={config?.[field.name] ?? ""}
                onChange={(value) => onChange(field.name, value)}
                placeholder={field.placeholder}
              />
            ))}
          </div>

          <div className="mb-4">
            <ToggleField
              label={`${formatLabel(integrationKey)} Enabled`}
              description={`Enable or disable the ${formatLabel(integrationKey)} integration.`}
              checked={Boolean(config?.enabled)}
              onChange={(value) => onChange("enabled", value)}
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-[#ebe3d9] pt-4">
            <button
              type="button"
              onClick={onTest}
              disabled={status === "TESTING"}
              className={btnGhost}
            >
              {status === "TESTING" ? (
                <>
                  <i className="fa fa-spinner fa-spin mr-2"></i>
                  Testing...
                </>
              ) : (
                <>
                  <i className="fa fa-plug mr-2"></i>
                  Test Connection
                </>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default Settings;
