"use client";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { RequireRole, PageHeader, Empty, CrStatus } from "@/components/ui";
import { CATEGORIES } from "@/lib/constants";
import { fmtKg, fmtDate, categoryName, downloadCSV, round1 } from "@/lib/utils";

export default function AdminCreditsPage() {
  return (
    <RequireRole role="admin">
      <Credits />
    </RequireRole>
  );
}

function Credits() {
  const { state, run } = useStore();
  const name = (id) => state.users.find((u) => u.id === id)?.name;
  const pool = (cat) => round1(state.creditLots.filter((l) => l.category === cat).reduce((s, l) => s + l.remainingKg, 0));
  const pending = state.creditRequests.filter((c) => c.status === "PENDING");
  const decided = state.creditRequests.filter((c) => c.status !== "PENDING");

  const exportLedger = () =>
    downloadCSV("epr-credit-ledger.csv", state.creditLots.map((l) => ({
      lot: l.id, category: l.category, created_kg: l.kg, remaining_kg: l.remainingKg, allocated_kg: round1(l.kg - l.remainingKg),
      source_request: l.requestId, recycler: name(l.recyclerId), created: fmtDate(l.createdAt),
    })));

  return (
    <>
      <PageHeader title="EPR credits" subtitle="Credit pool, allocation requests and certificate register">
        <button className="btn-secondary" onClick={exportLedger}>Export credit ledger (CSV)</button>
      </PageHeader>

      <div className="mb-8 grid gap-3 sm:grid-cols-5">
        {Object.values(CATEGORIES).map((c) => (
          <div key={c.code} className="card p-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} /> {c.name}
            </div>
            <div className="mt-1 text-xl font-bold">{fmtKg(pool(c.code))}</div>
            <div className="text-xs text-slate-400">available</div>
          </div>
        ))}
      </div>

      <h3 className="mb-2 font-semibold">Pending requests ({pending.length})</h3>
      {pending.length ? (
        <div className="mb-8 space-y-3">
          {pending.map((c) => {
            const enough = pool(c.category) >= c.kg;
            return (
              <div key={c.id} className="card flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-medium">{name(c.orgId)} · {fmtKg(c.kg)} {categoryName(c.category)}</div>
                  <div className="text-sm text-slate-500">{c.id} · {fmtDate(c.createdAt)} {c.note && `· "${c.note}"`}</div>
                  {!enough && <div className="text-sm text-red-600">Only {fmtKg(pool(c.category))} available in pool</div>}
                </div>
                <div className="flex gap-2">
                  <button className="btn-secondary text-red-600" onClick={() => {
                    const reason = prompt("Reason for rejection?", "Insufficient credits in pool");
                    if (reason !== null) run("rejectCreditRequest", { creditRequestId: c.id, reason }, "Request rejected");
                  }}>Reject</button>
                  <button className="btn-primary" disabled={!enough} onClick={() => run("approveCreditRequest", { creditRequestId: c.id }, "Credits allocated, certificate issued")}>
                    Approve & issue certificate
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : <div className="mb-8"><Empty text="No pending credit requests." /></div>}

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="mb-2 font-semibold">Certificate register</h3>
          {state.certificates.length ? (
            <div className="overflow-x-auto rounded-xl border bg-white">
              <table className="table">
                <thead><tr><th>Certificate</th><th>Organization</th><th>Category</th><th>Kg</th><th>Issued</th></tr></thead>
                <tbody>
                  {state.certificates.map((c) => (
                    <tr key={c.id}>
                      <td><Link href={`/certificate/${c.id}`} className="text-emerald-700 underline">{c.id}</Link></td>
                      <td>{name(c.orgId)}</td><td>{c.category}</td><td>{c.kg}</td><td>{fmtDate(c.issuedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty text="No certificates yet." />}
          <h3 className="mb-2 mt-6 font-semibold">Decided requests</h3>
          <div className="overflow-x-auto rounded-xl border bg-white">
            <table className="table">
              <thead><tr><th>ID</th><th>Organization</th><th>Kg</th><th>Status</th></tr></thead>
              <tbody>
                {decided.map((c) => (
                  <tr key={c.id}><td>{c.id}</td><td>{name(c.orgId)}</td><td>{c.kg} {c.category}</td><td><CrStatus s={c.status} /></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h3 className="mb-2 font-semibold">Credit lot ledger</h3>
          <div className="max-h-[520px] overflow-auto rounded-xl border bg-white">
            <table className="table">
              <thead className="sticky top-0"><tr><th>Lot</th><th>Cat.</th><th>Created</th><th>Remaining</th><th>Source</th></tr></thead>
              <tbody>
                {[...state.creditLots].reverse().map((l) => (
                  <tr key={l.id}>
                    <td className="font-mono text-xs">{l.id}</td>
                    <td>{l.category}</td>
                    <td>{l.kg}</td>
                    <td className={l.remainingKg === 0 ? "text-slate-400" : ""}>{l.remainingKg}</td>
                    <td><Link href={`/requests/${l.requestId}`} className="text-emerald-700 underline">{l.requestId}</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
