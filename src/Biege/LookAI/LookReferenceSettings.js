import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { Card, Chips, Field, Loading, Notice, SaveBar, SectionHead, Switch } from "../AIStudio/ui";

const url = "api/admin/v1/ai/reference-settings";
const labels = { lipColor: "Lip colour", eyeColor: "Eye colour", blushColor: "Blush colour", linerStyle: "Liner style", finish: "Finish" };

export default function LookReferenceSettings({ canEdit }) {
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    makeApiRequest({ url, method: "GET" }).then((result) => {
      if (!active || !result.reference) return;
      setForm(result);
      setSaved(JSON.stringify(result.reference));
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
      const next = { ...form, ...result };
      setForm(next);
      setSaved(JSON.stringify(next.reference));
      setNotice(result.auditRecorded ? "Reference settings saved." : "Settings saved. Audit logging failed.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save the reference settings.");
    } finally { setBusy(false); }
  }

  return <section className="studio">
    <SectionHead title="Reference photos" description="Let customers upload a photo of makeup they like, so LookAI can recreate it." />
    {error && <Notice tone="bad" action="Reload settings" onAction={() => { setError(""); setReload((value) => value + 1); }}>{error}</Notice>}
    {notice && <Notice>{notice}</Notice>}
    {!form && !error && <Loading>Loading reference settings…</Loading>}
    {form && <form onSubmit={save}>
      <fieldset disabled={!canEdit || busy} className="studio-stack">
        <Card title="Uploads">
          <div className="studio-stack">
            <Switch label="Allow reference photo uploads" checked={form.reference.enabled} onChange={(enabled) => update({ enabled })} />
            <Chips legend="Makeup details to read" hint={form.reference.enabled ? "Select every detail LookAI should copy." : "Turn on uploads to change these."}
              disabled={!form.reference.enabled} choices={form.attributes.map((key) => ({ key, name: labels[key] || key }))}
              selected={form.reference.attributes} onChange={(attributes) => update({ attributes })} />
            <Field label="Upload disclaimer" hint={`${form.reference.disclaimer.length} of 400 characters`}>
              <textarea className="form-control" required maxLength={400} value={form.reference.disclaimer}
                onChange={(event) => update({ disclaimer: event.target.value })} />
            </Field>
          </div>
        </Card>
        {canEdit && <SaveBar dirty={JSON.stringify(form.reference) !== saved} saving={busy} label="Save reference settings" />}
      </fieldset>
    </form>}
  </section>;
}
