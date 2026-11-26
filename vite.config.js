import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
  server: {
    proxy: {
      // The backend sends no CORS headers, so the browser can't call it directly.
      "/api": {
        target: "https://api.alroqi.sa",
        changeOrigin: true,
        configure: (proxy) => {
          // Tokens travel only in the Authorization header and the refresh body,
          // so the browser's cookies are not forwarded to the backend.
          proxy.on("proxyReq", (proxyReq) => {
            proxyReq.removeHeader("cookie");
            proxyReq.removeHeader("origin");
          });
        },
      },
    },
  },
});
