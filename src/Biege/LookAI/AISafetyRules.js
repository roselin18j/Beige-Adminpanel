import { useEffect, useMemo, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";

// AI safety rules (spec module 13): rule list, IF/THEN rule builder, rule tester and scan replay.
const base = "api/admin/v1/ai/rules";
const modules = { skin: "SkinAI", look: "LookAI", both: "Both" };
const fieldOptions = {
  "flag.pregnant": { label: "Pregnant or breastfeeding", kind: "boolean" },
  "flag.sensitive": { label: "Sensitive skin", kind: "boolean" },
  "flag.allergies": { label: "Allergies", kind: "list" },
  age_range: { label: "Age range", kind: "text" },
  skin_type: { label: "Skin type", kind: "text" },
  referral: { label: "Concern above dermatologist threshold", kind: "boolean" },
  concern: { label: "Concern score", kind: "number", keyed: "Concern key (e.g. acne)" },
  answer: { label: "Question answer", kind: "text", keyed: "Question key (e.g. age)" },
  "product.tags": { label: "Product tags", kind: "list" },
  "product.ingredients": { label: "Product ingredients", kind: "list" },
  "recommendation.tags": { label: "Other recommended products' tags", kind: "list" },
};
const operatorLabels = { equals: "equals", not_equals: "does not equal", contains: "contains", gt: "greater than", lt: "less than", in: "is in list" };
const operatorsFor = (kind) => kind === "boolean" ? ["equals", "not_equals"]
  : kind === "number" ? ["equals", "not_equals", "gt", "lt"] : ["equals", "not_equals", "contains", "in"];
const actionLabels = {
  exclude_tag: "Exclude products with tag",
  exclude_ingredient: "Exclude products containing ingredient",
  allow_only_tag: "Allow only products with tag",
  keep_one: "Keep only one product from tag group",
  note: "Add note to products with tag",
  warning: "Show a warning",
  derm_banner: "Show dermatologist banner",
};
const errorText = (failure, fallback) => failure.response?.data?.message || fallback;

const newClause = () => ({ field: "flag.pregnant", operator: "equals", value: true });
const emptyRule = () => ({ name: "", module: "skin", active: true, customerMessage: "",
  condition: { logic: "all", groups: [] }, actions: [{ type: "exclude_tag", values: [] }] });

function summarizeClause({ field, key, operator, value }) {
  const label = fieldOptions[field]?.label || field;
  const shown = typeof value === "boolean" ? (value ? "yes" : "no") : Array.isArray(value) ? value.join(", ") : value;
  return `${label}${key ? ` (${key})` : ""} ${operatorLabels[operator]} ${shown}`;
}

export function summarizeCondition(condition) {
  if (!condition?.groups?.length) return "Always";
  const joiner = condition.logic === "any" ? " OR " : " AND ";
  return condition.groups.map(({ logic, clauses }) => {
    const text = clauses.map(summarizeClause).join(logic === "any" ? " or " : " and ");
    return condition.groups.length > 1 && clauses.length > 1 ? `(${text})` : text;
  }).join(joiner);
}

export function summarizeActions(actions) {
  return actions.map(({ type, values, fromAllergies, text }) => {
    const terms = [...(values || []), ...(fromAllergies ? ["customer's allergies"] : [])].join(", ");
    return `${actionLabels[type]}${terms ? `: ${terms}` : ""}${text && type !== "note" ? ` "${text}"` : ""}`;
  }).join("; ");
}

function ClauseEditor({ clause, onChange, onRemove }) {
  const meta = fieldOptions[clause.field];
  const changeField = (field) => {
    const kind = fieldOptions[field].kind;
    onChange({ field, operator: operatorsFor(kind)[0], value: kind === "boolean" ? true : kind === "number" ? 0.5 : "",
      ...(fieldOptions[field].keyed ? { key: "" } : {}) });
  };
  return <div className="row g-2 align-items-end mb-2">
    <label className="col-md-3 small">Field
      <select className="form-select form-select-sm" value={clause.field} onChange={(event) => changeField(event.target.value)}>
        {Object.entries(fieldOptions).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </label>
    {meta.keyed && <label className="col-md-2 small">{meta.keyed}
      <input className="form-control form-control-sm" required maxLength={80} value={clause.key || ""}
        onChange={(event) => onChange({ ...clause, key: event.target.value })} />
    </label>}
    <label className="col-md-2 small">Operator
      <select className="form-select form-select-sm" value={clause.operator} onChange={(event) => onChange({ ...clause, operator: event.target.value })}>
        {operatorsFor(meta.kind).map((value) => <option key={value} value={value}>{operatorLabels[value]}</option>)}
      </select>
    </label>
    <label className="col-md-3 small">Value
      {meta.kind === "boolean"
        ? <select className="form-select form-select-sm" value={String(clause.value)} onChange={(event) => onChange({ ...clause, value: event.target.value === "true" })}>
          <option value="true">Yes</option><option value="false">No</option>
        </select>
        : <input className="form-control form-control-sm" required type={meta.kind === "number" ? "number" : "text"}
          step="0.01" maxLength={300} placeholder={clause.operator === "in" ? "Comma separated" : ""}
          value={Array.isArray(clause.value) ? clause.value.join(", ") : clause.value}
          onChange={(event) => onChange({ ...clause, value: event.target.value })} />}
    </label>
    <div className="col-md-2"><button type="button" className="btn btn-sm btn-outline-danger" onClick={onRemove}>Remove condition</button></div>
  </div>;
}

function RuleForm({ initial, saving, onSave, onCancel, onDraft }) {
  const [rule, setRule] = useState(initial);
  useEffect(() => { onDraft(rule); }, [rule, onDraft]);
  const setCondition = (condition) => setRule({ ...rule, condition });
  const groups = rule.condition.groups;
  const updateGroup = (index, group) => setCondition({ ...rule.condition, groups: groups.map((entry, at) => at === index ? group : entry) });
  const updateAction = (index, action) => setRule({ ...rule, actions: rule.actions.map((entry, at) => at === index ? action : entry) });

  return <form className="card card-body mb-4" onSubmit={(event) => { event.preventDefault(); onSave(rule); }}>
    <h2 className="h5">{initial.id ? `Edit rule: ${initial.name}` : "New safety rule"}</h2>
    {initial.locked && <p className="small text-muted">This is a core rule. It can be edited or turned off, but not deleted.</p>}
    <fieldset disabled={saving}>
      <div className="row g-2 mb-3">
        <label className="col-md-5">Rule name
          <input className="form-control" required maxLength={120} value={rule.name} onChange={(event) => setRule({ ...rule, name: event.target.value })} />
        </label>
        <label className="col-md-3">Applies to
          <select className="form-select" value={rule.module} onChange={(event) => setRule({ ...rule, module: event.target.value })}>
            {Object.entries(modules).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="col-md-2 form-check mt-4 ms-2">
          <input type="checkbox" className="form-check-input" checked={rule.active} onChange={(event) => setRule({ ...rule, active: event.target.checked })} /> Active
        </label>
      </div>

      <h3 className="h6">IF</h3>
      {!groups.length && <p className="small text-muted">No conditions: the rule applies to every scan.</p>}
      {groups.length > 1 && <label className="small mb-2">Combine groups with{" "}
        <select className="form-select form-select-sm d-inline-block w-auto" value={rule.condition.logic}
          onChange={(event) => setCondition({ ...rule.condition, logic: event.target.value })}>
          <option value="all">AND</option><option value="any">OR</option>
        </select>
      </label>}
      {groups.map((group, groupIndex) => <fieldset key={groupIndex} className="border rounded p-2 mb-2">
        <legend className="h6 float-none w-auto px-1 small">Group {groupIndex + 1}: match{" "}
          <select className="form-select form-select-sm d-inline-block w-auto" value={group.logic}
            onChange={(event) => updateGroup(groupIndex, { ...group, logic: event.target.value })}>
            <option value="all">all conditions (AND)</option><option value="any">any condition (OR)</option>
          </select>
        </legend>
        {group.clauses.map((clause, clauseIndex) => <ClauseEditor key={clauseIndex} clause={clause}
          onChange={(value) => updateGroup(groupIndex, { ...group, clauses: group.clauses.map((entry, at) => at === clauseIndex ? value : entry) })}
          onRemove={() => {
            const clauses = group.clauses.filter((_, at) => at !== clauseIndex);
            if (clauses.length) updateGroup(groupIndex, { ...group, clauses });
            else setCondition({ ...rule.condition, groups: groups.filter((_, at) => at !== groupIndex) });
          }} />)}
        <button type="button" className="btn btn-sm btn-outline-secondary" disabled={group.clauses.length >= 10}
          onClick={() => updateGroup(groupIndex, { ...group, clauses: [...group.clauses, newClause()] })}>Add condition</button>
      </fieldset>)}
      <button type="button" className="btn btn-sm btn-outline-secondary mb-3" disabled={groups.length >= 10}
        onClick={() => setCondition({ ...rule.condition, groups: [...groups, { logic: "all", clauses: [newClause()] }] })}>Add condition group</button>

      <h3 className="h6">THEN</h3>
      {rule.actions.map((action, index) => <div key={index} className="row g-2 align-items-end mb-2">
        <label className="col-md-4 small">Action
          <select className="form-select form-select-sm" value={action.type}
            onChange={(event) => updateAction(index, { type: event.target.value, values: action.values || [] })}>
            {Object.entries(actionLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        {!["warning", "derm_banner"].includes(action.type) && <label className="col-md-3 small">
          {action.type === "exclude_ingredient" ? "Ingredients" : "Tags"} (comma separated)
          <input className="form-control form-control-sm" value={(action.values || []).join(", ")}
            onChange={(event) => updateAction(index, { ...action, values: event.target.value.split(",").map((value) => value.trimStart()) })} />
        </label>}
        {action.type === "exclude_ingredient" && <label className="col-md-2 small form-check ms-2">
          <input type="checkbox" className="form-check-input" checked={Boolean(action.fromAllergies)}
            onChange={(event) => updateAction(index, { ...action, fromAllergies: event.target.checked })} /> Also customer's allergies
        </label>}
        {["note", "warning"].includes(action.type) && <label className="col-md-3 small">Text shown
          <input className="form-control form-control-sm" required maxLength={300} value={action.text || ""}
            onChange={(event) => updateAction(index, { ...action, text: event.target.value })} />
        </label>}
        <div className="col-md-1"><button type="button" className="btn btn-sm btn-outline-danger" disabled={rule.actions.length < 2}
          onClick={() => setRule({ ...rule, actions: rule.actions.filter((_, at) => at !== index) })}>Remove</button></div>
      </div>)}
      <button type="button" className="btn btn-sm btn-outline-secondary mb-3" disabled={rule.actions.length >= 10}
        onClick={() => setRule({ ...rule, actions: [...rule.actions, { type: "exclude_tag", values: [] }] })}>Add action</button>

      <label className="d-block mb-3">Message shown to the customer when the rule fires (optional)
        <input className="form-control" maxLength={300} value={rule.customerMessage || ""}
          placeholder="e.g. Retinol-free options chosen because you're pregnant"
          onChange={(event) => setRule({ ...rule, customerMessage: event.target.value })} />
      </label>
      <div className="d-flex gap-2">
        <button className="btn btn-primary">{saving ? "Saving…" : "Save rule"}</button>
        <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </fieldset>
  </form>;
}

function RuleTester({ draftRules }) {
  const [module, setModule] = useState("skin");
  const [profile, setProfile] = useState({ pregnant: false, sensitive: false, allergies: "", ageRange: "", skinType: "", referral: false, scores: "" });
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (values) => setProfile({ ...profile, ...values });

  async function test(event) {
    event.preventDefault();
    setBusy(true); setResult(null); setError("");
    try {
      // Scores are entered as "acne=0.8, redness=0.4".
      const scores = Object.fromEntries(profile.scores.split(",").map((pair) => pair.split("=").map((part) => part.trim()))
        .filter(([key, value]) => key && value));
      const data = { module, profile: { ...profile, scores }, ...(draftRules ? { rules: draftRules } : {}) };
      setResult(await makeApiRequest({ url: base + "/test", method: "POST", data }));
    } catch (failure) {
      setError(errorText(failure, "Unable to test the rules."));
    } finally { setBusy(false); }
  }

  return <form className="card card-body mt-4" onSubmit={test}>
    <h2 className="h5">Rule tester</h2>
    <p className="small">Enter a sample profile to see which rules fire and which in-stock products are removed{draftRules ? ", using your unsaved order" : ""}.</p>
    <fieldset disabled={busy} className="row g-2">
      <label className="col-md-2">Module
        <select className="form-select" value={module} onChange={(event) => setModule(event.target.value)}>
          <option value="skin">SkinAI</option><option value="look">LookAI</option>
        </select>
      </label>
      <label className="col-md-2 form-check mt-4 ms-2"><input type="checkbox" className="form-check-input" checked={profile.pregnant}
        onChange={(event) => set({ pregnant: event.target.checked })} /> Pregnant</label>
      <label className="col-md-2 form-check mt-4"><input type="checkbox" className="form-check-input" checked={profile.sensitive}
        onChange={(event) => set({ sensitive: event.target.checked })} /> Sensitive</label>
      <label className="col-md-3 form-check mt-4"><input type="checkbox" className="form-check-input" checked={profile.referral}
        onChange={(event) => set({ referral: event.target.checked })} /> Above dermatologist threshold</label>
      <label className="col-md-3">Allergies
        <input className="form-control" maxLength={300} value={profile.allergies} placeholder="Comma separated" onChange={(event) => set({ allergies: event.target.value })} />
      </label>
      <label className="col-md-3">Age range
        <select className="form-select" value={profile.ageRange} onChange={(event) => set({ ageRange: event.target.value })}>
          {["", "Under 18", "18–24", "25–34", "35–44", "45 or older"].map((value) => <option key={value} value={value}>{value || "Not given"}</option>)}
        </select>
      </label>
      <label className="col-md-3">Skin type
        <input className="form-control" maxLength={40} value={profile.skinType} placeholder="e.g. oily" onChange={(event) => set({ skinType: event.target.value })} />
      </label>
      <label className="col-md-4">Concern scores
        <input className="form-control" maxLength={300} value={profile.scores} placeholder="acne=0.8, redness=0.4" onChange={(event) => set({ scores: event.target.value })} />
      </label>
      <div className="col-12"><button className="btn btn-outline-dark">{busy ? "Testing…" : "Run test"}</button></div>
    </fieldset>
    {error && <p className="text-danger mt-2" role="alert">{error}</p>}
    {result && <div className="mt-3" aria-live="polite">
      <p>{result.eligibleCount} eligible and {result.excludedCount} excluded from the in-stock {module === "skin" ? "SkinAI" : "LookAI"} catalog.</p>
      <p><strong>Rules that fired:</strong> {result.firedRules.length ? result.firedRules.map(({ name }) => name).join(", ") : "None"}</p>
      {result.dermBanner && <p className="text-warning-emphasis">Dermatologist banner would be shown.</p>}
      {result.warnings.map((text) => <p key={text} className="text-warning-emphasis">Warning: {text}</p>)}
      {result.messages.length > 0 && <p><strong>Customer messages:</strong> {result.messages.join(" ")}</p>}
      {result.excluded.length > 0 && <><h3 className="h6">Removed products</h3><ul>
        {[...result.excluded, ...result.listRemoved].map(({ productId, name, reasons }) => <li key={productId}>{name} · {reasons.join(", ")}</li>)}
      </ul></>}
      {result.notes.length > 0 && <><h3 className="h6">Notes added (first 20 eligible products)</h3><ul>
        {result.notes.map(({ productId, name, notes }) => <li key={productId}>{name} · {notes.join(" ")}</li>)}
      </ul></>}
    </div>}
  </form>;
}

function ScanReplay({ draftRules }) {
  const [scanId, setScanId] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function replay(event) {
    event.preventDefault();
    setBusy(true); setResult(null); setError("");
    try {
      const response = await makeApiRequest({ url: `${base}/replay/${scanId.trim()}`, method: "POST",
        data: draftRules ? { rules: draftRules } : {} });
      setResult(response.products);
    } catch (failure) {
      setError(errorText(failure, "Unable to replay the scan."));
    } finally { setBusy(false); }
  }

  return <form className="card card-body mt-4" onSubmit={replay}>
    <h2 className="h5">Replay a saved scan</h2>
    <p className="small">Use a scan ID from Scan logs to compare the saved rules with {draftRules ? "your unsaved order" : "the current rules"} on that scan's recommendations.</p>
    <fieldset disabled={busy} className="d-flex gap-2 align-items-end">
      <label>Scan ID
        <input className="form-control" value={scanId} maxLength={24} pattern="[a-fA-F0-9]{24}" required onChange={(event) => setScanId(event.target.value)} />
      </label>
      <button className="btn btn-outline-dark">{busy ? "Replaying…" : "Replay scan"}</button>
    </fieldset>
    {error && <p className="text-danger mt-2" role="alert">{error}</p>}
    {result && <div className="mt-3 table-responsive" aria-live="polite">
      {!result.length ? <p>This scan had no product recommendations.</p> : <table className="table table-sm">
        <thead><tr><th>Product</th><th>Saved rules</th><th>Proposed rules</th></tr></thead>
        <tbody>{result.map(({ productId, name, available, currentReasons, proposedReasons }) => <tr key={productId}>
          <th scope="row">{name}</th>
          <td>{available ? currentReasons.join(", ") || "Eligible" : "Unavailable"}</td>
          <td>{available ? proposedReasons.join(", ") || "Eligible" : "Unavailable"}</td>
        </tr>)}</tbody>
      </table>}
    </div>}
  </form>;
}

// Strip display-only fields before sending a rule to the API.
const ruleInput = ({ id, name, module, active, condition, actions, customerMessage, locked }) => ({
  id, name, module, active, condition, customerMessage, locked,
  actions: actions.map((action) => ({ ...action, values: (action.values || []).map((value) => value.trim()).filter(Boolean) })),
});

export default function AISafetyRules({ canCreate, canEdit, canDelete, canReplay }) {
  const [rules, setRules] = useState(null);
  const [revision, setRevision] = useState(0);
  const [reload, setReload] = useState(0);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({ module: "", action: "", status: "", search: "" });
  const [dragged, setDragged] = useState(null);
  const [orderChanged, setOrderChanged] = useState(false);
  const [editDraft, setEditDraft] = useState(null);

  useEffect(() => {
    let active = true;
    makeApiRequest({ url: base, method: "GET" }).then((response) => {
      if (!active) return;
      setRules(response.rules);
      setRevision(response.revision);
      setOrderChanged(false);
    }).catch((failure) => active && setError(errorText(failure, "Unable to load safety rules.")));
    return () => { active = false; };
  }, [reload]);

  const visible = useMemo(() => (rules || []).map((rule, index) => ({ rule, priority: index + 1 })).filter(({ rule }) =>
    (!filters.module || rule.module === filters.module) &&
    (!filters.action || rule.actions.some(({ type }) => type === filters.action)) &&
    (!filters.status || String(rule.active) === filters.status) &&
    (!filters.search || rule.name.toLowerCase().includes(filters.search.toLowerCase()))), [rules, filters]);
  const filtered = Object.values(filters).some(Boolean);
  // The tester and replay use unsaved changes: a new order or the rule open in the editor.
  const draftRules = useMemo(() => {
    if (!rules || (!orderChanged && !(editing && editDraft))) return undefined;
    const list = rules.map(ruleInput);
    if (!editing || !editDraft) return list;
    const draft = ruleInput(editDraft);
    return editDraft.id ? list.map((rule) => rule.id === editDraft.id ? draft : rule) : [...list, draft];
  }, [rules, orderChanged, editing, editDraft]);

  async function request(call, success) {
    setSaving(true); setMessage(""); setError("");
    try {
      const response = await call();
      setRules(response.rules);
      setRevision(response.revision);
      setEditing(null);
      setOrderChanged(false);
      setMessage(response.auditRecorded === false ? `${success} The audit entry could not be recorded.` : success);
    } catch (failure) {
      setError(errorText(failure, "Unable to save the safety rules."));
    } finally { setSaving(false); }
  }

  const saveRule = (rule) => request(() => rule.id
    ? makeApiRequest({ url: `${base}/${rule.id}`, method: "PATCH", data: { rule: ruleInput(rule), revision } })
    : makeApiRequest({ url: base, method: "POST", data: { rule: ruleInput(rule), revision } }), "Rule saved.");
  const toggle = (rule) => request(() => makeApiRequest({ url: `${base}/${rule.id}`, method: "PATCH",
    data: { rule: ruleInput({ ...rule, active: !rule.active }), revision } }), rule.active ? "Rule turned off." : "Rule turned on.");
  const remove = (rule) => {
    if (!window.confirm(`Delete the rule "${rule.name}"?`)) return;
    request(() => makeApiRequest({ url: `${base}/${rule.id}`, method: "DELETE", data: { revision } }), "Rule deleted.");
  };
  const saveOrder = () => request(() => makeApiRequest({ url: `${base}/reorder`, method: "PATCH",
    data: { order: rules.map(({ id }) => id), revision } }), "Rule order saved.");
  const move = (from, to) => {
    if (to < 0 || to >= rules.length || from === to) return;
    const next = [...rules];
    next.splice(to, 0, next.splice(from, 1)[0]);
    setRules(next);
    setOrderChanged(true);
  };

  return <section className="container-fluid py-4">
    <h1 className="h3">AI safety rules</h1>
    <p>Rules run before any product reaches the customer, in priority order (1 runs first). The AI can never override a rule.</p>
    {message && <p role="status" className="text-success">{message}</p>}
    {error && <p role="alert" className="text-danger">{error}</p>}
    {error && <button type="button" className="btn btn-outline-secondary mb-3" onClick={() => {
      setError(""); setMessage(""); setRules(null); setEditing(null); setReload((value) => value + 1);
    }}>Reload saved rules</button>}
    {!rules && !error && <p role="status">Loading safety rules…</p>}

    {editing && <RuleForm key={editing.id || "new"} initial={editing} saving={saving} onSave={saveRule}
      onCancel={() => setEditing(null)} onDraft={setEditDraft} />}

    {rules && <>
      <div className="row g-2 mb-3 align-items-end">
        <label className="col-md-3">Search
          <input className="form-control" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} />
        </label>
        <label className="col-md-2">Applies to
          <select className="form-select" value={filters.module} onChange={(event) => setFilters({ ...filters, module: event.target.value })}>
            <option value="">All</option>{Object.entries(modules).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="col-md-3">Action
          <select className="form-select" value={filters.action} onChange={(event) => setFilters({ ...filters, action: event.target.value })}>
            <option value="">All</option>{Object.entries(actionLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="col-md-2">Status
          <select className="form-select" value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
            <option value="">All</option><option value="true">Active</option><option value="false">Inactive</option>
          </select>
        </label>
        <div className="col-md-2 d-flex gap-2">
          {canCreate && !editing && <button type="button" className="btn btn-primary" disabled={saving || rules.length >= 100}
            onClick={() => setEditing(emptyRule())}>Add rule</button>}
        </div>
      </div>
      {filtered && <p className="small text-muted">Clear the filters to reorder rules.</p>}
      {orderChanged && <div className="alert alert-info d-flex gap-2 align-items-center">
        The new order is not saved yet.
        <button type="button" className="btn btn-sm btn-primary" disabled={saving} onClick={saveOrder}>Save order</button>
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setReload((value) => value + 1)}>Discard</button>
      </div>}
      <div className="table-responsive">
        <table className="table table-sm align-middle">
          <thead><tr><th>Priority</th><th>Rule</th><th>Applies to</th><th>Condition</th><th>Action</th><th>Active</th><th>Last edited</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
          <tbody>
            {!visible.length && <tr><td colSpan={8}>No rules match.</td></tr>}
            {visible.map(({ rule, priority }) => {
              const index = priority - 1;
              const reorder = canEdit && !filtered && !saving;
              return <tr key={rule.id} draggable={reorder}
                onDragStart={() => setDragged(index)} onDragOver={(event) => reorder && event.preventDefault()}
                onDrop={() => { if (dragged !== null) move(dragged, index); setDragged(null); }}
                style={reorder ? { cursor: "grab" } : undefined}>
                <td>
                  {priority}
                  {reorder && <span className="ms-1 text-nowrap">
                    <button type="button" className="btn btn-link btn-sm p-0" aria-label={`Move ${rule.name} up`} disabled={index === 0} onClick={() => move(index, index - 1)}>↑</button>
                    <button type="button" className="btn btn-link btn-sm p-0" aria-label={`Move ${rule.name} down`} disabled={index === rules.length - 1} onClick={() => move(index, index + 1)}>↓</button>
                  </span>}
                </td>
                <th scope="row">{rule.name}{rule.locked && <span className="badge bg-secondary ms-1">Core</span>}</th>
                <td>{modules[rule.module]}</td>
                <td className="small">{summarizeCondition(rule.condition)}</td>
                <td className="small">{summarizeActions(rule.actions)}</td>
                <td>{canEdit
                  ? <div className="form-check form-switch"><input className="form-check-input" type="checkbox" role="switch" checked={rule.active}
                    disabled={saving || orderChanged} aria-label={`${rule.name} active`} onChange={() => toggle(rule)} /></div>
                  : rule.active ? "Yes" : "No"}</td>
                <td className="small">{rule.updatedBy ? `${rule.updatedBy}, ${new Date(rule.updatedAt).toLocaleString()}` : "Default"}</td>
                <td className="text-nowrap">
                  {canEdit && <button type="button" className="btn btn-sm btn-outline-dark me-1" disabled={saving || orderChanged}
                    onClick={() => setEditing(JSON.parse(JSON.stringify(rule)))}>Edit</button>}
                  {canDelete && !rule.locked && <button type="button" className="btn btn-sm btn-outline-danger" disabled={saving || orderChanged}
                    onClick={() => remove(rule)}>Delete</button>}
                </td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
      <RuleTester draftRules={draftRules} />
      {canReplay && <ScanReplay draftRules={draftRules} />}
    </>}
  </section>;
}
