import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { Card, Field, Loading, Notice, SaveBar, SectionHead } from "./ui";

const url = "api/admin/v1/ai/texts";
const groups = [
  ["Before the scan", "Read while the customer gets started.", [
    ["intro", "Questionnaire introduction"],
    ["consent", "Additional consent text", "Optional. Added below the standard consent."],
  ]],
  ["With the results", "Read next to the assessment.", [
    ["disclaimer", "Assessment disclaimer"],
    ["lowConfidence", "Low-confidence message"],
    ["referral", "Dermatologist referral message"],
    ["noRecommendations", "No products found"],
  ]],
];

export default function SkinAITexts({ canEdit }) {
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState("");
  const [reload, setReload] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function show(result) {
    const next = { skinTexts: result.skinTexts, revision: result.revision, rescanDays: result.rescanDays ?? 30 };
    setForm(next);
    setSaved(JSON.stringify(next));
  }

  useEffect(() => {
    let active = true;
    makeApiRequest({ url, method: "GET" }).then((result) => { if (active) show(result); }).catch((failure) => {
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
      show(result);
      setNotice(result.auditRecorded ? "SkinAI text saved." : "Text saved. Audit logging failed.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save SkinAI text.");
    } finally {
      setSaving(false);
    }
  }

  return <section className="studio">
    <SectionHead title="Customer text" description="The wording customers read during a SkinAI assessment." />
    {error && <Notice tone="bad" action="Reload saved text" onAction={() => {
      setError(""); setNotice(""); setReload((value) => value + 1);
    }}>{error}</Notice>}
    {notice && <Notice>{notice}</Notice>}
    {!form && !error && <Loading>Loading SkinAI text…</Loading>}
    {form && <form onSubmit={save}>
      <fieldset disabled={!canEdit || saving} className="studio-stack">
        {groups.map(([title, description, fields]) => <Card key={title} title={title} description={description}>
          <div className="studio-fields">
            {fields.map(([key, label, hint]) => <Field key={key} className="span-6" label={label}
              hint={[hint, `${(form.skinTexts[key] || "").length} of 600 characters`].filter(Boolean).join(" ")}>
              <textarea className="form-control" maxLength={600} rows={3} value={form.skinTexts[key]} required={key !== "consent"}
                onChange={(event) => setForm({ ...form, skinTexts: { ...form.skinTexts, [key]: event.target.value } })} />
            </Field>)}
          </div>
        </Card>)}
        <Card title="Re-scan reminder" description="When to invite the customer back for another scan.">
          <div className="studio-fields">
            <Field className="span-4" label="Days after a scan" hint="From 7 to 365 days.">
              <input type="number" className="form-control" min={7} max={365} required value={form.rescanDays}
                onChange={(event) => setForm({ ...form, rescanDays: event.target.value })} />
            </Field>
          </div>
        </Card>
        {canEdit && <SaveBar dirty={JSON.stringify(form) !== saved} saving={saving} label="Save SkinAI text" />}
      </fieldset>
    </form>}
  </section>;
}
