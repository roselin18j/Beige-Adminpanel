import { useEffect, useState } from "react";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import { makeApiRequest } from "../../AxiosServices/apiCall";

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

  return <section className="container-fluid py-3">
    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
      <h1 className="h3">SkinAI concern library</h1>
      {canCreate && <button type="button" className="btn btn-dark" disabled={!data || saving} onClick={() => edit(null)}>New concern</button>}
    </div>
    {notice && <p role="status">{notice}</p>}
    {error && <div role="alert" className="text-danger">{error}
      <button type="button" className="btn btn-link" onClick={() => {
        setDraft(null);
        setDeleting(null);
        setData(null);
        setError("");
        setReload((value) => value + 1);
      }}>Reload concerns</button>
    </div>}
    {!data && !error && <p role="status">Loading concerns…</p>}
    {data && <>
      <label className="d-block mb-2">Search concerns
        <input className="form-control" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <div className="table-responsive">
        <table className="table align-middle">
          <thead><tr><th scope="col">Order</th><th scope="col">Concern</th><th scope="col">Key</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
          <tbody>{visible.map((concern) => {
            const { key, icon, name, active } = concern;
            const position = data.concerns.findIndex((item) => item.key === key);
            return <tr key={key} draggable={canEdit && !saving && !search.trim()}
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
              <td>{position + 1}</td>
              <td>{icon && <span aria-hidden="true">{icon} </span>}{name}</td>
              <td><code>{key}</code></td>
              <td>{canEdit
                ? <input type="checkbox" className="form-check-input" aria-label={"Active concern " + name} checked={active}
                  disabled={saving} onChange={() => write("PATCH", "/" + key, { concern: { active: !active } })} />
                : active ? "Active" : "Inactive"}</td>
              <td>
                <div className="d-flex flex-wrap gap-2">
                  <button type="button" className="btn btn-sm btn-outline-dark" disabled={saving} onClick={() => edit(concern)}>
                    {canEdit ? "Edit" : "View"}
                  </button>
                  {canEdit && !search.trim() && <>
                    <button type="button" className="btn btn-sm btn-outline-secondary" aria-label={"Move " + name + " up"}
                      disabled={saving || position === 0} onClick={() => move(position, position - 1)}>↑</button>
                    <button type="button" className="btn btn-sm btn-outline-secondary" aria-label={"Move " + name + " down"}
                      disabled={saving || position === data.concerns.length - 1} onClick={() => move(position, position + 1)}>↓</button>
                  </>}
                  {canDelete && <button type="button" className="btn btn-sm btn-outline-danger" disabled={saving}
                    onClick={() => setDeleting(concern)}>Delete</button>}
                </div>
              </td>
            </tr>;
          })}</tbody>
        </table>
      </div>
      {!visible.length && <p>No concerns found.</p>}
    </>}
    {deleting && <div className="alert alert-warning" role="alert">
      Delete {deleting.name} from the concern library?
      <div className="mt-2 d-flex gap-2">
        <button type="button" className="btn btn-sm btn-danger" disabled={saving}
          onClick={() => write("DELETE", "/" + deleting.key, {}, deleting.key === editing)}>Confirm delete</button>
        <button type="button" className="btn btn-sm btn-outline-dark" onClick={() => setDeleting(null)}>Cancel</button>
      </div>
    </div>}
    {draft && <form onSubmit={save} className="card card-body mt-3">
      <div className="d-flex justify-content-between">
        <h2 className="h5">{editing ? draft.name : "New concern"}</h2>
        <button type="button" disabled={saving} className="btn btn-sm btn-outline-secondary" onClick={() => setDraft(null)}>Close</button>
      </div>
      <fieldset disabled={saving || !editAllowed}>
        <div className="row g-2">
          <label className="col-md-4">Internal key
            <input className="form-control" value={draft.key} required maxLength={48} pattern="[a-z][a-z0-9]*(_[a-z0-9]+)*"
              readOnly={Boolean(editing)} onChange={(event) => setDraft({ ...draft, key: event.target.value })} />
          </label>
          <label className="col-md-5">Display name
            <input className="form-control" value={draft.name} required maxLength={80}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
          </label>
          <label className="col-md-3">Icon
            <input className="form-control" value={draft.icon} maxLength={15}
              onChange={(event) => setDraft({ ...draft, icon: event.target.value })} />
          </label>
          <div className="col-12">
            <span>Customer explanation</span>
            <ReactQuill theme="snow" value={draft.explanation} readOnly={saving || !editAllowed}
              modules={editorOptions} formats={editorFormats}
              onChange={(explanation) => setDraft((current) => current && ({ ...current, explanation }))} />
          </div>
          <label className="col-md-8">Linked ingredients, separated by commas
            <input className="form-control" value={draft.ingredientText} maxLength={1600}
              onChange={(event) => setDraft({ ...draft, ingredientText: event.target.value })} />
          </label>
          <label className="col-md-4">Dermatologist referral threshold
            <input className="form-control" type="number" min="0" max="1" step="0.01" value={draft.referralThreshold}
              placeholder="Off when blank" onChange={(event) => setDraft({ ...draft, referralThreshold: event.target.value })} />
          </label>
        </div>
        <h3 className="h6 mt-3">Severity bands</h3>
        {draft.bands.map((band, index) => {
          const update = (values) => setDraft({
            ...draft, bands: draft.bands.map((entry, position) => position === index ? { ...entry, ...values } : entry),
          });
          return <div key={levels[index]} className="row g-2 mb-2">
            <label className="col-md-3">{levels[index]} starts at
              <input className="form-control" type="number" min="0" max="1" step="0.01" required readOnly={index === 0}
                value={band.minimum} onChange={(event) => update({ minimum: event.target.value })} />
            </label>
            <label className="col-md-9">{levels[index]} guidance
              <input className="form-control" value={band.text} maxLength={400} onChange={(event) => update({ text: event.target.value })} />
            </label>
          </div>;
        })}
        {editAllowed && <button type="submit" className="btn btn-dark mt-3">{saving ? "Saving…" : "Save concern"}</button>}
      </fieldset>
      <aside className="card card-body mt-3" aria-label="Concern card preview">
        <h3 className="h6">Concern card preview</h3>
        <label>Sample score {previewScore.toFixed(2)}
          <input className="form-range" type="range" min="0" max="1" step="0.01" value={previewScore}
            onChange={(event) => setPreviewScore(Number(event.target.value))} />
        </label>
        <strong>{draft.icon} {draft.name || "Concern name"} · {levels[previewBand]}</strong>
        {draft.explanation && <ReactQuill theme="bubble" readOnly value={draft.explanation} modules={{ toolbar: false }} formats={editorFormats} />}
        {draft.bands[previewBand].text && <p>{draft.bands[previewBand].text}</p>}
        {draft.referralThreshold !== "" && previewScore > Number(draft.referralThreshold) &&
          <p className="alert alert-warning mb-0">A dermatologist can help assess this concern.</p>}
      </aside>
    </form>}
  </section>;
}
