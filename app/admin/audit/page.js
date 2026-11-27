"use client";
import { useState } from "react";
import Link from "next/link";
import { ShieldCheck, ShieldAlert } from "lucide-react";
import { useStore } from "@/lib/store";
import { RequireRole, PageHeader } from "@/components/ui";
import { verifyAuditChain } from "@/lib/engine";
import { fmtDateTime, downloadCSV } from "@/lib/utils";

export default function AuditPage() {
  return (
    <RequireRole role="admin">
      <Audit />
    </RequireRole>
  );
}

function Audit() {
  const { state, tamperAudit, resetDemo } = useStore();
  const [result, setResult] = useState(null);
  const [q, setQ] = useState("");
  const [action, setAction] = useState("");
  const actions = [...new Set(state.audit.map((a) => a.action))];

  const rows = [...state.audit]
    .reverse()
    .filter((a) => (!action || a.action === action) && (!q || `${a.entityId} ${a.actorName} ${a.details}`.toLowerCase().includes(q.toLowerCase())));

  const link = (id) =>
    id.startsWith("REQ") ? `/requests/${id}` : id.startsWith("CRQ") ? "/admin/credits" : null;

  return (
    <>
      <PageHeader title="Audit log" subtitle="Append-only, hash-chained record of every action on the platform">
        <button className="btn-secondary" onClick={() => downloadCSV("audit-log.csv", state.audit.map(({ id, ts, actorName, role, action, entityId, details, prevHash, hash }) => ({ id, ts, actor: actorName, role, action, entity: entityId, details, prevHash, hash })))}>
          Export CSV
        </button>
        <button className="btn-primary" onClick={() => setResult(verifyAuditChain(state.audit))}>Verify chain integrity</button>
      </PageHeader>

      {result && (
        <div className={`mb-4 flex items-start gap-3 rounded-xl border p-4 text-sm ${result.ok ? "border-emerald-300 bg-emerald-50" : "border-red-300 bg-red-50"}`}>
          {result.ok ? <ShieldCheck className="text-emerald-600" /> : <ShieldAlert className="text-red-600" />}
          <div>
            {result.ok ? (
              <>All <b>{result.count}</b> entries verified. No record has been changed or deleted.</>
            ) : (
              <>Tampering detected at <b>{result.brokenAt}</b>. Its hash no longer matches its contents, so every later link is broken.
                <button className="ml-2 underline" onClick={() => { resetDemo(); setResult(null); }}>Reset demo data</button></>
            )}
          </div>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input className="input max-w-xs" placeholder="Search entity, actor, details…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input max-w-[240px]" value={action} onChange={(e) => setAction(e.target.value)}>
          <option value="">All actions</option>
          {actions.map((a) => <option key={a}>{a}</option>)}
        </select>
        <button className="ml-auto text-xs text-slate-400 underline" onClick={() => { tamperAudit(); setResult(null); }}>
          Demo: simulate someone editing a record directly in the database
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="table">
          <thead><tr><th>#</th><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>Details</th><th>Hash / prev</th></tr></thead>
          <tbody>
            {rows.slice(0, 300).map((a) => (
              <tr key={a.id} className={result && !result.ok && result.brokenAt === a.id ? "bg-red-50" : ""}>
                <td className="font-mono text-xs">{a.id}</td>
                <td className="whitespace-nowrap">{fmtDateTime(a.ts)}</td>
                <td>{a.actorName}<div className="text-xs text-slate-400">{a.role}</div></td>
                <td className="whitespace-nowrap text-xs font-semibold">{a.action}</td>
                <td>{link(a.entityId) ? <Link href={link(a.entityId)} className="text-emerald-700 underline">{a.entityId}</Link> : a.entityId}</td>
                <td className="max-w-md text-slate-600">{a.details}</td>
                <td className="font-mono text-[11px] text-slate-400">{a.hash.slice(0, 10)}<br />{a.prevHash.slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
