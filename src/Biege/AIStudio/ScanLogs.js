import ScanPhoto from "./ScanPhoto";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { saveAs } from "file-saver";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import useRecordQuery from "../useRecordQuery";

const endpoint = "api/admin/v1/ai";
const emptyFilters = { mode: "", from: "", to: "", feedback: "", converted: "", flagged: "", model: "", qualityMin: "", qualityMax: "", confidenceMin: "", confidenceMax: "" };
const reviews = { NEW: "New", REVIEWED: "Reviewed", ACTION_TAKEN: "Action taken", NO_ACTION: "No action" };
const causes = {
  POOR_LIGHTING: "Poor lighting", MAKEUP_ON: "Makeup on", WRONG_SKIN_TYPE: "Wrong skin type",
  WRONG_CONCERN: "Wrong concern", WRONG_SHADE: "Wrong shade", POOR_PRODUCT_MATCH: "Poor product match",
  RULE_MISSING: "Rule missing", OTHER: "Other",
};
const feedbackLabels = { ACCURATE: "Accurate", INACCURATE: "Inaccurate", SAFETY_CONCERN: "Safety concern" };
const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

function request(method, path, data) {
  return makeApiRequest({ method, url: endpoint + "/" + path, data });
}

function message(error, fallback) {
  return error.response?.data?.message || fallback;
}

function Availability({ canManage }) {
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    request("GET", "settings/kill-switch")
      .then((result) => { if (active) setSettings(result.settings); })
      .catch((error) => { if (active) setNotice(message(error, "Unable to load module availability.")); });
    return () => { active = false; };
  }, [reload]);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    try {
      const result = await request("PATCH", "settings/kill-switch", settings);
      setSettings(result.settings);
      setNotice(result.auditRecorded ? "Module availability saved." : "Availability saved. Audit logging failed.");
    } catch (error) {
      setNotice(message(error, "Unable to save module availability."));
    } finally {
      setSaving(false);
    }
  }

  return <form className="card card-body mb-4" onSubmit={save}>
    <h2 className="h5">Storefront availability</h2>
    {settings && <fieldset disabled={saving || !canManage}>
      {[["skinEnabled", "Enable SkinAI"], ["lookEnabled", "Enable LookAI"]].map(([key, label]) => (
        <label key={key} className="form-check">
          <input type="checkbox" className="form-check-input" checked={settings[key]}
            onChange={(event) => setSettings({ ...settings, [key]: event.target.checked })} />
          {label}
        </label>
      ))}
      {canManage && <button className="btn btn-dark mt-2" disabled={saving}>Save availability</button>}
    </fieldset>}
    {notice && <div className="mt-2" role="status">
      {notice} <button type="button" className="btn btn-link btn-sm" onClick={() => setReload((value) => value + 1)}>Reload availability</button>
    </div>}
  </form>;
}

function RecordLink({ id, label, path, parameter, allowed }) {
  return id && allowed
    ? <Link to={`${path}?${new URLSearchParams({ [parameter]: id })}`}>{label}</Link>
    : label;
}

