"use client";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { ROLES } from "@/lib/constants";
import { User, Truck, Factory, Building2, ShieldCheck } from "lucide-react";

const ICONS = { citizen: User, partner: Truck, recycler: Factory, organization: Building2, admin: ShieldCheck };

// Demo login: pick any account. In a real app this would be NextAuth / JWT.
export default function LoginPage() {
  const { state, user, login } = useStore();
  const router = useRouter();

  const choose = (u) => {
    login(u.id);
    router.push(ROLES[u.role].home);
  };

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-2xl font-bold">Choose a demo account</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">
        Each role sees a different portal. Try the full flow: create a pickup as a citizen, then switch to the partner,
        recycler, organization and admin.
      </p>
      <div className="grid gap-6 md:grid-cols-2">
        {Object.entries(ROLES).map(([role, info]) => {
          const Icon = ICONS[role];
          return (
            <div key={role} className="card">
              <div className="mb-3 flex items-center gap-2 font-semibold">
                <Icon size={18} className="text-emerald-600" /> {info.label}
              </div>
              <div className="space-y-2">
                {state.users
                  .filter((u) => u.role === role)
                  .map((u) => (
                    <button
                      key={u.id}
                      onClick={() => choose(u)}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm hover:border-emerald-400 hover:bg-emerald-50 ${
                        user?.id === u.id ? "border-emerald-500 bg-emerald-50" : "border-slate-200"
                      }`}
                    >
                      <span>
                        <span className="font-medium">{u.name}</span>
                        <span className="block text-xs text-slate-500">{u.email}</span>
                      </span>
                      <span className="text-xs text-emerald-700">Log in →</span>
                    </button>
                  ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
