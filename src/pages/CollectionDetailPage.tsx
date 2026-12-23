import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  HelpCircle,
  Layers,
  Search,
  X,
} from 'lucide-react';
import {
  getSeoCollectionBySlug,
  type SeoCollectionDefinition,
} from '../lib/seo/collections';
import { getCategoryBySlug } from '../lib/data/resources';
import { useDebouncedValue, usePaginatedOffersQuery } from '../lib/data/useOffersApi';
import { prefetchRouteWithData } from '../lib/router/routePrefetch';
import { getBackNavigationMeta } from '../lib/router/navigationHistory';
import { getCategoryBgClass } from '../components/illustrations/TocaStickers';
import { ResourceCard } from '../components/offers/ResourceCard';
import {
  CardGridSkeleton,
  InfiniteLoadMore,
  OffersErrorState,
} from '../components/offers/CardGridSkeleton';
import { ErrorFallbackPage } from '../components/layout/ErrorFallbackPage';
import { formatCardRequirement } from '../lib/utils/formatters';
import {
  assessZeroFriction,
  formatEvidenceTypeLabel,
  inferEvidenceType,
} from '../lib/seo/offerStructuredFacts';
import {
  buildCollectionMarkdown,
  type CollectionSummariesFile,
  type CollectionSummaryEntry,
} from '../lib/seo/collectionSummary';
import { classifyTierGenerosity, formatGenerosityBadge } from '../lib/seo/tierGenerosity';

const COMPARISON_TABLE_SLUGS = new Set([
  'free-llm-apis',
  'no-credit-card',
  'official-mcp-servers',
  'free-databases-no-card',
  'no-api-key-apis',
  'free-image-generation-apis',
  'free-audio-speech-apis',
  'free-embedding-apis',
]);

interface CollectionDetailPageProps {
  slug: string;
  onNavigate: (path: string) => void;
  onBack?: (fallbackPath?: string) => void;
  previousPath?: string | null;
}

