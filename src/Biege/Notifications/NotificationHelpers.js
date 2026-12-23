import { FaEnvelope as Mail, FaComments as MessageCircle, FaCommentAlt as MessageSquare, FaBell as Bell } from "react-icons/fa";
export const channelIcons = {
  EMAIL: Mail,
  SMS: MessageSquare,
  WHATSAPP: MessageCircle,
};
export const formatDate = (date) =>
  date
    ? new Date(date).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";
export const getStatusClass = (status) =>
  ({
    DELIVERED: "bg-green-50 text-green-700 border-green-200",
    SENT: "bg-[#f3ebe0] text-[#5a432f] border-[#e0d3c5]",
    FAILED: "bg-red-50 text-red-700 border-red-200",
  })[status] || "bg-gray-50 text-gray-600 border-gray-200";
export const inputCls =
  "w-full rounded-md border border-[#ebe3d9] bg-[#faf7f3] px-3 py-2.5 text-[12px] text-[#2f2822] outline-none transition focus:border-[#6f533b] focus:bg-white";
export const labelCls = "mb-1.5 block text-[12px] font-medium text-[#2f2822]";
export const primaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-md bg-[#6f533b] px-4 py-2.5 text-[12px] font-medium text-white transition hover:bg-[#5a432f] disabled:cursor-not-allowed disabled:opacity-60";
export const secondaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-md border border-[#ebe3d9] bg-white px-3 py-2.5 text-[12px] font-medium text-[#5a432f] transition hover:bg-[#f0e5d3]";
export function EmptyTable({ message, colSpan = 7 }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-12 text-center">
        <Bell size={26} className="mx-auto text-[#c4b5a5]" />
        <p className="mt-3 text-[12px] font-medium text-[#5a432f]">{message}</p>
        <p className="mt-1 text-[12px] text-[#75695f]">
          Try changing your search or filters.
        </p>
      </td>
    </tr>
  );
}
export function StatCard({ title, value, icon: Icon, color }) {
  const colors = {
    brown: "bg-[#f0e5d3] text-[#6f533b]",
    green: "bg-green-50 text-green-700",
    blue: "bg-[#f3ebe0] text-[#5a432f]",
    red: "bg-red-50 text-red-600",
  };
  return (
    <div className="rounded-lg border border-[#ebe3d9] bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[12px] text-[#75695f]">{title}</p>
          <h3 className="mt-2 text-2xl font-semibold text-[#2f2822]">
            {value}
          </h3>
        </div>
        <div
          className={`flex size-10 items-center justify-center rounded-lg ${colors[color]}`}
        >
          <Icon size={19} />
        </div>
      </div>
    </div>
  );
}
