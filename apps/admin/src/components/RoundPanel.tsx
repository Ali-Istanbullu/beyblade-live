import { useEffect, useState } from "react";
import type { GameState, LeaderboardEntry } from "@beyblade/shared";
import { api } from "../api.js";
import { Button, Card, ErrorText } from "./ui.js";

const STATUS: Record<GameState["status"], { text: string; cls: string }> = {
  idle: { text: "Bekliyor", cls: "bg-slate-700" },
  running: { text: "Sürüyor", cls: "bg-emerald-600" },
  finished: { text: "Bitti", cls: "bg-amber-600" },
};

export function RoundPanel({ state, leaderboard, connected }: { state: GameState | null; leaderboard: LeaderboardEntry[]; connected: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const now = useNow();

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const status = state ? STATUS[state.status] : null;
  const running = state?.status === "running";

  return (
    <Card
      title="Tur"
      right={
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${connected ? "bg-emerald-900 text-emerald-300" : "bg-rose-950 text-rose-300"}`}>
          {connected ? "Sunucuya bağlı" : "Sunucu bağlantısı yok"}
        </span>
      }
    >
      <div className="flex flex-wrap items-center gap-4">
        {status && <span className={`rounded-full px-3 py-1 text-sm font-bold ${status.cls}`}>{status.text}</span>}
        <span className="font-mono text-4xl font-black text-amber-300">{timeLabel(state, now)}</span>
        <div className="ml-auto flex gap-2">
          <Button variant="primary" disabled={busy || running || !connected} onClick={() => run(api.startRound)}>
            Turu başlat
          </Button>
          <Button variant="danger" disabled={busy || !running} onClick={() => run(api.stopRound)}>
            Turu bitir
          </Button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <SpeedBox label="KIRMIZI" value={state?.teams.red.speed ?? 0} cls="border-red-600 text-red-400" />
        <SpeedBox label="MAVİ" value={state?.teams.blue.speed ?? 0} cls="border-blue-600 text-blue-400" />
      </div>

      <h3 className="mt-5 mb-2 text-sm font-semibold text-slate-400">İlk 5 katkı</h3>
      {leaderboard.length === 0 ? (
        <p className="text-sm text-slate-500">Henüz katkı yok</p>
      ) : (
        <ol className="space-y-1">
          {leaderboard.map((e, i) => (
            <li key={`${e.userId}-${e.team}`} className="flex items-center gap-3 rounded-lg bg-slate-950/60 px-3 py-1.5 text-sm">
              <span className="w-5 font-bold text-slate-400">{i + 1}.</span>
              <span className={`h-3 w-3 rounded-full ${e.team === "red" ? "bg-red-500" : "bg-blue-500"}`} />
              <span className="flex-1 truncate">{e.nickname}</span>
              <span className="font-mono font-bold text-amber-300">{Math.round(e.points).toLocaleString("tr-TR")}</span>
            </li>
          ))}
        </ol>
      )}
      <ErrorText message={error} />
    </Card>
  );
}

function SpeedBox({ label, value, cls }: { label: string; value: number; cls: string }) {
  return (
    <div className={`rounded-xl border-2 bg-slate-950/60 p-3 ${cls}`}>
      <div className="text-xs font-bold">{label}</div>
      <div className="font-mono text-3xl font-black">{Math.round(value).toLocaleString("tr-TR")}</div>
    </div>
  );
}

function timeLabel(state: GameState | null, now: number): string {
  if (!state) return "--:--";
  if (state.status === "running" && state.endsAt) return mmss(state.endsAt - now);
  if (state.status === "finished" && state.nextRoundAt) return `Yeni tur ${Math.max(Math.ceil((state.nextRoundAt - now) / 1000), 0)} sn`;
  return "--:--";
}

function mmss(ms: number): string {
  const t = Math.max(Math.ceil(ms / 1000), 0);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

function useNow(): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  return now;
}
