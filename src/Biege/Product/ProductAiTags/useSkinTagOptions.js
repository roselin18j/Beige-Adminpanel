import { useEffect, useState } from "react";
import { makeApiRequest } from "../../../AxiosServices/apiCall";
import { concernOptions, formatLabel, skinTypeOptions } from "./aiTagHelpers";

const legacyConcerns = { enlarged_pores: "PORES", uneven_tone: "DULLNESS" };

export default function useSkinTagOptions(form, enabled) {
  const [catalog, setCatalog] = useState(null);

  useEffect(() => {
    if (!enabled) return;
    let current = true;
    makeApiRequest({ url: "ai-tag-options", method: "GET" }).then((result) => {
      if (current && result?.status) setCatalog(result);
    }).catch(() => {});
    return () => { current = false; };
  }, [enabled]);

  const typeNames = new Map(catalog?.skinTypes.map(({ key, name }) => [key, name]));
  const selectedConcerns = form.concerns.map(({ name }) => name);
  const concernNames = new Map(catalog?.concerns.map(({ key, name }) => {
    const canonical = key.toUpperCase();
    const previous = legacyConcerns[key];
    return [previous && !selectedConcerns.includes(canonical) ? previous : canonical, name];
  }));
  return {
    skinTypes: [...new Set([...(catalog ? typeNames.keys() : skinTypeOptions), ...form.skinTypes])],
    concerns: [...new Set([...(catalog ? concernNames.keys() : concernOptions), ...selectedConcerns])],
    typeLabel: (key) => typeNames.get(key) || formatLabel(key),
    concernLabel: (key) => concernNames.get(key) || formatLabel(key),
  };
}
