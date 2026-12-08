import { useEffect, useState } from "react";
import type { GameConfig } from "@beyblade/shared";
import { api } from "../api.js";
import { Button, Card, ErrorText, inputClass } from "./ui.js";

type NumericKey = Exclude<keyof GameConfig, "autoStartNextRound" | "giftOverrides">;

/** G12: admin panelinden yönetilen değerler, Türkçe açıklamalarıyla. */
const FIELDS: { key: NumericKey; label: string; help: string; step?: number }[] = [
  { key: "baseGain", label: "Taban artış", help: "Hız artışı = taban × elmas × adet", step: 0.01 },
  { key: "perGiftCap", label: "Hediye başına üst sınır", help: "Tek hediyenin verebileceği en fazla hız" },
  { key: "decayPerSecond", label: "Saniyede düşüş", help: "Hız her saniye bu kadar azalır", step: 0.1 },
  { key: "commentSpeedGain", label: "Yorum hız katkısı", help: "Takımı olan birinin geçerli yorumu", step: 0.1 },
  { key: "commentCooldownMs", label: "Yorum bekleme (ms)", help: "Aynı kişinin yorumu bu süreden önce tekrar sayılmaz", step: 500 },
  { key: "roundDurationSec", label: "Tur süresi (sn)", help: "En az 10 saniye" },
];

export function ConfigPanel() {
  const [saved, setSaved] = useState<GameConfig | null>(null);
  const [draft, setDraft] = useState<GameConfig | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () =>
    api
      .getConfig()
      .then((c) => {
        setSaved(c);
        setDraft(c);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));

  useEffect(() => {
    void load();
  }, []);

  if (!draft || !saved) {
    return (
      <Card title="Ayarlar" right={<Button onClick={load}>Yeniden dene</Button>}>
        <p className="text-sm text-slate-400">Ayarlar yükleniyor…</p>
        <ErrorText message={error} />
      </Card>
    );
  }

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  const save = async () => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const result = await api.saveConfig(draft);
      setSaved(result);
      setDraft(result);
      setInfo("Kaydedildi. Değişiklik hemen geçerli.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title="Ayarlar"
      right={
        <div className="flex gap-2">
          <Button disabled={!dirty || busy} onClick={() => setDraft(saved)}>
            Geri al
          </Button>
          <Button variant="primary" disabled={!dirty || busy} onClick={save}>
            Kaydet
          </Button>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <label key={f.key} className="block">
            <span className="text-sm font-semibold">{f.label}</span>
            <input
              type="number"
              min={0}
              step={f.step ?? 1}
              className={`${inputClass} mt-1`}
              value={Number.isFinite(draft[f.key]) ? draft[f.key] : ""}
              onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value === "" ? Number.NaN : Number(e.target.value) })}
            />
            <span className="mt-1 block text-xs text-slate-500">{f.help}</span>
          </label>
        ))}
        <label className="flex items-center gap-3 sm:col-span-2">
          <input
            type="checkbox"
            className="h-5 w-5 accent-emerald-500"
            checked={draft.autoStartNextRound}
            onChange={(e) => setDraft({ ...draft, autoStartNextRound: e.target.checked })}
          />
          <span className="text-sm font-semibold">Tur bitince 20 sn sonra yeni tur otomatik başlasın</span>
        </label>
      </div>
      {info && <p className="mt-3 text-sm text-emerald-400">{info}</p>}
      <ErrorText message={error} />
    </Card>
  );
}
