import { useEffect, useMemo, useState } from "react";
import { FiArrowLeft, FiMenu, FiPlus, FiTrash2 } from "react-icons/fi";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { Card, Choice, ConfirmDialog, Empty, Field, IconButton, Loading, MoveButtons, Notice, Pill, SectionHead, Stat, Switch } from "../AIStudio/ui";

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
const pairs = (labels) => Object.entries(labels).map(([key, name]) => ({ key, name }));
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
  return <div className="d-flex align-items-start gap-3">
    <div className="studio-fields flex-grow-1">
      <Choice className={meta.keyed ? "span-3" : "span-4"} label="Check" value={clause.field} onChange={changeField}
        choices={Object.entries(fieldOptions).map(([key, { label }]) => ({ key, name: label }))} />
      {meta.keyed && <Field className="span-3" label={meta.keyed}>
        <input className="form-control" required maxLength={80} value={clause.key || ""} onChange={(event) => onChange({ ...clause, key: event.target.value })} />
      </Field>}
      <Choice className={meta.keyed ? "span-3" : "span-4"} label="Comparison" value={clause.operator} onChange={(operator) => onChange({ ...clause, operator })}
        choices={operatorsFor(meta.kind).map((key) => ({ key, name: operatorLabels[key] }))} />
      {meta.kind === "boolean"
        ? <Choice className="span-4" label="Value" value={String(clause.value)} choices={[{ key: "true", name: "Yes" }, { key: "false", name: "No" }]}
          onChange={(value) => onChange({ ...clause, value: value === "true" })} />
        : <Field className={meta.keyed ? "span-3" : "span-4"} label="Value">
          <input className="form-control" required type={meta.kind === "number" ? "number" : "text"}
            step="0.01" maxLength={300} placeholder={clause.operator === "in" ? "Separate with commas" : ""}
            value={Array.isArray(clause.value) ? clause.value.join(", ") : clause.value}
            onChange={(event) => onChange({ ...clause, value: event.target.value })} />
        </Field>}
    </div>
    <IconButton danger label="Remove condition" icon={FiTrash2} onClick={onRemove} />
  </div>;
}

