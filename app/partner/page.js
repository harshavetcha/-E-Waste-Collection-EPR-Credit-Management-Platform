"use client";
import { useState } from "react";
import { Inbox, Truck, Scale, CheckCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { RequireRole, PageHeader, StatCard } from "@/components/ui";
import RequestTable from "@/components/RequestTable";
import { fmtKg } from "@/lib/utils";

export default function PartnerPage() {
  return (
    <RequireRole role="partner">
      <PartnerDashboard />
    </RequireRole>
  );
}

function PartnerDashboard() {
  const { state, user } = useStore();
  const [tab, setTab] = useState("new");
  const myCenters = state.centers.filter((c) => c.partnerId === user.id);
  const centerIds = myCenters.map((c) => c.id);

  const newOnes = state.requests.filter((r) => r.status === "REQUESTED" && centerIds.includes(r.centerId));
  const mine = state.requests.filter((r) => r.partnerId === user.id);
  const active = mine.filter((r) => ["ASSIGNED", "PICKED_UP", "VERIFIED"].includes(r.status));
  const done = mine.filter((r) => ["DISPATCHED", "RECYCLED", "CANCELLED"].includes(r.status));
  const kg = mine.reduce((s, r) => s + (r.verifiedKg || 0), 0);

  const tabs = [
    ["new", `New requests (${newOnes.length})`, newOnes],
    ["active", `My active pickups (${active.length})`, active],
    ["done", `Dispatched / closed (${done.length})`, done],
  ];
  const list = tabs.find((t) => t[0] === tab)[2];

  return (
    <>
      <PageHeader title={user.name} subtitle={`License ${user.license} · Centers: ${myCenters.map((c) => c.name).join(", ")}`} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Inbox} label="Waiting for acceptance" value={newOnes.length} tone="blue" />
        <StatCard icon={Truck} label="To pick up" value={mine.filter((r) => r.status === "ASSIGNED").length} tone="purple" />
        <StatCard icon={Scale} label="To weigh / dispatch" value={mine.filter((r) => ["PICKED_UP", "VERIFIED"].includes(r.status)).length} tone="amber" />
        <StatCard icon={CheckCircle} label="Total verified" value={fmtKg(kg)} />
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        {tabs.map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={tab === key ? "btn-primary" : "btn-secondary"}>{label}</button>
        ))}
      </div>
      <RequestTable requests={list} columns={["citizen", "center", "items", "weight", "date", "recycler"]} />
    </>
  );
}
