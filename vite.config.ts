import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: process.env["BASE_PATH"] ?? "/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "react",
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
            },
            { name: "supabase", test: /node_modules[\\/]@supabase[\\/]/ },
            {
              name: "phone",
              test: /node_modules[\\/](libphonenumber-js|react-phone-number-input|input-format)[\\/]/,
            },
            {
              name: "forms",
              test: /node_modules[\\/](react-hook-form|@hookform|zod)[\\/]/,
            },
            {
              name: "ui",
              test: /node_modules[\\/](radix-ui|@radix-ui|vaul|cmdk|sonner|lucide-react)[\\/]/,
            },
            { name: "vendor", test: /node_modules[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    testTimeout: 20000,
    setupFiles: ["./src/test/setup.ts"],
    include: [
      "src/**/*.test.{ts,tsx}",
      "workers/*/src/**/*.test.ts",
      "supabase/functions/**/*.test.ts",
      "scripts/**/*.test.mjs",
    ],
    css: false,
    env: {
      VITE_SUPABASE_URL: "http://127.0.0.1:54321",
      VITE_SUPABASE_ANON_KEY: "test-anon-key",
      VITE_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
      VITE_CONTACT_EMAIL: "contact@example.test",
    },
  },
});
