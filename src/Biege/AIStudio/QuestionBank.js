import { useEffect, useState } from "react";
import { FiChevronDown, FiChevronRight, FiMenu, FiPlus, FiTrash2 } from "react-icons/fi";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { Card, Chips, Choice, Empty, Field, IconButton, Loading, MoveButtons, Notice, Pill, SaveBar, SectionHead, Switch } from "./ui";

const option = (value = "", label = "") => ({ value, label, effect: null });
const newQuestion = () => ({ key: "", text: "", help: "", type: "text", active: true,
  required: false, options: [], categories: [], condition: null });
const typeNames = { single: "Single choice", multi: "Multiple choice", yes_no: "Yes / No", slider: "Slider (0–10)", text: "Free text" };
const comparisons = { gt: "Greater than", gte: "At least", lt: "Less than", lte: "At most" };
const pairs = (names) => Object.entries(names).map(([key, name]) => ({ key, name }));
const label = (value) => value.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());

function OptionFields({ entry, index, data, lockedValues, onChange }) {
  const [type, value] = [entry.effect?.type || "", entry.effect?.value || ""];
  const references = {
    skin_type: data.data.skinTypes, add_concern: data.data.concerns, remove_concern: data.data.concerns,
    owned_role: data.data.roles.map((key) => ({ key, name: label(key) })),
  };
  const choices = references[type] || data.effectValues[type]?.map((key) => ({ key, name: label(key) }));
  return <div className="studio-fields">
    <Field className="span-3" label={`Option ${index + 1}`}>
      <input className="form-control" value={entry.label} required maxLength={120}
        onChange={(event) => onChange({ label: event.target.value })} />
    </Field>
    <Field className="span-3" label="Internal value">
      <input className="form-control" value={entry.value} required maxLength={80} readOnly={lockedValues}
        onChange={(event) => onChange({ value: event.target.value })} />
    </Field>
    <Choice className="span-3" label="Effect" value={type} placeholder="None" choices={data.effects.map((key) => ({ key, name: label(key) }))}
      onChange={(next) => onChange({ effect: next ? { type: next, value: "" } : null })} />
    {!!type && (choices ? <Choice className="span-3" label="Effect value" required value={value} placeholder="Choose value" choices={choices}
      onChange={(next) => onChange({ effect: { type, value: next } })} />
      : <Field className="span-3" label="Effect value"><input className="form-control" value={value} maxLength={80} required
        onChange={(event) => onChange({ effect: { type, value: event.target.value } })} /></Field>)}
  </div>;
}

