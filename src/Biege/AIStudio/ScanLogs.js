import ScanPhoto from "./ScanPhoto";
import { Fragment, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Offcanvas from "react-bootstrap/Offcanvas";
import { FiDownload, FiFlag } from "react-icons/fi";
import { saveAs } from "file-saver";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import useRecordQuery from "../useRecordQuery";
import { readableLabel } from "../labels";
import { Card, Choice, Empty, Field, Loading, Notice, Pill, SaveBar, SectionHead, Switch } from "./ui";

const endpoint = "api/admin/v1/ai";
const emptyFilters = { mode: "", from: "", to: "", feedback: "", converted: "", flagged: "", model: "", qualityMin: "", qualityMax: "", confidenceMin: "", confidenceMax: "" };
const reviews = { NEW: "New", REVIEWED: "Reviewed", ACTION_TAKEN: "Action taken", NO_ACTION: "No action" };
const causes = {
  POOR_LIGHTING: "Poor lighting", MAKEUP_ON: "Makeup on", WRONG_SKIN_TYPE: "Wrong skin type",
  WRONG_CONCERN: "Wrong concern", WRONG_SHADE: "Wrong shade", POOR_PRODUCT_MATCH: "Poor product match",
  RULE_MISSING: "Rule missing", OTHER: "Other",
};
const feedbackLabels = { ACCURATE: "Accurate", INACCURATE: "Inaccurate", SAFETY_CONCERN: "Safety concern" };
const feedbackTones = { ACCURATE: "good", INACCURATE: "warn", SAFETY_CONCERN: "bad" };
const moreFilters = ["qualityMin", "qualityMax", "confidenceMin", "confidenceMax", "model"];
const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

function request(method, path, data) {
  return makeApiRequest({ method, url: endpoint + "/" + path, data });
}

function message(error, fallback) {
  return error.response?.data?.message || fallback;
}

function Availability({ canManage }) {
  const [settings, setSettings] = useState(null);
  const [saved, setSaved] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    request("GET", "settings/kill-switch")
      .then((result) => {
        if (!active) return;
        setSettings(result.settings);
        setSaved(JSON.stringify(result.settings));
      })
      .catch((error) => {
        if (!active) return;
        setFailed(true);
        setNotice(message(error, "Unable to load module availability."));
      });
    return () => { active = false; };
  }, [reload]);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    setFailed(false);
    try {
      const result = await request("PATCH", "settings/kill-switch", settings);
      setSettings(result.settings);
      setSaved(JSON.stringify(result.settings));
      setNotice(result.auditRecorded ? "Module availability saved." : "Availability saved. Audit logging failed.");
    } catch (error) {
      setFailed(true);
      setNotice(message(error, "Unable to save module availability."));
    } finally {
      setSaving(false);
    }
  }

  return <form onSubmit={save}>
    <Card title="Storefront availability" description="Turn an assistant off to hide it from customers straight away.">
      <div className="studio-stack">
        {notice && <Notice tone={failed ? "bad" : "good"} action={failed && "Reload availability"} onAction={() => {
          setNotice(""); setFailed(false); setReload((value) => value + 1);
        }}>{notice}</Notice>}
        {settings && <fieldset disabled={saving || !canManage} className="studio-fields">
          {[["skinEnabled", "SkinAI", "Skin assessment and routines"], ["lookEnabled", "LookAI", "Makeup looks and shade matching"]].map(([key, label, hint]) => (
            <Switch key={key} className="boxed span-6" label={label} hint={`${hint} · ${settings[key] ? "On" : "Off"}`} checked={settings[key]}
              onChange={(value) => setSettings({ ...settings, [key]: value })} />
          ))}
        </fieldset>}
        {settings && canManage && JSON.stringify(settings) !== saved && <SaveBar dirty saving={saving} label="Save availability">
          <button type="button" className="btn btn-outline-secondary" onClick={() => setSettings(JSON.parse(saved))}>Undo</button>
        </SaveBar>}
      </div>
    </Card>
  </form>;
}

