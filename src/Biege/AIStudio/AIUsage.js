import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { readableLabel } from "../labels";
import { Bars, Card, Empty, Field, Loading, Notice, SaveBar, SectionHead, Stat, Switch } from "./ui";

const endpoint = "api/admin/v1/ai";
const ratio = (value) => ((value || 0)).toFixed(1) + "%";
const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const count = (value) => (value || 0).toLocaleString("en-IN");
const money = (paise) => currency.format((paise || 0) / 100);
const moduleName = (mode) => mode === "skin" ? "SkinAI" : "LookAI";

function request(path, method = "GET", data) {
  return makeApiRequest({ url: endpoint + "/" + path, method, data });
}

function Limits() {
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    request("settings/limits").then(({ usage, revision, provider, advisor }) => {
      if (!active) return;
      setForm({ usage, revision, provider, advisor });
      setSaved(JSON.stringify(usage));
    }).catch((failure) => {
      if (active) setError(failure.response?.data?.message || "Unable to load AI usage limits.");
    });
    return () => { active = false; };
  }, [reload]);

  function field(key, value) {
    setForm({ ...form, usage: { ...form.usage, [key]: value } });
  }

  async function save(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const { usage, revision, auditRecorded } = await request("settings/limits", "PATCH", {
        revision: form.revision, usage: {
          ...form.usage,
          monthlyScans: form.usage.monthlyScans === "" ? null : Number(form.usage.monthlyScans) || null,
          monthlyBudgetPaise: form.usage.monthlyBudgetPaise === "" ? null : Number(form.usage.monthlyBudgetPaise) || null,
          estimatedPaisePerScan: Number(form.usage.estimatedPaisePerScan),
        },
      });
      setForm({ ...form, usage, revision });
      setSaved(JSON.stringify(usage));
      setNotice(auditRecorded ? "AI usage limits saved." : "Limits saved. Audit logging failed.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save AI usage limits.");
    } finally { setBusy(false); }
  }

  async function testModel(provider) {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const response = await request("settings/models/test", "POST", { provider });
      setNotice(response.message);
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to test the model connection.");
    } finally { setBusy(false); }
  }

  const models = form ? [["vision", "Vision model", "Reads the customer photo", form.provider],
    ["advisor", "Advisor model", "Writes the advice", form.advisor?.configured ? form.advisor : null]] : [];
  return <>
    {error && <Notice tone="bad" action="Reload settings" onAction={() => { setError(""); setReload((value) => value + 1); }}>{error}</Notice>}
    {notice && <Notice>{notice}</Notice>}
    {!form && !error && <Loading>Loading AI usage limits…</Loading>}
    {form && <>
      <Card title="Models" description="Models are chosen on the server. Test that each one answers.">
        <div className="studio-two">
          {models.map(([key, label, hint, model]) => <div key={key} className="studio-sub studio-head">
            <div><strong>{label}</strong><p className="studio-hint">{hint}</p>
              <p className="mt-1">{model ? `${model.name} · ${model.model}` : "Not set up on the server"}</p></div>
            {model && <button type="button" className="btn btn-sm btn-outline-secondary" disabled={busy} onClick={() => testModel(key)}>Test connection</button>}
          </div>)}
        </div>
      </Card>
      <form onSubmit={save}>
        <Card title="Usage limits" description="Leave a limit blank for unlimited use.">
          <fieldset disabled={busy} className="studio-stack">
            <div className="studio-fields">
              <Field className="span-4" label="Monthly requests">
                <input type="number" min={1} max={100000000} className="form-control" value={form.usage.monthlyScans ?? ""}
                  placeholder="Unlimited" onChange={(event) => field("monthlyScans", event.target.value)} />
              </Field>
              <Field className="span-4" label="Monthly spend ceiling (₹)">
                <input type="number" min={0.01} max={1000000} step={0.01} className="form-control"
                  value={form.usage.monthlyBudgetPaise === "" || form.usage.monthlyBudgetPaise === null ? "" : Number(form.usage.monthlyBudgetPaise) / 100}
                  placeholder="Unlimited" onChange={(event) => field("monthlyBudgetPaise", event.target.value === "" ? "" : Math.round(Number(event.target.value) * 100))} />
              </Field>
              <Field className="span-4" label="Estimated cost per request (₹)">
                <input type="number" min={0} max={100000} step={0.01} className="form-control"
                  value={form.usage.estimatedPaisePerScan === "" ? "" : Number(form.usage.estimatedPaisePerScan) / 100}
                  onChange={(event) => field("estimatedPaisePerScan", event.target.value === "" ? "" : Math.round(Number(event.target.value) * 100))} />
              </Field>
              <Field className="span-8" label="Alert email" hint="Gets a message at 80% and 100% of a limit. Required when a limit is set.">
                <input type="email" className="form-control" value={form.usage.alertEmail} maxLength={254}
                  required={Boolean(form.usage.monthlyScans || form.usage.monthlyBudgetPaise)}
                  onChange={(event) => field("alertEmail", event.target.value)} />
              </Field>
              <Switch className="span-4 on-line" label="Pause new scans at the limit" checked={form.usage.pauseOnLimit}
                onChange={(value) => field("pauseOnLimit", value)} />
            </div>
            <SaveBar dirty={JSON.stringify(form.usage) !== saved} saving={busy} label="Save limits" />
          </fieldset>
        </Card>
      </form>
    </>}
  </>;
}

