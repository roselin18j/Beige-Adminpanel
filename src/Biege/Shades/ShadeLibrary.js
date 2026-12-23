import { readableLabel } from "../labels";
import { useCallback, useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { toast } from "react-toastify";

const emptyShade = {
  name: "",
  code: "",
  hex: "#A87347",
  lab: { l: "", a: "", b: "" },
  undertone: "neutral",
  finish: "satin",
  depth: 5,
  colorFamily: "",
  swatchUrl: "",
  variantIds: [],
};
const undertones = ["warm", "cool", "neutral", "olive"];
const finishes = ["matte", "dewy", "satin", "shimmer", "natural"];
const validHex = /^#[0-9a-f]{6}$/i;
// sRGB (D65) conversion kept in step with Backend/utils/shadeColor.js.
function hexToLab(hex) {
  if (!validHex.test(hex || "")) return null;
  const linear = hex.slice(1).match(/../g).map((part) => {
    const channel = parseInt(part, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const xyz = [
    [0.4124564, 0.3575761, 0.1804375],
    [0.2126729, 0.7151522, 0.0721750],
    [0.0193339, 0.1191920, 0.9503041],
  ].map((row) => row.reduce((sum, weight, index) => sum + weight * linear[index], 0));
  const white = [0.95047, 1, 1.08883];
  const delta = 6 / 29;
  const [x, y, z] = xyz.map((component, index) => {
    const ratio = component / white[index];
    return ratio > delta ** 3 ? Math.cbrt(ratio) : ratio / (3 * delta ** 2) + 4 / 29;
  });
  const round = (value) => Math.round(value * 100) / 100 || 0;
  return { l: Math.min(100, round(116 * y - 16)), a: round(500 * (x - y)), b: round(200 * (y - z)) };
}
function labToHex(lab) {
  if (![lab?.l, lab?.a, lab?.b].every((value) => Number.isFinite(Number(value))) || Number(lab.l) < 0 || Number(lab.l) > 100) return null;
  const [l, a, b] = [Number(lab.l), Number(lab.a), Number(lab.b)];
  const delta = 6 / 29;
  const inverse = (value) => value > delta ? value ** 3 : 3 * delta ** 2 * (value - 4 / 29);
  const fy = (l + 16) / 116;
  const xyz = [inverse(fy + a / 500) * 0.95047, inverse(fy), inverse(fy - b / 200) * 1.08883];
  const linear = [
    3.2404542 * xyz[0] - 1.5371385 * xyz[1] - 0.4985314 * xyz[2],
    -0.969266 * xyz[0] + 1.8760108 * xyz[1] + 0.041556 * xyz[2],
    0.0556434 * xyz[0] - 0.2040259 * xyz[1] + 1.0572252 * xyz[2],
  ];
  if (linear.some((channel) => channel < -0.0005 || channel > 1.0005)) return null;
  const srgb = linear.map((channel) => {
    const bounded = Math.max(0, Math.min(1, channel));
    return Math.round(255 * (bounded <= 0.0031308 ? 12.92 * bounded : 1.055 * bounded ** (1 / 2.4) - 0.055));
  });
  return `#${srgb.map((channel) => channel.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}
const requestError = (error, fallback) =>
  error.response?.data?.message || fallback;
const variantLabel = ({ productId, variantName, sku }) =>
  `${productId?.productname || "Product"} · ${variantName || "Variant"} (${sku || "no SKU"})`;
const idsOf = (shade) => (Array.isArray(shade?.variantIds) ? shade.variantIds : []);

function ShadeForm({
  shade,
  families = [],
  variants = [],
  owners,
  onSave,
  onCancel,
  onReload,
}) {
  const [profile, setProfile] = useState(() => ({
    ...emptyShade,
    ...shade,
    lab: { ...emptyShade.lab, ...shade?.lab },
    variantIds: idsOf(shade),
  }));
  const [photo, setPhoto] = useState(null);
  const [photoMeasured, setPhotoMeasured] = useState(false);
  const [photoPreview, setPhotoPreview] = useState("");
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [conflict, setConflict] = useState(false);
  const update = ({ target: { name, value } }) => setProfile((current) => ({
    ...current,
    [name]: value,
    ...(name === "hex" && validHex.test(value) ? { lab: hexToLab(value) } : {}),
  }));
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
    if (file) {
      setPhotoMeasured(false);
      setProfile((current) => ({ ...current, swatchUrl: "", lab: { l: "", a: "", b: "" } }));
      setNotice("Measure this new photo before saving; the previous colour values were cleared.");
    } else {
      setPhotoMeasured(false);
    }
    setError("");
    if (!file) setNotice("");
  }

  async function measurePhoto() {
    if (!photo) return;
    setPending("measuring");
    setError("");
    setNotice("");
    try {
      const data = new FormData();
      data.append("swatch", photo);
      const { hex, lab } = await makeApiRequest({
        url: "shades/measure",
        method: "POST",
        data,
      });
      if (!validHex.test(hex || "") || !lab || ![lab.l, lab.a, lab.b].every(Number.isFinite)) {
        throw new Error("The measurement did not return valid HEX and LAB values.");
      }
      setProfile((current) => ({ ...current, hex, lab }));
      setPhotoMeasured(true);
      setNotice("HEX and LAB updated from the centre of the photo.");
    } catch (err) {
      setError(requestError(err, "Unable to measure that photo."));
    } finally {
      setPending("");
    }
  }

  async function submit(event) {
    event.preventDefault();
    const channels = [profile.lab?.l, profile.lab?.a, profile.lab?.b];
    if (!validHex.test(profile.hex || "") || channels.some((value) => value === "" || value === null || value === undefined || !Number.isFinite(Number(value))) || Number(profile.lab.l) < 0 || Number(profile.lab.l) > 100) {
      setError("Enter a valid HEX colour and all three finite LAB values (L* from 0 to 100).");
      return;
    }
    if (photo && !photoMeasured) {
      setError("Measure the new swatch photo before saving.");
      return;
    }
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
      toast.error(requestError(err, "Unable to save the shade."));
      setConflict(err.response?.status === 409);
    } finally {
      setPending("");
    }
  }

  return (
    <form onSubmit={submit} className="card p-3 mb-4">
      <fieldset disabled={Boolean(pending)}>
        <legend className="h5">
          {shade ? `Edit ${shade.name || "shade"}` : "New shade"}
        </legend>
        <div className="row g-3">
          <label className="col-sm-6">
            Shade name
            <input
              name="name"
              className="form-control"
              value={profile.name || ""}
              onChange={update}
              maxLength={120}
              required
            />
          </label>
          <label className="col-sm-6">
            Shade code
            <input
              name="code"
              className="form-control"
              value={profile.code || ""}
              onChange={update}
              maxLength={64}
              required
            />
          </label>
          <div className="col-sm-3">
            <label htmlFor="shade-hex">HEX colour</label>
            <div className="d-flex gap-2">
              <input
                type="color"
                aria-label="Pick shade colour"
                name="hex"
                className="form-control form-control-color"
                value={validHex.test(profile.hex) ? profile.hex : "#000000"}
                onChange={update}
              />
              <input
                id="shade-hex"
                name="hex"
                className="form-control"
                value={profile.hex || ""}
                onChange={update}
                pattern="#[0-9A-Fa-f]{6}"
                maxLength={7}
                required
              />
            </div>
          </div>
          {["l", "a", "b"].map((channel) => (
            <label className="col-sm-3" key={channel}>
              {channel === "l" ? "L*" : `${channel}*`}
              <input
                type="number"
                step="any"
                required
                className="form-control"
                min={channel === "l" ? 0 : undefined}
                max={channel === "l" ? 100 : undefined}
                value={profile.lab?.[channel] ?? ""}
                onChange={(event) => {
                  const { value } = event.target;
                  setProfile((current) => {
                    const lab = { ...current.lab, [channel]: value };
                    const complete = [lab.l, lab.a, lab.b].every((item) => item !== "" && Number.isFinite(Number(item)));
                    const hex = complete ? labToHex(lab) : null;
                    return { ...current, lab, ...(hex ? { hex } : {}) };
                  });
                }}
              />
            </label>
          ))}
          <label className="col-sm-3">
            Undertone
            <select
              name="undertone"
              className="form-select text-capitalize"
              value={profile.undertone}
              onChange={update}
            >
              {undertones.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label className="col-sm-3">
            Finish
            <select
              name="finish"
              className="form-select text-capitalize"
              value={profile.finish}
              onChange={update}
            >
              {finishes.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label className="col-sm-3">
            Depth (Monk scale)
            <select
              name="depth"
              className="form-select"
              value={profile.depth}
              onChange={update}
              required
            >
              {Array.from({ length: 10 }, (_, index) => index + 1).map(
                (depth) => (
                  <option key={depth} value={depth}>
                    {depth}
                    {depth === 1 ? " · Fair" : depth === 10 ? " · Deep" : ""}
                  </option>
                ),
              )}
            </select>
          </label>
          <label className="col-sm-3">
            Colour family
            <select
              name="colorFamily"
              className="form-select text-capitalize"
              value={profile.colorFamily || ""}
              onChange={update}
            >
              <option value="">Unspecified</option>
              {families.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <div className="col-sm-6">
            <label className="d-block">
              Swatch photo
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="form-control"
                onChange={choosePhoto}
              />
            </label>
            <button
              type="button"
              disabled={!photo}
              className="btn btn-sm btn-outline-secondary mt-2"
              onClick={measurePhoto}
            >
              {pending === "measuring"
                ? "Measuring…"
                : "Measure from swatch photo"}
            </button>
          </div>

          <label className="col-sm-6">
            Swatch image URL
            <input
              name="swatchUrl"
              type="url"
              disabled={Boolean(photo)}
              required={!photo}
              className="form-control"
              value={profile.swatchUrl || ""}
              onChange={update}
            />
            {img && (
              <img
                className="rounded mt-2"
                src={img}
                alt="Swatch preview"
                width="72"
                height="72"
                style={{ objectFit: "cover" }}
              />
            )}
          </label>

          <div className="col-12">
            <label htmlFor="shade-variants" className="form-label">
              Linked beauty variants
            </label>
            <select
              multiple
              id="shade-variants"
              className="form-select"
              size={Math.max(2, Math.min(6, variants.length))}
              aria-describedby="shade-variant-help"
              value={profile.variantIds}
              onChange={(event) => {
                const variantIds = Array.from(
                  event.target.selectedOptions,
                  ({ value }) => value,
                );
                setProfile((current) => ({ ...current, variantIds }));
              }}
            >
              {variants.map((variant) => {
                const assigned = owners.get(variant._id);
                const unavailable = assigned && assigned._id !== shade?._id;
                return (
                  <option
                    key={variant._id}
                    value={variant._id}
                    disabled={Boolean(unavailable)}
                  >
                    {variantLabel(variant)}
                    {unavailable ? ` · Linked to ${assigned.name}` : ""}
                  </option>
                );
              })}
            </select>
            <div id="shade-variant-help" className="form-text">
              {variants.length
                ? "Select one or more variants. Use Ctrl or Command to change a multi-selection."
                : "Add a SHADE variant to a beauty product to link it here."}
            </div>
          </div>
        </div>
        {error && (
          <p className="text-danger mt-2" role="alert">
            {error}{" "}
            {conflict && (
              <button
                type="button"
                className="btn btn-link btn-sm"
                onClick={onReload}
              >
                Reload library
              </button>
            )}
          </p>
        )}
        {notice && (
          <p className="text-success mt-2" role="status">
            {notice}
          </p>
        )}
        <div className="d-flex gap-2 mt-3">
          <button type="submit" className="btn btn-primary">
            {pending === "saving" ? "Saving…" : "Save shade"}
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={onCancel}
          >
            Cancel
          </button>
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
  const [query, setQuery] = useState("");
  const [undertoneFilter, setUndertoneFilter] = useState("");
  const [finishFilter, setFinishFilter] = useState("");
  const [familyFilter, setFamilyFilter] = useState("");
  const [depthFilter, setDepthFilter] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const load = useCallback(async (signal) => {
    setError("");
    try {
      const response = await makeApiRequest({
        url: "shades",
        method: "GET",
        signal,
      });
      if (!signal?.aborted) setLibrary(response);
    } catch (err) {
      if (!signal?.aborted)
        setError(requestError(err, "Unable to load shades."));
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  function save(shade) {
    setLibrary((current) => ({
      ...current,
      shades: [
        ...(current?.shades || []).filter(({ _id }) => _id !== shade._id),
        shade,
      ],
    }));
    setForm(null);
    setNotice("Shade saved.");
    toast.success("Shade saved.");
  }

  async function remove(shade) {
    if (
      !window.confirm(
        `Delete ${shade.name || "this shade"}? Linked shades must be unlinked from their beauty variants first.`,
      )
    )
      return;
    setDeleting(shade._id);
    setNotice("");
    setError("");
    try {
      await makeApiRequest({
        url: `shades/${shade._id}`,
        method: "DELETE",
        data: { version: shade.version },
      });
      setLibrary((current) => ({
        ...current,
        shades: (current?.shades || []).filter(({ _id }) => _id !== shade._id),
      }));
      setNotice("Shade deleted.");
      toast.success("Shade deleted.");
    } catch (err) {
      setError(requestError(err, "Unable to delete the shade."));
      toast.error(requestError(err, "Unable to delete the shade."));
    } finally {
      setDeleting("");
    }
  }

  const sorted = [...(library?.shades || [])].sort(
    (left, right) =>
      (left.depth ?? 11) - (right.depth ?? 11) ||
      String(left.name || "").localeCompare(String(right.name || "")),
  );
  const filtered = sorted.filter(
    (shade) =>
      (!undertoneFilter || shade.undertone === undertoneFilter) &&
      (!finishFilter || shade.finish === finishFilter) &&
      (!familyFilter || shade.colorFamily === familyFilter) &&
      (!depthFilter || Number(shade.depth) === Number(depthFilter)) &&
      (!query.trim() ||
        [shade.name, shade.code, shade.colorFamily, shade.hex].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
        )),
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice(
    (Math.min(page, pageCount) - 1) * pageSize,
    Math.min(page, pageCount) * pageSize,
  );
  const variants = library?.variants || [];
  const owners = new Map(
    sorted.flatMap((shade) => idsOf(shade).map((id) => [id, shade])),
  );
  const variantsById = new Map(
    variants.map((variant) => [variant._id, variant]),
  );

  function openForm(shade) {
    setError("");
    setNotice("");
    setForm({ shade });
  }

  return (
    <section className="container-fluid py-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div>
          <h1 className="mb-1">Shade library</h1>
          <p className="mb-0 text-secondary">Colours used for product variants and LookAI matching.</p>
        </div>
        <div className="d-flex gap-2">
          {error && (
            <button
              className="btn btn-outline-secondary"
              type="button"
              onClick={() => load()}
            >
              Reload
            </button>
          )}
          {canCreate && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={!library || Boolean(form || deleting)}
              onClick={() => openForm(null)}
            >
              New shade
            </button>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-success">
          {notice}
        </p>
      )}
      {!library && !error && <p role="status">Loading shades…</p>}
      {library && !sorted.length && !form && <p>No shades yet.</p>}
      {library && sorted.length > 0 && (
        <div className="row g-3 mb-3">
          <label className="col-md-4">
            Search shades
            <input
              className="form-control"
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Name, code, family or HEX"
            />
          </label>
          <label className="col-md-2">
            Undertone
            <select
              className="form-select"
              value={undertoneFilter}
              onChange={(event) => {
                setUndertoneFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All undertones</option>
              {undertones.map((item) => (
                <option key={item} value={item}>
                  {readableLabel(item)}
                </option>
              ))}
            </select>
          </label>
          <label className="col-md-2">
            Finish
            <select className="form-select" value={finishFilter} onChange={(event) => { setFinishFilter(event.target.value); setPage(1); }}>
              <option value="">All finishes</option>
              {finishes.map((item) => <option key={item} value={item}>{readableLabel(item)}</option>)}
            </select>
          </label>
          <label className="col-md-2">
            Colour family
            <select className="form-select" value={familyFilter} onChange={(event) => { setFamilyFilter(event.target.value); setPage(1); }}>
              <option value="">All families</option>
              {(library.families || []).map((item) => <option key={item} value={item}>{readableLabel(item)}</option>)}
            </select>
          </label>
          <label className="col-md-2">
            Monk depth
            <select className="form-select" value={depthFilter} onChange={(event) => { setDepthFilter(event.target.value); setPage(1); }}>
              <option value="">All depths</option>
              {Array.from({ length: 10 }, (_, index) => index + 1).map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
        </div>
      )}
      {form && (
        <ShadeForm
          key={form.shade?._id || "new"}
          shade={form.shade}
          families={library?.families || []}
          variants={variants}
          owners={owners}
          onSave={save}
          onCancel={() => setForm(null)}
          onReload={() => {
            setForm(null);
            load();
          }}
        />
      )}
      <div className="row g-3">
        {visible.map((shade) => (
          <article className="col-sm-6 col-xl-3" key={shade._id}>
            <div className="card p-3 h-100">
              <div
                className="ratio ratio-4x3 mb-2 rounded overflow-hidden"
                style={{ backgroundColor: shade.hex || "#cccccc" }}
              >
                {shade.swatchUrl && (
                  <img
                    src={shade.swatchUrl}
                    loading="lazy"
                    alt={`${shade.name || "Shade"} swatch`}
                    style={{ objectFit: "cover" }}
                  />
                )}
              </div>
              <h2 className="h6 mb-1">{shade.name || "Unnamed shade"}</h2>
              <p className="small text-secondary mb-2">
                {shade.code || "No code"}
              </p>
              <p className="small mb-2">
                {shade.hex || "No HEX"} · {shade.undertone || "—"} ·{" "}
                {shade.finish || "—"} · Monk {shade.depth ?? "—"}
                <br />
                {shade.lab
                  ? `L* ${shade.lab.l}, a* ${shade.lab.a}, b* ${shade.lab.b}`
                  : "LAB values needed"}
                {!shade.swatchUrl && (
                  <>
                    <br />
                    Swatch image needed
                  </>
                )}
              </p>
              <p className="small mb-2" role="status">
                LookAI: {validHex.test(shade.hex || "") && shade.lab && [shade.lab.l, shade.lab.a, shade.lab.b].every((value) => Number.isFinite(Number(value)))
                  ? (idsOf(shade).length ? "Shade data ready; product eligibility depends on active AI settings and stock." : "Not eligible · link a Beauty shade variant")
                  : "Not eligible · valid HEX and LAB values required"}
              </p>
              {idsOf(shade).length ? (
                <ul className="small ps-3">
                  {idsOf(shade).map(
                    (id) =>
                      variantsById.has(id) && (
                        <li key={id}>{variantLabel(variantsById.get(id))}</li>
                      ),
                  )}
                </ul>
              ) : (
                <p className="small text-secondary">No linked variants</p>
              )}
              <div className="d-flex gap-2 mt-auto">
                {canEdit && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary"
                    disabled={Boolean(form || deleting)}
                    onClick={() => openForm(shade)}
                  >
                    Edit shade
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    disabled={Boolean(form || deleting)}
                    onClick={() => remove(shade)}
                  >
                    {deleting === shade._id ? "Deleting…" : "Delete"}
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
      {filtered.length > pageSize && (
        <nav
          className="d-flex align-items-center justify-content-center gap-3 mt-4"
          aria-label="Shade pages"
        >
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            disabled={page <= 1}
            onClick={() => setPage((value) => value - 1)}
          >
            Previous
          </button>
          <span>
            Page {Math.min(page, pageCount)} of {pageCount}
          </span>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            disabled={page >= pageCount}
            onClick={() => setPage((value) => value + 1)}
          >
            Next
          </button>
        </nav>
      )}
      {sorted.length > 0 && !filtered.length && (
        <p>No shades match those filters.</p>
      )}
    </section>
  );
}
