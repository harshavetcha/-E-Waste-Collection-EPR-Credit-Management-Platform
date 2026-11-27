// =====================================================================
// BUSINESS LOGIC ("the backend")
// Every function takes a *draft copy* of the state, changes it, and
// throws an Error if the action is not allowed. The store (store.js)
// calls these. When you add a real backend later, these functions move
// into API routes almost unchanged.
//
// ctx = { ts: ISO time string, actor: the logged-in user object }
// =====================================================================
import { itemType, POINTS_PER_KG, DISCREPANCY_LIMIT, REWARDS, STATUS } from "./constants";
import { nextId, hash, kgByCategory, round1, estimateKg, categoryName } from "./utils";

// ---------------- internal helpers ----------------

const catText = (obj) => Object.entries(obj).map(([k, v]) => `${k} ${v} kg`).join(", ");

function audit(s, ctx, action, entityId, details) {
  const prev = s.audit[s.audit.length - 1];
  const entry = {
    id: nextId(s, "AUD"),
    ts: ctx.ts,
    actorId: ctx.actor.id,
    actorName: ctx.actor.name,
    role: ctx.actor.role,
    action,
    entityId,
    details,
    prevHash: prev ? prev.hash : "GENESIS",
  };
  entry.hash = hash(auditPayload(entry));
  s.audit.push(entry);
}

export function auditPayload(e) {
  return JSON.stringify([e.id, e.ts, e.actorId, e.action, e.entityId, e.details, e.prevHash]);
}

// Re-computes every hash. Returns { ok: true } or the first broken entry.
export function verifyAuditChain(entries) {
  let prevHash = "GENESIS";
  for (const e of entries) {
    if (e.prevHash !== prevHash || hash(auditPayload(e)) !== e.hash) return { ok: false, brokenAt: e.id };
    prevHash = e.hash;
  }
  return { ok: true, count: entries.length };
}

function notify(s, userId, text, link, ts) {
  s.notifications.unshift({ id: nextId(s, "NTF"), userId, text, link, ts, read: false });
}

function notifyRole(s, role, text, link, ts) {
  s.users.filter((u) => u.role === role).forEach((u) => notify(s, u.id, text, link, ts));
}

function getRequest(s, id) {
  const r = s.requests.find((x) => x.id === id);
  if (!r) throw new Error(`Request ${id} not found`);
  return r;
}

function expectStatus(r, ...allowed) {
  if (!allowed.includes(r.status))
    throw new Error(`Request is "${STATUS[r.status].label}", expected ${allowed.map((a) => STATUS[a].label).join(" / ")}`);
}

function expectRole(ctx, ...roles) {
  if (!roles.includes(ctx.actor.role)) throw new Error(`Only ${roles.join(" / ")} can do this`);
}

function moveTo(r, status, ctx, note) {
  r.status = status;
  r.updatedAt = ctx.ts;
  r.history.push({ status, ts: ctx.ts, by: ctx.actor.name, note: note || "" });
}

// ---------------- citizen ----------------

export function createRequest(s, p, ctx) {
  expectRole(ctx, "citizen");
  if (!p.items?.length) throw new Error("Add at least one item");
  if (!p.address?.trim()) throw new Error("Pickup address is required");
  const center = s.centers.find((c) => c.id === p.centerId);
  if (!center) throw new Error("Choose a collection center");

  const r = {
    id: nextId(s, "REQ"),
    citizenId: ctx.actor.id,
    centerId: center.id,
    partnerId: null,
    recyclerId: null,
    items: p.items.map((it) => ({ type: it.type, qty: Number(it.qty), verifiedKg: null, receivedKg: null })),
    address: p.address.trim(),
    phone: p.phone || "",
    preferredDate: p.preferredDate,
    slot: p.slot,
    notes: p.notes || "",
    photos: p.photos || [],
    estimatedKg: estimateKg(p.items),
    pickedUpKg: null,
    verifiedKg: null,
    receivedKg: null,
    discrepancy: null,
    pointsAwarded: 0,
    status: "REQUESTED",
    createdAt: ctx.ts,
    updatedAt: ctx.ts,
    history: [],
  };
  r.history.push({ status: "REQUESTED", ts: ctx.ts, by: ctx.actor.name, note: "Pickup requested" });
  s.requests.unshift(r);
  audit(s, ctx, "REQUEST_CREATED", r.id, `${r.items.length} item type(s), est. ${r.estimatedKg} kg, center ${center.name}`);
  notify(s, center.partnerId, `New pickup request ${r.id} near ${center.name}`, `/requests/${r.id}`, ctx.ts);
  return r.id;
}

