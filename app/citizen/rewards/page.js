"use client";
import { Gift, Star } from "lucide-react";
import { useStore } from "@/lib/store";
import { RequireRole, PageHeader, Empty } from "@/components/ui";
import { REWARDS, POINTS_PER_KG } from "@/lib/constants";
import { fmtDateTime } from "@/lib/utils";

export default function RewardsPage() {
  return (
    <RequireRole role="citizen">
      <Rewards />
    </RequireRole>
  );
}

function Rewards() {
  const { state, user, run } = useStore();
  const history = state.redemptions.filter((r) => r.userId === user.id);
  const earned = state.requests.filter((r) => r.citizenId === user.id && r.pointsAwarded > 0);

  return (
    <>
      <PageHeader title="Rewards" subtitle={`You earn ${POINTS_PER_KG} points for every verified kg of e-waste.`} />
      <div className="mb-6 flex items-center gap-4 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 p-6 text-white">
        <Star size={36} />
        <div>
          <div className="text-sm opacity-90">Your balance</div>
          <div className="text-4xl font-bold">{user.points} pts</div>
        </div>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {REWARDS.map((rw) => (
          <div key={rw.id} className="card flex flex-col">
            <Gift className="mb-2 text-emerald-600" />
            <div className="flex-1 font-medium">{rw.name}</div>
            <div className="my-2 text-sm text-slate-500">{rw.points} points</div>
            <button
              className="btn-primary"
              disabled={user.points < rw.points}
              onClick={() => run("redeemReward", { rewardId: rw.id }, `Redeemed: ${rw.name}`)}
            >
              Redeem
            </button>
          </div>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h2 className="mb-2 font-semibold">Points earned</h2>
          {earned.length ? (
            <div className="card divide-y p-0">
              {earned.map((r) => (
                <div key={r.id} className="flex justify-between px-4 py-2 text-sm">
                  <span>{r.id} · {r.verifiedKg} kg</span>
                  <span className="font-medium text-emerald-600">+{r.pointsAwarded}</span>
                </div>
              ))}
            </div>
          ) : <Empty text="No points yet. Request your first pickup!" />}
        </div>
        <div>
          <h2 className="mb-2 font-semibold">Redemptions</h2>
          {history.length ? (
            <div className="card divide-y p-0">
              {history.map((h) => (
                <div key={h.id} className="flex justify-between px-4 py-2 text-sm">
                  <span>{REWARDS.find((x) => x.id === h.rewardId)?.name}<div className="text-xs text-slate-400">{fmtDateTime(h.ts)}</div></span>
                  <span className="font-medium text-red-500">-{h.points}</span>
                </div>
              ))}
            </div>
          ) : <Empty text="Nothing redeemed yet." />}
        </div>
      </div>
    </>
  );
}
