"use client";
import Link from "next/link";
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, Cell, LabelList } from "recharts";
import { Scale, Award, FileCheck, AlertTriangle, Inbox, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { RequireRole, PageHeader, StatCard } from "@/components/ui";
import { CATEGORIES, STATUS, FLOW } from "@/lib/constants";
import { fmtKg, round1, kgByCategory, downloadCSV, fmtDate } from "@/lib/utils";

export default function AdminPage() {
  return (
    <RequireRole role="admin">
      <AdminDashboard />
    </RequireRole>
  );
}

const axis = { fontSize: 12, fill: "#64748b" };

function AdminDashboard() {
  const { state } = useStore();
  const R = state.requests;
  const recycled = R.filter((r) => r.status === "RECYCLED");
  const totalKg = round1(recycled.reduce((s, r) => s + r.receivedKg, 0));
  const generated = round1(state.creditLots.reduce((s, l) => s + l.kg, 0));
  const allocated = round1(state.certificates.reduce((s, c) => s + c.kg, 0));
  const pendingCr = state.creditRequests.filter((c) => c.status === "PENDING").length;
  const openDisc = R.filter((r) => r.discrepancy && !r.discrepancy.resolved);

  // Monthly kg recycled (last 6 months)
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - i);
    months.push({ key: d.toISOString().slice(0, 7), label: d.toLocaleString("en-IN", { month: "short" }), kg: 0 });
  }
  recycled.forEach((r) => {
    const m = months.find((x) => x.key === r.updatedAt.slice(0, 7));
    if (m) m.kg = round1(m.kg + r.receivedKg);
  });

  // kg recycled by category
  const catTotals = {};
  recycled.forEach((r) => {
    const c = kgByCategory(r.items, "receivedKg");
    Object.entries(c).forEach(([k, v]) => (catTotals[k] = round1((catTotals[k] || 0) + v)));
  });
  const catData = Object.values(CATEGORIES).map((c) => ({ name: c.name, code: c.code, kg: catTotals[c.code] || 0, color: c.color }));

  const statusData = [...FLOW, "CANCELLED"].map((s) => ({ name: STATUS[s].label, count: R.filter((r) => r.status === s).length }));

  const centerRows = state.centers.map((c) => {
    const rs = R.filter((r) => r.centerId === c.id);
    return {
      ...c,
      partner: state.users.find((u) => u.id === c.partnerId)?.name,
      total: rs.length,
      open: rs.filter((r) => !["RECYCLED", "CANCELLED"].includes(r.status)).length,
      kg: round1(rs.reduce((s, r) => s + (r.verifiedKg || 0), 0)),
    };
  });

  return (
    <>
      <PageHeader title="Admin dashboard" subtitle="Platform-wide collection, recycling and EPR overview">
        <button className="btn-secondary" onClick={() => downloadCSV("center-performance.csv", centerRows.map((c) => ({ center: c.name, partner: c.partner, requests: c.total, open: c.open, verified_kg: c.kg })))}>
          Export centers CSV
        </button>
        <button className="btn-secondary" onClick={() => window.print()}>Print / PDF</button>
      </PageHeader>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard icon={Inbox} label="Pickup requests" value={R.length} tone="blue" />
        <StatCard icon={Scale} label="Recycled" value={fmtKg(totalKg)} />
        <StatCard icon={Award} label="Credits generated" value={fmtKg(generated)} tone="purple" />
        <StatCard icon={FileCheck} label="Credits allocated" value={fmtKg(allocated)} hint={`${fmtKg(generated - allocated)} in pool`} tone="purple" />
        <StatCard icon={Users} label="Pending credit requests" value={pendingCr} tone="amber" hint={<Link className="text-emerald-600" href="/admin/credits">Review →</Link>} />
        <StatCard icon={AlertTriangle} label="Open weight mismatches" value={openDisc.length} tone="red" />
      </div>

      {openDisc.length > 0 && (
        <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm">
          <b>Needs review:</b>{" "}
          {openDisc.map((r) => (
            <Link key={r.id} href={`/requests/${r.id}`} className="mr-3 text-amber-800 underline">{r.id} ({r.discrepancy.pct}%)</Link>
          ))}
        </div>
      )}

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h3 className="mb-4 font-semibold">E-waste recycled per month (kg)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={months} margin={{ top: 20, right: 8, left: -10, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={axis} axisLine={false} tickLine={false} />
              <YAxis tick={axis} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: "#f8fafc" }} formatter={(v) => [fmtKg(v), "Recycled"]} />
              <Bar dataKey="kg" fill="#059669" radius={[4, 4, 0, 0]} maxBarSize={36}>
                <LabelList dataKey="kg" position="top" style={{ fontSize: 11, fill: "#475569" }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="mb-4 font-semibold">Recycled by EPR category (kg)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={catData} layout="vertical" margin={{ top: 0, right: 40, left: 20, bottom: 0 }}>
              <CartesianGrid horizontal={false} stroke="#f1f5f9" />
              <XAxis type="number" tick={axis} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={axis} axisLine={false} tickLine={false} width={130} />
              <Tooltip cursor={{ fill: "#f8fafc" }} formatter={(v) => [fmtKg(v), "Recycled"]} />
              <Bar dataKey="kg" radius={[0, 4, 4, 0]} maxBarSize={22}>
                {catData.map((d) => <Cell key={d.code} fill={d.color} />)}
                <LabelList dataKey="kg" position="right" style={{ fontSize: 11, fill: "#475569" }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card lg:col-span-2">
          <h3 className="mb-4 font-semibold">Requests by status</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={statusData} margin={{ top: 20, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={axis} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={axis} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: "#f8fafc" }} formatter={(v) => [v, "Requests"]} />
              <Bar dataKey="count" fill="#0f766e" radius={[4, 4, 0, 0]} maxBarSize={48}>
                <LabelList dataKey="count" position="top" style={{ fontSize: 11, fill: "#475569" }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <h3 className="mb-2 font-semibold">Collection center performance</h3>
      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="table">
          <thead><tr><th>Center</th><th>Partner</th><th>Requests</th><th>Open</th><th>Verified kg</th></tr></thead>
          <tbody>
            {centerRows.map((c) => (
              <tr key={c.id}><td className="font-medium">{c.name}</td><td>{c.partner}</td><td>{c.total}</td><td>{c.open}</td><td>{fmtKg(c.kg)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-slate-400">Report generated {fmtDate(new Date().toISOString())}</p>
    </>
  );
}