function ScanDetail({ scan, canEdit, recordAccess, staff = [], onReviewed, onFlagged, onClose }) {
  const [review, setReview] = useState({
    reviewStatus: scan.feedback?.reviewStatus || "NEW",
    cause: scan.feedback?.cause || "",
    reviewNotes: scan.feedback?.reviewNotes || "",
    assignee: scan.feedback?.assignee || "",
  });
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    try {
      const result = await request("PATCH", "feedback/" + scan._id, { ...review, assignee: review.assignee || null });
      setNotice(result.auditRecorded ? "Feedback review saved." : "Review saved. Audit logging failed.");
      onReviewed(result.feedback);
    } catch (error) {
      setNotice(message(error, "Unable to save feedback review."));
    } finally {
      setSaving(false);
    }
  }

  async function updateFlag() {
    setSaving(true);
    setNotice("");
    try {
      const result = await request("PATCH", "scans/" + scan._id + "/flag", { flagged: !scan.flaggedAt });
      setNotice(result.auditRecorded ? "Scan flag saved." : "Scan flag saved. Audit logging failed.");
      onFlagged(result.flaggedAt);
    } catch (error) {
      setNotice(message(error, "Unable to update the scan flag."));
    } finally {
      setSaving(false);
    }
  }

  const needsReview = scan.flaggedAt || ["INACCURATE", "SAFETY_CONCERN"].includes(scan.feedback?.assessment);

  return <section className="card card-body mt-3" aria-label="Scan details">
    <div className="d-flex justify-content-between align-items-start gap-3">
      <h2 className="h5">Scan details</h2>
      <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onClose}>Close details</button>
    </div>
    <dl className="row mb-2">
      <dt className="col-sm-4">Scan ID</dt><dd className="col-sm-8">{scan._id}</dd>
      <dt className="col-sm-4">Customer ID</dt><dd className="col-sm-8">
        <RecordLink id={scan.userId} label={scan.userId || "Anonymous"}
          path="/customers" parameter="customerId" allowed={recordAccess.customer} />
      </dd>
      <dt className="col-sm-4">Model</dt><dd className="col-sm-8">{scan.model || "Unavailable"}</dd>
      <dt className="col-sm-4">Capture quality</dt>
      <dd className="col-sm-8">{scan.captureQuality == null ? "Unavailable" : scan.captureQuality.toFixed(2)}</dd>
      <dt className="col-sm-4">Captured angles</dt>
      <dd className="col-sm-8">{scan.capturedAngles?.join(", ") || "Unavailable"}</dd>
      <dt className="col-sm-4">Processing time</dt>
      <dd className="col-sm-8">{scan.processingMs == null ? "Unavailable" : (scan.processingMs / 1000).toFixed(2) + " s"}</dd>
      <dt className="col-sm-4">Device</dt>
      <dd className="col-sm-8">{scan.client ? [scan.client.device, scan.client.os, scan.client.browser].join(" · ") : "Unavailable"}</dd>
      <dt className="col-sm-4">Paid orders</dt>
      <dd className="col-sm-8">{scan.paidOrders?.length ? <ul className="list-unstyled mb-0">
        {scan.paidOrders.map(({ _id, orderId }) => <li key={_id || orderId}>
          <RecordLink id={_id} label={orderId || _id} path="/orderslist" parameter="orderId" allowed={recordAccess.order} />
        </li>)}
      </ul> : "None"}</dd>
      <dt className="col-sm-4">Returns</dt>
      <dd className="col-sm-8">{scan.returns?.length ? <ul className="list-unstyled mb-0">
        {scan.returns.map(({ _id, returnId, status }) => <li key={_id || returnId}>
          <RecordLink id={_id} label={returnId || _id} path="/returns-refunds" parameter="returnId" allowed={recordAccess.return} />
          {status && ` (${String(status).toLowerCase().replaceAll("_", " ")})`}
        </li>)}
      </ul> : "None"}</dd>
    </dl>
    {canEdit && scan.hasPhoto && <ScanPhoto key={scan._id} path={`scans/${scan._id}/image`} />}
    <RecommendationTable scan={scan} />
    {[
      ["Analysis result", scan.analysis || scan.makeup],
      ["Questionnaire answers", scan.answers],
      ["Recommended products (raw)", scan.recommendedProducts],
    ].filter(([, value]) => value).map(([label, value]) => (
      <details className="mb-2" key={label}>
        <summary>{label}</summary>
        <pre className="bg-light border p-2 overflow-auto" style={{ maxHeight: 330 }}>{JSON.stringify(value, null, 2)}</pre>
      </details>
    ))}
    {canEdit && <div>
      <button type="button" className="btn btn-outline-dark btn-sm mb-2" disabled={saving} onClick={updateFlag}>
        {scan.flaggedAt ? "Remove staff flag" : "Flag for review"}
      </button>
    </div>}
    {(scan.feedback?.assessment || needsReview) && <div className="border-top mt-2 pt-3">
      <h3 className="h6">Customer feedback</h3>
      <p>{feedbackLabels[scan.feedback?.assessment] || "No customer feedback"}
        {scan.feedback?.part && " · " + scan.feedback.part.replaceAll("_", " ").toLowerCase()}</p>
      {scan.feedback?.comment && <p>{scan.feedback.comment}</p>}
      {needsReview && <form onSubmit={save}>
        <fieldset disabled={saving || !canEdit}>
          <div className="row g-2">
            <Filter label="Review status" value={review.reviewStatus} options={reviews}
              onChange={(value) => setReview({ ...review, reviewStatus: value })} />
            <Filter label="Cause" value={review.cause} options={{ "": "Select cause", ...causes }}
              onChange={(value) => setReview({ ...review, cause: value })} />
            <Filter label="Assigned to" value={review.assignee}
              options={{ "": "Unassigned", ...Object.fromEntries(staff.map(({ id, name }) => [id, name])) }}
              onChange={(value) => setReview({ ...review, assignee: value })} />
          </div>
          <label className="d-block mt-2">Review notes
            <textarea className="form-control" maxLength={1000} value={review.reviewNotes}
              onChange={(event) => setReview({ ...review, reviewNotes: event.target.value })} />
          </label>
          {canEdit && <button className="btn btn-dark mt-2">Save review</button>}
        </fieldset>
      </form>}
    </div>}
    {notice && <p role="status" className="mt-2">{notice}</p>}
  </section>;
}