function RecordLink({ id, label, path, parameter, allowed }) {
  return id && allowed
    ? <Link to={`${path}?${new URLSearchParams({ [parameter]: id })}`}>{label}</Link>
    : label;
}

function ScanDetail({ scan, canEdit, recordAccess, staff = [], onReviewed, onFlagged }) {
  const [review, setReview] = useState({
    reviewStatus: scan.feedback?.reviewStatus || "NEW",
    cause: scan.feedback?.cause || "",
    reviewNotes: scan.feedback?.reviewNotes || "",
    assignee: scan.feedback?.assignee || "",
  });
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    setFailed(false);
    try {
      const result = await request("PATCH", "feedback/" + scan._id, { ...review, assignee: review.assignee || null });
      setNotice(result.auditRecorded ? "Feedback review saved." : "Review saved. Audit logging failed.");
      onReviewed(result.feedback);
    } catch (error) {
      setFailed(true);
      setNotice(message(error, "Unable to save feedback review."));
    } finally {
      setSaving(false);
    }
  }

  async function updateFlag() {
    setSaving(true);
    setNotice("");
    setFailed(false);
    try {
      const result = await request("PATCH", "scans/" + scan._id + "/flag", { flagged: !scan.flaggedAt });
      setNotice(result.auditRecorded ? "Scan flag saved." : "Scan flag saved. Audit logging failed.");
      onFlagged(result.flaggedAt);
    } catch (error) {
      setFailed(true);
      setNotice(message(error, "Unable to update the scan flag."));
    } finally {
      setSaving(false);
    }
  }

  const needsReview = scan.flaggedAt || ["INACCURATE", "SAFETY_CONCERN"].includes(scan.feedback?.assessment);

  const known = (value) => value || <span className="studio-hint">Unavailable</span>;
  const facts = [
    ["Scan ID", <code>{scan._id}</code>],
    ["Customer", <RecordLink id={scan.userId} label={scan.userId || "Anonymous"}
      path="/customers" parameter="customerId" allowed={recordAccess.customer} />],
    ["Model", known(scan.model)],
    ["Capture quality", known(scan.captureQuality?.toFixed(2))],
    ["Captured angles", known(scan.capturedAngles?.map(readableLabel).join(", "))],
    ["Processing time", known(scan.processingMs != null && (scan.processingMs / 1000).toFixed(2) + " s")],
    ["Device", known(scan.client && [scan.client.device, scan.client.os, scan.client.browser].filter(Boolean).join(" · "))],
    ["Paid orders", scan.paidOrders?.length ? scan.paidOrders.map(({ _id, orderId }) => <div key={_id || orderId}>
      <RecordLink id={_id} label={orderId || _id} path="/orderslist" parameter="orderId" allowed={recordAccess.order} />
    </div>) : "None"],
    ["Returns", scan.returns?.length ? scan.returns.map(({ _id, returnId, status }) => <div key={_id || returnId}>
      <RecordLink id={_id} label={returnId || _id} path="/returns-refunds" parameter="returnId" allowed={recordAccess.return} />
      {status && ` (${readableLabel(status)})`}
    </div>) : "None"],
  ];

  return <>
    {notice && <Notice tone={failed ? "bad" : "good"}>{notice}</Notice>}
    <div className="studio-head">
      <div className="studio-row">
        <Pill>{scan.mode === "skin" ? "SkinAI" : "LookAI"}</Pill>
        {scan.createdAt && <span className="studio-hint">{date.format(new Date(scan.createdAt))}</span>}
        {scan.flaggedAt && <Pill tone="warn">Flagged by staff</Pill>}
      </div>
      {canEdit && <button type="button" className="btn btn-outline-dark btn-sm d-inline-flex align-items-center gap-2" disabled={saving} onClick={updateFlag}>
        <FiFlag aria-hidden="true" />{scan.flaggedAt ? "Remove staff flag" : "Flag for review"}
      </button>}
    </div>
    <dl className="studio-facts">{facts.map(([label, value]) => <Fragment key={label}><dt>{label}</dt><dd>{value}</dd></Fragment>)}</dl>
    {canEdit && scan.hasPhoto && <ScanPhoto key={scan._id} path={`scans/${scan._id}/image`} />}
    {(scan.feedback?.assessment || needsReview) && <Card title="Customer feedback">
      <div className="studio-stack">
        <div className="studio-row">
          {scan.feedback?.assessment ? <Pill tone={feedbackTones[scan.feedback.assessment]}>{feedbackLabels[scan.feedback.assessment]}</Pill>
            : "No customer feedback"}
          {scan.feedback?.part && <span className="studio-hint">{readableLabel(scan.feedback.part)}</span>}
        </div>
        {scan.feedback?.comment && <p>{scan.feedback.comment}</p>}
        {needsReview && <form onSubmit={save}>
          <fieldset disabled={saving || !canEdit} className="studio-fields">
            <Filter className="span-4" label="Review status" value={review.reviewStatus} options={reviews}
              onChange={(value) => setReview({ ...review, reviewStatus: value })} />
            <Filter className="span-4" label="Cause" value={review.cause} options={{ "": "Select cause", ...causes }}
              onChange={(value) => setReview({ ...review, cause: value })} />
            <Filter className="span-4" label="Assigned to" value={review.assignee}
              options={{ "": "Unassigned", ...Object.fromEntries(staff.map(({ id, name }) => [id, name])) }}
              onChange={(value) => setReview({ ...review, assignee: value })} />
            <Field label="Review notes">
              <textarea className="form-control" maxLength={1000} value={review.reviewNotes}
                onChange={(event) => setReview({ ...review, reviewNotes: event.target.value })} />
            </Field>
            {canEdit && <div><button className="btn btn-dark">{saving ? "Saving…" : "Save review"}</button></div>}
          </fieldset>
        </form>}
      </div>
    </Card>}
    <RecommendationTable scan={scan} />
    {[
      ["Analysis result", scan.analysis || scan.makeup],
      ["Questionnaire answers", scan.answers],
      ["Recommended products (raw)", scan.recommendedProducts],
    ].filter(([, value]) => value).map(([label, value]) => (
      <details key={label}>
        <summary>{label}</summary>
        <pre className="studio-sub mt-2 mb-0 overflow-auto" style={{ maxHeight: 330 }}>{JSON.stringify(value, null, 2)}</pre>
      </details>
    ))}
  </>;
}

