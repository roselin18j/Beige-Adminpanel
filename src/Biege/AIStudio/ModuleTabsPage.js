import { Navigate, useSearchParams } from "react-router-dom";

// One sidebar page holding several submodules, switched by tabs.
// The active tab lives in ?tab= so it survives reloads and can be linked to.
// Tabs the admin cannot open are passed as hidden and never rendered.
// On small screens the tab bar scrolls: bring the open tab into view.
const showTab = (tab) => {
  const bar = tab?.parentElement;
  if (bar) bar.scrollLeft = tab.offsetLeft - bar.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2;
};

export default function ModuleTabsPage({ title, description, tabs, loading }) {
  const [params, setParams] = useSearchParams();
  const visible = tabs.filter((tab) => !tab.hidden);

  if (loading) return <p className="p-4">Loading workspace…</p>;
  if (!visible.length) return <Navigate to="/dashboard" replace />;

  const active = visible.find((tab) => tab.key === params.get("tab")) || visible[0];
  // A single section already carries its own heading: no tab bar needed.
  if (visible.length === 1) return active.render();

  // Switching tabs drops the previous tab's query (filters, selected record).
  const select = (key) => {
    if (key !== active.key) setParams({ tab: key });
  };

  return (
    <div className="min-h-screen bg-[#faf7f3] p-4 text-[#2f2822] md:p-7">
      <div className="mb-4">
        <h1 className="mb-1 text-[28px] font-bold text-black">{title}</h1>
        {description && <p className="mb-0 text-sm text-black">{description}</p>}
      </div>

      <div role="tablist" aria-label={`${title} sections`}
        className="mb-4 flex gap-2 overflow-x-auto rounded-2xl border border-[#ebe3d9] bg-white p-2 shadow-[0_4px_18px_rgba(60,45,32,0.04)]">
        {visible.map(({ key, label }) => {
          const selected = key === active.key;
          return (
            <button key={key} type="button" role="tab" ref={selected ? showTab : undefined} aria-selected={selected} onClick={() => select(key)}
              className={`inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-[10px] border-0 px-[18px] py-[9px] text-[13px] font-semibold transition ${selected
                ? "bg-[#6f533b] text-white shadow-[0_6px_14px_rgba(111,83,59,0.2)]"
                : "bg-transparent text-[#5a432f] hover:bg-[#fff9ef]"}`}>
              {label}
            </button>
          );
        })}
      </div>

      {/* Keyed so each tab mounts fresh and loads its own data. */}
      <div role="tabpanel" key={active.key}>{active.render()}</div>
    </div>
  );
}
