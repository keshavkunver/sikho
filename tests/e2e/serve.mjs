// Builds and serves two copies of the site for the e2e suite:
//   production (no fixtures) on 3406, fixture build on 3405.
// They use separate distDirs. Builds run one after the other because the data
// pipeline rewrites src/generated and public/downloads on every run.
import { spawn, spawnSync } from "node:child_process";

const run = (args, env) => {
  const result = spawnSync("npx", args, { stdio: "inherit", env: { ...process.env, ...env } });
  if (result.status !== 0) process.exit(result.status ?? 1);
};

const build = (dist, fixtures) => {
  const env = { NEXT_DIST_DIR: dist, SIKHO_INCLUDE_FIXTURES: fixtures ? "1" : "", NEXT_PUBLIC_SITE_URL: "http://localhost:3405" };
  run(["tsx", "scripts/build-data.ts"], env);
  run(["next", "build"], env);
};

build(".next-e2e-prod", false);
// Production-mode guard: the real production build must contain no fixtures.
run(["tsx", "scripts/verify-no-fixtures.ts"], { NEXT_DIST_DIR: ".next-e2e-prod" });
build(".next-e2e-fixtures", true);

const start = (dist, port) =>
  spawn("npx", ["next", "start", "--port", String(port)], { stdio: "inherit", env: { ...process.env, NEXT_DIST_DIR: dist } });
const servers = [start(".next-e2e-prod", 3406), start(".next-e2e-fixtures", 3405)];
const stop = () => servers.forEach((server) => server.kill());
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
process.on("exit", stop);
await new Promise(() => {});