// LOG-07: each recommended product with its reason and ΔE, and products removed by safety rules.
function RecommendationTable({ scan }) {
  const recommended = (scan.recommendedProducts || []).filter(({ productname, name }) => productname || name);
  const removed = scan.excluded || [];
  return <>
    {recommended.length > 0 && <Card title={`Recommended products (${recommended.length})`} flush>
      {recommended.map((product, index) => <div key={String(product._id) + index} className="studio-item studio-card-body">
        <div className="studio-head">
          <strong>{product.productname || product.name}</strong>
          <div className="studio-row">
            {product.label && <Pill>{product.label}</Pill>}
            {Number.isFinite(product.deltaE) && <span className="studio-hint">ΔE {product.deltaE.toFixed(1)}</span>}
          </div>
        </div>
        {product.reason && <p className="mt-1">{product.reason}</p>}
        {product.safetyNotes?.length > 0 && <p className="studio-hint mt-1">Safety note: {product.safetyNotes.join(" ")}</p>}
      </div>)}
    </Card>}
    {removed.length > 0 && <Card title={`Removed by safety rules (${removed.length})`} flush>
      {removed.map(({ productId, name, reasons }) => <div key={productId} className="studio-item studio-card-body">
        <strong>{name || productId}</strong><p className="mt-1">{(reasons || []).join("; ")}</p>
      </div>)}
    </Card>}
  </>;
}

