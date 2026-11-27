"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Camera, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { RequireRole, PageHeader } from "@/components/ui";
import { ITEM_TYPES, CATEGORIES, TIME_SLOTS, POINTS_PER_KG } from "@/lib/constants";
import { estimateKg, compressImage, fmtKg } from "@/lib/utils";

export default function NewRequestPage() {
  return (
    <RequireRole role="citizen">
      <NewRequestForm />
    </RequireRole>
  );
}

function NewRequestForm() {
  const { state, run } = useStore();
  const router = useRouter();
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const [items, setItems] = useState([{ type: "laptop", qty: 1 }]);
  const [form, setForm] = useState({
    centerId: state.centers[0].id,
    address: "",
    phone: "",
    preferredDate: tomorrow,
    slot: TIME_SLOTS[0],
    notes: "",
  });
  const [photos, setPhotos] = useState([]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const updateItem = (i, key, val) => setItems(items.map((it, idx) => (idx === i ? { ...it, [key]: val } : it)));
  const est = estimateKg(items.map((i) => ({ ...i, qty: Number(i.qty) || 0 })));

  async function onPhotos(e) {
    const files = [...e.target.files].slice(0, 3 - photos.length);
    const data = await Promise.all(files.map((f) => compressImage(f)));
    setPhotos([...photos, ...data]);
    e.target.value = "";
  }

  function submit(e) {
    e.preventDefault();
    const center = state.centers.find((c) => c.id === form.centerId);
    const partner = state.users.find((u) => u.id === center.partnerId);
    const res = run("createRequest", { ...form, items, photos }, `Request sent to ${partner.name} (${center.name})`);
    if (res.ok) router.push(`/requests/${res.result}`);
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-3xl">
      <PageHeader title="Request an e-waste pickup" subtitle="We collect from your doorstep, free of charge." />

      <div className="card mb-4">
        <h2 className="mb-3 font-semibold">1. What are you giving away?</h2>
        <div className="space-y-2">
          {items.map((it, i) => (
            <div key={i} className="flex gap-2">
              <select className="input" value={it.type} onChange={(e) => updateItem(i, "type", e.target.value)}>
                {Object.values(CATEGORIES).map((cat) => (
                  <optgroup key={cat.code} label={cat.name}>
                    {ITEM_TYPES.filter((t) => t.category === cat.code).map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <input type="number" min="1" max="50" className="input w-24" value={it.qty} onChange={(e) => updateItem(i, "qty", e.target.value)} />
              <button type="button" className="btn-secondary px-3" disabled={items.length === 1} onClick={() => setItems(items.filter((_, idx) => idx !== i))} aria-label="Remove item">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="mt-3 text-sm font-medium text-emerald-700" onClick={() => setItems([...items, { type: "mobile", qty: 1 }])}>
          + Add another item
        </button>
        <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          Estimated weight <b>{fmtKg(est)}</b> · you could earn about <b>{Math.round(est * POINTS_PER_KG)} points</b> after verification.
        </div>

        <div className="mt-4">
          <span className="label">Photos (optional, up to 3)</span>
          <div className="flex flex-wrap gap-3">
            {photos.map((p, i) => (
              <div key={i} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p} alt="" className="h-20 w-20 rounded-lg object-cover" />
                <button type="button" onClick={() => setPhotos(photos.filter((_, idx) => idx !== i))} className="absolute -right-2 -top-2 rounded-full bg-slate-800 p-0.5 text-white">
                  <X size={12} />
                </button>
              </div>
            ))}
            {photos.length < 3 && (
              <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 text-xs text-slate-500 hover:border-emerald-400">
                <Camera size={18} /> Add
                <input type="file" accept="image/*" multiple className="hidden" onChange={onPhotos} />
              </label>
            )}
          </div>
        </div>
      </div>

      <div className="card mb-4 grid gap-4 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">2. Where and when?</h2>
        <div className="sm:col-span-2">
          <label className="label">Pickup address *</label>
          <textarea required rows={2} className="input" value={form.address} onChange={set("address")} placeholder="House no, street, area, city, PIN" />
        </div>
        <div>
          <label className="label">Phone</label>
          <input className="input" value={form.phone} onChange={set("phone")} placeholder="10-digit mobile" pattern="[0-9]{10}" />
        </div>
        <div>
          <label className="label">Nearest collection center</label>
          <select className="input" value={form.centerId} onChange={set("centerId")}>
            {state.centers.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Preferred date</label>
          <input type="date" min={tomorrow} className="input" value={form.preferredDate} onChange={set("preferredDate")} />
        </div>
        <div>
          <label className="label">Time slot</label>
          <select className="input" value={form.slot} onChange={set("slot")}>
            {TIME_SLOTS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label">Notes for the pickup team</label>
          <input className="input" value={form.notes} onChange={set("notes")} placeholder="e.g. Gate code, call before arriving" />
        </div>
      </div>

      <p className="mb-4 text-xs text-slate-500">
        Please erase personal data (phones, laptops) before handing over. Data-bearing devices are wiped by the recycler.
      </p>
      <button className="btn-primary w-full py-3">Submit pickup request</button>
    </form>
  );
}