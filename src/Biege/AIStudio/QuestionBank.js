import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";

const option = (value = "", label = "") => ({ value, label, effect: null });
const newQuestion = () => ({ key: "", text: "", help: "", type: "text", active: true,
  required: false, options: [], categories: [], condition: null });
const typeNames = { single: "Single choice", multi: "Multiple choice", yes_no: "Yes / No", slider: "Slider (0–10)", text: "Free text" };
const comparisons = { gt: "Greater than", gte: "At least", lt: "Less than", lte: "At most" };
const label = (value) => value.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());

function OptionFields({ entry, index, data, lockedValues, onChange }) {
  const [type, value] = [entry.effect?.type || "", entry.effect?.value || ""];
  const references = {
    skin_type: data.data.skinTypes, add_concern: data.data.concerns, remove_concern: data.data.concerns,
    owned_role: data.data.roles.map((key) => ({ key, name: label(key) })),
  };
  const choices = references[type] || data.effectValues[type]?.map((key) => ({ key, name: label(key) }));
  return <div className="row g-2 border-bottom py-2">
    <label className="col-md-3">Option {index + 1} label
      <input className="form-control" value={entry.label} required maxLength={120}
        onChange={(event) => onChange({ label: event.target.value })} />
    </label>
    <label className="col-md-3">Internal value
      <input className="form-control" value={entry.value} required maxLength={80} readOnly={lockedValues}
        onChange={(event) => onChange({ value: event.target.value })} />
    </label>
    <label className="col-md-3">Effect
      <select className="form-select" value={type}
        onChange={(event) => onChange({ effect: event.target.value ? { type: event.target.value, value: "" } : null })}>
        <option value="">None</option>
        {data.effects.map((key) => <option key={key} value={key}>{label(key)}</option>)}
      </select>
    </label>
    {!!type && <label className="col-md-3">Effect value
      {choices ? <select className="form-select" value={value} required
        onChange={(event) => onChange({ effect: { type, value: event.target.value } })}>
        <option value="">Choose value</option>
        {choices.map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
      </select> : <input className="form-control" value={value} maxLength={80} required
        onChange={(event) => onChange({ effect: { type, value: event.target.value } })} />}
    </label>}
  </div>;
}

function QuestionFields({ question, data, candidates, update }) {
  const hasOptions = ["single", "multi", "yes_no"].includes(question.type);
  const target = candidates.find(({ key }) => key === question.condition?.question);
  const trigger = question.condition ? question.condition.kind || "answer" : "";
  const scoreTrigger = trigger === "concern_score" || trigger === "concern_confidence";
  const editCondition = (fields) => update({ condition: { ...question.condition, ...fields } });
  return <div className="row g-2 mt-2">
    <label className="col-md-4">Internal key
      <input className="form-control" required maxLength={48} pattern="[a-z][a-z0-9]*(_[a-z0-9]+)*"
        value={question.key} onChange={(event) => update({ key: event.target.value })} />
    </label>
    <label className="col-md-5">Question text
      <input className="form-control" required maxLength={250} value={question.text}
        onChange={(event) => update({ text: event.target.value })} />
    </label>
    <label className="col-md-3">Answer type
      <select className="form-select" value={question.type} onChange={(event) => {
        const type = event.target.value;
        const options = type === "yes_no" ? [option("yes", "Yes"), option("no", "No")]
          : ["single", "multi"].includes(type) ? question.options.length ? question.options : [option(), option()] : [];
        update({ type, options });
      }}>
        {data.types.map((type) => <option key={type} value={type}>{typeNames[type]}</option>)}
      </select>
    </label>
    <label className="col-md-8">Help text
      <input className="form-control" maxLength={400} value={question.help}
        onChange={(event) => update({ help: event.target.value })} />
    </label>
    <label className="col-md-2 form-check align-self-end ps-4">
      <input type="checkbox" className="form-check-input" checked={question.active}
        onChange={(event) => update({ active: event.target.checked })} /> Active
    </label>
    <label className="col-md-2 form-check align-self-end ps-4">
      <input type="checkbox" className="form-check-input" checked={question.required}
        onChange={(event) => update({ required: event.target.checked })} /> Required
    </label>
    <label className="col-md-6">Ask when
      <select className="form-select" value={trigger} onChange={(event) => {
        const kind = event.target.value;
        update({ condition: !kind ? null : kind === "answer" ? { kind, question: "", answer: "" }
          : { kind, concern: "", operator: "lt", threshold: "" } });
      }}>
        <option value="">Always</option>
        <option value="answer">Matches a previous answer</option>
        {data.data.concerns.length > 0 && <>
          <option value="concern_score">Matches a concern score</option>
          <option value="concern_confidence">Matches a concern confidence score</option>
        </>}
      </select>
    </label>
    {trigger === "answer" && <>
      <label className="col-md-6">Earlier question
        <select className="form-select" required value={question.condition.question}
          onChange={(event) => editCondition({ question: event.target.value, answer: "" })}>
          <option value="">Choose question</option>
          {question.condition.question && !target && <option value={question.condition.question}>Unavailable earlier question</option>}
          {candidates.map(({ key, text }) => <option key={key} value={key}>{text}</option>)}
        </select>
      </label>
      <label className="col-md-6">Previous answer must include
        <select className="form-select" required value={question.condition.answer}
          onChange={(event) => editCondition({ answer: event.target.value })}>
          <option value="">Select answer</option>
          {(target?.options || []).map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
    </>}
    {scoreTrigger && <>
      <label className="col-md-4">Concern
        <select className="form-select" required value={question.condition.concern}
          onChange={(event) => editCondition({ concern: event.target.value })}>
          <option value="">Choose concern</option>
          {data.data.concerns.map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
        </select>
      </label>
      <label className="col-md-3">Comparison
        <select className="form-select" value={question.condition.operator} onChange={(event) => editCondition({ operator: event.target.value })}>
          {Object.entries(comparisons).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
        </select>
      </label>
      <label className="col-md-3">Threshold
        <input type="number" min={0} max={1} step="any" required className="form-control" value={question.condition.threshold}
          onChange={(event) => editCondition({ threshold: event.target.value })} />
      </label>
    </>}
    {data.data.categories.length > 0 && <fieldset className="col-12">
      <legend className="h6">Look categories</legend>
      <div className="d-flex flex-wrap gap-3">
        {data.data.categories.map(({ key, name }) => <label className="form-check" key={key}>
          <input type="checkbox" className="form-check-input" checked={question.categories.includes(key)}
            onChange={(event) => update({ categories: event.target.checked
              ? [...question.categories, key] : question.categories.filter((value) => value !== key) })} />
          {name}
        </label>)}
      </div>
      <small className="text-muted">Leave clear to ask in any category.</small>
    </fieldset>}
    {hasOptions && <div className="col-12">
      {question.options.map((entry, index) => <div key={index}>
        <OptionFields entry={entry} index={index} data={data} lockedValues={question.type === "yes_no"}
          onChange={(fields) => update({ options: question.options.map((option, position) =>
            index === position ? { ...option, ...fields } : option) })} />
        {question.type !== "yes_no" && <button className="btn btn-link btn-sm text-danger" type="button" onClick={() =>
          update({ options: question.options.filter((_, position) => position !== index) })}>Remove option</button>}
      </div>)}
      {question.type !== "yes_no" && <button className="btn btn-outline-dark btn-sm mt-2" disabled={question.options.length >= 30}
        type="button" onClick={() => update({ options: [...question.options, option()] })}>Add option</button>}
    </div>}
  </div>;
}

export default function QuestionBank({ module, canEdit }) {
  const url = "api/admin/v1/ai/questions?module=" + module;
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(null);
  const [dragging, setDragging] = useState(null);
  const [saving, setSaving] = useState(false);
  const [reload, setReload] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    makeApiRequest({ url, method: "GET" }).then((result) => { if (active) setData(result); })
      .catch((failure) => { if (active) setError(failure.response?.data?.message || "Unable to load questions."); });
    return () => { active = false; };
  }, [reload, url]);

  function update(index, changes) {
    setData({ ...data, questions: data.questions.map((question, position) =>
      index === position ? { ...question, ...changes } : question) });
  }

  function move(from, to) {
    if (from < data.locked.length || to < data.locked.length || to >= data.questions.length || from === to) return;
    const questions = [...data.questions];
    questions.splice(to, 0, questions.splice(from, 1)[0]);
    setData({ ...data, questions });
    setOpen(to);
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await makeApiRequest({ url, method: "PATCH", data: {
        maximum: Number(data.maximum), revision: data.revision,
        questions: data.questions.map((question) => question.condition?.kind?.startsWith("concern_")
          ? { ...question, condition: { ...question.condition, threshold: Number(question.condition.threshold) } } : question),
      } });
      setData({ ...data, ...result });
      setNotice(result.auditRecorded ? "Questions saved." : "Questions saved. Audit logging failed.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save questions.");
    } finally {
      setSaving(false);
    }
  }

  return <section className="container-fluid py-3">
    <h1 className="h3">{module === "skin" ? "SkinAI" : "LookAI"} question bank</h1>
    {error && <div className="text-danger" role="alert">{error}
      <button type="button" className="btn btn-link btn-sm" onClick={() => {
        setError(""); setNotice(""); setData(null); setOpen(null); setReload((value) => value + 1);
      }}>Reload questions</button>
    </div>}
    {notice && <p role="status">{notice}</p>}
    {!data && !error && <p role="status">Loading questions…</p>}
    {data && <form onSubmit={save}>
      <fieldset disabled={saving}>
        <label className="d-block mb-3">Maximum questions per scan
          <input type="number" className="form-control" min={3} max={15} required
            value={data.maximum} disabled={!canEdit} onChange={(event) => setData({ ...data, maximum: event.target.value })} />
        </label>
        <ol className="list-group ps-0">
          {data.questions.map((question, index) => {
            const locked = data.locked.includes(question.key);
            const expanded = open === index;
            const candidates = data.questions.slice(0, index).filter(({ key, options, condition }) => key && options.length && !condition?.kind?.startsWith("concern_"));
            return <li key={index} className="list-group-item d-block" draggable={canEdit && !saving && !locked}
              onDragStart={(event) => { event.dataTransfer.setData("text/plain", String(index)); setDragging(index); }}
              onDragEnd={() => setDragging(null)}
              onDragOver={(event) => { if (dragging !== null && !locked) event.preventDefault(); }}
              onDrop={(event) => { event.preventDefault(); if (dragging !== null) move(dragging, index); setDragging(null); }}>
              <div className="d-flex flex-wrap align-items-center gap-2">
                <span className="text-muted" style={{ width: 24 }}>{index + 1}.</span>
                <button className="btn btn-link text-start flex-grow-1 question-title" type="button" aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : index)}>{question.text || "New question"}</button>
                <span className="text-muted">{typeNames[question.type]} · {locked ? "Mandatory"
                  : !question.active ? "Inactive" : question.condition ? "Conditional" : "Always"}</span>
                {canEdit && !locked && <>
                  <button type="button" className="btn btn-sm btn-outline-secondary" aria-label="Move question up"
                    disabled={index <= data.locked.length} onClick={() => move(index, index - 1)}>↑</button>
                  <button type="button" className="btn btn-sm btn-outline-secondary" aria-label="Move question down"
                    disabled={index >= data.questions.length - 1} onClick={() => move(index, index + 1)}>↓</button>
                </>}
              </div>
              {expanded && <fieldset disabled={!canEdit || locked}>
                <QuestionFields question={question} data={data} candidates={candidates} update={(changes) => update(index, changes)} />
                {canEdit && !locked && <button type="button" className="btn btn-sm btn-outline-danger mt-2" onClick={() => {
                  setData({ ...data, questions: data.questions.filter((_, position) => position !== index) }); setOpen(null);
                }}>Remove question</button>}
              </fieldset>}
            </li>;
          })}
        </ol>
        {canEdit && <div className="d-flex gap-2 mt-3">
          <button type="button" className="btn btn-outline-dark" disabled={data.questions.length >= 80} onClick={() => {
            setOpen(data.questions.length);
            setData({ ...data, questions: [...data.questions, newQuestion()] });
          }}>Add question</button>
          <button type="submit" className="btn btn-dark">{saving ? "Saving…" : "Save questions"}</button>
        </div>}
      </fieldset>
    </form>}
  </section>;
}
