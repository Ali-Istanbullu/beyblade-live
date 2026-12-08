import { OVERLAY_URL } from "../api.js";

const W = 1080;
const H = 1920;
const PREVIEW_W = 300;

/** A3: overlay'in canlı küçük önizlemesi; gerçek overlay sayfasını küçülterek gösterir. */
export function OverlayPreview() {
  const scale = PREVIEW_W / W;
  return (
    <div className="sticky top-6">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-semibold">Overlay önizleme</span>
        <a className="text-sky-400 hover:underline" href={OVERLAY_URL} target="_blank" rel="noreferrer">
          Tam ekran aç
        </a>
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-800" style={{ width: PREVIEW_W, height: H * scale }}>
        <iframe
          title="overlay"
          src={OVERLAY_URL}
          style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: "0 0", border: 0 }}
        />
      </div>
      <p className="mt-2 text-xs text-slate-500">Overlay çalışmıyorsa: npm run dev -w @beyblade/overlay</p>
    </div>
  );
}
