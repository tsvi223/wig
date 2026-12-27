import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// The app is deployed as a GitHub Pages project site at https://<user>.github.io/wig/.
// If the repository is renamed, update `base` to match (e.g. "/new-name/").
export default defineConfig({
  base: "/wig/",
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom", "react-router-dom"],
          icons: ["lucide-react"],
        },
      },
    },
  },
});
