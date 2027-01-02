// @ts-check
import react from "@astrojs/react";
import { defineConfig } from "astro/config";
import { staticHeaders } from "../../../security/headers.ts";
import { LISTEN } from "../../../site/sites.ts";

export default defineConfig({
  integrations: [react()],
  site: LISTEN.href,
  trailingSlash: "never",
  build: { inlineStylesheets: "never" },
  vite: {
    build: { assetsInlineLimit: 0 },
    server: {
      proxy: { "/api/": "http://127.0.0.1:8080" },
    },
  },
  server: ({ command }) => ({
    headers:
      command === "preview"
        ? Object.fromEntries(
            staticHeaders("listen").map(({ key, value }) => [key, value]),
          )
        : {},
  }),
});
