import { Fragment, useEffect, useState } from "react";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import { FiArrowLeft, FiMenu, FiPlus, FiTrash2 } from "react-icons/fi";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { Card, ConfirmDialog, Empty, Field, IconButton, Loading, MoveButtons, Notice, Pill, SectionHead, Switch } from "./ui";

const url = "api/admin/v1/ai/concerns";
const levels = ["Mild", "Moderate", "Severe"];
const editorOptions = { toolbar: [["bold", "italic"], [{ list: "ordered" }, { list: "bullet" }]] };
const editorFormats = ["bold", "italic", "list", "bullet"];
const blankConcern = () => ({
  key: "", name: "", explanation: "", icon: "", active: true, referralThreshold: "", ingredientText: "",
  bands: [0, 0.4, 0.7].map((minimum) => ({ minimum, text: "" })),
});

export default function ConcernLibrary({ canCreate, canEdit, canDelete }) {
  const [data, setData] = useState(null);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState(null);
  const [editing, setEditing] = useState(null);
  const [dragging, setDragging] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [previewScore, setPreviewScore] = useState(0.5);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    makeApiRequest({ url, method: "GET" }).then((result) => {
      if (active) setData(result);
    }).catch((failure) => {
      if (active) setError(failure.response?.data?.message || "Unable to load concerns.");
    });
    return () => { active = false; };
  }, [reload]);

  function edit(concern) {
    setEditing(concern?.key || null);
    setNotice("");
    setError("");
    setDeleting(null);
    setPreviewScore(0.5);
    setDraft(concern ? {
      ...concern,
      referralThreshold: concern.referralThreshold ?? "",
      ingredientText: concern.ingredients.join(", "),
    } : blankConcern());
  }

  async function write(method, suffix, body, closeDraft = false) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await makeApiRequest({
        url: url + suffix, method, data: { ...body, revision: data.revision },
      });
      setData(result);
      setDeleting(null);
      if (closeDraft) setDraft(null);
      setNotice(result.auditRecorded ? "Concern library saved." : "Library saved. Audit logging failed.");
    } catch (failure) {
      setDeleting(null);
      setError(failure.response?.data?.message || "Unable to save the concern library.");
    } finally {
      setSaving(false);
    }
  }

  function save(event) {
    event.preventDefault();
    const { ingredientText, ...fields } = draft;
    const concern = {
      ...fields,
      ingredients: ingredientText.split(",").map((value) => value.trim()).filter(Boolean),
      referralThreshold: fields.referralThreshold === "" ? null : Number(fields.referralThreshold),
      bands: fields.bands.map(({ minimum, text }) => ({ minimum: Number(minimum), text })),
    };
    return write(editing ? "PATCH" : "POST", editing ? "/" + editing : "", { concern }, true);
  }

  function move(from, to) {
    if (saving || from === to || from < 0 || to < 0 || to >= data.concerns.length) return;
    const keys = data.concerns.map(({ key }) => key);
    keys.splice(to, 0, keys.splice(from, 1)[0]);
    write("PATCH", "/reorder", { keys });
  }

  const visible = data?.concerns.filter(({ name, key }) => (name + " " + key).toLowerCase().includes(search.trim().toLowerCase()));
  const editAllowed = editing ? canEdit : canCreate;
  const previewBand = draft?.bands.reduce((last, band, index) => (
    band.minimum !== "" && Number(band.minimum) <= previewScore ? index : last
  ), 0);

  const messages = <>
    {notice && <Notice>{notice}</Notice>}
    {error && <Notice tone="bad" action="Reload concerns" onAction={() => {
      setDraft(null);
      setDeleting(null);
      setData(null);
      setError("");
      setReload((value) => value + 1);
    }}>{error}</Notice>}
  </>;

  if (draft) return <section className="studio">
    <SectionHead title={editing ? draft.name || "Concern" : "New concern"}
      description="How SkinAI names, explains and grades this concern.">
      <button type="button" disabled={saving} className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
        onClick={() => setDraft(null)}><FiArrowLeft aria-hidden="true" />Back to concerns</button>
    </SectionHead>
    {messages}
    <div className="studio-two wide-left">
      <form onSubmit={save}>
        <fieldset disabled={saving || !editAllowed} className="studio-stack">
          <Card title="Details">
            <div className="studio-fields">
              <Field className="span-5" label="Display name">
                <input className="form-control" value={draft.name} required maxLength={80}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
              </Field>
              <Field className="span-4" label="Internal key" hint={editing ? "Cannot be changed." : "Lowercase words joined by _"}>
                <input className="form-control" value={draft.key} required maxLength={48} pattern="[a-z][a-z0-9]*(_[a-z0-9]+)*"
                  readOnly={Boolean(editing)} onChange={(event) => setDraft({ ...draft, key: event.target.value })} />
              </Field>
              <Field className="span-3" label="Icon" hint="An emoji or symbol.">
                <input className="form-control" value={draft.icon} maxLength={15}
                  onChange={(event) => setDraft({ ...draft, icon: event.target.value })} />
              </Field>
              <div>
                <span className="studio-field mb-2">Customer explanation</span>
                <ReactQuill theme="snow" value={draft.explanation} readOnly={saving || !editAllowed}
                  modules={editorOptions} formats={editorFormats}
                  onChange={(explanation) => setDraft((current) => current && ({ ...current, explanation }))} />
              </div>
              <Field className="span-8" label="Linked ingredients" hint="Separate with commas.">
                <input className="form-control" value={draft.ingredientText} maxLength={1600}
                  onChange={(event) => setDraft({ ...draft, ingredientText: event.target.value })} />
              </Field>
              <Field className="span-4" label="Dermatologist threshold" hint="Refer above this score, 0 to 1.">
                <input className="form-control" type="number" min="0" max="1" step="0.01" value={draft.referralThreshold}
                  placeholder="Off when blank" onChange={(event) => setDraft({ ...draft, referralThreshold: event.target.value })} />
              </Field>
            </div>
          </Card>
          <Card title="Severity bands" description="The score where each level starts, and what the customer is told.">
            <div className="studio-fields">
              {draft.bands.map((band, index) => {
                const update = (values) => setDraft({
                  ...draft, bands: draft.bands.map((entry, position) => position === index ? { ...entry, ...values } : entry),
                });
                return <Fragment key={levels[index]}>
                  <Field className="span-3" label={`${levels[index]} from`}>
                    <input className="form-control" type="number" min="0" max="1" step="0.01" required readOnly={index === 0}
                      value={band.minimum} onChange={(event) => update({ minimum: event.target.value })} />
                  </Field>
                  <Field className="span-9" label={`${levels[index]} guidance`}>
                    <input className="form-control" value={band.text} maxLength={400} onChange={(event) => update({ text: event.target.value })} />
                  </Field>
                </Fragment>;
              })}
            </div>
          </Card>
          {editAllowed && <div className="studio-row">
            <button type="submit" className="btn btn-dark">{saving ? "Saving…" : "Save concern"}</button>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setDraft(null)}>Cancel</button>
          </div>}
        </fieldset>
      </form>
      <aside aria-label="Concern card preview">
        <Card title="Customer preview" description="Move the score to see each level.">
          <div className="studio-stack">
            <Field label={`Sample score ${previewScore.toFixed(2)}`}>
              <input className="form-range" type="range" min="0" max="1" step="0.01" value={previewScore}
                onChange={(event) => setPreviewScore(Number(event.target.value))} />
            </Field>
            <div className="studio-row">
              <strong>{draft.icon} {draft.name || "Concern name"}</strong>
              <Pill tone={["good", "warn", "bad"][previewBand]}>{levels[previewBand]}</Pill>
            </div>
            {draft.explanation && <ReactQuill theme="bubble" readOnly value={draft.explanation} modules={{ toolbar: false }} formats={editorFormats} />}
            {draft.bands[previewBand].text && <p>{draft.bands[previewBand].text}</p>}
            {draft.referralThreshold !== "" && previewScore > Number(draft.referralThreshold) &&
              <p className="studio-notice info">A dermatologist can help assess this concern.</p>}
          </div>
        </Card>
      </aside>
    </div>
  </section>;

  const searching = Boolean(search.trim());
  return <section className="studio">
    <SectionHead title="Concern library" description="The skin concerns SkinAI looks for, in the order customers see them.">
      {canCreate && <button type="button" className="btn btn-dark d-inline-flex align-items-center gap-2" disabled={!data || saving}
        onClick={() => edit(null)}><FiPlus aria-hidden="true" />New concern</button>}
    </SectionHead>
    {messages}
    {!data && !error && <Loading>Loading concerns…</Loading>}
    {data && <Card flush title={`${data.concerns.length} concerns`}
      description={!canEdit ? undefined : searching ? "Clear the search to change the order." : "Drag a row or use the arrows to change the order."}
      actions={<input className="form-control" type="search" aria-label="Search concerns" placeholder="Search concerns" value={search}
        onChange={(event) => setSearch(event.target.value)} />}>
      {visible.length ? <div className="table-responsive">
        <table className="table">
          <thead><tr><th scope="col">Order</th><th scope="col">Concern</th><th scope="col">Key</th><th scope="col">Active</th>
            <th scope="col" className="actions">Actions</th></tr></thead>
          <tbody>{visible.map((concern) => {
            const { key, icon, name, active } = concern;
            const position = data.concerns.findIndex((item) => item.key === key);
            const reorder = canEdit && !searching;
            return <tr key={key} draggable={reorder && !saving}
              onDragStart={(event) => {
                event.dataTransfer.setData("text/plain", key);
                event.dataTransfer.effectAllowed = "move";
                setDragging(key);
              }}
              onDragOver={(event) => { if (dragging) event.preventDefault(); }}
              onDragEnd={() => setDragging(null)}
              onDrop={(event) => {
                event.preventDefault();
                if (dragging && canEdit) move(data.concerns.findIndex((item) => item.key === dragging), position);
                setDragging(null);
              }}>
              <td><div className="studio-row">{reorder && <FiMenu className="studio-grip" aria-hidden="true" />}
                <span className="studio-order">{position + 1}</span></div></td>
              <th scope="row">{icon && <span aria-hidden="true">{icon} </span>}{name}</th>
              <td><code>{key}</code></td>
              <td>{canEdit
                ? <Switch aria-label={"Active concern " + name} checked={active} disabled={saving}
                  onChange={() => write("PATCH", "/" + key, { concern: { active: !active } })} />
                : <Pill tone={active ? "good" : "off"}>{active ? "Active" : "Inactive"}</Pill>}</td>
              <td className="actions"><div className="studio-row">
                {reorder && <MoveButtons name={name} index={position} last={data.concerns.length - 1} disabled={saving} onMove={move} />}
                <button type="button" className="btn btn-sm btn-outline-dark" disabled={saving} onClick={() => edit(concern)}>
                  {canEdit ? "Edit" : "View"}</button>
                {canDelete && <IconButton danger label={"Delete " + name} icon={FiTrash2} disabled={saving} onClick={() => setDeleting(concern)} />}
              </div></td>
            </tr>;
          })}</tbody>
        </table>
      </div> : <Empty title="No concerns found">{searching ? "Try another name or key." : "Add the first concern to start."}</Empty>}
    </Card>}
    {deleting && <ConfirmDialog title={`Delete ${deleting.name}?`} busy={saving} onCancel={() => setDeleting(null)}
      onConfirm={() => write("DELETE", "/" + deleting.key, {})}>
      It is removed from the concern library and SkinAI stops assessing it.
    </ConfirmDialog>}
  </section>;
}
