import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import SampleFacePreview, { canPreviewShade } from "./SampleFacePreview";

const endpoint = "api/admin/v1/ai";
const labels = { perfectLimit: "Perfect match ΔE limit", closeLimit: "Close match ΔE limit", alternatives: "Alternatives per step" };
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

export default function LookShadePreview({ recipes, canEdit }) {
  const [form, setForm] = useState(null);
  const [recipeId, setRecipeId] = useState("");
  const [monk, setMonk] = useState(5);
  const [undertone, setUndertone] = useState("neutral");
  const [result, setResult] = useState(null);
  const [selectedShades, setSelectedShades] = useState({});
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const selectedRecipe = recipes?.find(({ _id }) => _id === recipeId);

  async function load() {
    setError("");
    setResult(null);
    try {
      const { shadeMatching, revision } = await makeApiRequest({ url: endpoint + "/shade-match-settings", method: "GET" });
      setForm({ shadeMatching, revision });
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

  return <section className="card card-body mt-4">
    <h2 className="h5">Shade matching</h2>
    {error && <div role="alert" className="text-danger">{error} <button type="button" className="btn btn-link btn-sm"
      disabled={busy} onClick={load}>Reload settings</button></div>}
    {notice && <p role="status">{notice}</p>}
    {form && <form onSubmit={save}>
      <fieldset disabled={busy || !canEdit}>
        <div className="row g-2">
          {Object.entries(labels).map(([key, label]) => (
            <label key={key} className="col-sm-4">{label}
              <input className="form-control" type="number" required value={form.shadeMatching[key]} min="0"
                max={key === "alternatives" ? 10 : 100} step={key === "alternatives" ? 1 : "any"}
                onChange={(event) => update(key, event.target.value)} />
            </label>
          ))}
        </div>
        {Object.entries(rules).map(([key, label]) => (
          <label key={key} className="form-check mt-2">
            <input type="checkbox" className="form-check-input" checked={form.shadeMatching[key]}
              onChange={(event) => update(key, event.target.checked)} />
            {label}
          </label>
        ))}
        {canEdit && <button type="submit" className="btn btn-dark mt-2">Save shade settings</button>}
      </fieldset>
    </form>}
    <form onSubmit={preview} className="border-top mt-3 pt-3">
      <h3 className="h6">Preview recipe shades</h3>
      <fieldset disabled={busy || !recipes?.length}>
        <div className="row g-2">
          <label className="col-sm-6">Saved recipe
            <select required className="form-select" value={recipeId} onChange={(event) => { setRecipeId(event.target.value); setResult(null); }}>
              <option value="">Select a recipe</option>
              {recipes?.map(({ _id, name }) => <option key={_id} value={_id}>{name}</option>)}
            </select>
          </label>
          <label className="col-sm-3">Monk tone
            <select className="form-select" value={monk} onChange={(event) => { setMonk(Number(event.target.value)); setResult(null); }}>
              {Array.from({ length: 10 }, (_, index) => <option key={index + 1}>{index + 1}</option>)}
            </select>
          </label>
          <label className="col-sm-3">Undertone
            <select className="form-select" value={undertone} onChange={(event) => { setUndertone(event.target.value); setResult(null); }}>
              {["warm", "neutral", "cool", "olive"].map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
        </div>
        <button type="submit" className="btn btn-outline-dark mt-2"
          disabled={!selectedRecipe}>Preview shades on sample face</button>
      </fieldset>
    </form>
    {visibleResult && <div className="row g-3 mt-2">
      <div className="col-12 col-md-5">
        <SampleFacePreview key={recipeId} shades={previewShades} />
      </div>
      <div className="col-12 col-md-7" aria-live="polite">
        <p>Reference swatch <Swatch color={visibleResult.reference} /></p>
        <ul className="list-group">
          {visibleResult.steps.map(({ _id, title, role, product, status, shades, required }) => <li key={_id} className="list-group-item">
            <strong>{title}</strong>{required === false && " (optional)"} {product && " · " + product}
            {shades.length > 0 ? <ul className="list-unstyled mt-1 mb-0">
              {shades.map(({ id, label, hex, deltaE, match, productName }) => {
                const description = [!product && productName, label].filter(Boolean).join(" · ");
                return <li key={id} className="my-1">
                  {canPreviewShade(role) && shades.length > 1
                    ? <button type="button" className="btn btn-sm btn-outline-dark me-1"
                      aria-label={`Preview ${description} for ${title}`}
                      aria-pressed={(selectedShades[_id] || shades[0].id) === id}
                      onClick={() => setSelectedShades((current) => ({ ...current, [_id]: id }))}>
                      <Swatch color={hex} /> {description}
                    </button>
                    : <><Swatch color={hex} /> {description}</>}
                  {Number.isFinite(deltaE) && ` · ΔE ${deltaE.toFixed(2)}`}
                  {match && ` · ${match} match`}
                </li>;
              })}
            </ul> : <p className={status === "no-close-shade" ? "text-danger mb-0" : "text-muted mb-0"}>{warnings[status]}</p>}
          </li>)}
        </ul>
        <small className="text-muted d-block mt-2">Monk Skin Tone Scale by Ellis Monk and Google, CC BY 4.0.</small>
      </div>
    </div>}
  </section>;
}

function Swatch({ color }) {
  return <span className="d-inline-block border rounded-circle align-middle"
    style={{ width: 20, height: 20, backgroundColor: color }} aria-hidden="true" />;
}
