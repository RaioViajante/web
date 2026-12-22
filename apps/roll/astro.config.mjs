// @ts-check
import { defineConfig } from "astro/config";
import { staticHeaders } from "../../security/headers.ts";
import { ROLL } from "../../site/sites.ts";

export default defineConfig({
  server: ({ command }) => ({
    headers:
      command === "preview"
        ? Object.fromEntries(
            staticHeaders("roll").map(({ key, value }) => [key, value]),
          )
        : {},
  }),
  // Keeps the space between a word and a link on the next line.
  compressHTML: false,
  // The CSP allows no inline style or script, so nothing may be inlined.
  build: { inlineStylesheets: "never" },
  vite: { build: { assetsInlineLimit: 0 } },
  site: ROLL.href,
  trailingSlash: "always",
});
