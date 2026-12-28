import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { levelsToRoot } from "./package-directory.ts";

/**
 * The page background token, for `theme-color` and the web manifest. Read from
 * the app's directory, on the server only: at build time, and per request on
 * Root and Dump. Keep both paths literal (package-directory.ts).
 */
let color: Promise<string> | undefined;
export function themeColor() {
  color ??= readFile(
    levelsToRoot() === 2
      ? resolve(process.cwd(), "../../packages/design/styles/tokens.css")
      : resolve(process.cwd(), "../../../packages/design/styles/tokens.css"),
    "utf8",
  ).then((css) => {
    const value = css.match(/--bg:\s*([^;]+);/)?.[1]?.trim();
    if (!value) throw new Error("Missing --bg token");
    return value;
  });
  return color;
}
