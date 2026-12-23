import { readableLabel } from "./Biege/labels";
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { makeApiRequest } from "./AxiosServices/apiCall";

const dashboardCards = [
  {
    title: "Total Products",
    icon: "fa-box",
    color: "#6f533b",
    background: "#f3ebe0",
    statKey: "totalProducts",
    route: "/view-product",
  },
  {
    title: "Categories",
    icon: "fa-tags",
    color: "#23965e",
    background: "#e4f7ed",
    statKey: "totalCategories",
    route: "/view-categories",
  },
  {
    title: "Collections",
    icon: "fa-layer-group",
    color: "#218cac",
    background: "#e1f4fb",
    statKey: "totalCollections",
    route: "/collections",
  },
  {
    title: "Total Inventory",
    icon: "fa-warehouse",
    color: "#d49322",
    background: "#fff3dc",
    statKey: "totalInventory",
    route: "/inventory",
  },
  {
    title: "Low Stock Items",
    icon: "fa-exclamation-triangle",
    color: "#d74c4c",
    background: "#fde9e9",
    statKey: "lowStockItems",
    route: "/inventory",
  },
  {
    title: "Out of Stock",
    icon: "fa-ban",
    color: "#75695f",
    background: "#f3ebe0",
    statKey: "outOfStockItems",
    route: "/inventory",
  },
  {
    title: "Warehouses",
    icon: "fa-building",
    color: "#6f533b",
    background: "#f3ebe0",
    statKey: "totalWarehouses",
    route: "/warehouse",
  },
  {
    title: "Sub Admins",
    icon: "fa-users",
    color: "#2f2822",
    background: "#ebe3d9",
    statKey: "totalSubAdmins",
    route: "/view-subadmin",
  },
];

const number = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const percent = { format: (value) => `${value.toLocaleString("en-IN", { maximumFractionDigits: 1 })}%` };
const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
const day = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
const dateLabel = (value) => day.format(new Date(`${value}T00:00:00+05:30`));

const kpis = [
  ["paidRevenue", "Paid revenue", rupees],
  ["orders", "Orders", number],
  ["averageOrderValue", "Average paid order", rupees],
  ["newCustomers", "New customers", number],
  ["skinScans", "SkinAI scans", number],
  ["makeupScans", "LookAI scans", number],
  ["scanToCart", "Saved assessment to bag", percent],
  ["scanToPurchase", "Saved assessment to paid order", percent],
];

const actions = [
  ["dispatches", "Pending dispatch", "/orderslist"],
  ["lowStockItems", "Low stock", "/inventory"],
  ["returns", "Return requests", "/returns-refunds"],
  ["reviews", "Reviews awaiting moderation", "/reviews"],
  ["flags", "Flagged AI assessments"],
];