export function cancelRequest(s, p, ctx) {
  const r = getRequest(s, p.requestId);
  expectStatus(r, "REQUESTED", "ASSIGNED");
  if (ctx.actor.role === "citizen" && r.citizenId !== ctx.actor.id) throw new Error("Not your request");
  moveTo(r, "CANCELLED", ctx, p.reason || "Cancelled");
  audit(s, ctx, "REQUEST_CANCELLED", r.id, p.reason || "");
  if (r.partnerId) notify(s, r.partnerId, `${r.id} was cancelled`, `/requests/${r.id}`, ctx.ts);
}

export function redeemReward(s, p, ctx) {
  expectRole(ctx, "citizen");
  const reward = REWARDS.find((x) => x.id === p.rewardId);
  const me = s.users.find((u) => u.id === ctx.actor.id);
  if (!reward) throw new Error("Unknown reward");
  if ((me.points || 0) < reward.points) throw new Error("Not enough points");
  me.points -= reward.points;
  s.redemptions.unshift({ id: nextId(s, "RDM"), userId: me.id, rewardId: reward.id, points: reward.points, ts: ctx.ts });
  audit(s, ctx, "REWARD_REDEEMED", me.id, `${reward.name} (-${reward.points} pts)`);
  notify(s, me.id, `You redeemed "${reward.name}"`, "/citizen/rewards", ctx.ts);
}

// ---------------- collection partner ----------------

export function assignRequest(s, p, ctx) {
  expectRole(ctx, "partner", "admin");
  const r = getRequest(s, p.requestId);
  expectStatus(r, "REQUESTED");
  const partnerId = ctx.actor.role === "partner" ? ctx.actor.id : p.partnerId;
  const partner = s.users.find((u) => u.id === partnerId && u.role === "partner");
  if (!partner) throw new Error("Choose a collection partner");
  r.partnerId = partner.id;
  moveTo(r, "ASSIGNED", ctx, `Assigned to ${partner.name}`);
  audit(s, ctx, "REQUEST_ASSIGNED", r.id, `Partner: ${partner.name}`);
  notify(s, r.citizenId, `${partner.name} will collect ${r.id} on ${r.preferredDate} (${r.slot})`, `/requests/${r.id}`, ctx.ts);
  if (ctx.actor.role === "admin") notify(s, partner.id, `Admin assigned ${r.id} to you`, `/requests/${r.id}`, ctx.ts);
}

export function markPickedUp(s, p, ctx) {
  expectRole(ctx, "partner");
  const r = getRequest(s, p.requestId);
  expectStatus(r, "ASSIGNED");
  if (r.partnerId !== ctx.actor.id) throw new Error("This pickup is assigned to another partner");
  const kg = Number(p.pickedUpKg);
  if (!(kg > 0)) throw new Error("Enter the field (approximate) weight");
  r.pickedUpKg = round1(kg);
  moveTo(r, "PICKED_UP", ctx, `Collected, field weight ${r.pickedUpKg} kg`);
  audit(s, ctx, "PICKED_UP", r.id, `Field weight ${r.pickedUpKg} kg`);
  notify(s, r.citizenId, `Your e-waste (${r.id}) was picked up. Thank you!`, `/requests/${r.id}`, ctx.ts);
}

