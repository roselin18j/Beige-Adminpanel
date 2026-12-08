import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";

const endpoint = "api/admin/v1/ai";
const ratio = (value) => ((value || 0)).toFixed(1) + "%";
const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const money = (paise) => currency.format((paise || 0) / 100);
const moduleName = (mode) => mode === "skin" ? "SkinAI" : "LookAI";

function request(path, method = "GET", data) {
  return makeApiRequest({ url: endpoint + "/" + path, method, data });
}

function Limits({ onSaved }) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    request("settings/limits").then(({ usage, revision, provider, advisor }) => {
      if (active) setForm({ usage, revision, provider, advisor });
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
      setNotice(auditRecorded ? "AI usage limits saved." : "Limits saved. Audit logging failed.");
      onSaved();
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

  return <section className="card card-body mb-3">
    <h2 className="h5">Usage limits and model</h2>
    {error && <p role="alert" className="text-danger">{error}
      <button type="button" className="btn btn-link btn-sm" onClick={() => {
        setError(""); setReload((value) => value + 1);
      }}>Reload settings</button></p>}
    {notice && <p role="status">{notice}</p>}
    {form && <form onSubmit={save}>
      <fieldset disabled={busy}>
        <p>{form.provider.name} · {form.provider.model}
          <button type="button" className="btn btn-sm btn-outline-secondary ms-2" onClick={() => testModel("vision")}>Test vision connection</button>
        </p>
        <p>Advisor · {form.advisor?.configured ? `${form.advisor.name} · ${form.advisor.model}` : "Configuration required"}
          {form.advisor?.configured && <button type="button" className="btn btn-sm btn-outline-secondary ms-2"
            onClick={() => testModel("advisor")}>Test advisor connection</button>}
        </p>
        <div className="row g-2">
          <label className="col-md-4">Monthly requests
            <input type="number" min={1} max={100000000} className="form-control" value={form.usage.monthlyScans ?? ""}
              placeholder="Unlimited" onChange={(event) => field("monthlyScans", event.target.value)} />
          </label>
          <label className="col-md-4">Monthly spend ceiling (₹)
            <input type="number" min={0.01} max={1000000} step={0.01} className="form-control"
              value={form.usage.monthlyBudgetPaise === "" || form.usage.monthlyBudgetPaise === null ? "" : Number(form.usage.monthlyBudgetPaise) / 100}
              placeholder="Unlimited" onChange={(event) => field("monthlyBudgetPaise", event.target.value === "" ? "" : Math.round(Number(event.target.value) * 100))} />
          </label>
          <label className="col-md-4">Estimated cost per request (₹)
            <input type="number" min={0} max={100000} step={0.01} className="form-control"
              value={form.usage.estimatedPaisePerScan === "" ? "" : Number(form.usage.estimatedPaisePerScan) / 100}
              onChange={(event) => field("estimatedPaisePerScan", event.target.value === "" ? "" : Math.round(Number(event.target.value) * 100))} />
          </label>
          <label className="col-md-8">Email for alerts at 80% and 100%
            <input type="email" className="form-control" value={form.usage.alertEmail} maxLength={254}
              onChange={(event) => field("alertEmail", event.target.value)} />
          </label>
          <label className="col-md-4 form-check align-self-end ps-4">
            <input className="form-check-input" type="checkbox" checked={form.usage.pauseOnLimit}
              onChange={(event) => field("pauseOnLimit", event.target.checked)} /> Pause new scans at the limit
          </label>
        </div>
        <button type="submit" className="btn btn-dark mt-3">Save limits</button>
      </fieldset>
    </form>}
  </section>;
}

function Retention() {
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    request("settings/retention").then(({ retention, revision, imagesStored }) => active && setForm({ ...retention, revision, imagesStored }))
      .catch((failure) => active && setNotice(failure.response?.data?.message || "Unable to load data retention."));
    return () => { active = false; };
  }, [reload]);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const result = await request("settings/retention", "PATCH", { scanMonths: Number(form.scanMonths), photoDays: Number(form.photoDays), revision: form.revision });
      setForm({ ...result.retention, revision: result.revision, imagesStored: form.imagesStored });
      setNotice(result.auditRecorded ? "Data retention saved." : "Data retention saved. Audit logging failed.");
    } catch (failure) {
      setNotice(failure.response?.data?.message || "Unable to save data retention.");
      if (failure.response?.status === 409) setReload((value) => value + 1);
    } finally { setBusy(false); }
  }

  return <form className="card card-body mb-3" onSubmit={save}>
    <h2 className="h5">Data retention</h2>
    <p className="small mb-2">Face photos are discarded by default. Photos saved with separate consent expire automatically. Unsaved guest scans are kept for at most 90 days.</p>
    {form && !form.imagesStored && <p className="small">Photo retention is unavailable on this server.</p>}
    {form && <fieldset disabled={busy} className="d-flex flex-wrap gap-2 align-items-end">
      <label>Keep scan results (months)
        <input type="number" className="form-control" min={1} max={120} required value={form.scanMonths}
          onChange={(event) => setForm({ ...form, scanMonths: event.target.value })} />
      </label>
      <label>Keep opted-in photos (days)
        <input type="number" className="form-control" min={1} max={365} required value={form.photoDays}
          onChange={(event) => setForm({ ...form, photoDays: event.target.value })} />
      </label>
      <button className="btn btn-dark">{busy ? "Saving…" : "Save retention"}</button>
    </fieldset>}
    {notice && <p role="status" className="mt-2 mb-0">{notice}</p>}
  </form>;
}

