/** Native Node test entry; isolated generated bundle is always removed. */
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { build } from "esbuild";

const web = fileURLToPath(new URL("../", import.meta.url));
const temporary = await mkdtemp(path.join(tmpdir(), "comfy-studio-tests-"));
try {
    const files = (await readdir(path.join(web, "tests"))).filter((name) => name.endsWith(".test.ts")).sort();
    if (!files.length) throw new Error("No test sources found");
    const outfile = path.join(temporary, "suite.mjs");
    await build({ stdin: { contents: files.map((name) => `import ${JSON.stringify(path.join(web, "tests", name))};`).join("\n"), resolveDir: web }, bundle: true, define: { "import.meta.env": "{}", __APP_VERSION__: JSON.stringify("test") }, platform: "node", format: "esm", tsconfig: path.join(web, "tsconfig.json"), banner: { js: 'import { createRequire as createNodeRequire } from "node:module"; const require = createNodeRequire(import.meta.url);' }, outfile, logLevel: "warning" });
    const result = spawnSync(process.execPath, ["--test", outfile], { cwd: web, stdio: "inherit", windowsHide: true });
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
} finally { await rm(temporary, { recursive: true, force: true }); }
