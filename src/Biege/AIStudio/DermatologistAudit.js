import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import ScanPhoto from "./ScanPhoto";

const request = (method, path = "", data) => makeApiRequest({
  method, url: "api/admin/v1/ai/audits" + path, data,
});
const errorText = (error) => error.response?.data?.message || "Unable to complete this request.";
const levels = ["None", "Mild", "Moderate", "Severe", "Cannot assess"];

function CaseReview({ batch, item, onSaved }) {
  const [skinType, setSkinType] = useState("");
  const [monk, setMonk] = useState("");
  const [concerns, setConcerns] = useState({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const path = `/${batch._id}/cases/${item._id}`;

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const result = await request("POST", path + "/label", { skinType, monk: Number(monk), concerns });
      await onSaved(result.auditRecorded ? "Label saved." : "Label saved. Audit logging failed.");
    } catch (error) {
      setNotice(errorText(error));
    } finally { setBusy(false); }
  }

  return <form onSubmit={save} className="card card-body">
    <h2 className="h5">Label the photo</h2>
    <ScanPhoto path={`audits${path}/image`} />
    <fieldset disabled={busy} className="row g-3">
      <label className="col-md-6">Skin type
        <select className="form-select" required value={skinType} onChange={(event) => setSkinType(event.target.value)}>
          <option value="">Select skin type</option>
          {batch.skinTypes.map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
        </select>
      </label>
      <label className="col-md-6">Monk skin tone
        <select className="form-select" required value={monk} onChange={(event) => setMonk(event.target.value)}>
          <option value="">Select level</option>
          {Array.from({ length: 10 }, (_, index) => <option key={index + 1}>{index + 1}</option>)}
        </select>
      </label>
      {batch.concerns.map(({ key, name }) => <label className="col-md-6" key={key}>{name}
        <select className="form-select" required value={concerns[key] || ""}
          onChange={(event) => setConcerns({ ...concerns, [key]: event.target.value })}>
          <option value="">Select severity</option>
          {levels.map((level) => <option key={level}>{level}</option>)}
        </select>
      </label>)}
      <div className="col-12"><button className="btn btn-dark">{busy ? "Saving…" : "Submit blind label"}</button></div>
    </fieldset>
    {notice && <p className="mt-2" role="alert">{notice}</p>}
  </form>;
}

export default function DermatologistAudit({ canCreate, canLabel, canReport }) {
  const [batches, setBatches] = useState([]);
  const [batch, setBatch] = useState(null);
  const [item, setItem] = useState(null);
  const [rows, setRows] = useState(null);
  const [trend, setTrend] = useState(null);
  const [size, setSize] = useState(20);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    request("GET").then((data) => { if (active) setBatches(data.batches); })
      .catch((error) => { if (active) setNotice(errorText(error)); });
    return () => { active = false; };
  }, [reload]);

  async function open(id) {
    const data = await request("GET", `/${id}`);
    setBatch(data.batch);
    setItem(null);
    setRows(null);
  }

  async function run(work) {
    setBusy(true);
    setNotice("");
    try { await work(); } catch (error) { setNotice(errorText(error)); }
    finally { setBusy(false); }
  }

  return <section className="container-fluid p-4">
    <h1 className="h4">Dermatologist audit</h1>
    {canCreate && <form className="d-flex gap-2 align-items-end mb-3" onSubmit={(event) => {
      event.preventDefault();
      run(async () => {
        const result = await request("POST", "", { size: Number(size) });
        setReload((value) => value + 1);
        await open(result.batch._id);
        setNotice(result.auditRecorded ? "Batch created." : "Batch created. Audit logging failed.");
      });
    }}>
      <label>Batch size
        <input className="form-control" type="number" min={1} max={100} required value={size}
          onChange={(event) => setSize(event.target.value)} />
      </label>
      <button className="btn btn-dark" disabled={busy}>Create batch</button>
    </form>}
    {canReport && <button type="button" className="btn btn-outline-dark d-block mb-3" disabled={busy}
      onClick={() => run(async () => setTrend(trend ? null : (await request("GET", "/trend")).batches))}>
      {trend ? "Hide batch trend" : "Compare recent batches"}
    </button>}
    {trend && (trend.some(({ rows }) => rows.length) ? <div className="table-responsive mb-3">
      <table className="table">
        <caption>Agreement across the latest 12 reviewed batches</caption>
        <thead><tr><th>Batch date</th><th>Group</th><th>Label</th><th>Agreed</th><th>Assessed</th><th>Agreement</th></tr></thead>
        <tbody>{trend.flatMap(({ _id, createdAt, rows }) => rows.map(({ group, concern, agreed, assessed }) =>
          <tr key={_id + group + concern}><td>{new Date(createdAt).toLocaleDateString()}</td>
            <td>{group}</td><td>{concern}</td><td>{agreed}</td><td>{assessed}</td>
            <td>{Math.round(100 * agreed / assessed)}%</td></tr>))}</tbody>
      </table>
    </div> : <p>No assessable labels are available across recent batches.</p>)}
    {notice && <p role="status">{notice}</p>}
    <label className="mb-3">Review batch
      <select className="form-select" value={batch?._id || ""} disabled={busy}
        onChange={(event) => { const id = event.target.value; if (id) run(() => open(id)); }}>
        <option value="">Select a batch</option>
        {batches.map(({ _id, createdAt, completed, size: count }) => <option key={_id} value={_id}>
          {new Date(createdAt).toLocaleString()} · {completed}/{count} labelled
        </option>)}
      </select>
    </label>
    {batch && <>
      <ul className="list-group mb-3">
        {batch.cases.map((entry, index) => <li className="list-group-item d-flex justify-content-between align-items-center" key={entry._id}>
          Case {index + 1}
          {entry.completed ? <span>Labelled</span> : !entry.available ? <span>Photo unavailable</span>
            : canLabel && <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => setItem(entry)}>Label case</button>}
        </li>)}
      </ul>
      {item && <CaseReview key={item._id} batch={batch} item={item} onSaved={async (message) => {
        await open(batch._id);
        setReload((value) => value + 1);
        setNotice(message);
      }} />}
      {canReport && <button type="button" className="btn btn-outline-dark mb-3" disabled={busy}
        onClick={() => run(async () => setRows((await request("GET", `/${batch._id}/report`)).rows))}>Show agreement report</button>}
      {rows && (rows.length ? <table className="table">
        <caption>Agreement on assessable labels by skin-tone group</caption>
        <thead><tr><th>Group</th><th>Label</th><th>Agreed</th><th>Assessed</th><th>Agreement</th></tr></thead>
        <tbody>{rows.map(({ group, concern, agreed, assessed }) => <tr key={group + concern}>
          <td>{group}</td><td>{concern}</td><td>{agreed}</td><td>{assessed}</td><td>{Math.round(100 * agreed / assessed)}%</td>
        </tr>)}</tbody>
      </table> : <p>No assessable labels are available for this batch.</p>)}
    </>}
  </section>;
}
