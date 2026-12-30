import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");
const repoRoot = resolve(rootDir, "..", "..");
const releaseDir = resolve(rootDir, "release");

const targetArg =
  process.argv.find((arg) => arg.startsWith("--target="))?.split("=")[1] ??
  "all";

if (!["chrome", "firefox", "all", "source"].includes(targetArg)) {
  throw new Error(
    `Invalid --target="${targetArg}". Expected "chrome", "firefox", "all", or "source".`,
  );
}

const pkg = JSON.parse(
  readFileSync(resolve(rootDir, "package.json"), "utf8"),
);
const version = pkg.version;

// Pure-JS IEEE CRC-32 table (compatible with Node >= 20; zlib.crc32 requires Node 22.2+)
const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC32_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toDosDateTime(date) {
  const year = Math.max(1980, date.getFullYear());
  const dosTime =
    ((date.getHours() & 0x1f) << 11) |
    ((date.getMinutes() & 0x3f) << 5) |
    ((Math.floor(date.getSeconds() / 2)) & 0x1f);
  const dosDate =
    (((year - 1980) & 0x7f) << 9) |
    (((date.getMonth() + 1) & 0x0f) << 5) |
    (date.getDate() & 0x1f);
  return { dosTime: dosTime >>> 0, dosDate: dosDate >>> 0 };
}

function collectFiles(baseDir, currentDir = baseDir, skipDirNames = null) {
  const results = [];
  for (const entry of readdirSync(currentDir, { withFileTypes: true })) {
    const absPath = join(currentDir, entry.name);
    if (entry.isDirectory()) {
      if (skipDirNames && skipDirNames.has(entry.name)) continue;
      results.push(...collectFiles(baseDir, absPath, skipDirNames));
    } else if (entry.isFile()) {
      const relPosix = relative(baseDir, absPath).split(sep).join("/");
      results.push({ absPath, relPosix });
    }
  }
  return results;
}

