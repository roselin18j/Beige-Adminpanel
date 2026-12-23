import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { readableLabel } from "../labels";
import { Card, Choice, Field, Loading, Notice, Pill, SaveBar, SectionHead, Switch } from "../AIStudio/ui";
import SampleFacePreview, { canPreviewShade } from "./SampleFacePreview";

const endpoint = "api/admin/v1/ai";
const labels = {
  perfectLimit: ["Perfect match limit (ΔE)", "Colour difference up to which a shade counts as perfect."],
  closeLimit: ["Close match limit (ΔE)", "Colour difference up to which a shade is still offered."],
  alternatives: ["Alternatives per step", "Other shades to offer, from 0 to 10."],
};
const undertones = ["warm", "neutral", "cool", "olive"].map((key) => ({ key, name: readableLabel(key) }));
const monkLevels = Array.from({ length: 10 }, (_, index) => ({ key: index + 1, name: `Monk ${index + 1}` }));
const rules = {
  preferUndertone: "Prefer the same undertone",
  neutralFallback: "Allow neutral shades as a fallback",
  blockCoolOnWarm: "Block cool base shades for warm undertones",
};
const warnings = {
  "no-close-shade": "No close shade",
  unavailable: "Product unavailable",
  tutorial: "Tutorial step",
  manual: "Manual shade selection",
};

