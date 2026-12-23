import { useEffect, useRef, useState } from "react";
import {
  ANNOUNCEMENT_MAX_COUNT,
  ANNOUNCEMENT_MAX_LEN,
  ROTATE_MIN_SEC,
  type AnnouncementMessage,
  type AnnouncementStyle,
  type PresentationSettings,
} from "@beyblade/shared";
import { api } from "../api.js";
import { Button, Card, ErrorText, inputClass } from "./ui.js";

const STYLE_LABEL: Record<AnnouncementStyle, string> = { ticker: "Kayan şerit", banner: "Ortada afiş" };
const VOLUME_SAVE_DELAY_MS = 300;
/** inputClass tam genişlik verir; aynı satırda yan yana dursunlar diye genişliği burada belirlenir. */
const fieldClass = inputClass.replace("w-full", "");

/** D1–D4: duyurular, döngü ve müzik. Oyun kurallarını değiştirmez. */
export function PresentationPanel() {
  const [saved, setSaved] = useState<PresentationSettings | null>(null);
  const [draft, setDraft] = useState<PresentationSettings | null>(null);
  const [quick, setQuick] = useState<AnnouncementMessage>({ text: "", style: "banner" });
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const volumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    api.getPresentation().then(
      (p) => {
        setSaved(p);
        setDraft(p);
      },
      (e: Error) => setError(e.message),
    );
  }, []);

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setError(null);
    setInfo(null);
    try {
      await fn();
      if (ok) setInfo(ok);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  // Müzik değişikliği listeyi beklemeden hemen kaydedilir; kaydedilmemiş liste düzenlemesine dokunmaz.
  const saveMusic = (music: PresentationSettings["music"], delay = 0) => {
    if (!saved || !draft) return;
    setDraft({ ...draft, music });
    if (volumeTimer.current) clearTimeout(volumeTimer.current);
    volumeTimer.current = setTimeout(() => {
      void run(async () => setSaved(await api.savePresentation({ ...saved, music })));
    }, delay);
  };

  if (!draft || !saved) {
    return (
      <Card title="Yayın: duyurular ve müzik">
        <p className="text-sm text-slate-400">Yükleniyor…</p>
        <ErrorText message={error} />
      </Card>
    );
  }

  const listDirty = JSON.stringify([draft.messages, draft.rotateEnabled, draft.rotateSec]) !==
    JSON.stringify([saved.messages, saved.rotateEnabled, saved.rotateSec]);

  const setMessage = (i: number, patch: Partial<AnnouncementMessage>) =>
    setDraft({ ...draft, messages: draft.messages.map((m, j) => (j === i ? { ...m, ...patch } : m)) });

  return (
    <Card title="Yayın: duyurular ve müzik">
      <h3 className="mb-2 text-sm font-semibold text-slate-400">Şimdi göster</h3>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!quick.text.trim()) return;
          void run(async () => {
            await api.announce(quick);
            setQuick({ ...quick, text: "" });
          }, "Gönderildi");
        }}
      >
        <input
          className={`${fieldClass} min-w-0 flex-1`}
          maxLength={ANNOUNCEMENT_MAX_LEN}
          placeholder="örn. 5 dakika sonra büyük final!"
          value={quick.text}
          onChange={(e) => setQuick({ ...quick, text: e.target.value })}
        />
        <StyleSelect value={quick.style} onChange={(style) => setQuick({ ...quick, style })} />
        <Button type="submit" variant="primary">Göster</Button>
      </form>

      <div className="mt-5 mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-400">Sırayla dönen duyurular</h3>
        <div className="flex items-center gap-3 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={draft.rotateEnabled} onChange={(e) => setDraft({ ...draft, rotateEnabled: e.target.checked })} />
            Döngü açık
          </label>
          <label className="flex items-center gap-2">
            her
            <input
              type="number"
              min={ROTATE_MIN_SEC}
              className={`${fieldClass} w-20`}
              value={draft.rotateSec}
              onChange={(e) => setDraft({ ...draft, rotateSec: Number(e.target.value) })}
            />
            sn
          </label>
        </div>
      </div>
      <ul className="flex flex-col gap-2">
        {draft.messages.map((m, i) => (
          <li key={i} className="flex gap-2">
            <input
              className={`${fieldClass} min-w-0 flex-1`}
              maxLength={ANNOUNCEMENT_MAX_LEN}
              value={m.text}
              onChange={(e) => setMessage(i, { text: e.target.value })}
            />
            <StyleSelect value={m.style} onChange={(style) => setMessage(i, { style })} />
            <Button type="button" disabled={!m.text.trim()} onClick={() => void run(() => api.announce(m), "Gönderildi")}>
              Şimdi
            </Button>
            <Button type="button" variant="danger" onClick={() => setDraft({ ...draft, messages: draft.messages.filter((_, j) => j !== i) })}>
              Sil
            </Button>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={draft.messages.length >= ANNOUNCEMENT_MAX_COUNT}
          onClick={() => setDraft({ ...draft, messages: [...draft.messages, { text: "", style: "ticker" }] })}
        >
          + Duyuru ekle
        </Button>
        <Button
          type="button"
          variant="primary"
          disabled={!listDirty}
          onClick={() => void run(async () => setSaved(await api.savePresentation({ ...draft, music: saved.music })), "Liste kaydedildi")}
        >
          Listeyi kaydet
        </Button>
        {listDirty && (
          <Button type="button" onClick={() => setDraft({ ...saved, music: draft.music })}>Geri al</Button>
        )}
      </div>

      <h3 className="mt-6 mb-2 text-sm font-semibold text-slate-400">Müzik</h3>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={draft.music.enabled} onChange={(e) => saveMusic({ ...draft.music, enabled: e.target.checked })} />
          Overlay müzik çalsın
        </label>
        <label className="flex flex-1 items-center gap-2">
          Ses
          <input
            type="range"
            min={0}
            max={100}
            className="flex-1"
            value={draft.music.volume}
            onChange={(e) => saveMusic({ ...draft.music, volume: Number(e.target.value) }, VOLUME_SAVE_DELAY_MS)}
          />
          <span className="w-10 text-right tabular-nums">{draft.music.volume}</span>
        </label>
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Dosyalar: <code>apps/overlay/public/music</code> (yalnızca telifsiz parçalar). Telefonda overlay'e bir kez dokununca çalmaya başlar.
      </p>

      {info && !error && <p className="mt-3 text-sm text-emerald-400">{info}</p>}
      <ErrorText message={error} />
    </Card>
  );
}

function StyleSelect({ value, onChange }: { value: AnnouncementStyle; onChange: (style: AnnouncementStyle) => void }) {
  return (
    <select className={`${fieldClass} w-40 shrink-0`} value={value} onChange={(e) => onChange(e.target.value as AnnouncementStyle)}>
      {(Object.keys(STYLE_LABEL) as AnnouncementStyle[]).map((s) => (
        <option key={s} value={s}>{STYLE_LABEL[s]}</option>
      ))}
    </select>
  );
}
