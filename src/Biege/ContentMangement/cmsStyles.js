import React from "react";
import { FaTimes } from "react-icons/fa";

export const theme = {
    headBg: "#f0e5d3",
    headText: "#6f533b",
    navy: "#1f2a4a",
    muted: "#7f8ba5",
    border: "#e9ebf3",
};

export const inputCls = "w-full rounded-[10px] border border-[#e9ebf3] bg-[#f5f6fb] px-3.5 py-2.5 text-sm text-[#1f2a4a] outline-none transition placeholder:text-[#a9b2c7] disabled:cursor-not-allowed disabled:bg-[#eef0f6]";
export const labelCls = "mb-1.5 block text-[13px] font-semibold text-[#1f2a4a]";
export const btnBase = "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-[18px] py-[9px] text-[13px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-60";
export const btnPrimary = `${btnBase} bg-[#6f533b] text-white shadow-[0_6px_14px_rgba(111,83,59,0.2)]`;
export const btnOutline = `${btnBase} border border-[#e9ebf3] bg-white text-[#5a432f] hover:border-[#6f533b] hover:bg-[#fff9ef]`;
export const actBase = "inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition";

export const getPayload = (response) => response?.data?.data ?? response?.data ?? response ?? {};
export const getArray = (payload, keys = ["items", "data", "banners", "blogs", "pages", "sections", "media"]) => {
    if (Array.isArray(payload)) return payload;
    for (const key of keys) if (Array.isArray(payload?.[key])) return payload[key];
    return [];
};

// CMS list endpoints return at most 100 records per request. Fetch every page
// so the table's client-side pagination and the media grid see the full result.
export async function fetchAllCmsRecords(url, request, keys) {
    const separator = url.includes("?") ? "&" : "?";
    const pageSize = 100;
    const firstResponse = await request({
        url: `${url}${separator}page=1&limit=${pageSize}`,
        method: "GET",
    });
    const firstPayload = getPayload(firstResponse);
    const records = getArray(firstPayload, keys);
    const totalPages = Math.max(Number(firstResponse?.pagination?.totalPages) || 1, 1);

    for (let page = 2; page <= totalPages; page += 1) {
        const response = await request({
            url: `${url}${separator}page=${page}&limit=${pageSize}`,
            method: "GET",
        });
        records.push(...getArray(getPayload(response), keys));
    }

    return records;
}
export const dateTime = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};
export const statusBadge = (value) => {
    const status = String(value || "DRAFT").toUpperCase();
    const cls = status === "PUBLISHED" || status === "ACTIVE" ? "bg-[#e1f6ea] text-[#1f9d62]" : status === "SCHEDULED" ? "bg-[#e8edff] text-[#5369b1]" : "bg-[#fff3d6] text-[#b7791f]";
    return <span className={`inline-flex rounded-full px-3 py-1 text-[11px] font-bold ${cls}`}>{status}</span>;
};

export function CmsModal({ title, onClose, children, footer, size = "max-w-2xl" }) {
    return (
        <div className="fixed inset-0 z-[1050] flex items-center justify-center overflow-y-auto bg-[#1f2a4a]/45 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div className={`w-full ${size} overflow-hidden rounded-2xl bg-white shadow-[0_20px_50px_rgba(31,42,74,0.2)]`}>
                <div className="flex items-center justify-between bg-[#5a432f] px-6 py-[18px]">
                    <h5 className="text-lg font-bold text-white">{title}</h5>
                    <button type="button" onClick={onClose} className="cursor-pointer text-white"><FaTimes /></button>
                </div>
                <div className="max-h-[70vh] overflow-y-auto p-6">{children}</div>
                {footer && <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#e9ebf3] px-6 py-4">{footer}</div>}
            </div>
        </div>
    );
}

export function PageHeader({ title, description, action }) {
    return <div className="mb-6 flex flex-wrap items-start justify-between gap-3.5"><div><h1 className="mb-1 text-[28px] font-bold text-black">{title}</h1><p className="text-sm text-black">{description}</p></div>{action}</div>;
}

export function TableCard({ title, description, count, children }) {
    return <div className="overflow-hidden rounded-2xl border border-[#e9ebf3] bg-white shadow-[0_4px_18px_rgba(31,42,74,0.04)]"><div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#e9ebf3] px-6 py-[18px]"><div><h5 className="text-lg font-bold text-[#1f2a4a]">{title}</h5>{description && <p className="mt-0.5 text-xs text-[#7f8ba5]">{description}</p>}</div><span className="rounded-[10px] bg-[#f0e5d3] px-3.5 py-1.5 text-xs font-bold text-[#6f533b]">Total Records: {count}</span></div>{children}</div>;
}
