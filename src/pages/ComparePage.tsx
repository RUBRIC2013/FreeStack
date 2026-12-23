import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Scale,
  Search,
  X,
} from 'lucide-react';
import type { Offer } from '../types/resource';
import { COMPARISON_HUBS, getComparisonHubBySlug } from '../lib/seo/seoHubs';
import { fetchOfferDetailApi } from '../lib/data/resources';
import { formatSlugLabel, getHubOfferLogo } from '../lib/seo/hubLogos';
import { buildCompareSearch, parseCompareParams } from '../lib/compare/compareState';
import { filterPickerRows, type PickerIndexRow } from '../lib/compare/pickerSchema';
import { useDebouncedValue } from '../lib/data/useOffersApi';
import { CompareBuilder, useLazyPickerIndex } from '../components/compare/CompareBuilder';
import { getCategoryBgClass } from '../components/illustrations/TocaStickers';
import { ErrorFallbackPage } from '../components/layout/ErrorFallbackPage';
import {
  HubBackButton,
  HubFaqAccordion,
  HubLogoTile,
} from '../components/offers/HubLogoTile';

interface ComparePageProps {
  slug?: string;
  onNavigate: (path: string, options?: { replace?: boolean; scrollTop?: boolean }) => void;
  onBack?: (fallbackPath?: string) => void;
}

const INDEX_FAQS = [
  {
    question: 'How are these head-to-head comparisons built?',
    answer:
      'Every row — credit card rules, pricing model, free tier limits, validity, and verification date — comes directly from each tool’s verified FreeStack catalog record.',
  },
  {
    question: 'Are any comparisons sponsored?',
    answer:
      'No. FreeStack accepts zero paid placements or affiliate fees. Always confirm current limits via the linked official documentation before deploying.',
  },
];

function cardLabel(offer: Offer | null): string {
  if (!offer) return 'Check listing';
  const r = offer.access.requirements.card_required;
  if (r === 'not_required') return 'No card required';
  if (r === 'required') return 'Card required';
  return 'Unconfirmed — check official docs';
}

function formatLimitsList(offer: Offer | null): string[] {
  if (!offer) return [];
  if (offer.access.free_limits.length === 0) return ['Free access tier'];
  return offer.access.free_limits.map(
    (l) =>
      `${l.name}: ${l.value === null ? 'See official docs' : String(l.value)}${
        l.period ? ` (${l.period})` : ''
      }`
  );
}

function formatValidity(offer: Offer | null): string {
  if (!offer) return 'Check listing';
  const type = offer.access.validity.type.replace(/_/g, ' ');
  return offer.access.validity.duration ? `${type} (${offer.access.validity.duration})` : type;
}

function formatAccountRule(offer: Offer | null): string {
  return offer ? offer.access.requirements.account_required.replace(/_/g, ' ') : 'Check listing';
}

function formatEligibility(offer: Offer | null): string {
  if (!offer) return 'Check listing';
  const parts = [
    `Student access: ${offer.eligibility.student_access.replace(/_/g, ' ')}`,
    `Regions: ${
      offer.eligibility.regions.length > 0 ? offer.eligibility.regions.join(', ') : 'unknown'
    }`,
  ];
  if (offer.eligibility.region_limits) parts.push(`Region limits: ${offer.eligibility.region_limits}`);
  if (offer.eligibility.conditions) parts.push(`Conditions: ${offer.eligibility.conditions}`);
  return parts.join('; ');
}

function formatNotes(offer: Offer | null): string {
  if (!offer) return 'Check listing';
  const parts: string[] = [];
  if (offer.access.requirements.payment_method_notes) {
    parts.push(`Payment notes: ${offer.access.requirements.payment_method_notes}`);
  }
  if (offer.access.restrictions.length > 0) {
    parts.push(`Key restrictions: ${offer.access.restrictions.join('; ')}`);
  }
  if (offer.classification.tags.length > 0) {
    parts.push(`Tags: ${offer.classification.tags.join(', ')}`);
  }
  return parts.length > 0 ? parts.join('; ') : '—';
}

