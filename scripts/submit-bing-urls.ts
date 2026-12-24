/**
 * Submit the next slice of sitemap URLs to Bing Webmaster Tools' SubmitUrl API.
 *
 * Bing caps SubmitUrl at a small daily allowance per verified site (this site:
 * 97/day, 1,597/month), which is far below the 8,473-URL catalog. IndexNow
 * (scripts/submit-indexnow.ts) carries the bulk coverage; this script exists to
 * spend the daily Bing allowance on the highest-value URLs first, in order, and
 * to remember what was already spent so repeated runs never re-submit.
 *
 * Candidates are read from the live sitemap, so only URLs the site itself
 * declares indexable are ever submitted (`needs_review` offers are excluded
 * from the sitemap and therefore never submitted here). Priority order is:
 *
 *   1. Home, then hub indexes + report/badge/methodology/for-providers/changelog
 *   2. Collection detail pages (/collections/<slug>)
 *   3. Stack detail pages (/stacks/<slug>) — link-magnet pages
 *   4. Alternatives detail pages, then comparison detail pages
 *   5. Category page 1s (/category/<slug>)
 *   6. Offer pages — sorted by the catalog's own popularity ranking
 *      (src/lib/filters/popularityRankings.ts, the same comparator the UI uses)
 *   7. Paginated category pages (/category/<slug>/page/<n>), page order
 *   8. Any remaining sitemap URL, alphabetically.
 *
 * Every URL is validated before submission (HTTP 200, no `noindex`, self
 * canonical) so a redirect or a de-indexed page can never burn a quota slot.
 *
 * The API key is read from BING_WEBMASTER_API_KEY only — never from argv, so it
 * cannot leak into shell history or the process list.
 *
 * Usage:
 *   BING_WEBMASTER_API_KEY=… npx tsx scripts/submit-bing-urls.ts [options]
 *
 * Options:
 *   --limit <n>     Max URLs to submit this run (default: full remaining daily quota)
 *   --state <path>  Submission log path (default: docs/seo/bing-url-submissions.txt)
 *   --dry-run       Validate and report, then stop without submitting
 *   --status        Print quota and log progress, then exit without submitting
 */

import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { loadOffersFromDisk } from '../src/lib/data/nodeLoader.ts';
import { compareOffersByPopularity } from '../src/lib/filters/popularityRankings.ts';

// Load .env so `npm run submit:bing` works without exporting the key inline.
// dotenv does not override already-set variables, so a real environment variable
// always wins over .env — the same contract .env.example documents. The import is
// kept quiet so script output stays clean for cron.
dotenv.config({ quiet: true });

const SITE_URL = process.env.BING_SITE_URL ?? 'https://thefreestack.com/';
const ORIGIN = SITE_URL.replace(/\/$/, '');
const SITEMAP_INDEX_URL = `${ORIGIN}/sitemap.xml`;
const API_BASE = 'https://ssl.bing.com/webmaster/api.svc/json';
const DEFAULT_STATE_PATH = path.join('docs', 'seo', 'bing-url-submissions.txt');

interface Quota {
  DailyQuota: number;
  MonthlyQuota: number;
}

function argValue(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  return index === -1 ? undefined : process.argv[index + 1];
}

function parseLocs(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].replace(/&amp;/g, '&'));
}

/** Reads the sitemap index and every child sitemap, returning the full URL set. */
async function collectSitemapUrls(): Promise<string[]> {
  const indexRes = await fetch(SITEMAP_INDEX_URL);
  if (!indexRes.ok) throw new Error(`Sitemap index fetch failed: HTTP ${indexRes.status}`);
  const indexXml = await indexRes.text();

  if (!indexXml.includes('<sitemapindex')) {
    return parseLocs(indexXml);
  }

  const urls: string[] = [];
  for (const childUrl of parseLocs(indexXml)) {
    const childRes = await fetch(childUrl);
    if (!childRes.ok) {
      throw new Error(`Sitemap child fetch failed (${childUrl}): HTTP ${childRes.status}`);
    }
    urls.push(...parseLocs(await childRes.text()));
  }
  return urls;
}

/**
 * Submission-priority tier for non-offer URLs (lower sorts first).
 * Most important first: home, hub indexes, collections, stacks,
 * alternatives/comparisons, category page 1s; paginated listings and
 * everything else last. Offer pages are tiered separately by popularity.
 */
