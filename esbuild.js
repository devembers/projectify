const { readFile } = require("node:fs/promises");
const esbuild = require("esbuild");
const postcss = require("postcss");
const tailwindcss = require("@tailwindcss/postcss");

const production = process.argv.includes("--production");
const watch = process.argv.includes("--watch");

// The webview must run in the Chromium of the oldest VS Code in `engines` (1.85, Electron 25).
const webviewTarget = "chrome114";

// Compile Tailwind while bundling, so the webview loads one static stylesheet.
const tailwindPlugin = {
  name: "tailwind",
  setup(build) {
    const processor = postcss([tailwindcss({ optimize: production })]);
    build.onLoad({ filter: /[\\/]styles[\\/]index\.css$/ }, async ({ path }) => {
      const result = await processor.process(await readFile(path, "utf8"), { from: path });
      const files = (type, key) =>
        result.messages.filter((message) => message.type === type).map((message) => message[key]);
      return {
        contents: result.css,
        loader: "css",
        watchFiles: [path, ...files("dependency", "file")],
        watchDirs: files("dir-dependency", "dir"),
      };
    });
  },
};

async function main() {
  // Extension host build (Node.js / CommonJS)
  const extCtx = await esbuild.context({
    entryPoints: ["src/extension.ts"],
    bundle: true,
    format: "cjs",
    minify: production,
    sourcemap: !production,
    sourcesContent: false,
    platform: "node",
    outfile: "dist/extension.js",
    external: ["vscode"],
    logLevel: "info",
    plugins: [
      {
        name: "watch-plugin",
        setup(build) {
          build.onEnd((result) => {
            if (result.errors.length === 0) {
              console.log("[esbuild] Extension build finished");
            }
          });
        },
      },
    ],
  });

  // Webview build (browser / IIFE)
  const webviewCtx = await esbuild.context({
    entryPoints: ["src/webview/index.tsx"],
    bundle: true,
    format: "iife",
    minify: production,
    sourcemap: !production,
    sourcesContent: false,
    platform: "browser",
    target: webviewTarget,
    outfile: "dist/webview.js",
    jsx: "automatic",
    assetNames: "[name]",
    loader: { ".ttf": "file", ".svg": "dataurl" },
    logLevel: "info",
    plugins: [
      tailwindPlugin,
      {
        name: "watch-plugin",
        setup(build) {
          build.onEnd((result) => {
            if (result.errors.length === 0) {
              console.log("[esbuild] Webview build finished");
            }
          });
        },
      },
    ],
  });

  if (watch) {
    await Promise.all([extCtx.watch(), webviewCtx.watch()]);
    console.log("[esbuild] Watching for changes...");
  } else {
    await Promise.all([extCtx.rebuild(), webviewCtx.rebuild()]);
    await Promise.all([extCtx.dispose(), webviewCtx.dispose()]);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
