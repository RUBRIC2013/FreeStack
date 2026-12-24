/**
 * Daily Google Search Console housekeeping (local automation companion to the
 * Bing URL-submission script; Google has no URL-submission API for web pages,
 * so this does the two things that ARE possible via API):
 *
 *  1. Re-submit `sitemap.xml` via the Search Console API (`sitemaps.submit`)
 *     so Google knows the sitemap changed.
 *  2. URL-inspect a small watchlist (hub pages + newest offers) and append the
 *     index state to a local JSONL log (`docs/seo/gsc-inspection-log.jsonl`,
 *     gitignored). Pages still not indexed 14+ days after first observation
 *     are reported as ALERTs.
 *
 * Auth reuses the owner's existing gcloud ADC login
 * (%APPDATA%/gcloud/application_default_credentials.json) — the access token
 * is exchanged in-process and never printed or stored.
 *
 * Usage:
 *   npx tsx scripts/gsc-daily-check.ts            # sitemap submit + inspect watchlist
 *   npx tsx scripts/gsc-daily-check.ts --no-sitemap
 *   npx tsx scripts/gsc-daily-check.ts --status   # read log only, no API calls
 */
import fs from 'node:fs';
import path from 'node:path';

const ORIGIN = 'https://thefreestack.com';
const SITE_URL = 'sc-domain:thefreestack.com';
const SITEMAP_URL = `${ORIGIN}/sitemap.xml`;
const LOG_PATH = path.join(process.cwd(), 'docs', 'seo', 'gsc-inspection-log.jsonl');
const ALERT_AFTER_DAYS = 14;

const WATCHLIST_PATHS = [
  '/badge',
  '/submit',
  '/students',
  '/methodology',
  '/reports/free-tier-state-2026',
  '/collections/free-llm-apis',
  '/alternatives',
  '/compare',
  '/stacks',
  '/alternatives/cursor',
  '/alternatives/claude-code',
  '/alternatives/codex',
  '/alternatives/gemini-cli',
  '/alternatives/github-copilot',
  '/alternatives/aws-free-tier',
  '/alternatives/supabase',
  '/alternatives/docker-desktop',
  '/alternatives/ngrok',
  '/alternatives/postman',
  '/alternatives/heroku',
  '/alternatives/auth0',
  '/alternatives/chatgpt',
  '/alternatives/photoshop',
  '/alternatives/midjourney',
  '/alternatives/eu-alternatives',
  '/alternatives/lovable',
  '/compare/cloudflare-pages-vs-vercel',
  '/compare/supabase-vs-neon',
  '/compare/supabase-vs-firebase',
  '/compare/vercel-vs-netlify',
  '/compare/n8n-vs-zapier',
  '/compare/postman-vs-bruno',
  '/compare/jira-vs-linear',
  '/compare/redis-vs-valkey',
  '/compare/render-vs-netlify',
  '/compare/cursor-vs-windsurf',
  '/compare/lovable-vs-bolt',
  '/compare/umami-vs-plausible',
  '/stacks/ai-agent-mcp-app',
  '/stacks/full-stack-saas-mvp',
  '/stacks/secure-self-hosted-lab',
  '/stacks/student-hackathon-stack',
  '/stacks/api-development-testing-stack',
  '/stacks/frontend-ui-stack',
  '/stacks/design-collab-stack',
  '/stacks/ai-local-stack',
  '/stacks/database-stack',
  '/stacks/monitoring-observability-stack',
  '/stacks/ci-cd-stack',
  '/stacks/vcs-git-stack',
  '/stacks/paas-hosting-stack',
  '/stacks/cdn-tunnel-stack',
  '/stacks/secrets-security-stack',
  '/stacks/cms-content-stack',
  '/stacks/rag-chatbot-stack',
  '/stacks/mern-stack',
  '/stacks/python-fastapi-backend-stack',
  '/stacks/portfolio-website-stack',
  '/stacks/no-credit-card-beginner-stack',
  '/stacks/ai-automation-stack',
  '/stacks/vibe-coding-stack',
  '/stacks/eu-gdpr-privacy-saas-stack',
  '/stacks/self-hosted-paas-stack',
  '/stacks/data-science-ml-stack',
  '/stacks/mobile-app-stack',
  '/stacks/freelancer-agency-stack',
  '/stacks/oss-maintainer-stack',
  '/offer/priceguard-woo',
  '/offer/copyhop-artifact-debugger',
  '/offer/difftape-git-diff-animation',
  '/offer/1ndependence-supplier-csv-checker',
  '/offer/aniwaffle-free-tts-api',
  '/offer/tickwire-metatrader-sandbox-api',
  '/offer/repoready-repository-checklist',
  '/offer/termexo-terminal-workbench',
  '/offer/codingkit-docker-tutorial',
  '/offer/conductor-local-mcp',
  '/offer/ax-engine-sglang-replay',
  '/offer/pangolinfo-amazon-scraper-api',
  '/offer/supaseo-mcp',
  '/offer/csv-import-guard',
  '/offer/feweroc-opencode-token-plugin',
] as const;

