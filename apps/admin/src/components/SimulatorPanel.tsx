import { useEffect, useState } from "react";
import { giftUnitGain, REAL_GIFTS, type GameConfig, type SimulatorCommand, type Team } from "@beyblade/shared";
import { api } from "../api.js";
import { Button, Card, ErrorText, inputClass } from "./ui.js";

const STATUS_POLL_MS = 5000;

/** M13: sahte hediye ve yorum gönderir. Canlı modda (ingest --tiktok) kapalıdır; gerçek izleyicilere sahte katkı gösterilmez. */
export function SimulatorPanel({ config }: { config: GameConfig | null }) {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [nickname, setNickname] = useState("test_ali");
  const [team, setTeam] = useState<Team | "">("red");
  const [count, setCount] = useState(1);
  const [custom, setCustom] = useState({ giftName: "Özel hediye", diamondCount: 100 });
  const [chat, setChat] = useState("");
  const [auto, setAuto] = useState({ enabled: false, eventsPerSecond: 5 });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const check = () =>
      api.simulatorStatus().then(
        (s) => setAvailable(s.available),
        () => setAvailable(null),
      );
    void check();
    const timer = setInterval(check, STATUS_POLL_MS);
    return () => clearInterval(timer);
  }, []);

  const send = async (command: SimulatorCommand) => {
    setError(null);
    try {
      await api.simulate(command);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  // Takım hafızası (K20) yüzünden daha önce takım seçmiş bir isim "seçmesin" ile gönderilse de
  // eski takımına gider. G4'ü denemek için her seferinde daha önce hiç görülmemiş bir izleyici kullanılır.
  const sendGift = (giftName: string, diamondCount: number) =>
    team
      ? send({ type: "gift", nickname, giftName, diamondCount, count, team })
      : send({ type: "gift", nickname: `takimsiz_${Math.random().toString(36).slice(2, 6)}`, giftName, diamondCount, count });

  const toggleAuto = (enabled: boolean) => {
    const next = { ...auto, enabled };
    setAuto(next);
    void send({ type: "auto", ...next });
  };

  return (
    <Card
      title="Simülatör"
      right={
        <span className={`text-xs ${available === false ? "font-semibold text-amber-400" : "text-slate-500"}`}>
          {available === false ? "Canlı modda kapalı" : available ? "Açık (npm run dev)" : "Durum bilinmiyor"}
        </span>
      }
    >
      {available === false && (
        <p className="mb-4 rounded-lg bg-amber-950/60 px-3 py-2 text-sm text-amber-300">
          Oyun <code>npm run live</code> ile çalışıyor. Gerçek izleyicilere sahte hediye gösterilmesin diye simülatör kapalı; denemek için <code>npm run dev</code> kullan.
        </p>
      )}
      <fieldset disabled={available === false} className="disabled:opacity-40">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="text-sm font-semibold">Kullanıcı adı</span>
          <input
            className={`${inputClass} mt-1 disabled:opacity-40`}
            value={team ? nickname : "her seferinde yeni"}
            disabled={!team}
            onChange={(e) => setNickname(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="text-sm font-semibold">Takım</span>
          <select className={`${inputClass} mt-1`} value={team} onChange={(e) => setTeam(e.target.value as Team | "")}>
            <option value="red">Kırmızı (önce "kırmızı" yazar)</option>
            <option value="blue">Mavi (önce "mavi" yazar)</option>
            <option value="">Yeni takımsız izleyici (geride olana gider)</option>
          </select>
        </label>
        <label className="block">
          <span className="text-sm font-semibold">Adet</span>
          <input type="number" min={1} className={`${inputClass} mt-1`} value={count} onChange={(e) => setCount(Math.max(Number(e.target.value), 1))} />
        </label>
      </div>

      <h3 className="mt-5 mb-2 text-sm font-semibold text-slate-400">Gerçek TikTok hediyeleri</h3>
      <div className="flex flex-wrap gap-2">
        {REAL_GIFTS.map((g) => (
          <Button key={g.giftName} variant={team === "blue" ? "blue" : team === "red" ? "red" : "ghost"} onClick={() => sendGift(g.giftName, g.diamondCount)}>
            {g.label} · {g.diamondCount.toLocaleString("tr-TR")} 💎
            {config && (
              <span className="ml-1 opacity-80">
                → +{Math.min(giftUnitGain(config, g.giftName, g.diamondCount), config.perGiftCap).toLocaleString("tr-TR")} hız
              </span>
            )}
          </Button>
        ))}
      </div>

      <h3 className="mt-5 mb-2 text-sm font-semibold text-slate-400">Elle hediye</h3>
      <div className="flex flex-wrap gap-2">
        <input className={`${inputClass} max-w-48`} value={custom.giftName} onChange={(e) => setCustom({ ...custom, giftName: e.target.value })} />
        <input type="number" min={0} className={`${inputClass} max-w-32`} value={custom.diamondCount} onChange={(e) => setCustom({ ...custom, diamondCount: Number(e.target.value) })} />
        <Button onClick={() => sendGift(custom.giftName, custom.diamondCount)}>Gönder</Button>
      </div>

      <h3 className="mt-5 mb-2 text-sm font-semibold text-slate-400">Yorum</h3>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!chat.trim()) return;
          void send({ type: "chat", nickname, text: chat });
          setChat("");
        }}
      >
        <input className={inputClass} placeholder="örn. kırmızı, mavi, selam" value={chat} onChange={(e) => setChat(e.target.value)} />
        <Button type="submit">Yaz</Button>
      </form>

      <h3 className="mt-5 mb-2 text-sm font-semibold text-slate-400">Otomatik mod</h3>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          Saniyede
          <input
            type="number"
            min={1}
            max={50}
            className={`${inputClass} w-20`}
            value={auto.eventsPerSecond}
            onChange={(e) => setAuto({ ...auto, eventsPerSecond: Math.min(Math.max(Number(e.target.value), 1), 50) })}
          />
          olay
        </label>
        {auto.enabled ? (
          <Button variant="danger" onClick={() => toggleAuto(false)}>Durdur</Button>
        ) : (
          <Button variant="primary" onClick={() => toggleAuto(true)}>Başlat</Button>
        )}
      </div>
      </fieldset>
      <ErrorText message={error} />
    </Card>
  );
}