// Weighed on a calibrated scale at the collection center. This is the
// official weight, and it also earns the citizen reward points.
export function verifyWeight(s, p, ctx) {
  expectRole(ctx, "partner");
  const r = getRequest(s, p.requestId);
  expectStatus(r, "PICKED_UP");
  if (r.partnerId !== ctx.actor.id) throw new Error("This pickup is assigned to another partner");
  if (!p.weights || p.weights.length !== r.items.length) throw new Error("Enter the weight of every item line");
  p.weights.forEach((w, i) => {
    const kg = Number(w);
    if (!(kg > 0)) throw new Error(`Invalid weight for ${itemType(r.items[i].type).name}`);
    r.items[i].verifiedKg = round1(kg);
  });
  r.verifiedKg = round1(r.items.reduce((sum, it) => sum + it.verifiedKg, 0));
  r.pointsAwarded = Math.round(r.verifiedKg * POINTS_PER_KG);
  const citizen = s.users.find((u) => u.id === r.citizenId);
  citizen.points = (citizen.points || 0) + r.pointsAwarded;
  moveTo(r, "VERIFIED", ctx, `Verified weight ${r.verifiedKg} kg`);
  audit(s, ctx, "WEIGHT_VERIFIED", r.id, `${r.verifiedKg} kg (${catText(kgByCategory(r.items))})`);
  notify(s, r.citizenId, `${r.id} verified at ${r.verifiedKg} kg. You earned ${r.pointsAwarded} points!`, `/requests/${r.id}`, ctx.ts);
}

export function dispatchToRecycler(s, p, ctx) {
  expectRole(ctx, "partner");
  const r = getRequest(s, p.requestId);
  expectStatus(r, "VERIFIED");
  const rec = s.users.find((u) => u.id === p.recyclerId && u.role === "recycler");
  if (!rec) throw new Error("Choose an authorized recycler");
  r.recyclerId = rec.id;
  r.manifestNo = nextId(s, "MAN"); // transport manifest number
  moveTo(r, "DISPATCHED", ctx, `Manifest ${r.manifestNo} to ${rec.name}`);
  audit(s, ctx, "DISPATCHED", r.id, `Manifest ${r.manifestNo}, recycler ${rec.name}, ${r.verifiedKg} kg`);
  notify(s, rec.id, `Incoming consignment ${r.manifestNo} (${r.verifiedKg} kg)`, `/requests/${r.id}`, ctx.ts);
}

// ---------------- recycler ----------------

// Recycler weighs on arrival and confirms processing. This creates EPR
// credit lots (1 credit = 1 kg) per category, traceable to the request.
export function confirmRecycled(s, p, ctx) {
  expectRole(ctx, "recycler");
  const r = getRequest(s, p.requestId);
  expectStatus(r, "DISPATCHED");
  if (r.recyclerId !== ctx.actor.id) throw new Error("This consignment is for another recycler");
  if (!p.weights || p.weights.length !== r.items.length) throw new Error("Enter the received weight of every item line");
  p.weights.forEach((w, i) => {
    const kg = Number(w);
    if (!(kg >= 0)) throw new Error("Invalid weight");
    r.items[i].receivedKg = round1(kg);
  });
  r.receivedKg = round1(r.items.reduce((sum, it) => sum + it.receivedKg, 0));
  const diff = (r.receivedKg - r.verifiedKg) / r.verifiedKg;
  if (Math.abs(diff) > DISCREPANCY_LIMIT) {
    r.discrepancy = { pct: round1(diff * 100), resolved: false, note: "" };
    notifyRole(s, "admin", `Weight mismatch on ${r.id}: ${round1(diff * 100)}%`, `/requests/${r.id}`, ctx.ts);
  }
  r.processMethod = p.method || "Dismantling & material recovery";
  moveTo(r, "RECYCLED", ctx, `Received ${r.receivedKg} kg, processed`);

  // Credits are based on the lower of verified vs received weight, per category (conservative)
  const ver = kgByCategory(r.items, "verifiedKg");
  const rec = kgByCategory(r.items, "receivedKg");
  for (const cat of Object.keys(ver)) {
    const kg = round1(Math.min(ver[cat], rec[cat] ?? 0));
    if (kg <= 0) continue;
    s.creditLots.push({
      id: nextId(s, "LOT"),
      category: cat,
      kg,
      remainingKg: kg,
      requestId: r.id,
      recyclerId: r.recyclerId,
      createdAt: ctx.ts,
    });
  }
  audit(s, ctx, "RECYCLED", r.id, `Received ${r.receivedKg} kg; credit lots: ${catText(rec)}`);
  notify(s, r.citizenId, `${r.id} has been recycled responsibly ♻`, `/requests/${r.id}`, ctx.ts);
}