function QuestionFields({ question, data, candidates, update }) {
  const hasOptions = ["single", "multi", "yes_no"].includes(question.type);
  const target = candidates.find(({ key }) => key === question.condition?.question);
  const trigger = question.condition ? question.condition.kind || "answer" : "";
  const scoreTrigger = trigger === "concern_score" || trigger === "concern_confidence";
  const editCondition = (fields) => update({ condition: { ...question.condition, ...fields } });
  return <div className="studio-stack">
    <div className="studio-fields">
      <Field className="span-8" label="Question text">
        <input className="form-control" required maxLength={250} value={question.text}
          onChange={(event) => update({ text: event.target.value })} />
      </Field>
      <Field className="span-4" label="Internal key" hint="Lowercase words joined by _">
        <input className="form-control" required maxLength={48} pattern="[a-z][a-z0-9]*(_[a-z0-9]+)*"
          value={question.key} onChange={(event) => update({ key: event.target.value })} />
      </Field>
      <Field className="span-8" label="Help text" hint="Optional. Shown under the question.">
        <input className="form-control" maxLength={400} value={question.help}
          onChange={(event) => update({ help: event.target.value })} />
      </Field>
      <Choice className="span-4" label="Answer type" value={question.type} choices={data.types.map((key) => ({ key, name: typeNames[key] }))}
        onChange={(type) => {
          const options = type === "yes_no" ? [option("yes", "Yes"), option("no", "No")]
            : ["single", "multi"].includes(type) ? question.options.length ? question.options : [option(), option()] : [];
          update({ type, options });
        }} />
      <Switch className="span-3" label="Active" checked={question.active} onChange={(active) => update({ active })} />
      <Switch className="span-3" label="Required" checked={question.required} onChange={(required) => update({ required })} />
    </div>
    <div className="studio-sub studio-fields">
      <Choice className="span-4" label="Ask when" value={trigger} placeholder="Always" onChange={(kind) =>
        update({ condition: !kind ? null : kind === "answer" ? { kind, question: "", answer: "" }
          : { kind, concern: "", operator: "lt", threshold: "" } })}
        choices={[{ key: "answer", name: "Matches a previous answer" }, ...(data.data.concerns.length > 0 ? [
          { key: "concern_score", name: "Matches a concern score" },
          { key: "concern_confidence", name: "Matches a concern confidence score" }] : [])]} />
      {trigger === "answer" && <>
        <Choice className="span-4" label="Earlier question" required value={question.condition.question} placeholder="Choose question"
          choices={[...(question.condition.question && !target ? [{ key: question.condition.question, name: "Unavailable earlier question" }] : []),
            ...candidates.map(({ key, text }) => ({ key, name: text }))]}
          onChange={(value) => editCondition({ question: value, answer: "" })} />
        <Choice className="span-4" label="Answer must include" required value={question.condition.answer} placeholder="Select answer"
          choices={(target?.options || []).map(({ value, label }) => ({ key: value, name: label }))}
          onChange={(answer) => editCondition({ answer })} />
      </>}
      {scoreTrigger && <>
        <Choice className="span-3" label="Concern" required value={question.condition.concern} placeholder="Choose concern"
          choices={data.data.concerns} onChange={(concern) => editCondition({ concern })} />
        <Choice className="span-3" label="Comparison" value={question.condition.operator} choices={pairs(comparisons)}
          onChange={(operator) => editCondition({ operator })} />
        <Field className="span-2" label="Threshold" hint="0 to 1">
          <input type="number" min={0} max={1} step="any" required className="form-control" value={question.condition.threshold}
            onChange={(event) => editCondition({ threshold: event.target.value })} />
        </Field>
      </>}
    </div>
    {data.data.categories.length > 0 && <Chips legend="Look categories" hint="Leave clear to ask in any category."
      choices={data.data.categories} selected={question.categories} onChange={(categories) => update({ categories })} />}
    {hasOptions && <div className="studio-stack">
      <strong>Answer options</strong>
      {question.options.map((entry, index) => <div key={index} className="studio-sub d-flex align-items-start gap-3">
        <div className="flex-grow-1"><OptionFields entry={entry} index={index} data={data} lockedValues={question.type === "yes_no"}
          onChange={(fields) => update({ options: question.options.map((option, position) =>
            index === position ? { ...option, ...fields } : option) })} /></div>
        {question.type !== "yes_no" && <IconButton danger label={`Remove option ${index + 1}`} icon={FiTrash2} onClick={() =>
          update({ options: question.options.filter((_, position) => position !== index) })} />}
      </div>)}
      {question.type !== "yes_no" && <div><button className="btn btn-outline-dark btn-sm" disabled={question.options.length >= 30}
        type="button" onClick={() => update({ options: [...question.options, option()] })}>Add option</button></div>}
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
  const [saved, setSaved] = useState("");
  const snapshot = (value) => JSON.stringify([Number(value.maximum), value.questions]);

  useEffect(() => {
    let active = true;
    makeApiRequest({ url, method: "GET" }).then((result) => {
      if (!active) return;
      setData(result);
      setSaved(JSON.stringify([Number(result.maximum), result.questions]));
    })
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
    // Keep the same question open wherever it lands.
    if (open !== null) setOpen(questions.indexOf(data.questions[open]));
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
      const next = { ...data, ...result };
      setData(next);
      setSaved(snapshot(next));
      setNotice(result.auditRecorded ? "Questions saved." : "Questions saved. Audit logging failed.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save questions.");
    } finally {
      setSaving(false);
    }
  }

  return <section className="studio">
    <SectionHead title="Question bank" description={`Asked in this order during a ${module === "skin" ? "SkinAI" : "LookAI"} assessment.`} />
    {error && <Notice tone="bad" action="Reload questions" onAction={() => {
      setError(""); setNotice(""); setData(null); setOpen(null); setReload((value) => value + 1);
    }}>{error}</Notice>}
    {notice && <Notice>{notice}</Notice>}
    {!data && !error && <Loading>Loading questions…</Loading>}
    {data && <form onSubmit={save}>
      <fieldset disabled={saving} className="studio-stack">
        <Card title="Questions per scan">
          <div className="studio-fields">
            <Field className="span-4" label="Maximum" hint="From 3 to 15. Mandatory questions are always asked.">
              <input type="number" className="form-control" min={3} max={15} required
                value={data.maximum} disabled={!canEdit} onChange={(event) => setData({ ...data, maximum: event.target.value })} />
            </Field>
          </div>
        </Card>
        <Card flush title={`${data.questions.length} questions`}
          description={canEdit ? "Select a question to edit it. Drag a row or use the arrows to change the order." : "Select a question to see its settings."}
          actions={canEdit && <button type="button" className="btn btn-outline-dark d-inline-flex align-items-center gap-2"
            disabled={data.questions.length >= 80} onClick={() => {
              setOpen(data.questions.length);
              setData({ ...data, questions: [...data.questions, newQuestion()] });
            }}><FiPlus aria-hidden="true" />Add question</button>}>
          {!data.questions.length && <Empty title="No questions yet">Add a question to start.</Empty>}
          {data.questions.map((question, index) => {
            const locked = data.locked.includes(question.key);
            const expanded = open === index;
            const Arrow = expanded ? FiChevronDown : FiChevronRight;
            const candidates = data.questions.slice(0, index).filter(({ key, options, condition }) => key && options.length && !condition?.kind?.startsWith("concern_"));
            return <div key={index} className="studio-item" draggable={canEdit && !saving && !locked && !expanded}
              onDragStart={(event) => { event.dataTransfer.setData("text/plain", String(index)); setDragging(index); }}
              onDragEnd={() => setDragging(null)}
              onDragOver={(event) => { if (dragging !== null && !locked) event.preventDefault(); }}
              onDrop={(event) => { event.preventDefault(); if (dragging !== null) move(dragging, index); setDragging(null); }}>
              <div className="studio-item-head">
                <span className="studio-order">{index + 1}</span>
                <button className="studio-item-title" type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : index)}>
                  <Arrow className="me-1 d-inline" aria-hidden="true" />{question.text || "New question"}
                </button>
                <span className="studio-hint">{typeNames[question.type]}</span>
                <Pill tone={locked ? "warn" : !question.active ? "off" : question.condition ? "" : "good"}>{locked ? "Mandatory"
                  : !question.active ? "Inactive" : question.condition ? "Conditional" : "Always asked"}</Pill>
                {canEdit && !locked && <>
                  <MoveButtons name={question.text || "question"} index={index} first={data.locked.length} last={data.questions.length - 1} onMove={move} />
                  <FiMenu className="studio-grip" aria-hidden="true" />
                </>}
              </div>
              {expanded && <div className="studio-item-body studio-stack">
                {locked && <p className="studio-hint">This question protects customers and cannot be edited, moved or removed.</p>}
                <fieldset disabled={!canEdit || locked}>
                  <QuestionFields question={question} data={data} candidates={candidates} update={(changes) => update(index, changes)} />
                </fieldset>
                {canEdit && !locked && <div><button type="button" className="btn btn-sm btn-outline-danger" onClick={() => {
                  setData({ ...data, questions: data.questions.filter((_, position) => position !== index) }); setOpen(null);
                }}>Remove question</button></div>}
              </div>}
            </div>;
          })}
        </Card>
        {canEdit && <SaveBar dirty={snapshot(data) !== saved} saving={saving} label="Save questions" />}
      </fieldset>
    </form>}
  </section>;
}
