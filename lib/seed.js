// =====================================================================
// DEMO DATA
// Builds a realistic starting state by *running the real engine
// functions* with back-dated timestamps, so the audit chain, points,
// credit lots and certificates are all consistent.
// =====================================================================
import * as engine from "./engine";
import { ITEM_TYPES, TIME_SLOTS } from "./constants";

export const USERS = [
  { id: "u-cit-1", role: "citizen", name: "Ravi Kumar", email: "ravi@example.com", area: "Madhapur", points: 0 },
  { id: "u-cit-2", role: "citizen", name: "Ananya Sharma", email: "ananya@example.com", area: "Kukatpally", points: 0 },
  { id: "u-cit-3", role: "citizen", name: "Mohammed Irfan", email: "irfan@example.com", area: "Secunderabad", points: 0 },
  { id: "u-par-1", role: "partner", name: "GreenPick Collections", email: "ops@greenpick.example", license: "TS-CC-2025-114" },
  { id: "u-par-2", role: "partner", name: "CleanLoop Logistics", email: "hello@cleanloop.example", license: "TS-CC-2024-087" },
  { id: "u-rec-1", role: "recycler", name: "EcoCycle Recyclers Pvt Ltd", email: "plant@ecocycle.example", license: "CPCB-REC-TS-0231", capacityTPA: 1200 },
  { id: "u-rec-2", role: "recycler", name: "Urban Mine Recycling", email: "intake@urbanmine.example", license: "CPCB-REC-TS-0419", capacityTPA: 800 },
  { id: "u-org-1", role: "organization", name: "TechNova Electronics", email: "epr@technova.example", eprReg: "EPR-PRO-2024-5521", targets: { ITEW: 150, CEEW: 80 } },
  { id: "u-org-2", role: "organization", name: "HomeCool Appliances", email: "compliance@homecool.example", eprReg: "EPR-PRO-2023-3108", targets: { LEEE: 250, SEEE: 80 } },
  { id: "u-adm-1", role: "admin", name: "Platform Admin", email: "admin@recircuit.example" },
];

export const CENTERS = [
  { id: "c1", name: "Madhapur Collection Center", address: "Plot 21, Hitech City Rd, Madhapur", lat: 17.4483, lng: 78.3915, partnerId: "u-par-1", hours: "9 AM – 6 PM", phone: "040-4000-1101" },
  { id: "c2", name: "Kukatpally Collection Center", address: "KPHB Phase 3, Kukatpally", lat: 17.4849, lng: 78.4138, partnerId: "u-par-2", hours: "9 AM – 7 PM", phone: "040-4000-1102" },
  { id: "c3", name: "Secunderabad Drop Point", address: "SD Road, near Paradise Circle", lat: 17.4399, lng: 78.4983, partnerId: "u-par-2", hours: "10 AM – 6 PM", phone: "040-4000-1103" },
  { id: "c4", name: "Gachibowli E-Waste Hub", address: "Financial District, Gachibowli", lat: 17.4401, lng: 78.3489, partnerId: "u-par-1", hours: "8 AM – 8 PM", phone: "040-4000-1104" },
  { id: "c5", name: "LB Nagar Collection Center", address: "Sagar Ring Rd, LB Nagar", lat: 17.3457, lng: 78.5522, partnerId: "u-par-2", hours: "9 AM – 5 PM", phone: "040-4000-1105" },
];

// tiny deterministic random generator so the demo looks the same every reset
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function emptyState() {
  return {
    version: 1,
    session: { userId: null },
    counters: {},
    users: structuredClone(USERS),
    centers: structuredClone(CENTERS),
    requests: [],
    creditLots: [],
    creditRequests: [],
    certificates: [],
    redemptions: [],
    notifications: [],
    audit: [],
  };
}

