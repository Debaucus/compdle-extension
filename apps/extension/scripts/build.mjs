import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");
const chromeDistDir = resolve(rootDir, "dist");
const firefoxDistDir = resolve(rootDir, "dist-firefox");

const isWatch = process.argv.includes("--watch");
const targetArg =
  process.argv.find((arg) => arg.startsWith("--target="))?.split("=")[1] ??
  "all";

if (!["chrome", "firefox", "all"].includes(targetArg)) {
  throw new Error(
    `Invalid --target="${targetArg}". Expected "chrome", "firefox", or "all".`,
  );
}

const primaryOutDir =
  targetArg === "firefox" ? firefoxDistDir : chromeDistDir;

function toFirefoxManifest(baseManifest) {
  const { background: _bg, ...rest } = baseManifest;
  return {
    ...rest,
    background: {
      scripts: ["background.js"],
      type: "module",
    },
    browser_specific_settings: {
      gecko: {
        id: "extension@compdle.com",
        strict_min_version: "140.0",
        data_collection_permissions: {
          required: ["authenticationInfo", "websiteContent"],
        },
      },
    },
  };
}

function writeFirefoxManifest(outDir) {
  const manifestPath = resolve(outDir, "manifest.json");
  const baseManifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const firefoxManifest = toFirefoxManifest(baseManifest);
  writeFileSync(
    manifestPath,
    `${JSON.stringify(firefoxManifest, null, 2)}\n`,
    "utf8",
  );
}

rmSync(primaryOutDir, { recursive: true, force: true });
if (targetArg === "all") {
  rmSync(firefoxDistDir, { recursive: true, force: true });
}

// 1. Build popup HTML + React UI + copy public/ (manifest.json, icons)
await build({
  root: rootDir,
  base: "./",
  plugins: [react(), tailwindcss()],
  build: {
    outDir: primaryOutDir,
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup: resolve(rootDir, "popup.html"),
      },
    },
    ...(isWatch ? { watch: {} } : {}),
  },
});

// 2. Build MV3 background script as a self-contained ES module
await build({
  root: rootDir,
  publicDir: false,
  build: {
    outDir: primaryOutDir,
    emptyOutDir: false,
    lib: {
      entry: resolve(rootDir, "src/background/index.ts"),
      formats: ["es"],
      fileName: () => "background.js",
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});

// 3. Build content scripts as self-contained IIFE bundles (no module imports)
const contentEntries = [
  {
    name: "compdleBridge",
    entry: resolve(rootDir, "src/content/compdle-bridge.ts"),
    outFile: "content/compdle-bridge.js",
  },
  {
    name: "gameHook",
    entry: resolve(rootDir, "src/content/game-hook.ts"),
    outFile: "content/game-hook.js",
  },
  {
    name: "gameBridge",
    entry: resolve(rootDir, "src/content/game-bridge.ts"),
    outFile: "content/game-bridge.js",
  },
];

for (const item of contentEntries) {
  await build({
    root: rootDir,
    publicDir: false,
    build: {
      outDir: primaryOutDir,
      emptyOutDir: false,
      lib: {
        entry: item.entry,
        name: item.name,
        formats: ["iife"],
        fileName: () => item.outFile,
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
  });
}

if (targetArg === "firefox") {
  writeFirefoxManifest(firefoxDistDir);
  console.log("Built @compdle/extension (Firefox) -> dist-firefox/");
} else if (targetArg === "all") {
  cpSync(chromeDistDir, firefoxDistDir, { recursive: true });
  writeFirefoxManifest(firefoxDistDir);
  console.log("Built @compdle/extension (Chrome -> dist/, Firefox -> dist-firefox/)");
} else {
  console.log("Built @compdle/extension (Chrome) -> dist/");
}
