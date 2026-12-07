import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";

const url = "api/admin/v1/ai/capture-settings";
const fields = [
  ["minimumQuality", "Minimum quality (0–1)", 0, 1, 0.01],
  ["minimumBrightness", "Minimum brightness (0–255)", 0, 255, 1],
  ["maximumBrightness", "Maximum brightness (0–255)", 0, 255, 1],
  ["minimumSharpness", "Minimum sharpness", 0, 300, 0.1],
  ["minimumFaceSize", "Minimum face height (fraction of frame)", 0.05, 1, 0.01],
  ["maximumFaceSize", "Maximum face height (fraction of frame)", 0.05, 1, 0.01],
  ["maximumAngle", "Front angle limit in degrees", 5, 30, 1],
  ["retakeLimit", "Rejected captures before showing retake guidance", 1, 20, 1],
];

export default function CaptureSettings({ canEdit }) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    makeApiRequest({ url, method: "GET" }).then(({ capture, revision }) => {
      if (active) setForm({ capture, revision });
    }).catch((failure) => {
      if (active) setError(failure.response?.data?.message || "Unable to load capture settings.");
    });
    return () => { active = false; };
  }, [reload]);

  function setField(key, value) {
    setForm({ ...form, capture: { ...form.capture, [key]: value } });
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const capture = { ...form.capture };
      for (const [key] of fields) capture[key] = Number(capture[key]);
      const result = await makeApiRequest({ url, method: "PATCH", data: { capture, revision: form.revision } });
      setForm({ capture: result.capture, revision: result.revision });
      setNotice(result.auditRecorded ? "Capture settings saved." : "Settings saved. Audit logging failed.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save capture settings.");
    } finally {
      setSaving(false);
    }
  }

  return <section className="container-fluid py-3">
    <h1 className="h3">SkinAI capture settings</h1>
    {error && <div role="alert" className="text-danger">{error}
      <button className="btn btn-link btn-sm" type="button" onClick={() => {
        setError(""); setNotice(""); setForm(null); setReload((value) => value + 1);
      }}>Reload settings</button>
    </div>}
    {notice && <p role="status">{notice}</p>}
    {!form && !error && <p role="status">Loading capture settings…</p>}
    {form && <form className="card card-body" onSubmit={save}>
      <fieldset disabled={!canEdit || saving}>
        <div className="row g-3">
          <label className="col-md-6">Required views
            <select className="form-select" value={form.capture.angles} onChange={(event) => setField("angles", event.target.value)}>
              <option value="front">Front only</option>
              <option value="three">Front, left and right</option>
            </select>
          </label>
          <label className="col-md-6 form-check align-self-end ps-4">
            <input className="form-check-input" type="checkbox" checked={form.capture.allowUpload}
              onChange={(event) => setField("allowUpload", event.target.checked)} /> Allow photo upload
          </label>
          {fields.map(([key, label, min, max, step]) => <label key={key} className="col-md-6">{label}
            <input type="number" className="form-control" value={form.capture[key]} required min={min} max={max} step={step}
              onChange={(event) => setField(key, event.target.value)} />
          </label>)}
          <label className="col-12">Retake message
            <textarea className="form-control" required maxLength={400} value={form.capture.retakeMessage}
              onChange={(event) => setField("retakeMessage", event.target.value)} />
          </label>
        </div>
        {canEdit && <button type="submit" className="btn btn-dark mt-3">{saving ? "Saving…" : "Save capture settings"}</button>}
      </fieldset>
    </form>}
  </section>;
}
