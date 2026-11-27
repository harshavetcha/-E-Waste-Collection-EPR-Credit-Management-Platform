"use client";
// =====================================================================
// GLOBAL STORE (React Context)
// Holds the whole app state, saves it to localStorage, and exposes
// `run(actionName, payload)` which calls the engine.
// No database: refreshing keeps data; "Reset demo data" restores seed.
// =====================================================================
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as engine from "./engine";
import { buildSeed } from "./seed";

const KEY = "recircuit-epr-demo-v1";
const SESSION_KEY = "recircuit-user";
const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [state, setState] = useState(null);
  const [userId, setUserId] = useState(null); // logged-in user is per TAB (sessionStorage)
  const [toasts, setToasts] = useState([]);

  // load once on the client
  useEffect(() => {
    let loaded = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) loaded = JSON.parse(raw);
    } catch {}
    setUserId(sessionStorage.getItem(SESSION_KEY));
    setState(loaded?.version === 1 ? loaded : buildSeed());
  }, []);

  // LIVE SYNC: when another tab saves data, update this tab instantly
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== KEY || !e.newValue) return;
      try {
        setState(JSON.parse(e.newValue));
      } catch {}
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // save on every change
  useEffect(() => {
    if (!state) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Could not save to localStorage (photos too large?)", e);
    }
  }, [state]);

  const toast = useCallback((text, type = "success") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, text, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  const user = state?.users.find((u) => u.id === userId) || null;

  // Run a business action. Returns { ok, result } or { ok:false, error }
  const run = useCallback(
    (action, payload = {}, successMsg) => {
      if (!state || !user) return { ok: false, error: "Not logged in" };
      const draft = structuredClone(state);
      try {
        const result = engine[action](draft, payload, { ts: new Date().toISOString(), actor: user });
        setState(draft);
        if (successMsg) toast(successMsg);
        return { ok: true, result };
      } catch (e) {
        toast(e.message, "error");
        return { ok: false, error: e.message };
      }
    },
    [state, user, toast]
  );

  const login = (id) => {
    sessionStorage.setItem(SESSION_KEY, id);
    setUserId(id);
  };
  const logout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setUserId(null);
  };
  const resetDemo = () => {
    setState(buildSeed());
    toast("Demo data reset");
  };
  // Used on the audit page to demonstrate tamper detection
  const tamperAudit = () => {
    setState((s) => {
      const d = structuredClone(s);
      const e = d.audit[Math.floor(d.audit.length / 2)];
      e.details = e.details + " [edited directly in DB]";
      return d;
    });
  };

  return (
    <StoreContext.Provider value={{ state, user, run, login, logout, resetDemo, tamperAudit, toast }}>
      {state ? children : <div className="p-10 text-center text-slate-500">Loading…</div>}
      <div className="fixed bottom-4 right-4 z-[1200] space-y-2 print:hidden">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-lg px-4 py-3 text-sm text-white shadow-lg ${t.type === "error" ? "bg-red-600" : "bg-emerald-600"}`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);