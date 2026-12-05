import React from "react";
import { FaTimes as X, FaPaperPlane as Send, FaSyncAlt as RefreshCw } from "react-icons/fa";
import { eventLabels, channelLabels } from "./NotificationData";
import {
  inputCls,
  labelCls,
  primaryBtn,
  secondaryBtn,
} from "./NotificationHelpers";
export default function SendTestModal({
  open,
  template,
  recipient,
  setRecipient,
  loading,
  onClose,
  onSubmit,
}) {
  if (!open || !template) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1f2a4a]/45 p-3">
      <div className="w-full max-w-md overflow-hidden rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between bg-[#5a432f] px-5 py-4 text-white">
          <div>
            <h2 className="text-[15px] font-semibold">
              Send Test Notification
            </h2>
            <p className="mt-1 text-[10px] text-white/70">{template.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 hover:bg-white/10"
          >
            <X size={18} />
          </button>
        </div>
        <form onSubmit={onSubmit} className="space-y-4 p-5">
          <div className="rounded-md bg-[#f0e5d3] p-3">
            <p className="text-[11px] font-medium text-[#5a432f]">
              Channel: {channelLabels[template.channel]}
            </p>
            <p className="mt-1 text-[10px] text-[#7f8ba5]">
              Event: {eventLabels[template.event]}
            </p>
          </div>
          <div>
            <label className={labelCls}>
              {template.channel === "EMAIL"
                ? "Test Email Address"
                : "Test Mobile Number"}
            </label>
            <input
              type={template.channel === "EMAIL" ? "email" : "tel"}
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder={
                template.channel === "EMAIL"
                  ? "example@gmail.com"
                  : "Enter mobile number with country code"
              }
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className={secondaryBtn}>
              Cancel
            </button>
            <button type="submit" disabled={loading} className={primaryBtn}>
              {loading ? (
                <RefreshCw size={14} className="animate-spin" />
              ) : (
                <Send size={14} />
              )}
              Send Test
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