function shortCompareLabel(heading: string): string {
  return heading.replace(/\s+[—-]\s+.*$/, '').trim();
}

export function ComparePage({ slug, onNavigate, onBack }: ComparePageProps) {
  const hub = slug ? getComparisonHubBySlug(slug) : undefined;
  const [leftOffer, setLeftOffer] = useState<Offer | null>(null);
  const [rightOffer, setRightOffer] = useState<Offer | null>(null);
  const picker = useLazyPickerIndex();

  // Track popstate directly so Back/Forward stays in sync even if parent skips passing searchParams.
  const [searchTick, setSearchTick] = useState(0);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPop = () => setSearchTick((t) => t + 1);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const currentSearch =
    typeof window !== 'undefined' ? window.location.search : '';
  const parsedParams = useMemo(
    () => parseCompareParams(currentSearch),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentSearch, searchTick, slug]
  );

  const [guideQuery, setGuideQuery] = useState<string>(() => parsedParams.q);
  const debouncedGuideQuery = useDebouncedValue(guideQuery, 150);
  const userEditedQueryRef = useRef(false);

  // Sync search input when browser Back/Forward changes `?q=` externally.
  useEffect(() => {
    if (!hub && !slug && !userEditedQueryRef.current) {
      setGuideQuery((prev) => (prev.trim() === parsedParams.q ? prev : parsedParams.q));
    }
  }, [parsedParams.q, hub, slug]);

  // Keep `?q=` synced via History API replace ONLY after explicit user typing (avoids fighting Back/Forward).
  useEffect(() => {
    if (hub || slug || typeof window === 'undefined') return;
    if (!userEditedQueryRef.current) return;
    const trimmed = debouncedGuideQuery.trim();
    if (trimmed !== guideQuery.trim()) return;
    userEditedQueryRef.current = false;
    if (trimmed === parsedParams.q) return;
    const nextSearch = buildCompareSearch(parsedParams.slugs, trimmed);
    onNavigate(`/compare${nextSearch}`, { replace: true, scrollTop: false });
  }, [debouncedGuideQuery, guideQuery, hub, slug, parsedParams.q, parsedParams.slugs, onNavigate]);

  const handleChangeSlugs = useCallback(
    (nextSlugs: string[], options?: { replace?: boolean; scrollTop?: boolean }) => {
      const nextSearch = buildCompareSearch(nextSlugs, guideQuery.trim());
      onNavigate(`/compare${nextSearch}`, {
        replace: options?.replace ?? false,
        scrollTop: options?.scrollTop ?? false,
      });
    },
    [guideQuery, onNavigate]
  );

  const filteredHubs = useMemo(() => {
    const q = debouncedGuideQuery.trim().toLowerCase();
    if (!q) return COMPARISON_HUBS;
    const tokens = q.split(/\s+/).filter(Boolean);
    return COMPARISON_HUBS.filter((item) => {
      const haystack = [
        item.slug,
        item.title,
        item.heading,
        item.summary,
        item.verdict,
        item.leftSlug,
        item.rightSlug,
        formatSlugLabel(item.leftSlug),
        formatSlugLabel(item.rightSlug),
        item.accentColor,
      ]
        .join(' ')
        .toLowerCase();
      return tokens.every((t) => haystack.includes(t));
    });
  }, [debouncedGuideQuery]);

  const customPairSuggestions = useMemo(() => {
    const raw = debouncedGuideQuery.trim();
    if (raw.length < 2 || !picker.rows) return { pairs: [], tools: [] };

    const vsParts = raw.split(/\s+(?:vs\.?|versus|and)\s+/i).map((s) => s.trim()).filter(Boolean);
    const pairs: Array<{ leftSlug: string; leftName: string; rightSlug: string; rightName: string }> = [];
    const pairKeys = new Set<string>();

    const pushPair = (l: PickerIndexRow, r: PickerIndexRow) => {
      if (l[0] === r[0]) return;
      const key = [l[0], r[0]].sort().join('|');
      if (pairKeys.has(key)) return;
      pairKeys.add(key);
      pairs.push({ leftSlug: l[0], leftName: l[1], rightSlug: r[0], rightName: r[1] });
    };

    if (vsParts.length >= 2) {
      const leftMatches = filterPickerRows(picker.rows, vsParts[0], { limit: 3 });
      const rightMatches = filterPickerRows(picker.rows, vsParts[1], { limit: 3 });
      if (leftMatches[0] && rightMatches[0]) {
        pushPair(leftMatches[0], rightMatches[0]);
      }
      if (leftMatches[0] && rightMatches[1]) {
        pushPair(leftMatches[0], rightMatches[1]);
      }
      if (leftMatches[1] && rightMatches[0]) {
        pushPair(leftMatches[1], rightMatches[0]);
      }
    }

    const toolMatches = filterPickerRows(picker.rows, vsParts.length >= 2 ? vsParts[0] : raw, {
      limit: 6,
    });
    if (pairs.length === 0 && toolMatches.length >= 2) {
      pushPair(toolMatches[0], toolMatches[1]);
      if (toolMatches[2]) pushPair(toolMatches[0], toolMatches[2]);
    }

    return {
      pairs: pairs.slice(0, 3),
      tools: toolMatches.slice(0, 5),
    };
  }, [debouncedGuideQuery, picker.rows]);

  useEffect(() => {
    if (!hub) return;
    let active = true;
    const controller = new AbortController();
    setLeftOffer(null);
    setRightOffer(null);
    Promise.all([
      fetchOfferDetailApi(hub.leftSlug, controller.signal).catch(() => null),
      fetchOfferDetailApi(hub.rightSlug, controller.signal).catch(() => null),
    ]).then(([lData, rData]) => {
      if (!active) return;
      setLeftOffer(lData?.offer ?? null);
      setRightOffer(rData?.offer ?? null);
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [hub]);

  const go = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  if (slug && !hub) {
    return (
      <ErrorFallbackPage
        explicitVariant="not_found"
        notFound
        onNavigate={onNavigate}
        onBack={() => (onBack ? onBack('/compare') : onNavigate('/compare'))}
        backLabel="All comparisons"
        backHref="/compare"
      />
    );
  }

  // Index View (/compare)
  if (!hub) {
    const hasSearchQuery = debouncedGuideQuery.trim().length >= 2;
    return (
      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 sm:pt-5 pb-8 sm:pb-12 flex flex-col gap-4 sm:gap-7">
        <section className="bg-bubblegum-pink rounded-[16px] sm:rounded-[26px] p-3.5 sm:p-7 md:p-9">
          <div className="flex flex-col gap-2.5 sm:gap-3.5 max-w-3xl">
            <HubBackButton label="Back" fallbackHref="/" onBack={onBack} onNavigate={onNavigate} />
            <h1 className="font-[var(--font-wallop)] font-extrabold text-[22px] sm:text-[36px] lg:text-[44px] leading-[1.06] sm:leading-[1.04] tracking-[-0.03em] text-midnight-mouth">
              Developer Tool Comparisons: Free Tiers, Limits &amp; Pricing
            </h1>
            <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[15px] leading-[1.45] sm:leading-[1.5] text-ink max-w-2xl">
              Compare any 2 or 3 free tiers side by side, or browse verified head-to-head guides for popular databases, hosts, AI APIs, auth, and automation tools.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11.5px] sm:text-[12.5px] font-[var(--font-wallop)] font-semibold text-midnight-mouth">
              <span className="inline-flex items-center gap-1 bg-paper/90 rounded-full px-2.5 py-1">
                <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                {COMPARISON_HUBS.length} curated guides
              </span>
              <span className="inline-flex items-center gap-1 bg-paper/90 rounded-full px-2.5 py-1">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Live catalog data
              </span>
            </div>
          </div>
        </section>

        <CompareBuilder
          slugs={parsedParams.slugs}
          query={guideQuery}
          onChangeSlugs={handleChangeSlugs}
          onNavigate={onNavigate}
          pickerState={picker}
          syncRobotsMeta
        />

        {/* Curated comparison guides with instant search + custom pair suggestions */}
        <section aria-label="Curated free tier comparison guides" className="flex flex-col gap-3 sm:gap-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-4">
            <div>
              <h2 className="font-[var(--font-wallop)] font-extrabold text-[19px] sm:text-[26px] leading-[1.12] tracking-[-0.025em] text-midnight-mouth">
                Curated comparison guides
              </h2>
              <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[14px] text-ink/75 mt-0.5">
                Verified matchups with editorial verdicts and FAQs.
              </p>
            </div>

            <div className="relative w-full sm:w-[320px] md:w-[360px] shrink-0">
              <Search
                className="w-4 h-4 text-ink/55 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                data-testid="compare-guides-search"
                aria-label="Filter curated comparison guides or suggest custom pairs"
                value={guideQuery}
                onFocus={picker.ensureLoaded}
                onChange={(e) => {
                  picker.ensureLoaded();
                  userEditedQueryRef.current = true;
                  setGuideQuery(e.target.value);
                }}
                placeholder="Search guides (e.g. supabase vs neon)…"
                className="w-full text-[16px] leading-[1.25] font-[var(--font-inter)] text-midnight-mouth placeholder:text-ink/50 bg-daylight border border-midnight-mouth/15 focus:border-midnight-mouth rounded-full pl-10 pr-9 py-2 min-h-[44px]"
              />
              {guideQuery && (
                <button
                  type="button"
                  aria-label="Clear comparison search"
                  onClick={() => {
                    userEditedQueryRef.current = false;
                    setGuideQuery('');
                    const nextSearch = buildCompareSearch(parsedParams.slugs, '');
                    onNavigate(`/compare${nextSearch}`, { replace: true, scrollTop: false });
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full inline-flex items-center justify-center text-ink/60 hover:text-midnight-mouth hover:bg-paper cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {hasSearchQuery &&
            (customPairSuggestions.pairs.length > 0 || customPairSuggestions.tools.length > 0) && (
              <div
                data-testid="compare-custom-suggestions"
                className="bg-daylight rounded-[16px] p-3 sm:p-4 border border-midnight-mouth/10 flex flex-col gap-2"
              >
                <p className="font-[var(--font-wallop)] font-bold text-[12px] sm:text-[12.5px] text-midnight-mouth">
                  Jump to a custom comparison from the catalog
                </p>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {customPairSuggestions.pairs.map((p) => {
                    const href = `/compare${buildCompareSearch([p.leftSlug, p.rightSlug])}`;
                    return (
                      <a
                        key={`${p.leftSlug}-${p.rightSlug}`}
                        href={href}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(href, { scrollTop: false });
                          document.getElementById('compare-builder')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="inline-flex items-center gap-1.5 bg-sunshine-yellow/75 hover:bg-sunshine-yellow text-midnight-mouth border border-midnight-mouth/15 rounded-full px-3 py-1.5 min-h-[34px] font-[var(--font-wallop)] font-bold text-[12px] transition-colors"
                      >
                        <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {p.leftName} vs {p.rightName}
                        </span>
                        <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>
                    );
                  })}
                  {customPairSuggestions.tools.map((row) => {
                    const href = `/compare${buildCompareSearch([row[0]])}`;
                    return (
                      <a
                        key={row[0]}
                        href={href}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(href, { scrollTop: false });
                          document.getElementById('compare-builder')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="inline-flex items-center gap-1.5 bg-paper hover:bg-sky-blue/35 text-midnight-mouth border border-midnight-mouth/12 rounded-full pl-1.5 pr-3 py-1 min-h-[34px] font-[var(--font-wallop)] font-semibold text-[12px] transition-colors"
                      >
                        <HubLogoTile
                          src={getHubOfferLogo(row[0])}
                          alt=""
                          fallbackLabel={row[2] || row[1]}
                          size="xs"
                        />
                        <span className="truncate max-w-[180px]">{row[1]}</span>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

          {filteredHubs.length === 0 ? (
            <div className="bg-daylight rounded-[16px] p-5 border border-midnight-mouth/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="font-[var(--font-inter)] text-[13.5px] text-ink/85">
                No curated guides match &ldquo;{debouncedGuideQuery.trim()}&rdquo;. Pick any 2 tools in the custom comparison builder above.
              </p>
              <button
                type="button"
                onClick={() => {
                  userEditedQueryRef.current = false;
                  setGuideQuery('');
                  const nextSearch = buildCompareSearch(parsedParams.slugs, '');
                  onNavigate(`/compare${nextSearch}`, { replace: true, scrollTop: false });
                }}
                className="self-start sm:self-auto shrink-0 bg-paper text-midnight-mouth border border-midnight-mouth/15 font-[var(--font-wallop)] font-semibold text-[12.5px] rounded-full px-3.5 py-1.5 min-h-[36px] cursor-pointer hover:bg-sunshine-yellow/60"
              >
                Reset search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
              {filteredHubs.map((item) => {
                const leftName = formatSlugLabel(item.leftSlug);
                const rightName = formatSlugLabel(item.rightSlug);
                return (
                  <a
                    key={item.slug}
                    href={`/compare/${item.slug}`}
                    onClick={(e) => go(e, `/compare/${item.slug}`)}
                    className={`${getCategoryBgClass(item.accentColor)} rounded-[16px] sm:rounded-[22px] p-3.5 sm:p-5 flex flex-col justify-between gap-3 spring-card group`}
                  >
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-center gap-2.5">
                        <HubLogoTile
                          src={getHubOfferLogo(item.leftSlug)}
                          alt={`${leftName} logo`}
                          fallbackLabel={leftName}
                          size="md"
                        />
                        <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-paper text-midnight-mouth font-[var(--font-mono)] font-bold text-[10.5px] uppercase tracking-wider shrink-0">
                          vs
                        </span>
                        <HubLogoTile
                          src={getHubOfferLogo(item.rightSlug)}
                          alt={`${rightName} logo`}
                          fallbackLabel={rightName}
                          size="md"
                        />
                      </div>
                      <div>
                        <h3 className="font-[var(--font-wallop)] font-extrabold text-[17px] sm:text-[19px] leading-[1.18] text-midnight-mouth group-hover:underline underline-offset-4">
                          {shortCompareLabel(item.heading)}
                        </h3>
                        <p className="font-[var(--font-inter)] text-[12px] sm:text-[13px] leading-[1.42] text-ink/85 mt-1 line-clamp-2">
                          {item.summary}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-midnight-mouth/10 font-[var(--font-wallop)] font-bold text-[12px] sm:text-[13px] text-midnight-mouth">
                      <span>Compare limits</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
                    </div>
                  </a>
                );
              })}
            </div>
          )}
        </section>

        <HubFaqAccordion faqs={INDEX_FAQS} defaultOpenFirst={false} />
      </div>
    );
  }

  // Detail View (/compare/:slug)
  const leftName = leftOffer?.identity.name ?? formatSlugLabel(hub.leftSlug);
  const rightName = rightOffer?.identity.name ?? formatSlugLabel(hub.rightSlug);
  const leftLimits = formatLimitsList(leftOffer);
  const rightLimits = formatLimitsList(rightOffer);

  return (
    <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 sm:pt-5 pb-8 sm:pb-12 flex flex-col gap-4 sm:gap-7">
      <section className={`${getCategoryBgClass(hub.accentColor)} rounded-[16px] sm:rounded-[26px] p-3.5 sm:p-7 md:p-9`}>
        <div className="flex flex-col gap-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <HubBackButton
              label="Back"
              fallbackHref="/compare"
              onBack={onBack}
              onNavigate={onNavigate}
            />
            <a
              href="/compare"
              onClick={(e) => go(e, '/compare')}
              className="inline-flex items-center bg-paper/80 text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[12.5px] rounded-full px-3 py-1.5 min-h-[34px] hover:bg-paper transition-colors"
            >
              All comparisons
            </a>
            <a
              href={`/compare${buildCompareSearch([hub.leftSlug, hub.rightSlug])}`}
              onClick={(e) => go(e, `/compare${buildCompareSearch([hub.leftSlug, hub.rightSlug])}`)}
              className="inline-flex items-center gap-1.5 bg-paper text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[12.5px] rounded-full px-3 py-1.5 min-h-[34px] hover:bg-sunshine-yellow transition-colors"
            >
              <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Customize / add 3rd tool</span>
            </a>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4 pt-0.5">
            <HubLogoTile
              src={leftOffer?.identity.logo_url || getHubOfferLogo(hub.leftSlug)}
              alt={`${leftName} logo`}
              fallbackLabel={leftName}
              size="lg"
            />
            <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full bg-paper text-midnight-mouth font-[var(--font-mono)] font-extrabold text-[11.5px] sm:text-[13px] uppercase tracking-wider shrink-0">
              VS
            </span>
            <HubLogoTile
              src={rightOffer?.identity.logo_url || getHubOfferLogo(hub.rightSlug)}
              alt={`${rightName} logo`}
              fallbackLabel={rightName}
              size="lg"
            />
          </div>

          <h1 className="font-[var(--font-wallop)] font-extrabold text-[21px] sm:text-[34px] lg:text-[42px] leading-[1.06] sm:leading-[1.04] tracking-[-0.03em] text-midnight-mouth">
            {hub.heading}
          </h1>
          <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[15px] leading-[1.45] sm:leading-[1.5] text-ink max-w-2xl">
            {hub.summary}
          </p>
        </div>
      </section>

      {/* Mobile stacked side-by-side summary cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-4 md:hidden" aria-label="Tool comparison summary">
        {[
          { offer: leftOffer, slug: hub.leftSlug, name: leftName, limits: leftLimits },
          { offer: rightOffer, slug: hub.rightSlug, name: rightName, limits: rightLimits },
        ].map((side) => (
          <div key={side.slug} className="bg-daylight rounded-[16px] p-3.5 flex flex-col gap-2.5 border border-midnight-mouth/8">
            <div className="flex items-center gap-2.5">
              <HubLogoTile
                src={side.offer?.identity.logo_url || getHubOfferLogo(side.slug)}
                alt={`${side.name} logo`}
                fallbackLabel={side.name}
                size="sm"
              />
              <div className="min-w-0">
                <h2 className="font-[var(--font-wallop)] font-extrabold text-[15.5px] text-midnight-mouth leading-tight">
                  {side.name}
                </h2>
                <p className="font-[var(--font-inter)] text-[11.5px] text-ink/70 capitalize">
                  {side.offer?.classification.pricing_model.replace(/_/g, ' ') ?? 'Verified free tier'}
                </p>
              </div>
            </div>
            {side.offer && (
              <p className="font-[var(--font-inter)] text-[12px] leading-[1.45] text-ink/85">
                {side.offer.description}
              </p>
            )}
            <div className="flex flex-wrap gap-1.5 text-[11px] font-[var(--font-wallop)] font-semibold">
              <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2.5 py-0.5 text-midnight-mouth">
                <CreditCard className="w-3 h-3" aria-hidden="true" />
                {cardLabel(side.offer)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2.5 py-0.5 text-midnight-mouth">
                Account: {formatAccountRule(side.offer)}
              </span>
              {side.offer && (
                <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2.5 py-0.5 text-midnight-mouth capitalize">
                  {formatValidity(side.offer)}
                </span>
              )}
            </div>
            {side.limits.length > 0 && (
              <ul className="bg-paper rounded-[10px] p-2.5 flex flex-col gap-1 text-[12px] font-[var(--font-inter)] text-ink/90">
                {side.limits.map((line, index) => (
                  <li key={index}>• {line}</li>
                ))}
              </ul>
            )}
            {side.offer && (
              <div className="flex flex-col gap-1 text-[11.5px] font-[var(--font-inter)] text-ink/80">
                <p>
                  <span className="font-semibold text-midnight-mouth">Category:</span>{' '}
                  {side.offer.classification.category} / {side.offer.classification.subcategory}
                </p>
                <p>
                  <span className="font-semibold text-midnight-mouth">Eligibility:</span>{' '}
                  {formatEligibility(side.offer)}
                </p>
                <p>
                  <span className="font-semibold text-midnight-mouth">Notes &amp; tags:</span>{' '}
                  {formatNotes(side.offer)}
                </p>
              </div>
            )}
            <div className="flex items-center gap-3 pt-0.5">
              <a
                href={`/offer/${side.slug}`}
                onClick={(e) => go(e, `/offer/${side.slug}`)}
                className="inline-flex items-center gap-1 font-[var(--font-wallop)] font-bold text-[12.5px] text-midnight-mouth underline underline-offset-4"
              >
                <span>Full limits</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              {side.offer?.links.official && (
                <a
                  href={side.offer.links.official}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-[var(--font-inter)] text-[12px] text-ink/75 hover:text-midnight-mouth"
                >
                  <span>Official docs</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        ))}
      </section>

      {/* Desktop clean side-by-side matrix */}
      <section className="hidden md:block bg-daylight rounded-[24px] p-6 overflow-x-auto border border-midnight-mouth/8">
        <table className="w-full min-w-[600px] text-left border-collapse">
          <thead>
            <tr className="border-b border-midnight-mouth/15">
              <th className="py-3 pr-4 font-[var(--font-wallop)] font-bold text-[13px] text-ink/70 w-[22%]">
                Attribute
              </th>
              {[
                { slug: hub.leftSlug, name: leftName, offer: leftOffer },
                { slug: hub.rightSlug, name: rightName, offer: rightOffer },
              ].map((side) => (
                <th key={side.slug} className="py-3 px-4 font-[var(--font-wallop)] font-extrabold text-[15px] text-midnight-mouth w-[39%]">
                  <div className="flex items-center gap-2.5">
                    <HubLogoTile
                      src={side.offer?.identity.logo_url || getHubOfferLogo(side.slug)}
                      alt={`${side.name} logo`}
                      fallbackLabel={side.name}
                      size="sm"
                    />
                    <span>{side.name}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="font-[var(--font-inter)] text-[13.5px] text-ink/90">
            <tr className="border-b border-midnight-mouth/10">
              <td className="py-3.5 pr-4 font-semibold text-midnight-mouth">Credit card rule</td>
              <td className="py-3.5 px-4">{cardLabel(leftOffer)}</td>
              <td className="py-3.5 px-4">{cardLabel(rightOffer)}</td>
            </tr>
            <tr className="border-b border-midnight-mouth/10">
              <td className="py-3.5 pr-4 font-semibold text-midnight-mouth">Pricing model</td>
              <td className="py-3.5 px-4 capitalize">
                {leftOffer?.classification.pricing_model.replace(/_/g, ' ') ?? 'Check listing'}
              </td>
              <td className="py-3.5 px-4 capitalize">
                {rightOffer?.classification.pricing_model.replace(/_/g, ' ') ?? 'Check listing'}
              </td>
            </tr>
            <tr className="border-b border-midnight-mouth/10">
              <td className="py-3.5 pr-4 font-semibold text-midnight-mouth">Account rule</td>
              <td className="py-3.5 px-4">{formatAccountRule(leftOffer)}</td>
              <td className="py-3.5 px-4">{formatAccountRule(rightOffer)}</td>
            </tr>
            <tr className="border-b border-midnight-mouth/10">
              <td className="py-3.5 pr-4 font-semibold text-midnight-mouth align-top">Free tier limits</td>
              <td className="py-3.5 px-4 align-top">
                {leftLimits.length > 0 ? (
                  <ul className="space-y-1">
                    {leftLimits.map((l, index) => <li key={index}>• {l}</li>)}
                  </ul>
                ) : 'See official listing'}
              </td>
              <td className="py-3.5 px-4 align-top">
                {rightLimits.length > 0 ? (
                  <ul className="space-y-1">
                    {rightLimits.map((l, index) => <li key={index}>• {l}</li>)}
                  </ul>
                ) : 'See official listing'}
              </td>
            </tr>
            <tr className="border-b border-midnight-mouth/10">
              <td className="py-3.5 pr-4 font-semibold text-midnight-mouth">Validity</td>
              <td className="py-3.5 px-4 capitalize">{formatValidity(leftOffer)}</td>
              <td className="py-3.5 px-4 capitalize">{formatValidity(rightOffer)}</td>
            </tr>
            <tr className="border-b border-midnight-mouth/10">
              <td className="py-3.5 pr-4 font-semibold text-midnight-mouth align-top">Description</td>
              <td className="py-3.5 px-4 align-top">{leftOffer?.description ?? 'Check listing'}</td>
              <td className="py-3.5 px-4 align-top">{rightOffer?.description ?? 'Check listing'}</td>
            </tr>
            <tr className="border-b border-midnight-mouth/10">
              <td className="py-3.5 pr-4 font-semibold text-midnight-mouth align-top">Eligibility</td>
              <td className="py-3.5 px-4 align-top">{formatEligibility(leftOffer)}</td>
              <td className="py-3.5 px-4 align-top">{formatEligibility(rightOffer)}</td>
            </tr>
            <tr className="border-b border-midnight-mouth/10">
              <td className="py-3.5 pr-4 font-semibold text-midnight-mouth align-top">Notes &amp; tags</td>
              <td className="py-3.5 px-4 align-top">{formatNotes(leftOffer)}</td>
              <td className="py-3.5 px-4 align-top">{formatNotes(rightOffer)}</td>
            </tr>
            <tr>
              <td className="py-3.5 pr-4 font-semibold text-midnight-mouth">Links</td>
              {[
                { slug: hub.leftSlug, offer: leftOffer },
                { slug: hub.rightSlug, offer: rightOffer },
              ].map((side) => (
                <td key={side.slug} className="py-3.5 px-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={`/offer/${side.slug}`}
                      onClick={(e) => go(e, `/offer/${side.slug}`)}
                      className="inline-flex items-center gap-1 font-semibold text-midnight-mouth underline underline-offset-4"
                    >
                      <span>Full details</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                    {side.offer?.links.official && (
                      <a
                        href={side.offer.links.official}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-ink/75 hover:text-midnight-mouth"
                      >
                        <span>Official docs</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </section>

      <section className="bg-daylight rounded-[16px] sm:rounded-[22px] p-3.5 sm:p-6 flex flex-col gap-1.5 border border-midnight-mouth/8">
        <h2 className="font-[var(--font-wallop)] font-extrabold text-[17px] sm:text-[21px] text-midnight-mouth">
          Quick verdict
        </h2>
        <p className="font-[var(--font-inter)] text-[13px] sm:text-[14.5px] leading-[1.5] text-ink/90 max-w-4xl">
          {hub.verdict}
        </p>
      </section>

      <HubFaqAccordion faqs={hub.faqs} defaultOpenFirst />
    </div>
  );
}