function Trend({ title, rows, format = number, dates = false }) {
  if (!rows) return null;
  const maximum = Math.max(1, ...rows.map(({ value }) => value));
  return (
    <section className="rounded-2xl border border-[#ebe3d9] bg-white p-4">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {!rows.length && <p className="text-sm text-[#75695f]">No activity in this period.</p>}
      <ul className="max-h-72 space-y-3 overflow-y-auto">
        {rows.map(({ label, value }) => (
          <li key={label} className="text-sm">
            <div className="flex justify-between gap-2">
              <span>{dates ? dateLabel(label) : label}</span>
              <span className="font-medium">{format.format(value)}</span>
            </div>
            <div aria-hidden="true" className="mt-1 h-1.5 rounded bg-[#f2e9e0]">
              <div className="h-full rounded bg-[#6f533b]" style={{ width: `${100 * value / maximum}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Dashboard() {
  const [range, setRange] = useState({ period: "30" });
  const [period, setPeriod] = useState("30");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const query = new URLSearchParams(range);
    makeApiRequest({ url: `dashboard?${query}`, method: "GET" })
      .then(({ data }) => { if (active) setDashboard(data); })
      .catch((failure) => {
        if (active) setError(failure.response?.data?.message || "Unable to load the dashboard.");
      }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [range]);

  function choosePeriod(value) {
    setPeriod(value);
    if (value !== "custom") setRange({ period: value });
    else if (dashboard?.range) {
      setFrom(dashboard.range.from);
      setTo(dashboard.range.to);
    }
  }

  const stats = dashboard?.stats || {};
  const charts = dashboard?.charts || {};
  const actionCounts = dashboard?.actions || {};
  const visibleKPIs = kpis.filter(([key]) => typeof stats[key] === "number");
  const visibleCards = dashboardCards.filter(({ statKey }) => typeof stats[statKey] === "number");
  const visibleActions = actions.filter(([key]) => typeof actionCounts[key] === "number");

  return (
    <section className="min-h-screen bg-[#faf7f3] p-4 text-[#2f2822] md:p-7">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="mb-1">Dashboard</h1>
          <p className="text-sm">Sales, customers and AI activity at a glance</p>
        </div>
        <form className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => { event.preventDefault(); setRange({ period, from, to }); }}>
          <label className="text-sm">Period
            <select className="ml-2 rounded-[10px] border border-[#ddd1c3] bg-white p-2" value={period} onChange={(event) => choosePeriod(event.target.value)}>
              <option value="1">Today</option>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="custom">Custom</option>
            </select>
          </label>
          {period === "custom" && (
            <>
              <label className="text-sm">From
                <input aria-label="From date" className="ml-2 rounded-[10px] border border-[#ddd1c3] p-2" type="date" required value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} />
              </label>
              <label className="text-sm">To
                <input aria-label="To date" className="ml-2 rounded-[10px] border border-[#ddd1c3] p-2" type="date" required value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} />
              </label>
              <button type="submit" className="rounded bg-[#6f533b] px-3 py-2 text-sm text-white">Apply</button>
            </>
          )}
        </form>
      </div>
      {loading && <p role="status" className="mb-3 text-sm">Loading dashboard…</p>}
      {error && <p role="alert" className="mb-3 rounded bg-red-50 p-3 text-red-700">{error}</p>}
      {dashboard && (
        <>
          {visibleKPIs.length > 0 && (
            <section className="mb-5" aria-label="Period totals">
              <p className="mb-2 text-sm text-[#75695f]">
                {dateLabel(dashboard.range.from)} – {dateLabel(dashboard.range.to)} IST
              </p>
              <dl className="m-0 grid gap-3 grid-cols-2 xl:grid-cols-4">
                {visibleKPIs.map(([key, label, format]) => (
                  <div key={key} className="rounded-2xl border border-[#ebe3d9] bg-white p-4">
                    <dt className="text-sm text-[#75695f]">{label}</dt>
                    <dd className="mb-0 mt-1.5 text-[26px] font-semibold">{format.format(stats[key])}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {visibleActions.length > 0 && (
            <section className="mb-5 rounded-2xl border border-[#ebe3d9] bg-white p-4">
              <h2 className="mb-3 text-lg font-semibold">Needs attention</h2>
              <ul className="m-0 grid gap-x-10 gap-y-1 text-[15px] md:grid-cols-2 xl:grid-cols-3">
                {visibleActions.map(([key, label, to]) => (
                  <li key={key} className="flex min-h-10 items-center justify-between border-b border-[#f1ebe3]">
                    {to ? <Link to={to} className="text-[#6f533b] underline">{label}</Link> : <span>{label}</span>}
                    <strong>{number.format(actionCounts[key])}</strong>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="mb-5 grid gap-4 lg:grid-cols-2">
            <Trend title="Paid revenue by day" rows={charts.revenue} format={rupees} dates />
            <Trend title="Orders by status" rows={charts.orders.map((row) => ({ ...row, label: readableLabel(row.label) }))} />
            <Trend title="Top products by units sold" rows={charts.products} />
            <Trend title="AI scans by day" rows={charts.scans} dates />
          </div>
          {visibleCards.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold">Catalog and operations</h2>
              <div className="grid gap-3 grid-cols-2 xl:grid-cols-4">
                {visibleCards.map((card) => (
                  <Link key={card.statKey} to={card.route} className="flex items-center justify-between rounded-2xl border border-[#ebe3d9] bg-white p-4 text-[#2f2822] no-underline hover:border-[#6f533b]">
                    <div>
                      <span className="text-sm">{card.title}</span>
                      <strong className="block text-2xl">{number.format(stats[card.statKey])}</strong>
                    </div>
                    <i aria-hidden="true" className={`fa ${card.icon} rounded p-3`} style={{ background: card.background, color: card.color }} />
                  </Link>
                ))}
              </div>
            </section>
          )}
          {visibleKPIs.length === 0 && visibleCards.length === 0 && visibleActions.length === 0 && (
            <p className="rounded bg-white p-4">Your account has no dashboard metrics assigned.</p>
          )}
        </>
      )}
    </section>
  );
}
