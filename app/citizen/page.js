"use client";
import Link from "next/link";
import { Package, Scale, Star, Leaf } from "lucide-react";
import { useStore } from "@/lib/store";
import { RequireRole, PageHeader, StatCard } from "@/components/ui";
import RequestTable from "@/components/RequestTable";
import { fmtKg } from "@/lib/utils";

export default function CitizenHome() {
  return (
    <RequireRole role="citizen">
      <Dashboard />
    </RequireRole>
  );
}

function Dashboard() {
  const { state, user } = useStore();
  const mine = state.requests.filter((r) => r.citizenId === user.id);
  const active = mine.filter((r) => !["RECYCLED", "CANCELLED"].includes(r.status));
  const kg = mine.reduce((s, r) => s + (r.verifiedKg || 0), 0);
  // rough CO2e estimate for motivation only (~1.4 kg CO2e avoided per kg e-waste recycled)
  const co2 = kg * 1.4;

  return (
    <>
      <PageHeader title={`Hi, ${user.name.split(" ")[0]} 👋`} subtitle="Track your e-waste pickups and rewards">
        <Link href="/citizen/new" className="btn-primary">+ Request pickup</Link>
      </PageHeader>
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Package} label="Active pickups" value={active.length} tone="blue" />
        <StatCard icon={Scale} label="E-waste recycled" value={fmtKg(kg)} />
        <StatCard icon={Star} label="Reward points" value={user.points} tone="amber" hint={<Link href="/citizen/rewards" className="text-emerald-600">Redeem →</Link>} />
        <StatCard icon={Leaf} label="CO₂ avoided (est.)" value={fmtKg(co2)} tone="purple" />
      </div>
      <h2 className="mb-3 font-semibold">My requests</h2>
      <RequestTable requests={mine} columns={["center", "items", "weight", "date"]} />
    </>
  );
}
