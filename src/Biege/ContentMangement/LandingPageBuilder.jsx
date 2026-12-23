import { readableLabel } from "../labels";
import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaSyncAlt, FaSave, FaArrowUp, FaArrowDown, FaEdit } from "react-icons/fa";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { btnPrimary, btnOutline, inputCls, labelCls, getPayload, getArray, PageHeader } from "./cmsStyles";

const defaultSections = [
    { sectionKey: "HERO_BANNER", title: "Discover Your Perfect Skin", description: "Your beauty journey starts here.", enabled: true, displayOrder: 1 },
    { sectionKey: "COLLECTIONS", title: "Shop by Collection", enabled: true, displayOrder: 2 },
    { sectionKey: "SKINAI_PROMO", title: "Understand Your Skin", enabled: true, displayOrder: 3 },
    { sectionKey: "LOOKAI_PROMO", title: "Find Your Perfect Look", enabled: true, displayOrder: 4 },
    { sectionKey: "BESTSELLERS", title: "Our Bestsellers", enabled: true, displayOrder: 5 },
    { sectionKey: "TESTIMONIALS", title: "What Customers Say", enabled: true, displayOrder: 6 },
    { sectionKey: "BLOG", title: "From Our Beauty Journal", enabled: true, displayOrder: 7 },
];

const LandingPageBuilder = () => {
    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editing, setEditing] = useState(null);

    const fetchSections = useCallback(async () => {
        setLoading(true);
        try {
            const response = await makeApiRequest({ url: "landing-page", method: "GET" });
            const rows = getArray(getPayload(response), ["sections", "items", "data"]);
            setSections((rows.length ? rows : defaultSections).sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)));
        } catch (error) {
            console.error("Landing sections fetch error:", error);
            setSections(defaultSections);
            toast.error(error?.response?.data?.message || "Unable to load homepage sections. Showing default sections.");
        } finally { setLoading(false); }
    }, []);

    useEffect(() => { fetchSections(); }, [fetchSections]);

    const moveSection = (index, direction) => {
        setSections((prev) => {
            const next = [...prev];
            const target = index + direction;
            if (target < 0 || target >= next.length) return prev;
            [next[index], next[target]] = [next[target], next[index]];
            return next.map((item, i) => ({ ...item, displayOrder: i + 1 }));
        });
    };

    const saveSections = async () => {
        setSaving(true);
        try {
            const response = await makeApiRequest({ url: "landing-page", method: "PUT", data: { sections } });
            toast.success(getPayload(response)?.message || "Homepage sections saved successfully");
            await fetchSections();
        } catch (error) {
            console.error("Save landing sections error:", error);
            toast.error(error?.response?.data?.message || "Unable to save homepage sections");
        } finally { setSaving(false); }
    };

    const updateSection = (key, value) => setSections((prev) => prev.map((item) => item.sectionKey === editing.sectionKey ? { ...item, [key]: value } : item));

    return <div>
        <PageHeader title="Landing Page Builder" description="Manage homepage sections, edit their content and change display order." action={<button type="button" onClick={fetchSections} disabled={loading} className={btnOutline}><FaSyncAlt className={loading ? "animate-spin" : ""} /> Refresh</button>} />
        <div className="mb-4 rounded-2xl border border-[#ebe3d9] bg-white p-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold text-[#2f2822]">Homepage Sections</h3><p className="text-xs text-[#75695f]">Use the arrows to change the order shown on the website.</p></div><button type="button" onClick={saveSections} disabled={saving || loading} className={btnPrimary}><FaSave />{saving ? "Saving..." : "Save Order & Changes"}</button></div>
            <div className="space-y-3">{sections.map((section, index) => <div key={section.sectionKey || section._id} className="flex flex-wrap items-center gap-3 rounded-xl border border-[#ebe3d9] p-4"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f0e5d3] font-bold text-[#6f533b]">{index + 1}</div><div className="min-w-[160px] flex-1"><p className="font-bold text-[#2f2822]">{section.title}</p><p className="text-xs text-[#75695f]">{readableLabel(section.sectionKey)}</p></div><label className="flex items-center gap-2 text-xs font-semibold text-[#5a432f]"><input type="checkbox" checked={!!section.enabled} onChange={(e) => setSections((prev) => prev.map((item) => item.sectionKey === section.sectionKey ? { ...item, enabled: e.target.checked } : item))} /> Enabled</label><button type="button" title="Edit section" onClick={() => setEditing(section)} className="rounded-lg border border-[#ebe3d9] p-2 text-[#6f533b]"><FaEdit /></button><button type="button" title="Move up" disabled={index === 0} onClick={() => moveSection(index, -1)} className="rounded-lg border border-[#ebe3d9] p-2 text-[#6f533b] disabled:opacity-30"><FaArrowUp /></button><button type="button" title="Move down" disabled={index === sections.length - 1} onClick={() => moveSection(index, 1)} className="rounded-lg border border-[#ebe3d9] p-2 text-[#6f533b] disabled:opacity-30"><FaArrowDown /></button></div>)}</div>
        </div>
        {editing && <div className="fixed inset-0 z-[1050] flex items-center justify-center bg-[#2f2822]/45 p-4" onMouseDown={(e) => e.target === e.currentTarget && setEditing(null)}><div className="w-full max-w-xl rounded-2xl bg-white"><div className="flex items-center justify-between rounded-t-2xl bg-[#5a432f] px-6 py-4"><h3 className="font-bold text-white">Edit {editing.title}</h3><button type="button" onClick={() => setEditing(null)} className="text-xl text-white">×</button></div><div className="max-h-[70vh] space-y-4 overflow-y-auto p-6">{["title", "subtitle", "description", "image", "mobileImage", "buttonText", "link"].map((field) => <div key={field}><label className={labelCls}>{field.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase())}</label><input className={inputCls} value={editing[field] || ""} onChange={(e) => { const value = e.target.value; setEditing((prev) => ({ ...prev, [field]: value })); updateSection(field, value); }} placeholder={field.toLowerCase().includes("image") ? "Image URL" : ""} /></div>)}</div><div className="flex justify-end gap-2 border-t border-[#ebe3d9] px-6 py-4"><button type="button" className={btnOutline} onClick={() => setEditing(null)}>Close</button><button type="button" className={btnPrimary} onClick={() => setEditing(null)}>Done</button></div></div></div>}
    </div>;
};
export default LandingPageBuilder;