function Retention() {
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState("");
  const snapshot = (value) => `${Number(value.scanMonths)}/${Number(value.photoDays)}`;
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    request("settings/retention").then(({ retention, revision, imagesStored }) => {
      if (!active) return;
      setForm({ ...retention, revision, imagesStored });
      setSaved(`${retention.scanMonths}/${retention.photoDays}`);
    }).catch((failure) => {
      if (!active) return;
      setFailed(true);
      setNotice(failure.response?.data?.message || "Unable to load data retention.");
    });
    return () => { active = false; };
  }, [reload]);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    setFailed(false);
    try {
      const result = await request("settings/retention", "PATCH", { scanMonths: Number(form.scanMonths), photoDays: Number(form.photoDays), revision: form.revision });
      setForm({ ...result.retention, revision: result.revision, imagesStored: form.imagesStored });
      setSaved(snapshot(result.retention));
      setNotice(result.auditRecorded ? "Data retention saved." : "Data retention saved. Audit logging failed.");
    } catch (failure) {
      setFailed(true);
      setNotice(failure.response?.data?.message || "Unable to save data retention.");
      if (failure.response?.status === 409) setReload((value) => value + 1);
    } finally { setBusy(false); }
  }

  return <form onSubmit={save}>
    <Card title="Data retention" description="Face photos are discarded unless the customer agrees to save them. Unsaved guest scans are kept for at most 90 days.">
      <div className="studio-stack">
        {notice && <Notice tone={failed ? "bad" : "good"}>{notice}</Notice>}
        {form && !form.imagesStored && <Notice tone="info">Photo retention is unavailable on this server.</Notice>}
        {form && <fieldset disabled={busy} className="studio-stack">
          <div className="studio-fields">
            <Field className="span-4" label="Keep scan results (months)" hint="From 1 to 120.">
              <input type="number" className="form-control" min={1} max={120} required value={form.scanMonths}
                onChange={(event) => setForm({ ...form, scanMonths: event.target.value })} />
            </Field>
            <Field className="span-4" label="Keep agreed photos (days)" hint="From 1 to 365.">
              <input type="number" className="form-control" min={1} max={365} required value={form.photoDays}
                onChange={(event) => setForm({ ...form, photoDays: event.target.value })} />
            </Field>
          </div>
          <SaveBar dirty={snapshot(form) !== saved} saving={busy} label="Save retention" />
        </fieldset>}
      </div>
    </Card>
  </form>;
}

export function AILimits() {
  return <section className="studio">
    <SectionHead title="Limits and data" description="Control what the assistants may spend and how long customer data is kept." />
    <Limits />
    <Retention />
  </section>;
}

// Share of "accurate" answers in a group of feedback counts.
function accuracy(key, label, items) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  if (!total) return { key, label, value: "No feedback", share: 0, total };
  const share = 100 * (items.find(({ _id }) => _id.assessment === "ACCURATE")?.count || 0) / total;
  return { key, label, value: `${ratio(share)} of ${count(total)}`, share, total };
}

