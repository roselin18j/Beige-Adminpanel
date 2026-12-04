import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaSyncAlt, FaSave, FaArrowUp, FaArrowDown, FaEdit } from "react-icons/fa";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { btnPrimary, btnOutline, inputCls, labelCls, getPayload, getArray, PageHeader } from "./cmsStyles";

const defaultSections = [
    { sectionKey: "HERO", title: "Hero Banner", enabled: true, displayOrder: 1, content: { heading: "Discover Your Perfect Skin", description: "Your beauty journey starts here." } },
    { sectionKey: "COLLECTIONS", title: "Collections", enabled: true, displayOrder: 2, content: { heading: "Shop by Collection" } },
    { sectionKey: "SKINAI", title: "SkinAI Promo", enabled: true, displayOrder: 3, content: { heading: "Understand Your Skin" } },
    { sectionKey: "LOOKAI", title: "LookAI Promo", enabled: true, displayOrder: 4, content: { heading: "Find Your Perfect Look" } },
    { sectionKey: "BESTSELLERS", title: "Bestsellers", enabled: true, displayOrder: 5, content: { heading: "Our Bestsellers" } },
    { sectionKey: "TESTIMONIALS", title: "Testimonials", enabled: true, displayOrder: 6, content: { heading: "What Customers Say" } },
    { sectionKey: "BLOG", title: "Blog", enabled: true, displayOrder: 7, content: { heading: "From Our Beauty Journal" } },
];

const LandingPageBuilder = () => {
    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editing, setEditing] = useState(null);

    const fetchSections = useCallback(async () => {
        setLoading(true);
        try {
            const response = await makeApiRequest({ url: "content/landing-page", method: "GET" });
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
            const response = await makeApiRequest({ url: "content/landing-page", method: "PUT", data: { sections } });
            toast.success(getPayload(response)?.message || "Homepage sections saved successfully");
            await fetchSections();
        } catch (error) {
            console.error("Save landing sections error:", error);
            toast.error(error?.response?.data?.message || "Unable to save homepage sections");
        } finally { setSaving(false); }
    };

    const updateSection = (key, value) => setSections((prev) => prev.map((item) => item.sectionKey === editing.sectionKey ? { ...item, content: { ...item.content, [key]: value } } : item));

    return <div>
        <PageHeader title="Landing Page Builder" description="Manage homepage sections, edit their content and change display order." action={<button type="button" onClick={fetchSections} disabled={loading} className={btnOutline}><FaSyncAlt className={loading ? "animate-spin" : ""} /> Refresh</button>} />
        <div className="mb-4 rounded-2xl border border-[#e9ebf3] bg-white p-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold text-[#1f2a4a]">Homepage Sections</h3><p className="text-xs text-[#7f8ba5]">Use the arrows to change the order shown on the website.</p></div><button type="button" onClick={saveSections} disabled={saving || loading} className={btnPrimary}><FaSave />{saving ? "Saving..." : "Save Order & Changes"}</button></div>
            <div className="space-y-3">{sections.map((section, index) => <div key={section.sectionKey || section._id} className="flex flex-wrap items-center gap-3 rounded-xl border border-[#e9ebf3] p-4"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f0e5d3] font-bold text-[#6f533b]">{index + 1}</div><div className="min-w-[160px] flex-1"><p className="font-bold text-[#1f2a4a]">{section.title}</p><p className="text-xs text-[#7f8ba5]">{section.sectionKey}</p></div><label className="flex items-center gap-2 text-xs font-semibold text-[#5a432f]"><input type="checkbox" checked={!!section.enabled} onChange={(e) => setSections((prev) => prev.map((item) => item.sectionKey === section.sectionKey ? { ...item, enabled: e.target.checked } : item))} /> Enabled</label><button type="button" title="Edit section" onClick={() => setEditing(section)} className="rounded-lg border border-[#e9ebf3] p-2 text-[#6f533b]"><FaEdit /></button><button type="button" title="Move up" disabled={index === 0} onClick={() => moveSection(index, -1)} className="rounded-lg border border-[#e9ebf3] p-2 text-[#6f533b] disabled:opacity-30"><FaArrowUp /></button><button type="button" title="Move down" disabled={index === sections.length - 1} onClick={() => moveSection(index, 1)} className="rounded-lg border border-[#e9ebf3] p-2 text-[#6f533b] disabled:opacity-30"><FaArrowDown /></button></div>)}</div>
        </div>
        {editing && <div className="fixed inset-0 z-[1050] flex items-center justify-center bg-[#1f2a4a]/45 p-4" onMouseDown={(e) => e.target === e.currentTarget && setEditing(null)}><div className="w-full max-w-xl rounded-2xl bg-white"><div className="flex items-center justify-between rounded-t-2xl bg-[#5a432f] px-6 py-4"><h3 className="font-bold text-white">Edit {editing.title}</h3><button type="button" onClick={() => setEditing(null)} className="text-xl text-white">×</button></div><div className="space-y-4 p-6">{["heading", "description", "buttonText", "buttonLink"].map((field) => <div key={field}><label className={labelCls}>{field.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase())}</label><input className={inputCls} value={editing.content?.[field] || ""} onChange={(e) => { const value = e.target.value; setEditing((prev) => ({ ...prev, content: { ...prev.content, [field]: value } })); setSections((prev) => prev.map((item) => item.sectionKey === editing.sectionKey ? { ...item, content: { ...item.content, [field]: value } } : item)); }} /></div>)}</div><div className="flex justify-end gap-2 border-t border-[#e9ebf3] px-6 py-4"><button type="button" className={btnOutline} onClick={() => setEditing(null)}>Close</button><button type="button" className={btnPrimary} onClick={() => setEditing(null)}>Done</button></div></div></div>}
    </div>;
};
export default LandingPageBuilder;
