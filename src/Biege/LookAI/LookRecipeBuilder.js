import { useEffect, useState } from "react";
import { FiArrowLeft, FiCopy, FiPlus, FiTrash2 } from "react-icons/fi";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { readableLabel } from "../labels";
import { Card, Choice, ConfirmDialog, Empty, Field, IconButton, Loading, MoveButtons, Notice, Pill, SectionHead, Switch } from "../AIStudio/ui";

let stepSequence = 0;
const stepDefaults = { role: "", required: true, finish: "", coverage: "", colorRule: { mode: "manual", offset: 0, family: "" },
  tutorialImage: "", tutorialVideo: "", placements: [] };
const newStep = () => ({ id: `new-${++stepSequence}`, title: "", instruction: "", productId: "", variantId: "", ...stepDefaults });
const newRecipe = () => ({ name: "", slug: "", enabled: false, steps: [newStep()], category: "everyday",
  description: "", coverImage: "", beforeImage: "", afterImage: "", difficulty: "beginner", minutes: null,
  occasionTags: [], tagInput: "", featured: false, inspiredBy: "", imageCredit: "", licenseConfirmed: false });
const featureLabels = { faceShape: "Face shape", eyeShape: "Eye shape", lipShape: "Lip shape" };
const pageSize = 24;
const named = (values) => values.map((key) => ({ key, name: readableLabel(key) }));
const pairs = (labels) => Object.entries(labels).map(([key, name]) => ({ key, name }));
const difficultyLabels = { beginner: "Beginner", intermediate: "Intermediate", pro: "Pro" };

