"use client";
import { useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { RequireRole, PageHeader, Empty, CrStatus } from "@/components/ui";
import { CATEGORIES } from "@/lib/constants";
import { fmtKg, fmtDate, categoryName, downloadCSV, round1 } from "@/lib/utils";

export default function OrganizationPage() {
  return (
    <RequireRole role="organization">
      <OrgDashboard />
    </RequireRole>
  );
}

function OrgDashboard() {
  const { state, user, run } = useStore();
  const myCerts = state.certificates.filter((c) => c.orgId === user.id);
  const myReqs = state.creditRequests.filter((c) => c.orgId === user.id);
  const cats = Object.keys(user.targets);
  const [form, setForm] = useState({ category: cats[0], kg: "", note: "" });

  const achieved = (cat) => round1(myCerts.filter((c) => c.category === cat).reduce((s, c) => s + c.kg, 0));
  const pending = (cat) => round1(myReqs.filter((c) => c.category === cat && c.status === "PENDING").reduce((s, c) => s + c.kg, 0));
  const pool = (cat) => round1(state.creditLots.filter((l) => l.category === cat).reduce((s, l) => s + l.remainingKg, 0));

  function submit(e) {
    e.preventDefault();
    const res = run("createCreditRequest", form, "Credit request sent to admin");
    if (res.ok) setForm({ ...form, kg: "", note: "" });
  }

  return (
    <>
      <PageHeader title={user.name} subtitle={`EPR registration ${user.eprReg} · FY 2026-27 targets`}>
        <button
          className="btn-secondary"
          onClick={() =>
            downloadCSV(`epr-certificates-${user.id}.csv`, myCerts.map((c) => ({
              certificate: c.id, category: categoryName(c.category), kg: c.kg, issued: fmtDate(c.issuedAt),
              source_requests: [...new Set(c.lots.map((l) => l.requestId))].join(" "), fingerprint: c.fingerprint,
            })))
          }
        >
          Export certificates (CSV)
        </button>
      </PageHeader>

      <div className="mb-8 grid gap-4 md:grid-cols-2">
        {cats.map((cat) => {
          const target = user.targets[cat];
          const done = achieved(cat);
          const pct = Math.min(100, Math.round((done / target) * 100));
          return (
            <div key={cat} className="card">
              <div className="flex items-center justify-between">
                <div className="font-semibold">{categoryName(cat)} <span className="text-xs text-slate-400">({cat})</span></div>
                <div className={`text-sm font-semibold ${pct >= 100 ? "text-emerald-600" : "text-slate-600"}`}>{pct}%</div>
              </div>
              <div className="my-3 h-3 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: CATEGORIES[cat].color }} />
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-sm text-slate-500">
                <span>Achieved <b className="text-slate-800">{fmtKg(done)}</b> of {fmtKg(target)}</span>
                <span>Pending {fmtKg(pending(cat))}</span>
                <span>Available in pool {fmtKg(pool(cat))}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={submit} className="card space-y-3">
          <h3 className="font-semibold">Request EPR credits</h3>
          <p className="text-xs text-slate-500">1 credit = 1 kg of e-waste recycled by an authorized recycler, traceable to individual pickups.</p>
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {Object.keys(CATEGORIES).map((c) => <option key={c} value={c}>{categoryName(c)} — {fmtKg(pool(c))} available</option>)}
            </select>
          </div>
          <div>
            <label className="label">Quantity (kg)</label>
            <input type="number" min="1" step="0.1" required className="input" value={form.kg} onChange={(e) => setForm({ ...form, kg: e.target.value })} />
          </div>
          <div>
            <label className="label">Note</label>
            <input className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="e.g. Q3 filing" />
          </div>
          <button className="btn-primary w-full">Submit request</button>
        </form>

        <div className="space-y-6 lg:col-span-2">
          <div>
            <h3 className="mb-2 font-semibold">My credit requests</h3>
            {myReqs.length ? (
              <div className="overflow-x-auto rounded-xl border bg-white">
                <table className="table">
                  <thead><tr><th>ID</th><th>Category</th><th>Kg</th><th>Date</th><th>Status</th><th></th></tr></thead>
                  <tbody>
                    {myReqs.map((c) => (
                      <tr key={c.id}>
                        <td>{c.id}</td>
                        <td>{categoryName(c.category)}</td>
                        <td>{fmtKg(c.kg)}</td>
                        <td>{fmtDate(c.createdAt)}</td>
                        <td><CrStatus s={c.status} />{c.reason && <div className="text-xs text-red-500">{c.reason}</div>}</td>
                        <td>{c.certificateId && <Link href={`/certificate/${c.certificateId}`} className="text-emerald-700 underline">{c.certificateId}</Link>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <Empty text="No credit requests yet." />}
          </div>

          <div>
            <h3 className="mb-2 font-semibold">EPR certificates</h3>
            {myCerts.length ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {myCerts.map((c) => (
                  <Link key={c.id} href={`/certificate/${c.id}`} className="card block hover:border-emerald-400">
                    <div className="text-xs text-slate-400">{c.id}</div>
                    <div className="text-lg font-semibold">{fmtKg(c.kg)} · {c.category}</div>
                    <div className="text-sm text-slate-500">Issued {fmtDate(c.issuedAt)} · from {new Set(c.lots.map((l) => l.requestId)).size} pickups</div>
                  </Link>
                ))}
              </div>
            ) : <Empty text="No certificates issued yet." />}
          </div>
        </div>
      </div>
    </>
  );
}

