import { useCallback, useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";

const emptyShade = {
  name: "", code: "", hex: "#A87347", lab: { l: "", a: "", b: "" },
  undertone: "neutral", finish: "satin", depth: 5, colorFamily: "", swatchUrl: "", variantIds: [],
};
const undertones = ["warm", "cool", "neutral", "olive"];
const finishes = ["matte", "dewy", "satin", "shimmer"];
const validHex = /^#[0-9a-f]{6}$/i;
const requestError = (error, fallback) => error.response?.data?.message || fallback;
const variantLabel = ({ productId, variantName, sku }) => `${productId.productname} · ${variantName} (${sku})`;

function ShadeForm({ shade, families, variants, owners, onSave, onCancel, onReload }) {
  const [profile, setProfile] = useState(() => ({ ...emptyShade, ...shade, lab: { ...emptyShade.lab, ...shade?.lab } }));
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [conflict, setConflict] = useState(false);
  const update = ({ target: { name, value } }) => setProfile((current) => ({ ...current, [name]: value }));
  const img = photoPreview || profile.swatchUrl;

  useEffect(() => {
    if (!photo) {
      setPhotoPreview("");
      return undefined;
    }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function choosePhoto(event) {
    const file = event.target.files[0];
    if (file?.size > 5 * 1024 * 1024) {
      event.target.value = "";
      setPhoto(null);
      setError("Choose a photo up to 5 MB.");
      return;
    }
    setPhoto(file || null);
    setError("");
    setNotice("");
  }

  async function measurePhoto() {
    if (!photo) return;
    setPending("measuring");
    setError("");
    setNotice("");
    try {
      const data = new FormData();
      data.append("swatch", photo);
      const { hex, lab } = await makeApiRequest({ url: "shades/measure", method: "POST", data });
      setProfile((current) => ({ ...current, hex, lab }));
      setNotice("HEX and LAB updated from the centre of the photo.");
    } catch (err) {
      setError(requestError(err, "Unable to measure that photo."));
    } finally {
      setPending("");
    }
  }

  async function submit(event) {
    event.preventDefault();
    setPending("saving");
    setConflict(false);
    setError("");
    setNotice("");
    try {
      let data = profile;
      if (photo) {
        data = new FormData();
        data.append("swatch", photo);
        data.append("shade", JSON.stringify(profile));
      }
      const result = await makeApiRequest({
        url: shade ? `shades/${shade._id}` : "shades",
        method: shade ? "PUT" : "POST",
        data,
      });
      onSave(result.shade);
    } catch (err) {
      setError(requestError(err, "Unable to save the shade."));
      setConflict(err.response?.status === 409);
    } finally {
      setPending("");
    }
  }

  return (
    <form onSubmit={submit} className="card p-3 mb-4">
      <fieldset disabled={Boolean(pending)}>
        <legend className="h5">{shade ? `Edit ${shade.name}` : "New shade"}</legend>
        <div className="row g-3">
          <label className="col-sm-6">Shade name
            <input name="name" className="form-control" value={profile.name} onChange={update} maxLength={120} required />
          </label>
          <label className="col-sm-6">Shade code
            <input name="code" className="form-control" value={profile.code} onChange={update} maxLength={64} required />
          </label>
          <div className="col-sm-3">
            <label htmlFor="shade-hex">HEX colour</label>
            <div className="d-flex gap-2">
              <input type="color" aria-label="Pick shade colour" name="hex" className="form-control form-control-color"
                value={validHex.test(profile.hex) ? profile.hex : "#000000"} onChange={update} />
              <input id="shade-hex" name="hex" className="form-control" value={profile.hex} onChange={update}
                pattern="#[0-9A-Fa-f]{6}" maxLength={7} required />
            </div>
          </div>
          {["l", "a", "b"].map((channel) => (
            <label className="col-sm-3" key={channel}>{channel === "l" ? "L*" : `${channel}*`}
              <input type="number" step="any" required className="form-control"
                min={channel === "l" ? 0 : undefined} max={channel === "l" ? 100 : undefined}
                value={profile.lab[channel]} onChange={(event) => {
                  const { value } = event.target;
                  setProfile((current) => ({ ...current, lab: { ...current.lab, [channel]: value } }));
                }} />
            </label>
          ))}
          <label className="col-sm-3">Undertone
            <select name="undertone" className="form-select text-capitalize" value={profile.undertone} onChange={update}>
              {undertones.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label className="col-sm-3">Finish
            <select name="finish" className="form-select text-capitalize" value={profile.finish} onChange={update}>
              {finishes.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label className="col-sm-3">Depth (Monk scale)
            <select name="depth" className="form-select" value={profile.depth} onChange={update} required>
              {Array.from({ length: 10 }, (_, index) => index + 1).map((depth) => (
                <option key={depth} value={depth}>{depth}{depth === 1 ? " · Fair" : depth === 10 ? " · Deep" : ""}</option>
              ))}
            </select>
          </label>
          <label className="col-sm-3">Colour family
            <select name="colorFamily" className="form-select text-capitalize" value={profile.colorFamily || ""} onChange={update}>
              <option value="">Unspecified</option>
              {families.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <div className="col-sm-6">
            <label className="d-block">Swatch photo
              <input type="file" accept="image/jpeg,image/png,image/webp" className="form-control"
                onChange={choosePhoto} />
            </label>
            <button type="button" disabled={!photo} className="btn btn-sm btn-outline-secondary mt-2" onClick={measurePhoto}>
              {pending === "measuring" ? "Measuring…" : "Measure from swatch photo"}
            </button>
          </div>
          <label className="col-sm-6">Swatch image URL
            <input name="swatchUrl" type="url" disabled={Boolean(photo)} required={!photo} className="form-control"
              value={profile.swatchUrl || ""} onChange={update} />
            {img && <img className="rounded mt-2" src={img} alt="Swatch preview" width="72" height="72" style={{ objectFit: "cover" }} />}
          </label>
          <div className="col-12">
            <label htmlFor="shade-variants" className="form-label">Linked beauty variants</label>
            <select multiple id="shade-variants" className="form-select" size={Math.max(2, Math.min(6, variants.length))}
              aria-describedby="shade-variant-help" value={profile.variantIds}
              onChange={(event) => {
                const variantIds = Array.from(event.target.selectedOptions, ({ value }) => value);
                setProfile((current) => ({ ...current, variantIds }));
              }}>
              {variants.map((variant) => {
                const assigned = owners.get(variant._id);
                const unavailable = assigned && assigned._id !== shade?._id;
                return <option key={variant._id} value={variant._id} disabled={Boolean(unavailable)}>
                  {variantLabel(variant)}{unavailable ? ` · Linked to ${assigned.name}` : ""}
                </option>;
              })}
            </select>
            <div id="shade-variant-help" className="form-text">{variants.length
              ? "Select one or more variants. Use Ctrl or Command to change a multi-selection."
              : "Add a SHADE variant to a beauty product to link it here."}</div>
          </div>
        </div>
        {error && <p className="text-danger mt-2" role="alert">
          {error} {conflict && <button type="button" className="btn btn-link btn-sm" onClick={onReload}>Reload library</button>}
        </p>}
        {notice && <p className="text-success mt-2" role="status">{notice}</p>}
        <div className="d-flex gap-2 mt-3">
          <button type="submit" className="btn btn-primary">{pending === "saving" ? "Saving…" : "Save shade"}</button>
          <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>Cancel</button>
        </div>
      </fieldset>
    </form>
  );
}

export default function ShadeLibrary({ canCreate, canEdit, canDelete }) {
  const [library, setLibrary] = useState(null);
  const [form, setForm] = useState(null);
  const [deleting, setDeleting] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async (signal) => {
    setError("");
    try {
      const response = await makeApiRequest({ url: "shades", method: "GET", signal });
      if (!signal?.aborted) setLibrary(response);
    } catch (err) {
      if (!signal?.aborted) setError(requestError(err, "Unable to load shades."));
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  function save(shade) {
    setLibrary((current) => ({ ...current, shades: [...current.shades.filter(({ _id }) => _id !== shade._id), shade] }));
    setForm(null);
    setNotice("Shade saved.");
  }

  async function remove(shade) {
    if (!window.confirm(`Delete ${shade.name} and remove its shade details from linked variants?`)) return;
    setDeleting(shade._id);
    setNotice("");
    setError("");
    try {
      await makeApiRequest({ url: `shades/${shade._id}`, method: "DELETE", data: { version: shade.version } });
      setLibrary((current) => ({ ...current, shades: current.shades.filter(({ _id }) => _id !== shade._id) }));
      setNotice("Shade deleted.");
    } catch (err) {
      setError(requestError(err, "Unable to delete the shade."));
    } finally {
      setDeleting("");
    }
  }

  const sorted = [...(library?.shades || [])].sort((left, right) =>
    (left.depth ?? 11) - (right.depth ?? 11) || left.name.localeCompare(right.name));
  const variants = library?.variants || [];
  const owners = new Map(sorted.flatMap((shade) => shade.variantIds.map((id) => [id, shade])));
  const variantsById = new Map(variants.map((variant) => [variant._id, variant]));
  function openForm(shade) {
    setError("");
    setNotice("");
    setForm({ shade });
  }

  return (
    <section className="container-fluid py-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <h1 className="h3 mb-0">Shade library</h1>
        <div className="d-flex gap-2">
          {error && <button className="btn btn-outline-secondary" type="button" onClick={() => load()}>Reload</button>}
          {canCreate && <button type="button" className="btn btn-primary" disabled={!library || Boolean(form || deleting)}
            onClick={() => openForm(null)}>New shade</button>}
        </div>
      </div>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {notice && <p role="status" className="text-success">{notice}</p>}
      {!library && !error && <p role="status">Loading shades…</p>}
      {library && !sorted.length && !form && <p>No shades yet.</p>}
      {form && <ShadeForm key={form.shade?._id || "new"} shade={form.shade} families={library.families}
        variants={variants} owners={owners} onSave={save} onCancel={() => setForm(null)}
        onReload={() => { setForm(null); load(); }} />}
      <div className="row g-3">
        {sorted.map((shade) => (
          <article className="col-sm-6 col-xl-3" key={shade._id}>
            <div className="card p-3 h-100">
              <div className="ratio ratio-4x3 mb-2 rounded overflow-hidden" style={{ backgroundColor: shade.hex }}>
                {shade.swatchUrl && <img src={shade.swatchUrl} loading="lazy" alt={`${shade.name} swatch`} style={{ objectFit: "cover" }} />}
              </div>
              <h2 className="h6 mb-1">{shade.name}</h2>
              <p className="small text-secondary mb-2">{shade.code}</p>
              <p className="small mb-2">
                {shade.hex} · {shade.undertone} · {shade.finish} · Monk {shade.depth}
                <br />{shade.lab ? `L* ${shade.lab.l}, a* ${shade.lab.a}, b* ${shade.lab.b}` : "LAB values needed"}
                {!shade.swatchUrl && <><br />Swatch image needed</>}
              </p>
              {shade.variantIds.length
                ? <ul className="small ps-3">{shade.variantIds.map((id) => variantsById.has(id) &&
                  <li key={id}>{variantLabel(variantsById.get(id))}</li>)}</ul>
                : <p className="small text-secondary">No linked variants</p>}
              <div className="d-flex gap-2 mt-auto">
                {canEdit && <button type="button" className="btn btn-sm btn-outline-primary" disabled={Boolean(form || deleting)}
                  onClick={() => openForm(shade)}>Edit shade</button>}
                {canDelete && <button type="button" className="btn btn-sm btn-outline-danger" disabled={Boolean(form || deleting)}
                  onClick={() => remove(shade)}>{deleting === shade._id ? "Deleting…" : "Delete"}</button>}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