function RuleForm({ initial, saving, onSave, onCancel, onDraft }) {
  const [rule, setRule] = useState(initial);
  useEffect(() => { onDraft(rule); }, [rule, onDraft]);
  const setCondition = (condition) => setRule({ ...rule, condition });
  const groups = rule.condition.groups;
  const updateGroup = (index, group) => setCondition({ ...rule.condition, groups: groups.map((entry, at) => at === index ? group : entry) });
  const updateAction = (index, action) => setRule({ ...rule, actions: rule.actions.map((entry, at) => at === index ? action : entry) });

  return <form onSubmit={(event) => { event.preventDefault(); onSave(rule); }}>
    <fieldset disabled={saving} className="studio-stack">
      {initial.locked && <Notice tone="info">This is a core rule. It can be edited or turned off, but not deleted.</Notice>}
      <Card title="Details">
        <div className="studio-fields">
          <Field className="span-6" label="Rule name">
            <input className="form-control" required maxLength={120} value={rule.name} onChange={(event) => setRule({ ...rule, name: event.target.value })} />
          </Field>
          <Choice className="span-3" label="Applies to" value={rule.module} choices={pairs(modules)} onChange={(module) => setRule({ ...rule, module })} />
          <Switch className="span-3 on-line" label="Active" checked={rule.active} onChange={(active) => setRule({ ...rule, active })} />
        </div>
      </Card>

      <Card title="If" description={groups.length ? "When this is true about the customer or product." : "No conditions: the rule applies to every scan."}
        actions={<button type="button" className="btn btn-sm btn-outline-dark" disabled={groups.length >= 10}
          onClick={() => setCondition({ ...rule.condition, groups: [...groups, { logic: "all", clauses: [newClause()] }] })}>Add condition group</button>}>
        <div className="studio-stack">
          {groups.length > 1 && <Choice label="Between groups" value={rule.condition.logic} onChange={(logic) => setCondition({ ...rule.condition, logic })}
            choices={[{ key: "all", name: "Every group must match (AND)" }, { key: "any", name: "Any group can match (OR)" }]} />}
          {!groups.length && <p className="studio-hint">Add a condition group to limit when the rule runs.</p>}
          {groups.map((group, groupIndex) => <div key={groupIndex} className="studio-sub studio-stack">
            <div className="studio-head">
              <strong>Group {groupIndex + 1}</strong>
              <select className="form-select w-auto" aria-label={`How conditions in group ${groupIndex + 1} combine`} value={group.logic}
                onChange={(event) => updateGroup(groupIndex, { ...group, logic: event.target.value })}>
                <option value="all">Match all conditions (AND)</option><option value="any">Match any condition (OR)</option>
              </select>
            </div>
            {group.clauses.map((clause, clauseIndex) => <ClauseEditor key={clauseIndex} clause={clause}
              onChange={(value) => updateGroup(groupIndex, { ...group, clauses: group.clauses.map((entry, at) => at === clauseIndex ? value : entry) })}
              onRemove={() => {
                const clauses = group.clauses.filter((_, at) => at !== clauseIndex);
                if (clauses.length) updateGroup(groupIndex, { ...group, clauses });
                else setCondition({ ...rule.condition, groups: groups.filter((_, at) => at !== groupIndex) });
              }} />)}
            <div><button type="button" className="btn btn-sm btn-outline-secondary" disabled={group.clauses.length >= 10}
              onClick={() => updateGroup(groupIndex, { ...group, clauses: [...group.clauses, newClause()] })}>Add condition</button></div>
          </div>)}
        </div>
      </Card>

      <Card title="Then" description="What happens to the recommendations."
        actions={<button type="button" className="btn btn-sm btn-outline-dark" disabled={rule.actions.length >= 10}
          onClick={() => setRule({ ...rule, actions: [...rule.actions, { type: "exclude_tag", values: [] }] })}>Add action</button>}>
        <div className="studio-stack">
          {rule.actions.map((action, index) => <div key={index} className="studio-sub d-flex align-items-start gap-3">
            <div className="studio-fields flex-grow-1">
              <Choice className="span-4" label="Action" value={action.type} choices={pairs(actionLabels)}
                onChange={(type) => updateAction(index, { type, values: action.values || [] })} />
              {!["warning", "derm_banner"].includes(action.type) && <Field className="span-4"
                label={action.type === "exclude_ingredient" ? "Ingredients" : "Tags"} hint="Separate with commas.">
                <input className="form-control" value={(action.values || []).join(", ")}
                  onChange={(event) => updateAction(index, { ...action, values: event.target.value.split(",").map((value) => value.trimStart()) })} />
              </Field>}
              {action.type === "exclude_ingredient" && <Switch className="span-4 on-line" label="Also the customer's allergies"
                checked={Boolean(action.fromAllergies)} onChange={(fromAllergies) => updateAction(index, { ...action, fromAllergies })} />}
              {["note", "warning"].includes(action.type) && <Field className="span-4" label="Text shown">
                <input className="form-control" required maxLength={300} value={action.text || ""}
                  onChange={(event) => updateAction(index, { ...action, text: event.target.value })} />
              </Field>}
            </div>
            <IconButton danger label={`Remove action ${index + 1}`} icon={FiTrash2} disabled={rule.actions.length < 2}
              onClick={() => setRule({ ...rule, actions: rule.actions.filter((_, at) => at !== index) })} />
          </div>)}
          <Field label="Message to the customer" hint="Optional. Shown when the rule applies.">
            <input className="form-control" maxLength={300} value={rule.customerMessage || ""}
              placeholder="e.g. Retinol-free options chosen because you're pregnant"
              onChange={(event) => setRule({ ...rule, customerMessage: event.target.value })} />
          </Field>
        </div>
      </Card>
      <div className="studio-row">
        <button className="btn btn-dark">{saving ? "Saving…" : "Save rule"}</button>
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

  const text = (label, key, className, placeholder, maxLength = 300) => <Field className={className} label={label}>
    <input className="form-control" maxLength={maxLength} value={profile[key]} placeholder={placeholder} onChange={(event) => set({ [key]: event.target.value })} />
  </Field>;

  return <form onSubmit={test}>
    <Card title="Test the rules" description={`Enter a sample customer to see which rules apply and which in-stock products are removed${draftRules ? ", using your unsaved changes" : ""}.`}>
      <fieldset disabled={busy} className="studio-fields">
        <Choice className="span-4" label="Assistant" value={module} onChange={(value) => { setModule(value); setResult(null); }}
          choices={[{ key: "skin", name: "SkinAI" }, { key: "look", name: "LookAI" }]} />
        <Choice className="span-4" label="Age range" value={profile.ageRange} placeholder="Not given" onChange={(ageRange) => set({ ageRange })}
          choices={["Under 18", "18–24", "25–34", "35–44", "45 or older"].map((key) => ({ key, name: key }))} />
        {text("Skin type", "skinType", "span-4", "e.g. oily", 40)}
        {text("Allergies", "allergies", "span-6", "Separate with commas")}
        {text("Concern scores", "scores", "span-6", "acne=0.8, redness=0.4")}
        {[["pregnant", "Pregnant or breastfeeding"], ["sensitive", "Sensitive skin"], ["referral", "Above dermatologist threshold"]].map(([key, label]) =>
          <Switch key={key} className="span-4" label={label} checked={profile[key]} onChange={(value) => set({ [key]: value })} />)}
        <div><button className="btn btn-dark">{busy ? "Testing…" : "Run test"}</button></div>
      </fieldset>
      {error && <div className="mt-3"><Notice tone="bad">{error}</Notice></div>}
      {result && <div className="studio-stack mt-4" aria-live="polite">
        <dl className="studio-stats">
          <Stat label="Products still allowed" value={result.eligibleCount} />
          <Stat label="Products removed" value={result.excludedCount} />
          <Stat label="Rules applied" value={result.firedRules.length} hint={result.firedRules.map(({ name }) => name).join(", ")} />
        </dl>
        {result.dermBanner && <Notice tone="info">The dermatologist banner would be shown.</Notice>}
        {result.warnings.map((warning) => <Notice key={warning} tone="info">Warning: {warning}</Notice>)}
        {result.messages.length > 0 && <p><strong>Customer messages:</strong> {result.messages.join(" ")}</p>}
        {result.excluded.length + result.listRemoved.length > 0 && <Card flush title="Removed products">
          {[...result.excluded, ...result.listRemoved].map(({ productId, name, reasons }) => <div key={productId} className="studio-item studio-card-body">
            <strong>{name}</strong><div className="studio-hint">{reasons.join(", ")}</div></div>)}
        </Card>}
        {result.notes.length > 0 && <Card flush title="Notes added" description="The first 20 allowed products.">
          {result.notes.map(({ productId, name, notes }) => <div key={productId} className="studio-item studio-card-body">
            <strong>{name}</strong><div className="studio-hint">{notes.join(" ")}</div></div>)}
        </Card>}
      </div>}
    </Card>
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

  return <form onSubmit={replay}>
    <Card title="Replay a saved scan" description={`Compare the saved rules with ${draftRules ? "your unsaved changes" : "the current rules"} on a real scan. Copy the scan ID from its details in Scan logs.`}>
      <fieldset disabled={busy} className="studio-fields">
        <Field className="span-6" label="Scan ID" hint="24 letters and numbers.">
          <input className="form-control" value={scanId} maxLength={24} pattern="[a-fA-F0-9]{24}" required onChange={(event) => setScanId(event.target.value)} />
        </Field>
        <div className="span-3 on-line"><button className="btn btn-dark">{busy ? "Replaying…" : "Replay scan"}</button></div>
      </fieldset>
      {error && <div className="mt-3"><Notice tone="bad">{error}</Notice></div>}
      {result && <div className="mt-3" aria-live="polite">
        {!result.length ? <Empty title="Nothing to compare">This scan had no product recommendations.</Empty> : <div className="table-responsive"><table className="table">
          <thead><tr><th>Product</th><th>Saved rules</th><th>Proposed rules</th></tr></thead>
          <tbody>{result.map(({ productId, name, available, currentReasons, proposedReasons }) => <tr key={productId}>
            <th scope="row">{name}</th>
            <td>{available ? currentReasons.join(", ") || "Allowed" : "Unavailable"}</td>
            <td>{available ? proposedReasons.join(", ") || "Allowed" : "Unavailable"}</td>
          </tr>)}</tbody>
        </table></div>}
      </div>}
    </Card>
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
  const [deleting, setDeleting] = useState(null);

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
    setDeleting(null);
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

  const edit = (rule) => { setMessage(""); setError(""); setEditing(rule); };
  const messages = <>
    {message && <Notice>{message}</Notice>}
    {error && <Notice tone="bad" action="Reload saved rules" onAction={() => {
      setError(""); setMessage(""); setRules(null); setEditing(null); setReload((value) => value + 1);
    }}>{error}</Notice>}
  </>;
  const tools = rules && <>
    <RuleTester draftRules={draftRules} />
    {canReplay && <ScanReplay draftRules={draftRules} />}
  </>;

  if (editing) return <section className="studio">
    <SectionHead title={editing.id ? editing.name : "New safety rule"} description="Test your changes below before saving.">
      <button type="button" className="btn btn-outline-secondary d-inline-flex align-items-center gap-2" disabled={saving}
        onClick={() => setEditing(null)}><FiArrowLeft aria-hidden="true" />Back to rules</button>
    </SectionHead>
    {messages}
    <RuleForm key={editing.id || "new"} initial={editing} saving={saving} onSave={saveRule} onCancel={() => setEditing(null)} onDraft={setEditDraft} />
    {tools}
  </section>;

  const setFilter = (key) => (event) => setFilters({ ...filters, [key]: event.target.value });
  const reorder = canEdit && !filtered && !saving;
  return <section className="studio">
    <SectionHead title="Rules in priority order" description="Rule 1 runs first.">
      {canCreate && <button type="button" className="btn btn-dark d-inline-flex align-items-center gap-2" disabled={!rules || saving || rules.length >= 100}
        onClick={() => edit(emptyRule())}><FiPlus aria-hidden="true" />Add rule</button>}
    </SectionHead>
    {messages}
    {!rules && !error && <Loading>Loading safety rules…</Loading>}
    {rules && <>
      {orderChanged && <div className="studio-notice info" role="status">
        <span>The new order is not saved yet.</span>
        <div className="studio-row">
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setReload((value) => value + 1)}>Discard</button>
          <button type="button" className="btn btn-sm btn-dark" disabled={saving} onClick={saveOrder}>Save order</button>
        </div>
      </div>}
      <Card flush title={filtered ? `${visible.length} of ${rules.length} rules` : `${rules.length} rules`}
        description={!canEdit ? undefined : filtered ? "Clear the filters to change the order." : "Drag a row or use the arrows to change the order."}
        actions={<>
          <input type="search" className="form-control w-auto" aria-label="Search rules" placeholder="Search rules" value={filters.search} onChange={setFilter("search")} />
          <select className="form-select w-auto" aria-label="Applies to" value={filters.module} onChange={setFilter("module")}>
            <option value="">All assistants</option>{Object.entries(modules).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <select className="form-select" style={{ width: 170 }} aria-label="Action" value={filters.action} onChange={setFilter("action")}>
            <option value="">All actions</option>{Object.entries(actionLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <select className="form-select w-auto" aria-label="Status" value={filters.status} onChange={setFilter("status")}>
            <option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option>
          </select>
        </>}>
        {!visible.length && <Empty title="No rules match">Try fewer filters.</Empty>}
        {visible.map(({ rule, priority }) => {
          const index = priority - 1;
          return <div key={rule.id} className="studio-item studio-item-head" draggable={reorder}
            onDragStart={() => setDragged(index)} onDragOver={(event) => { if (reorder) event.preventDefault(); }}
            onDrop={() => { if (dragged !== null) move(dragged, index); setDragged(null); }}>
            {reorder && <FiMenu className="studio-grip" aria-hidden="true" />}
            <span className="studio-order">{priority}</span>
            <div className="studio-rule">
              <div className="studio-row">
                <strong>{rule.name}</strong>
                <Pill>{rule.module === "both" ? "SkinAI and LookAI" : modules[rule.module]}</Pill>
                {rule.locked && <Pill tone="warn">Core rule</Pill>}
                {!canEdit && <Pill tone={rule.active ? "good" : "off"}>{rule.active ? "Active" : "Inactive"}</Pill>}
              </div>
              <p><span className="studio-hint">If</span> {summarizeCondition(rule.condition)}</p>
              <p><span className="studio-hint">Then</span> {summarizeActions(rule.actions)}</p>
              {rule.updatedBy && <p className="studio-hint">Edited by {rule.updatedBy}, {new Date(rule.updatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>}
            </div>
            <div className="studio-row">
              {canEdit && <Switch checked={rule.active} disabled={saving || orderChanged} aria-label={`${rule.name} active`} onChange={() => toggle(rule)} />}
              {reorder && <MoveButtons name={rule.name} index={index} last={rules.length - 1} onMove={move} />}
              {canEdit && <button type="button" className="btn btn-sm btn-outline-dark" disabled={saving || orderChanged}
                onClick={() => edit(JSON.parse(JSON.stringify(rule)))}>Edit</button>}
              {canDelete && <IconButton danger label={rule.locked ? "Core rules cannot be deleted" : `Delete ${rule.name}`} icon={FiTrash2}
                disabled={rule.locked || saving || orderChanged} onClick={() => setDeleting(rule)} />}
            </div>
          </div>;
        })}
      </Card>
      {tools}
    </>}
    {deleting && <ConfirmDialog title={`Delete ${deleting.name}?`} busy={saving} onConfirm={() => remove(deleting)} onCancel={() => setDeleting(null)}>
      Products it blocked can be recommended again.
    </ConfirmDialog>}
  </section>;
}
