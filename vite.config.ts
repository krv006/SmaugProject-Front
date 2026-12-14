import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

export default defineConfig(({ command, mode, isPreview }) => {
  const dev = command === "serve" && !isPreview && mode !== "test";
  const base = dev
    ? loadEnv(
        mode,
        process.cwd(),
        "VITE_API_BASE_URL",
      ).VITE_API_BASE_URL?.trim()
    : undefined;
  const target =
    base && /^https?:\/\//i.test(base)
      ? base.replace(/\/+$/, "")
      : "http://127.0.0.1:8000/api/v1";
  return {
    ...(dev && {
      define: {
        "import.meta.env.VITE_API_BASE_URL": JSON.stringify("/api/v1"),
      },
      optimizeDeps: {
        include: [
          "echarts/core",
          "echarts/charts",
          "echarts/components",
          "echarts/renderers",
          "echarts-for-react/lib/core",
          "react-grid-layout/legacy",
        ],
      },
      server: {
        proxy: {
          "^/api/v1(?:/|\\?|$)": {
            target,
            changeOrigin: true,
            cookieDomainRewrite: "",
            rewrite: (path: string) => path.slice("/api/v1".length),
          },
        },
      },
    }),
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    test: {
      environment: "jsdom",
      include: ["src/**/*.test.{ts,tsx}"],
      setupFiles: ["./src/test-setup.ts"],
    },
  };
});
