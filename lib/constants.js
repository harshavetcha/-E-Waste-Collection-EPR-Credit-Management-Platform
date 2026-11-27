// ---------------------------------------------------------------
// Master data for the platform.
// Categories are simplified, loosely based on the EEE categories in
// India's E-Waste (Management) Rules, 2022. Good enough for a demo.
// ---------------------------------------------------------------

export const CATEGORIES = {
  ITEW: { code: "ITEW", name: "IT & Telecom", color: "#0ea5e9" },
  CEEW: { code: "CEEW", name: "Consumer Electronics", color: "#8b5cf6" },
  LEEE: { code: "LEEE", name: "Large Appliances", color: "#f59e0b" },
  SEEE: { code: "SEEE", name: "Small Appliances", color: "#10b981" },
  TOOL: { code: "TOOL", name: "Electrical Tools", color: "#ef4444" },
};

// avgKg = typical weight, used to estimate before the partner weighs it
export const ITEM_TYPES = [
  { id: "mobile", name: "Mobile phone", category: "ITEW", avgKg: 0.2 },
  { id: "laptop", name: "Laptop", category: "ITEW", avgKg: 2.5 },
  { id: "desktop", name: "Desktop CPU", category: "ITEW", avgKg: 8 },
  { id: "monitor", name: "Monitor", category: "ITEW", avgKg: 5 },
  { id: "printer", name: "Printer", category: "ITEW", avgKg: 6 },
  { id: "router", name: "Router / Modem", category: "ITEW", avgKg: 0.5 },
  { id: "tv", name: "Television", category: "CEEW", avgKg: 12 },
  { id: "speaker", name: "Speaker / Audio", category: "CEEW", avgKg: 3 },
  { id: "camera", name: "Camera", category: "CEEW", avgKg: 0.8 },
  { id: "fridge", name: "Refrigerator", category: "LEEE", avgKg: 45 },
  { id: "washer", name: "Washing machine", category: "LEEE", avgKg: 60 },
  { id: "ac", name: "Air conditioner", category: "LEEE", avgKg: 40 },
  { id: "microwave", name: "Microwave oven", category: "SEEE", avgKg: 12 },
  { id: "mixer", name: "Mixer / Grinder", category: "SEEE", avgKg: 3 },
  { id: "iron", name: "Electric iron", category: "SEEE", avgKg: 1.2 },
  { id: "fan", name: "Fan", category: "SEEE", avgKg: 4 },
  { id: "drill", name: "Power drill", category: "TOOL", avgKg: 2 },
];

export const itemType = (id) => ITEM_TYPES.find((t) => t.id === id);

// Pickup request lifecycle
export const STATUS = {
  REQUESTED: { label: "Requested", color: "bg-slate-100 text-slate-700", step: 0 },
  ASSIGNED: { label: "Assigned", color: "bg-blue-100 text-blue-700", step: 1 },
  PICKED_UP: { label: "Picked up", color: "bg-indigo-100 text-indigo-700", step: 2 },
  VERIFIED: { label: "Weight verified", color: "bg-amber-100 text-amber-800", step: 3 },
  DISPATCHED: { label: "Sent to recycler", color: "bg-purple-100 text-purple-700", step: 4 },
  RECYCLED: { label: "Recycled", color: "bg-emerald-100 text-emerald-700", step: 5 },
  CANCELLED: { label: "Cancelled", color: "bg-red-100 text-red-700", step: -1 },
};
export const FLOW = ["REQUESTED", "ASSIGNED", "PICKED_UP", "VERIFIED", "DISPATCHED", "RECYCLED"];

export const ROLES = {
  citizen: { label: "Citizen", home: "/citizen" },
  partner: { label: "Collection Partner", home: "/partner" },
  recycler: { label: "Recycler", home: "/recycler" },
  organization: { label: "Organization (Producer)", home: "/organization" },
  admin: { label: "Administrator", home: "/admin" },
};

export const POINTS_PER_KG = 10;
export const DISCREPANCY_LIMIT = 0.05; // 5% difference between verified and received weight
export const TIME_SLOTS = ["09:00 - 12:00", "12:00 - 15:00", "15:00 - 18:00"];

export const REWARDS = [
  { id: "tree", name: "A tree planted in your name", points: 300 },
  { id: "grocery100", name: "₹100 grocery voucher", points: 500 },
  { id: "metro200", name: "₹200 metro card recharge", points: 900 },
  { id: "earbuds", name: "Refurbished earphones", points: 1500 },
];
