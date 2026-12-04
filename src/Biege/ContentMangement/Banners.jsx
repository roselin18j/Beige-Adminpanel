import React, { useCallback, useEffect, useState } from "react";
import DataTable from "react-data-table-component";
import { toast } from "react-toastify";
import { FaPlus, FaSyncAlt, FaEdit, FaTrash, FaImage } from "react-icons/fa";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { btnPrimary, btnOutline, actBase, inputCls, labelCls, getPayload, getArray, statusBadge, dateTime, CmsModal, PageHeader, TableCard, theme } from "./cmsStyles";

const emptyForm = { title: "", desktopImage: "", mobileImage: "", link: "", startDate: "", endDate: "", displayOrder: 1, status: "ACTIVE" };
const tableCustomStyles = { headRow: { style: { backgroundColor: theme.headBg, minHeight: "50px" } }, headCells: { style: { fontSize: "12px", fontWeight: "700", color: theme.headText, textTransform: "uppercase" } }, rows: { style: { minHeight: "72px", fontSize: "13px", color: theme.navy } }, pagination: { style: { borderTop: `1px solid ${theme.border}` } } };

const Banners = () => {
    const [banners, setBanners] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(emptyForm);

    const fetchBanners = useCallback(async () => {
        setLoading(true);
        try {
            const response = await makeApiRequest({ url: "get-banners", method: "GET" });
            setBanners(getArray(getPayload(response), ["banners", "items", "data"]));
        } catch (error) { console.error("Banner fetch error:", error); toast.error(error?.response?.data?.message || "Unable to load banners"); }
        finally { setLoading(false); }
    }, []);
    useEffect(() => { fetchBanners(); }, [fetchBanners]);

    const openCreate = () => { setEditing(null); setForm({ ...emptyForm }); setShowModal(true); };
    const openEdit = (row) => { setEditing(row); setForm({ ...emptyForm, ...row, startDate: row.startDate ? String(row.startDate).slice(0, 10) : "", endDate: row.endDate ? String(row.endDate).slice(0, 10) : "" }); setShowModal(true); };
    const updateForm = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

    const handleSave = async (e) => {
        e.preventDefault(); setSaving(true);
        try {
            const response = await makeApiRequest({ url: editing ? `update-banner/${editing._id}` : "create-banner", method: editing ? "PUT" : "POST", data: form });
            toast.success(getPayload(response)?.message || `Banner ${editing ? "updated" : "created"} successfully`);
            setShowModal(false); await fetchBanners();
        } catch (error) { console.error("Banner save error:", error); toast.error(error?.response?.data?.message || "Unable to save banner"); }
        finally { setSaving(false); }
    };
    const handleDelete = async (row) => {
        if (!window.confirm(`Delete banner "${row.title}"?`)) return;
        try { const response = await makeApiRequest({ url: `delete-banner/${row._id}`, method: "DELETE" }); toast.success(getPayload(response)?.message || "Banner deleted successfully"); await fetchBanners(); }
        catch (error) { toast.error(error?.response?.data?.message || "Unable to delete banner"); }
    };

    const columns = [
        { name: "Banner", selector: (row) => row.title || "", sortable: true, minWidth: "190px", cell: (row) => <div className="flex items-center gap-3"><img src={row.desktopImage || row.desktopImageUrl || "https://placehold.co/64x44?text=Banner"} alt="" className="h-11 w-16 rounded-lg border border-[#e9ebf3] object-cover" /><div><p className="font-bold text-[#6f533b]">{row.title}</p><p className="text-[11px] text-[#7f8ba5]">Order: {row.displayOrder || 0}</p></div></div> },
        { name: "Link", selector: (row) => row.link || "—", minWidth: "180px", cell: (row) => <span className="max-w-[180px] truncate text-xs">{row.link || "—"}</span> },
        { name: "Schedule", minWidth: "190px", cell: (row) => <div className="text-xs text-[#7f8ba5]">{dateTime(row.startDate)} – {dateTime(row.endDate)}</div> },
        { name: "Status", cell: (row) => statusBadge(row.status) },
        { name: "Actions", minWidth: "150px", cell: (row) => <div className="flex gap-1.5"><button type="button" onClick={() => openEdit(row)} className={`${actBase} bg-[#f0e5d3] text-[#6f533b]`}><FaEdit /> Edit</button><button type="button" onClick={() => handleDelete(row)} className={`${actBase} bg-[#fdeaea] text-[#d64550]`}><FaTrash /></button></div> },
    ];

    return <div>
        <PageHeader title="Banner Management" description="Create promotional banners for desktop and mobile website visitors." action={<div className="flex gap-2"><button type="button" onClick={fetchBanners} className={btnOutline} disabled={loading}><FaSyncAlt className={loading ? "animate-spin" : ""} /> Refresh</button><button type="button" onClick={openCreate} className={btnPrimary}><FaPlus /> Add Banner</button></div>} />
        <TableCard title="Website Banners" description="Manage banner images, links, schedules and display order." count={banners.length}><DataTable columns={columns} data={banners} customStyles={tableCustomStyles} progressPending={loading} pagination paginationPerPage={10} paginationRowsPerPageOptions={[10, 20, 50]} highlightOnHover responsive persistTableHead noDataComponent={<div className="p-10 text-[#7f8ba5]">No banners found</div>} /></TableCard>
        {showModal && <CmsModal title={editing ? "Edit Banner" : "Add Banner"} onClose={() => setShowModal(false)} footer={<><button type="button" className={btnOutline} onClick={() => setShowModal(false)}>Cancel</button><button type="submit" form="banner-form" className={btnPrimary} disabled={saving}>{saving ? "Saving..." : "Save Banner"}</button></>}>
            <form id="banner-form" onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2"><label className={labelCls}>Banner Name *</label><input className={inputCls} value={form.title} onChange={(e) => updateForm("title", e.target.value)} required placeholder="Summer Skincare Sale" /></div>
                <div><label className={labelCls}>Desktop Image URL *</label><input className={inputCls} value={form.desktopImage} onChange={(e) => updateForm("desktopImage", e.target.value)} required placeholder="Cloudinary image URL" /></div>
                <div><label className={labelCls}>Mobile Image URL</label><input className={inputCls} value={form.mobileImage} onChange={(e) => updateForm("mobileImage", e.target.value)} placeholder="Cloudinary image URL" /></div>
                <div className="sm:col-span-2"><label className={labelCls}>Banner Link</label><input className={inputCls} value={form.link} onChange={(e) => updateForm("link", e.target.value)} placeholder="/collections/summer-care" /></div>
                <div><label className={labelCls}>Start Date *</label><input type="date" className={inputCls} value={form.startDate} onChange={(e) => updateForm("startDate", e.target.value)} required /></div>
                <div><label className={labelCls}>End Date *</label><input type="date" min={form.startDate || undefined} className={inputCls} value={form.endDate} onChange={(e) => updateForm("endDate", e.target.value)} required /></div>
                <div><label className={labelCls}>Display Order</label><input type="number" min="1" className={inputCls} value={form.displayOrder} onChange={(e) => updateForm("displayOrder", Number(e.target.value))} /></div>
                <label className="mt-7 flex items-center gap-2 text-sm font-semibold text-[#5a432f]"><input type="checkbox" checked={form.status === "ACTIVE"} onChange={(e) => updateForm("status", e.target.checked ? "ACTIVE" : "INACTIVE")} /> Active</label>
                <div className="sm:col-span-2 rounded-lg bg-[#fff9ef] p-3 text-xs text-[#7f8ba5]"><FaImage className="mr-1 inline" /> Add the image URLs from your existing Cloudinary upload flow. This form stores URLs; it does not upload local files.</div>
            </form>
        </CmsModal>}
    </div>;
};
export default Banners;