export default function LookShadePreview({ canEdit }) {
  const [recipes, setRecipes] = useState([]);
  const [saved, setSaved] = useState("");
  const [form, setForm] = useState(null);
  const [recipeId, setRecipeId] = useState("");
  const [monk, setMonk] = useState(5);
  const [undertone, setUndertone] = useState("neutral");
  const [result, setResult] = useState(null);
  const [selectedShades, setSelectedShades] = useState({});
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const selectedRecipe = recipes.find(({ _id }) => _id === recipeId);

  async function load() {
    setError("");
    setResult(null);
    try {
      const { shadeMatching, revision } = await makeApiRequest({ url: endpoint + "/shade-match-settings", method: "GET" });
      setForm({ shadeMatching, revision });
      setSaved(JSON.stringify(shadeMatching));
      setRecipes((await makeApiRequest({ url: "look-recipes", method: "GET" })).recipes);
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to load shade settings.");
    }
  }

  useEffect(() => { load(); }, []);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    setNotice("");
    try {
      const settings = { ...form.shadeMatching };
      for (const key of Object.keys(labels)) settings[key] = Number(settings[key]);
      const { shadeMatching, revision, auditRecorded } = await makeApiRequest({
        url: endpoint + "/shade-match-settings", method: "PATCH", data: { shadeMatching: settings, revision: form.revision },
      });
      setForm({ shadeMatching, revision });
      setSaved(JSON.stringify(shadeMatching));
      setNotice(auditRecorded ? "Shade settings saved." : "Shade settings saved. Audit logging failed.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save shade settings.");
    } finally {
      setBusy(false);
    }
  }

  async function preview(event) {
    event.preventDefault();
    if (!selectedRecipe || busy) return;
    setBusy(true);
    setError("");
    setResult(null);
    setSelectedShades({});
    try {
      const response = await makeApiRequest({
        url: endpoint + "/looks/" + recipeId + "/preview", method: "POST", data: { monk, undertone },
      });
      setResult({ recipe: selectedRecipe, data: response });
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to preview shades.");
    } finally {
      setBusy(false);
    }
  }

  function update(key, value) {
    setForm({ ...form, shadeMatching: { ...form.shadeMatching, [key]: value } });
  }

  const visibleResult = selectedRecipe && result?.recipe === selectedRecipe ? result.data : null;
  const previewShades = (visibleResult?.steps || []).flatMap(({ _id, role, shades }) => {
    if (!canPreviewShade(role)) return [];
    const color = shades.find(({ id }) => id === selectedShades[_id]) || shades[0];
    return /^#[0-9a-f]{6}$/i.test(color?.hex) ? [{ role, hex: color.hex }] : [];
  });

  return <section className="studio">
    <SectionHead title="Shade matching" description="How closely a product shade must match the customer, and a preview on a sample face." />
    {error && <Notice tone="bad" action="Reload settings" onAction={load}>{error}</Notice>}
    {notice && <Notice>{notice}</Notice>}
    {!form && !error && <Loading>Loading shade settings…</Loading>}
    {form && <form onSubmit={save}>
      <fieldset disabled={busy || !canEdit} className="studio-stack">
        <Card title="Matching rules" description="A lower ΔE means the two colours look more alike.">
          <div className="studio-fields">
            {Object.entries(labels).map(([key, [label, hint]]) => (
              <Field key={key} className="span-4" label={label} hint={hint}>
                <input className="form-control" type="number" required value={form.shadeMatching[key]} min="0"
                  max={key === "alternatives" ? 10 : 100} step={key === "alternatives" ? 1 : "any"}
                  onChange={(event) => update(key, event.target.value)} />
              </Field>
            ))}
            {Object.entries(rules).map(([key, label]) => <Switch key={key} className="span-4" label={label}
              checked={form.shadeMatching[key]} onChange={(value) => update(key, value)} />)}
          </div>
        </Card>
        {canEdit && <SaveBar dirty={JSON.stringify(form.shadeMatching) !== saved} saving={busy} label="Save shade settings" />}
      </fieldset>
    </form>}
    {form && <Card title="Try it on a sample face" description="Uses the saved settings above.">
      <form onSubmit={preview}>
        <fieldset disabled={busy || !recipes.length} className="studio-fields">
          <Choice className="span-4" label="Look recipe" required value={recipeId} placeholder="Select a recipe"
            choices={recipes.map(({ _id, name }) => ({ key: _id, name }))} onChange={(id) => { setRecipeId(id); setResult(null); }} />
          <Choice className="span-3" label="Skin tone" value={monk} choices={monkLevels} onChange={(value) => { setMonk(Number(value)); setResult(null); }} />
          <Choice className="span-3" label="Undertone" value={undertone} choices={undertones} onChange={(value) => { setUndertone(value); setResult(null); }} />
          <div className="span-2 on-line"><button type="submit" className="btn btn-dark w-100" disabled={!selectedRecipe}>Preview</button></div>
        </fieldset>
      </form>
      {visibleResult && <div className="row g-4 mt-1">
        <div className="col-12 col-md-5"><SampleFacePreview key={recipeId} shades={previewShades} /></div>
        <div className="col-12 col-md-7 studio-stack" aria-live="polite">
          <div className="studio-row">Customer skin tone <Swatch color={visibleResult.reference} /></div>
          <div className="studio-card">
            {visibleResult.steps.map(({ _id, title, role, product, status, shades, required }) => <div key={_id} className="studio-item studio-card-body">
              <strong>{title}</strong>{required === false && " (optional)"}
              {product && <div className="studio-hint">{product}</div>}
              {shades.length > 0 ? <div className="studio-stack mt-2" style={{ gap: 8 }}>
                {shades.map(({ id, label, hex, deltaE, match, productName }) => {
                  const description = [!product && productName, label].filter(Boolean).join(" · ");
                  const selected = (selectedShades[_id] || shades[0].id) === id;
                  return <div key={id} className="studio-row">
                    {canPreviewShade(role) && shades.length > 1
                      ? <button type="button" className={`btn btn-sm d-inline-flex align-items-center gap-2 ${selected ? "btn-dark" : "btn-outline-dark"}`}
                        aria-label={`Preview ${description} for ${title}`} aria-pressed={selected}
                        onClick={() => setSelectedShades((current) => ({ ...current, [_id]: id }))}>
                        <Swatch color={hex} /> {description}
                      </button>
                      : <span className="d-inline-flex align-items-center gap-2"><Swatch color={hex} /> {description}</span>}
                    {match && <Pill tone={match === "perfect" ? "good" : ""}>{readableLabel(match)} match</Pill>}
                    {Number.isFinite(deltaE) && <span className="studio-hint">ΔE {deltaE.toFixed(2)}</span>}
                  </div>;
                })}
              </div> : <p className={status === "no-close-shade" ? "text-danger" : "studio-hint"}>{warnings[status]}</p>}
            </div>)}
          </div>
          <small className="studio-hint">Monk Skin Tone Scale by Ellis Monk and Google, CC BY 4.0.</small>
        </div>
      </div>}
    </Card>}
  </section>;
}

function Swatch({ color }) {
  return <span className="d-inline-block border rounded-circle align-middle"
    style={{ width: 20, height: 20, backgroundColor: color }} aria-hidden="true" />;
}
