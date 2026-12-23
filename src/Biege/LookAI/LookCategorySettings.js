import { useEffect, useState } from "react";
import { FiChevronDown, FiChevronRight, FiPlus } from "react-icons/fi";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { Card, Chips, Empty, Field, Loading, MoveButtons, Notice, Pill, SaveBar, SectionHead, Switch } from "../AIStudio/ui";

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
  const [saved, setSaved] = useState("");

  useEffect(() => {
    let active = true;
    makeApiRequest({ method: "GET", url }).then((result) => {
      if (!active) return;
      setData(result);
      setSaved(JSON.stringify(result.categories));
    }).catch((failure) => {
      if (active) setError(failure.response?.data?.message || "Unable to load look categories.");
    });
    return () => { active = false; };
  }, [reload]);

  function update(index, values) {
    setData({ ...data, categories: data.categories.map((category, position) => position === index ? { ...category, ...values } : category) });
  }

  function move(from, to) {
    const categories = [...data.categories];
    [categories[from], categories[to]] = [categories[to], categories[from]];
    setData({ ...data, categories });
    setOpen(open === from ? to : open === to ? from : open);
  }

  async function save(event) {
    event.preventDefault();
    // Closed rows are not on the page, so the browser cannot check their fields.
    const incomplete = data.categories.findIndex(({ key, name }) => !key.trim() || !name.trim());
    if (incomplete >= 0) {
      setOpen(incomplete);
      setNotice("");
      setError("Every category needs an internal key and a display name.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const categories = data.categories.map(({ isNew, ...category }) => category);
      const result = await makeApiRequest({ method: "PATCH", url, data: { categories, revision: data.revision } });
      setData(result);
      setSaved(JSON.stringify(result.categories));
      setNotice(result.auditRecorded ? "Look categories saved." : "Look categories saved. Audit logging failed.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save look categories.");
    } finally {
      setSaving(false);
    }
  }

  return <section className="studio">
    <SectionHead title="Look categories" description="How looks are grouped in the storefront, in the order customers see them." />
    {error && <Notice tone="bad" action="Reload categories" onAction={() => {
      setError(""); setNotice(""); setData(null); setOpen(null); setReload((value) => value + 1);
    }}>{error}</Notice>}
    {notice && <Notice>{notice}</Notice>}
    {!data && !error && <Loading>Loading categories…</Loading>}
    {data && <form onSubmit={save}>
      <fieldset disabled={saving} className="studio-stack">
        <Card flush title={`${data.categories.length} categories`} description="Select a category to see its details."
          actions={canEdit && <button type="button" className="btn btn-outline-dark d-inline-flex align-items-center gap-2"
            disabled={data.categories.length >= 100} onClick={() => {
              setOpen(data.categories.length);
              setData({ ...data, categories: [...data.categories, { isNew: true,
                key: "", name: "", active: true, description: "", coverImage: "", months: [] }] });
            }}><FiPlus aria-hidden="true" />New category</button>}>
          {!data.categories.length && <Empty title="No categories yet">Add a category to group your looks.</Empty>}
          {data.categories.map((category, index) => {
            const expanded = open === index;
            const Arrow = expanded ? FiChevronDown : FiChevronRight;
            return <div key={index} className="studio-item">
              <div className="studio-item-head">
                <span className="studio-order">{index + 1}</span>
                <button type="button" className="studio-item-title" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : index)}>
                  <Arrow className="me-1 d-inline" aria-hidden="true" />{category.name || "New category"}
                </button>
                <span className="studio-hint">{category.months.length
                  ? [...category.months].sort((left, right) => left - right).map((month) => monthNames[month - 1]).join(", ") : "All year"}</span>
                <Pill tone={category.active ? "good" : "off"}>{category.active ? "Active" : "Inactive"}</Pill>
                {canEdit && <MoveButtons name={category.name || "category"} index={index} last={data.categories.length - 1} onMove={move} />}
              </div>
              {expanded && <fieldset className="studio-item-body studio-stack" disabled={!canEdit}>
                <div className="studio-fields">
                  <Field className="span-5" label="Display name">
                    <input className="form-control" value={category.name} required maxLength={80}
                      onChange={(event) => update(index, { name: event.target.value })} />
                  </Field>
                  <Field className="span-4" label="Internal key" hint={category.isNew ? "Lowercase words joined by -" : "Cannot be changed."}>
                    <input className="form-control" value={category.key} required maxLength={48} pattern="[a-z][a-z0-9]*(-[a-z0-9]+)*"
                      readOnly={!category.isNew} onChange={(event) => update(index, { key: event.target.value })} />
                  </Field>
                  <Switch className="span-3 on-line" label="Active" checked={category.active} onChange={(active) => update(index, { active })} />
                  <Field className="span-6" label="Short description">
                    <textarea className="form-control" value={category.description} maxLength={500}
                      onChange={(event) => update(index, { description: event.target.value })} />
                  </Field>
                  <Field className="span-6" label="Cover image URL">
                    <input type="url" className="form-control" value={category.coverImage} maxLength={1000}
                      onChange={(event) => update(index, { coverImage: event.target.value })} />
                  </Field>
                </div>
                <Chips legend="Months shown in the storefront" hint="Leave all months clear to show the category all year."
                  choices={monthNames.map((name, offset) => ({ key: offset + 1, name }))} selected={category.months}
                  onChange={(months) => update(index, { months })} />
                {canEdit && !fixedKeys.has(category.key) && <div>
                  <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => {
                    setData({ ...data, categories: data.categories.filter((_, position) => index !== position) });
                    setOpen(null);
                  }}>Remove category</button>
                </div>}
              </fieldset>}
            </div>;
          })}
        </Card>
        {canEdit && <SaveBar dirty={JSON.stringify(data.categories) !== saved} saving={saving} label="Save categories" />}
      </fieldset>
    </form>}
  </section>;
}
