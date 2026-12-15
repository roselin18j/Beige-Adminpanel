import { useCallback } from "react";
import { useLocation, useSearchParams } from "react-router-dom";

export default function useRecordQuery(parameter) {
  const [params, setParams] = useSearchParams();
  const { key } = useLocation();
  const id = params.get(parameter);

  const select = useCallback((nextId) => {
    if (!nextId && !id) return;
    const next = new URLSearchParams(params);
    if (nextId) next.set(parameter, nextId);
    else next.delete(parameter);
    setParams(next, { replace: !nextId || nextId === id });
  }, [id, parameter, params, setParams]);

  return [id, select, key];
}
