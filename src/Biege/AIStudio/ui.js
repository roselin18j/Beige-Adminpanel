import { useEffect, useRef } from "react";
import Modal from "react-bootstrap/Modal";
import { FiArrowDown, FiArrowUp } from "react-icons/fi";
import "./studio.css";

// Shared parts of the AI Studio pages.
const names = (...values) => values.filter(Boolean).join(" ");

export function SectionHead({ title, description, children }) {
  return <div className="studio-head">
    <div>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
    {children && <div className="studio-row">{children}</div>}
  </div>;
}

export function Card({ title, description, actions, flush, children, ...rest }) {
  return <section className="studio-card" {...rest}>
    {title && <header>
      <div>
        <h3>{title}</h3>
        {description && <p className="studio-hint">{description}</p>}
      </div>
      {actions && <div className="studio-row">{actions}</div>}
    </header>}
    {flush ? children : <div className="studio-card-body">{children}</div>}
  </section>;
}

// Errors scroll into view: the button that caused them is often far below.
export function Notice({ tone = "good", children, action, onAction }) {
  const box = useRef(null);
  useEffect(() => { if (tone === "bad") box.current?.scrollIntoView?.({ block: "center" }); }, [tone, children]);
  return <div ref={box} role={tone === "bad" ? "alert" : "status"} className={names("studio-notice", tone)}>
    <span>{children}</span>
    {action && <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onAction}>{action}</button>}
  </div>;
}

export const Loading = ({ children }) => <p role="status" className="studio-empty">{children}</p>;

export function Empty({ title, children }) {
  return <div className="studio-empty"><strong>{title}</strong>{children}</div>;
}

export function Field({ label, hint, className, children }) {
  return <label className={names("studio-field", className)}>
    {label}
    {children}
    {hint && <span className="studio-hint">{hint}</span>}
  </label>;
}

// choices: [{ key, name }]
export function Choice({ label, hint, className, value, onChange, choices, placeholder, ...rest }) {
  return <Field label={label} hint={hint} className={className}>
    <select className="form-select" value={value} onChange={(event) => onChange(event.target.value)} {...rest}>
      {placeholder && <option value="">{placeholder}</option>}
      {choices.map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
    </select>
  </Field>;
}

export function Switch({ label, hint, className, onChange, ...input }) {
  return <label className={names("studio-switch", className)}>
    <input type="checkbox" role="switch" onChange={(event) => onChange(event.target.checked)} {...input} />
    {label && <span>{label}{hint && <span className="studio-hint">{hint}</span>}</span>}
  </label>;
}

// choices: [{ key, name }], selected: array of keys
export function Chips({ legend, hint, choices, selected, onChange, disabled }) {
  return <fieldset disabled={disabled}>
    <legend>{legend}</legend>
    <div className="studio-chips">
      {choices.map(({ key, name }) => <label key={key} className="studio-chip">
        <input type="checkbox" checked={selected.includes(key)} onChange={(event) =>
          onChange(event.target.checked ? [...selected, key] : selected.filter((value) => value !== key))} />
        {name}
      </label>)}
    </div>
    {hint && <p className="studio-hint mt-2">{hint}</p>}
  </fieldset>;
}

export const Pill = ({ tone, children }) => <span className={names("studio-pill", tone)}>{children}</span>;

export function IconButton({ label, icon: Icon, danger, ...rest }) {
  return <button type="button" className={names("studio-icon", danger && "danger")} aria-label={label} title={label} {...rest}>
    <Icon size={15} aria-hidden="true" />
  </button>;
}

export function MoveButtons({ name, index, first = 0, last, disabled, onMove }) {
  return <>
    <IconButton label={`Move ${name} up`} icon={FiArrowUp} disabled={disabled || index <= first} onClick={() => onMove(index, index - 1)} />
    <IconButton label={`Move ${name} down`} icon={FiArrowDown} disabled={disabled || index >= last} onClick={() => onMove(index, index + 1)} />
  </>;
}

export function SaveBar({ dirty, saving, label, children }) {
  return <div className={names("studio-save", dirty && "pinned")}>
    <span className={dirty ? "dirty" : ""}>{dirty ? "You have unsaved changes" : "All changes saved"}</span>
    <div className="studio-row">
      {children}
      <button type="submit" className="btn btn-dark" disabled={saving || !dirty}>{saving ? "Saving…" : label}</button>
    </div>
  </div>;
}

export function Stat({ label, value, hint }) {
  return <div className="studio-stat">
    <dt>{label}</dt>
    <dd>{value}</dd>
    {hint && <dd className="studio-hint">{hint}</dd>}
  </div>;
}

// rows: [{ key, label, value, share }] with share from 0 to 100
export function Bars({ rows }) {
  return <ul className="studio-bars">{rows.map(({ key, label, value, share }) => <li key={key}>
    <div><span>{label}</span><strong>{value}</strong></div>
    <div className="studio-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, Math.max(0, share || 0))}%` }} /></div>
  </li>)}</ul>;
}

export function ConfirmDialog({ title, children, confirm = "Delete", busy, onConfirm, onCancel }) {
  return <Modal show centered onHide={onCancel} aria-labelledby="studio-confirm">
    <Modal.Header closeButton><Modal.Title as="h2" id="studio-confirm" className="fs-5">{title}</Modal.Title></Modal.Header>
    <Modal.Body>{children}</Modal.Body>
    <Modal.Footer>
      <button type="button" className="btn btn-outline-secondary" disabled={busy} onClick={onCancel}>Cancel</button>
      <button type="button" className="btn btn-danger" disabled={busy} onClick={onConfirm}>{confirm}</button>
    </Modal.Footer>
  </Modal>;
}
