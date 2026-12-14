// Vite config: builds the React site into /dist.
// Everything in /public (favicon, PDFs, CNAME) is copied into /dist as-is,
// so paths like "assets/publications/x.pdf" keep working.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
});
