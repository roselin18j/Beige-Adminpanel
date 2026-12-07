import { useState } from "react";
import { toast } from "react-toastify";
import { makeApiRequest } from "../../AxiosServices/apiCall";

const errorText = (error, fallback) => error?.response?.data?.message || error?.message || fallback;

// Actions for the orders ticked in the list: mark packed, print packing slips, ship with tracking numbers.
export default function BulkOrderActions({ selected, onDone }) {
  const [busy, setBusy] = useState("");
  const [shipping, setShipping] = useState(false);
  const [courier, setCourier] = useState("");
  const [tracking, setTracking] = useState({});
  const [failures, setFailures] = useState([]);

  if (!selected.length) return null;
  const ids = selected.map(({ _id }) => _id);
  const label = (id) => selected.find(({ _id }) => _id === id)?.orderId || id;

  async function send(key, url, data, after) {
    setBusy(key);
    setFailures([]);
    try {
      const result = await makeApiRequest({ url, method: "POST", data });
      const failed = (result?.data?.results || []).filter(({ ok }) => !ok);
      setFailures(failed);
      (failed.length ? toast.warning : toast.success)(result?.message || "Done");
      after?.(result);
    } catch (error) {
      toast.error(errorText(error, "Bulk action failed."));
    } finally {
      setBusy("");
    }
  }

  const pack = () => send("pack", "orders/bulk/pack", { ids }, () => onDone());
  const slips = () => send("slips", "orders/bulk/packing-slips", { ids }, (result) => {
    if (result?.data?.url) window.open(result.data.url, "_blank", "noopener");
  });
  const ship = (event) => {
    event.preventDefault();
    const shipments = selected.map(({ _id }) => ({
      id: _id, courierName: tracking[_id]?.courier || courier, trackingNumber: tracking[_id]?.number || "", trackingUrl: tracking[_id]?.url || "",
    }));
    send("ship", "orders/bulk/ship", { shipments }, () => { setShipping(false); setTracking({}); onDone(); });
  };
  const setField = (id, field) => (event) => setTracking((value) => ({ ...value, [id]: { ...value[id], [field]: event.target.value } }));
  const button = "rounded-lg px-4 py-2 text-sm disabled:opacity-50";

  return (
    <div className="mb-4 rounded-xl border border-[#d9cdbc] bg-[#fbf8f3] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-2 text-sm font-semibold text-[#514536]">{selected.length} selected</span>
        <button type="button" disabled={Boolean(busy)} onClick={pack} className={`${button} bg-purple-600 text-white`}>
          {busy === "pack" ? "Packing…" : "Mark packed"}
        </button>
        <button type="button" disabled={Boolean(busy)} onClick={slips} className={`${button} border border-[#d9cdbc] bg-white text-[#514536]`}>
          {busy === "slips" ? "Preparing…" : "Print packing slips"}
        </button>
        <button type="button" disabled={Boolean(busy)} onClick={() => setShipping((value) => !value)} className={`${button} bg-cyan-600 text-white`}>
          Create shipments
        </button>
      </div>

      {shipping && (
        <form onSubmit={ship} className="mt-4">
          <label className="mb-3 block text-sm text-[#514536]">
            Courier for all selected orders
            <input value={courier} onChange={(event) => setCourier(event.target.value)} maxLength={80}
              className="ml-2 rounded-lg border border-[#d9cdbc] px-3 py-1.5" placeholder="e.g. Delhivery" />
          </label>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-gray-500"><th>Order</th><th>Tracking number</th><th>Tracking URL (optional)</th><th>Courier (if different)</th></tr></thead>
            <tbody>{selected.map(({ _id, orderId }) => (
              <tr key={_id}>
                <td className="py-1 pr-2">{orderId || _id}</td>
                <td className="pr-2"><input required maxLength={80} value={tracking[_id]?.number || ""} onChange={setField(_id, "number")}
                  aria-label={`Tracking number for ${orderId || _id}`} className="w-full rounded border border-[#d9cdbc] px-2 py-1" /></td>
                <td className="pr-2"><input type="url" pattern="https://.*" maxLength={500} value={tracking[_id]?.url || ""} onChange={setField(_id, "url")}
                  aria-label={`Tracking URL for ${orderId || _id}`} className="w-full rounded border border-[#d9cdbc] px-2 py-1" /></td>
                <td><input maxLength={80} value={tracking[_id]?.courier || ""} onChange={setField(_id, "courier")}
                  aria-label={`Courier for ${orderId || _id}`} className="w-full rounded border border-[#d9cdbc] px-2 py-1" /></td>
              </tr>
            ))}</tbody>
          </table>
          <button type="submit" disabled={Boolean(busy) || (!courier.trim() && selected.some(({ _id }) => !tracking[_id]?.courier))}
            className={`${button} mt-3 bg-cyan-600 text-white`}>
            {busy === "ship" ? "Shipping…" : `Ship ${selected.length} orders`}
          </button>
        </form>
      )}

      {failures.length > 0 && (
        <ul className="mb-0 mt-3 text-sm text-red-700">
          {failures.map(({ id, message }) => <li key={id}>{label(id)}: {message}</li>)}
        </ul>
      )}
    </div>
  );
}