export function CollectionDetailPage({
  slug,
  onNavigate,
  onBack,
  previousPath = null,
}: CollectionDetailPageProps) {
  const collection = getSeoCollectionBySlug(slug);
  const [localQuery, setLocalQuery] = useState('');
  const [frictionFilter, setFrictionFilter] = useState<'all' | 'zero_friction' | 'no_intl_card'>('all');
  const [sortCol, setSortCol] = useState<'name' | 'verified'>('verified');
  const debouncedQuery = useDebouncedValue(localQuery.trim(), 180);
  const [copiedMarkdown, setCopiedMarkdown] = useState<boolean>(false);

  const effectiveQueryString = useMemo(() => {
    if (!collection) return '';
    if (!debouncedQuery) return collection.apiQueryString;
    return `${collection.apiQueryString}&q=${encodeURIComponent(debouncedQuery)}`;
  }, [collection, debouncedQuery]);

  const {
    items,
    total,
    hasMore,
    isInitialLoading,
    isFetchingMore,
    isTransitioning,
    error,
    loadMore,
    retry,
  } = usePaginatedOffersQuery(effectiveQueryString, 24, { enabled: Boolean(collection) });

  // Build-time summary (full-catalog totals) from /_data/collection-summaries.json,
  // emitted by scripts/build-pages.ts. Never computed from client-loaded rows.
  const [summary, setSummary] = useState<CollectionSummaryEntry | null>(null);
  useEffect(() => {
    if (!collection) return;
    let active = true;
    fetch('/_data/collection-summaries.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: CollectionSummariesFile | null) => {
        if (!active || !data?.collections) return;
        setSummary(data.collections[collection.slug] ?? null);
      })
      .catch(() => {
        // Dev/Express without the static artifact: lead stays hidden rather
        // than showing loaded-row numbers as collection totals.
      });
    return () => {
      active = false;
    };
  }, [collection]);

  const collectionMarkdown = useMemo(() => {
    if (!collection) return '';
    return buildCollectionMarkdown(
      collection,
      items.filter((o) => o.verification.status === 'verified'),
      20,
      summary?.total,
    );
  }, [collection, items, summary]);

  const filteredTableItems = useMemo(() => {
    let list = items;
    if (frictionFilter === 'zero_friction') {
      list = list.filter((o) => assessZeroFriction(o).passesStrict);
    } else if (frictionFilter === 'no_intl_card') {
      list = list.filter((o) => o.access.requirements.card_required === 'not_required');
    }
    return [...list].sort((a, b) => {
      if (sortCol === 'name') return a.identity.name.localeCompare(b.identity.name);
      return (b.verification.last_verified_at ?? '').localeCompare(a.verification.last_verified_at ?? '');
    });
  }, [items, frictionFilter, sortCol]);

  if (!collection) {
    return (
      <ErrorFallbackPage
        explicitVariant="not_found"
        notFound
        onNavigate={onNavigate}
        onBack={() => {
          if (onBack) onBack('/collections');
          else onNavigate('/collections');
        }}
        backLabel="Back to Collections"
        backHref="/collections"
      />
    );
  }

  const parentCategory = collection.parentCategory
    ? getCategoryBySlug(collection.parentCategory)
    : undefined;
  const bgClass = getCategoryBgClass(collection.accentColor);
  const relatedCollections = collection.relatedSlugs
    .map((s) => getSeoCollectionBySlug(s))
    .filter((c): c is SeoCollectionDefinition => Boolean(c));

  const backMeta = getBackNavigationMeta(previousPath, '/collections', {
    getCategoryName: (catSlug) => getCategoryBySlug(catSlug)?.name,
  });

  const go = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 sm:pt-5 pb-8 sm:pb-12 flex flex-col gap-4 sm:gap-7">
      {/* Top Back, Parent Category & Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
          <a
            href={backMeta.targetHref}
            onClick={(e) => {
              e.preventDefault();
              if (onBack) onBack('/collections');
              else onNavigate(backMeta.targetHref);
            }}
            className="bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[13.5px] rounded-full px-3 sm:px-4 py-1 sm:py-1.5 min-h-[32px] sm:min-h-[36px] inline-flex items-center gap-1.5 spring-pill shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate max-w-[200px] sm:max-w-[320px]">{backMeta.label}</span>
          </a>

          {parentCategory && (
            <a
              href={`/category/${parentCategory.slug}`}
              onClick={(e) => go(e, `/category/${parentCategory.slug}`)}
              onMouseEnter={() => prefetchRouteWithData(`/category/${parentCategory.slug}`)}
              className="bg-daylight text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[13px] rounded-full px-2.5 sm:px-3.5 py-1 sm:py-1.5 min-h-[32px] sm:min-h-[36px] inline-flex items-center gap-1.5 spring-pill border border-midnight-mouth/10"
            >
              <span>All {parentCategory.name}</span>
            </a>
          )}
        </div>

        <nav
          aria-label="Breadcrumb"
          className="hidden sm:flex font-[var(--font-inter)] text-[12.5px] sm:text-[13px] text-ink/75 flex-wrap items-center gap-1.5"
        >
          <a href="/" onClick={(e) => go(e, '/')} className="hover:underline py-0.5">
            Home
          </a>
          <span aria-hidden="true">/</span>
          <a
            href="/collections"
            onClick={(e) => go(e, '/collections')}
            className="hover:underline py-0.5"
          >
            Curated Collections
          </a>
          <span aria-hidden="true">/</span>
          <span className="text-midnight-mouth font-medium">{collection.shortLabel}</span>
        </nav>
      </div>

      {/* Hero Header */}
      <section
        className={`${bgClass} rounded-[18px] sm:rounded-[26px] p-4 sm:p-8 md:p-9 flex flex-col gap-2.5 sm:gap-4`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="bg-paper text-midnight-mouth font-[var(--font-wallop)] font-bold text-[11px] sm:text-[12.5px] rounded-full px-3 py-1 inline-flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{collection.heroEyebrow}</span>
          </span>
          {total > 0 && (
            <span className="bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[11px] sm:text-[12.5px] rounded-full px-3 py-1 tabular-nums">
              {total.toLocaleString('en-US')} free resources
            </span>
          )}
        </div>

        <h1 className="font-[var(--font-wallop)] font-extrabold text-[21px] sm:text-[36px] lg:text-[44px] leading-[1.08] tracking-[-0.03em] text-midnight-mouth max-w-4xl">
          {collection.heroHeading}
        </h1>

        <p className="font-[var(--font-inter)] text-[13px] sm:text-[15.5px] leading-[1.48] text-ink/90 max-w-3xl">
          {collection.heroSummary}
        </p>

        {/* Quick in-collection search */}
        <div className="relative max-w-xl w-full mt-1">
          <Search
            className="w-4 h-4 text-midnight-mouth/55 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={localQuery}
            onChange={(e) => setLocalQuery(e.target.value)}
            placeholder={`Filter within ${collection.shortLabel.toLowerCase()}…`}
            aria-label={`Filter within ${collection.name}`}
            className="w-full bg-paper text-midnight-mouth placeholder:text-ink/70 font-[var(--font-inter)] text-[13px] sm:text-[14.5px] rounded-full pl-10 pr-10 py-2 sm:py-2.5 min-h-[38px] sm:min-h-[42px] border border-midnight-mouth/15 focus:outline-none focus:ring-2 focus:ring-midnight-mouth"
          />
          {localQuery && (
            <button
              type="button"
              onClick={() => setLocalQuery('')}
              aria-label="Clear filter"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full inline-flex items-center justify-center text-midnight-mouth/70 hover:bg-daylight cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </section>

      {/* Dynamic answer-first collection lead (build-time totals) */}
      {summary && collection && !debouncedQuery && (
        <section className="bg-grass-green/10 rounded-[16px] sm:rounded-[24px] p-3.5 sm:p-6 border border-grass-green/20 flex flex-col gap-2">
          <div className="flex items-start gap-2">
            <span className="shrink-0 text-grass-green font-[var(--font-wallop)] font-bold text-[11px] uppercase tracking-wider">
              Answer-first
            </span>
            <span className="font-[var(--font-inter)] text-[12px] sm:text-[13px] text-ink/80 leading-[1.5]">
              {summary.plain}{' '}
              {summary.generous > 0 &&
                `${summary.generous.toLocaleString('en-US')} generous (ongoing, no card, documented quota). `}
              {summary.noCard > 0 &&
                `${summary.noCard.toLocaleString('en-US')} need no credit card. `}
              See each listing for exact quotas and official sources.
            </span>
          </div>
        </section>
      )}

      {/* Editorial Context */}
      <section className="bg-daylight rounded-[15px] sm:rounded-[22px] p-3.5 sm:p-6">
        <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[14.5px] leading-[1.55] text-ink/90">
          {collection.editorialIntro}
        </p>
      </section>

      {/* Live-proof panels: runnable fetch example (no-key/CORS) and LLM limit table */}
      {(collection.slug === 'no-api-key-apis' || collection.slug === 'cors-enabled-apis') &&
        items.length > 0 &&
        !debouncedQuery &&
        typeof items[0]?.links.official === 'string' &&
        items[0].links.official.startsWith('https://') && (
          <section
            aria-label="Try it from your browser"
            className="bg-daylight rounded-[15px] sm:rounded-[22px] p-3.5 sm:p-6 flex flex-col gap-2.5"
          >
            <h2 className="font-[var(--font-wallop)] font-extrabold text-[17.5px] sm:text-[24px] leading-[1.15] text-midnight-mouth">
              Try it from your browser — no key, no server
            </h2>
            <p className="font-[var(--font-inter)] text-[12px] sm:text-[13.5px] leading-[1.5] text-ink/80">
              Every endpoint in this collection accepts direct browser requests. Paste this into
              your browser console on any listed API&apos;s documentation page — the example uses{' '}
              {items[0].identity.name}&apos;s official documentation URL:
            </p>
            <pre className="bg-paper rounded-[12px] p-3 sm:p-4 overflow-x-auto font-[var(--font-mono)] text-[11.5px] sm:text-[12.5px] leading-[1.5] text-midnight-mouth">
{`// ${items[0].identity.name} — direct fetch, no signup, no API key
const res = await fetch('${items[0].links.official}');
const data = await res.json();
console.log(res.status, data);`}
            </pre>
          </section>
        )}

      {collection && COMPARISON_TABLE_SLUGS.has(collection.slug) && items.length > 0 && !debouncedQuery && (
        <section
          aria-label={`${collection.shortLabel} comparison table`}
          className="bg-daylight rounded-[15px] sm:rounded-[22px] p-3.5 sm:p-6 flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-[var(--font-wallop)] font-extrabold text-[17.5px] sm:text-[24px] leading-[1.15] text-midnight-mouth">
              Compare {collection.shortLabel}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['all', 'All shown'],
                  ['no_intl_card', 'No international card'],
                  ['zero_friction', 'Zero friction (strict)'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFrictionFilter(key)}
                  aria-pressed={frictionFilter === key}
                  className={`font-[var(--font-wallop)] font-semibold text-[11.5px] rounded-full px-3 py-1 min-h-[32px] cursor-pointer transition-colors ${
                    frictionFilter === key
                      ? 'bg-midnight-mouth text-daylight'
                      : 'bg-paper text-midnight-mouth hover:bg-sunshine-yellow'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {frictionFilter === 'zero_friction' && (
            <p className="font-[var(--font-inter)] text-[12px] text-ink/80">
              Strict filter: includes only offers where credit card, phone verification, ID/KYC, and waitlist are all explicitly documented as not required. Unknowns are flagged rather than assumed passing.
            </p>
          )}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left border-collapse">
              <caption className="sr-only">
                Sortable comparison table for {collection.name}
              </caption>
              <thead>
                <tr className="font-[var(--font-inter)] text-[11px] sm:text-[12px] text-ink/70">
                  <th scope="col" className="py-1.5 pr-2 font-semibold">
                    <button
                      type="button"
                      onClick={() => setSortCol('name')}
                      className="underline-offset-4 hover:underline cursor-pointer"
                    >
                      Resource {sortCol === 'name' ? '↑' : ''}
                    </button>
                  </th>
                  <th scope="col" className="py-1.5 pr-2 font-semibold">Card rule</th>
                  <th scope="col" className="py-1.5 pr-2 font-semibold">Zero friction</th>
                  <th scope="col" className="py-1.5 pr-2 font-semibold hidden md:table-cell">Evidence</th>
                </tr>
              </thead>
              <tbody>
                {filteredTableItems.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-4 font-[var(--font-inter)] text-[12.5px] text-ink/75">
                      No loaded listings strictly confirm zero friction yet (silent phone/KYC/waitlist fields stay labeled unknown).
                    </td>
                  </tr>
                ) : (
                  filteredTableItems.map((offer) => {
                    const zf = assessZeroFriction(offer);
                    const zfText = zf.passesStrict
                      ? 'Yes'
                      : zf.unknownFields.length > 0
                        ? `Unknown (${zf.unknownFields.join(', ')})`
                        : 'No';
                    return (
                      <tr
                        key={offer.identity.slug}
                        className="border-t border-midnight-mouth/10 font-[var(--font-inter)] text-[12.5px] sm:text-[13.5px] text-ink"
                      >
                        <td className="py-2 pr-2">
                          <a
                            href={`/offer/${offer.identity.slug}`}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigate(`/offer/${offer.identity.slug}`);
                            }}
                            className="font-semibold text-midnight-mouth hover:underline underline-offset-4"
                          >
                            {offer.identity.name}
                          </a>
                        </td>
                        <td className="py-2 pr-2">{formatCardRequirement(offer.access.requirements.card_required)}</td>
                        <td className="py-2 pr-2 text-[12px]">{zfText}</td>
                        <td className="py-2 pr-2 hidden md:table-cell text-[12px]">{formatEvidenceTypeLabel(inferEvidenceType(offer))}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Ranked top-10 proof panel (comparison intent for the Best MCP guide) */}
      {collection.slug === 'best-free-mcp-servers' && items.length > 0 && !debouncedQuery && (
        <section
          aria-label="Top 10 free MCP servers ranked"
          className="bg-daylight rounded-[15px] sm:rounded-[22px] p-3.5 sm:p-6 flex flex-col gap-3"
        >
          <h2 className="font-[var(--font-wallop)] font-extrabold text-[17.5px] sm:text-[24px] leading-[1.15] text-midnight-mouth">
            Top 10 free MCP servers, ranked
          </h2>
          <p className="font-[var(--font-inter)] text-[12px] sm:text-[13.5px] leading-[1.5] text-ink/80">
            Ranked by provider-maintained implementations first, then relevance, no-card access,
            and verification recency. Install commands and transport details live on each
            server&apos;s official page — open the listing to inspect before connecting.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left border-collapse">
              <caption className="sr-only">
                Top 10 free MCP servers for Claude and Cursor with card rules and verification dates
              </caption>
              <thead>
                <tr className="font-[var(--font-inter)] text-[11px] sm:text-[12px] text-ink/70">
                  <th scope="col" className="py-1.5 pr-2 font-semibold">#</th>
                  <th scope="col" className="py-1.5 pr-2 font-semibold">Server</th>
                  <th scope="col" className="py-1.5 font-semibold hidden sm:table-cell">Card rule</th>
                </tr>
              </thead>
              <tbody>
                {items.slice(0, 10).map((offer, idx) => (
                  <tr
                    key={offer.identity.slug}
                    className="border-t border-midnight-mouth/10 font-[var(--font-inter)] text-[12.5px] sm:text-[13.5px] text-ink"
                  >
                    <td className="py-2 pr-2 tabular-nums text-midnight-mouth font-semibold">{idx + 1}</td>
                    <td className="py-2 pr-2">
                      <a
                        href={`/offer/${offer.identity.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/offer/${offer.identity.slug}`);
                        }}
                        className="font-semibold text-midnight-mouth hover:underline underline-offset-4"
                      >
                        {offer.identity.name}
                      </a>{' '}
                      <span className="text-ink/70">by {offer.identity.provider}</span>
                    </td>
                    <td className="py-2 hidden sm:table-cell">
                      {formatCardRequirement(offer.access.requirements.card_required)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Live Offers Grid */}
      <section aria-label={`${collection.name} resources`} className="flex flex-col gap-3 sm:gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-[var(--font-wallop)] font-extrabold text-[17.5px] sm:text-[24px] text-midnight-mouth">
            {debouncedQuery
              ? `Matching "${debouncedQuery}" (${total.toLocaleString('en-US')})`
              : `Top ${collection.shortLabel} Resources (${total.toLocaleString('en-US')})`}
          </h2>
          {isTransitioning && (
            <span aria-live="polite" className="font-[var(--font-inter)] text-[12px] text-ink/65">Updating…</span>
          )}
        </div>

        {error && items.length > 0 && (
          <div
            role="status"
            className="bg-paper border border-midnight-mouth/15 rounded-[14px] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 font-[var(--font-inter)] text-[12.5px] sm:text-[13px] text-ink"
          >
            <span>Showing recently loaded results — the refresh failed.</span>
            <button
              type="button"
              onClick={retry}
              className="font-semibold text-midnight-mouth underline underline-offset-4 cursor-pointer min-h-[44px] inline-flex items-center"
            >
              Retry
            </button>
          </div>
        )}

        {error && items.length === 0 ? (
          <OffersErrorState message={error} onRetry={retry} onNavigate={onNavigate} />
        ) : isInitialLoading && items.length === 0 ? (
          <CardGridSkeleton count={6} />
        ) : items.length === 0 ? (
          <div className="bg-daylight rounded-[16px] sm:rounded-[24px] p-6 sm:p-10 text-center flex flex-col items-center gap-3">
            <p className="font-[var(--font-wallop)] font-bold text-[16px] sm:text-[20px] text-midnight-mouth">
              No tools matched &ldquo;{debouncedQuery}&rdquo; in this collection.
            </p>
            <button
              type="button"
              onClick={() => setLocalQuery('')}
              className="bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[13px] rounded-full px-4 py-2 spring-pill cursor-pointer"
            >
              Reset search filter
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
              {items.map((offer) => {
                const verdict = offer ? classifyTierGenerosity(offer) : null;
                const gBadge = verdict ? formatGenerosityBadge(verdict.label) : null;
                return (
                  <ResourceCard
                    key={offer.identity.slug}
                    offer={offer}
                    onNavigate={onNavigate}
                    badge={
                      gBadge
                        ? { label: `${gBadge.label} free tier`, color: gBadge.color }
                        : undefined
                    }
                  />
                );
              })}
            </div>
            <InfiniteLoadMore
              hasMore={hasMore}
              isFetchingMore={isFetchingMore}
              remainingCount={Math.max(0, total - items.length)}
              onLoadMore={loadMore}
            />
          </>
        )}
      </section>

      {/* Top-20 Markdown comparison export with attribution */}
      {collection && collectionMarkdown && (
        <section className="bg-daylight rounded-[16px] sm:rounded-[24px] p-4 sm:p-7 flex flex-col gap-3 sm:gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:items-start sm:justify-between">
            <div>
              <p className="font-[var(--font-mono)] font-bold text-[10.5px] sm:text-[11px] uppercase tracking-wider text-ink/65">
                Export comparison (Markdown)
              </p>
              <p className="font-[var(--font-inter)] text-[12px] sm:text-[13px] text-ink/80">
                Top {Math.min(20, summary?.total ?? items.length)} verified rows, in table order, with attribution.
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(collectionMarkdown);
                  setCopiedMarkdown(true);
                  setTimeout(() => setCopiedMarkdown(false), 2000);
                } catch {
                  // Clipboard API unavailable
                }
              }}
              className="bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[12.5px] rounded-full px-3.5 py-1.5 shrink-0 cursor-pointer spring-pill"
            >
              <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{copiedMarkdown ? 'Copied' : 'Copy Markdown'}</span>
            </button>
          </div>
          <pre className="font-mono text-[11px] sm:text-[11.5px] text-ink/70 bg-paper rounded-[10px] p-3 sm:p-4 overflow-x-auto whitespace-pre-wrap break-all border border-midnight-mouth/10">
            {collectionMarkdown}
          </pre>
        </section>
      )}

      {/* Visible FAQ Section (mirrors FAQPage JSON-LD 1:1) */}
      <section className="bg-daylight rounded-[16px] sm:rounded-[24px] p-4 sm:p-7 flex flex-col gap-3 sm:gap-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5 text-midnight-mouth shrink-0" aria-hidden="true" />
          <h2 className="font-[var(--font-wallop)] font-extrabold text-[17.5px] sm:text-[24px] leading-[1.15] text-midnight-mouth">
            Frequently Asked Questions
          </h2>
        </div>
        <dl className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-4">
          {collection.faqs.map((faq) => (
            <div
              key={faq.question}
              className="bg-paper rounded-[13px] sm:rounded-[18px] p-3.5 sm:p-5 flex flex-col gap-1.5"
            >
              <dt className="font-[var(--font-wallop)] font-bold text-[13.5px] sm:text-[15.5px] leading-[1.3] text-midnight-mouth">
                {faq.question}
              </dt>
              <dd className="font-[var(--font-inter)] text-[12px] sm:text-[13.5px] leading-[1.5] text-ink/85">
                {faq.answer}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Related Curated Collections */}
      {relatedCollections.length > 0 && (
        <section className="flex flex-col gap-3 sm:gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-[var(--font-wallop)] font-extrabold text-[17.5px] sm:text-[24px] text-midnight-mouth">
              Related Free Developer Stacks
            </h2>
            <a
              href="/collections"
              onClick={(e) => go(e, '/collections')}
              className="font-[var(--font-wallop)] font-semibold text-[12.5px] sm:text-[14px] text-midnight-mouth hover:underline underline-offset-4 inline-flex items-center gap-1"
            >
              <span>View all collections</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {relatedCollections.map((rel) => {
              const href = `/collections/${rel.slug}`;
              return (
                <a
                  key={rel.slug}
                  href={href}
                  onClick={(e) => go(e, href)}
                  onMouseEnter={() => prefetchRouteWithData(href)}
                  className="bg-daylight rounded-[14px] sm:rounded-[20px] p-3.5 sm:p-5 flex flex-col justify-between gap-2 border border-midnight-mouth/8 hover:border-midnight-mouth/25 transition-colors"
                >
                  <div>
                    <p className="font-[var(--font-wallop)] font-bold text-[14px] sm:text-[16px] text-midnight-mouth leading-[1.25]">
                      {rel.name}
                    </p>
                    <p className="font-[var(--font-inter)] text-[12px] sm:text-[13px] text-ink/75 mt-1 line-clamp-2">
                      {rel.heroSummary}
                    </p>
                  </div>
                  <span className="font-[var(--font-wallop)] font-semibold text-[12px] text-midnight-mouth inline-flex items-center gap-1 pt-1">
                    <span>Open guide</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </span>
                </a>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