// LOG-07: each recommended product with its reason and ΔE, and products removed by safety rules.
function RecommendationTable({ scan }) {
  const recommended = (scan.recommendedProducts || []).filter(({ productname, name }) => productname || name);
  const removed = scan.excluded || [];
  if (!recommended.length && !removed.length) return null;
  return <div className="mb-3">
    {recommended.length > 0 && <>
      <h3 className="h6">Recommendations</h3>
      <table className="table table-sm">
        <thead><tr><th>Product</th><th>Shade</th><th>ΔE</th><th>Reason</th><th>Safety notes</th></tr></thead>
        <tbody>{recommended.map((product, index) => <tr key={String(product._id) + index}>
          <td>{product.productname || product.name}</td>
          <td>{product.label || "—"}</td>
          <td>{Number.isFinite(product.deltaE) ? product.deltaE.toFixed(1) : "—"}</td>
          <td>{product.reason || "—"}</td>
          <td>{product.safetyNotes?.join(" ") || "—"}</td>
        </tr>)}</tbody>
      </table>
    </>}
    {removed.length > 0 && <>
      <h3 className="h6">Removed by safety rules</h3>
      <table className="table table-sm">
        <thead><tr><th>Product</th><th>Rule and reason</th></tr></thead>
        <tbody>{removed.map(({ productId, name, reasons }) => <tr key={productId}>
          <td>{name || productId}</td><td>{(reasons || []).join("; ")}</td>
        </tr>)}</tbody>
      </table>
    </>}
  </div>;
}

function Filter({ label, value, options, type = "text", min, max, step, onChange }) {
  return <label className="col-sm-6 col-lg-4">
    {label}
    {options
      ? <select className="form-select" value={value} onChange={(event) => onChange(event.target.value)}>
        {Object.entries(options).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
      : <input className="form-control" type={type} min={min} max={max} step={step} value={value} onChange={(event) => onChange(event.target.value)} />}
  </label>;
}

function scanParams(filters, queue) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value && (!queue || key !== "feedback")) params.set(key, value);
  });
  return params;
}

