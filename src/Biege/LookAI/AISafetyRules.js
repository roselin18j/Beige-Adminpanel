import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";

const conditions = {
  ALWAYS: "Every assessment",
  PREGNANCY: "Pregnancy or breastfeeding reported or unknown",
  SENSITIVITY: "Sensitivity reported or unknown",
};

const modules = { skin: "SkinAI", look: "LookAI", both: "Both modules" };
const targets = { INGREDIENT: "Ingredient contains", CONTRAINDICATION: "Contraindication contains" };
const ruleValues = ({ id, ...rule }) => rule;
let nextId = 0;
const assignIds = (rules) => rules.map((rule) => ({ ...rule, id: ++nextId }));

function RuleTester({ rules }) {
  const [profile, setProfile] = useState({ module: "skin", pregnancy: "No", sensitivity: "Rarely", allergy: "" });
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function test(event) {
    event.preventDefault();
    setBusy(true);
    setResult(null);
    setError("");
    try {
      const data = {
        ...profile,
        rules: rules.map(ruleValues),
      };
      setResult(await makeApiRequest({ url: "api/admin/v1/ai/rules/test", method: "POST", data }));
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to test the rules.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="card card-body mt-4" onSubmit={test}>
    <h2 className="h5">Test recommendation exclusions</h2>
    <fieldset disabled={busy} className="row g-2">
      <label className="col-md-4">Module
        <select className="form-select" value={profile.module}
          onChange={(event) => setProfile({ ...profile, module: event.target.value })}>
          {["skin", "look"].map((key) => <option key={key} value={key}>{modules[key]}</option>)}
        </select>
      </label>
      <label className="col-md-4">Pregnancy or breastfeeding
        <select className="form-select" value={profile.pregnancy}
          onChange={(event) => setProfile({ ...profile, pregnancy: event.target.value })}>
          {["No", "Yes", "Prefer not to say"].map((value) => <option key={value}>{value}</option>)}
        </select>
      </label>
      <label className="col-md-4">Stinging or irritation
        <select className="form-select" value={profile.sensitivity}
          onChange={(event) => setProfile({ ...profile, sensitivity: event.target.value })}>
          {["Rarely", "Sometimes", "Often"].map((value) => <option key={value}>{value}</option>)}
        </select>
      </label>
      <label className="col-md-4">Ingredient allergies
        <input className="form-control" maxLength={500} value={profile.allergy} placeholder="Separate ingredients with commas"
          onChange={(event) => setProfile({ ...profile, allergy: event.target.value })} />
      </label>
      <div><button className="btn btn-outline-dark">{busy ? "Testing…" : "Test current rules"}</button></div>
    </fieldset>
    {error && <p className="text-danger mt-2" role="alert">{error}</p>}
    {result && <div className="mt-3" aria-live="polite">
      <p>{result.eligibleCount} eligible and {result.excludedCount} excluded from the in-stock {modules[profile.module]} catalog.</p>
      {result.excluded.length > 0 && <ul>
        {result.excluded.map(({ productId, name, reasons }) => <li key={productId}>{name} · {reasons.join(", ")}</li>)}
      </ul>}
      {result.excludedCount > result.excluded.length && <p>Showing the first {result.excluded.length} excluded products.</p>}
    </div>}
  </form>;
}

function ScanReplay({ rules }) {
  const [scanId, setScanId] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function replay(event) {
    event.preventDefault();
    setBusy(true);
    setResult(null);
    setError("");
    try {
      const response = await makeApiRequest({
        url: "api/admin/v1/ai/rules/replay/" + scanId.trim(), method: "POST",
        data: { rules: rules.map(ruleValues) },
      });
      setResult(response.products);
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to replay the scan.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="card card-body mt-4" onSubmit={replay}>
    <h2 className="h5">Replay a saved scan</h2>
    <p>Use a scan ID from Scan logs to compare saved and draft rules against the original recommendations and today’s catalog.</p>
    <fieldset disabled={busy} className="d-flex gap-2 align-items-end">
      <label>Scan ID
        <input className="form-control" value={scanId} maxLength={24} pattern="[a-fA-F0-9]{24}" required
          onChange={(event) => setScanId(event.target.value)} />
      </label>
      <button className="btn btn-outline-dark">{busy ? "Replaying…" : "Replay scan"}</button>
    </fieldset>
    {error && <p className="text-danger mt-2" role="alert">{error}</p>}
    {result && <div className="mt-3 table-responsive" aria-live="polite">
      {!result.length ? <p>This scan had no product recommendations.</p> : <table className="table table-sm">
        <thead><tr><th>Product</th><th>Saved rules</th><th>Draft rules</th></tr></thead>
        <tbody>{result.map(({ productId, name, available, currentReasons, proposedReasons }) => (
          <tr key={productId}>
            <th scope="row">{name}</th>
            <td>{available ? currentReasons.join(", ") || "Eligible" : "Unavailable"}</td>
            <td>{available ? proposedReasons.join(", ") || "Eligible" : "Unavailable"}</td>
          </tr>
        ))}</tbody>
      </table>}
    </div>}
  </form>;
}

export default function AISafetyRules({ canEdit, canReplay }) {
  const [rules, setRules] = useState(null);
  const [revision, setRevision] = useState(0);
  const [reload, setReload] = useState(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    makeApiRequest({ url: "ai-safety-rules", method: "GET" }).then((response) => {
      if (!active) return;
      setRules(assignIds(response.rules));
      setRevision(response.revision);
    }).catch((failure) => {
      if (active) setError(failure.response?.data?.message || "Unable to load safety rules.");
    });
    return () => { active = false; };
  }, [reload]);

  function update(id, values) {
    setRules((current) => current.map((rule) => rule.id === id ? { ...rule, ...values } : rule));
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const data = { rules: rules.map(ruleValues), revision };
      const response = await makeApiRequest({ url: "ai-safety-rules", method: "PUT", data });
      setRevision(response.revision);
      setRules(assignIds(response.rules));
      setMessage(response.auditRecorded ? "Safety rules saved." : "Safety rules saved. The audit entry could not be recorded.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save the safety rules.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="container-fluid py-4">
      <h1 className="h3">AI safety rules</h1>
      <p>Exclude products from AI recommendations based on questionnaire answers or catalog ingredients and contraindications.</p>
      {message && <p role="status" className="text-success">{message}</p>}
      {error && <p role="alert" className="text-danger">{error}</p>}
      {error && <button type="button" className="btn btn-outline-secondary mb-3" onClick={() => {
        setError("");
        setMessage("");
        setRules(null);
        setReload((value) => value + 1);
      }}>Reload saved rules</button>}
      {!rules && !error && <p role="status">Loading safety rules…</p>}
      <p>Pregnancy and ingredient allergy checks apply automatically.</p>
      {rules?.length === 0 && <p>No additional exclusions configured.</p>}
      {rules && (
        <form onSubmit={save}>
          <fieldset disabled={saving || !canEdit}>
            {rules.map((rule, index) => (
              <fieldset key={rule.id} className="rounded border p-3 mb-3">
                <legend className="h6 float-none w-auto px-1">Rule {index + 1}</legend>
                <div className="row g-3 align-items-end">
                  <label className="col-md-3">Module
                    <select className="form-select" value={rule.module || "skin"} onChange={(event) => update(rule.id, { module: event.target.value })}>
                      {Object.entries(modules).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                  <label className="col-md-4">Apply when
                    <select className="form-select" value={rule.condition} onChange={(event) => update(rule.id, { condition: event.target.value })}>
                      {Object.entries(conditions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                  <label className="col-md-3">Field
                    <select className="form-select" value={rule.target} onChange={(event) => update(rule.id, { target: event.target.value })}>
                      {Object.entries(targets).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                  <label className="col-md-3">Search term
                    <input className="form-control" value={rule.term} minLength={2} maxLength={100} required
                      onChange={(event) => update(rule.id, { term: event.target.value })} />
                  </label>
                  <div className="col-md-2 d-flex flex-wrap align-items-center gap-2">
                    <label className="form-check mb-0">
                      <input className="form-check-input" type="checkbox" checked={rule.enabled} onChange={(event) => update(rule.id, { enabled: event.target.checked })} />
                      Enabled
                    </label>
                    {canEdit && <button type="button" className="btn btn-sm btn-outline-danger"
                      onClick={() => setRules((current) => current.filter(({ id }) => id !== rule.id))}>Remove</button>}
                  </div>
                </div>
              </fieldset>
            ))}
            {canEdit && (
              <div className="d-flex gap-2">
                <button type="button" className="btn btn-outline-secondary" disabled={rules.length >= 100} onClick={() =>
                  setRules((current) => [...current, ...assignIds([{ module: "skin", condition: "ALWAYS", target: "INGREDIENT", term: "", enabled: true }])])}>Add rule</button>
                <button type="submit" className="btn btn-primary">{saving ? "Saving…" : "Save rules"}</button>
              </div>
            )}
          </fieldset>
        </form>
      )}
      {rules && <RuleTester rules={rules} />}
      {rules && canReplay && <ScanReplay rules={rules} />}
    </section>
  );
}
