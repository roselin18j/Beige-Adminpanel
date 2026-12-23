import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { Card, Choice, Field, Loading, Notice, SaveBar, SectionHead, Switch } from "./ui";

const url = "api/admin/v1/ai/capture-settings";
const groups = [
  ["Image quality", "Photos outside these limits are rejected before analysis.", [
    ["minimumQuality", "Minimum quality", "From 0 (any photo) to 1 (perfect).", 0, 1, 0.01],
    ["minimumSharpness", "Minimum sharpness", "From 0 to 300. Higher rejects more blur.", 0, 300, 0.1],
    ["minimumBrightness", "Minimum brightness", "From 0 (black) to 255 (white).", 0, 255, 1],
    ["maximumBrightness", "Maximum brightness", "From 0 (black) to 255 (white).", 0, 255, 1],
  ]],
  ["Face position", "How the face must sit inside the frame.", [
    ["minimumFaceSize", "Minimum face height", "Share of the frame, from 0.05 to 1.", 0.05, 1, 0.01],
    ["maximumFaceSize", "Maximum face height", "Share of the frame, from 0.05 to 1.", 0.05, 1, 0.01],
    ["maximumAngle", "Front angle limit", "Degrees the head may turn, from 5 to 30.", 5, 30, 1],
  ]],
];
const numbers = [...groups.flatMap(([, , fields]) => fields.map(([key]) => key)), "retakeLimit"];

export default function CaptureSettings({ canEdit }) {
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);
  const [saving, setSaving] = useState(false);

  function show({ capture, revision }) {
    setForm({ capture, revision });
    setSaved(JSON.stringify(capture));
  }

  useEffect(() => {
    let active = true;
    makeApiRequest({ url, method: "GET" }).then((result) => { if (active) show(result); }).catch((failure) => {
      if (active) setError(failure.response?.data?.message || "Unable to load capture settings.");
    });
    return () => { active = false; };
  }, [reload]);

  const setField = (key, value) => setForm({ ...form, capture: { ...form.capture, [key]: value } });

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const capture = { ...form.capture };
      for (const key of numbers) capture[key] = Number(capture[key]);
      const result = await makeApiRequest({ url, method: "PATCH", data: { capture, revision: form.revision } });
      show(result);
      setNotice(result.auditRecorded ? "Capture settings saved." : "Settings saved. Audit logging failed.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save capture settings.");
    } finally {
      setSaving(false);
    }
  }

  const number = (key, label, hint, min, max, step, className = "span-6") => <Field key={key} label={label} hint={hint} className={className}>
    <input type="number" className="form-control" value={form.capture[key]} required min={min} max={max} step={step}
      onChange={(event) => setField(key, event.target.value)} />
  </Field>;

  return <section className="studio">
    <SectionHead title="Photo capture" description="What the SkinAI camera asks for and which photos it accepts." />
    {error && <Notice tone="bad" action="Reload settings" onAction={() => {
      setError(""); setNotice(""); setForm(null); setReload((value) => value + 1);
    }}>{error}</Notice>}
    {notice && <Notice>{notice}</Notice>}
    {!form && !error && <Loading>Loading capture settings…</Loading>}
    {form && <form onSubmit={save}>
      <fieldset disabled={!canEdit || saving} className="studio-stack">
        <Card title="Views and upload" description="How customers provide their photos.">
          <div className="studio-fields">
            <Choice className="span-6" label="Required views" value={form.capture.angles} onChange={(value) => setField("angles", value)}
              choices={[{ key: "front", name: "Front only" }, { key: "three", name: "Front, left and right" }]} />
            <Switch className="span-6 on-line" label="Allow photo upload" checked={form.capture.allowUpload}
              onChange={(value) => setField("allowUpload", value)} />
          </div>
        </Card>
        <div className="studio-two">
          {groups.map(([title, description, fields]) => <Card key={title} title={title} description={description}>
            <div className="studio-fields">{fields.map((field) => number(...field))}</div>
          </Card>)}
        </div>
        <Card title="Retake guidance" description="Shown after repeated rejected photos.">
          <div className="studio-fields">
            {number("retakeLimit", "Rejected photos before guidance", "From 1 to 20.", 1, 20, 1, "span-4")}
            <Field className="span-8" label="Retake message" hint={`${form.capture.retakeMessage.length} of 400 characters`}>
              <textarea className="form-control" required maxLength={400} value={form.capture.retakeMessage}
                onChange={(event) => setField("retakeMessage", event.target.value)} />
            </Field>
          </div>
        </Card>
        {canEdit && <SaveBar dirty={JSON.stringify(form.capture) !== saved} saving={saving} label="Save capture settings" />}
      </fieldset>
    </form>}
  </section>;
}
