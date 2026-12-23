import { ConfigPanel } from "./components/ConfigPanel.js";
import { OverlayPreview } from "./components/OverlayPreview.js";
import { PresentationPanel } from "./components/PresentationPanel.js";
import { RoundPanel } from "./components/RoundPanel.js";
import { SimulatorPanel } from "./components/SimulatorPanel.js";
import { useGameSocket } from "./useGameSocket.js";

/** A2: tek sayfa — Tur, Ayarlar, Simülatör alt alta; sağda overlay önizlemesi (A3). */
export function App() {
  const { connected, state, leaderboard, config } = useGameSocket();
  return (
    <div className="mx-auto max-w-6xl p-6">
      <h1 className="mb-6 text-2xl font-black tracking-wide">
        Beyblade Live <span className="text-slate-500">· Admin</span>
      </h1>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <main className="flex flex-1 flex-col gap-6">
          <RoundPanel state={state} leaderboard={leaderboard} connected={connected} />
          <PresentationPanel />
          <ConfigPanel />
          <SimulatorPanel config={config} />
        </main>
        <aside className="shrink-0">
          <OverlayPreview />
        </aside>
      </div>
    </div>
  );
}
