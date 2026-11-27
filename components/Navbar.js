"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Bell, Recycle, LogOut, RotateCcw, Menu } from "lucide-react";
import { useStore } from "@/lib/store";
import { ROLES } from "@/lib/constants";
import { fmtDateTime } from "@/lib/utils";

const LINKS = {
  citizen: [
    ["/citizen", "My Pickups"],
    ["/citizen/new", "Request Pickup"],
    ["/citizen/rewards", "Rewards"],
    ["/centers", "Centers Map"],
  ],
  partner: [
    ["/partner", "Pickup Queue"],
    ["/centers", "Centers Map"],
  ],
  recycler: [["/recycler", "Incoming Consignments"]],
  organization: [["/organization", "EPR Compliance"]],
  admin: [
    ["/admin", "Dashboard"],
    ["/admin/requests", "All Requests"],
    ["/admin/credits", "EPR Credits"],
    ["/admin/audit", "Audit Log"],
    ["/centers", "Centers"],
  ],
};

export default function Navbar() {
  const { state, user, logout, resetDemo, run } = useStore() || {};
  const pathname = usePathname();
  const router = useRouter();
  const [openBell, setOpenBell] = useState(false);
  const [openMenu, setOpenMenu] = useState(false);
  if (!state) return null;

  const myNotes = user ? state.notifications.filter((n) => n.userId === user.id) : [];
  const unread = myNotes.filter((n) => !n.read).length;
  const links = user ? LINKS[user.role] : [["/centers", "Find a Center"]];

  return (
    <nav className="sticky top-0 z-[1100] border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-emerald-700">
          <Recycle size={22} /> ReCircuit
        </Link>

        <button className="ml-auto md:hidden" onClick={() => setOpenMenu(!openMenu)} aria-label="Menu">
          <Menu size={20} />
        </button>

        <div className={`${openMenu ? "flex" : "hidden"} absolute left-0 top-14 w-full flex-col gap-1 border-b bg-white p-3 md:static md:flex md:w-auto md:flex-row md:border-0 md:bg-transparent md:p-0`}>
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpenMenu(false)}
              className={`rounded-md px-3 py-1.5 text-sm ${
                pathname === href ? "bg-emerald-50 font-medium text-emerald-700" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {label}
            </Link>
          ))}
          <Link href="/login" onClick={() => setOpenMenu(false)} className="rounded-md px-3 py-1.5 text-sm text-slate-600 md:hidden">
            {user ? `Switch account (${user.name})` : "Log in"}
          </Link>
        </div>

        <div className="ml-auto hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <div className="relative">
                <button
                  className="relative rounded-full p-2 hover:bg-slate-100"
                  onClick={() => {
                    setOpenBell(!openBell);
                    if (!openBell && unread) run("markNotificationsRead");
                  }}
                  aria-label="Notifications"
                >
                  <Bell size={18} />
                  {unread > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">{unread}</span>
                  )}
                </button>
                {openBell && (
                  <div className="absolute right-0 mt-2 max-h-96 w-80 overflow-auto rounded-xl border bg-white shadow-xl">
                    <div className="border-b px-4 py-2 text-sm font-semibold">Notifications</div>
                    {myNotes.length === 0 && <div className="p-4 text-sm text-slate-500">No notifications</div>}
                    {myNotes.slice(0, 20).map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          setOpenBell(false);
                          router.push(n.link);
                        }}
                        className={`block w-full border-b px-4 py-2.5 text-left text-sm hover:bg-slate-50 ${n.read ? "" : "bg-emerald-50/50"}`}
                      >
                        <div>{n.text}</div>
                        <div className="text-xs text-slate-400">{fmtDateTime(n.ts)}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="text-right leading-tight">
                <div className="text-sm font-medium">{user.name}</div>
                <div className="text-xs text-slate-500">{ROLES[user.role].label}</div>
              </div>
              <button title="Reset demo data" className="rounded-full p-2 text-slate-500 hover:bg-slate-100" onClick={() => confirm("Reset all demo data?") && resetDemo()}>
                <RotateCcw size={16} />
              </button>
              <button
                title="Switch account"
                className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
                onClick={() => {
                  logout();
                  router.push("/login");
                }}
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <Link href="/login" className="btn-primary py-1.5">Log in</Link>
          )}
        </div>
      </div>
    </nav>
  );
}
