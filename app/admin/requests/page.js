"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { RequireRole, PageHeader } from "@/components/ui";
import RequestTable from "@/components/RequestTable";
import { STATUS, itemType } from "@/lib/constants";
import { downloadCSV, fmtDate } from "@/lib/utils";

export default function AdminRequestsPage() {
  return (
    <RequireRole role="admin">
      <AllRequests />
    </RequireRole>
  );
}

function AllRequests() {
  const { state } = useStore();
  const [status, setStatus] = useState("");
  const [center, setCenter] = useState("");
  const [q, setQ] = useState("");
  const name = (id) => state.users.find((u) => u.id === id)?.name || "";

  const rows = state.requests.filter(
    (r) =>
      (!status || r.status === status) &&
      (!center || r.centerId === center) &&
      (!q || `${r.id} ${name(r.citizenId)} ${r.manifestNo || ""}`.toLowerCase().includes(q.toLowerCase()))
  );

  const exportCSV = () =>
    downloadCSV("pickup-requests.csv", rows.map((r) => ({
      id: r.id, status: STATUS[r.status].label, citizen: name(r.citizenId),
      center: state.centers.find((c) => c.id === r.centerId)?.name, partner: name(r.partnerId), recycler: name(r.recyclerId),
      items: r.items.map((i) => `${i.qty}x ${itemType(i.type).name}`).join("; "),
      estimated_kg: r.estimatedKg, verified_kg: r.verifiedKg ?? "", received_kg: r.receivedKg ?? "",
      manifest: r.manifestNo || "", created: fmtDate(r.createdAt), updated: fmtDate(r.updatedAt),
    })));

  return (
    <>
      <PageHeader title="All pickup requests" subtitle={`${rows.length} of ${state.requests.length} shown`}>
        <button className="btn-secondary" onClick={exportCSV}>Export CSV</button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-3">
        <input className="input max-w-xs" placeholder="Search ID, citizen, manifest…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input max-w-[200px]" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select className="input max-w-[260px]" value={center} onChange={(e) => setCenter(e.target.value)}>
          <option value="">All centers</option>
          {state.centers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <RequestTable requests={rows} columns={["citizen", "center", "items", "weight", "date", "recycler"]} />
    </>
  );
}
