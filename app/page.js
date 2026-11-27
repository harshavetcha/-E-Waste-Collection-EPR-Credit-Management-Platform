"use client";
import Link from "next/link";
import { Recycle, Truck, Scale, Factory, ShieldCheck, Award } from "lucide-react";
import { useStore } from "@/lib/store";
import { fmtKg } from "@/lib/utils";

export default function Home() {
  const { state } = useStore();
  const recycled = state.requests.filter((r) => r.status === "RECYCLED");
  const totalKg = recycled.reduce((s, r) => s + r.receivedKg, 0);
  const citizens = new Set(state.requests.map((r) => r.citizenId)).size;

  const steps = [
    { icon: Recycle, title: "Citizen requests pickup", text: "List old phones, laptops, appliances and pick a time slot." },
    { icon: Truck, title: "Partner collects", text: "An authorized collection partner picks it up from your door." },
    { icon: Scale, title: "Weight verified", text: "Weighed at the collection center. You earn reward points." },
    { icon: Factory, title: "Recycled", text: "Sent to an authorized recycler with a transport manifest." },
    { icon: Award, title: "EPR credits", text: "Recycled kg become credits that producers use for EPR compliance." },
    { icon: ShieldCheck, title: "Audit trail", text: "Every step is logged in a tamper-evident hash chain." },
  ];

  return (
    <div>
      <section className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 px-8 py-14 text-white">
        <h1 className="max-w-2xl text-4xl font-bold leading-tight">Give your old electronics a responsible second life.</h1>
        <p className="mt-4 max-w-2xl text-emerald-50">
          ReCircuit connects citizens, authorized collection centers, recyclers and producers, and keeps an auditable
          record of every kilogram for Extended Producer Responsibility (EPR) compliance.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/login" className="btn bg-white text-emerald-700 hover:bg-emerald-50">Try the demo</Link>
          <Link href="/centers" className="btn border border-white/40 text-white hover:bg-white/10">Find a collection center</Link>
        </div>
        <div className="mt-10 grid max-w-xl grid-cols-3 gap-6">
          <div><div className="text-3xl font-bold">{fmtKg(totalKg)}</div><div className="text-sm text-emerald-100">recycled</div></div>
          <div><div className="text-3xl font-bold">{state.requests.length}</div><div className="text-sm text-emerald-100">pickup requests</div></div>
          <div><div className="text-3xl font-bold">{state.centers.length}</div><div className="text-sm text-emerald-100">collection centers</div></div>
        </div>
      </section>

      <h2 className="mb-4 mt-12 text-xl font-bold">How it works</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map((s, i) => (
          <div key={s.title} className="card">
            <div className="mb-3 flex items-center gap-3">
              <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600"><s.icon size={20} /></div>
              <span className="text-xs font-semibold text-slate-400">STEP {i + 1}</span>
            </div>
            <h3 className="font-semibold">{s.title}</h3>
            <p className="mt-1 text-sm text-slate-500">{s.text}</p>
          </div>
        ))}
      </div>
      <p className="mt-10 text-center text-xs text-slate-400">
        Demo project. {citizens} citizens have used the platform. Data is stored in your browser only.
      </p>
    </div>
  );
}