interface LogEntry {
  ts: string;
  url: string;
  coverageState?: string;
  verdict?: string;
  robotsTxtState?: string;
  pageFetchState?: string;
  lastCrawlTime?: string;
  googleCanonical?: string;
  indexed: boolean;
}

function readAdcPath(): string {
  const fromEnv = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (fromEnv && fs.existsSync(fromEnv)) return fromEnv;
  const appData = process.env.APPDATA;
  if (appData) {
    const candidate = path.join(appData, 'gcloud', 'application_default_credentials.json');
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error('No ADC credentials found (expected %APPDATA%/gcloud/application_default_credentials.json)');
}

async function getAccessToken(): Promise<{ token: string; quotaProject?: string }> {
  const adc = JSON.parse(fs.readFileSync(readAdcPath(), 'utf-8')) as {
    client_id?: string;
    client_secret?: string;
    refresh_token?: string;
    quota_project_id?: string;
  };
  if (!adc.client_id || !adc.client_secret || !adc.refresh_token) {
    throw new Error('ADC file has no refresh-token credentials (service-account ADC is not supported here)');
  }
  const form = new URLSearchParams({
    client_id: adc.client_id,
    client_secret: adc.client_secret,
    refresh_token: adc.refresh_token,
    grant_type: 'refresh_token',
  });
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  const body = (await res.json()) as { access_token?: string; error?: string };
  if (!res.ok || !body.access_token) {
    throw new Error(`Token exchange failed: HTTP ${res.status} ${body.error ?? ''}`.trim());
  }
  return { token: body.access_token, quotaProject: adc.quota_project_id };
}

function readLog(): LogEntry[] {
  if (!fs.existsSync(LOG_PATH)) return [];
  return fs
    .readFileSync(LOG_PATH, 'utf-8')
    .split('\n')
    .filter(Boolean)
    .flatMap((line) => {
      try {
        return [JSON.parse(line) as LogEntry];
      } catch {
        return [];
      }
    });
}

function latestByUrl(entries: LogEntry[]): Map<string, LogEntry> {
  const map = new Map<string, LogEntry>();
  for (const e of entries) map.set(e.url, e);
  return map;
}

function firstSeenByUrl(entries: LogEntry[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const e of entries) if (!map.has(e.url)) map.set(e.url, e.ts);
  return map;
}

function alertsFor(entries: LogEntry[]): string[] {
  const firstSeen = firstSeenByUrl(entries);
  const latest = latestByUrl(entries);
  const now = Date.now();
  const alerts: string[] = [];
  for (const [url, entry] of latest) {
    if (entry.indexed) continue;
    const first = firstSeen.get(url);
    const ageDays = first ? (now - Date.parse(first)) / 86_400_000 : 0;
    if (ageDays >= ALERT_AFTER_DAYS) {
      alerts.push(
        `ALERT: ${url} still not indexed after ${Math.floor(ageDays)}d (coverage: ${entry.coverageState ?? 'unknown'}, verdict: ${entry.verdict ?? 'unknown'}, last crawl: ${entry.lastCrawlTime ?? 'never'})`,
      );
    }
  }
  return alerts;
}

function printStatus(): void {
  const entries = readLog();
  if (entries.length === 0) {
    console.log('[gsc-daily] no inspection log yet — run without --status first.');
    return;
  }
  const latest = latestByUrl(entries);
  console.log(`[gsc-daily] log entries: ${entries.length}; watchlist URLs: ${latest.size}`);
  for (const [url, e] of [...latest.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    console.log(
      `  ${e.indexed ? 'INDEXED' : 'not-indexed'} ${url} — ${e.coverageState ?? 'unknown'} (last crawl ${e.lastCrawlTime ?? 'never'}, checked ${e.ts})`,
    );
  }
  for (const alert of alertsFor(entries)) console.log(`[gsc-daily] ${alert}`);
  if (alertsFor(entries).length === 0) console.log('[gsc-daily] no stuck-page alerts.');
}

async function main(): Promise<void> {
  if (process.argv.includes('--status')) {
    printStatus();
    return;
  }

  const { token, quotaProject } = await getAccessToken();
  const auth: Record<string, string> = { Authorization: `Bearer ${token}` };
  // Local ADC logins must identify a quota project or Search Console API 403s.
  if (quotaProject) auth['x-goog-user-project'] = quotaProject;

  if (!process.argv.includes('--no-sitemap')) {
    const site = encodeURIComponent(SITE_URL);
    const feed = encodeURIComponent(SITEMAP_URL);
    const res = await fetch(
      `https://searchconsole.googleapis.com/webmasters/v3/sites/${site}/sitemaps/${feed}`,
      { method: 'PUT', headers: auth },
    );
    console.log(
      `[gsc-daily] sitemap submit -> HTTP ${res.status}${res.ok ? '' : ` ${(await res.text()).slice(0, 200)}`}`,
    );
    if (!res.ok) throw new Error(`Sitemap submit failed with HTTP ${res.status}`);
  }

  const newEntries: LogEntry[] = [];
  for (const p of [...new Set(WATCHLIST_PATHS)]) {
    const url = `${ORIGIN}${p}`;
    const res = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
      method: 'POST',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ inspectionUrl: url, siteUrl: SITE_URL, languageCode: 'en-US' }),
    });
    if (!res.ok) {
      console.log(`[gsc-daily] inspect ${p} -> HTTP ${res.status} ${(await res.text()).slice(0, 160)}`);
      continue;
    }
    const data = (await res.json()) as {
      inspectionResult?: {
        indexStatusResult?: {
          coverageState?: string;
          verdict?: string;
          robotsTxtState?: string;
          pageFetchState?: string;
          lastCrawlTime?: string;
          googleCanonical?: string;
        };
      };
    };
    const r = data.inspectionResult?.indexStatusResult;
    const coverage = (r?.coverageState ?? '').toLowerCase();
    const indexed = r?.verdict === 'PASS' && coverage.includes('indexed') && !coverage.includes('not indexed');
    const entry: LogEntry = {
      ts: new Date().toISOString(),
      url,
      coverageState: r?.coverageState,
      verdict: r?.verdict,
      robotsTxtState: r?.robotsTxtState,
      pageFetchState: r?.pageFetchState,
      lastCrawlTime: r?.lastCrawlTime,
      googleCanonical: r?.googleCanonical,
      indexed,
    };
    newEntries.push(entry);
    console.log(
      `[gsc-daily] ${indexed ? 'INDEXED' : 'not-indexed'} ${p} — ${entry.coverageState ?? 'unknown'} (last crawl ${entry.lastCrawlTime ?? 'never'})`,
    );
  }

  fs.mkdirSync(path.dirname(LOG_PATH), { recursive: true });
  fs.appendFileSync(
    LOG_PATH,
    newEntries.map((e) => JSON.stringify(e)).join('\n') + (newEntries.length ? '\n' : ''),
    'utf-8',
  );
  console.log(`[gsc-daily] logged ${newEntries.length} inspection(s) to docs/seo/gsc-inspection-log.jsonl`);

  const all = [...readLog(), ...newEntries];
  const alerts = alertsFor(all);
  for (const alert of alerts) console.log(`[gsc-daily] ${alert}`);
  if (alerts.length === 0) console.log('[gsc-daily] no stuck-page alerts.');
}

main().catch((err) => {
  console.error('[gsc-daily] Failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
