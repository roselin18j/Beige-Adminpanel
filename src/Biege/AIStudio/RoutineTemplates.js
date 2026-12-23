import { readableLabel } from "../labels";
import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";

const url = "api/admin/v1/ai/routine-templates";
const labels = { basic: "Basic (3 steps)", complete: "Complete (5 steps)", advanced: "Advanced (6–12 steps)" };
const newStep = (role = "cleanser") => ({ period: "AM", role, required: true, count: 1 });
const newTemplate = () => ({ key: "", name: "", skinType: "", concern: "", size: "basic",
  steps: ["cleanser", "moisturiser", "sunscreen"].map(newStep) });

function Choice({ label, value, onChange, choices, placeholder }) {
  return <label className="d-block">
    {label}
    <select className="form-select" value={value} onChange={(event) => onChange(event.target.value)}>
      {placeholder && <option value="">{placeholder}</option>}
      {choices.map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
    </select>
  </label>;
}

function Preview({ data }) {
  const [sample, setSample] = useState({ templateKey: "", skinType: "", concern: "", budget: "" });
  const [routine, setRoutine] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const update = (key) => (value) => {
    setSample({ ...sample, [key]: value });
    setRoutine(null);
  };

  async function preview(event) {
    event.preventDefault();
    setError("");
    setRoutine(null);
    setBusy(true);
    try {
      const result = await makeApiRequest({ url: url + "/preview", method: "POST", data: sample });
      setRoutine(result.routine);
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to preview this routine.");
    } finally {
      setBusy(false);
    }
  }

  const products = new Map((routine?.products || []).map(({ _id, productname }) => [_id, productname]));
  return <form className="card card-body mt-3" onSubmit={preview}>
    <h2 className="h5">Preview in-stock products</h2>
    <fieldset className="row g-2" disabled={busy || !data.templates.length}>
      <div className="col-md-3"><Choice label="Template" value={sample.templateKey} onChange={update("templateKey")}
        choices={data.templates} placeholder="Select template" /></div>
      <div className="col-md-3"><Choice label="Sample skin type" value={sample.skinType}
        onChange={update("skinType")} choices={data.skinTypes} placeholder="Any" /></div>
      <div className="col-md-3"><Choice label="Sample concern" value={sample.concern}
        onChange={update("concern")} choices={data.concerns} placeholder="Any" /></div>
      <div className="col-md-3"><Choice label="Budget" value={sample.budget}
        onChange={update("budget")} choices={data.budgets.map((key) => ({ key, name: key }))} placeholder="Any" /></div>
      <div><button className="btn btn-outline-dark" type="submit" disabled={!sample.templateKey}>Preview routine</button></div>
    </fieldset>
    {error && <p role="alert" className="text-danger mt-2">{error}</p>}
    {routine && <div className="mt-3" aria-live="polite">
      {Object.entries(routine.steps).map(([period, steps]) => steps.length > 0 && <div key={period}>
        <h3 className="h6">{period}</h3>
        <ol>{steps.map(({ role, required, productIds, missing }, index) => <li key={index}>
          <span className="text-capitalize">{role}</span>{!required && " (optional)"}
          {productIds.length > 0 && " · " + productIds.map((id) => products.get(id)).join(", ")}
          {missing && <span className="d-block text-danger">{productIds.length ? "Fewer matches than requested" : "No in-stock match"}</span>}
        </li>)}</ol>
      </div>)}
    </div>}
  </form>;
}

export default function RoutineTemplates({ canEdit }) {
  const [data, setData] = useState(null);
  const [draft, setDraft] = useState(null);
  const [editing, setEditing] = useState("");
  const [remove, setRemove] = useState("");
  const [filter, setFilter] = useState({ skinType: "", concern: "" });
  const [drag, setDrag] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    makeApiRequest({ url, method: "GET" }).then((result) => {
      if (active) setData(result);
    }).catch((failure) => {
      if (active) setError(failure.response?.data?.message || "Unable to load routine templates.");
    });
    return () => { active = false; };
  }, [reload]);

  function move(from, to) {
    if (from === to || to < 0 || to >= draft.steps.length) return;
    const steps = [...draft.steps];
    steps.splice(to, 0, steps.splice(from, 1)[0]);
    setDraft({ ...draft, steps });
  }

  async function save(templates) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await makeApiRequest({ url, method: "PATCH", data: { templates, revision: data.revision } });
      setData({ ...data, ...result });
      setDraft(null);
      setRemove("");
      setNotice(result.auditRecorded ? "Routine templates saved." : "Templates saved. Audit logging failed.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save routine templates.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    const template = { ...draft, isDefault: !draft.skinType && !draft.concern };
    if (!editing && data.templates.some(({ key }) => key === template.key)) {
      setError("That template key is already in use.");
      return;
    }
    return save(editing ? data.templates.map((entry) => entry.key === editing ? template : entry) : [...data.templates, template]);
  }

  if (!data) return <section className="container-fluid py-3">
    <h1 className="h3">SkinAI routine templates</h1>
    {error ? <div role="alert">{error} <button type="button" className="btn btn-link"
      onClick={() => { setError(""); setReload((value) => value + 1); }}>Retry</button></div>
      : <p role="status">Loading templates…</p>}
  </section>;

  const visible = data.templates.filter((template) => (!filter.skinType || template.skinType === filter.skinType) &&
    (!filter.concern || template.concern === filter.concern));
  const label = (records, key) => records.find((record) => record.key === key)?.name || key || "Any";

  return <section className="container-fluid py-3">
    <div className="d-flex align-items-center justify-content-between gap-2">
      <h1 className="h3">SkinAI routine templates</h1>
      {canEdit && <button type="button" className="btn btn-dark" disabled={busy || data.templates.length >= 60}
        onClick={() => { setRemove(""); setEditing(""); setDraft(newTemplate()); }}>New template</button>}
    </div>
    {error && <div role="alert" className="text-danger">{error}
      <button type="button" className="btn btn-link btn-sm" onClick={() => {
        setDraft(null); setRemove(""); setData(null); setError(""); setReload((value) => value + 1);
      }}>Reload saved templates</button>
    </div>}
    {notice && <p role="status">{notice}</p>}
    {draft && <form className="card card-body my-3" onSubmit={submit}>
      <h2 className="h5">{editing ? "Edit template" : "New template"}</h2>
      <fieldset disabled={busy || !canEdit}>
        <div className="row g-2">
          <label className="col-md-4">Name
            <input className="form-control" required maxLength={80} value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
          </label>
          <label className="col-md-4">Internal key
            <input className="form-control" required readOnly={Boolean(editing)} maxLength={48}
              pattern="[a-z][a-z0-9]*(_[a-z0-9]+)*" value={draft.key}
              onChange={(event) => setDraft({ ...draft, key: event.target.value })} />
          </label>
          <div className="col-md-4"><Choice label="Routine size" value={draft.size}
            onChange={(size) => setDraft({ ...draft, size })}
            choices={data.sizes.map((key) => ({ key, name: (labels[key] || readableLabel(key)) }))} /></div>
          <div className="col-md-6"><Choice label="Skin type" value={draft.skinType}
            onChange={(skinType) => setDraft({ ...draft, skinType })} choices={data.skinTypes} placeholder="Any" /></div>
          <div className="col-md-6"><Choice label="Main concern" value={draft.concern}
            onChange={(concern) => setDraft({ ...draft, concern })} choices={data.concerns} placeholder="Any" /></div>
        </div>
        {!draft.skinType && !draft.concern && <p className="mt-2">Default template for this size.</p>}
        <ol className="ps-4 mt-3">
          {draft.steps.map((step, index) => {
            const update = (changes) => setDraft({ ...draft, steps: draft.steps.map((item, position) =>
              index === position ? { ...item, ...changes } : item) });
            return <li key={index} className="border rounded p-2 mb-2" draggable={canEdit && !busy}
              onDragStart={(event) => { event.dataTransfer.setData("text/plain", String(index)); setDrag(index); }}
              onDragOver={(event) => { if (drag !== null) event.preventDefault(); }}
              onDragEnd={() => setDrag(null)}
              onDrop={(event) => { event.preventDefault(); if (drag !== null) move(drag, index); setDrag(null); }}>
              <div className="row g-2">
                <div className="col-md-2"><Choice label="Period" value={step.period} onChange={(period) => update({ period })}
                  choices={["AM", "PM"].map((key) => ({ key, name: key }))} /></div>
                <div className="col-md-4"><Choice label="Role" value={step.role} onChange={(role) => update({ role })}
                  choices={data.roles.map((key) => ({ key, name: key }))} /></div>
                <div className="col-md-4"><Choice label="Product count" value={step.count} onChange={(count) => update({ count: Number(count) })}
                  choices={[{ key: 1, name: "One" }, { key: 2, name: "Two" }]} /></div>
                <label className="col-md-2 form-check align-self-end ps-4">
                  <input className="form-check-input" type="checkbox" checked={step.required}
                    onChange={(event) => update({ required: event.target.checked })} /> Required
                </label>
              </div>
              <div className="d-flex flex-wrap gap-2 mt-2">
                <button type="button" className="btn btn-sm btn-outline-secondary" disabled={index === 0} onClick={() => move(index, index - 1)}>Move up</button>
                <button type="button" className="btn btn-sm btn-outline-secondary" disabled={index === draft.steps.length - 1}
                  onClick={() => move(index, index + 1)}>Move down</button>
                <button type="button" className="btn btn-sm btn-outline-danger"
                  onClick={() => setDraft({ ...draft, steps: draft.steps.filter((_, position) => position !== index) })}>Remove step</button>
              </div>
            </li>;
          })}
        </ol>
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-outline-dark" disabled={draft.steps.length >= 12}
            onClick={() => setDraft({ ...draft, steps: [...draft.steps, newStep()] })}>Add step</button>
          <button type="submit" className="btn btn-dark">Save template</button>
          <button type="button" className="btn btn-outline-secondary" onClick={() => setDraft(null)}>Cancel</button>
        </div>
      </fieldset>
    </form>}
    <div className="row g-2 my-3">
      <div className="col-sm-6"><Choice label="Filter by skin type" value={filter.skinType}
        onChange={(skinType) => setFilter({ ...filter, skinType })} choices={data.skinTypes} placeholder="All" /></div>
      <div className="col-sm-6"><Choice label="Filter by concern" value={filter.concern}
        onChange={(concern) => setFilter({ ...filter, concern })} choices={data.concerns} placeholder="All" /></div>
    </div>
    {!!remove && <div className="alert alert-warning">
      Remove this routine template?
      <button className="btn btn-sm btn-danger ms-2" type="button" disabled={busy}
        onClick={() => save(data.templates.filter(({ key }) => key !== remove))}>Confirm remove</button>
      <button className="btn btn-sm btn-link" type="button" onClick={() => setRemove("")}>Cancel</button>
    </div>}
    {visible.length === 0 ? <p>No matching templates.</p> : <ul className="list-group">
      {visible.map((template) => <li key={template.key} className="list-group-item d-flex flex-wrap gap-2 justify-content-between">
        <span><strong>{template.name}</strong> · {(labels[template.size] || readableLabel(template.size))} · {template.isDefault ? "Default"
          : label(data.skinTypes, template.skinType) + " / " + label(data.concerns, template.concern)}</span>
        {canEdit && <div className="d-flex gap-2">
          <button type="button" className="btn btn-sm btn-outline-dark" disabled={busy}
            onClick={() => { setRemove(""); setEditing(template.key); setDraft(template); }}>Edit</button>
          <button type="button" className="btn btn-sm btn-outline-danger" disabled={busy}
            onClick={() => { setDraft(null); setRemove(template.key); }}>Remove</button>
        </div>}
      </li>)}
    </ul>}
    <Preview key={data.revision} data={data} />
  </section>;
}
