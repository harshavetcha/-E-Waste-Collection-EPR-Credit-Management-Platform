"use client";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { itemType } from "@/lib/constants";
import { fmtDate, fmtKg } from "@/lib/utils";
import { StatusBadge, Empty } from "./ui";
import { AlertTriangle } from "lucide-react";

// Reusable list of pickup requests. `columns` lets each portal hide what it doesn't need.
export default function RequestTable({ requests, columns = ["citizen", "center", "items", "weight", "date", "status"] }) {
  const { state } = useStore();
  if (!requests.length) return <Empty text="No requests here yet." />;
  const name = (id) => state.users.find((u) => u.id === id)?.name || "—";
  const center = (id) => state.centers.find((c) => c.id === id)?.name.replace(" Collection Center", "") || "—";
  const has = (c) => columns.includes(c);

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="table">
        <thead>
          <tr>
            <th>ID</th>
            {has("citizen") && <th>Citizen</th>}
            {has("center") && <th>Center</th>}
            {has("items") && <th>Items</th>}
            {has("weight") && <th>Weight</th>}
            {has("date") && <th>Pickup date</th>}
            {has("recycler") && <th>Recycler</th>}
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {requests.map((r) => (
            <tr key={r.id} className="hover:bg-slate-50">
              <td>
                <Link href={`/requests/${r.id}`} className="font-medium text-emerald-700 hover:underline">{r.id}</Link>
                {r.discrepancy && !r.discrepancy.resolved && (
                  <AlertTriangle size={14} className="ml-1 inline text-amber-500" title="Weight mismatch" />
                )}
              </td>
              {has("citizen") && <td>{name(r.citizenId)}</td>}
              {has("center") && <td>{center(r.centerId)}</td>}
              {has("items") && (
                <td className="max-w-xs text-slate-600">
                  {r.items.map((it) => `${it.qty}× ${itemType(it.type).name}`).join(", ")}
                </td>
              )}
              {has("weight") && (
                <td className="whitespace-nowrap">
                  {r.receivedKg != null ? fmtKg(r.receivedKg) : r.verifiedKg != null ? fmtKg(r.verifiedKg) : (
                    <span className="text-slate-400">~{fmtKg(r.estimatedKg)}</span>
                  )}
                </td>
              )}
              {has("date") && <td className="whitespace-nowrap">{fmtDate(r.preferredDate)}<div className="text-xs text-slate-400">{r.slot}</div></td>}
              {has("recycler") && <td>{r.recyclerId ? name(r.recyclerId) : "—"}</td>}
              <td><StatusBadge status={r.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