function writeZipEntries(entries, outPath) {
  const sorted = [...entries].sort((a, b) =>
    a.relPosix < b.relPosix ? -1 : a.relPosix > b.relPosix ? 1 : 0,
  );

  const localChunks = [];
  const centralChunks = [];
  let localOffset = 0;

  const versionMadeBy = (3 << 8) | 20; // Unix + PKZIP 2.0
  const versionNeeded = 20; // 2.0
  const utf8Flag = 0x0800;
  const externalAttrs = (0o100644 << 16) >>> 0;

  for (const { relPosix, raw, mtime } of sorted) {
    const checksum = crc32(raw);
    const { dosTime, dosDate } = toDosDateTime(mtime);
    const nameBuf = Buffer.from(relPosix, "utf8");

    const deflated = deflateRawSync(raw);
    const useDeflate = deflated.length < raw.length;
    const method = useDeflate ? 8 : 0;
    const payload = useDeflate ? deflated : raw;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(versionNeeded, 4);
    localHeader.writeUInt16LE(utf8Flag, 6);
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(payload.length >>> 0, 18);
    localHeader.writeUInt32LE(raw.length >>> 0, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localChunks.push(localHeader, nameBuf, payload);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(versionMadeBy, 4);
    centralHeader.writeUInt16LE(versionNeeded, 6);
    centralHeader.writeUInt16LE(utf8Flag, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(payload.length >>> 0, 20);
    centralHeader.writeUInt32LE(raw.length >>> 0, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // extra length
    centralHeader.writeUInt16LE(0, 32); // comment length
    centralHeader.writeUInt16LE(0, 34); // disk number start
    centralHeader.writeUInt16LE(0, 36); // internal attrs
    centralHeader.writeUInt32LE(externalAttrs, 38);
    centralHeader.writeUInt32LE(localOffset >>> 0, 42);

    centralChunks.push(centralHeader, nameBuf);
    localOffset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDirBuf = Buffer.concat(centralChunks);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4); // disk number
  eocd.writeUInt16LE(0, 6); // disk with central dir
  eocd.writeUInt16LE(sorted.length, 8);
  eocd.writeUInt16LE(sorted.length, 10);
  eocd.writeUInt32LE(centralDirBuf.length >>> 0, 12);
  eocd.writeUInt32LE(localOffset >>> 0, 16);
  eocd.writeUInt16LE(0, 20); // comment length

  const zipBuf = Buffer.concat([...localChunks, centralDirBuf, eocd]);
  writeFileSync(outPath, zipBuf);
  return { fileCount: sorted.length, byteSize: zipBuf.length };
}

function writeZipArchive(inputDir, outPath) {
  const entries = collectFiles(inputDir).map(({ absPath, relPosix }) => ({
    relPosix,
    raw: readFileSync(absPath),
    mtime: statSync(absPath).mtime,
  }));
  return writeZipEntries(entries, outPath);
}

function packSourceArchive() {
  const outFile = resolve(releaseDir, `compdle-firefox-source-v${version}.zip`);
  const skipDirs = new Set([
    "node_modules",
    "dist",
    "dist-firefox",
    "release",
    ".turbo",
    ".git",
    "coverage",
  ]);
  const copyRootFiles = [
    "pnpm-lock.yaml",
    "tsconfig.base.json",
    "turbo.json",
  ];
  const fullWorkspaceDirs = ["packages/games", "apps/extension"];
  const sharedAllowlistFiles = [
    "packages/shared/tsconfig.json",
    "packages/shared/theme.css",
    "packages/shared/src/locale.ts",
    "packages/shared/src/theme.ts",
    "packages/shared/src/ui.ts",
  ];

  const entries = [];
  const now = new Date();

  const rootPkg = JSON.parse(
    readFileSync(resolve(repoRoot, "package.json"), "utf8"),
  );
  const sanitizedRootPkg = {
    name: "compdle-extension",
    private: true,
    description:
      "Open-source browser extension for Compdle (Chrome, Edge, Brave, Firefox) and daily puzzle score parsers.",
    license: rootPkg.license ?? "MIT",
    packageManager: rootPkg.packageManager,
    engines: rootPkg.engines,
    scripts: {
      build: "turbo build",
      typecheck: "turbo typecheck",
      test: "turbo test",
    },
    devDependencies: rootPkg.devDependencies,
  };
  entries.push({
    relPosix: "package.json",
    raw: Buffer.from(`${JSON.stringify(sanitizedRootPkg, null, 2)}\n`, "utf8"),
    mtime: now,
  });

  entries.push({
    relPosix: "pnpm-workspace.yaml",
    raw: Buffer.from(
      [
        "packages:",
        '  - "apps/extension"',
        '  - "packages/games"',
        '  - "packages/shared"',
        "",
        "allowBuilds:",
        "  esbuild: true",
        "",
      ].join("\n"),
      "utf8",
    ),
    mtime: now,
  });

  for (const fileName of copyRootFiles) {
    const absPath = resolve(repoRoot, fileName);
    if (!existsSync(absPath)) {
      throw new Error(`Missing required root file for source archive: ${fileName}`);
    }
    entries.push({
      relPosix: fileName,
      raw: readFileSync(absPath),
      mtime: statSync(absPath).mtime,
    });
  }

  for (const relDir of fullWorkspaceDirs) {
    const absDir = resolve(repoRoot, relDir);
    if (!existsSync(absDir)) {
      throw new Error(`Missing required workspace directory for source archive: ${relDir}`);
    }
    for (const { absPath, relPosix } of collectFiles(repoRoot, absDir, skipDirs)) {
      entries.push({
        relPosix,
        raw: readFileSync(absPath),
        mtime: statSync(absPath).mtime,
      });
    }
  }

  const sharedPkg = JSON.parse(
    readFileSync(resolve(repoRoot, "packages/shared/package.json"), "utf8"),
  );
  const trimmedSharedPkg = {
    name: sharedPkg.name,
    version: sharedPkg.version,
    private: true,
    type: "module",
    main: "./dist/index.js",
    types: "./dist/index.d.ts",
    exports: sharedPkg.exports,
    scripts: sharedPkg.scripts,
    devDependencies: sharedPkg.devDependencies,
  };
  entries.push({
    relPosix: "packages/shared/package.json",
    raw: Buffer.from(`${JSON.stringify(trimmedSharedPkg, null, 2)}\n`, "utf8"),
    mtime: now,
  });
  entries.push({
    relPosix: "packages/shared/src/index.ts",
    raw: Buffer.from(
      [
        'export * from "./locale.js";',
        'export * from "./theme.js";',
        'export * from "./ui.js";',
        "",
      ].join("\n"),
      "utf8",
    ),
    mtime: now,
  });
  for (const relPosix of sharedAllowlistFiles) {
    const absPath = resolve(repoRoot, relPosix);
    if (!existsSync(absPath)) {
      throw new Error(`Missing required shared file for source archive: ${relPosix}`);
    }
    entries.push({
      relPosix,
      raw: readFileSync(absPath),
      mtime: statSync(absPath).mtime,
    });
  }

  const buildInstructions = [
    "# Compdle Firefox Extension: Source Build Instructions",
    "",
    "This archive contains only the minimal workspace files required to build",
    "`@compdle/extension` for Firefox (including `@compdle/games` and `@compdle/shared`).",
    "",
    "## Environment",
    "- Node.js >= 20 (built with Node.js 22.14.0)",
    "- pnpm 12.21.0",
    "",
    "## Build Steps",
    "Run from the root of this extracted archive:",
    "",
    "1. `pnpm install --no-frozen-lockfile`",
    "2. `pnpm --filter @compdle/games build`",
    "3. `pnpm --filter @compdle/shared build`",
    "4. `pnpm --filter @compdle/extension pack:firefox`",
    "",
    "## Output",
    "- Unpacked extension: `apps/extension/dist-firefox/`",
    `- Packaged archive: \`apps/extension/release/compdle-firefox-v${version}.zip\``,
    "",
  ].join("\n");

  entries.push({
    relPosix: "BUILD_FIREFOX.md",
    raw: Buffer.from(buildInstructions, "utf8"),
    mtime: now,
  });

  const { fileCount, byteSize } = writeZipEntries(entries, outFile);
  console.log(
    `Packed @compdle/extension (source) -> ${relative(rootDir, outFile).split(sep).join("/")} (${fileCount} files, ${byteSize.toLocaleString("en-US")} bytes)`,
  );
}

const TARGETS = {
  chrome: {
    inputDir: resolve(rootDir, "dist"),
    outFile: resolve(releaseDir, `compdle-chrome-v${version}.zip`),
    buildHint: "pnpm --filter @compdle/extension build:chrome",
  },
  firefox: {
    inputDir: resolve(rootDir, "dist-firefox"),
    outFile: resolve(releaseDir, `compdle-firefox-v${version}.zip`),
    buildHint: "pnpm --filter @compdle/extension build:firefox",
  },
};

mkdirSync(releaseDir, { recursive: true });

if (targetArg === "source") {
  packSourceArchive();
} else {
  const selectedTargets =
    targetArg === "all" ? ["chrome", "firefox"] : [targetArg];

  for (const name of selectedTargets) {
    const { inputDir, outFile, buildHint } = TARGETS[name];
    if (!existsSync(inputDir) || !existsSync(resolve(inputDir, "manifest.json"))) {
      throw new Error(
        `Missing ${name} build in "${inputDir}". Run \`${buildHint}\` first.`,
      );
    }
    const { fileCount, byteSize } = writeZipArchive(inputDir, outFile);
    console.log(
      `Packed @compdle/extension (${name}) -> ${relative(rootDir, outFile).split(sep).join("/")} (${fileCount} files, ${byteSize.toLocaleString("en-US")} bytes)`,
    );
  }
}
