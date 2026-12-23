import React from "react";
import { FaEdit as Pencil, FaTrash as Trash2, FaPaperPlane as Send, FaPowerOff as Power } from "react-icons/fa";
import { eventLabels, channelLabels } from "./NotificationData";
import { channelIcons, EmptyTable } from "./NotificationHelpers";
export default function NotificationTemplates({
  templates,
  onEdit,
  onDelete,
  onToggle,
  onTest,
  disabled = false,
  totalCount = templates.length,
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-[#ebe3d9] bg-white">
      <div className="flex items-center justify-between border-b border-[#ebe3d9] bg-[#f0e5d3] px-4 py-3">
        <h2 className="text-[13px] font-semibold text-[#5a432f]">
          Notification Templates
        </h2>
        <span className="text-[10px] text-[#75695f]">
          {totalCount} templates
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[950px] text-left">
          <thead className="bg-[#faf8f5]">
            <tr className="text-[10px] uppercase tracking-wide text-[#6f533b]">
              <th className="px-4 py-3">Template</th>
              <th className="px-4 py-3">Event</th>
              <th className="px-4 py-3">Channel</th>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ebe3d9]">
            {templates.map((item) => {
              const ChannelIcon = channelIcons[item.channel];
              return (
                <tr key={item.id} className="transition hover:bg-[#fffaf3]">
                  <td className="px-4 py-3">
                    <div className="text-[12px] font-medium text-[#2f2822]">
                      {item.name}
                    </div>
                    <div className="mt-1 text-[10px] text-[#75695f]">
                      ID: {item.id}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-md bg-[#f0e5d3] px-2 py-1 text-[10px] font-medium text-[#6f533b]">
                      {eventLabels[item.event]}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 text-[11px]">
                      {ChannelIcon && (
                        <ChannelIcon size={15} className="text-[#6f533b]" />
                      )}
                      {channelLabels[item.channel]}
                    </div>
                  </td>
                  <td className="max-w-[200px] px-4 py-3">
                    <p className="truncate text-[11px] text-[#75695f]">
                      {item.subject || item.providerTemplateName || "—"}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onToggle(item.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium ${item.active ? "border-green-200 bg-green-50 text-green-700" : "border-gray-200 bg-gray-50 text-gray-500"}`}
                    >
                      <Power size={11} />
                      {item.active ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onTest(item)}
                        title="Send test"
                        className="rounded-md border border-[#ebe3d9] p-2 text-[#6f533b] hover:bg-[#f0e5d3]"
                      >
                        <Send size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onEdit(item)}
                        title="Edit template"
                        className="rounded-md border border-[#ebe3d9] p-2 text-[#5a432f] hover:bg-[#f3ebe0]"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onDelete(item.id)}
                        title="Delete template"
                        className="rounded-md border border-[#ebe3d9] p-2 text-red-500 hover:bg-red-50"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!templates.length && (
              <EmptyTable
                message="No notification templates found"
                colSpan={6}
              />
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
