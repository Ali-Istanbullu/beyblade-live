import { defineConfig } from "vite";

// Admin 5173'te çalışacak; overlay 5174'te. OBS / LIVE Studio tarayıcı kaynağı bu adresi açar.
export default defineConfig({
  server: { host: "127.0.0.1", port: 5174, strictPort: true },
  preview: { host: "127.0.0.1", port: 5174, strictPort: true },
});