// ---------------- organization (producer) ----------------

export function createCreditRequest(s, p, ctx) {
  expectRole(ctx, "organization");
  const kg = Number(p.kg);
  if (!(kg > 0)) throw new Error("Enter credits (kg) needed");
  const cr = {
    id: nextId(s, "CRQ"),
    orgId: ctx.actor.id,
    category: p.category,
    kg: round1(kg),
    status: "PENDING",
    createdAt: ctx.ts,
    note: p.note || "",
  };
  s.creditRequests.unshift(cr);
  audit(s, ctx, "CREDIT_REQUESTED", cr.id, `${cr.kg} kg ${categoryName(cr.category)}`);
  notifyRole(s, "admin", `${ctx.actor.name} requested ${cr.kg} kg ${cr.category} credits`, "/admin/credits", ctx.ts);
  return cr.id;
}

// ---------------- admin ----------------

// Allocate credits FIFO from available lots and issue an EPR certificate
export function approveCreditRequest(s, p, ctx) {
  expectRole(ctx, "admin");
  const cr = s.creditRequests.find((x) => x.id === p.creditRequestId);
  if (!cr || cr.status !== "PENDING") throw new Error("Request is not pending");
  const lots = s.creditLots.filter((l) => l.category === cr.category && l.remainingKg > 0);
  const available = round1(lots.reduce((sum, l) => sum + l.remainingKg, 0));
  if (available < cr.kg) throw new Error(`Only ${available} kg ${cr.category} credits available`);

  let need = cr.kg;
  const used = [];
  for (const lot of lots) {
    if (need <= 0) break;
    const take = round1(Math.min(lot.remainingKg, need));
    lot.remainingKg = round1(lot.remainingKg - take);
    need = round1(need - take);
    used.push({ lotId: lot.id, requestId: lot.requestId, recyclerId: lot.recyclerId, kg: take });
  }
  const cert = {
    id: nextId(s, "CERT"),
    orgId: cr.orgId,
    creditRequestId: cr.id,
    category: cr.category,
    kg: cr.kg,
    lots: used,
    issuedAt: ctx.ts,
    issuedBy: ctx.actor.name,
  };
  cert.fingerprint = hash(JSON.stringify([cert.id, cert.orgId, cert.category, cert.kg, used]));
  s.certificates.unshift(cert);
  cr.status = "APPROVED";
  cr.certificateId = cert.id;
  cr.decidedAt = ctx.ts;
  audit(s, ctx, "CREDITS_ALLOCATED", cr.id, `${cert.id}: ${cr.kg} kg ${cr.category} from ${used.length} lot(s)`);
  notify(s, cr.orgId, `Certificate ${cert.id} issued for ${cr.kg} kg ${cr.category}`, `/certificate/${cert.id}`, ctx.ts);
}

export function rejectCreditRequest(s, p, ctx) {
  expectRole(ctx, "admin");
  const cr = s.creditRequests.find((x) => x.id === p.creditRequestId);
  if (!cr || cr.status !== "PENDING") throw new Error("Request is not pending");
  cr.status = "REJECTED";
  cr.decidedAt = ctx.ts;
  cr.reason = p.reason || "Rejected by admin";
  audit(s, ctx, "CREDIT_REJECTED", cr.id, cr.reason);
  notify(s, cr.orgId, `Credit request ${cr.id} was rejected: ${cr.reason}`, "/organization", ctx.ts);
}

export function resolveDiscrepancy(s, p, ctx) {
  expectRole(ctx, "admin");
  const r = getRequest(s, p.requestId);
  if (!r.discrepancy || r.discrepancy.resolved) throw new Error("No open discrepancy");
  if (!p.note?.trim()) throw new Error("Write a resolution note");
  r.discrepancy.resolved = true;
  r.discrepancy.note = p.note.trim();
  audit(s, ctx, "DISCREPANCY_RESOLVED", r.id, p.note.trim());
}

// ---------------- everyone ----------------

export function markNotificationsRead(s, p, ctx) {
  s.notifications.forEach((n) => {
    if (n.userId === ctx.actor.id) n.read = true;
  });
}
