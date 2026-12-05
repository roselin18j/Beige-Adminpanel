import { useEffect, useState } from "react";
import { makeApiRequest } from "../../AxiosServices/apiCall";

let stepSequence = 0;
const newStep = () => ({ id: `new-${++stepSequence}`, title: "", instruction: "", productId: "" });
const newRecipe = () => ({ name: "", slug: "", enabled: false, steps: [newStep()] });

export default function LookRecipeBuilder({ canCreate, canEdit }) {
  const [recipes, setRecipes] = useState(null);
  const [products, setProducts] = useState([]);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let current = true;
    makeApiRequest({ url: "look-recipes", method: "GET" }).then((response) => {
      if (!current) return;
      setRecipes(response.recipes);
      setProducts(response.products);
    }).catch((failure) => {
      if (current) setError(failure.response?.data?.message || "Unable to load look recipes.");
    });
    return () => { current = false; };
  }, []);

  function edit(recipe) {
    setError("");
    setNotice("");
    setDraft(recipe ? { ...recipe, steps: recipe.steps.map((step) => ({
      ...step, id: step._id, productId: step.productId || "",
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
      const { recipe } = await makeApiRequest({
        url: draft._id ? `look-recipes/${draft._id}` : "look-recipes",
        method: draft._id ? "PUT" : "POST",
        data: {
          name: draft.name,
          slug: draft.slug,
          enabled: draft.enabled,
          steps: draft.steps.map(({ title, instruction, productId }) => ({ title, instruction, productId })),
        },
      });
      setRecipes((current) => [...current.filter((item) => item._id !== recipe._id), recipe]
        .sort((left, right) => left.name.localeCompare(right.name)));
      setDraft(null);
      setNotice("Look recipe saved.");
    } catch (failure) {
      setError(failure.response?.data?.message || "Unable to save the recipe.");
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
            <label className="form-check mb-3">
              <input type="checkbox" className="form-check-input" checked={draft.enabled} onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })} />
              Published
            </label>
            {draft.steps.map((step, index) => (
              <fieldset className="border rounded p-3 mb-3" key={step.id}>
                <legend className="h6 float-none w-auto px-1">Step {index + 1}</legend>
                <div className="row g-2">
                  <label className="col-md-6">Step title
                    <input className="form-control" required maxLength={100} value={step.title}
                      onChange={(event) => updateStep(index, { title: event.target.value })} />
                  </label>
                  <label className="col-md-6">Product
                    <select className="form-select" value={step.productId}
                      onChange={(event) => updateStep(index, { productId: event.target.value })}>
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
                  <label className="col-12">Instruction
                    <textarea className="form-control" required maxLength={600} value={step.instruction}
                      onChange={(event) => updateStep(index, { instruction: event.target.value })} />
                  </label>
                </div>
                <div className="d-flex gap-2 mt-3">
                  <button type="button" className="btn btn-sm btn-outline-secondary" disabled={index === 0} onClick={() => moveStep(index, index - 1)}>Move up</button>
                  <button type="button" className="btn btn-sm btn-outline-secondary" disabled={index === draft.steps.length - 1} onClick={() => moveStep(index, index + 1)}>Move down</button>
                  <button type="button" className="btn btn-sm btn-outline-danger" disabled={draft.steps.length === 1}
                    onClick={() => setDraft({ ...draft, steps: draft.steps.filter((_, position) => position !== index) })}>Remove step</button>
                </div>
              </fieldset>
            ))}
            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="btn btn-outline-secondary" disabled={draft.steps.length === 12}
                onClick={() => setDraft({ ...draft, steps: [...draft.steps, newStep()] })}>Add step</button>
              <button className="btn btn-primary" type="submit">{busy ? "Saving…" : "Save recipe"}</button>
              <button className="btn btn-outline-secondary" type="button" onClick={() => setDraft(null)}>Cancel</button>
            </div>
          </fieldset>
        </form>
      )}
      {recipes?.length === 0 && <p>No look recipes yet.</p>}
      <div className="row g-3">
        {recipes?.map((recipe) => (
          <article className="col-md-6 col-xl-4" key={recipe._id}>
            <div className="card p-3 h-100">
              <h2 className="h5">{recipe.name}</h2>
              <p className="text-secondary">{recipe.enabled ? "Published" : "Draft"}</p>
              <ol className="ps-3">{recipe.steps.map((step) => <li key={step._id}>{step.title}</li>)}</ol>
              {canEdit && <button type="button" className="btn btn-outline-primary align-self-start mt-auto"
                disabled={busy} onClick={() => edit(recipe)}>Edit recipe</button>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
