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
    plugins: [
      react(),
      federation({
        name: "shell",
        remotes: {
          institutional: env.VITE_INSTITUTIONAL_REMOTE_URL || "http://localhost:4176/assets/remoteEntry.js",
          admin: env.VITE_ADMIN_REMOTE_URL || "http://localhost:4174/assets/remoteEntry.js",
          assistant: env.VITE_ASSISTENTE_REMOTE_URL || "http://localhost:4175/assets/remoteEntry.js"
        },
        shared: {
          react: { requiredVersion: "^18.3.1" },
          "react-dom": { requiredVersion: "^18.3.1" },
          "react-router-dom": { requiredVersion: "^6.28.0" },
          "react-redux": { requiredVersion: "^9.3.0" },
          // Os adaptadores CommonJS devem usar os hooks providos pela shell.
          "use-sync-external-store/shim": { version: externalStoreVersion, requiredVersion: "^1.6.0" },
          "use-sync-external-store/with-selector": { version: externalStoreVersion, requiredVersion: "^1.6.0" },
          "use-sync-external-store/shim/with-selector": { version: externalStoreVersion, requiredVersion: "^1.6.0" }
        }
      })
    ],
      server: {
      host: "0.0.0.0",
      port: 5173,
      proxy: {
        "/_app": {
          target: "http://localhost:4176",
          changeOrigin: true
        },
        "/identidade-visual": {
          target: "http://localhost:6006",
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/identidade-visual/, "")
        },
        "/api/admin": {
          target: env.VITE_ADMIN_API_PROXY_TARGET || `http://localhost:${env.ADMIN_API_PORT || 3333}`,
          changeOrigin: true
        },
        "/api/assistente": {
          target: env.VITE_ASSISTENTE_API_PROXY_TARGET || `http://localhost:${env.ASSISTENTE_API_PORT || 8000}`,
          changeOrigin: true
        }
      }
    },
    optimizeDeps: {
      include: ["use-sync-external-store/shim", "use-sync-external-store/with-selector", "use-sync-external-store/shim/with-selector"],
    },
    build: {
      target: "esnext"
    },
    test: {
      globals: true,
      environment: "jsdom",
      setupFiles: "./src/test-setup.ts"
    }
  };
});