export function buildSeed() {
  const s = emptyState();
  const rand = rng(42);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const user = (id) => s.users.find((u) => u.id === id);
  const now = Date.now();
  const DAY = 86400000;
  const HOUR = 3600000;

  // How far each seeded request travels through the flow
  const plan = [
    ...Array(16).fill("RECYCLED"),
    "DISPATCHED", "DISPATCHED",
    "VERIFIED", "VERIFIED",
    "PICKED_UP",
    "ASSIGNED", "ASSIGNED",
    "REQUESTED", "REQUESTED", "REQUESTED",
    "CANCELLED",
  ];
  const order = ["REQUESTED", "ASSIGNED", "PICKED_UP", "VERIFIED", "DISPATCHED", "RECYCLED"];
  const citizens = ["u-cit-1", "u-cit-2", "u-cit-3"];
  const homeCenter = { "u-cit-1": ["c1", "c4"], "u-cit-2": ["c2"], "u-cit-3": ["c3", "c5"] };
  const addresses = {
    "u-cit-1": "Flat 302, Sri Sai Residency, Madhapur, Hyderabad 500081",
    "u-cit-2": "H.No 5-3-118, KPHB Colony, Kukatpally, Hyderabad 500072",
    "u-cit-3": "12-2-45, Marredpally, Secunderabad 500026",
  };

  plan.forEach((target, i) => {
    // completed requests spread over ~6 months; in-progress ones are from the last 2 weeks
    const daysAgo = i < 16 ? Math.round(175 - i * 10 - rand() * 3) : Math.round(14 - (i - 16) * 1.2);
    let t = now - daysAgo * DAY;
    const at = (hrs) => ({ ts: new Date((t += hrs * HOUR)).toISOString() });

    const citizenId = citizens[i % 3];
    const centerId = pick(homeCenter[citizenId]);
    const center = s.centers.find((c) => c.id === centerId);

    // 2-3 item lines; every 3rd request includes a big appliance
    const lines = [];
    const n = 2 + Math.floor(rand() * 2);
    const pool = i % 3 === 0 ? ITEM_TYPES : ITEM_TYPES.filter((x) => x.avgKg < 20);
    while (lines.length < n) {
      const it = pick(pool);
      if (!lines.find((l) => l.type === it.id)) lines.push({ type: it.id, qty: it.avgKg > 10 ? 1 : 1 + Math.floor(rand() * 3) });
    }

    const cit = { actor: user(citizenId) };
    const par = { actor: user(center.partnerId) };
    const pref = new Date(t + 2 * DAY).toISOString().slice(0, 10);
    const id = engine.createRequest(s, {
      citizenId, centerId, items: lines, address: addresses[citizenId], phone: "98xxxxxx" + (10 + i),
      preferredDate: pref, slot: pick(TIME_SLOTS), notes: i % 5 === 0 ? "Please call before arriving" : "",
    }, { ...cit, ...at(0) });
    const r = s.requests.find((x) => x.id === id);

    if (target === "CANCELLED") {
      engine.cancelRequest(s, { requestId: id, reason: "Sold the items to a local buyer" }, { ...cit, ...at(5) });
      return;
    }
    const reach = order.indexOf(target);
    if (reach >= 1) engine.assignRequest(s, { requestId: id }, { ...par, ...at(3 + rand() * 6) });
    if (reach >= 2) engine.markPickedUp(s, { requestId: id, pickedUpKg: r.estimatedKg * (0.9 + rand() * 0.25) }, { ...par, ...at(40) });
    if (reach >= 3) {
      const weights = r.items.map((it) => {
        const avg = ITEM_TYPES.find((x) => x.id === it.type).avgKg;
        return avg * it.qty * (0.85 + rand() * 0.3);
      });
      engine.verifyWeight(s, { requestId: id, weights }, { ...par, ...at(5) });
    }
    if (reach >= 4) engine.dispatchToRecycler(s, { requestId: id, recyclerId: i % 3 === 2 ? "u-rec-2" : "u-rec-1" }, { ...par, ...at(30) });
    if (reach >= 5) {
      // request #7 gets a weight mismatch so the admin has something to review
      const factor = i === 7 ? 0.88 : 0.97 + rand() * 0.03;
      const weights = r.items.map((it) => it.verifiedKg * factor);
      engine.confirmRecycled(s, { requestId: id, weights }, { actor: user(r.recyclerId), ...at(48) });
    }
  });

  // A few EPR credit requests and certificates
  const lastTs = (d) => ({ ts: new Date(now - d * DAY).toISOString() });
  const org1 = { actor: user("u-org-1") };
  const org2 = { actor: user("u-org-2") };
  const admin = { actor: user("u-adm-1") };
  const tryRun = (fn) => { try { fn(); } catch (e) { /* not enough credits in seed — skip */ } };

  const avail = (cat) => s.creditLots.filter((l) => l.category === cat).reduce((a, l) => a + l.remainingKg, 0);

  tryRun(() => {
    const id = engine.createCreditRequest(s, { category: "ITEW", kg: Math.floor(avail("ITEW") * 0.5) }, { ...org1, ...lastTs(20) });
    engine.approveCreditRequest(s, { creditRequestId: id }, { ...admin, ...lastTs(19) });
  });
  tryRun(() => {
    const id = engine.createCreditRequest(s, { category: "LEEE", kg: Math.floor(avail("LEEE") * 0.6) }, { ...org2, ...lastTs(12) });
    engine.approveCreditRequest(s, { creditRequestId: id }, { ...admin, ...lastTs(11) });
  });
  tryRun(() => engine.createCreditRequest(s, { category: "CEEW", kg: Math.max(5, Math.floor(avail("CEEW") * 0.5)), note: "Q3 compliance" }, { ...org1, ...lastTs(2) }));

  // Start with everything read except the last few notifications per user
  s.notifications.forEach((n, idx) => { n.read = idx > 12; });
  return s;
}
