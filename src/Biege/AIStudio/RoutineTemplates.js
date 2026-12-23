import { readableLabel } from "../labels";
import { useEffect, useState } from "react";
import { FiArrowLeft, FiMenu, FiPlus, FiTrash2 } from "react-icons/fi";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { Card, Choice, ConfirmDialog, Empty, Field, IconButton, Loading, MoveButtons, Notice, Pill, SectionHead, Switch } from "./ui";

const url = "api/admin/v1/ai/routine-templates";
const periods = { AM: "Morning", PM: "Evening" };
const newStep = (role = "cleanser") => ({ period: "AM", role, required: true, count: 1 });
const newTemplate = () => ({ key: "", name: "", skinType: "", concern: "", size: "basic",
  steps: ["cleanser", "moisturiser", "sunscreen"].map(newStep) });

// The server checks every template on each save, so one bad template blocks them all.
function problemsIn({ size, skinType, steps }, data) {
  const [least, most] = data.stepLimits?.[size] || [];
  return [
    !data.sizes.includes(size) && "size is not offered",
    least && (steps.length < least || steps.length > most) && `needs ${least === most ? least : `${least} to ${most}`} steps, has ${steps.length}`,
    skinType && !data.skinTypes.some(({ key }) => key === skinType) && "skin type is not in the list",
    steps.some(({ role }) => !data.roles.includes(role)) && "a product role is not offered",
  ].filter(Boolean).join("; ");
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
  return <form onSubmit={preview}>
    <Card title="Preview in-stock products" description="See which products a customer would get from a template today.">
      <fieldset className="studio-fields" disabled={busy || !data.templates.length}>
        <Choice className="span-3" label="Template" value={sample.templateKey} onChange={update("templateKey")}
          choices={data.templates} placeholder="Select template" />
        <Choice className="span-3" label="Sample skin type" value={sample.skinType} onChange={update("skinType")} choices={data.skinTypes} placeholder="Any" />
        <Choice className="span-2" label="Sample concern" value={sample.concern} onChange={update("concern")} choices={data.concerns} placeholder="Any" />
        <Choice className="span-2" label="Budget" value={sample.budget} onChange={update("budget")}
          choices={data.budgets.map((key) => ({ key, name: readableLabel(key) }))} placeholder="Any" />
        <div className="span-2 on-line"><button className="btn btn-dark w-100" type="submit" disabled={!sample.templateKey}>{busy ? "Loading…" : "Preview"}</button></div>
      </fieldset>
      {error && <div className="mt-3"><Notice tone="bad">{error}</Notice></div>}
      {routine && <div className="studio-two mt-4" aria-live="polite">
        {Object.entries(routine.steps).map(([period, steps]) => steps.length > 0 && <div key={period} className="studio-sub studio-stack">
          <strong>{periods[period] || period}</strong>
          {steps.map(({ role, required, productIds, missing }, index) => <div key={index} className="d-flex gap-3">
            <span className="studio-order">{index + 1}</span>
            <div>
              <strong>{readableLabel(role)}</strong>{!required && " (optional)"}
              {productIds.length > 0 && <div>{productIds.map((id) => products.get(id)).join(", ")}</div>}
              {missing && <div className="text-danger">{productIds.length ? "Fewer matches than requested" : "No in-stock match"}</div>}
            </div>
          </div>)}
        </div>)}
      </div>}
    </Card>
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
      setRemove("");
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

  function open(template) {
    setError("");
    setNotice("");
    setEditing(template?.key || "");
    setDraft(template || newTemplate());
  }

  const messages = <>
    {error && <Notice tone="bad" action="Reload saved templates" onAction={() => {
      setDraft(null); setRemove(""); setData(null); setError(""); setReload((value) => value + 1);
    }}>{error}</Notice>}
    {notice && <Notice>{notice}</Notice>}
  </>;

  if (!data) return <section className="studio">
    <SectionHead title="Routine templates" />
    {messages}
    {!error && <Loading>Loading templates…</Loading>}
  </section>;

  // Saved templates may use a concern that is not in the library; keep it selectable.
  const concernChoices = [...data.concerns, ...[...new Set(data.templates.map(({ concern }) => concern))]
    .filter((key) => key && !data.concerns.some((concern) => concern.key === key)).map((key) => ({ key, name: readableLabel(key) }))];
  const sizeName = (key) => {
    const [least, most] = data.stepLimits?.[key] || [];
    return readableLabel(key) + (least ? ` (${least === most ? least : `${least}–${most}`} steps)` : "");
  };

  if (draft) return <section className="studio">
    <SectionHead title={editing ? draft.name || "Edit template" : "New template"} description="The steps SkinAI fills with matching products.">
      <button type="button" className="btn btn-outline-secondary d-inline-flex align-items-center gap-2" disabled={busy}
        onClick={() => setDraft(null)}><FiArrowLeft aria-hidden="true" />Back to templates</button>
    </SectionHead>
    {messages}
    <form onSubmit={submit}>
      <fieldset disabled={busy || !canEdit} className="studio-stack">
        <Card title="Details" description={!draft.skinType && !draft.concern
          ? "With no skin type or concern, this is the default template for its size." : "Used when the customer matches the skin type and concern below."}>
          <div className="studio-fields">
            <Field className="span-6" label="Name">
              <input className="form-control" required maxLength={80} value={draft.name}
                onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            </Field>
            <Field className="span-6" label="Internal key" hint={editing ? "Cannot be changed." : "Lowercase words joined by _"}>
              <input className="form-control" required readOnly={Boolean(editing)} maxLength={48}
                pattern="[a-z][a-z0-9]*(_[a-z0-9]+)*" value={draft.key}
                onChange={(event) => setDraft({ ...draft, key: event.target.value })} />
            </Field>
            <Choice className="span-4" label="Routine size" value={draft.size} onChange={(size) => setDraft({ ...draft, size })}
              choices={data.sizes.map((key) => ({ key, name: sizeName(key) }))} />
            <Choice className="span-4" label="Skin type" value={draft.skinType} onChange={(skinType) => setDraft({ ...draft, skinType })}
              choices={data.skinTypes} placeholder="Any" />
            <Choice className="span-4" label="Main concern" value={draft.concern} onChange={(concern) => setDraft({ ...draft, concern })}
              choices={concernChoices} placeholder="Any" />
          </div>
        </Card>
        <Card flush title={`Steps (${draft.steps.length} of 12)`} description="Drag a step or use the arrows to change the order."
          actions={<button type="button" className="btn btn-outline-dark d-inline-flex align-items-center gap-2" disabled={draft.steps.length >= 12}
            onClick={() => setDraft({ ...draft, steps: [...draft.steps, newStep()] })}><FiPlus aria-hidden="true" />Add step</button>}>
          {draft.steps.map((step, index) => {
            const update = (changes) => setDraft({ ...draft, steps: draft.steps.map((item, position) =>
              index === position ? { ...item, ...changes } : item) });
            return <div key={index} className="studio-item studio-card-body" draggable={canEdit && !busy}
              onDragStart={(event) => { event.dataTransfer.setData("text/plain", String(index)); setDrag(index); }}
              onDragOver={(event) => { if (drag !== null) event.preventDefault(); }}
              onDragEnd={() => setDrag(null)}
              onDrop={(event) => { event.preventDefault(); if (drag !== null) move(drag, index); setDrag(null); }}>
              <div className="studio-head mb-3">
                <div className="studio-row"><FiMenu className="studio-grip" aria-hidden="true" /><strong>Step {index + 1}</strong></div>
                <div className="studio-row">
                  <MoveButtons name={`step ${index + 1}`} index={index} last={draft.steps.length - 1} onMove={move} />
                  <IconButton danger label={`Remove step ${index + 1}`} icon={FiTrash2}
                    onClick={() => setDraft({ ...draft, steps: draft.steps.filter((_, position) => position !== index) })} />
                </div>
              </div>
              <div className="studio-fields">
                <Choice className="span-3" label="Time of day" value={step.period} onChange={(period) => update({ period })}
                  choices={Object.entries(periods).map(([key, name]) => ({ key, name }))} />
                <Choice className="span-4" label="Product role" value={step.role} onChange={(role) => update({ role })}
                  choices={data.roles.map((key) => ({ key, name: readableLabel(key) }))} />
                <Choice className="span-2" label="Products" value={step.count} onChange={(count) => update({ count: Number(count) })}
                  choices={[{ key: 1, name: "One" }, { key: 2, name: "Two" }]} />
                <Switch className="span-3 on-line" label="Required" checked={step.required} onChange={(required) => update({ required })} />
              </div>
            </div>;
          })}
          {!draft.steps.length && <Empty title="No steps yet">Add a step to build the routine.</Empty>}
        </Card>
        <div className="studio-row">
          <button type="submit" className="btn btn-dark">{busy ? "Saving…" : "Save template"}</button>
          <button type="button" className="btn btn-outline-secondary" onClick={() => setDraft(null)}>Cancel</button>
        </div>
      </fieldset>
    </form>
  </section>;

  const visible = data.templates.filter((template) => (!filter.skinType || template.skinType === filter.skinType) &&
    (!filter.concern || template.concern === filter.concern));
  const label = (records, key) => records.find((record) => record.key === key)?.name || (key ? readableLabel(key) : "Any");
  const broken = data.templates.filter((template) => problemsIn(template, data)).length;
  const removing = data.templates.find(({ key }) => key === remove);

  return <section className="studio">
    <SectionHead title="Routine templates" description="The step-by-step routines SkinAI recommends for each skin type and concern.">
      {canEdit && <button type="button" className="btn btn-dark d-inline-flex align-items-center gap-2" disabled={busy || data.templates.length >= 60}
        onClick={() => open(null)}><FiPlus aria-hidden="true" />New template</button>}
    </SectionHead>
    {messages}
    {broken > 0 && <Notice tone="info">{broken === 1 ? "1 template needs fixing" : `${broken} templates need fixing`} (marked below).
      {" "}The server checks the whole list on each save, so no change is accepted until every template is valid.</Notice>}
    <Card flush title={visible.length === data.templates.length ? `${visible.length} templates` : `${visible.length} of ${data.templates.length} templates`}
      actions={<>
        <select className="form-select w-auto" aria-label="Filter by skin type" value={filter.skinType}
          onChange={(event) => setFilter({ ...filter, skinType: event.target.value })}>
          <option value="">All skin types</option>{data.skinTypes.map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
        </select>
        <select className="form-select w-auto" aria-label="Filter by concern" value={filter.concern}
          onChange={(event) => setFilter({ ...filter, concern: event.target.value })}>
          <option value="">All concerns</option>{concernChoices.map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
        </select>
      </>}>
      {!visible.length ? <Empty title="No matching templates">Choose another skin type or concern.</Empty> : <div className="table-responsive">
        <table className="table">
          <thead><tr>{["Template", "Size", "Skin type", "Concern", "Steps"].map((title) => <th key={title} scope="col">{title}</th>)}
            {canEdit && <th scope="col" className="actions">Actions</th>}</tr></thead>
          <tbody>{visible.map((template) => <tr key={template.key}>
            <th scope="row">{template.name} {template.isDefault && <Pill>Default</Pill>}
              {problemsIn(template, data) && <div className="studio-hint text-danger">Needs fixing: {problemsIn(template, data)}</div>}</th>
            <td>{sizeName(template.size)}</td>
            <td>{label(data.skinTypes, template.skinType)}</td>
            <td>{label(data.concerns, template.concern)}</td>
            <td>{template.steps.length}</td>
            {canEdit && <td className="actions"><div className="studio-row">
              <button type="button" className="btn btn-sm btn-outline-dark" disabled={busy} onClick={() => open(template)}>Edit</button>
              <IconButton danger label={"Remove " + template.name} icon={FiTrash2} disabled={busy} onClick={() => setRemove(template.key)} />
            </div></td>}
          </tr>)}</tbody>
        </table>
      </div>}
    </Card>
    <Preview key={data.revision} data={data} />
    {removing && <ConfirmDialog title={`Remove ${removing.name}?`} confirm="Remove" busy={busy} onCancel={() => setRemove("")}
      onConfirm={() => save(data.templates.filter(({ key }) => key !== remove))}>
      SkinAI will stop recommending this routine.
    </ConfirmDialog>}
  </section>;
}
