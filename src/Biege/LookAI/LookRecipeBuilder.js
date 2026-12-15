import { useEffect, useState } from "react";
import LookReferenceSettings from "./LookReferenceSettings";
import LookShadePreview from "./LookShadePreview";
import { makeApiRequest } from "../../AxiosServices/apiCall";

let stepSequence = 0;
const stepDefaults = { role: "", required: true, finish: "", coverage: "", colorRule: { mode: "manual", offset: 0, family: "" },
  tutorialImage: "", tutorialVideo: "", placements: [] };
const newStep = () => ({ id: `new-${++stepSequence}`, title: "", instruction: "", productId: "", variantId: "", ...stepDefaults });
const newRecipe = () => ({ name: "", slug: "", enabled: false, steps: [newStep()], category: "everyday",
  description: "", coverImage: "", beforeImage: "", afterImage: "", difficulty: "beginner", minutes: null,
  occasionTags: [], tagInput: "", featured: false, inspiredBy: "", imageCredit: "", licenseConfirmed: false });
const featureLabels = { faceShape: "Face shape", eyeShape: "Eye shape", lipShape: "Lip shape" };
const difficultyLabels = { beginner: "Beginner", intermediate: "Intermediate", pro: "Pro" };

export default function LookRecipeBuilder({ canCreate, canEdit, canDelete }) {
  const [recipes, setRecipes] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stepOptions, setStepOptions] = useState({ roles: [], finishes: [], coverages: [], families: [] });
  const [categoryFilter, setCategoryFilter] = useState("");
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let current = true;
    makeApiRequest({ url: "look-recipes", method: "GET" }).then((response) => {
      if (!current) return;
      setRecipes(response.recipes);
      setProducts(response.products);
      setCategories(response.categories || []);
      if (response.options) setStepOptions(response.options);
    }).catch((failure) => {
      if (current) setError(failure.response?.data?.message || "Unable to load look recipes.");
    });
    return () => { current = false; };
  }, []);

  function edit(recipe, duplicate = false) {
    setError("");
    setNotice("");
    setDeleting(null);
    setDraft(recipe ? { ...newRecipe(), ...recipe, tagInput: recipe.occasionTags?.join(", ") || "",
      ...(duplicate ? { _id: undefined, name: (recipe.name + " copy").slice(0, 100), slug: "", enabled: false,
        featured: false, licenseConfirmed: false } : {}), steps: recipe.steps.map((step) => ({
      ...stepDefaults, ...step, id: step._id, productId: step.productId || "", variantId: step.variantId || "",
    })) } : newRecipe());
  }

  function updateStep(index, changes) {
    setDraft((current) => ({
      ...current,
      steps: current.steps.map((step, position) => position === index ? { ...step, ...changes } : step),
    }));
  }

  function moveStep(index, to) {
    setDraft((current) => {
      const steps = [...current.steps];
      [steps[index], steps[to]] = [steps[to], steps[index]];
      return { ...current, steps };
    });
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { recipe, auditRecorded } = await makeApiRequest({
        url: draft._id ? `look-recipes/${draft._id}` : "look-recipes",
        method: draft._id ? "PUT" : "POST",
        data: {
          name: draft.name,
          slug: draft.slug,
          enabled: draft.enabled,
          category: draft.category,
          description: draft.description,
          coverImage: draft.coverImage,
          beforeImage: draft.beforeImage,
          afterImage: draft.afterImage,
          difficulty: draft.difficulty,
          minutes: draft.minutes === "" || draft.minutes === null ? null : Number(draft.minutes),
          occasionTags: draft.tagInput.split(",").map((tag) => tag.trim()).filter(Boolean),
          featured: draft.featured,
          inspiredBy: draft.inspiredBy,
          imageCredit: draft.imageCredit,
          licenseConfirmed: draft.licenseConfirmed,
          steps: draft.steps.map(({ id, ...step }) => ({
            ...step, colorRule: { ...step.colorRule, offset: Number(step.colorRule.offset) },
          })),
        },
      });
      setRecipes((current) => [...current.filter((item) => item._id !== recipe._id), recipe]
        .sort((left, right) => left.name.localeCompare(right.name)));
      setDraft(null);
      setNotice(auditRecorded ? "Look recipe saved." : "Look recipe saved. Audit logging failed.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save the recipe.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await makeApiRequest({ url: "api/admin/v1/ai/looks/" + deleting._id, method: "DELETE" });
      setRecipes((current) => current.filter(({ _id }) => _id !== deleting._id));
      setDeleting(null);
      setNotice(result.auditRecorded ? "Look recipe deleted." : "Look deleted. Audit logging failed.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to delete this look.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="container-fluid py-4">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h1 className="h3 mb-0">Look recipes</h1>
        {canCreate && recipes && !draft && <button type="button" className="btn btn-primary" onClick={() => edit(null)}>New recipe</button>}
      </div>
      {error && <p className="text-danger" role="alert">{error}</p>}
      {notice && <p className="text-success" role="status">{notice}</p>}
      {!recipes && !error && <p role="status">Loading recipes…</p>}
      {draft && (
        <form onSubmit={save} className="card p-3 mb-4">
          <fieldset disabled={busy}>
            <legend className="h5">{draft._id ? "Edit recipe" : "New recipe"}</legend>
            <div className="row g-3 mb-3">
              <label className="col-md-6">Name
                <input className="form-control" required maxLength={100} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
              </label>
              <label className="col-md-6">Slug
                <input className="form-control" required maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  placeholder="everyday-glow" value={draft.slug} onChange={(event) => setDraft({ ...draft, slug: event.target.value })} />
              </label>
            </div>
            <div className="row g-2 mb-3">
              <label className="col-md-6">Category
                <select className="form-select" value={draft.category} required onChange={(event) =>
                  setDraft({ ...draft, category: event.target.value, licenseConfirmed: false })}>
                  {categories.map(({ key, name, active }) => <option key={key} value={key}>{name}{active ? "" : " (inactive)"}</option>)}
                </select>
              </label>
              <label className="col-md-3">Difficulty
                <select className="form-select" value={draft.difficulty}
                  onChange={(event) => setDraft({ ...draft, difficulty: event.target.value })}>
                  {Object.entries(difficultyLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
              <label className="col-md-3">Time in minutes
                <input type="number" min={1} max={360} className="form-control" value={draft.minutes ?? ""}
                  onChange={(event) => setDraft({ ...draft, minutes: event.target.value })} />
              </label>
              <label className="col-12">Description
                <textarea className="form-control" value={draft.description} maxLength={1000}
                  onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
              </label>
              {[["coverImage", "Cover image URL"], ["beforeImage", "Before image URL"], ["afterImage", "After image URL"]].map(([key, label]) => (
                <label key={key} className="col-md-4">{label}
                  <input type="url" className="form-control" value={draft[key]} maxLength={1000}
                    onChange={(event) => setDraft({ ...draft, [key]: event.target.value, licenseConfirmed: false })} />
                </label>
              ))}
              <label className="col-md-8">Occasion tags, separated by commas
                <input className="form-control" maxLength={480} value={draft.tagInput}
                  onChange={(event) => setDraft({ ...draft, tagInput: event.target.value })} />
              </label>
              <label className="col-md-4 form-check align-self-end ps-4">
                <input type="checkbox" className="form-check-input" checked={draft.featured}
                  onChange={(event) => setDraft({ ...draft, featured: event.target.checked })} /> Featured
              </label>
              {draft.category === "celebrity-inspired" && <>
                <label className="col-md-6">Inspired by
                  <input className="form-control" value={draft.inspiredBy} maxLength={120} required={draft.enabled}
                    onChange={(event) => setDraft({ ...draft, inspiredBy: event.target.value, licenseConfirmed: false })} />
                </label>
                <label className="col-md-6">Image source or credit
                  <input className="form-control" value={draft.imageCredit} maxLength={300} required={draft.enabled}
                    onChange={(event) => setDraft({ ...draft, imageCredit: event.target.value, licenseConfirmed: false })} />
                </label>
                <label className="col-12 form-check ps-4">
                  <input type="checkbox" className="form-check-input" checked={draft.licenseConfirmed} required={draft.enabled}
                    onChange={(event) => setDraft({ ...draft, licenseConfirmed: event.target.checked })} /> Image licence confirmed
                </label>
              </>}
            </div>
            <label className="form-check mb-3">
              <input type="checkbox" className="form-check-input" checked={draft.enabled} onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })} />
              Published
            </label>
            {draft.steps.map((step, index) => {
              const options = products.find(({ _id }) => _id === step.productId)?.variants || [];
              return (
              <fieldset className="border rounded p-3 mb-3" key={step.id}>
                <legend className="h6 float-none w-auto px-1">Step {index + 1}</legend>
                <div className="row g-2">
                  <label className="col-md-6">Step title
                    <input className="form-control" required maxLength={100} value={step.title}
                      onChange={(event) => updateStep(index, { title: event.target.value })} />
                  </label>
                  <label className="col-md-6">Product
                    <select className="form-select" value={step.productId}
                      onChange={(event) => updateStep(index, { productId: event.target.value, variantId: "" })}>
                      <option value="">No product required</option>
                      {step.productId && !products.some(({ _id }) => _id === step.productId) &&
                        <option value={step.productId}>Removed product</option>}
                      {products.map((product) => (
                        <option key={product._id} value={product._id}>
                          {product.productname}{product.sku && ` · ${product.sku}`}{product.productStatus !== 1 && " (inactive)"}
                        </option>
                      ))}
                    </select>
                  </label>
                  {(options.length > 0 || step.variantId) && (
                    <label className="col-12">Size or shade
                      <select className="form-select" value={step.variantId}
                        onChange={(event) => updateStep(index, { variantId: event.target.value })}>
                        <option value="">Use the only available option</option>
                        {step.variantId && !options.some(({ id }) => id === step.variantId) && (
                          <option value={step.variantId}>Removed option</option>
                        )}
                        {options.map(({ id, label, stock }) => (
                          <option key={id} value={id}>{label}{stock === 0 && " (out of stock)"}</option>
                        ))}
                      </select>
                    </label>
                  )}
                  {[
                    ["role", "Product role", stepOptions.roles], ["finish", "Finish", stepOptions.finishes],
                    ["coverage", "Coverage", stepOptions.coverages],
                  ].map(([key, label, values]) => (
                    <label className="col-md-3" key={key}>{label}
                      <select className="form-select text-capitalize" value={step[key]}
                        onChange={(event) => updateStep(index, { [key]: event.target.value })}>
                        <option value="">Any</option>
                        {values.map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}
                      </select>
                    </label>
                  ))}
                  <label className="col-md-3 form-check align-self-end ps-4">
                    <input className="form-check-input" type="checkbox" checked={step.required}
                      onChange={(event) => updateStep(index, { required: event.target.checked })} /> Required
                  </label>
                  <label className="col-md-4">Colour rule
                    <select className="form-select" value={step.colorRule.mode}
                      onChange={(event) => updateStep(index, { colorRule: { ...step.colorRule, mode: event.target.value } })}>
                      <option value="manual">Manual selection</option>
                      <option value="skin">Match skin tone</option>
                      <option value="relative">Relative to skin tone</option>
                      <option value="family">Colour family</option>
                    </select>
                  </label>
                  {step.colorRule.mode === "relative" && <label className="col-md-4">Depth offset (negative is lighter)
                    <input type="number" min={-9} max={9} required className="form-control" value={step.colorRule.offset}
                      onChange={(event) => updateStep(index, { colorRule: { ...step.colorRule, offset: event.target.value } })} />
                  </label>}
                  {step.colorRule.mode === "family" && <label className="col-md-4">Colour family
                    <select required className="form-select text-capitalize" value={step.colorRule.family}
                      onChange={(event) => updateStep(index, { colorRule: { ...step.colorRule, family: event.target.value } })}>
                      <option value="">Choose a family</option>
                      {stepOptions.families.map((value) => <option key={value}>{value}</option>)}
                    </select>
                  </label>}
                  {[["tutorialImage", "Tutorial image URL"], ["tutorialVideo", "Tutorial video URL"]].map(([key, label]) => (
                    <label className="col-md-6" key={key}>{label}
                      <input type="url" className="form-control" value={step[key]} maxLength={1000}
                        onChange={(event) => updateStep(index, { [key]: event.target.value })} />
                    </label>
                  ))}
                  <label className="col-12">Instruction
                    <textarea className="form-control" required maxLength={600} value={step.instruction}
                      onChange={(event) => updateStep(index, { instruction: event.target.value })} />
                  </label>
                </div>
                <details className="mt-3">
                  <summary>Placement by facial feature</summary>
                  {(step.placements || []).map((placement, position) => {
                    const editPlacement = (change) => updateStep(index, { placements: step.placements.map((item, at) =>
                      at === position ? { ...item, ...change } : item) });
                    return <div className="row g-2 align-items-end mt-1" key={position}>
                      <label className="col-md-3">Feature
                        <select className="form-select" required value={placement.feature}
                          onChange={(event) => editPlacement({ feature: event.target.value, shape: "" })}>
                          {Object.keys(stepOptions.featureOptions || {}).map((feature) => <option key={feature} value={feature}>{featureLabels[feature]}</option>)}
                        </select>
                      </label>
                      <label className="col-md-3">Shape
                        <select className="form-select" required value={placement.shape}
                          onChange={(event) => editPlacement({ shape: event.target.value })}>
                          <option value="">Choose shape</option>
                          {(stepOptions.featureOptions?.[placement.feature] || []).map((shape) =>
                            <option key={shape} value={shape}>{shape.replaceAll("_", " ")}</option>)}
                        </select>
                      </label>
                      <label className="col-md-4">Instruction
                        <input className="form-control" required maxLength={400} value={placement.instruction}
                          onChange={(event) => editPlacement({ instruction: event.target.value })} />
                      </label>
                      <div className="col-md-2">
                        <button type="button" className="btn btn-outline-secondary" onClick={() =>
                          updateStep(index, { placements: step.placements.filter((_, at) => position !== at) })}>Remove</button>
                      </div>
                    </div>;
                  })}
                  {stepOptions.featureOptions && <button type="button" className="btn btn-sm btn-outline-dark mt-2"
                    disabled={step.placements.length >= 12} onClick={() => updateStep(index, {
                      placements: [...step.placements, { feature: "faceShape", shape: "", instruction: "" }],
                    })}>Add placement</button>}
                </details>
                <div className="d-flex gap-2 mt-3">
                  <button type="button" className="btn btn-sm btn-outline-secondary" disabled={index === 0} onClick={() => moveStep(index, index - 1)}>Move up</button>
                  <button type="button" className="btn btn-sm btn-outline-secondary" disabled={index === draft.steps.length - 1} onClick={() => moveStep(index, index + 1)}>Move down</button>
                  <button type="button" className="btn btn-sm btn-outline-danger" disabled={draft.steps.length === 1}
                    onClick={() => setDraft({ ...draft, steps: draft.steps.filter((_, position) => position !== index) })}>Remove step</button>
                </div>
              </fieldset>
              );
            })}
            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="btn btn-outline-secondary" disabled={draft.steps.length === 12}
                onClick={() => setDraft({ ...draft, steps: [...draft.steps, newStep()] })}>Add step</button>
              <button className="btn btn-primary" type="submit">{busy ? "Saving…" : "Save recipe"}</button>
              <button className="btn btn-outline-secondary" type="button" onClick={() => setDraft(null)}>Cancel</button>
            </div>
          </fieldset>
        </form>
      )}
      {recipes && <label className="d-block mb-3">Filter by category
        <select className="form-select" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
          <option value="">All categories</option>
          {categories.map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
        </select>
      </label>}
      {recipes?.length === 0 && <p>No look recipes yet.</p>}
      {deleting && <div className="alert alert-warning" role="alert">
        Delete {deleting.name} and remove its tutorial from the store?
        <button type="button" className="btn btn-sm btn-danger ms-2" disabled={busy} onClick={remove}>Confirm delete</button>
        <button type="button" className="btn btn-sm btn-link" disabled={busy} onClick={() => setDeleting(null)}>Cancel</button>
      </div>}
      <div className="row g-3">
        {recipes?.filter((recipe) => !categoryFilter || (recipe.category || "everyday") === categoryFilter).map((recipe) => (
          <article className="col-md-6 col-xl-4" key={recipe._id}>
            <div className="card p-3 h-100">
              {recipe.coverImage && <img src={recipe.coverImage} alt="" className="mb-2 object-fit-cover" width={100} height={85} loading="lazy" />}
              <h2 className="h5">{recipe.name}</h2>
              <p className="text-secondary mb-1">
                {categories.find(({ key }) => key === (recipe.category || "everyday"))?.name} · {difficultyLabels[recipe.difficulty || "beginner"]}
                {recipe.featured && " · Featured"}
              </p>
              <p className="text-secondary">{recipe.enabled ? "Published" : "Draft"}</p>
              <ol className="ps-3">{recipe.steps.map((step) => <li key={step._id}>{step.title}</li>)}</ol>
              {canEdit && <button type="button" className="btn btn-outline-primary align-self-start mt-auto"
                disabled={busy} onClick={() => edit(recipe)}>Edit recipe</button>}
              {canCreate && <button type="button" className="btn btn-sm btn-link align-self-start" disabled={busy}
                onClick={() => edit(recipe, true)}>Duplicate as draft</button>}
            </div>
          </article>
        ))}
      </div>
      {recipes && <LookReferenceSettings canEdit={canEdit} />}
      {recipes && <LookShadePreview recipes={recipes} canEdit={canEdit} />}
    </section>
  );
}
