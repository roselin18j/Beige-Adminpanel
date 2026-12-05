import React from "react";
import { FaEye } from "react-icons/fa";
import { toast } from "react-toastify";
import { eventLabels, channelLabels } from "./NotificationData";
import { formatDate, getStatusClass, EmptyTable } from "./NotificationHelpers";

export default function NotificationDeliveryLogs({ logs = [], totalCount = logs.length }) {
  return (
    <div className="overflow-hidden rounded-lg border border-[#e9ebf3] bg-white">
      <div className="flex items-center justify-between border-b border-[#e9ebf3] bg-[#f0e5d3] px-4 py-3">
        <h2 className="text-[13px] font-semibold text-[#5a432f]">Notification Delivery History</h2>
        <span className="text-[10px] text-[#7f8ba5]">{totalCount} records</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left">
          <thead className="bg-[#faf8f5]">
            <tr className="text-[10px] uppercase tracking-wide text-[#6f533b]">
              {["Customer", "Event", "Channel", "Message", "Status", "Date", "View"].map((heading) => (
                <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e9ebf3]">
            {logs.map((item) => (
              <tr key={item.id} className="transition hover:bg-[#fffaf3]">
                <td className="px-4 py-3">
                  <p className="text-[12px] font-medium">{item.customer || "Customer"}</p>
                  <p className="mt-1 text-[10px] text-[#7f8ba5]">{item.email || item.recipient || "—"}</p>
                </td>
                <td className="px-4 py-3 text-[11px]">{eventLabels[item.event] || item.event || "—"}</td>
                <td className="px-4 py-3 text-[11px]">{channelLabels[item.channel] || item.channel || "—"}</td>
                <td className="max-w-[200px] px-4 py-3"><p className="truncate text-[11px] text-[#7f8ba5]" title={item.message}>{item.message || item.errorMessage || "—"}</p></td>
                <td className="px-4 py-3"><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-medium ${getStatusClass(item.status)}`}>{item.status || "UNKNOWN"}</span></td>
                <td className="px-4 py-3 text-[10px] text-[#7f8ba5]">{formatDate(item.date || item.sentAt || item.createdAt)}</td>
                <td className="px-4 py-3 text-center">
                  <button type="button" onClick={() => toast.info(item.errorMessage ? `Delivery error: ${item.errorMessage}` : `Message: ${item.message || "No message recorded"}`)} className="rounded-md border border-[#e9ebf3] p-2 text-[#6f533b] hover:bg-[#f0e5d3]" title="View message"><FaEye size={14} /></button>
                </td>
              </tr>
            ))}
            {!logs.length && <EmptyTable message="No delivery logs found" colSpan={7} />}
          </tbody>
        </table>
      </div>
    </div>
  );
}
