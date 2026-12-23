import { useEffect, useState } from "react";
import { FiChevronDown, FiChevronRight, FiPlus } from "react-icons/fi";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { Card, Choice, Field, Loading, MoveButtons, Notice, Pill, SaveBar, SectionHead, Switch } from "./ui";

const url = "api/admin/v1/ai/skin-types";
const operators = { gt: "Greater than", gte: "At least", lt: "Less than", lte: "At most" };
const newRule = () => ({ question: "", answer: "", concern: "", operator: "gt", score: "" });

function RuleFields({ index, rule, questions, concerns, update, remove }) {
  const plain = (values) => values.map((value) => ({ key: value, name: value }));
  const concernChoices = concerns.map(({ key, name, active }) => ({ key, name: active ? name : `${name} (inactive)` }));
  if (rule.concern && !concerns.some(({ key }) => key === rule.concern)) concernChoices.unshift({ key: rule.concern, name: "Removed concern" });
  return <div className="studio-sub studio-stack">
    <div className="studio-head">
      <strong>Rule {index + 1}</strong>
      <button type="button" className="btn btn-sm btn-outline-danger" onClick={remove}>Remove rule</button>
    </div>
    <div className="studio-fields">
      <Choice className="span-6" label="Question" value={rule.question} placeholder="Any answer" choices={plain(Object.keys(questions))}
        onChange={(question) => update({ question, answer: "" })} />
      <Choice className="span-6" label="Required answer" value={rule.answer} placeholder={rule.question ? "Choose answer" : "Choose a question first"}
        required={Boolean(rule.question)} disabled={!rule.question} choices={plain(questions[rule.question] || [])} onChange={(answer) => update({ answer })} />
      <Choice className="span-6" label="Concern" value={rule.concern} placeholder="Any score" choices={concernChoices}
        onChange={(concern) => update({ concern, operator: rule.operator || "gt" })} />
      <Choice className="span-3" label="Comparison" value={rule.operator} disabled={!rule.concern} onChange={(operator) => update({ operator })}
        choices={Object.entries(operators).map(([key, name]) => ({ key, name }))} />
      <Field className="span-3" label="Score (0 to 1)">
        <input className="form-control" type="number" min={0} max={1} step="any" required={Boolean(rule.concern)} disabled={!rule.concern}
          value={rule.score ?? ""} onChange={(event) => update({ score: event.target.value })} />
      </Field>
    </div>
  </div>;
}

