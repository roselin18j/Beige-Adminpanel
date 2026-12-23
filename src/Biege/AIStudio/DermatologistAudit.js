import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import ScanPhoto from "./ScanPhoto";
import { Card, Choice, Empty, Field, Notice, Pill, SectionHead } from "./ui";

const request = (method, path = "", data) => makeApiRequest({
  method, url: "api/admin/v1/ai/audits" + path, data,
});
const errorText = (error) => error.response?.data?.message || "Unable to complete this request.";
const when = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });
const day = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });
const show = (format, value) => value ? format.format(new Date(value)) : "Date not recorded";
const plain = (values) => values.map((value) => ({ key: String(value), name: String(value) }));
const levels = ["None", "Mild", "Moderate", "Severe", "Cannot assess"];

function CaseReview({ batch, item, number, onSaved }) {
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

  return <form onSubmit={save}>
    <Card title={`Label case ${number}`} description="Judge the photo only. The AI result stays hidden so your label is independent.">
      <div className="studio-stack">
        <ScanPhoto path={`audits${path}/image`} />
        {notice && <Notice tone="bad">{notice}</Notice>}
        <fieldset disabled={busy} className="studio-stack">
          <div className="studio-fields">
            <Choice className="span-6" label="Skin type" required value={skinType} onChange={setSkinType} placeholder="Select skin type" choices={batch.skinTypes} />
            <Choice className="span-6" label="Monk skin tone" required value={monk} onChange={setMonk} placeholder="Select level"
              choices={plain(Array.from({ length: 10 }, (_, index) => index + 1))} />
          </div>
          <strong>Concern severity</strong>
          <div className="studio-fields">
            {batch.concerns.map(({ key, name }) => <Choice className="span-4" key={key} label={name} required value={concerns[key] || ""}
              onChange={(value) => setConcerns({ ...concerns, [key]: value })} placeholder="Select severity" choices={plain(levels)} />)}
          </div>
          <div><button className="btn btn-dark">{busy ? "Saving…" : "Submit blind label"}</button></div>
        </fieldset>
      </div>
    </Card>
  </form>;
}

function AgreementTable({ rows, dated }) {
  return <div className="table-responsive"><table className="table">
    <thead><tr>{dated && <th>Batch date</th>}<th>Skin-tone group</th><th>Label</th><th className="num">Agreed</th>
      <th className="num">Assessed</th><th className="num">Agreement</th></tr></thead>
    <tbody>{rows.map(({ id = "", createdAt, group, concern, agreed, assessed }) => <tr key={id + group + concern}>
      {dated && <td>{show(day, createdAt)}</td>}
      <td>{group}</td><td>{concern}</td><td className="num">{agreed}</td><td className="num">{assessed}</td>
      <td className="num"><strong>{Math.round(100 * agreed / assessed)}%</strong></td>
    </tr>)}</tbody>
  </table></div>;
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
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    request("GET").then((data) => { if (active) setBatches(data.batches); })
      .catch((failure) => { if (active) setError(errorText(failure)); });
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
    setError("");
    try { await work(); } catch (failure) { setError(errorText(failure)); }
    finally { setBusy(false); }
  }

  const trendRows = (trend || []).flatMap(({ _id, createdAt, rows }) => rows.map((row) => ({ ...row, id: _id, createdAt })));
  return <section className="studio">
    <SectionHead title="Dermatologist audit" description="Experts label scans without seeing the AI result, then both are compared.">
      {canReport && <button type="button" className="btn btn-outline-dark" disabled={busy}
        onClick={() => run(async () => setTrend(trend ? null : (await request("GET", "/trend")).batches))}>
        {trend ? "Hide batch trend" : "Compare recent batches"}
      </button>}
    </SectionHead>
    {error && <Notice tone="bad">{error}</Notice>}
    {notice && <Notice>{notice}</Notice>}
    {trend && <Card flush title="Agreement across recent batches" description="The latest 12 reviewed batches.">
      {trendRows.length ? <AgreementTable rows={trendRows} dated /> : <Empty title="Nothing to compare yet">No assessable labels are available across recent batches.</Empty>}
    </Card>}
    <div className={canCreate ? "studio-two" : undefined}>
      <Card title="Review a batch" description="Open a batch to label its cases or see its results.">
        <Choice label="Batch" value={batch?._id || ""} disabled={busy || !batches.length}
          placeholder={batches.length ? "Select a batch" : "No batches yet"}
          onChange={(id) => { if (id) run(() => open(id)); }}
          choices={batches.map(({ _id, createdAt, completed, size: count }) => ({ key: _id,
            name: `${show(when, createdAt)} · ${completed} of ${count} labelled` }))} />
      </Card>
      {canCreate && <Card title="Create a batch" description="Picks random scans with a saved photo, balanced across skin tones.">
        <form className="d-flex gap-2 align-items-end" onSubmit={(event) => {
          event.preventDefault();
          run(async () => {
            const result = await request("POST", "", { size: Number(size) });
            setReload((value) => value + 1);
            await open(result.batch._id);
            setNotice(result.auditRecorded ? "Batch created." : "Batch created. Audit logging failed.");
          });
        }}>
          <Field label="Number of scans (1 to 100)">
            <input className="form-control" type="number" min={1} max={100} required value={size} onChange={(event) => setSize(event.target.value)} />
          </Field>
          <button className="btn btn-dark" disabled={busy} style={{ minHeight: 42 }}>Create batch</button>
        </form>
      </Card>}
    </div>
    {batch && <>
      <Card flush title="Cases" description={`${batch.cases.filter(({ completed }) => completed).length} of ${batch.cases.length} labelled`}
        actions={canReport && <button type="button" className="btn btn-outline-dark" disabled={busy}
          onClick={() => run(async () => setRows((await request("GET", `/${batch._id}/report`)).rows))}>Show agreement report</button>}>
        {batch.cases.map((entry, index) => <div className="studio-item studio-item-head" key={entry._id}>
          <span className="studio-order">{index + 1}</span>
          <span className="flex-grow-1 fw-semibold">Case {index + 1}</span>
          {entry.completed ? <Pill tone="good">Labelled</Pill> : !entry.available ? <Pill tone="off">Photo unavailable</Pill>
            : canLabel ? <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => setItem(entry)}>Label case</button>
              : <Pill tone="warn">Waiting for a label</Pill>}
        </div>)}
      </Card>
      {item && <CaseReview key={item._id} batch={batch} item={item} number={batch.cases.findIndex(({ _id }) => _id === item._id) + 1}
        onSaved={async (message) => {
          await open(batch._id);
          setReload((value) => value + 1);
          setNotice(message);
        }} />}
      {rows && <Card flush title="Agreement report" description="Assessable labels by skin-tone group.">
        {rows.length ? <AgreementTable rows={rows} /> : <Empty title="No results yet">No assessable labels are available for this batch.</Empty>}
      </Card>}
    </>}
  </section>;
}
