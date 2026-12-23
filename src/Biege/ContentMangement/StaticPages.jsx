import React, { useCallback, useEffect, useState } from "react";
import DataTable from "react-data-table-component";
import { toast } from "react-toastify";
import { FaSyncAlt, FaEdit, FaTrash } from "react-icons/fa";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { btnPrimary, btnOutline, actBase, inputCls, labelCls, getPayload, fetchAllCmsRecords, statusBadge, CmsModal, PageHeader, TableCard, theme } from "./cmsStyles";

const pageTypes = ["ABOUT", "FAQ", "PRIVACY_POLICY", "TERMS", "SHIPPING", "RETURNS", "AI_DISCLAIMER"];
const emptyForm = { title: "", slug: "", pageType: "ABOUT", content: "", seoTitle: "", seoDescription: "", status: "PUBLISHED" };
const tableCustomStyles = { headRow: { style: { backgroundColor: theme.headBg, minHeight: "50px" } }, headCells: { style: { fontSize: "12px", fontWeight: "700", color: theme.headText, textTransform: "uppercase" } }, rows: { style: { minHeight: "72px", fontSize: "13px", color: theme.navy } }, pagination: { style: { borderTop: `1px solid ${theme.border}` } } };

const StaticPages = () => {
    const [pages, setPages] = useState([]); const [loading, setLoading] = useState(false); const [saving, setSaving] = useState(false); const [editing, setEditing] = useState(null); const [showModal, setShowModal] = useState(false); const [form, setForm] = useState(emptyForm);
    const fetchPages = useCallback(async () => { setLoading(true); try { setPages(await fetchAllCmsRecords("get-pages", makeApiRequest, ["pages", "items", "data"])); } catch (error) { console.error("Static pages fetch error:", error); toast.error(error?.response?.data?.message || "Unable to load static pages"); } finally { setLoading(false); } }, []);
    useEffect(() => { fetchPages(); }, [fetchPages]);
    const openEdit = (row) => { setEditing(row); setForm({ ...emptyForm, ...row }); setShowModal(true); };
    const updateForm = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
    const handleSave = async (e) => { e.preventDefault(); setSaving(true); try { const response = await makeApiRequest({ url: editing ? `update-page/${editing._id}` : "create-page", method: editing ? "PUT" : "POST", data: form }); toast.success(getPayload(response)?.message || "Page saved successfully"); setShowModal(false); await fetchPages(); } catch (error) { console.error("Static page save error:", error); toast.error(error?.response?.data?.message || "Unable to save page"); } finally { setSaving(false); } };
    const handleDelete = async (row) => { if (!window.confirm(`Delete page "${row.title}"?`)) return; try { const response = await makeApiRequest({ url: `delete-page/${row._id}`, method: "DELETE" }); toast.success(getPayload(response)?.message || "Page deleted successfully"); await fetchPages(); } catch (error) { toast.error(error?.response?.data?.message || "Unable to delete page"); } };
    const columns = [
        { name: "Page", selector: (row) => row.title || "", sortable: true, minWidth: "210px", cell: (row) => <div><p className="font-bold text-[#6f533b]">{row.title}</p><p className="text-[12px] text-[#75695f]">/{row.slug}</p></div> },
        { name: "Page Type", selector: (row) => row.pageType || "—", sortable: true, minWidth: "170px", cell: (row) => <span className="text-xs font-semibold text-[#5a432f]">{String(row.pageType || "—").replaceAll("_", " ")}</span> },
        { name: "Status", cell: (row) => statusBadge(row.status) },
        { name: "Actions", minWidth: "160px", cell: (row) => <div className="flex gap-1.5"><button type="button" onClick={() => openEdit(row)} className={`${actBase} bg-[#f0e5d3] text-[#6f533b]`}><FaEdit /> Edit Page</button><button type="button" onClick={() => handleDelete(row)} aria-label={`Delete ${row.title}`} className={`${actBase} bg-[#fdeaea] text-[#d64550]`}><FaTrash /></button></div> },
    ];
    return <div>
        <PageHeader title="Static Pages" description="Edit the informational pages displayed on the Beige website." action={<button type="button" onClick={fetchPages} disabled={loading} className={btnOutline}><FaSyncAlt className={loading ? "animate-spin" : ""} /> Refresh</button>} />
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{pageTypes.map((type) => { const page = pages.find((item) => item.pageType === type); return <button key={type} type="button" onClick={() => page ? openEdit(page) : (setEditing(null), setForm({ ...emptyForm, pageType: type, title: type.replaceAll("_", " "), slug: type.toLowerCase().replaceAll("_", "-") }), setShowModal(true))} className="rounded-xl border border-[#ebe3d9] bg-white p-4 text-left shadow-[0_4px_18px_rgba(60,45,32,0.04)] transition hover:border-[#6f533b]"><p className="text-sm font-bold text-[#6f533b]">{type.replaceAll("_", " ")}</p><p className="mt-1 text-xs text-[#75695f]">{page ? "Click to edit page" : "Not created yet — click to add"}</p></button>; })}</div>
        <TableCard title="Website Information Pages" description="About, FAQ, policies and other customer information." count={pages.length}><DataTable columns={columns} data={pages} customStyles={tableCustomStyles} progressPending={loading} pagination paginationPerPage={10} highlightOnHover responsive persistTableHead noDataComponent={<div className="p-10 text-[#75695f]">No static pages found</div>} /></TableCard>
        {showModal && <CmsModal title={editing ? "Edit Static Page" : "Create Static Page"} size="max-w-4xl" onClose={() => setShowModal(false)} footer={<><button type="button" className={btnOutline} onClick={() => setShowModal(false)}>Cancel</button><button type="submit" form="static-page-form" className={btnPrimary} disabled={saving}>{saving ? "Saving..." : "Save Page"}</button></>}>
            <form id="static-page-form" onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div><label htmlFor="staticpages-page-type" className={labelCls}>Page Type *</label><select id="staticpages-page-type" className={inputCls} value={form.pageType} onChange={(e) => updateForm("pageType", e.target.value)}>{pageTypes.map((type) => <option key={type} value={type}>{type.replaceAll("_", " ")}</option>)}</select></div>
                <div><label htmlFor="staticpages-page-title" className={labelCls}>Page Title *</label><input id="staticpages-page-title" className={inputCls} value={form.title} onChange={(e) => updateForm("title", e.target.value)} required /></div>
                <div><label htmlFor="staticpages-page-url-slug" className={labelCls}>Page URL Slug *</label><input id="staticpages-page-url-slug" className={inputCls} value={form.slug} onChange={(e) => updateForm("slug", e.target.value)} required /></div>
                <div><label htmlFor="staticpages-status" className={labelCls}>Status</label><select id="staticpages-status" className={inputCls} value={form.status} onChange={(e) => updateForm("status", e.target.value)}><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option></select></div>
                <div className="sm:col-span-2"><label htmlFor="staticpages-page-content" className={labelCls}>Page Content *</label><textarea id="staticpages-page-content" className={inputCls} rows={12} value={form.content} onChange={(e) => updateForm("content", e.target.value)} required placeholder="Enter page content..." /></div>
                <div><label htmlFor="staticpages-seo-title" className={labelCls}>SEO Title</label><input id="staticpages-seo-title" className={inputCls} value={form.seoTitle} onChange={(e) => updateForm("seoTitle", e.target.value)} /></div>
                <div><label htmlFor="staticpages-seo-description" className={labelCls}>SEO Description</label><textarea id="staticpages-seo-description" className={inputCls} rows={2} value={form.seoDescription} onChange={(e) => updateForm("seoDescription", e.target.value)} /></div>
            </form>
        </CmsModal>}
    </div>;
};
export default StaticPages;