export default function LookRecipeBuilder({ canCreate, canEdit, canDelete }) {
  const [recipes, setRecipes] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stepOptions, setStepOptions] = useState({ roles: [], finishes: [], coverages: [], families: [] });
  const [filters, setFilters] = useState({ search: "", category: "", status: "" });
  const [shown, setShown] = useState(pageSize);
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
      setDeleting(null);
      setError(failure.response?.data?.message || "Unable to delete this look.");
    } finally {
      setBusy(false);
    }
  }

  const messages = <>
    {error && <Notice tone="bad">{error}</Notice>}
    {notice && <Notice>{notice}</Notice>}
  </>;

  if (draft) {
    const set = (changes) => setDraft({ ...draft, ...changes });
    return <section className="studio">
      <SectionHead title={draft._id ? draft.name || "Edit recipe" : "New recipe"} description="A makeup look, broken into steps the customer can follow and shop.">
        <button type="button" className="btn btn-outline-secondary d-inline-flex align-items-center gap-2" disabled={busy}
          onClick={() => setDraft(null)}><FiArrowLeft aria-hidden="true" />Back to recipes</button>
      </SectionHead>
      {messages}
      <form onSubmit={save}>
        <fieldset disabled={busy} className="studio-stack">
          <Card title="Look details">
            <div className="studio-fields">
              <Field className="span-6" label="Name">
                <input className="form-control" required maxLength={100} value={draft.name} onChange={(event) => set({ name: event.target.value })} />
              </Field>
              <Field className="span-6" label="Web address name (slug)" hint="Lowercase words joined by -">
                <input className="form-control" required maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  placeholder="everyday-glow" value={draft.slug} onChange={(event) => set({ slug: event.target.value })} />
              </Field>
              <Choice className="span-6" label="Category" required value={draft.category}
                choices={categories.map(({ key, name, active }) => ({ key, name: active ? name : `${name} (inactive)` }))}
                onChange={(category) => set({ category, licenseConfirmed: false })} />
              <Choice className="span-3" label="Difficulty" value={draft.difficulty} choices={pairs(difficultyLabels)} onChange={(difficulty) => set({ difficulty })} />
              <Field className="span-3" label="Time in minutes">
                <input type="number" min={1} max={360} className="form-control" value={draft.minutes ?? ""} onChange={(event) => set({ minutes: event.target.value })} />
              </Field>
              <Field label="Description">
                <textarea className="form-control" value={draft.description} maxLength={1000} onChange={(event) => set({ description: event.target.value })} />
              </Field>
              <Field label="Occasion tags" hint="Separate with commas.">
                <input className="form-control" maxLength={480} value={draft.tagInput} onChange={(event) => set({ tagInput: event.target.value })} />
              </Field>
              <Switch className="boxed span-6" label="Published" hint="Customers can see and use this look." checked={draft.enabled} onChange={(enabled) => set({ enabled })} />
              <Switch className="boxed span-6" label="Featured" hint="Highlight this look in the storefront." checked={draft.featured} onChange={(featured) => set({ featured })} />
            </div>
          </Card>
          <Card title="Images">
            <div className="studio-fields">
              {[["coverImage", "Cover image URL"], ["beforeImage", "Before image URL"], ["afterImage", "After image URL"]].map(([key, label]) => (
                <Field key={key} className="span-4" label={label}>
                  <input type="url" className="form-control" value={draft[key]} maxLength={1000}
                    onChange={(event) => set({ [key]: event.target.value, licenseConfirmed: false })} />
                </Field>
              ))}
              {draft.category === "celebrity-inspired" && <>
                <Field className="span-6" label="Inspired by">
                  <input className="form-control" value={draft.inspiredBy} maxLength={120} required={draft.enabled}
                    onChange={(event) => set({ inspiredBy: event.target.value, licenseConfirmed: false })} />
                </Field>
                <Field className="span-6" label="Image source or credit">
                  <input className="form-control" value={draft.imageCredit} maxLength={300} required={draft.enabled}
                    onChange={(event) => set({ imageCredit: event.target.value, licenseConfirmed: false })} />
                </Field>
                <Switch label="Image licence confirmed" hint="Needed before a celebrity-inspired look can be published." checked={draft.licenseConfirmed}
                  required={draft.enabled} onChange={(licenseConfirmed) => set({ licenseConfirmed })} />
              </>}
            </div>
          </Card>
          {draft.steps.map((step, index) => {
            const options = products.find(({ _id }) => _id === step.productId)?.variants || [];
            const colorRule = (changes) => updateStep(index, { colorRule: { ...step.colorRule, ...changes } });
            return <Card key={step.id} title={`Step ${index + 1}${step.title ? `: ${step.title}` : ""}`} actions={<>
              <MoveButtons name={`step ${index + 1}`} index={index} last={draft.steps.length - 1} onMove={moveStep} />
              <IconButton danger label={`Remove step ${index + 1}`} icon={FiTrash2} disabled={draft.steps.length === 1}
                onClick={() => setDraft({ ...draft, steps: draft.steps.filter((_, position) => position !== index) })} />
            </>}>
              <div className="studio-fields">
                <Field className="span-6" label="Step title">
                  <input className="form-control" required maxLength={100} value={step.title} onChange={(event) => updateStep(index, { title: event.target.value })} />
                </Field>
                <Choice className="span-6" label="Product" value={step.productId} placeholder="No product required"
                  onChange={(productId) => updateStep(index, { productId, variantId: "" })}
                  choices={[...(step.productId && !products.some(({ _id }) => _id === step.productId) ? [{ key: step.productId, name: "Removed product" }] : []),
                    ...products.map((product) => ({ key: product._id,
                      name: `${product.productname}${product.sku ? ` · ${product.sku}` : ""}${product.productStatus !== 1 ? " (inactive)" : ""}` }))]} />
                {(options.length > 0 || step.variantId) && <Choice label="Size or shade" value={step.variantId} placeholder="Use the only available option"
                  onChange={(variantId) => updateStep(index, { variantId })}
                  choices={[...(step.variantId && !options.some(({ id }) => id === step.variantId) ? [{ key: step.variantId, name: "Removed option" }] : []),
                    ...options.map(({ id, label, stock }) => ({ key: id, name: `${label}${stock === 0 ? " (out of stock)" : ""}` }))]} />}
                <Field label="Instruction">
                  <textarea className="form-control" required maxLength={600} value={step.instruction}
                    onChange={(event) => updateStep(index, { instruction: event.target.value })} />
                </Field>
                {[["role", "Product role", stepOptions.roles], ["finish", "Finish", stepOptions.finishes], ["coverage", "Coverage", stepOptions.coverages]]
                  .map(([key, label, values]) => <Choice className="span-3" key={key} label={label} value={step[key]} placeholder="Any"
                    choices={named(values)} onChange={(value) => updateStep(index, { [key]: value })} />)}
                <Switch className="span-3 on-line" label="Required" checked={step.required} onChange={(required) => updateStep(index, { required })} />
                <Choice className="span-6" label="Colour rule" value={step.colorRule.mode} onChange={(mode) => colorRule({ mode })}
                  choices={pairs({ manual: "Manual selection", skin: "Match skin tone", relative: "Relative to skin tone", family: "Colour family" })} />
                {step.colorRule.mode === "relative" && <Field className="span-6" label="Depth offset" hint="From -9 to 9. Negative is lighter.">
                  <input type="number" min={-9} max={9} required className="form-control" value={step.colorRule.offset}
                    onChange={(event) => colorRule({ offset: event.target.value })} />
                </Field>}
                {step.colorRule.mode === "family" && <Choice className="span-6" label="Colour family" required value={step.colorRule.family}
                  placeholder="Choose a family" choices={named(stepOptions.families)} onChange={(family) => colorRule({ family })} />}
              </div>
              <details className="mt-3" open={Boolean(step.tutorialImage || step.tutorialVideo || step.placements?.length) || undefined}>
                <summary>Tutorial media and placement by face shape</summary>
                <div className="studio-stack mt-3">
                  <div className="studio-fields">
                    {[["tutorialImage", "Tutorial image URL"], ["tutorialVideo", "Tutorial video URL"]].map(([key, label]) => (
                      <Field className="span-6" key={key} label={label}>
                        <input type="url" className="form-control" value={step[key]} maxLength={1000}
                          onChange={(event) => updateStep(index, { [key]: event.target.value })} />
                      </Field>
                    ))}
                  </div>
                  {(step.placements || []).map((placement, position) => {
                    const editPlacement = (change) => updateStep(index, { placements: step.placements.map((item, at) =>
                      at === position ? { ...item, ...change } : item) });
                    return <div className="studio-sub d-flex align-items-start gap-3" key={position}>
                      <div className="studio-fields flex-grow-1">
                        <Choice className="span-3" label="Feature" required value={placement.feature} choices={Object.keys(stepOptions.featureOptions || {})
                          .map((key) => ({ key, name: featureLabels[key] }))} onChange={(feature) => editPlacement({ feature, shape: "" })} />
                        <Choice className="span-3" label="Shape" required value={placement.shape} placeholder="Choose shape"
                          choices={named(stepOptions.featureOptions?.[placement.feature] || [])} onChange={(shape) => editPlacement({ shape })} />
                        <Field className="span-6" label="Instruction">
                          <input className="form-control" required maxLength={400} value={placement.instruction}
                            onChange={(event) => editPlacement({ instruction: event.target.value })} />
                        </Field>
                      </div>
                      <IconButton danger label={`Remove placement ${position + 1}`} icon={FiTrash2} onClick={() =>
                        updateStep(index, { placements: step.placements.filter((_, at) => position !== at) })} />
                    </div>;
                  })}
                  {stepOptions.featureOptions && <div><button type="button" className="btn btn-sm btn-outline-dark"
                    disabled={step.placements.length >= 12} onClick={() => updateStep(index, {
                      placements: [...step.placements, { feature: "faceShape", shape: "", instruction: "" }],
                    })}>Add placement</button></div>}
                </div>
              </details>
            </Card>;
          })}
          <div className="studio-save pinned">
            <button type="button" className="btn btn-outline-secondary d-inline-flex align-items-center gap-2" disabled={draft.steps.length >= 12}
              onClick={() => setDraft({ ...draft, steps: [...draft.steps, newStep()] })}><FiPlus aria-hidden="true" />Add step</button>
            <div className="studio-row">
              <button className="btn btn-outline-secondary" type="button" onClick={() => setDraft(null)}>Cancel</button>
              <button className="btn btn-dark" type="submit">{busy ? "Saving…" : "Save recipe"}</button>
            </div>
          </div>
        </fieldset>
      </form>
    </section>;
  }

  const filter = (changes) => { setFilters({ ...filters, ...changes }); setShown(pageSize); };
  const visible = (recipes || []).filter((recipe) => (!filters.category || (recipe.category || "everyday") === filters.category) &&
    (!filters.status || String(Boolean(recipe.enabled)) === filters.status) &&
    recipe.name.toLowerCase().includes(filters.search.trim().toLowerCase()));

  return <section className="studio">
    <SectionHead title="Look recipes" description="The makeup looks customers can try, follow and shop.">
      {canCreate && recipes && <button type="button" className="btn btn-dark d-inline-flex align-items-center gap-2" onClick={() => edit(null)}>
        <FiPlus aria-hidden="true" />New recipe</button>}
    </SectionHead>
    {messages}
    {!recipes && !error && <Loading>Loading recipes…</Loading>}
    {recipes && <Card title="Find a look" description={visible.length === recipes.length ? `${recipes.length} looks` : `${visible.length} of ${recipes.length} looks`}>
      <div className="studio-fields">
        <Field className="span-4" label="Name">
          <input type="search" className="form-control" placeholder="Search looks" value={filters.search} onChange={(event) => filter({ search: event.target.value })} />
        </Field>
        <Choice className="span-4" label="Category" value={filters.category} placeholder="All categories" choices={categories} onChange={(category) => filter({ category })} />
        <Choice className="span-4" label="Status" value={filters.status} placeholder="Published and drafts"
          choices={[{ key: "true", name: "Published" }, { key: "false", name: "Draft" }]} onChange={(status) => filter({ status })} />
      </div>
    </Card>}
    {recipes && !visible.length && <Card><Empty title={recipes.length ? "No looks match" : "No look recipes yet"}>
      {recipes.length ? "Try another name, category or status." : "Create the first look to show it in LookAI."}</Empty></Card>}
    <div className="studio-looks">
      {visible.slice(0, shown).map((recipe) => <article className="studio-look" key={recipe._id}>
        {recipe.coverImage ? <img src={recipe.coverImage} alt="" loading="lazy" /> : <div className="no-image">No cover image</div>}
        <div>
          <div>
            <h3>{recipe.name}</h3>
            <p className="studio-hint">{categories.find(({ key }) => key === (recipe.category || "everyday"))?.name}</p>
          </div>
          <div className="studio-row">
            <Pill tone={recipe.enabled ? "good" : "off"}>{recipe.enabled ? "Published" : "Draft"}</Pill>
            {recipe.featured && <Pill tone="warn">Featured</Pill>}
          </div>
          <p className="studio-hint" title={recipe.steps.map(({ title }) => title).join(", ")}>
            {[difficultyLabels[recipe.difficulty || "beginner"], `${recipe.steps.length} ${recipe.steps.length === 1 ? "step" : "steps"}`,
              recipe.minutes && `${recipe.minutes} min`].filter(Boolean).join(" · ")}
          </p>
          <footer>
            {canEdit && <button type="button" className="btn btn-sm btn-outline-dark flex-grow-1" disabled={busy} onClick={() => edit(recipe)}>Edit</button>}
            {canCreate && <IconButton label={`Duplicate ${recipe.name} as draft`} icon={FiCopy} disabled={busy} onClick={() => edit(recipe, true)} />}
            {canDelete && <IconButton danger label={`Delete ${recipe.name}`} icon={FiTrash2} disabled={busy} onClick={() => setDeleting(recipe)} />}
          </footer>
        </div>
      </article>)}
    </div>
    {visible.length > shown && <button type="button" className="btn btn-outline-dark" style={{ justifySelf: "center" }}
      onClick={() => setShown(shown + pageSize)}>Show more ({visible.length - shown} left)</button>}
    {deleting && <ConfirmDialog title={`Delete ${deleting.name}?`} busy={busy} onConfirm={remove} onCancel={() => setDeleting(null)}>
      The look and its tutorial are removed from the store.
    </ConfirmDialog>}
  </section>;
}
