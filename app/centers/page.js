"use client";
import { useState } from "react";
import Link from "next/link";
import { MapPin, Clock, Phone } from "lucide-react";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/ui";
import CentersMap from "@/components/CentersMap";

export default function CentersPage() {
  const { state, user } = useStore();
  const [selected, setSelected] = useState(null);
  const partner = (id) => state.users.find((u) => u.id === id)?.name;

  return (
    <>
      <PageHeader title="Authorized collection centers" subtitle="Drop off your e-waste or request a doorstep pickup">
        {(!user || user.role === "citizen") && <Link href={user ? "/citizen/new" : "/login"} className="btn-primary">Request pickup</Link>}
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:max-h-[480px] lg:overflow-auto">
          {state.centers.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelected(c.id)}
              className={`card block w-full text-left hover:border-emerald-400 ${selected === c.id ? "border-emerald-500 ring-2 ring-emerald-100" : ""}`}
            >
              <div className="font-semibold">{c.name}</div>
              <div className="mt-1 space-y-0.5 text-sm text-slate-500">
                <div className="flex gap-2"><MapPin size={14} className="mt-0.5 shrink-0" />{c.address}</div>
                <div className="flex gap-2"><Clock size={14} className="mt-0.5" />{c.hours}</div>
                <div className="flex gap-2"><Phone size={14} className="mt-0.5" />{c.phone}</div>
              </div>
              <div className="mt-2 text-xs text-emerald-700">Operated by {partner(c.partnerId)}</div>
            </button>
          ))}
        </div>
        <div className="lg:col-span-2">
          <CentersMap centers={state.centers} selectedId={selected} onSelect={setSelected} />
        </div>
      </div>
    </>
  );
}
