// Smoke test for the production build.
//
// Calls the built Cloudflare worker entry (.output/server/index.mjs) directly, the
// way the platform does, and fails if the worker itself is broken. This exists
// because a change that only breaks the deployed worker (for example reading a
// binding that is undefined at runtime) still passes lint, unit tests and the
// build, and then returns "This page didn't load" for every visitor.
//
// Usage (after `bun run build`):  node scripts/smoke-worker.mjs [project-dir]
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const projectDir = path.resolve(process.argv[2] ?? process.cwd());
const entry = path.join(projectDir, ".output/server/index.mjs");
const CRASH_TITLE = "This page didn't load";

// Pages that need no database: they must render successfully.
const MUST_RENDER = ["/contact", "/about", "/services", "/cart", "/privacy", "/terms", "/cookies"];
// Pages that read from Supabase. CI has no service-role key, so these may return an
// application-level error, but the worker itself must not crash.
const MUST_NOT_CRASH = ["/", "/shop"];

if (!fs.existsSync(entry)) {
  console.error(`Build output not found at ${entry}. Run \`bun run build\` first.`);
  process.exit(2);
}

// Worker-style bindings: the committed .env holds only publishable values.
const env = {};
const envFile = path.join(projectDir, ".env");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (m) env[m[1]] = m[2];
  }
}
// Static assets are served by the platform, not the worker; every lookup 404s here.
env.ASSETS = { fetch: async () => new Response("not found", { status: 404 }) };
const ctx = { waitUntil() {}, passThroughOnException() {} };

const mod = await import(pathToFileURL(entry).href);
const worker = mod.default ?? mod;
if (typeof worker.fetch !== "function") {
  console.error("FAIL: built worker does not export fetch()");
  process.exit(1);
}

async function request(route) {
  const res = await Promise.race([
    worker.fetch(new Request(`https://www.ngaratech.co.ke${route}`), env, ctx),
    new Promise((_, reject) => setTimeout(() => reject(new Error("timed out after 30s")), 30_000)),
  ]);
  const body = await res.text();
  const title = (body.match(/<title>([^<]*)<\/title>/) ?? [])[1] ?? "";
  return { status: res.status, title: title.replace(/&#x27;|&#39;/g, "'") };
}

const failures = [];
for (const route of [...MUST_RENDER, ...MUST_NOT_CRASH]) {
  const strict = MUST_RENDER.includes(route);
  try {
    const { status, title } = await request(route);
    const crashed = title === CRASH_TITLE;
    const ok = strict ? status === 200 && !crashed : !crashed;
    console.log(`${ok ? "ok  " : "FAIL"} ${route} -> ${status} ${JSON.stringify(title)}`);
    if (!ok) failures.push(route);
  } catch (error) {
    console.log(`FAIL ${route} -> threw: ${error instanceof Error ? error.message : error}`);
    failures.push(route);
  }
}

if (failures.length > 0) {
  console.error(`\nSmoke test failed for: ${failures.join(", ")}`);
  process.exit(1);
}
console.log("\nSmoke test passed.");
process.exit(0);
