import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import federation from "@originjs/vite-plugin-federation";

const appDir = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(appDir, "../..");
const externalStoreVersion: string = createRequire(import.meta.url)("use-sync-external-store/package.json").version;

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, workspaceRoot, "");

  return {
    envDir: workspaceRoot,
    base: env.VITE_REMOTE_BASE || "/",
    plugins: [
      react(),
      federation({
        name: "assistant",
        filename: "remoteEntry.js",
        exposes: {
          "./App": "./src/RemoteApp.tsx",
        },
        shared: {
          react: { requiredVersion: "^18.3.1" },
          "react-dom": { requiredVersion: "^18.3.1" },
          "react-router-dom": { requiredVersion: "^6.28.0" },
          "react-redux": { requiredVersion: "^9.3.0" },
          // Compartilhar os módulos de hooks evita empacotar outro React no Chat.
          "use-sync-external-store/shim": { version: externalStoreVersion, requiredVersion: "^1.6.0" },
          "use-sync-external-store/with-selector": { version: externalStoreVersion, requiredVersion: "^1.6.0" },
          "use-sync-external-store/shim/with-selector": { version: externalStoreVersion, requiredVersion: "^1.6.0" },
        },
      }),
    ],
    server: {
      host: "0.0.0.0",
      port: 5175,
      allowedHosts: [
        "localhost",
        "hrassistant.duckdns.org",
        ".duckdns.org",
        "163.176.194.146",
      ],
      proxy: {
        "/api/assistente": {
          target: env.VITE_ASSISTENTE_API_PROXY_TARGET || `http://localhost:${env.ASSISTENTE_API_PORT || 8000}`,
          changeOrigin: true,
        },
      },
    },
    build: {
      target: "esnext",
    },
    test: {
      globals: true,
      environment: "jsdom",
      setupFiles: "./src/test-setup.ts",
      minWorkers: 2,
      maxWorkers: 2
    }
  };
});