export default function ScanLogs({ canEdit, canManage, canExport, recordAccess = {} }) {
  const [queue, setQueue] = useState(false);
  const [filters, setFilters] = useState(emptyFilters);
  const [query, setQuery] = useState({ filters: emptyFilters, page: 1 });
  const [scans, setScans] = useState(null);
  const [selectedId, selectScan, navigationKey] = useRecordQuery("scanId");
  const [detail, setDetail] = useState(null);
  const [listError, setListError] = useState("");
  const [detailError, setDetailError] = useState("");
  const [exportError, setExportError] = useState("");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;
    const params = scanParams(query.filters, queue);
    params.set("page", query.page);
    request("GET", (queue ? "feedback?" : "scans?") + params)
      .then((result) => { if (active) setScans(result); })
      .catch((error) => { if (active) setListError(message(error, "Unable to load scans.")); });
    return () => { active = false; };
  }, [query, queue]);

  useEffect(() => {
    setDetail(null);
    setDetailError("");
    if (!selectedId) return;
    let active = true;
    request("GET", "scans/" + encodeURIComponent(selectedId))
      .then((result) => { if (active) setDetail(result.scan); })
      .catch((error) => { if (active) setDetailError(message(error, "Unable to load scan details.")); });
    return () => { active = false; };
  }, [selectedId, navigationKey]);

  function changeQuery(page, currentFilters = query.filters) {
    setListError("");
    setScans(null);
    setQuery({ filters: currentFilters, page });
  }

  async function exportScans() {
    setExporting(true);
    setExportError("");
    try {
      const params = scanParams(query.filters, queue);
      if (queue) params.set("queue", "true");
      const csv = await request("GET", "scans/export?" + params);
      saveAs(new Blob([csv], { type: "text/csv;charset=utf-8" }), "ai-scans.csv");
    } catch (error) {
      setExportError(message(error, "Unable to export scans."));
    } finally {
      setExporting(false);
    }
  }

  function updateDetail(changes) {
    setDetail((current) => ({ ...current, ...changes }));
    setScans((current) => current && ({
      ...current, scans: current.scans.map((scan) => scan._id === selectedId ? { ...scan, ...changes } : scan),
    }));
  }

  const setFilter = (key) => (value) => setFilters({ ...filters, [key]: value });
  return <main className="container-fluid py-3">
    <h1 className="h3 mb-3">AI scan logs and feedback</h1>
    <Availability canManage={canManage} />
    <div className="btn-group mb-3" aria-label="Scan view">
      {[false, true].map((showQueue) => (
        <button key={String(showQueue)} type="button" aria-pressed={queue === showQueue}
          className={"btn " + (queue === showQueue ? "btn-dark" : "btn-outline-dark")}
          onClick={() => { setQueue(showQueue); changeQuery(1); selectScan(null); }}>
          {showQueue ? "Feedback queue" : "All scans"}
        </button>
      ))}
    </div>
    <form className="mb-3" onSubmit={(event) => { event.preventDefault(); changeQuery(1, filters); }}>
      <div className="row g-2">
        <Filter label="Module" value={filters.mode} options={{ "": "All", skin: "SkinAI", makeup: "LookAI" }} onChange={setFilter("mode")} />
        <Filter label="From (UTC)" type="date" value={filters.from} onChange={setFilter("from")} />
        <Filter label="To (UTC)" type="date" value={filters.to} onChange={setFilter("to")} />
        {!queue && <Filter label="Feedback" value={filters.feedback}
          options={{ "": "All", positive: "Positive", negative: "Negative", none: "None" }} onChange={setFilter("feedback")} />}
        <Filter label="Purchased" value={filters.converted} options={{ "": "All", yes: "Yes", no: "No" }} onChange={setFilter("converted")} />
        <Filter label="Flagged" value={filters.flagged} options={{ "": "All", yes: "Yes", no: "No" }} onChange={setFilter("flagged")} />
        <Filter label="Minimum capture quality" type="number" min={0} max={1} step={0.01}
          value={filters.qualityMin} onChange={setFilter("qualityMin")} />
        <Filter label="Maximum capture quality" type="number" min={0} max={1} step={0.01}
          value={filters.qualityMax} onChange={setFilter("qualityMax")} />
        <Filter label="Minimum confidence" type="number" min={0} max={1} step={0.01}
          value={filters.confidenceMin} onChange={setFilter("confidenceMin")} />
        <Filter label="Maximum confidence" type="number" min={0} max={1} step={0.01}
          value={filters.confidenceMax} onChange={setFilter("confidenceMax")} />
        <Filter label="Model" value={filters.model} onChange={setFilter("model")} />
      </div>
      <button className="btn btn-outline-dark mt-2">Apply filters</button>
      {canExport && <button type="button" className="btn btn-outline-dark ms-2 mt-2"
        onClick={exportScans} disabled={exporting || !scans?.total}>{exporting ? "Exporting…" : "Export filtered CSV"}</button>}
    </form>
    {exportError && <p role="alert" className="text-danger">{exportError}</p>}
    {listError && <p role="alert" className="text-danger">{listError}</p>}
    {!scans && !listError && <p role="status">Loading scans…</p>}
    {scans && <div className="table-responsive">
      <table className="table table-hover align-middle">
        <thead><tr>{["Scan", "Module", "Date", "Customer ID", "Top concerns or look", "Capture quality", "Confidence", "Products", "Cart", "Purchased", "Feedback"].map((label) =>
          <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{scans.scans.map((scan) => (
          <tr key={scan._id}>
            <td><button className="btn btn-link p-0" onClick={() => selectScan(scan._id)} aria-label={"View scan " + scan._id}>
              {scan._id.slice(-8)}</button></td>
            <td>{scan.mode === "skin" ? "SkinAI" : "LookAI"}</td>
            <td className="text-nowrap">{date.format(new Date(scan.createdAt))}</td>
            <td>{scan.userId || "Anonymous"}</td>
            <td>{scan.mode === "skin" ? (scan.summary?.topConcerns || []).map((key) => key.replaceAll("_", " ")).join(", ") || "—" : scan.recipeSlug || "—"}</td>
            <td>{scan.captureQuality == null ? "—" : scan.captureQuality.toFixed(2)}</td>
            <td>{scan.summary?.averageConfidence == null ? "—" : scan.summary.averageConfidence.toFixed(2)}</td>
            <td>{scan.recommendedCount}</td><td>{scan.firstCartAt || scan.paidOrders.length ? "Yes" : "No"}</td>
            <td>{scan.paidOrders.length ? "Yes" : "No"}</td>
            <td>{feedbackLabels[scan.feedback?.assessment] || (scan.flaggedAt ? "Staff flag" : "—")}{queue && " · " + reviews[scan.feedback?.reviewStatus || "NEW"]}
              {queue && scan.feedback?.assignee && " · " + (scans.staff?.find(({ id }) => id === scan.feedback.assignee)?.name || "Assigned")}</td>
          </tr>
        ))}</tbody>
      </table>
      {!scans.total && <p>No scans match these filters.</p>}
      {scans.total > 0 && <div className="d-flex align-items-center gap-3 mb-2">
        <button className="btn btn-outline-secondary btn-sm" disabled={query.page === 1} onClick={() => changeQuery(query.page - 1)}>Previous</button>
        <span>Page {query.page} of {Math.ceil(scans.total / 25)}</span>
        <button className="btn btn-outline-secondary btn-sm" disabled={query.page * 25 >= scans.total} onClick={() => changeQuery(query.page + 1)}>Next</button>
      </div>}
    </div>}
    {detailError && <p role="alert" className="text-danger">{detailError}</p>}
    {selectedId && !detail && !detailError && <p role="status">Loading scan details…</p>}
    {detail?._id === selectedId && <ScanDetail key={detail._id} scan={detail} canEdit={canEdit}
      recordAccess={recordAccess} staff={scans?.staff}
      onClose={() => selectScan(null)} onReviewed={(feedback) => updateDetail({ feedback })} onFlagged={(flaggedAt) => {
        updateDetail({ flaggedAt });
        if (queue || query.filters.flagged) changeQuery(query.page);
      }} />}
  </main>;
}
