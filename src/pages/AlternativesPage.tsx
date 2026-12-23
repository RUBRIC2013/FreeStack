import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  Scale,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { Offer } from '../types/resource';
import {
  ALTERNATIVE_HUBS,
  getAlternativeHubBySlug,
  type AlternativeHubDefinition,
} from '../lib/seo/seoHubs';
import { fetchOfferDetailApi } from '../lib/data/resources';
import { loadPickerIndex } from '../lib/data/pickerIndex';
import {
  PICKER_CARD,
  PICKER_FLAGS,
  filterPickerRows,
  hasPickerFlag,
  type PickerIndexRow,
} from '../lib/compare/pickerSchema';
import {
  formatSlugLabel,
  getHubOfferLogo,
  getTargetToolLogo,
} from '../lib/seo/hubLogos';
import { getCategoryBgClass } from '../components/illustrations/TocaStickers';
import { ErrorFallbackPage } from '../components/layout/ErrorFallbackPage';
import { OfferLogo } from '../components/offers/OfferLogo';
import {
  HubBackButton,
  HubFaqAccordion,
  HubLogoTile,
} from '../components/offers/HubLogoTile';

interface AlternativesPageProps {
  slug?: string;
  onNavigate: (path: string) => void;
  onBack?: (fallbackPath?: string) => void;
}

type AltFilterId =
  | 'all'
  | 'no-card'
  | 'open-source'
  | 'eu-friendly'
  | 'ai-coding'
  | 'cloud-db'
  | 'productivity-design';

const ALT_FILTER_PILLS: readonly { id: AltFilterId; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'no-card', label: 'No Card' },
  { id: 'open-source', label: 'Open Source' },
  { id: 'eu-friendly', label: 'EU-Friendly' },
  { id: 'ai-coding', label: 'AI & Coding' },
  { id: 'cloud-db', label: 'Cloud & DB' },
  { id: 'productivity-design', label: 'Productivity & Design' },
];

type HubDomainGroup = 'ai-coding' | 'cloud-db' | 'productivity-design';

/**
 * Fallback domain, EU tag, & card classification derived strictly from verified
 * catalog categories/card rules so pills work instantaneously before `picker-index.json` loads.
 * Only explicitly EU-curated hubs carry `eu: true`.
 */
const STATIC_HUB_META: Readonly<
  Record<
    string,
    { domain: HubDomainGroup; allNoCard: boolean; hasOpenSource: boolean; eu?: boolean }
  >
> = {
  'claude-code': { domain: 'ai-coding', allNoCard: true, hasOpenSource: true },
  cursor: { domain: 'ai-coding', allNoCard: false, hasOpenSource: true },
  'github-copilot': { domain: 'ai-coding', allNoCard: true, hasOpenSource: true },
  codex: { domain: 'ai-coding', allNoCard: true, hasOpenSource: true },
  'gemini-cli': { domain: 'ai-coding', allNoCard: true, hasOpenSource: true },
  chatgpt: { domain: 'ai-coding', allNoCard: true, hasOpenSource: true },
  midjourney: { domain: 'ai-coding', allNoCard: true, hasOpenSource: true },
  photoshop: { domain: 'productivity-design', allNoCard: true, hasOpenSource: true },
  canva: { domain: 'productivity-design', allNoCard: true, hasOpenSource: true },
  'ms-office': { domain: 'productivity-design', allNoCard: true, hasOpenSource: true },
  'eu-alternatives': { domain: 'cloud-db', allNoCard: false, hasOpenSource: true, eu: true },
  'openai-api': { domain: 'ai-coding', allNoCard: true, hasOpenSource: false },
  'google-analytics': { domain: 'ai-coding', allNoCard: true, hasOpenSource: true },
  lovable: { domain: 'ai-coding', allNoCard: true, hasOpenSource: true },
  replit: { domain: 'ai-coding', allNoCard: true, hasOpenSource: false },
  retool: { domain: 'productivity-design', allNoCard: true, hasOpenSource: true },
  elevenlabs: { domain: 'ai-coding', allNoCard: true, hasOpenSource: true },
  pinecone: { domain: 'cloud-db', allNoCard: true, hasOpenSource: true },
  sendgrid: { domain: 'cloud-db', allNoCard: true, hasOpenSource: true },
  'google-maps-api': { domain: 'cloud-db', allNoCard: true, hasOpenSource: true },
  postman: { domain: 'ai-coding', allNoCard: true, hasOpenSource: true },
  sentry: { domain: 'ai-coding', allNoCard: true, hasOpenSource: true },
  datadog: { domain: 'ai-coding', allNoCard: true, hasOpenSource: true },
  heroku: { domain: 'cloud-db', allNoCard: false, hasOpenSource: true },
  vercel: { domain: 'cloud-db', allNoCard: true, hasOpenSource: false },
  railway: { domain: 'cloud-db', allNoCard: true, hasOpenSource: true },
  firebase: { domain: 'cloud-db', allNoCard: true, hasOpenSource: true },
  auth0: { domain: 'cloud-db', allNoCard: true, hasOpenSource: true },
  mongodb: { domain: 'cloud-db', allNoCard: true, hasOpenSource: true },
  redis: { domain: 'cloud-db', allNoCard: true, hasOpenSource: true },
  'docker-desktop': { domain: 'cloud-db', allNoCard: true, hasOpenSource: true },
  ngrok: { domain: 'cloud-db', allNoCard: true, hasOpenSource: true },
  supabase: { domain: 'cloud-db', allNoCard: true, hasOpenSource: true },
  'aws-free-tier': { domain: 'cloud-db', allNoCard: false, hasOpenSource: true },
  notion: { domain: 'productivity-design', allNoCard: true, hasOpenSource: true },
  figma: { domain: 'productivity-design', allNoCard: true, hasOpenSource: true },
  zapier: { domain: 'productivity-design', allNoCard: true, hasOpenSource: true },
  jira: { domain: 'productivity-design', allNoCard: true, hasOpenSource: true },
  airtable: { domain: 'productivity-design', allNoCard: true, hasOpenSource: true },
  slack: { domain: 'productivity-design', allNoCard: true, hasOpenSource: true },
  confluence: { domain: 'productivity-design', allNoCard: true, hasOpenSource: true },
};