function hubRank(url: string): number {
  const pathname = url.slice(ORIGIN.length) || '/';
  if (pathname === '/') return 0;
  if (
    [
      '/collections',
      '/categories',
      '/learning',
      '/students',
      '/stacks',
      '/alternatives',
      '/compare',
      '/reports/free-tier-state-2026',
      '/badge',
      '/methodology',
      '/about',
      '/for-providers',
      '/changelog',
    ].includes(pathname)
  )
    return 1;
  if (pathname.startsWith('/collections/')) return 2;
  if (pathname.startsWith('/stacks/')) return 3;
  if (pathname.startsWith('/alternatives/')) return 4;
  if (pathname.startsWith('/compare/')) return 5;
  if (pathname.startsWith('/category/') && !/\/page\/\d+$/.test(pathname)) return 6;
  if (/\/page\/\d+$/.test(pathname)) return 7;
  return 8;
}

function pageNumberOf(url: string): number {
  const match = /\/page\/(\d+)$/.exec(url);
  return match ? Number(match[1]) : 0;
}

/**
 * Orders the sitemap URL set by submission value, using the catalog's own
 * popularity comparator for offer pages so the same "best first" logic that
 * drives the UI also drives what Bing is told about first.
 */
function buildPriorityOrder(sitemapUrls: string[]): string[] {
  const offerByUrl = new Map<string, ReturnType<typeof loadOffersFromDisk>[number]>();
  for (const offer of loadOffersFromDisk()) {
    offerByUrl.set(`${ORIGIN}/offer/${offer.identity.slug}`, offer);
  }

  const hubs: string[] = [];
  const offers: string[] = [];
  const paginated: string[] = [];
  const rest: string[] = [];

  for (const url of sitemapUrls) {
    const offer = offerByUrl.get(url);
    if (offer) offers.push(url);
    // Tiers 0-6 (home, hubs, collections, stacks, alternatives, comparisons,
    // category page 1s) outrank offers; paginated listings (tier 7) and the
    // remaining pages (tier 8) wait until every offer is submitted.
    else if (hubRank(url) <= 6) hubs.push(url);
    else if (hubRank(url) === 7) paginated.push(url);
    else rest.push(url);
  }

  hubs.sort((a, b) => hubRank(a) - hubRank(b) || a.localeCompare(b));
  offers.sort((a, b) => {
    const left = offerByUrl.get(a);
    const right = offerByUrl.get(b);
    if (!left || !right) return a.localeCompare(b);
    return compareOffersByPopularity(left, right);
  });
  paginated.sort(
    (a, b) =>
      a.replace(/\/page\/\d+$/, '').localeCompare(b.replace(/\/page\/\d+$/, '')) ||
      pageNumberOf(a) - pageNumberOf(b),
  );
  rest.sort((a, b) => a.localeCompare(b));

  return [...hubs, ...offers, ...paginated, ...rest];
}

function readSubmitted(statePath: string): Set<string> {
  if (!fs.existsSync(statePath)) return new Set();
  const lines = fs.readFileSync(statePath, 'utf-8').split(/\r?\n/);
  return new Set(
    lines
      // Each line is "<url>\t<ISO timestamp>"; keep only the URL.
      .map((line) => line.split('\t')[0].trim())
      .filter((line) => line.length > 0 && !line.startsWith('#'))
  );
}

function appendSubmitted(statePath: string, urls: string[]): void {
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  const header = fs.existsSync(statePath)
    ? ''
    : `# Bing SubmitUrl log for ${SITE_URL}\n# One URL per line, in submission order. Lines starting with # are ignored.\n`;
  const stamp = new Date().toISOString();
  const body = urls.map((url) => `${url}\t${stamp}`).join('\n');
  fs.appendFileSync(statePath, `${header}${body}\n`);
}

async function bingJson(
  endpoint: string,
  options: { method?: string; body?: unknown; query?: Record<string, string> } = {}
): Promise<unknown> {
  const apiKey = process.env.BING_WEBMASTER_API_KEY;
  const url = new URL(`${API_BASE}/${endpoint}`);
  url.searchParams.set('apikey', apiKey ?? '');
  for (const [key, value] of Object.entries(options.query ?? {})) {
    url.searchParams.set(key, value);
  }

  const response = await fetch(url, {
    method: options.method ?? 'GET',
    headers: { accept: 'application/json', 'content-type': 'application/json; charset=utf-8' },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const text = await response.text();

  if (!response.ok) {
    throw new Error(`Bing ${endpoint} failed: HTTP ${response.status} ${text.slice(0, 300)}`);
  }
  if (!text.trim()) return null;
  return JSON.parse(text);
}

/** Rejects URLs that are not 200, are `noindex`, or canonicalise elsewhere. */
async function validateUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { redirect: 'manual' });
    if (response.status !== 200) return `HTTP ${response.status}`;
    const html = await response.text();
    if (/<meta[^>]+name=["']robots["'][^>]*noindex/i.test(html)) return 'noindex';
    const canonical = /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)/i.exec(html)?.[1];
    if (canonical && canonical !== url) return `canonical -> ${canonical}`;
    return null;
  } catch (error) {
    return `fetch error: ${String(error).slice(0, 80)}`;
  }
}

