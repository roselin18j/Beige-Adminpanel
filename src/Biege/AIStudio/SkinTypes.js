import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";

const url = "api/admin/v1/ai/skin-types";
const operators = { gt: "Greater than", gte: "At least", lt: "Less than", lte: "At most" };
const newRule = () => ({ question: "", answer: "", concern: "", operator: "gt", score: "" });

function RuleFields({ rule, questions, concerns, update, remove }) {
  const questionChoices = Object.keys(questions);
  const answerChoices = questions[rule.question] || [];
  return <div className="border rounded p-2 mb-2">
    <div className="row g-2">
      <label className="col-md-6">Question
        <select className="form-select" value={rule.question} onChange={(event) => update({ question: event.target.value, answer: "" })}>
          <option value="">Any answer</option>
          {questionChoices.map((question) => <option key={question}>{question}</option>)}
        </select>
      </label>
      {rule.question && <label className="col-md-6">Required answer
        <select className="form-select" value={rule.answer} required onChange={(event) => update({ answer: event.target.value })}>
          <option value="">Choose answer</option>
          {answerChoices.map((answer) => <option key={answer}>{answer}</option>)}
        </select>
      </label>}
      <label className="col-md-6">Concern
        <select className="form-select" value={rule.concern} onChange={(event) => update({ concern: event.target.value, operator: rule.operator || "gt" })}>
          <option value="">Any score</option>
          {rule.concern && !concerns.some(({ key }) => key === rule.concern) && <option value={rule.concern}>Removed concern</option>}
          {concerns.map(({ key, name, active }) => <option key={key} value={key}>{name}{active ? "" : " (inactive)"}</option>)}
        </select>
      </label>
      {rule.concern && <>
        <label className="col-md-3">Comparison
          <select className="form-select" value={rule.operator} onChange={(event) => update({ operator: event.target.value })}>
            {Object.entries(operators).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label className="col-md-3">Score
          <input className="form-control" type="number" min={0} max={1} step="any" required
            value={rule.score ?? ""} onChange={(event) => update({ score: event.target.value })} />
        </label>
      </>}
    </div>
    <button type="button" className="btn btn-sm btn-outline-danger mt-2" onClick={remove}>Remove rule</button>
  </div>;
}

export default function SkinTypes({ canEdit }) {
  const [data, setData] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    makeApiRequest({ url, method: "GET" }).then((result) => {
      if (active) setData(result);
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

  function move(index, offset) {
    const next = [...data.skinTypes];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    setData({ ...data, skinTypes: next });
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const skinTypes = data.skinTypes.map(({ rules, ...fields }) => ({
        ...fields, rules: rules.map((rule) => ({ ...rule, score: rule.concern ? Number(rule.score) : null })),
      }));
      const result = await makeApiRequest({ url, method: "PATCH", data: { skinTypes, revision: data.revision } });
      setData({ ...data, skinTypes: result.skinTypes, revision: result.revision });
      setNotice(result.auditRecorded ? "Skin types saved." : "Skin types saved. Audit logging failed.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save skin types.");
    } finally {
      setSaving(false);
    }
  }

  return <section className="container-fluid py-3">
    <h1 className="h3">Skin types and decision rules</h1>
    <p>The first active skin type with a matching rule takes priority. If a rule has both a question and a concern, both must match.</p>
    {error && <div role="alert" className="text-danger">{error}
      <button type="button" className="btn btn-link btn-sm" onClick={() => {
        setError("");
        setNotice("");
        setReload((value) => value + 1);
      }}>Reload skin types</button>
    </div>}
    {notice && <p role="status">{notice}</p>}
    {!data && !error && <p role="status">Loading skin types…</p>}
    {data && <form onSubmit={save}>
      <fieldset disabled={saving || !canEdit}>
        {data.skinTypes.map((type, index) => <section key={index} className="card card-body mb-3">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <h2 className="h5">{type.name || "New skin type"}</h2>
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-sm btn-outline-secondary" disabled={index === 0}
                onClick={() => move(index, -1)}>Move up</button>
              <button type="button" className="btn btn-sm btn-outline-secondary" disabled={index === data.skinTypes.length - 1}
                onClick={() => move(index, 1)}>Move down</button>
            </div>
          </div>
          <div className="row g-2">
            <label className="col-sm-4">Internal key
              <input className="form-control" maxLength={48} pattern="[a-z][a-z0-9]*(_[a-z0-9]+)*" required value={type.key}
                onChange={(event) => updateType(index, { key: event.target.value })} />
            </label>
            <label className="col-sm-6">Display name
              <input className="form-control" maxLength={80} required value={type.name}
                onChange={(event) => updateType(index, { name: event.target.value })} />
            </label>
            <label className="col-sm-2 form-check align-self-end ps-4">
              <input className="form-check-input" type="checkbox" checked={type.active}
                onChange={(event) => updateType(index, { active: event.target.checked })} /> Active
            </label>
            <label className="col-12">Description
              <textarea className="form-control" rows={2} maxLength={500} value={type.description}
                onChange={(event) => updateType(index, { description: event.target.value })} />
            </label>
          </div>
          <h3 className="h6 mt-3">Rules</h3>
          {type.rules.map((rule, ruleIndex) => <RuleFields key={ruleIndex} rule={rule}
            questions={data.questions} concerns={data.concerns}
            update={(values) => updateType(index, {
              rules: type.rules.map((entry, position) => position === ruleIndex ? { ...entry, ...values } : entry),
            })}
            remove={() => updateType(index, { rules: type.rules.filter((_, position) => position !== ruleIndex) })} />)}
          <button type="button" className="btn btn-sm btn-outline-dark align-self-start" disabled={type.rules.length >= 12}
            onClick={() => updateType(index, { rules: [...type.rules, newRule()] })}>Add rule</button>
        </section>)}
        {canEdit && <div className="d-flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline-dark" disabled={data.skinTypes.length >= 20}
            onClick={() => setData({ ...data, skinTypes: [...data.skinTypes,
              { key: "", name: "", description: "", active: true, rules: [] }] })}>Add skin type</button>
          <button className="btn btn-dark" type="submit">{saving ? "Saving…" : "Save skin types"}</button>
        </div>}
      </fieldset>
    </form>}
  </section>;
}