function Filter({ label, className, value, options, type = "text", min, max, step, onChange }) {
  if (options) return <Choice label={label} className={className} value={value} onChange={onChange}
    choices={Object.entries(options).map(([key, name]) => ({ key, name }))} />;
  return <Field label={label} className={className}>
    <input className="form-control" type={type} min={min} max={max} step={step} value={value} onChange={(event) => onChange(event.target.value)} />
  </Field>;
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
  const applied = Object.values(query.filters).some(Boolean);
  const pages = Math.ceil((scans?.total || 0) / 25);
  const range = (label, key) => <Filter className="span-3" label={label} type="number" min={0} max={1} step={0.01} value={filters[key]} onChange={setFilter(key)} />;

  return <section className="studio">
    <SectionHead title="Scan logs" description="Every SkinAI and LookAI assessment. Select a scan to see its result and review feedback.">
      <div className="btn-group" role="group" aria-label="Scan view">
        {[false, true].map((showQueue) => (
          <button key={String(showQueue)} type="button" aria-pressed={queue === showQueue}
            className={"btn " + (queue === showQueue ? "btn-dark" : "btn-outline-dark")}
            onClick={() => { setQueue(showQueue); changeQuery(1); selectScan(null); }}>
            {showQueue ? "Feedback queue" : "All scans"}
          </button>
        ))}
      </div>
    </SectionHead>
    <Availability canManage={canManage} />
    <form onSubmit={(event) => { event.preventDefault(); changeQuery(1, filters); }}>
      <Card title="Filters" actions={<>
        {applied && <button type="button" className="btn btn-outline-secondary" onClick={() => { setFilters(emptyFilters); changeQuery(1, emptyFilters); }}>Clear</button>}
        <button className="btn btn-dark">Apply filters</button>
      </>}>
        <div className="studio-fields">
          <Filter className="span-4" label="Module" value={filters.mode} options={{ "": "All", skin: "SkinAI", makeup: "LookAI" }} onChange={setFilter("mode")} />
          <Filter className="span-4" label="From (UTC)" type="date" value={filters.from} onChange={setFilter("from")} />
          <Filter className="span-4" label="To (UTC)" type="date" value={filters.to} onChange={setFilter("to")} />
          {!queue && <Filter className="span-4" label="Feedback" value={filters.feedback}
            options={{ "": "All", positive: "Positive", negative: "Negative", none: "None" }} onChange={setFilter("feedback")} />}
          <Filter className="span-4" label="Purchased" value={filters.converted} options={{ "": "All", yes: "Yes", no: "No" }} onChange={setFilter("converted")} />
          <Filter className="span-4" label="Flagged" value={filters.flagged} options={{ "": "All", yes: "Yes", no: "No" }} onChange={setFilter("flagged")} />
        </div>
        <details className="mt-3" open={moreFilters.some((key) => query.filters[key]) || undefined}>
          <summary>Quality, confidence and model</summary>
          <div className="studio-fields mt-3">
            {range("Minimum quality (0 to 1)", "qualityMin")}
            {range("Maximum quality (0 to 1)", "qualityMax")}
            {range("Minimum confidence (0 to 1)", "confidenceMin")}
            {range("Maximum confidence (0 to 1)", "confidenceMax")}
            <Filter className="span-6" label="Model" value={filters.model} onChange={setFilter("model")} />
          </div>
        </details>
      </Card>
    </form>
    {exportError && <Notice tone="bad">{exportError}</Notice>}
    {listError && <Notice tone="bad" action="Try again" onAction={() => changeQuery(query.page)}>{listError}</Notice>}
    {!scans && !listError && <Loading>Loading scans…</Loading>}
    {scans && <Card flush title={`${scans.total.toLocaleString("en-IN")} ${scans.total === 1 ? "scan" : "scans"}`}
      actions={canExport && <button type="button" className="btn btn-outline-dark d-inline-flex align-items-center gap-2"
        onClick={exportScans} disabled={exporting || !scans.total}><FiDownload aria-hidden="true" />{exporting ? "Exporting…" : "Export CSV"}</button>}>
      {!scans.total ? <Empty title="No scans found">{applied ? "Try fewer or different filters." : queue ? "There is no feedback waiting for review." : "Scans appear here as customers use the assistants."}</Empty> : <>
        <div className="table-responsive">
          <table className="table table-hover">
            <thead><tr>{["Date", "Module", "Customer", "Concerns or look"].map((label) => <th key={label} scope="col">{label}</th>)}
              {["Quality", "Confidence", "Products"].map((label) => <th key={label} scope="col" className="num">{label}</th>)}
              <th scope="col">Outcome</th><th scope="col">Feedback</th><th scope="col" className="actions">Details</th></tr></thead>
            <tbody>{scans.scans.map((scan) => (
              <tr key={scan._id}>
                <td className="text-nowrap">{date.format(new Date(scan.createdAt))}<div className="studio-hint">{scan._id.slice(-8)}</div></td>
                <td>{scan.mode === "skin" ? "SkinAI" : "LookAI"}</td>
                <td title={scan.userId || undefined}>{scan.userId ? "…" + scan.userId.slice(-8) : "Anonymous"}</td>
                <td>{scan.mode === "skin" ? (scan.summary?.topConcerns || []).map(readableLabel).join(", ") || "—" : readableLabel((scan.recipeSlug || "—").replaceAll("-", "_"))}</td>
                <td className="num">{scan.captureQuality == null ? "—" : scan.captureQuality.toFixed(2)}</td>
                <td className="num">{scan.summary?.averageConfidence == null ? "—" : scan.summary.averageConfidence.toFixed(2)}</td>
                <td className="num">{scan.recommendedCount}</td>
                <td>{scan.paidOrders.length ? <Pill tone="good">Purchased</Pill> : scan.firstCartAt ? <Pill>Added to bag</Pill> : "—"}</td>
                <td>{scan.feedback?.assessment ? <Pill tone={feedbackTones[scan.feedback.assessment]}>{feedbackLabels[scan.feedback.assessment]}</Pill>
                  : scan.flaggedAt ? <Pill tone="warn">Staff flag</Pill> : "—"}
                  {queue && <div className="studio-hint mt-1">{reviews[scan.feedback?.reviewStatus || "NEW"]}
                    {scan.feedback?.assignee && " · " + (scans.staff?.find(({ id }) => id === scan.feedback.assignee)?.name || "Assigned")}</div>}</td>
                <td className="actions"><button type="button" className="btn btn-sm btn-outline-dark" onClick={() => selectScan(scan._id)}
                  aria-label={"View scan " + scan._id}>View</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        <div className="studio-card-body studio-head">
          <span className="studio-hint">Page {query.page} of {pages}</span>
          <div className="studio-row">
            <button className="btn btn-outline-secondary btn-sm" disabled={query.page === 1} onClick={() => changeQuery(query.page - 1)}>Previous</button>
            <button className="btn btn-outline-secondary btn-sm" disabled={query.page >= pages} onClick={() => changeQuery(query.page + 1)}>Next</button>
          </div>
        </div>
      </>}
    </Card>}
    <Offcanvas show={Boolean(selectedId)} placement="end" onHide={() => selectScan(null)} className="studio-drawer" aria-labelledby="scan-details">
      <Offcanvas.Header closeButton><Offcanvas.Title as="h2" id="scan-details" className="fs-5">Scan details</Offcanvas.Title></Offcanvas.Header>
      <Offcanvas.Body className="admin-content"><div className="studio">
        {detailError && <Notice tone="bad">{detailError}</Notice>}
        {!detail && !detailError && <Loading>Loading scan details…</Loading>}
        {detail?._id === selectedId && <ScanDetail key={detail._id} scan={detail} canEdit={canEdit}
          recordAccess={recordAccess} staff={scans?.staff}
          onReviewed={(feedback) => updateDetail({ feedback })} onFlagged={(flaggedAt) => {
            updateDetail({ flaggedAt });
            if (queue || query.filters.flagged) changeQuery(query.page);
          }} />}
      </div></Offcanvas.Body>
    </Offcanvas>
  </section>;
}
