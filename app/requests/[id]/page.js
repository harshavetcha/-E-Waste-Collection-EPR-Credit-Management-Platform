"use client";
// One detail page for a pickup request, shared by every role.
// The "Actions" card shows only what the logged-in role may do next.
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle, MapPin, Phone, Calendar } from "lucide-react";
import { useStore } from "@/lib/store";
import { RequireRole, StatusBadge, StepTracker } from "@/components/ui";
import { itemType, CATEGORIES, DISCREPANCY_LIMIT } from "@/lib/constants";
import { fmtDate, fmtDateTime, fmtKg, categoryName } from "@/lib/utils";

export default function RequestPage() {
  return (
    <RequireRole role={["citizen", "partner", "recycler", "admin", "organization"]}>
      <RequestDetail />
    </RequireRole>
  );
}

function RequestDetail() {
  const { id } = useParams();
  const { state, user } = useStore();
  const r = state.requests.find((x) => x.id === id);
  if (!r) return <div className="card">Request {id} not found.</div>;

  const u = (uid) => state.users.find((x) => x.id === uid);
  const center = state.centers.find((c) => c.id === r.centerId);
  const showContact = ["citizen", "partner", "admin"].includes(user.role); // recyclers/orgs don't see home address
  const lots = state.creditLots.filter((l) => l.requestId === r.id);
  const certs = state.certificates.filter((c) => c.lots.some((l) => l.requestId === r.id));
  const auditRows = state.audit.filter((a) => a.entityId === r.id);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{r.id}</h1>
        <StatusBadge status={r.status} />
        {r.manifestNo && <span className="text-sm text-slate-500">Manifest {r.manifestNo}</span>}
      </div>
      <div className="card mb-6">
        <StepTracker request={r} />
      </div>

      {r.discrepancy && (
        <div className={`mb-6 flex gap-3 rounded-xl border p-4 text-sm ${r.discrepancy.resolved ? "border-slate-200 bg-white" : "border-amber-300 bg-amber-50"}`}>
          <AlertTriangle className="shrink-0 text-amber-500" size={20} />
          <div>
            <b>Weight mismatch {r.discrepancy.pct}%</b> between collection center ({fmtKg(r.verifiedKg)}) and recycler ({fmtKg(r.receivedKg)}).
            Limit is ±{DISCREPANCY_LIMIT * 100}%. Credits were issued on the lower weight.
            {r.discrepancy.resolved && <div className="mt-1 text-slate-600">✔ Resolved: {r.discrepancy.note}</div>}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card overflow-x-auto p-0">
            <table className="table">
              <thead>
                <tr><th>Item</th><th>Category</th><th>Qty</th><th>Estimated</th><th>Verified (center)</th><th>Received (recycler)</th></tr>
              </thead>
              <tbody>
                {r.items.map((it, i) => {
                  const t = itemType(it.type);
                  return (
                    <tr key={i}>
                      <td className="font-medium">{t.name}</td>
                      <td><span className="rounded px-1.5 py-0.5 text-xs text-white" style={{ background: CATEGORIES[t.category].color }}>{t.category}</span></td>
                      <td>{it.qty}</td>
                      <td className="text-slate-500">{fmtKg(t.avgKg * it.qty)}</td>
                      <td>{it.verifiedKg != null ? fmtKg(it.verifiedKg) : "—"}</td>
                      <td>{it.receivedKg != null ? fmtKg(it.receivedKg) : "—"}</td>
                    </tr>
                  );
                })}
                <tr className="font-semibold">
                  <td colSpan={3}>Total {r.pickedUpKg != null && <span className="font-normal text-slate-500">(field weight {fmtKg(r.pickedUpKg)})</span>}</td>
                  <td>{fmtKg(r.estimatedKg)}</td>
                  <td>{r.verifiedKg != null ? fmtKg(r.verifiedKg) : "—"}</td>
                  <td>{r.receivedKg != null ? fmtKg(r.receivedKg) : "—"}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {r.photos?.length > 0 && (
            <div className="card">
              <h3 className="mb-2 font-semibold">Photos</h3>
              <div className="flex gap-3">
                {r.photos.map((p, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={p} alt={`item photo ${i + 1}`} className="h-28 w-28 rounded-lg object-cover" />
                ))}
              </div>
            </div>
          )}

          {lots.length > 0 && (
            <div className="card">
              <h3 className="mb-2 font-semibold">EPR credit lots generated</h3>
              <div className="flex flex-wrap gap-3">
                {lots.map((l) => (
                  <div key={l.id} className="rounded-lg border px-3 py-2 text-sm">
                    <div className="font-medium">{l.id} · {categoryName(l.category)}</div>
                    <div className="text-slate-500">{fmtKg(l.kg)} created · {fmtKg(l.remainingKg)} unallocated</div>
                  </div>
                ))}
              </div>
              {certs.length > 0 && (
                <div className="mt-3 text-sm">
                  Used in certificates:{" "}
                  {certs.map((c) => (
                    <Link key={c.id} href={`/certificate/${c.id}`} className="mr-2 text-emerald-700 underline">{c.id}</Link>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="card">
            <h3 className="mb-3 font-semibold">Audit trail for this request</h3>
            <ol className="relative ml-2 border-l border-slate-200">
              {auditRows.map((a) => (
                <li key={a.id} className="mb-4 ml-4">
                  <div className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-emerald-500" />
                  <div className="text-sm font-medium">{a.action.replaceAll("_", " ")}</div>
                  <div className="text-sm text-slate-600">{a.details}</div>
                  <div className="text-xs text-slate-400">
                    {fmtDateTime(a.ts)} · {a.actorName} · hash <code>{a.hash.slice(0, 10)}…</code>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="space-y-6">
          <Actions r={r} />
          <div className="card space-y-3 text-sm">
            <h3 className="font-semibold">Details</h3>
            <Row k="Citizen" v={u(r.citizenId).name} />
            {showContact && (
              <>
                <div className="flex gap-2 text-slate-600"><MapPin size={16} className="shrink-0" />{r.address}</div>
                {r.phone && <div className="flex gap-2 text-slate-600"><Phone size={16} />{r.phone}</div>}
              </>
            )}
            <div className="flex gap-2 text-slate-600"><Calendar size={16} />{fmtDate(r.preferredDate)}, {r.slot}</div>
            {r.notes && <Row k="Notes" v={r.notes} />}
            <Row k="Center" v={center.name} />
            <Row k="Partner" v={r.partnerId ? u(r.partnerId).name : `Sent to ${u(center.partnerId).name}, awaiting acceptance`} />
            <Row k="Recycler" v={r.recyclerId ? u(r.recyclerId).name : "—"} />
            {r.processMethod && <Row k="Process" v={r.processMethod} />}
            {r.pointsAwarded > 0 && <Row k="Points awarded" v={`${r.pointsAwarded} pts`} />}
          </div>
        </div>
      </div>
    </div>
  );
}

const Row = ({ k, v }) => (
  <div className="flex justify-between gap-4"><span className="text-slate-500">{k}</span><span className="text-right font-medium">{v}</span></div>
);

// ---------------------------------------------------------------
// Role-based actions
// ---------------------------------------------------------------
function Actions({ r }) {
  const { state, user, run } = useStore();
  const center = state.centers.find((c) => c.id === r.centerId);
  const partners = state.users.filter((u) => u.role === "partner");
  const recyclers = state.users.filter((u) => u.role === "recycler");

  const [partnerId, setPartnerId] = useState(center.partnerId);
  const [fieldKg, setFieldKg] = useState(r.estimatedKg);
  const [weights, setWeights] = useState(() =>
    r.items.map((it) => it.verifiedKg ?? Math.round(itemType(it.type).avgKg * it.qty * 10) / 10)
  );
  const [recyclerId, setRecyclerId] = useState(recyclers[0].id);
  const [method, setMethod] = useState("Dismantling & material recovery");
  const [note, setNote] = useState("");

  const role = user.role;
  const isMyPickup = role === "partner" && r.partnerId === user.id;
  const blocks = [];

  const weightInputs = (label) => (
    <div className="space-y-2">
      {r.items.map((it, i) => (
        <div key={i} className="flex items-center justify-between gap-2 text-sm">
          <span>{it.qty}× {itemType(it.type).name}</span>
          <input
            type="number" step="0.1" min="0" className="input w-28"
            aria-label={`${label} ${itemType(it.type).name}`}
            value={weights[i]}
            onChange={(e) => setWeights(weights.map((w, idx) => (idx === i ? e.target.value : w)))}
          />
        </div>
      ))}
    </div>
  );

  if (role === "citizen" && ["REQUESTED", "ASSIGNED"].includes(r.status) && r.citizenId === user.id)
    blocks.push(
      <button key="cancel" className="btn-secondary w-full text-red-600" onClick={() => confirm("Cancel this pickup?") && run("cancelRequest", { requestId: r.id, reason: "Cancelled by citizen" }, "Request cancelled")}>
        Cancel request
      </button>
    );

  if (role === "partner" && r.status === "REQUESTED" && center.partnerId === user.id)
    blocks.push(
      <button key="accept" className="btn-primary w-full" onClick={() => run("assignRequest", { requestId: r.id }, "Pickup accepted")}>
        Accept pickup
      </button>
    );

  if (role === "admin" && r.status === "REQUESTED")
    blocks.push(
      <div key="assign" className="space-y-2">
        <label className="label">Assign to collection partner</label>
        <select className="input" value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>
          {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <button className="btn-primary w-full" onClick={() => run("assignRequest", { requestId: r.id, partnerId }, "Assigned")}>Assign</button>
      </div>
    );

  if (isMyPickup && r.status === "ASSIGNED")
    blocks.push(
      <div key="pickup" className="space-y-2">
        <label className="label">Field weight at pickup (kg)</label>
        <input type="number" step="0.1" className="input" value={fieldKg} onChange={(e) => setFieldKg(e.target.value)} />
        <button className="btn-primary w-full" onClick={() => run("markPickedUp", { requestId: r.id, pickedUpKg: fieldKg }, "Marked as picked up")}>
          Mark as picked up
        </button>
        <button className="btn-secondary w-full" onClick={() => run("cancelRequest", { requestId: r.id, reason: "Citizen not available" }, "Request cancelled")}>
          Citizen not available
        </button>
      </div>
    );

  if (isMyPickup && r.status === "PICKED_UP")
    blocks.push(
      <div key="verify" className="space-y-3">
        <p className="text-sm text-slate-600">Weigh each item on the calibrated scale at {center.name}.</p>
        {weightInputs("Verified kg")}
        <button className="btn-primary w-full" onClick={() => run("verifyWeight", { requestId: r.id, weights }, "Weight verified, citizen rewarded")}>
          Save verified weight
        </button>
      </div>
    );

  if (isMyPickup && r.status === "VERIFIED")
    blocks.push(
      <div key="dispatch" className="space-y-2">
        <label className="label">Send to authorized recycler</label>
        <select className="input" value={recyclerId} onChange={(e) => setRecyclerId(e.target.value)}>
          {recyclers.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.license})</option>)}
        </select>
        <button className="btn-primary w-full" onClick={() => run("dispatchToRecycler", { requestId: r.id, recyclerId }, "Dispatched with manifest")}>
          Dispatch consignment
        </button>
      </div>
    );

  if (role === "recycler" && r.status === "DISPATCHED" && r.recyclerId === user.id)
    blocks.push(
      <div key="recycle" className="space-y-3">
        <p className="text-sm text-slate-600">Weigh on arrival. Differences over ±{DISCREPANCY_LIMIT * 100}% are flagged to the admin.</p>
        {weightInputs("Received kg")}
        <label className="label">Processing method</label>
        <select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
          <option>Dismantling & material recovery</option>
          <option>Refurbish & reuse</option>
          <option>Shredding & metal recovery</option>
        </select>
        <button className="btn-primary w-full" onClick={() => run("confirmRecycled", { requestId: r.id, weights, method }, "Recycled — EPR credits generated")}>
          Confirm receipt & recycling
        </button>
      </div>
    );

  if (role === "admin" && r.discrepancy && !r.discrepancy.resolved)
    blocks.push(
      <div key="resolve" className="space-y-2">
        <label className="label">Resolve weight mismatch</label>
        <textarea className="input" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Moisture loss / packaging weight confirmed" />
        <button className="btn-primary w-full" onClick={() => run("resolveDiscrepancy", { requestId: r.id, note }, "Discrepancy resolved")}>
          Mark resolved
        </button>
      </div>
    );

  return (
    <div className="card">
      <h3 className="mb-3 font-semibold">Actions</h3>
      {blocks.length ? <div className="space-y-4">{blocks}</div> : <p className="text-sm text-slate-500">No action needed from you right now.</p>}
    </div>
  );
}