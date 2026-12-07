import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { makeApiRequest } from "../../AxiosServices/apiCall";

const time = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });
const errorText = (error, fallback) => error?.response?.data?.message || error?.message || fallback;

// Super Admin view of one staff member's active sessions, with sign-out and forced password reset.
export default function StaffSecurityPanel({ staff, onClose }) {
  const [sessions, setSessions] = useState(null);
  const [busy, setBusy] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  const load = useCallback(async () => {
    try {
      const result = await makeApiRequest({ url: `staff/${staff._id}/sessions`, method: "GET" });
      setSessions(result.sessions || []);
    } catch (error) {
      toast.error(errorText(error, "Unable to load sessions."));
      setSessions([]);
    }
  }, [staff._id]);

  useEffect(() => { setSessions(null); setConfirmReset(false); load(); }, [load]);

  async function run(key, request, fallback) {
    setBusy(key);
    try {
      const result = await makeApiRequest(request);
      toast.success(result?.message || fallback);
      await load();
    } catch (error) {
      toast.error(errorText(error, "Action failed."));
    } finally {
      setBusy("");
      setConfirmReset(false);
    }
  }

  const name = staff.name || staff.email;
  return (
    <section className="mt-5 rounded-xl border border-[#e9ebf3] bg-white p-5" aria-label={`Security for ${name}`}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="mb-0 text-base font-semibold text-[#1f2a4a]">Security · {name}</h2>
        <button type="button" onClick={onClose} className="text-sm text-[#6f533b] underline">Close</button>
      </div>

      <h3 className="text-sm font-semibold text-[#6f533b]">Active sessions</h3>
      {sessions === null ? <p className="text-sm text-[#7f8ba5]">Loading…</p>
        : sessions.length === 0 ? <p className="text-sm text-[#7f8ba5]">No active sessions. Sessions started before this feature appear after the next sign-in.</p>
          : (
            <table className="mb-3 w-full text-sm">
              <thead><tr className="text-left text-[#7f8ba5]"><th>Device</th><th>IP address</th><th>Signed in</th><th>Last active</th><th /></tr></thead>
              <tbody>{sessions.map((session) => (
                <tr key={session.id} className="border-t border-[#e9ebf3]">
                  <td className="py-2">{[session.client?.device, session.client?.os, session.client?.browser].filter(Boolean).join(" · ") || "Unknown"}{session.current ? " (this session)" : ""}</td>
                  <td>{session.ip || "—"}</td>
                  <td>{time.format(new Date(session.createdAt))}</td>
                  <td>{time.format(new Date(session.lastSeenAt))}</td>
                  <td className="text-right">
                    <button type="button" disabled={Boolean(busy)}
                      onClick={() => run(session.id, { url: `staff/${staff._id}/sessions/${session.id}`, method: "DELETE" }, "Session signed out.")}
                      className="rounded-lg border border-[#d64550] px-3 py-1 text-xs text-[#d64550] disabled:opacity-50">
                      {busy === session.id ? "Signing out…" : "Sign out"}
                    </button>
                  </td>
                </tr>
              ))}</tbody>
            </table>
          )}

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={Boolean(busy)}
          onClick={() => run("all", { url: `staff/${staff._id}/sessions`, method: "DELETE" }, "Signed out everywhere.")}
          className="rounded-lg border border-[#6f533b] px-4 py-2 text-sm text-[#6f533b] disabled:opacity-50">
          {busy === "all" ? "Signing out…" : "Sign out everywhere"}
        </button>
        {confirmReset ? (
          <span className="flex items-center gap-2 text-sm">
            Their current password stops working and they are emailed a reset link.
            <button type="button" disabled={Boolean(busy)}
              onClick={() => run("reset", { url: `staff/${staff._id}/force-password-reset`, method: "POST", data: {} }, "Reset link sent.")}
              className="rounded-lg bg-[#d64550] px-4 py-2 text-white disabled:opacity-50">
              {busy === "reset" ? "Resetting…" : "Confirm reset"}
            </button>
            <button type="button" onClick={() => setConfirmReset(false)} className="underline">Cancel</button>
          </span>
        ) : (
          <button type="button" disabled={Boolean(busy)} onClick={() => setConfirmReset(true)}
            className="rounded-lg bg-[#d64550] px-4 py-2 text-sm text-white disabled:opacity-50">
            Force password reset
          </button>
        )}
      </div>
    </section>
  );
}