async function main(): Promise<void> {
  if (!process.env.BING_WEBMASTER_API_KEY) {
    console.error('BING_WEBMASTER_API_KEY is not set. Refusing to run without credentials.');
    process.exit(1);
  }

  const statePath = argValue('--state') ?? DEFAULT_STATE_PATH;
  const dryRun = process.argv.includes('--dry-run');
  const statusOnly = process.argv.includes('--status');

  const quota = (await bingJson('GetUrlSubmissionQuota', {
    query: { siteUrl: SITE_URL },
  })) as { d?: Quota } | null;
  const daily = quota?.d?.DailyQuota ?? 0;
  const monthly = quota?.d?.MonthlyQuota ?? 0;
  console.log(`[submit-bing] quota remaining — daily ${daily}, monthly ${monthly}`);

  const sitemapUrls = await collectSitemapUrls();
  const ordered = buildPriorityOrder(sitemapUrls);
  const submitted = readSubmitted(statePath);
  const pending = ordered.filter((url) => !submitted.has(url));

  console.log(
    `[submit-bing] sitemap ${sitemapUrls.length.toLocaleString('en-US')} URLs; ` +
      `${ordered.length.toLocaleString('en-US')} ordered; ` +
      `${submitted.size.toLocaleString('en-US')} already logged; ` +
      `${pending.length.toLocaleString('en-US')} pending`
  );

  if (statusOnly) {
    console.log('[submit-bing] next in priority order:');
    for (const url of pending.slice(0, 10)) console.log(`[submit-bing]   ${url}`);
    return;
  }

  const requested = Number(argValue('--limit') ?? Number.NaN);
  const hasRequested = Number.isFinite(requested) && requested > 0;

  // A dry run is a preview, so it is never clamped by today's remaining quota.
  // Real submissions always are: exceeding the allowance makes Bing reject the batch.
  const limit = dryRun
    ? hasRequested
      ? Math.min(requested, pending.length)
      : Math.min(pending.length, daily > 0 ? daily : 97)
    : Math.min(hasRequested ? requested : daily, daily);

  if (limit <= 0) {
    console.log(
      '[submit-bing] daily quota exhausted; nothing to submit. Re-run after the Bing quota resets.'
    );
    return;
  }

  const slice = pending.slice(0, limit);

  if (slice.length === 0) {
    console.log('[submit-bing] every sitemap URL is already logged as submitted.');
    return;
  }

  const accepted: string[] = [];
  const rejected: Array<{ url: string; reason: string }> = [];
  for (const url of slice) {
    const reason = await validateUrl(url);
    if (reason) rejected.push({ url, reason });
    else accepted.push(url);
  }

  if (rejected.length > 0) {
    console.warn(`[submit-bing] skipped ${rejected.length} URL(s) that failed validation:`);
    for (const bad of rejected.slice(0, 10)) {
      console.warn(`[submit-bing]   ${bad.url} — ${bad.reason}`);
    }
  }
  console.log(`[submit-bing] ${accepted.length} URL(s) validated and ready (of ${slice.length} attempted)`);

  if (dryRun) {
    console.log('[submit-bing] dry run — nothing submitted.');
    return;
  }
  if (accepted.length === 0) {
    console.log('[submit-bing] nothing valid to submit.');
    return;
  }

  await bingJson('SubmitUrlBatch', {
    method: 'POST',
    body: { siteUrl: SITE_URL, urlList: accepted },
  });
  appendSubmitted(statePath, accepted);

  const after = (await bingJson('GetUrlSubmissionQuota', { query: { siteUrl: SITE_URL } })) as
    | { d?: Quota }
    | null;
  console.log(
    `[submit-bing] submitted ${accepted.length} URL(s) -> HTTP 200. ` +
      `Quota now daily ${after?.d?.DailyQuota ?? '?'}, monthly ${after?.d?.MonthlyQuota ?? '?'}.`
  );
  console.log(`[submit-bing] progress logged to ${statePath}`);
}

main().catch((error) => {
  console.error(`[submit-bing] failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
