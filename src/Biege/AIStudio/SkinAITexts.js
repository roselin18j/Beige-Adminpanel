import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";

const url = "api/admin/v1/ai/texts";
const labels = {
  intro: "Questionnaire introduction",
  consent: "Additional consent text",
  disclaimer: "Assessment disclaimer",
  lowConfidence: "Low-confidence message",
  referral: "Dermatologist referral message",
  noRecommendations: "No products found",
};

export default function SkinAITexts({ canEdit }) {
  const [form, setForm] = useState(null);
  const [reload, setReload] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    makeApiRequest({ url, method: "GET" }).then((result) => {
      if (active) setForm({ skinTexts: result.skinTexts, revision: result.revision, rescanDays: result.rescanDays ?? 30 });
    }).catch((failure) => {
      if (active) setError(failure.response?.data?.message || "Unable to load SkinAI text.");
    });
    return () => { active = false; };
  }, [reload]);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await makeApiRequest({ url, method: "PATCH", data: { ...form, rescanDays: Number(form.rescanDays) } });
      setForm({ skinTexts: result.skinTexts, revision: result.revision, rescanDays: result.rescanDays });
      setNotice(result.auditRecorded ? "SkinAI text saved." : "Text saved. Audit logging failed.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save SkinAI text.");
    } finally {
      setSaving(false);
    }
  }

  return <section className="container-fluid py-3">
    <h1 className="h3">SkinAI customer text</h1>
    {error && <div className="text-danger mb-3" role="alert">{error}
      <button className="btn btn-link btn-sm" type="button" onClick={() => {
        setError("");
        setNotice("");
        setReload((value) => value + 1);
      }}>Reload saved text</button>
    </div>}
    {notice && <p role="status">{notice}</p>}
    {!form && !error && <p role="status">Loading SkinAI text…</p>}
    {form && <form onSubmit={save} className="card card-body">
      <fieldset disabled={!canEdit || saving}>
        {Object.entries(labels).map(([key, label]) => (
          <label key={key} className="d-block mb-3">{label}
            <textarea className="form-control" maxLength={600} rows={2} value={form.skinTexts[key]}
              required={key !== "consent"} onChange={(event) => setForm({
                ...form, skinTexts: { ...form.skinTexts, [key]: event.target.value },
              })} />
          </label>
        ))}
        <label className="d-block mb-3">Re-scan reminder (days after a scan)
          <input type="number" className="form-control" min={7} max={365} required value={form.rescanDays}
            onChange={(event) => setForm({ ...form, rescanDays: event.target.value })} />
        </label>
        {canEdit && <button className="btn btn-dark">{saving ? "Saving…" : "Save SkinAI text"}</button>}
      </fieldset>
    </form>}
  </section>;
}
