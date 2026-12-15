import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";

const url = "api/admin/v1/ai/reference-settings";
const labels = { lipColor: "Lip colour", eyeColor: "Eye colour", blushColor: "Blush colour", linerStyle: "Liner style", finish: "Finish" };

export default function LookReferenceSettings({ canEdit }) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    makeApiRequest({ url, method: "GET" }).then((result) => {
      if (active && result.reference) setForm(result);
    }).catch((failure) => {
      if (active) setError(failure.response?.data?.message || "Unable to load reference settings.");
    });
    return () => { active = false; };
  }, [reload]);

  const update = (changes) => setForm({ ...form, reference: { ...form.reference, ...changes } });

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await makeApiRequest({ url, method: "PATCH", data: { reference: form.reference, revision: form.revision } });
      setForm({ ...form, ...result });
      setNotice(result.auditRecorded ? "Reference settings saved." : "Settings saved. Audit logging failed.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save the reference settings.");
    } finally { setBusy(false); }
  }

  return <section className="card card-body mt-4">
    <h2 className="h5">Reference photos</h2>
    {error && <p role="alert" className="text-danger">{error}
      <button type="button" className="btn btn-link btn-sm" onClick={() => {
        setError(""); setReload((value) => value + 1);
      }}>Reload settings</button></p>}
    {notice && <p role="status">{notice}</p>}
    {form && <form onSubmit={save}>
      <fieldset disabled={!canEdit || busy}>
        <label className="form-check mb-3">
          <input type="checkbox" className="form-check-input" checked={form.reference.enabled}
            onChange={(event) => update({ enabled: event.target.checked })} /> Allow reference photo uploads
        </label>
        <fieldset disabled={!form.reference.enabled} className="mb-3">
          <legend className="h6">Makeup attributes to read</legend>
          <div className="d-flex flex-wrap gap-3">
            {form.attributes.map((key) => <label key={key} className="form-check">
              <input type="checkbox" className="form-check-input" checked={form.reference.attributes.includes(key)}
                onChange={(event) => update({ attributes: event.target.checked ? [...form.reference.attributes, key]
                  : form.reference.attributes.filter((value) => value !== key) })} /> {labels[key]}
            </label>)}
          </div>
        </fieldset>
        <label className="d-block">Upload disclaimer
          <textarea className="form-control" required maxLength={400} value={form.reference.disclaimer}
            onChange={(event) => update({ disclaimer: event.target.value })} />
        </label>
        {canEdit && <button type="submit" className="btn btn-dark mt-2">Save reference settings</button>}
      </fieldset>
    </form>}
  </section>;
}
