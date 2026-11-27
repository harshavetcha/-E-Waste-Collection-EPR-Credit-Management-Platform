"use client";
// Small shared UI pieces used across all pages
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { STATUS, FLOW, ROLES } from "@/lib/constants";
import { fmtDateTime } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { Check } from "lucide-react";

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      <div className="flex flex-wrap gap-2 no-print">{children}</div>
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon, tone = "emerald" }) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-600",
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
    purple: "bg-purple-50 text-purple-600",
    red: "bg-red-50 text-red-600",
  };
  return (
    <div className="card flex items-start gap-4">
      {Icon && (
        <div className={`rounded-lg p-2.5 ${tones[tone]}`}>
          <Icon size={22} />
        </div>
      )}
      <div>
        <div className="text-sm text-slate-500">{label}</div>
        <div className="text-2xl font-bold text-slate-900">{value}</div>
        {hint && <div className="mt-0.5 text-xs text-slate-400">{hint}</div>}
      </div>
    </div>
  );
}

export function StatusBadge({ status }) {
  const s = STATUS[status];
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${s.color}`}>{s.label}</span>;
}

export function Empty({ text }) {
  return <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">{text}</div>;
}

// Horizontal progress tracker: Requested → … → Recycled
export function StepTracker({ request }) {
  if (request.status === "CANCELLED")
    return <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">This request was cancelled.</div>;
  const current = STATUS[request.status].step;
  return (
    <div className="flex items-start">
      {FLOW.map((st, i) => {
        const done = i <= current;
        const h = request.history.find((x) => x.status === st);
        return (
          <div key={st} className="flex flex-1 flex-col items-center text-center">
            <div className="flex w-full items-center">
              <div className={`h-1 flex-1 ${i === 0 ? "invisible" : done ? "bg-emerald-500" : "bg-slate-200"}`} />
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                  done ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500"
                }`}
              >
                {done ? <Check size={16} /> : i + 1}
              </div>
              <div className={`h-1 flex-1 ${i === FLOW.length - 1 ? "invisible" : i < current ? "bg-emerald-500" : "bg-slate-200"}`} />
            </div>
            <div className={`mt-2 text-xs font-medium ${done ? "text-slate-800" : "text-slate-400"}`}>{STATUS[st].label}</div>
            {h && <div className="text-[10px] text-slate-400">{fmtDateTime(h.ts)}</div>}
          </div>
        );
      })}
    </div>
  );
}

// Wrap a page with <RequireRole role="admin"> to protect it
export function RequireRole({ role, children }) {
  const { user } = useStore();
  const router = useRouter();
  const roles = Array.isArray(role) ? role : [role];
  useEffect(() => {
    if (!user) router.replace("/login");
  }, [user, router]);
  if (!user) return null;
  if (!roles.includes(user.role))
    return (
      <div className="card mx-auto max-w-md text-center">
        <p className="mb-4">This page is for {roles.map((r) => ROLES[r].label).join(" / ")} accounts.</p>
        <Link href="/login" className="btn-primary">Switch account</Link>
      </div>
    );
  return children;
}

export function CrStatus({ s }) {
  const c = { PENDING: "bg-amber-100 text-amber-800", APPROVED: "bg-emerald-100 text-emerald-700", REJECTED: "bg-red-100 text-red-700" }[s];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${c}`}>{s}</span>;
}
