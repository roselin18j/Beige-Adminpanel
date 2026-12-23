import React from "react";
import { FaTimes as X, FaCheckCircle as CheckCircle2, FaEye as Eye } from "react-icons/fa";
import { EVENTS, eventLabels } from "./NotificationData";
import {
  inputCls,
  labelCls,
  primaryBtn,
  secondaryBtn,
} from "./NotificationHelpers";
const VARIABLES = [
  "{{customer_name}}",
  "{{order_id}}",
  "{{order_total}}",
  "{{tracking_number}}",
  "{{tracking_url}}",
  "{{refund_amount}}",
  "{{return_status}}",
  "{{cart_url}}",
  "{{results_url}}",
];
export default function NotificationTemplateModal({
  open,
  form,
  editingTemplate,
  saving = false,
  onChange,
  onClose,
  onSubmit,
}) {
  if (!open) return null;
  const addVariable = (v) =>
    onChange("body", `${form.body}${form.body ? "\n" : ""}${v}`);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2f2822]/45 p-3">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between bg-[#5a432f] px-5 py-4 text-white">
          <div>
            <h2 className="text-[16px] font-semibold">
              {editingTemplate
                ? "Edit Notification Template"
                : "Create Notification Template"}
            </h2>
            <p className="mt-1 text-[12px] text-white/70">
              Configure your customer notification message
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 hover:bg-white/10"
          >
            <X size={18} />
          </button>
        </div>
        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="notificationtemplatemodal-template-name" className={labelCls}>Template Name *</label>
                <input id="notificationtemplatemodal-template-name"
                  value={form.name}
                  onChange={(e) => onChange("name", e.target.value)}
                  placeholder="Enter template name"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="notificationtemplatemodal-notification-event" className={labelCls}>Notification Event *</label>
                <select id="notificationtemplatemodal-notification-event"
                  value={form.event}
                  onChange={(e) => onChange("event", e.target.value)}
                  className={inputCls}
                >
                  {EVENTS.map((event) => (
                    <option key={event} value={event}>
                      {eventLabels[event]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="notificationtemplatemodal-channel" className={labelCls}>Channel *</label>
                <select id="notificationtemplatemodal-channel"
                  value={form.channel}
                  onChange={(e) => onChange("channel", e.target.value)}
                  className={inputCls}
                >
                  <option value="EMAIL">Email</option>
                  <option value="SMS">SMS</option>
                  <option value="WHATSAPP">WhatsApp</option>
                </select>
              </div>
              <div>
                <label htmlFor="notificationtemplatemodal-template-status" className={labelCls}>Template Status</label>
                <select id="notificationtemplatemodal-template-status"
                  value={form.active ? "ACTIVE" : "INACTIVE"}
                  onChange={(e) =>
                    onChange("active", e.target.value === "ACTIVE")
                  }
                  className={inputCls}
                >
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
            </div>
            {form.channel === "EMAIL" ? (
              <div>
                <label htmlFor="notificationtemplatemodal-email-subject" className={labelCls}>Email Subject *</label>
                <input id="notificationtemplatemodal-email-subject"
                  value={form.subject}
                  onChange={(e) => onChange("subject", e.target.value)}
                  placeholder="Enter email subject"
                  className={inputCls}
                />
              </div>
            ) : (
              <div className="space-y-3 rounded-md border border-amber-200 bg-amber-50 p-3">
                <p className="text-[12px] font-medium text-amber-800">
                  Use the exact DLT-registered / Meta-approved template content.
                  Do not change approved wording without provider approval.
                </p>
                <div>
                  <label htmlFor="notificationtemplatemodal-approved-provider-template-name" className={labelCls}>
                    Approved Provider Template Name *
                  </label>
                  <input id="notificationtemplatemodal-approved-provider-template-name"
                    value={form.providerTemplateName}
                    onChange={(e) =>
                      onChange("providerTemplateName", e.target.value)
                    }
                    placeholder="Approved template name"
                    className={inputCls}
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="notificationtemplatemodal-provider-template-id" className={labelCls}>Provider Template ID</label>
                    <input id="notificationtemplatemodal-provider-template-id"
                      value={form.providerTemplateId}
                      onChange={(e) =>
                        onChange("providerTemplateId", e.target.value)
                      }
                      placeholder="DLT / Meta template ID"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="notificationtemplatemodal-template-language" className={labelCls}>Template Language</label>
                    <input id="notificationtemplatemodal-template-language"
                      value={form.language}
                      onChange={(e) => onChange("language", e.target.value)}
                      placeholder="en"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            )}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className={labelCls}>Message Body *</label>
                <span className="text-[12px] text-[#75695f]">
                  Use dynamic variables
                </span>
              </div>
              <textarea aria-label="Enter your notification message"
                rows={7}
                value={form.body}
                onChange={(e) => onChange("body", e.target.value)}
                placeholder="Enter your notification message..."
                className={`${inputCls} resize-y`}
              />
              <div className="mt-2">
                <p className="mb-2 text-[12px] font-medium text-[#6f533b]">
                  Available sample variables
                </p>
                <div className="flex flex-wrap gap-2">
                  {VARIABLES.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => addVariable(v)}
                      className="rounded border border-[#ebe3d9] bg-[#faf7f3] px-2 py-1 text-[12px] text-[#5a432f] hover:bg-[#f0e5d3]"
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="rounded-md border border-[#ebe3d9] bg-[#faf8f5] p-3">
              <div className="mb-2 flex items-center gap-2">
                <Eye size={14} className="text-[#6f533b]" />
                <span className="text-[12px] font-semibold text-[#5a432f]">
                  Message Preview
                </span>
              </div>
              {form.channel === "EMAIL" && (
                <p className="mb-2 text-[12px] font-medium">
                  Subject: {form.subject || "No subject"}
                </p>
              )}
              <p className="whitespace-pre-wrap break-words text-[12px] leading-relaxed text-[#75695f]">
                {form.body || "Your message preview will appear here."}
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-[#ebe3d9] bg-white px-5 py-4">
            <button type="button" onClick={onClose} className={secondaryBtn}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtn}>
              <CheckCircle2 size={14} />
              {saving ? "Saving..." : editingTemplate ? "Update Template" : "Save Template"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
