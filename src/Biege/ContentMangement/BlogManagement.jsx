import React, { useCallback, useEffect, useState } from "react";
import DataTable from "react-data-table-component";
import { toast } from "react-toastify";
import { FaPlus, FaSyncAlt, FaEdit, FaTrash } from "react-icons/fa";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { btnPrimary, btnOutline, actBase, inputCls, labelCls, getPayload, fetchAllCmsRecords, statusBadge, dateTime, CmsModal, PageHeader, TableCard, theme } from "./cmsStyles";

const emptyForm = { title: "", slug: "", coverImage: "", excerpt: "", content: "", tags: "", author: "Beige Beauty Team", seoTitle: "", seoDescription: "", seoKeywords: "", status: "DRAFT", publishAt: "" };
const tableCustomStyles = { headRow: { style: { backgroundColor: theme.headBg, minHeight: "50px" } }, headCells: { style: { fontSize: "12px", fontWeight: "700", color: theme.headText, textTransform: "uppercase" } }, rows: { style: { minHeight: "72px", fontSize: "13px", color: theme.navy } }, pagination: { style: { borderTop: `1px solid ${theme.border}` } } };

const BlogManagement = () => {
    const [blogs, setBlogs] = useState([]); const [loading, setLoading] = useState(false); const [saving, setSaving] = useState(false); const [showModal, setShowModal] = useState(false); const [editing, setEditing] = useState(null); const [form, setForm] = useState(emptyForm); const [search, setSearch] = useState("");
    const fetchBlogs = useCallback(async () => { setLoading(true); try { const url = `get-blogs${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ""}`; setBlogs(await fetchAllCmsRecords(url, makeApiRequest, ["blogs", "items", "data"])); } catch (error) { console.error("Blog fetch error:", error); toast.error(error?.response?.data?.message || "Unable to load blogs"); } finally { setLoading(false); } }, [search]);
    useEffect(() => { fetchBlogs(); }, [fetchBlogs]);
    const updateForm = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
    const openCreate = () => { setEditing(null); setForm({ ...emptyForm }); setShowModal(true); };
    const openEdit = (row) => { setEditing(row); setForm({ ...emptyForm, ...row, tags: Array.isArray(row.tags) ? row.tags.join(", ") : row.tags || "", seoKeywords: Array.isArray(row.seoKeywords) ? row.seoKeywords.join(", ") : row.seoKeywords || "", publishAt: row.publishAt ? String(row.publishAt).slice(0, 16) : "" }); setShowModal(true); };
    const handleSave = async (e) => { e.preventDefault(); setSaving(true); const data = { ...form, tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean), seoKeywords: form.seoKeywords.split(",").map((keyword) => keyword.trim()).filter(Boolean) }; try { const response = await makeApiRequest({ url: editing ? `update-blog/${editing._id}` : "create-blog", method: editing ? "PUT" : "POST", data }); toast.success(getPayload(response)?.message || `Blog ${editing ? "updated" : "created"} successfully`); setShowModal(false); await fetchBlogs(); } catch (error) { console.error("Blog save error:", error); toast.error(error?.response?.data?.message || "Unable to save blog"); } finally { setSaving(false); } };
    const handleDelete = async (row) => { if (!window.confirm(`Delete blog "${row.title}"?`)) return; try { const response = await makeApiRequest({ url: `delete-blog/${row._id}`, method: "DELETE" }); toast.success(getPayload(response)?.message || "Blog deleted successfully"); await fetchBlogs(); } catch (error) { toast.error(error?.response?.data?.message || "Unable to delete blog"); } };
    const columns = [
        { name: "Blog", selector: (row) => row.title || "", sortable: true, minWidth: "230px", cell: (row) => <div className="flex items-center gap-3"><img src={row.coverImage || "https://placehold.co/64x48?text=Blog"} alt="" className="h-12 w-16 rounded-lg border border-[#e9ebf3] object-cover" /><div><p className="font-bold text-[#6f533b]">{row.title}</p><p className="text-[11px] text-[#7f8ba5]">/{row.slug}</p></div></div> },
        { name: "Author", selector: (row) => row.author || "—", sortable: true },
        { name: "Tags", minWidth: "160px", cell: (row) => <span className="text-xs text-[#5a432f]">{Array.isArray(row.tags) ? row.tags.join(", ") : row.tags || "—"}</span> },
        { name: "Status", cell: (row) => statusBadge(row.status) },
        { name: "Published / Scheduled", selector: (row) => row.publishedAt || row.publishAt || row.updatedAt || "", cell: (row) => <span className="text-xs text-[#7f8ba5]">{dateTime(row.publishedAt || row.publishAt || row.updatedAt)}</span> },
        { name: "Actions", minWidth: "145px", cell: (row) => <div className="flex gap-1.5"><button type="button" onClick={() => openEdit(row)} className={`${actBase} bg-[#f0e5d3] text-[#6f533b]`}><FaEdit /> Edit</button><button type="button" onClick={() => handleDelete(row)} className={`${actBase} bg-[#fdeaea] text-[#d64550]`}><FaTrash /></button></div> },
    ];
    return <div>
        <PageHeader title="Blog Management" description="Create skincare articles, manage SEO details and schedule publishing." action={<div className="flex gap-2"><button type="button" onClick={fetchBlogs} className={btnOutline} disabled={loading}><FaSyncAlt className={loading ? "animate-spin" : ""} /> Refresh</button><button type="button" onClick={openCreate} className={btnPrimary}><FaPlus /> Add Blog</button></div>} />
        <div className="mb-4 rounded-2xl border border-[#e9ebf3] bg-white p-5"><label className={labelCls}>Search Blogs</label><input className={`${inputCls} max-w-md`} placeholder="Search title, author or tag..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <TableCard title="Blog Articles" description="Manage drafts, published articles and scheduled posts." count={blogs.length}><DataTable columns={columns} data={blogs} customStyles={tableCustomStyles} progressPending={loading} pagination paginationPerPage={10} paginationRowsPerPageOptions={[10, 20, 50]} highlightOnHover responsive persistTableHead noDataComponent={<div className="p-10 text-[#7f8ba5]">No blog articles found</div>} /></TableCard>
        {showModal && <CmsModal title={editing ? "Edit Blog" : "Create Blog"} size="max-w-4xl" onClose={() => setShowModal(false)} footer={<><button type="button" className={btnOutline} onClick={() => setShowModal(false)}>Cancel</button><button type="submit" form="blog-form" className={btnPrimary} disabled={saving}>{saving ? "Saving..." : "Save Blog"}</button></>}>
            <form id="blog-form" onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div><label className={labelCls}>Blog Title *</label><input className={inputCls} value={form.title} onChange={(e) => updateForm("title", e.target.value)} required /></div>
                <div><label className={labelCls}>URL Slug *</label><input className={inputCls} value={form.slug} onChange={(e) => updateForm("slug", e.target.value)} required placeholder="healthy-glowing-skin-tips" /></div>
                <div className="sm:col-span-2"><label className={labelCls}>Cover Image URL</label><input className={inputCls} value={form.coverImage} onChange={(e) => updateForm("coverImage", e.target.value)} placeholder="Cloudinary image URL" /></div>
                <div><label className={labelCls}>Author</label><input className={inputCls} value={form.author} onChange={(e) => updateForm("author", e.target.value)} /></div>
                <div><label className={labelCls}>Tags (comma separated)</label><input className={inputCls} value={form.tags} onChange={(e) => updateForm("tags", e.target.value)} placeholder="Skincare, Beauty, Tips" /></div>
                <div className="sm:col-span-2"><label className={labelCls}>Excerpt</label><textarea className={inputCls} rows={2} value={form.excerpt} onChange={(e) => updateForm("excerpt", e.target.value)} /></div>
                <div className="sm:col-span-2"><label className={labelCls}>Article Content *</label><textarea className={inputCls} rows={10} value={form.content} onChange={(e) => updateForm("content", e.target.value)} required placeholder="Write your blog content here..." /><p className="mt-1 text-[11px] text-[#7f8ba5]">This starter uses a textarea. Connect a rich-text editor such as React Quill or TipTap if you need formatted headings, images and links.</p></div>
                <div><label className={labelCls}>SEO Title</label><input className={inputCls} value={form.seoTitle} onChange={(e) => updateForm("seoTitle", e.target.value)} /></div>
                <div><label className={labelCls}>SEO Description</label><textarea className={inputCls} rows={2} value={form.seoDescription} onChange={(e) => updateForm("seoDescription", e.target.value)} /></div>
                <div className="sm:col-span-2"><label className={labelCls}>SEO Keywords (comma separated)</label><input className={inputCls} value={form.seoKeywords} onChange={(e) => updateForm("seoKeywords", e.target.value)} /></div>
                <div><label className={labelCls}>Publishing Status</label><select className={inputCls} value={form.status} onChange={(e) => updateForm("status", e.target.value)}><option value="DRAFT">Draft</option><option value="PUBLISHED">Publish</option><option value="SCHEDULED">Schedule</option></select></div>
                {form.status === "SCHEDULED" && <div><label className={labelCls}>Publish Date & Time *</label><input type="datetime-local" className={inputCls} value={form.publishAt} onChange={(e) => updateForm("publishAt", e.target.value)} required /></div>}
            </form>
        </CmsModal>}
    </div>;
};
export default BlogManagement;