export default function AIUsage({ canManage }) {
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

  return <section className="container-fluid py-3">
    <h1 className="h3">AI usage and metrics</h1>
    {canManage && <Limits onSaved={() => setRefresh((value) => value + 1)} />}
    {canManage && <Retention />}
    <form className="d-flex flex-wrap align-items-end gap-2 mb-3" onSubmit={(event) => {
      event.preventDefault();
      setError("");
      const params = new URLSearchParams(Object.entries(dates).filter(([, value]) => value));
      setQuery(params.size ? "?" + params : "");
      setRefresh((value) => value + 1);
    }}>
      {["from", "to"].map((key) => <label key={key} className="text-capitalize">{key} (UTC)
        <input type="date" className="form-control" value={dates[key]} onChange={(event) => setDates({ ...dates, [key]: event.target.value })} />
      </label>)}
      <button type="submit" className="btn btn-outline-dark">Apply dates</button>
    </form>
    {error && <p className="text-danger" role="alert">{error}</p>}
    {!data && !error && <p role="status">Loading AI metrics…</p>}
    {data && <>
      <section className="card card-body mb-3">
        <h2 className="h5">Usage for {data.month}</h2>
        <p className="mb-1">{data.usage.requests || 0} model requests · {data.usage.advisorRequests || 0} advisor requests · {data.usage.failed || 0} provider failures</p>
        <p className="mb-1">{data.usage.inputTokens || 0} input tokens · {data.usage.outputTokens || 0} output tokens</p>
        <p className="mb-0">Estimated cost {money(data.usage.estimatedPaise)}
          {data.costPerScanPaise != null && ` · ${money(data.costPerScanPaise)} per completed model request`}</p>
      </section>
      {data.funnel && <section className="card card-body mb-3">
        <h2 className="h5">Scan drop-off by step</h2>
        <table className="table table-sm mb-0">
          <thead><tr>{["Module", "Started", "Consent", "Capture", "Questions", "Results", "Retake rate"].map((title) => <th key={title} scope="col">{title}</th>)}</tr></thead>
          <tbody>{["skin", "look"].map((module) => {
            const row = data.funnel[module];
            const share = (value) => row.started ? ` (${ratio(100 * value / row.started)})` : "";
            return <tr key={module}><th scope="row">{module === "skin" ? "SkinAI" : "LookAI"}</th>
              <td>{row.started}</td><td>{row.consent}{share(row.consent)}</td><td>{row.capture}{share(row.capture)}</td>
              <td>{row.questions}{share(row.questions)}</td><td>{row.results}{share(row.results)}</td><td>{ratio(row.retakeRate)}</td></tr>;
          })}</tbody>
        </table>
      </section>}
      {data.revenue && <section className="card card-body mb-3">
        <h2 className="h5">Revenue from AI-led orders</h2>
        <p className="mb-0">{currency.format(data.revenue.total)} from {data.revenue.orders} paid orders · SkinAI {currency.format(data.revenue.skin)} · LookAI {currency.format(data.revenue.makeup)}</p>
      </section>}
      <section className="card card-body mb-3">
        <h2 className="h5">Saved assessment conversion</h2>
        <p className="mb-0">To bag {ratio(data.conversion.scanToCart)} · To paid order {ratio(data.conversion.scanToPurchase)}</p>
      </section>
      <section className="card card-body mb-3">
        <h2 className="h5">Accuracy feedback</h2>
        {["skin", "makeup"].map((mode) => {
          const items = data.feedback.filter(({ _id }) => _id.mode === mode);
          const total = items.reduce((sum, { count }) => sum + count, 0);
          const positive = items.find(({ _id }) => _id.assessment === "ACCURATE")?.count || 0;
          return <p key={mode} className="mb-1">{moduleName(mode)} · {total
            ? ratio(100 * positive / total) + " positive from " + total + " responses" : "No feedback"}</p>;
        })}
      </section>
      {data.feedbackByTone?.length > 0 && <section className="card card-body mb-3">
        <h2 className="h5">Accuracy feedback by skin-tone group</h2>
        <p className="small text-muted">Scans without a confirmed or estimated Monk level are shown as Unknown.</p>
        {["Monk 1–3", "Monk 4–6", "Monk 7–10", "Unknown"].map((tone) => {
          const items = data.feedbackByTone.filter(({ _id }) => _id.tone === tone);
          const total = items.reduce((sum, { count }) => sum + count, 0);
          const positive = items.find(({ _id }) => _id.assessment === "ACCURATE")?.count || 0;
          return total ? <p key={tone} className="mb-1">{tone} · {ratio(100 * positive / total)} positive from {total} responses</p> : null;
        })}
      </section>}
      <section className="card card-body mb-3">
        <h2 className="h5">Top lists</h2>
        <div className="row">
          {[["Detected concerns", data.topConcerns, ({ _id }) => String(_id).replaceAll("_", " ")],
            ["Chosen looks", data.topLooks, ({ _id }) => _id],
            ["Recommended products", data.topProducts, ({ name, _id }) => name || String(_id)],
            ["Removed by safety rules", data.topRemoved, ({ name, _id }) => name || String(_id)]].map(([title, items = [], label]) =>
            <div key={title} className="col-md-3">
              <h3 className="h6">{title}</h3>
              {items.length ? <ol className="small">{items.map((item) => <li key={String(item._id)}>{label(item)} ({item.count})</li>)}</ol>
                : <p className="small">None in this range.</p>}
            </div>)}
        </div>
      </section>
      <section className="card card-body">
        <h2 className="h5">Daily completed scans</h2>
        {data.daily.length === 0 ? <p>No scans in this range.</p> : <table className="table">
          <thead><tr>{["Date (UTC)", "Module", "Scans", "Average capture quality"].map((title) => <th key={title} scope="col">{title}</th>)}</tr></thead>
          <tbody>{data.daily.map(({ _id, scans, averageQuality }) => <tr key={_id.date + _id.mode}>
            <td>{_id.date}</td><td>{moduleName(_id.mode)}</td><td>{scans}</td><td>{averageQuality?.toFixed(2) ?? "—"}</td>
          </tr>)}</tbody>
        </table>}
      </section>
    </>}
  </section>;
}
