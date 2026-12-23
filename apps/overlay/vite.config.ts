import { readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";

const MUSIC_DIR = fileURLToPath(new URL("./public/music", import.meta.url));
const AUDIO_EXT = /\.(mp3|ogg|m4a|wav)$/i;

/**
 * D4: overlay müzik klasöründeki dosyaları bilemez; /music/index.json listeyi o anki klasörden üretir.
 * Yeni parça eklemek için dosyayı klasöre koyup overlay sayfasını yenilemek yeterli.
 */
function musicIndex(): Plugin {
  const handler = async (_req: unknown, res: import("node:http").ServerResponse): Promise<void> => {
    const files = await readdir(MUSIC_DIR).catch(() => [] as string[]);
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify(files.filter((f) => AUDIO_EXT.test(f)).sort()));
  };
  return {
    name: "music-index",
    configureServer(server) {
      server.middlewares.use("/music/index.json", (req, res) => void handler(req, res));
    },
    configurePreviewServer(server) {
      server.middlewares.use("/music/index.json", (req, res) => void handler(req, res));
    },
  };
}

// Admin 5173'te (yalnızca bu bilgisayar), overlay 5174'te.
// M24a: overlay ev ağına açık; telefon http://<bilgisayarın-IP'si>:5174 ile açar.
export default defineConfig({
  plugins: [musicIndex()],
  server: { host: "0.0.0.0", port: 5174, strictPort: true },
  preview: { host: "0.0.0.0", port: 5174, strictPort: true },
});
