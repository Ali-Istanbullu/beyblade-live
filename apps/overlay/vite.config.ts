import { defineConfig } from "vite";

// Admin 5173'te (yalnızca bu bilgisayar), overlay 5174'te.
// M24a: overlay ev ağına açık; telefon http://<bilgisayarın-IP'si>:5174 ile açar.
export default defineConfig({
  server: { host: "0.0.0.0", port: 5174, strictPort: true },
  preview: { host: "0.0.0.0", port: 5174, strictPort: true },
});
