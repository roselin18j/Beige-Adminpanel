import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";

const defaultProfile = { hex: "#A87347", undertone: "neutral", finish: "satin", depth: 5, swatchUrl: "" };
const undertones = ["warm", "cool", "neutral", "olive"];
const finishes = ["matte", "dewy", "satin", "shimmer"];

function ShadeForm({ shade, families, onSave, onCancel }) {
  const [profile, setProfile] = useState(shade.shadeProfile || defaultProfile);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const update = (event) => setProfile({ ...profile, [event.target.name]: event.target.value });

  async function samplePhoto(event) {
    const image = event.target.files[0];
    if (!image) return;
    setError("");
    try {
      const bitmap = await createImageBitmap(image);
      try {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 1;
        const context = canvas.getContext("2d");
        const side = Math.max(1, Math.floor(Math.min(bitmap.width, bitmap.height) / 10));
        context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 1, 1);
        const [r, g, b, alpha] = context.getImageData(0, 0, 1, 1).data;
        if (!alpha) throw new Error("Transparent swatch");
        const hex = "#" + [r, g, b].map((channel) => channel.toString(16).padStart(2, "0")).join("");
        setProfile((current) => ({ ...current, hex }));
      } finally {
        bitmap.close();
      }
    } catch {
      setError("Unable to read a colour from that photo.");
    }
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await makeApiRequest({ url: `shades/${shade._id}`, method: "PUT", data: profile });
      onSave(shade._id, result.shadeProfile);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save the shade.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card p-3 mb-4">
      <fieldset disabled={busy}>
        <legend className="h5">{shade.productId.productname} · {shade.variantName}</legend>
        <div className="row g-3">
          <label className="col-sm-3">Hex colour
            <input className="form-control form-control-color" name="hex" type="color" value={profile.hex} onChange={update} />
          </label>
          <label className="col-sm-3">Undertone
            <select name="undertone" className="form-select" value={profile.undertone} onChange={update}>
              {undertones.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label className="col-sm-3">Finish
            <select name="finish" className="form-select" value={profile.finish} onChange={update}>
              {finishes.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label className="col-sm-3">Monk depth (1–10)
            <input name="depth" type="number" min="1" max="10" required className="form-control" value={profile.depth} onChange={update} />
          </label>
          <label className="col-sm-6">Colour family
            <select name="colorFamily" className="form-select text-capitalize" value={profile.colorFamily || ""} onChange={update}>
              <option value="">Unspecified</option>
              {families.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label className="col-sm-6">Swatch image URL
            <input name="swatchUrl" type="url" className="form-control" value={profile.swatchUrl || ""} onChange={update} />
          </label>
          <label className="col-sm-6">Sample the centre of a swatch photo
            <input type="file" accept="image/*" className="form-control" onChange={samplePhoto} />
          </label>
        </div>
        {error && <p className="text-danger mt-2" role="alert">{error}</p>}
        <div className="d-flex gap-2 mt-3">
          <button type="submit" className="btn btn-primary">{busy ? "Saving…" : "Save shade"}</button>
          <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>Cancel</button>
        </div>
      </fieldset>
    </form>
  );
}

export default function ShadeLibrary({ canEdit }) {
  const [shades, setShades] = useState(null);
  const [families, setFamilies] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    makeApiRequest({ url: "shades", method: "GET" }).then((result) => {
      if (active) { setShades(result.shades); setFamilies(result.families || []); }
    }).catch((err) => {
      if (active) setError(err.response?.data?.message || "Unable to load shades.");
    });
    return () => { active = false; };
  }, []);

  function save(id, shadeProfile) {
    setShades((current) => current.map((shade) => shade._id === id ? { ...shade, shadeProfile } : shade));
    setEditingId(null);
    setNotice("Shade saved.");
  }

  const editing = shades?.find((shade) => shade._id === editingId);
  const sorted = [...(shades || [])].sort((a, b) =>
    (a.shadeProfile?.depth ?? 11) - (b.shadeProfile?.depth ?? 11) ||
    a.variantName.localeCompare(b.variantName));

  return (
    <section className="container-fluid py-4">
      <h1 className="h3 mb-4">Shade library</h1>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {notice && <p role="status" className="text-success">{notice}</p>}
      {!shades && !error && <p role="status">Loading shades…</p>}
      {shades?.length === 0 && <p>Create a shade variant on a beauty product to add its swatch.</p>}
      {editing && canEdit && <ShadeForm key={editing._id} shade={editing} families={families} onSave={save} onCancel={() => setEditingId(null)} />}
      <div className="row g-3">
        {sorted.map((shade) => {
          const profile = shade.shadeProfile;
          return (
            <article className="col-sm-6 col-xl-3" key={shade._id}>
              <div className="card p-3 h-100">
                {profile && (
                  <div className="ratio ratio-4x3 mb-2 rounded" style={{ backgroundColor: profile.hex }}>
                    {profile.swatchUrl && <img className="object-fit-cover rounded" src={profile.swatchUrl} alt={`${shade.variantName} swatch`} />}
                  </div>
                )}
                <h2 className="h6 mb-1">{shade.variantName}</h2>
                <p className="small text-secondary mb-2">{shade.productId.productname} · {shade.sku}</p>
                {profile ? (
                  <p className="small mb-2">
                    {profile.hex} · {profile.undertone} · {profile.finish} · Depth {profile.depth}
                    <br />L* {profile.lab.l}, a* {profile.lab.a}, b* {profile.lab.b}
                  </p>
                ) : <p className="small">Swatch details needed</p>}
                {canEdit && (
                  <button type="button" className="btn btn-sm btn-outline-primary align-self-start mt-auto"
                    onClick={() => { setNotice(""); setEditingId(shade._id); }}>
                    {profile ? "Edit shade" : "Add swatch"}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