const INDEX_FAQS = [
  {
    question: 'Are all alternatives listed here genuinely free?',
    answer:
      'Yes. Every alternative links directly to a verified FreeStack listing with its documented free tier, open-source license, or permanent free plan — expiring trial-only offers are excluded.',
  },
  {
    question: 'Do you show credit card rules upfront?',
    answer:
      'Yes. Each card shows whether a payment card is required, not required, or unconfirmed in official docs. Unknown rules are never guessed.',
  },
  {
    question: 'Where does the quota and pricing data come from?',
    answer:
      'All free limits, pricing models, and verification dates are pulled directly from each provider’s official HTTPS documentation inside FreeStack’s live catalog.',
  },
];

function formatCardRule(offer: Offer): { label: string; isNoCard: boolean } {
  const rule = offer.access.requirements.card_required;
  if (rule === 'not_required') return { label: 'No card', isNoCard: true };
  if (rule === 'required') return { label: 'Card required', isNoCard: false };
  return { label: 'Card unconfirmed', isNoCard: false };
}

function formatPickerCardBadge(code: PickerIndexRow[4]): { label: string; isNoCard: boolean } {
  if (code === PICKER_CARD.NOT_REQUIRED) return { label: 'No card', isNoCard: true };
  if (code === PICKER_CARD.REQUIRED) return { label: 'Card required', isNoCard: false };
  return { label: 'Card unconfirmed', isNoCard: false };
}