export default function SkinTypes({ canEdit }) {
  const [data, setData] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);
  const [open, setOpen] = useState(null);
  const [saved, setSaved] = useState("");

  useEffect(() => {
    let active = true;
    makeApiRequest({ url, method: "GET" }).then((result) => {
      if (!active) return;
      setData(result);
      setSaved(JSON.stringify(result.skinTypes));
    }).catch((failure) => {
      if (active) setError(failure.response?.data?.message || "Unable to load skin types.");
    });
    return () => { active = false; };
  }, [reload]);

  function updateType(index, changes) {
    setData((current) => ({
      ...current, skinTypes: current.skinTypes.map((type, position) => position === index ? { ...type, ...changes } : type),
    }));
  }

  function move(from, to) {
    const next = [...data.skinTypes];
    [next[from], next[to]] = [next[to], next[from]];
    setData({ ...data, skinTypes: next });
    setOpen(open === from ? to : open === to ? from : open);
  }

  async function save(event) {
    event.preventDefault();
    // Closed rows are not on the page, so the browser cannot check their fields.
    const incomplete = data.skinTypes.findIndex(({ key, name }) => !key.trim() || !name.trim());
    if (incomplete >= 0) {
      setOpen(incomplete);
      setNotice("");
      setError("Every skin type needs an internal key and a display name.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const skinTypes = data.skinTypes.map(({ rules, ...fields }) => ({
        ...fields, rules: rules.map((rule) => ({ ...rule, score: rule.concern ? Number(rule.score) : null })),
      }));
      const result = await makeApiRequest({ url, method: "PATCH", data: { skinTypes, revision: data.revision } });
      setData({ ...data, skinTypes: result.skinTypes, revision: result.revision });
      setSaved(JSON.stringify(result.skinTypes));
      setNotice(result.auditRecorded ? "Skin types saved." : "Skin types saved. Audit logging failed.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save skin types.");
    } finally {
      setSaving(false);
    }
  }

  return <section className="studio">
    <SectionHead title="Skin types and decision rules"
      description="The first active skin type with a matching rule wins. If a rule has both a question and a concern, both must match." />
    {error && <Notice tone="bad" action="Reload skin types" onAction={() => {
      setError(""); setNotice(""); setOpen(null); setReload((value) => value + 1);
    }}>{error}</Notice>}
    {notice && <Notice>{notice}</Notice>}
    {!data && !error && <Loading>Loading skin types…</Loading>}
    {data && <form onSubmit={save} className="studio-stack">
      <Card flush title={`${data.skinTypes.length} skin types`} description="Checked from top to bottom."
        actions={canEdit && <button type="button" className="btn btn-outline-dark d-inline-flex align-items-center gap-2"
          disabled={saving || data.skinTypes.length >= 20} onClick={() => {
            setOpen(data.skinTypes.length);
            setData({ ...data, skinTypes: [...data.skinTypes, { key: "", name: "", description: "", active: true, rules: [] }] });
          }}><FiPlus aria-hidden="true" />Add skin type</button>}>
        {data.skinTypes.map((type, index) => {
          const expanded = open === index;
          const Arrow = expanded ? FiChevronDown : FiChevronRight;
          return <div key={index} className="studio-item">
            <div className="studio-item-head">
              <span className="studio-order">{index + 1}</span>
              <button type="button" className="studio-item-title" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : index)}>
                <Arrow className="me-1 d-inline" aria-hidden="true" />{type.name || "New skin type"}
              </button>
              <Pill>{type.rules.length === 1 ? "1 rule" : `${type.rules.length} rules`}</Pill>
              <Pill tone={type.active ? "good" : "off"}>{type.active ? "Active" : "Inactive"}</Pill>
              {canEdit && <MoveButtons name={type.name || "skin type"} index={index} last={data.skinTypes.length - 1} disabled={saving} onMove={move} />}
            </div>
            {expanded && <fieldset disabled={saving || !canEdit} className="studio-item-body studio-stack">
              <div className="studio-fields">
                <Field className="span-5" label="Display name">
                  <input className="form-control" maxLength={80} required value={type.name}
                    onChange={(event) => updateType(index, { name: event.target.value })} />
                </Field>
                <Field className="span-4" label="Internal key" hint="Lowercase words joined by _">
                  <input className="form-control" maxLength={48} pattern="[a-z][a-z0-9]*(_[a-z0-9]+)*" required value={type.key}
                    onChange={(event) => updateType(index, { key: event.target.value })} />
                </Field>
                <Switch className="span-3 on-line" label="Active" checked={type.active} onChange={(active) => updateType(index, { active })} />
                <Field label="Description">
                  <textarea className="form-control" rows={2} maxLength={500} value={type.description}
                    onChange={(event) => updateType(index, { description: event.target.value })} />
                </Field>
              </div>
              {!type.rules.length && <p className="studio-hint">No rules yet. This type is used only when the AI reads it from the photo and no other rule matches.</p>}
              {type.rules.map((rule, ruleIndex) => <RuleFields key={ruleIndex} index={ruleIndex} rule={rule}
                questions={data.questions} concerns={data.concerns}
                update={(values) => updateType(index, {
                  rules: type.rules.map((entry, position) => position === ruleIndex ? { ...entry, ...values } : entry),
                })}
                remove={() => updateType(index, { rules: type.rules.filter((_, position) => position !== ruleIndex) })} />)}
              <div><button type="button" className="btn btn-sm btn-outline-dark" disabled={type.rules.length >= 12}
                onClick={() => updateType(index, { rules: [...type.rules, newRule()] })}>Add rule</button></div>
            </fieldset>}
          </div>;
        })}
      </Card>
      {canEdit && <SaveBar dirty={JSON.stringify(data.skinTypes) !== saved} saving={saving} label="Save skin types" />}
    </form>}
  </section>;
}
