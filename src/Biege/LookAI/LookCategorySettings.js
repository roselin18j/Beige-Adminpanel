import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";

const url = "api/admin/v1/ai/look-categories";
const fixedKeys = new Set(["everyday", "celebrity-inspired"]);
const monthNames = Array.from({ length: 12 }, (_, index) =>
  new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2000, index, 2))));

export default function LookCategorySettings({ canEdit }) {
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(null);
  const [saving, setSaving] = useState(false);
  const [reload, setReload] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    makeApiRequest({ method: "GET", url }).then((result) => {
      if (active) setData(result);
    }).catch((failure) => {
      if (active) setError(failure.response?.data?.message || "Unable to load look categories.");
    });
    return () => { active = false; };
  }, [reload]);

  function update(index, values) {
    setData({ ...data, categories: data.categories.map((category, position) => position === index ? { ...category, ...values } : category) });
  }

  function move(index, offset) {
    const categories = [...data.categories];
    [categories[index], categories[index + offset]] = [categories[index + offset], categories[index]];
    setData({ ...data, categories });
    setOpen(index + offset);
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const categories = data.categories.map(({ isNew, ...category }) => category);
      const result = await makeApiRequest({ method: "PATCH", url, data: { categories, revision: data.revision } });
      setData(result);
      setNotice(result.auditRecorded ? "Look categories saved." : "Look categories saved. Audit logging failed.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save look categories.");
    } finally {
      setSaving(false);
    }
  }

  return <section className="container-fluid py-3">
    <h1 className="h3">LookAI categories</h1>
    {error && <div className="text-danger mb-2" role="alert">{error}
      <button type="button" className="btn btn-link btn-sm" onClick={() => {
        setError(""); setNotice(""); setData(null); setOpen(null); setReload((value) => value + 1);
      }}>Reload categories</button>
    </div>}
    {notice && <p role="status">{notice}</p>}
    {!data && !error && <p role="status">Loading categories…</p>}
    {data && <form onSubmit={save}>
      <fieldset disabled={saving}>
        <div className="list-group mb-3">
          {data.categories.map((category, index) => {
            const expanded = open === index;
            return <div key={index} className="list-group-item">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <button type="button" className="btn btn-link text-start flex-grow-1 p-0" aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : index)}>{category.name || "New category"}</button>
                {!category.active && <span className="text-muted">Inactive</span>}
                {category.months.length > 0 && <span className="text-muted">{category.months.map((month) => monthNames[month - 1]).join(", ")}</span>}
                {canEdit && <>
                  <button type="button" className="btn btn-sm btn-outline-secondary" aria-label={"Move " + category.name + " up"}
                    disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
                  <button type="button" className="btn btn-sm btn-outline-secondary" aria-label={"Move " + category.name + " down"}
                    disabled={index === data.categories.length - 1} onClick={() => move(index, 1)}>↓</button>
                </>}
              </div>
              {expanded && <fieldset className="row g-2 mt-2" disabled={!canEdit}>
                <label className="col-sm-4">Internal key
                  <input className="form-control" value={category.key} required maxLength={48} pattern="[a-z][a-z0-9]*(-[a-z0-9]+)*"
                    readOnly={!category.isNew} onChange={(event) => update(index, { key: event.target.value })} />
                </label>
                <label className="col-sm-5">Display name
                  <input className="form-control" value={category.name} required maxLength={80}
                    onChange={(event) => update(index, { name: event.target.value })} />
                </label>
                <label className="col-sm-3 form-check align-self-end ps-4">
                  <input type="checkbox" className="form-check-input" checked={category.active}
                    onChange={(event) => update(index, { active: event.target.checked })} /> Active
                </label>
                <label className="col-sm-6">Cover image URL
                  <input type="url" className="form-control" value={category.coverImage} maxLength={1000}
                    onChange={(event) => update(index, { coverImage: event.target.value })} />
                </label>
                <label className="col-sm-6">Short description
                  <textarea className="form-control" value={category.description} maxLength={500}
                    onChange={(event) => update(index, { description: event.target.value })} />
                </label>
                <fieldset className="col-12">
                  <legend className="h6">Months shown in the storefront</legend>
                  <div className="d-flex flex-wrap gap-3">
                    {monthNames.map((label, offset) => {
                      const month = offset + 1;
                      return <label key={month} className="form-check">
                        <input type="checkbox" className="form-check-input" checked={category.months.includes(month)}
                          onChange={(event) => update(index, { months: event.target.checked
                            ? [...category.months, month] : category.months.filter((value) => value !== month) })} />
                        {label}
                      </label>;
                    })}
                  </div>
                  <small className="text-muted">Leave all months clear to show the category year-round.</small>
                </fieldset>
                {canEdit && !fixedKeys.has(category.key) && <div>
                  <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => {
                    setData({ ...data, categories: data.categories.filter((_, position) => index !== position) });
                    setOpen(null);
                  }}>Remove from list</button>
                </div>}
              </fieldset>}
            </div>;
          })}
        </div>
        {canEdit && <div className="d-flex gap-2">
          <button type="button" className="btn btn-outline-dark" disabled={data.categories.length >= 100} onClick={() => {
            setOpen(data.categories.length);
            setData({ ...data, categories: [...data.categories, { isNew: true,
              key: "", name: "", active: true, description: "", coverImage: "", months: [] }] });
          }}>New category</button>
          <button type="submit" className="btn btn-dark">{saving ? "Saving…" : "Save categories"}</button>
        </div>}
      </fieldset>
    </form>}
  </section>;
}
