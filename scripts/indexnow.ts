/**
 * Submits the pages a deploy changed to IndexNow. Workers Builds deploys each
 * push to main; `.github/workflows/indexnow.yml` waits for that deploy and then
 * runs this (`bun run indexnow`):
 *
 *   1. Hashes every page in the live sitemap, ignoring build assets.
 *   2. Compares the hashes with the ones last submitted, kept in the
 *      `jackalope-digital-indexnow` KV namespace under `indexnow:v1`.
 *   3. Submits only the new and changed pages, and records a page's hash only
 *      after IndexNow accepts it.
 *
 * With no stored hashes (the first run), it records the current ones and submits
 * nothing. Pass `--dry-run` to print what would be submitted without submitting.
 * Wrangler reads KV with its login locally, or with CLOUDFLARE_API_TOKEN and
 * CLOUDFLARE_ACCOUNT_ID in CI.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  changedUrls,
  hashPage,
  INDEXNOW_KEY,
  isPageHashes,
  nextState,
  type PageHashes,
  parseSitemap,
  submitUrls,
} from "../src/lib/indexnow";

const ORIGIN = "https://jackalope.digital";
const STATE_KEY = "indexnow:v1";
const KV = ["--namespace-id", "556ef104b875456d9060edbb719a7ff7", "--remote"];
const dryRun = process.argv.includes("--dry-run");

function wrangler(args: string[]): string {
  const result = spawnSync("bunx", ["wrangler", ...args], { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`wrangler ${args.join(" ")} failed:\n${result.stderr}${result.stdout}`);
  }
  return result.stdout;
}

/** The hashes last submitted, or null when nothing has been stored yet. */
function readState(): PageHashes | null {
  // Listing first tells "not stored yet" apart from a failed read.
  const keys: unknown = JSON.parse(wrangler(["kv", "key", "list", "--prefix", STATE_KEY, ...KV]));
  if (!Array.isArray(keys) || !keys.some((key) => key?.name === STATE_KEY)) return null;
  const state: unknown = JSON.parse(wrangler(["kv", "key", "get", STATE_KEY, "--text", ...KV]));
  if (!isPageHashes(state)) throw new Error(`${STATE_KEY} in KV is not a map of URL to hash`);
  return state;
}

function writeState(state: PageHashes): void {
  const dir = mkdtempSync(join(tmpdir(), "indexnow-"));
  try {
    const file = join(dir, "state.json");
    writeFileSync(file, JSON.stringify(state, null, 2));
    wrangler(["kv", "key", "put", STATE_KEY, "--path", file, ...KV]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function get(url: string): Promise<string> {
  const response = await fetch(url, { headers: { accept: "text/html" } });
  if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);
  return response.text();
}

async function hashLivePages(): Promise<PageHashes> {
  const hashes: PageHashes = {};
  for (const url of parseSitemap(await get(`${ORIGIN}/sitemap.xml`))) {
    hashes[url] = await hashPage(await get(url));
  }
  return hashes;
}

const current = await hashLivePages();
const submitted = readState();

if (submitted === null) {
  if (!dryRun) writeState(current);
  const pages = Object.keys(current).length;
  console.log(
    `IndexNow: no stored hashes, ${dryRun ? "would record" : "recorded"} ${pages} pages.`,
  );
} else {
  const changed = changedUrls(submitted, current);
  if (changed.length === 0) {
    console.log("IndexNow: no page changed.");
  } else if (dryRun) {
    console.log(`IndexNow: would submit ${changed.join(", ")}`);
  } else {
    // IndexNow rejects a submission whose key file is not live, so check it first.
    const live = await get(`${ORIGIN}/${INDEXNOW_KEY}.txt`);
    if (live.trim() !== INDEXNOW_KEY)
      throw new Error(`/${INDEXNOW_KEY}.txt does not serve the key`);

    const accepted = await submitUrls(changed);
    writeState(nextState(submitted, current, accepted));
    console.log(`IndexNow: submitted ${accepted.length ? accepted.join(", ") : "nothing"}.`);
    if (accepted.length < changed.length) process.exitCode = 1;
  }
}
