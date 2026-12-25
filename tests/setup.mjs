// Lets node --test load the app's TypeScript with its "@/..." imports.
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
registerHooks({
  resolve(specifier, context, next) {
    if (!specifier.startsWith("@/")) return next(specifier, context);
    const base = new URL(specifier.slice(2), root).href;
    const found = [".ts", ".tsx", "/index.ts"].map((e) => base + e).find((u) => existsSync(fileURLToPath(u)));
    return next(found || base, context);
  },
});