function formatPricingModel(offer: Offer): string {
  return offer.classification.pricing_model
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatLimits(offer: Offer): string[] {
  if (offer.access.free_limits.length === 0) return ['Free access tier'];
  return offer.access.free_limits.map(
    (l) =>
      `${l.name}: ${l.value === null ? 'See official docs' : String(l.value)}${
        l.period ? ` (${l.period})` : ''
      }`
  );
}

function formatValidity(offer: Offer): string {
  const type = offer.access.validity.type.replace(/_/g, ' ');
  return offer.access.validity.duration ? `${type} (${offer.access.validity.duration})` : type;
}

function formatEligibility(offer: Offer): string {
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

function deriveHubDomain(
  hub: AlternativeHubDefinition,
  pickerRowsBySlug: ReadonlyMap<string, PickerIndexRow>
): HubDomainGroup | null {
  const counts: Record<HubDomainGroup, number> = {
    'ai-coding': 0,
    'cloud-db': 0,
    'productivity-design': 0,
  };
  let matched = 0;
  for (const offerSlug of hub.offerSlugs) {
    const row = pickerRowsBySlug.get(offerSlug);
    if (!row) continue;
    const cat = row[3];
    if (cat === 'ai-ml' || cat === 'mcp' || cat === 'developer-tools') {
      counts['ai-coding'] += 1;
      matched += 1;
    } else if (
      cat === 'cloud-hosting' ||
      cat === 'databases-backend' ||
      cat === 'security-networking' ||
      cat === 'apis-integrations'
    ) {
      counts['cloud-db'] += 1;
      matched += 1;
    } else if (cat === 'productivity-collaboration' || cat === 'design-creative') {
      counts['productivity-design'] += 1;
      matched += 1;
    }
  }
  if (matched > 0) {
    return (Object.entries(counts) as Array<[HubDomainGroup, number]>).sort(
      (a, b) => b[1] - a[1]
    )[0][0];
  }
  return STATIC_HUB_META[hub.slug]?.domain ?? null;
}

function matchesHubFilter(
  hub: AlternativeHubDefinition,
  filter: AltFilterId,
  pickerRowsBySlug: ReadonlyMap<string, PickerIndexRow>
): boolean {
  if (filter === 'all') return true;
  const liveRows = hub.offerSlugs
    .map((s) => pickerRowsBySlug.get(s))
    .filter((r): r is PickerIndexRow => Boolean(r));
  const staticMeta = STATIC_HUB_META[hub.slug];

  if (filter === 'no-card') {
    if (liveRows.length === hub.offerSlugs.length && liveRows.length > 0) {
      return liveRows.every((r) => r[4] === PICKER_CARD.NOT_REQUIRED);
    }
    return staticMeta ? staticMeta.allNoCard : false;
  }

  if (filter === 'open-source') {
    if (liveRows.length > 0) {
      return liveRows.some(
        (r) => r[5] === 'open_source' || hasPickerFlag(r[7], PICKER_FLAGS.OPEN_SOURCE)
      );
    }
    return staticMeta ? staticMeta.hasOpenSource : false;
  }

  if (filter === 'eu-friendly') {
    return Boolean(staticMeta?.eu);
  }

  return deriveHubDomain(hub, pickerRowsBySlug) === filter;
}

function matchesHubQuery(hub: AlternativeHubDefinition, queryLower: string): boolean {
  if (!queryLower) return true;
  const tokens = queryLower.split(/\s+/).filter(Boolean);
  const haystack = [
    hub.slug,
    hub.targetName,
    hub.heading,
    hub.summary,
    ...hub.offerSlugs,
    ...hub.offerSlugs.map(formatSlugLabel),
  ]
    .join(' ')
    .toLowerCase();
  return tokens.every((t) => haystack.includes(t));
}

type SearchOption =
  | { kind: 'hub'; key: string; hub: AlternativeHubDefinition; href: string }
  | { kind: 'offer'; key: string; row: PickerIndexRow; href: string }
  | { kind: 'fallback'; key: string; href: string; query: string };

export function AlternativesPage({ slug, onNavigate, onBack }: AlternativesPageProps) {
  const hub = slug ? getAlternativeHubBySlug(slug) : undefined;
  const [offersBySlug, setOffersBySlug] = useState<Record<string, Offer>>({});

  // Index search & filter state (always declared before early returns)
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<AltFilterId>('all');
  const [comboOpen, setComboOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [pickerRows, setPickerRows] = useState<PickerIndexRow[] | null>(null);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerError, setPickerError] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const ensurePickerLoaded = () => {
    if (pickerRows || pickerLoading) return;
    setPickerLoading(true);
    setPickerError(false);
    loadPickerIndex()
      .then((payload) => {
        setPickerRows(payload.rows);
        setPickerLoading(false);
      })
      .catch(() => {
        setPickerError(true);
        setPickerLoading(false);
      });
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 150);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!comboOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target as Node)) {
        setComboOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [comboOpen]);

  useEffect(() => {
    if (!hub) return;
    let active = true;
    const controller = new AbortController();
    setOffersBySlug({});
    Promise.all(
      hub.offerSlugs.map(async (offerSlug) => {
        try {
          const data = await fetchOfferDetailApi(offerSlug, controller.signal);
          return data.offer ? ([offerSlug, data.offer] as const) : null;
        } catch {
          return null;
        }
      })
    ).then((loaded) => {
      if (!active) return;
      const map: Record<string, Offer> = {};
      for (const entry of loaded) {
        if (entry) map[entry[0]] = entry[1];
      }
      setOffersBySlug(map);
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [hub]);

  const pickerRowsBySlug = useMemo(() => {
    const map = new Map<string, PickerIndexRow>();
    if (pickerRows) {
      for (const row of pickerRows) {
        map.set(row[0], row);
      }
    }
    return map;
  }, [pickerRows]);

  const queryLower = debouncedQuery.toLowerCase();

  const matchingHubsForSearch = useMemo(() => {
    if (!queryLower) return [];
    return ALTERNATIVE_HUBS.filter((item) => matchesHubQuery(item, queryLower)).slice(0, 6);
  }, [queryLower]);

  const matchingOfferRows = useMemo(() => {
    if (!queryLower || !pickerRows) return [];
    return filterPickerRows(pickerRows, queryLower, { limit: 8 });
  }, [queryLower, pickerRows]);

  const searchOptions = useMemo<SearchOption[]>(() => {
    if (!queryLower) return [];
    const options: SearchOption[] = [];
    for (const h of matchingHubsForSearch) {
      options.push({
        kind: 'hub',
        key: `hub:${h.slug}`,
        hub: h,
        href: `/alternatives/${h.slug}`,
      });
    }
    for (const row of matchingOfferRows) {
      options.push({
        kind: 'offer',
        key: `offer:${row[0]}`,
        row,
        href: `/offer/${row[0]}`,
      });
    }
    options.push({
      kind: 'fallback',
      key: 'fallback',
      query: debouncedQuery,
      href: `/explore?q=${encodeURIComponent(debouncedQuery)}`,
    });
    return options;
  }, [queryLower, debouncedQuery, matchingHubsForSearch, matchingOfferRows]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [debouncedQuery, comboOpen]);

  const filteredHubs = useMemo(
    () =>
      ALTERNATIVE_HUBS.filter(
        (item) =>
          matchesHubFilter(item, activeFilter, pickerRowsBySlug) &&
          matchesHubQuery(item, queryLower)
      ),
    [activeFilter, pickerRowsBySlug, queryLower]
  );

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
        onBack={() => (onBack ? onBack('/alternatives') : onNavigate('/alternatives'))}
        backLabel="All free alternatives"
        backHref="/alternatives"
      />
    );
  }

  // Index View (/alternatives)
  if (!hub) {
    const showDropdown = comboOpen && debouncedQuery.length > 0;
    const listboxId = 'alternatives-search-listbox';

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Escape') {
        setComboOpen(false);
        setActiveIndex(-1);
        return;
      }
      if (!searchOptions.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setComboOpen(true);
        setActiveIndex((prev) => (prev + 1) % searchOptions.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setComboOpen(true);
        setActiveIndex((prev) => (prev <= 0 ? searchOptions.length - 1 : prev - 1));
      } else if (e.key === 'Enter' && showDropdown) {
        e.preventDefault();
        const picked = searchOptions[activeIndex >= 0 ? activeIndex : 0];
        if (picked) {
          setComboOpen(false);
          onNavigate(picked.href);
        }
      }
    };

    const filterCounts: Record<AltFilterId, number> = {
      all: ALTERNATIVE_HUBS.length,
      'no-card': ALTERNATIVE_HUBS.filter((h) => matchesHubFilter(h, 'no-card', pickerRowsBySlug)).length,
      'open-source': ALTERNATIVE_HUBS.filter((h) => matchesHubFilter(h, 'open-source', pickerRowsBySlug)).length,
      'eu-friendly': ALTERNATIVE_HUBS.filter((h) => matchesHubFilter(h, 'eu-friendly', pickerRowsBySlug)).length,
      'ai-coding': ALTERNATIVE_HUBS.filter((h) => matchesHubFilter(h, 'ai-coding', pickerRowsBySlug)).length,
      'cloud-db': ALTERNATIVE_HUBS.filter((h) => matchesHubFilter(h, 'cloud-db', pickerRowsBySlug)).length,
      'productivity-design': ALTERNATIVE_HUBS.filter((h) => matchesHubFilter(h, 'productivity-design', pickerRowsBySlug)).length,
    };

    return (
      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 sm:pt-5 pb-8 sm:pb-12 flex flex-col gap-4 sm:gap-6">
        <section className="bg-sky-blue rounded-[16px] sm:rounded-[26px] p-3.5 sm:p-7 md:p-9">
          <div className="flex flex-col gap-2.5 sm:gap-3.5 max-w-3xl">
            <HubBackButton label="Back" fallbackHref="/" onBack={onBack} onNavigate={onNavigate} />
            <h1 className="font-[var(--font-wallop)] font-extrabold text-[22px] sm:text-[36px] lg:text-[44px] leading-[1.06] sm:leading-[1.04] tracking-[-0.03em] text-midnight-mouth">
              Free alternatives to paid developer tools
            </h1>
            <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[15px] leading-[1.45] sm:leading-[1.5] text-ink max-w-2xl">
              Switch from paid SaaS to verified open-source and permanent free tiers. Every option shows real limits, card rules, and official docs.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11.5px] sm:text-[12.5px] font-[var(--font-wallop)] font-semibold text-midnight-mouth">
              <span className="inline-flex items-center gap-1 bg-paper/90 rounded-full px-2.5 py-1 tabular-nums">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                {ALTERNATIVE_HUBS.length} guides
              </span>
              <span className="inline-flex items-center gap-1 bg-paper/90 rounded-full px-2.5 py-1">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Zero trial-only bait
              </span>
            </div>
          </div>
        </section>

        {/* Sticky-clean instant search bar + filter pills */}
        <section
          aria-label="Search and filter free alternatives"
          className="sticky top-[56px] sm:top-[64px] z-20 -mx-3 px-3 sm:mx-0 sm:px-0 py-2 bg-paper/95 backdrop-blur-sm border-b border-midnight-mouth/8 sm:border-0 sm:rounded-[18px] sm:bg-daylight/90 sm:p-3.5 flex flex-col gap-2.5"
        >
          <div ref={searchBoxRef} className="relative">
            <label htmlFor="alternatives-search-input" className="sr-only">
              Search paid tools or any free developer tool
            </label>
            <Search
              className="w-4 h-4 text-midnight-mouth/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              id="alternatives-search-input"
              type="search"
              value={searchInput}
              onFocus={() => {
                setComboOpen(true);
                ensurePickerLoaded();
              }}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setComboOpen(true);
                ensurePickerLoaded();
              }}
              onKeyDown={handleKeyDown}
              placeholder="Search paid tools or any free tool (e.g. Docker, Vercel, Redis, Cursor)..."
              autoComplete="off"
              role="combobox"
              aria-expanded={showDropdown}
              aria-controls={listboxId}
              aria-autocomplete="list"
              aria-activedescendant={
                showDropdown && activeIndex >= 0 && searchOptions[activeIndex]
                  ? `alt-opt-${activeIndex}`
                  : undefined
              }
              className="w-full min-h-[44px] bg-paper border border-midnight-mouth/15 rounded-full pl-10 pr-10 py-2 text-[16px] font-[var(--font-inter)] text-midnight-mouth placeholder:text-ink/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-midnight-mouth"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchInput('');
                  setDebouncedQuery('');
                  setComboOpen(false);
                  inputRef.current?.focus();
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full inline-flex items-center justify-center text-midnight-mouth/70 hover:bg-daylight hover:text-midnight-mouth cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}

            {showDropdown && (
              <div
                id={listboxId}
                role="listbox"
                aria-label="Matching alternative hubs and catalog offers"
                className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 bg-paper border border-midnight-mouth/15 rounded-[18px] shadow-[0_14px_34px_rgba(16,16,20,0.12)] max-h-[65vh] overflow-y-auto p-2 flex flex-col gap-1 dropdown-enter"
              >
                {matchingHubsForSearch.length > 0 && (
                  <p className="px-2.5 pt-1 pb-0.5 font-[var(--font-mono)] text-[10.5px] font-bold uppercase tracking-[0.05em] text-ink/55">
                    Curated Alternative Hubs
                  </p>
                )}
                {searchOptions.map((opt, idx) => {
                  const isActive = idx === activeIndex;
                  if (opt.kind === 'hub') {
                    return (
                      <div
                        key={opt.key}
                        id={`alt-opt-${idx}`}
                        role="option"
                        aria-selected={isActive}
                        className={`rounded-[12px] px-2.5 py-2 flex items-center justify-between gap-2 transition-colors ${
                          isActive ? 'bg-daylight' : 'hover:bg-daylight/75'
                        }`}
                      >
                        <a
                          href={opt.href}
                          onClick={(e) => {
                            setComboOpen(false);
                            go(e, opt.href);
                          }}
                          className="flex items-center gap-2.5 min-w-0 flex-1"
                        >
                          <HubLogoTile
                            src={getTargetToolLogo(opt.hub.slug)}
                            alt=""
                            fallbackLabel={opt.hub.targetName}
                            size="xs"
                          />
                          <div className="min-w-0">
                            <span className="block font-[var(--font-wallop)] font-bold text-[13.5px] text-midnight-mouth truncate">
                              Replace {opt.hub.targetName}
                            </span>
                            <span className="block font-[var(--font-inter)] text-[11.5px] text-ink/65 truncate">
                              Hub · {opt.hub.offerSlugs.length} verified free options
                            </span>
                          </div>
                        </a>
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-blue/35 px-2 py-0.5 font-[var(--font-mono)] text-[10px] font-bold text-midnight-mouth shrink-0">
                          Guide
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </span>
                      </div>
                    );
                  }

                  if (opt.kind === 'offer') {
                    const card = formatPickerCardBadge(opt.row[4]);
                    const showHeader = idx === matchingHubsForSearch.length;
                    return (
                      <React.Fragment key={opt.key}>
                        {showHeader && (
                          <p className="px-2.5 pt-2 pb-0.5 border-t border-midnight-mouth/8 font-[var(--font-mono)] text-[10.5px] font-bold uppercase tracking-[0.05em] text-ink/55">
                            Matching Free Tools ({pickerRows ? pickerRows.length.toLocaleString('en-US') : 'all'} indexed)
                          </p>
                        )}
                        <div
                          id={`alt-opt-${idx}`}
                          role="option"
                          aria-selected={isActive}
                          className={`rounded-[12px] px-2.5 py-2 flex items-center justify-between gap-2 transition-colors ${
                            isActive ? 'bg-daylight' : 'hover:bg-daylight/75'
                          }`}
                        >
                          <a
                            href={opt.href}
                            onClick={(e) => {
                              setComboOpen(false);
                              go(e, opt.href);
                            }}
                            className="flex items-center gap-2.5 min-w-0 flex-1"
                          >
                            <HubLogoTile
                              src={getHubOfferLogo(opt.row[0])}
                              alt=""
                              fallbackLabel={opt.row[1]}
                              size="xs"
                            />
                            <div className="min-w-0">
                              <span className="block font-[var(--font-wallop)] font-bold text-[13.5px] text-midnight-mouth truncate">
                                {opt.row[1]}
                              </span>
                              <span className="flex flex-wrap items-center gap-1.5 font-[var(--font-inter)] text-[11px] text-ink/65">
                                <span className="truncate">{opt.row[2]}</span>
                                <span className="text-ink/35">·</span>
                                <span className={card.isNoCard ? 'text-midnight-mouth font-semibold' : ''}>
                                  {card.label}
                                </span>
                              </span>
                            </div>
                          </a>
                          <a
                            href={`/compare?a=${encodeURIComponent(opt.row[0])}`}
                            onClick={(e) => {
                              setComboOpen(false);
                              go(e, `/compare?a=${encodeURIComponent(opt.row[0])}`);
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-paper border border-midnight-mouth/15 hover:bg-midnight-mouth hover:text-daylight px-2.5 py-1 min-h-[30px] font-[var(--font-wallop)] font-semibold text-[11px] text-midnight-mouth shrink-0 transition-colors"
                          >
                            <Scale className="w-3 h-3" aria-hidden="true" />
                            <span>Compare</span>
                          </a>
                        </div>
                      </React.Fragment>
                    );
                  }

                  return (
                    <div
                      key={opt.key}
                      id={`alt-opt-${idx}`}
                      role="option"
                      aria-selected={isActive}
                      className={`mt-1 border-t border-midnight-mouth/8 pt-1.5 ${
                        isActive ? 'bg-daylight rounded-[12px]' : ''
                      }`}
                    >
                      {pickerLoading && !pickerRows && (
                        <p className="px-2.5 pb-1 text-[11.5px] font-[var(--font-inter)] text-ink/60">
                          Loading full catalog index…
                        </p>
                      )}
                      {pickerError && (
                        <p className="px-2.5 pb-1 text-[11.5px] font-[var(--font-inter)] text-ink/60">
                          Full catalog search unavailable right now — showing curated hubs.
                        </p>
                      )}
                      <a
                        href={opt.href}
                        onClick={(e) => {
                          setComboOpen(false);
                          go(e, opt.href);
                        }}
                        className="rounded-[12px] px-2.5 py-2 flex items-center justify-between gap-2 text-[12.5px] font-[var(--font-wallop)] font-bold text-midnight-mouth hover:bg-daylight transition-colors"
                      >
                        <span>No dedicated hub yet? Search all offers for “{opt.query}”</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {ALT_FILTER_PILLS.map((pill) => {
              const selected = activeFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setActiveFilter(pill.id);
                    if (pill.id === 'no-card' || pill.id === 'open-source') {
                      ensurePickerLoaded();
                    }
                  }}
                  className={`filter-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 min-h-[36px] text-[12px] sm:text-[12.5px] font-[var(--font-wallop)] font-semibold shrink-0 cursor-pointer border ${
                    selected
                      ? 'bg-midnight-mouth text-daylight border-midnight-mouth'
                      : 'bg-paper text-midnight-mouth border-midnight-mouth/12 hover:border-midnight-mouth/30'
                  }`}
                >
                  <span>{pill.label}</span>
                  <span
                    className={`font-[var(--font-mono)] text-[10.5px] tabular-nums ${
                      selected ? 'text-daylight/75' : 'text-ink/55'
                    }`}
                  >
                    {filterCounts[pill.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[13px] text-ink/75 tabular-nums">
            Showing <strong className="font-[var(--font-wallop)] text-midnight-mouth">{filteredHubs.length}</strong> of{' '}
            {ALTERNATIVE_HUBS.length} curated hubs
          </p>
          {(activeFilter !== 'all' || debouncedQuery) && (
            <button
              type="button"
              onClick={() => {
                setActiveFilter('all');
                setSearchInput('');
                setDebouncedQuery('');
              }}
              className="font-[var(--font-wallop)] font-semibold text-[12px] text-midnight-mouth underline underline-offset-4 cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>

        {filteredHubs.length === 0 ? (
          <section className="bg-daylight rounded-[18px] p-6 sm:p-8 flex flex-col items-start gap-3">
            <h2 className="font-[var(--font-wallop)] font-extrabold text-[18px] sm:text-[22px] text-midnight-mouth">
              No curated alternative hub matches “{debouncedQuery || activeFilter}”
            </h2>
            <p className="font-[var(--font-inter)] text-[13px] sm:text-[14px] text-ink/80 max-w-xl">
              Try clearing your filter pills, or search all verified free offers across FreeStack’s full catalog.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveFilter('all');
                  setSearchInput('');
                  setDebouncedQuery('');
                }}
                className="inline-flex items-center gap-1.5 bg-paper border border-midnight-mouth/15 text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[12.5px] rounded-full px-4 py-2 min-h-[40px] cursor-pointer"
              >
                Show all {ALTERNATIVE_HUBS.length} hubs
              </button>
              {debouncedQuery && (
                <a
                  href={`/explore?q=${encodeURIComponent(debouncedQuery)}`}
                  onClick={(e) => go(e, `/explore?q=${encodeURIComponent(debouncedQuery)}`)}
                  className="inline-flex items-center gap-1.5 bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[12.5px] rounded-full px-4 py-2 min-h-[40px]"
                >
                  <span>Search all offers</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </section>
        ) : (
          <section
            aria-label="Paid tools with free alternatives"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4"
          >
            {filteredHubs.map((item) => (
              <a
                key={item.slug}
                href={`/alternatives/${item.slug}`}
                onClick={(e) => go(e, `/alternatives/${item.slug}`)}
                className={`${getCategoryBgClass(item.accentColor)} rounded-[16px] sm:rounded-[22px] p-3.5 sm:p-5 flex flex-col justify-between gap-3 spring-card group`}
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center gap-3">
                    <HubLogoTile
                      src={getTargetToolLogo(item.slug)}
                      alt={`${item.targetName} logo`}
                      fallbackLabel={item.targetName}
                      size="md"
                    />
                    <div className="min-w-0">
                      <span className="block font-[var(--font-mono)] text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-[0.04em] text-midnight-mouth/75">
                        {item.offerSlugs.length} free options
                      </span>
                      <h2 className="font-[var(--font-wallop)] font-extrabold text-[17px] sm:text-[20px] leading-[1.15] text-midnight-mouth group-hover:underline underline-offset-4 truncate">
                        Replace {item.targetName}
                      </h2>
                    </div>
                  </div>
                  <p className="font-[var(--font-inter)] text-[12px] sm:text-[13px] leading-[1.42] text-ink/85 line-clamp-2">
                    {item.summary}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-midnight-mouth/10">
                  <div className="flex items-center -space-x-1.5" aria-label={`Sample ${item.targetName} alternatives`}>
                    {item.offerSlugs.slice(0, 4).map((altSlug) => (
                      <HubLogoTile
                        key={altSlug}
                        src={getHubOfferLogo(altSlug)}
                        alt={`${formatSlugLabel(altSlug)} logo`}
                        fallbackLabel={formatSlugLabel(altSlug)}
                        size="xs"
                        className="rounded-full"
                      />
                    ))}
                    {item.offerSlugs.length > 4 && (
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-paper border border-midnight-mouth/12 font-[var(--font-wallop)] font-bold text-[10.5px] text-midnight-mouth">
                        +{item.offerSlugs.length - 4}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 font-[var(--font-wallop)] font-bold text-[12px] sm:text-[13px] text-midnight-mouth shrink-0">
                    <span>View</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </a>
            ))}
          </section>
        )}

        <HubFaqAccordion faqs={INDEX_FAQS} defaultOpenFirst={false} />
      </div>
    );
  }

  // Detail View (/alternatives/:slug)
  const loadedCount = Object.keys(offersBySlug).length;

  return (
    <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 sm:pt-5 pb-8 sm:pb-12 flex flex-col gap-4 sm:gap-7">
      <section className={`${getCategoryBgClass(hub.accentColor)} rounded-[16px] sm:rounded-[26px] p-3.5 sm:p-7 md:p-9`}>
        <div className="flex flex-col gap-2.5 sm:gap-3.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <HubBackButton
              label="Back"
              fallbackHref="/alternatives"
              onBack={onBack}
              onNavigate={onNavigate}
            />
            <a
              href="/alternatives"
              onClick={(e) => go(e, '/alternatives')}
              className="inline-flex items-center bg-paper/80 text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[12.5px] rounded-full px-3 py-1.5 min-h-[34px] hover:bg-paper transition-colors"
            >
              All alternatives
            </a>
          </div>
          <div className="flex items-center gap-3 sm:gap-4 pt-0.5">
            <HubLogoTile
              src={getTargetToolLogo(hub.slug)}
              alt={`${hub.targetName} logo`}
              fallbackLabel={hub.targetName}
              size="lg"
            />
            <h1 className="font-[var(--font-wallop)] font-extrabold text-[21px] sm:text-[34px] lg:text-[42px] leading-[1.06] sm:leading-[1.04] tracking-[-0.03em] text-midnight-mouth">
              {hub.heading}
            </h1>
          </div>
          <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[15px] leading-[1.45] sm:leading-[1.5] text-ink max-w-2xl">
            {hub.summary}
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h2 className="font-[var(--font-wallop)] font-extrabold text-[18px] sm:text-[24px] text-midnight-mouth">
            {hub.offerSlugs.length} verified free {hub.targetName} alternatives
          </h2>
          <p className="font-[var(--font-inter)] text-[12px] sm:text-[13px] text-ink/70">
            {loadedCount > 0 ? 'Live limits from FreeStack catalog' : 'Loading verified limits…'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-4">
          {hub.offerSlugs.map((offerSlug) => {
            const offer = offersBySlug[offerSlug];
            if (!offer) {
              const label = formatSlugLabel(offerSlug);
              return (
                <a
                  key={offerSlug}
                  href={`/offer/${offerSlug}`}
                  onClick={(e) => go(e, `/offer/${offerSlug}`)}
                  className="bg-daylight rounded-[16px] sm:rounded-[20px] p-3.5 sm:p-5 flex items-center justify-between gap-3 spring-card"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <HubLogoTile
                      src={getHubOfferLogo(offerSlug)}
                      alt={`${label} logo`}
                      fallbackLabel={label}
                      size="md"
                    />
                    <div className="min-w-0">
                      <h3 className="font-[var(--font-wallop)] font-extrabold text-[15.5px] sm:text-[17px] text-midnight-mouth truncate">
                        {label}
                      </h3>
                      <p className="font-[var(--font-inter)] text-[12px] text-ink/65">
                        Inspect verified free tier
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-midnight-mouth shrink-0" aria-hidden="true" />
                </a>
              );
            }

            const card = formatCardRule(offer);
            return (
              <a
                key={offer.identity.slug}
                href={`/offer/${offer.identity.slug}`}
                onClick={(e) => go(e, `/offer/${offer.identity.slug}`)}
                className="bg-daylight rounded-[16px] sm:rounded-[20px] p-3.5 sm:p-5 flex flex-col justify-between gap-3 spring-card group border border-midnight-mouth/8"
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <OfferLogo
                        offer={offer}
                        imgClassName="w-10 h-10 sm:w-11 sm:h-11 p-1 bg-paper border border-midnight-mouth/12 rounded-[10px]"
                      />
                      <div className="min-w-0">
                        <h3 className="font-[var(--font-wallop)] font-extrabold text-[15.5px] sm:text-[18px] leading-[1.2] text-midnight-mouth group-hover:underline underline-offset-4">
                          {offer.identity.name}
                        </h3>
                        <p className="font-[var(--font-inter)] text-[11.5px] sm:text-[12.5px] text-ink/70 truncate">
                          {offer.identity.provider} · {formatPricingModel(offer)}
                        </p>
                      </div>
                    </div>
                    <span className="w-7 h-7 rounded-full bg-midnight-mouth text-daylight inline-flex items-center justify-center shrink-0">
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>

                  <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[13px] leading-[1.45] text-ink/85">
                    {offer.description}
                  </p>
                </div>

                <div className="flex flex-col gap-2 pt-1 border-t border-midnight-mouth/10">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-[11.5px] font-[var(--font-wallop)] font-semibold">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                        card.isNoCard
                          ? 'bg-grass-green/40 text-midnight-mouth'
                          : 'bg-paper text-midnight-mouth/85'
                      }`}
                    >
                      <CreditCard className="w-3 h-3" aria-hidden="true" />
                      {card.label}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2.5 py-0.5 text-midnight-mouth/85 capitalize">
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      {offer.verification.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="bg-paper rounded-[10px] px-3 py-1.5 text-[11.5px] sm:text-[12px] font-[var(--font-inter)] text-midnight-mouth">
                    <ul className="flex flex-col gap-0.5">
                      {formatLimits(offer).map((line, index) => (
                        <li key={index}>{line}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-col gap-1 text-[11px] sm:text-[11.5px] font-[var(--font-inter)] text-ink/75">
                    <p>
                      <span className="font-semibold text-midnight-mouth">Account:</span>{' '}
                      {offer.access.requirements.account_required.replace(/_/g, ' ')} ·{' '}
                      <span className="font-semibold text-midnight-mouth">Validity:</span>{' '}
                      {formatValidity(offer)} ·{' '}
                      <span className="font-semibold text-midnight-mouth">Category:</span>{' '}
                      {offer.classification.category} / {offer.classification.subcategory}
                    </p>
                    <p>
                      <span className="font-semibold text-midnight-mouth">Eligibility:</span>{' '}
                      {formatEligibility(offer)}
                    </p>
                    {offer.access.requirements.payment_method_notes && (
                      <p>
                        <span className="font-semibold text-midnight-mouth">Payment notes:</span>{' '}
                        {offer.access.requirements.payment_method_notes}
                      </p>
                    )}
                    {offer.access.restrictions.length > 0 && (
                      <p>
                        <span className="font-semibold text-midnight-mouth">Key restrictions:</span>{' '}
                        {offer.access.restrictions.join('; ')}
                      </p>
                    )}
                    {offer.classification.tags.length > 0 && (
                      <p>
                        <span className="font-semibold text-midnight-mouth">Tags:</span>{' '}
                        {offer.classification.tags.join(', ')}
                      </p>
                    )}
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      <section className="bg-daylight rounded-[16px] sm:rounded-[20px] p-3.5 sm:p-5 border border-midnight-mouth/8">
        <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[14px] leading-[1.5] text-ink/85">
          <strong className="font-[var(--font-wallop)] text-midnight-mouth">Picking tip: </strong>
          {hub.editorialNote}
        </p>
      </section>

      <HubFaqAccordion faqs={hub.faqs} defaultOpenFirst={false} />
    </div>
  );
}