export default function AIUsage() {
  const [dates, setDates] = useState({ from: "", to: "" });
  const [query, setQuery] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    request("metrics" + query).then((result) => { if (active) setData(result); })
      .catch((failure) => { if (active) setError(failure.response?.data?.message || "Unable to load AI metrics."); });
    return () => { active = false; };
  }, [query, refresh]);

  const lists = data ? [
    ["Detected concerns", data.topConcerns, ({ _id }) => readableLabel(_id)],
    ["Chosen looks", data.topLooks, ({ _id }) => readableLabel(String(_id).replaceAll("-", "_"))],
    ["Recommended products", data.topProducts, ({ name, _id }) => name || String(_id)],
    ["Removed by safety rules", data.topRemoved, ({ name, _id }) => name || String(_id)],
  ] : [];
  const tones = (data?.feedbackByTone?.length ? ["Monk 1–3", "Monk 4–6", "Monk 7–10", "Unknown"] : [])
    .map((tone) => accuracy(tone, tone, data.feedbackByTone.filter(({ _id }) => _id.tone === tone))).filter(({ total }) => total);

  return <section className="studio">
    <SectionHead title="Usage and metrics" description="How much the assistants are used, what they cost and what they sell.">
      <form className="studio-row" onSubmit={(event) => {
        event.preventDefault();
        setError("");
        const params = new URLSearchParams(Object.entries(dates).filter(([, value]) => value));
        setQuery(params.size ? "?" + params : "");
        setRefresh((value) => value + 1);
      }}>
        {["from", "to"].map((key) => <input key={key} type="date" className="form-control w-auto" aria-label={`${readableLabel(key)} date (UTC)`} title={`${readableLabel(key)} date (UTC)`}
          value={dates[key]} onChange={(event) => setDates({ ...dates, [key]: event.target.value })} />)}
        <button type="submit" className="btn btn-outline-dark">Apply dates</button>
      </form>
    </SectionHead>
    {error && <Notice tone="bad">{error}</Notice>}
    {!data && !error && <Loading>Loading AI metrics…</Loading>}
    {data && <>
      <dl className="studio-stats">
        {data.revenue && <Stat label="Revenue from AI-led orders" value={currency.format(data.revenue.total)}
          hint={`${count(data.revenue.orders)} paid orders`} />}
        <Stat label="Saved scans to bag" value={ratio(data.conversion.scanToCart)} />
        <Stat label="Saved scans to paid order" value={ratio(data.conversion.scanToPurchase)} />
        {data.revenue && <Stat label="SkinAI revenue" value={currency.format(data.revenue.skin)} />}
        {data.revenue && <Stat label="LookAI revenue" value={currency.format(data.revenue.makeup)} />}
      </dl>
      <Card title={`Model usage in ${data.month}`}>
        <dl className="studio-stats">
          <Stat label="Model requests" value={count(data.usage.requests)} />
          <Stat label="Advisor requests" value={count(data.usage.advisorRequests)} />
          <Stat label="Provider failures" value={count(data.usage.failed)} />
          <Stat label="Input tokens" value={count(data.usage.inputTokens)} />
          <Stat label="Output tokens" value={count(data.usage.outputTokens)} />
          <Stat label="Estimated cost" value={money(data.usage.estimatedPaise)}
            hint={data.costPerScanPaise != null && `${money(data.costPerScanPaise)} per completed request`} />
        </dl>
      </Card>
      {data.funnel && <div className="studio-two">
        {[["skin", "SkinAI"], ["look", "LookAI"]].map(([module, title]) => {
          const row = data.funnel[module];
          return <Card key={module} title={`${title} drop-off`} description={`Customers who reach each step. ${ratio(row.retakeRate)} retake their photo.`}>
            <Bars rows={["started", "consent", "capture", "questions", "results"].map((key) => {
              const share = row.started ? 100 * row[key] / row.started : 0;
              return { key, label: readableLabel(key), value: key === "started" ? count(row[key]) : `${count(row[key])} (${ratio(share)})`, share };
            })} />
          </Card>;
        })}
      </div>}
      <div className={tones.length ? "studio-two" : undefined}>
        <Card title="Accuracy feedback" description="Share of customers who called the result accurate.">
          <Bars rows={["skin", "makeup"].map((mode) => accuracy(mode, moduleName(mode), data.feedback.filter(({ _id }) => _id.mode === mode)))} />
        </Card>
        {tones.length > 0 && <Card title="Accuracy by skin tone" description="Unknown means no Monk level was confirmed or estimated.">
          <Bars rows={tones} />
        </Card>}
      </div>
      <div className="studio-two">
        {lists.map(([title, items = [], label]) => {
          const top = Math.max(1, ...items.map((item) => item.count));
          return <Card key={title} title={title}>
            {items.length ? <Bars rows={items.map((item) => ({ key: String(item._id), label: label(item), value: count(item.count), share: 100 * item.count / top }))} />
              : <p className="studio-hint">None in this range.</p>}
          </Card>;
        })}
      </div>
      <Card flush title="Daily completed scans">
        {data.daily.length === 0 ? <Empty title="No scans in this range">Choose other dates.</Empty> : <div className="table-responsive" style={{ maxHeight: 420 }}>
          <table className="table">
            <thead><tr><th scope="col">Date (UTC)</th><th scope="col">Module</th><th scope="col" className="num">Scans</th>
              <th scope="col" className="num">Average capture quality</th></tr></thead>
            <tbody>{data.daily.map(({ _id, scans, averageQuality }) => <tr key={_id.date + _id.mode}>
              <td>{_id.date}</td><td>{moduleName(_id.mode)}</td><td className="num">{scans}</td><td className="num">{averageQuality?.toFixed(2) ?? "—"}</td>
            </tr>)}</tbody>
          </table>
        </div>}
      </Card>
    </>}
  </section>;
}
