import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  CreditCard,
  Layers,
  Link2,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type { Offer } from '../types/resource';
import {
  ALTERNATIVE_HUBS,
  STACK_BLUEPRINTS,
  getStackBlueprintBySlug,
  type StackBlueprintDefinition,
} from '../lib/seo/seoHubs';
import { fetchOfferDetailApi } from '../lib/data/resources';
import { loadPickerIndex } from '../lib/data/pickerIndex';
import {
  PICKER_CARD,
  filterPickerRows,
  type PickerIndexRow,
} from '../lib/compare/pickerSchema';
import {
  formatSlugLabel,
  getHubOfferLogo,
} from '../lib/seo/hubLogos';
import { getCategoryBgClass } from '../components/illustrations/TocaStickers';
import { ErrorFallbackPage } from '../components/layout/ErrorFallbackPage';
import { OfferLogo } from '../components/offers/OfferLogo';
import {
  HubBackButton,
  HubFaqAccordion,
  HubLogoTile,
} from '../components/offers/HubLogoTile';
import {
  buildStackCopyMarkdown,
  buildStackLayerCopy,
  parseStackCustomizer,
} from '../lib/seo/stackShare';
import {
  STACK_BUILDER_LAYERS,
  STACK_GOAL_PRESETS,
  STACK_GOAL_PRESET_MAP,
  buildModeAHash,
  createDefaultBuildState,
  evaluateStackGuardrails,
  formatCustomStackMarkdown,
  formatSetupChecklistMarkdown,
  formatSwappedBlueprintMarkdown,
  getNonCommercialWarning,
  getTrialWarning,
  isBuildHash,
  parseSlotOverrides,
  parseStackBuildHash,
  serializeStackBuildHash,
  type StackBuildState,
  type StackGoalPresetId,
  type StackLayerKey,
} from '../lib/seo/stackBuilder';
import {
  rollupCollectionGenerosity,
  classifyTierGenerosity,
  collectionTrialWording,
  formatGenerosityBadge,
} from '../lib/seo/tierGenerosity';

interface StacksPageProps {
  slug?: string;
  onNavigate: (path: string) => void;
  onBack?: (fallbackPath?: string) => void;
}

type StackFilterId =
  | 'all'
  | 'saas'
  | 'ai-agents'
  | 'student'
  | 'self-host'
  | 'api-testing'
  | 'no-card';

const STACK_FILTER_PILLS: readonly { id: StackFilterId; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'saas', label: 'SaaS' },
  { id: 'ai-agents', label: 'AI & Agents' },
  { id: 'student', label: 'Student' },
  { id: 'self-host', label: 'Self-Host' },
  { id: 'api-testing', label: 'API & Testing' },
  { id: 'no-card', label: 'No-Card Only' },
];

const STATIC_ALL_NO_CARD_EXCLUDED = new Set<string>([
  'secure-self-hosted-lab',
  'self-hosted-paas-stack',
]);

type StackGoalTag = Exclude<StackFilterId, 'all' | 'no-card'>;

/**
 * Explicit goal-filter metadata map for all 29 starter stack blueprints so
 * goal pills match predictably before and after `picker-index.json` loads.
 */
const STATIC_STACK_GOAL_MAP: Readonly<Record<string, readonly StackGoalTag[]>> = {
  'ai-agent-mcp-app': ['ai-agents'],
  'full-stack-saas-mvp': ['saas'],
  'secure-self-hosted-lab': ['self-host'],
  'student-hackathon-stack': ['student'],
  'api-development-testing-stack': ['api-testing'],
  'frontend-ui-stack': ['saas'],
  'design-collab-stack': ['saas'],
  'ai-local-stack': ['ai-agents', 'self-host'],
  'database-stack': ['saas', 'api-testing'],
  'monitoring-observability-stack': ['api-testing', 'self-host'],
  'ci-cd-stack': ['api-testing', 'self-host'],
  'vcs-git-stack': ['api-testing'],
  'paas-hosting-stack': ['saas', 'api-testing'],
  'cdn-tunnel-stack': ['self-host'],
  'secrets-security-stack': ['self-host', 'api-testing'],
  'cms-content-stack': ['saas'],
  'rag-chatbot-stack': ['ai-agents'],
  'mern-stack': ['saas', 'student'],
  'python-fastapi-backend-stack': ['ai-agents', 'api-testing'],
  'portfolio-website-stack': ['saas', 'student'],
  'no-credit-card-beginner-stack': ['student', 'saas'],
  'ai-automation-stack': ['ai-agents', 'self-host'],
  'vibe-coding-stack': ['saas', 'ai-agents'],
  'eu-gdpr-privacy-saas-stack': ['saas', 'self-host'],
  'self-hosted-paas-stack': ['self-host', 'saas'],
  'data-science-ml-stack': ['ai-agents', 'student'],
  'mobile-app-stack': ['saas', 'api-testing'],
  'freelancer-agency-stack': ['saas', 'self-host'],
  'oss-maintainer-stack': ['api-testing', 'saas'],
};

const INDEX_FAQS = [
  {
    question: 'Do these $0 starter stacks use real free tiers?',
    answer:
      'Yes. Every layer links directly to a verified FreeStack listing backed by official HTTPS docs. We never include expiring trial-only promotions without clear warnings.',
  },
  {
    question: 'Can I swap out a tool in any stack?',
    answer:
      'Yes. Open any curated blueprint to click Swap tool on any layer, or launch the Build Your Own $0 Stack panel to assemble a custom stack across 8 layers.',
  },
];

function formatLimits(offer: Offer): string[] {
  if (offer.access.free_limits.length === 0) return ['Free access tier'];
  return offer.access.free_limits.map(
    (l) =>
      `${l.name}: ${l.value === null ? 'See official docs' : String(l.value)}${
        l.period ? ` (${l.period})` : ''
      }`
  );
}

function cardLabelFromCode(code: PickerIndexRow[4] | undefined): { label: string; isNoCard: boolean } {
  if (code === PICKER_CARD.NOT_REQUIRED) return { label: 'No card', isNoCard: true };
  if (code === PICKER_CARD.REQUIRED) return { label: 'Card required', isNoCard: false };
  return { label: 'Card unconfirmed', isNoCard: false };
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', 'true');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function matchesStackGoal(blueprint: StackBlueprintDefinition, filter: StackFilterId, pickerRowsBySlug: ReadonlyMap<string, PickerIndexRow>): boolean {
  if (filter === 'all') return true;
  if (filter === 'no-card') {
    const liveRows = blueprint.layers
      .map((l) => pickerRowsBySlug.get(l.slug))
      .filter((r): r is PickerIndexRow => Boolean(r));
    if (liveRows.length === blueprint.layers.length && liveRows.length > 0) {
      return liveRows.every((r) => r[4] === PICKER_CARD.NOT_REQUIRED);
    }
    return !STATIC_ALL_NO_CARD_EXCLUDED.has(blueprint.slug);
  }
  const explicitGoals = STATIC_STACK_GOAL_MAP[blueprint.slug];
  if (explicitGoals) {
    return explicitGoals.includes(filter);
  }
  const text = `${blueprint.slug} ${blueprint.heading} ${blueprint.summary} ${blueprint.audience}`.toLowerCase();
  if (filter === 'saas') {
    return /\b(saas|mvp|mern|cms|frontend|design|ui|paas|database|portfolio|vibe)\b/.test(text);
  }
  if (filter === 'ai-agents') {
    return /\b(ai|agent|mcp|rag|llm|local|automation|vibe|fastapi)\b/.test(text);
  }
  if (filter === 'student') {
    return /\b(student|hackathon|beginner|portfolio|mern|no-credit-card)\b/.test(text);
  }
  if (filter === 'self-host') {
    return /\b(self-host|homelab|tunnel|vpn|security|secrets|local|automation|devsecops|ci\/cd)\b/.test(text);
  }
  if (filter === 'api-testing') {
    return /\b(api|testing|qa|monitoring|observability|git|vcs|ci\/cd|backend|fastapi)\b/.test(text);
  }
  return true;
}

function matchesStackQuery(blueprint: StackBlueprintDefinition, queryLower: string): boolean {
  if (!queryLower) return true;
  const tokens = queryLower.split(/\s+/).filter(Boolean);
  const haystack = [
    blueprint.slug,
    blueprint.heading,
    blueprint.summary,
    blueprint.audience,
    ...blueprint.layers.flatMap((l) => [l.slug, l.role, l.why, formatSlugLabel(l.slug)]),
  ]
    .join(' ')
    .toLowerCase();
  return tokens.every((t) => haystack.includes(t));
}

function getSuggestedAlternativeSlugs(baseSlug: string): string[] {
  const related = new Set<string>();
  for (const hub of ALTERNATIVE_HUBS) {
    if (hub.offerSlugs.includes(baseSlug)) {
      for (const s of hub.offerSlugs) {
        if (s !== baseSlug) related.add(s);
      }
    }
  }
  return [...related];
}

interface InlineToolPickerProps {
  label: string;
  placeholder: string;
  pickerRows: PickerIndexRow[] | null;
  pickerLoading: boolean;
  pickerError: boolean;
  onRequestLoad: () => void;
  pickerRowsBySlug: ReadonlyMap<string, PickerIndexRow>;
  preferredSlugs?: readonly string[];
  categoryHints?: readonly string[];
  noCardOnly?: boolean;
  excludeSlug?: string;
  commercialMode?: boolean;
  onPick: (slug: string) => void;
  onClose: () => void;
}

function InlineToolPicker({
  label,
  placeholder,
  pickerRows,
  pickerLoading,
  pickerError,
  onRequestLoad,
  pickerRowsBySlug,
  preferredSlugs = [],
  categoryHints = [],
  noCardOnly = false,
  excludeSlug,
  commercialMode = false,
  onPick,
  onClose,
}: InlineToolPickerProps) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    onRequestLoad();
    inputRef.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(query.trim()), 150);
    return () => window.clearTimeout(t);
  }, [query]);

  const options = useMemo(() => {
    const out: PickerIndexRow[] = [];
    const seen = new Set<string>();
    const cardFilter = noCardOnly ? PICKER_CARD.NOT_REQUIRED : undefined;

    if (!debouncedQuery) {
      for (const prefSlug of preferredSlugs) {
        if (prefSlug === excludeSlug || seen.has(prefSlug)) continue;
        const row = pickerRowsBySlug.get(prefSlug);
        if (row && (cardFilter === undefined || row[4] === cardFilter)) {
          out.push(row);
          seen.add(row[0]);
        }
      }
      if (pickerRows && out.length < 12) {
        const categories = categoryHints.length > 0 ? categoryHints : [undefined];
        for (const cat of categories) {
          if (out.length >= 12) break;
          const matches = filterPickerRows(pickerRows, '', {
            category: cat,
            card: cardFilter,
            limit: 12,
          });
          for (const row of matches) {
            if (row[0] === excludeSlug || seen.has(row[0])) continue;
            out.push(row);
            seen.add(row[0]);
            if (out.length >= 12) break;
          }
        }
      }
      return out;
    }

    if (!pickerRows) return out;
    return filterPickerRows(pickerRows, debouncedQuery, {
      card: cardFilter,
      excludeSlugs: excludeSlug ? [excludeSlug] : undefined,
      limit: 14,
    });
  }, [debouncedQuery, preferredSlugs, pickerRowsBySlug, pickerRows, categoryHints, noCardOnly, excludeSlug]);

  return (
    <div className="bg-daylight rounded-[14px] border border-midnight-mouth/15 p-2.5 flex flex-col gap-2 dropdown-enter">
      <div className="flex items-center justify-between gap-2">
        <span className="font-[var(--font-mono)] font-bold text-[10.5px] uppercase tracking-[0.04em] text-midnight-mouth/75 truncate">
          {label}
        </span>
        <button
          type="button"
          aria-label="Close picker"
          onClick={onClose}
          className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-paper border border-midnight-mouth/12 text-midnight-mouth hover:bg-midnight-mouth hover:text-daylight cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-ink/50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onClose();
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full min-h-[40px] bg-paper border border-midnight-mouth/15 rounded-full pl-8.5 pr-3 py-1.5 text-[16px] font-[var(--font-inter)] text-midnight-mouth placeholder:text-ink/50"
        />
      </div>
      <div className="max-h-[220px] overflow-y-auto flex flex-col gap-1 pr-0.5">
        {pickerLoading && !pickerRows && (
          <p className="px-2 py-2 text-[12px] font-[var(--font-inter)] text-ink/65">
            Loading all catalog tools…
          </p>
        )}
        {pickerError && (
          <p className="px-2 py-2 text-[12px] font-[var(--font-inter)] text-ink/70">
            Could not load catalog index. Try again shortly.
          </p>
        )}
        {!pickerLoading && pickerRows && options.length === 0 && (
          <p className="px-2 py-2 text-[12px] font-[var(--font-inter)] text-ink/65">
            No matching tools{noCardOnly ? ' with No-Card filter enabled' : ''}.
          </p>
        )}
        {options.map((row) => {
          const card = cardLabelFromCode(row[4]);
          const ncWarn = commercialMode ? getNonCommercialWarning(row[0], undefined, row) : null;
          const trialWarn = getTrialWarning(row[0], undefined, row);
          const isAlt = preferredSlugs.includes(row[0]);
          return (
            <button
              key={row[0]}
              type="button"
              onClick={() => onPick(row[0])}
              className="w-full text-left bg-paper rounded-[10px] border border-midnight-mouth/10 hover:border-midnight-mouth/35 px-2.5 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <HubLogoTile
                  src={getHubOfferLogo(row[0])}
                  alt=""
                  fallbackLabel={row[1]}
                  size="xs"
                  className="w-6 h-6 p-0.5 rounded-[7px]"
                />
                <div className="min-w-0">
                  <span className="block font-[var(--font-wallop)] font-bold text-[12.5px] text-midnight-mouth truncate">
                    {row[1]}
                  </span>
                  <span className="flex flex-wrap items-center gap-1 text-[10.5px] font-[var(--font-inter)] text-ink/65">
                    <span className="truncate">{row[2]}</span>
                    {isAlt && (
                      <span className="rounded-full bg-sky-blue/30 text-midnight-mouth px-1.5 py-0.2 font-semibold">
                        Alt
                      </span>
                    )}
                    {ncWarn && (
                      <span className="rounded-full bg-tangerine/35 text-midnight-mouth px-1.5 py-0.2 font-semibold">
                        ⚠ Non-commercial
                      </span>
                    )}
                    {trialWarn && (
                      <span className="rounded-full bg-sunshine-yellow/60 text-midnight-mouth px-1.5 py-0.2 font-semibold">
                        ⚠ Trial
                      </span>
                    )}
                  </span>
                </div>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 font-[var(--font-mono)] text-[10px] font-bold shrink-0 ${
                  card.isNoCard ? 'bg-grass-green/35 text-midnight-mouth' : 'bg-daylight text-midnight-mouth/80'
                }`}
              >
                {card.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function StacksPage({ slug, onNavigate, onBack }: StacksPageProps) {
  const stack = slug ? getStackBlueprintBySlug(slug) : undefined;
  const [offersBySlug, setOffersBySlug] = useState<Record<string, Offer>>({});
  const [copiedAction, setCopiedAction] = useState<string | null>(null);
  const copiedTimerRef = useRef<number | null>(null);
  const [hash, setHash] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.hash : ''
  );

  // Lazy picker index shared between index search, Mode A swap pickers, and Mode B builder
  const [pickerRows, setPickerRows] = useState<PickerIndexRow[] | null>(null);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerError, setPickerError] = useState(false);

  // Index search & goal filters
  const [indexQuery, setIndexQuery] = useState('');
  const [debouncedIndexQuery, setDebouncedIndexQuery] = useState('');
  const [activeStackFilter, setActiveStackFilter] = useState<StackFilterId>('all');

  // Mode A active swap picker slot
  const [swappingSlot, setSwappingSlot] = useState<string | null>(null);

  // Mode B builder state (auto-opened if URL hash has #build=...)
  const [builderOpen, setBuilderOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? isBuildHash(window.location.hash) : false
  );
  const [buildState, setBuildState] = useState<StackBuildState>(() => {
    if (typeof window !== 'undefined') {
      const parsed = parseStackBuildHash(window.location.hash);
      if (parsed) return parsed;
    }
    return createDefaultBuildState('saas-mvp');
  });
  const [activeBuilderLayer, setActiveBuilderLayer] = useState<StackLayerKey | null>(null);
  const [builderOffersBySlug, setBuilderOffersBySlug] = useState<Record<string, Offer>>({});
  const [showBuilderMarkdown, setShowBuilderMarkdown] = useState(false);
  const builderRef = useRef<HTMLElement | null>(null);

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

  const triggerCopied = (key: string) => {
    setCopiedAction(key);
    if (copiedTimerRef.current !== null) {
      window.clearTimeout(copiedTimerRef.current);
    }
    copiedTimerRef.current = window.setTimeout(() => {
      setCopiedAction(null);
      copiedTimerRef.current = null;
    }, 2000);
  };

  useEffect(() => {
    const onHashChange = () => {
      const next = window.location.hash;
      setHash(next);
      if (!slug) {
        const parsed = parseStackBuildHash(next);
        if (parsed) {
          setBuildState(parsed);
          setBuilderOpen(true);
        }
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [slug]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedIndexQuery(indexQuery.trim()), 150);
    return () => window.clearTimeout(t);
  }, [indexQuery]);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setCopiedAction(null);
    setSwappingSlot(null);
    if (copiedTimerRef.current !== null) {
      window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = null;
    }
  }, [slug, hash]);

  // Mode A: parse custom layer selection (#layers=...) and slot overrides (#slots=...)
  const customizer = useMemo(
    () => (stack ? parseStackCustomizer(hash, stack) : null),
    [hash, stack]
  );
  const customLayers = customizer ? customizer.selected : new Set<string>();
  const isCustom = customizer ? customizer.isCustom : false;

  const slotOverrides = useMemo(() => (stack ? parseSlotOverrides(hash) : {}), [hash, stack]);
  const effectiveSlugBySlot = useMemo(() => {
    const map: Record<string, string> = {};
    if (!stack) return map;
    for (const layer of stack.layers) {
      map[layer.slot] = slotOverrides[layer.slot] ?? layer.slug;
    }
    return map;
  }, [stack, slotOverrides]);
  const hasSlotSwaps = stack
    ? stack.layers.some((layer) => effectiveSlugBySlot[layer.slot] !== layer.slug)
    : false;

  // Fetch Mode A offers (base + any swapped override slugs)
  const modeASlugKey = stack
    ? Array.from(new Set(stack.layers.map((l) => effectiveSlugBySlot[l.slot] ?? l.slug)))
        .sort()
        .join(',')
    : '';

  useEffect(() => {
    if (!stack || !modeASlugKey) return;
    const needed = modeASlugKey.split(',').filter(Boolean);
    let active = true;
    const controller = new AbortController();
    Promise.all(
      needed.map(async (offerSlug) => {
        try {
          const data = await fetchOfferDetailApi(offerSlug, controller.signal);
          return data.offer ? ([offerSlug, data.offer] as const) : null;
        } catch {
          return null;
        }
      })
    ).then((loaded) => {
      if (!active) return;
      setOffersBySlug((prev) => {
        const next = { ...prev };
        for (const entry of loaded) {
          if (entry) next[entry[0]] = entry[1];
        }
        return next;
      });
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [stack, modeASlugKey]);

  // Fetch Mode B offers only when builder is open and on index route
  const modeBSlugKey =
    !stack && builderOpen
      ? Array.from(
          new Set(
            STACK_BUILDER_LAYERS.map((l) => buildState.slots[l.key]).filter(
              (v): v is string => Boolean(v)
            )
          )
        )
          .sort()
          .join(',')
      : '';

  useEffect(() => {
    if (stack || !builderOpen || !modeBSlugKey) return;
    const missing = modeBSlugKey
      .split(',')
      .filter((s) => s && !builderOffersBySlug[s]);
    if (missing.length === 0) return;

    let active = true;
    const controller = new AbortController();
    Promise.all(
      missing.map(async (offerSlug) => {
        try {
          const data = await fetchOfferDetailApi(offerSlug, controller.signal);
          return data.offer ? ([offerSlug, data.offer] as const) : null;
        } catch {
          return null;
        }
      })
    ).then((loaded) => {
      if (!active) return;
      setBuilderOffersBySlug((prev) => {
        const next = { ...prev };
        for (const entry of loaded) {
          if (entry) next[entry[0]] = entry[1];
        }
        return next;
      });
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [stack, builderOpen, modeBSlugKey, builderOffersBySlug]);

  const pickerRowsBySlug = useMemo(() => {
    const map = new Map<string, PickerIndexRow>();
    if (pickerRows) {
      for (const row of pickerRows) {
        map.set(row[0], row);
      }
    }
    return map;
  }, [pickerRows]);

  const visibleLayers = useMemo(
    () => (stack ? stack.layers.filter((layer) => customLayers.has(layer.slug)) : []),
    [stack, customLayers]
  );

  const visibleOffers = useMemo(
    () =>
      visibleLayers
        .map((layer) => offersBySlug[effectiveSlugBySlot[layer.slot] ?? layer.slug])
        .filter((o): o is Offer => Boolean(o)),
    [visibleLayers, offersBySlug, effectiveSlugBySlot]
  );

  const modeAGuardrails = useMemo(() => {
    if (!stack) return null;
    return evaluateStackGuardrails(
      visibleLayers.map((layer) => ({
        slot: layer.slot,
        label: layer.role,
        slug: effectiveSlugBySlot[layer.slot] ?? layer.slug,
      })),
      offersBySlug,
      pickerRowsBySlug,
      { commercialMode: true }
    );
  }, [stack, visibleLayers, effectiveSlugBySlot, offersBySlug, pickerRowsBySlug]);

  const generosity = useMemo(
    () => rollupCollectionGenerosity(visibleOffers),
    [visibleOffers]
  );

  const stackCopyMarkdown = useMemo(() => {
    if (!stack) return '';
    if (hasSlotSwaps && modeAGuardrails) {
      return formatSwappedBlueprintMarkdown(
        stack,
        visibleLayers,
        effectiveSlugBySlot,
        offersBySlug,
        pickerRowsBySlug,
        modeAGuardrails,
        hash
      );
    }
    return buildStackCopyMarkdown(stack, offersBySlug, isCustom ? customLayers : undefined);
  }, [
    stack,
    hasSlotSwaps,
    modeAGuardrails,
    visibleLayers,
    effectiveSlugBySlot,
    offersBySlug,
    pickerRowsBySlug,
    hash,
    isCustom,
    customLayers,
  ]);

  const layerCopy = useMemo(
    () =>
      stack
        ? buildStackLayerCopy(stack, offersBySlug, isCustom ? customLayers : undefined)
        : [],
    [stack, offersBySlug, isCustom, customLayers]
  );

  // Mode B derived metrics & exports
  const builderEntries = useMemo(
    () =>
      STACK_BUILDER_LAYERS.map((layer) => {
        const layerSlug = buildState.slots[layer.key];
        return layerSlug ? { slot: layer.key, label: layer.label, slug: layerSlug } : null;
      }).filter((v): v is { slot: StackLayerKey; label: string; slug: string } => v !== null),
    [buildState]
  );

  const builderGuardrails = useMemo(
    () =>
      evaluateStackGuardrails(builderEntries, builderOffersBySlug, pickerRowsBySlug, {
        commercialMode: buildState.commercialMode,
      }),
    [builderEntries, builderOffersBySlug, pickerRowsBySlug, buildState.commercialMode]
  );

  const builderShareHash = useMemo(() => serializeStackBuildHash(buildState), [buildState]);

  const builderMarkdown = useMemo(
    () =>
      formatCustomStackMarkdown(
        buildState,
        builderOffersBySlug,
        pickerRowsBySlug,
        builderGuardrails
      ),
    [buildState, builderOffersBySlug, pickerRowsBySlug, builderGuardrails]
  );

  const builderChecklist = useMemo(
    () =>
      formatSetupChecklistMarkdown(
        buildState,
        builderOffersBySlug,
        pickerRowsBySlug,
        builderGuardrails
      ),
    [buildState, builderOffersBySlug, pickerRowsBySlug, builderGuardrails]
  );

  const indexQueryLower = debouncedIndexQuery.toLowerCase();
  const filteredBlueprints = useMemo(
    () =>
      STACK_BLUEPRINTS.filter(
        (bp) =>
          matchesStackGoal(bp, activeStackFilter, pickerRowsBySlug) &&
          matchesStackQuery(bp, indexQueryLower)
      ),
    [activeStackFilter, pickerRowsBySlug, indexQueryLower]
  );

  const indexMatchingTools = useMemo(() => {
    if (!indexQueryLower || !pickerRows) return [];
    return filterPickerRows(pickerRows, indexQueryLower, { limit: 6 });
  }, [indexQueryLower, pickerRows]);

  const updateBuildState = (next: StackBuildState) => {
    setBuildState(next);
    const nextHash = serializeStackBuildHash(next);
    if (typeof window !== 'undefined') {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}${nextHash}`
      );
      setHash(nextHash);
    }
  };

  const applyModeAHash = (
    selectedLayers: readonly string[] | null,
    nextOverrides: Readonly<Record<string, string>>
  ) => {
    const nextHash = buildModeAHash(selectedLayers, nextOverrides);
    if (typeof window !== 'undefined') {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}${nextHash}`
      );
      setHash(nextHash);
    }
  };

  const go = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  if (slug && !stack) {
    return (
      <ErrorFallbackPage
        explicitVariant="not_found"
        notFound
        onNavigate={onNavigate}
        onBack={() => (onBack ? onBack('/stacks') : onNavigate('/stacks'))}
        backLabel="All starter stacks"
        backHref="/stacks"
      />
    );
  }

  // Index View (/stacks) + Mode B Builder
  if (!stack) {
    const activePreset = STACK_GOAL_PRESET_MAP.get(buildState.presetId);
    const openBuilder = () => {
      setBuilderOpen(true);
      ensurePickerLoaded();
      window.setTimeout(() => {
        builderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    };

    const addToolToBuilder = (toolSlug: string, category: string) => {
      const targetLayer: StackLayerKey =
        category === 'ai-ml' || category === 'mcp'
          ? 'ai'
          : category === 'databases-backend'
            ? 'database'
            : category === 'apis-integrations'
              ? 'email'
              : category === 'developer-tools'
                ? 'analytics'
                : category === 'cloud-hosting'
                  ? 'frontend'
                  : 'backend';
      const next: StackBuildState = {
        ...buildState,
        slots: { ...buildState.slots, [targetLayer]: toolSlug },
      };
      setBuilderOpen(true);
      updateBuildState(next);
      window.setTimeout(() => {
        builderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    };

    const filterCounts: Record<StackFilterId, number> = {
      all: STACK_BLUEPRINTS.length,
      saas: STACK_BLUEPRINTS.filter((b) => matchesStackGoal(b, 'saas', pickerRowsBySlug)).length,
      'ai-agents': STACK_BLUEPRINTS.filter((b) => matchesStackGoal(b, 'ai-agents', pickerRowsBySlug)).length,
      student: STACK_BLUEPRINTS.filter((b) => matchesStackGoal(b, 'student', pickerRowsBySlug)).length,
      'self-host': STACK_BLUEPRINTS.filter((b) => matchesStackGoal(b, 'self-host', pickerRowsBySlug)).length,
      'api-testing': STACK_BLUEPRINTS.filter((b) => matchesStackGoal(b, 'api-testing', pickerRowsBySlug)).length,
      'no-card': STACK_BLUEPRINTS.filter((b) => matchesStackGoal(b, 'no-card', pickerRowsBySlug)).length,
    };

    return (
      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 sm:pt-5 pb-8 sm:pb-12 flex flex-col gap-4 sm:gap-6">
        <section className="bg-sunshine-yellow rounded-[16px] sm:rounded-[26px] p-4 sm:p-7 md:p-9">
          <div className="flex flex-col gap-2.5 sm:gap-3.5 max-w-3xl">
            <HubBackButton label="Back" fallbackHref="/" onBack={onBack} onNavigate={onNavigate} />
            <h1 className="font-[var(--font-wallop)] font-extrabold text-[22px] sm:text-[36px] lg:text-[44px] leading-[1.06] sm:leading-[1.04] tracking-[-0.03em] text-midnight-mouth">
              $0 Starter Stack Blueprints
            </h1>
            <p className="font-[var(--font-inter)] text-[13px] sm:text-[15px] leading-[1.45] sm:leading-[1.5] text-ink max-w-2xl">
              {STACK_BLUEPRINTS.length} complete, zero-budget architectures — or build your own custom stack across 8 layers with live card and commercial-use guardrails.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11.5px] sm:text-[12.5px] font-[var(--font-wallop)] font-semibold text-midnight-mouth">
              <span className="inline-flex items-center gap-1.5 bg-paper rounded-full px-3 py-1 tabular-nums">
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                {STACK_BLUEPRINTS.length} blueprints
              </span>
              <span className="inline-flex items-center gap-1.5 bg-paper rounded-full px-3 py-1">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                $0 verified free tiers
              </span>
              <span className="inline-flex items-center gap-1.5 bg-paper rounded-full px-3 py-1">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Official docs linked
              </span>
              <button
                type="button"
                onClick={openBuilder}
                className="inline-flex items-center gap-1.5 bg-midnight-mouth text-daylight rounded-full px-4 py-1.5 min-h-[38px] font-[var(--font-wallop)] font-bold text-[12px] sm:text-[12.5px] cursor-pointer spring-pill"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Build your own $0 stack</span>
              </button>
            </div>
          </div>
        </section>

        {/* Mode B: Custom Goal-Driven $0 Stack Builder */}
        <section
          id="stack-builder"
          ref={builderRef}
          aria-label="Build your own $0 stack"
          className="bg-paper rounded-[18px] sm:rounded-[24px] border border-midnight-mouth/15 overflow-hidden scroll-mt-20"
        >
          <div className="bg-daylight px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <p className="font-[var(--font-mono)] font-bold text-[10.5px] uppercase tracking-[0.05em] text-ink/65">
                Interactive Stack Builder · Shareable URL hash
              </p>
              <h2 className="font-[var(--font-wallop)] font-extrabold text-[17px] sm:text-[21px] text-midnight-mouth leading-[1.15]">
                Build your own $0 stack
              </h2>
            </div>
            <button
              type="button"
              aria-expanded={builderOpen}
              onClick={() => {
                const nextOpen = !builderOpen;
                setBuilderOpen(nextOpen);
                if (nextOpen) ensurePickerLoaded();
              }}
              className="filter-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 min-h-[40px] bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-bold text-[12.5px] cursor-pointer shrink-0"
            >
              <span>{builderOpen ? 'Collapse builder' : 'Open builder'}</span>
            </button>
          </div>

          {builderOpen && (
            <div className="p-4 sm:p-6 flex flex-col gap-4 sm:gap-5">
              {/* Goal preset pills */}
              <div className="flex flex-col gap-2">
                <p className="font-[var(--font-mono)] font-bold text-[10.5px] uppercase tracking-[0.05em] text-ink/60">
                  1. Choose a goal preset
                </p>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {STACK_GOAL_PRESETS.map((preset) => {
                    const selected = buildState.presetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          ensurePickerLoaded();
                          setActiveBuilderLayer(null);
                          updateBuildState(createDefaultBuildState(preset.id as StackGoalPresetId));
                        }}
                        className={`filter-pill rounded-full px-3 py-1.5 min-h-[38px] text-[12px] sm:text-[12.5px] font-[var(--font-wallop)] font-semibold border cursor-pointer ${
                          selected
                            ? 'bg-midnight-mouth text-daylight border-midnight-mouth'
                            : 'bg-paper text-midnight-mouth border-midnight-mouth/14 hover:border-midnight-mouth/35'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
                {activePreset && (
                  <p className="font-[var(--font-inter)] text-[12.5px] text-ink/75">
                    {activePreset.description}
                    {activePreset.note ? ` ${activePreset.note}` : ''}
                  </p>
                )}
              </div>

              {/* Constraint toggles + Live Stack Audit Bar */}
              <div className="bg-daylight rounded-[16px] p-3 sm:p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={buildState.noCardOnly}
                      onClick={() => {
                        ensurePickerLoaded();
                        updateBuildState({ ...buildState, noCardOnly: !buildState.noCardOnly });
                      }}
                      className={`filter-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 min-h-[36px] text-[12px] font-[var(--font-wallop)] font-semibold border cursor-pointer ${
                        buildState.noCardOnly
                          ? 'bg-grass-green text-midnight-mouth border-midnight-mouth/25'
                          : 'bg-paper text-midnight-mouth border-midnight-mouth/12'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>No Credit Card Only</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={buildState.commercialMode}
                      onClick={() =>
                        updateBuildState({
                          ...buildState,
                          commercialMode: !buildState.commercialMode,
                        })
                      }
                      className={`filter-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 min-h-[36px] text-[12px] font-[var(--font-wallop)] font-semibold border cursor-pointer ${
                        buildState.commercialMode
                          ? 'bg-sunshine-yellow text-midnight-mouth border-midnight-mouth/25'
                          : 'bg-paper text-midnight-mouth border-midnight-mouth/12'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Warn Non-Commercial</span>
                    </button>
                  </div>

                  {/* Audit counters */}
                  <div
                    aria-live="polite"
                    className="flex flex-wrap items-center gap-1.5 text-[11.5px] font-[var(--font-wallop)] font-bold"
                  >
                    <span className="inline-flex items-center gap-1 rounded-full bg-paper border border-midnight-mouth/10 px-2.5 py-1 text-midnight-mouth tabular-nums">
                      <CheckCircle2 className="w-3.5 h-3.5 text-midnight-mouth" aria-hidden="true" />
                      {builderGuardrails.badgeText}
                    </span>
                    {builderGuardrails.cardRequiredSlugs.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-tangerine/40 px-2.5 py-1 text-midnight-mouth">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        Card required ({builderGuardrails.cardRequiredSlugs.length})
                      </span>
                    )}
                    {buildState.commercialMode && builderGuardrails.nonCommercialSlugs.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-bubblegum-pink/45 px-2.5 py-1 text-midnight-mouth">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        Non-commercial ({builderGuardrails.nonCommercialSlugs.length})
                      </span>
                    )}
                    {builderGuardrails.trialWarningSlugs.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sunshine-yellow/75 px-2.5 py-1 text-midnight-mouth">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        Trial/credit ({builderGuardrails.trialWarningSlugs.length})
                      </span>
                    )}
                  </div>
                </div>

                {/* Explicit warning details */}
                {(builderGuardrails.cardRequiredSlugs.length > 0 ||
                  (buildState.commercialMode && builderGuardrails.nonCommercialSlugs.length > 0) ||
                  builderGuardrails.trialWarningSlugs.length > 0) && (
                  <ul className="flex flex-col gap-1 text-[12px] font-[var(--font-inter)] text-midnight-mouth bg-paper rounded-[12px] p-3 border border-midnight-mouth/10">
                    {builderGuardrails.cardRequiredSlugs.map((s) => (
                      <li key={`card-${s}`}>
                        <strong>Card required:</strong> {builderOffersBySlug[s]?.identity.name ?? formatSlugLabel(s)} asks for a billing card for signup or verification.
                      </li>
                    ))}
                    {buildState.commercialMode &&
                      builderGuardrails.nonCommercialSlugs.map((w) => (
                        <li key={`nc-${w.slug}`}>
                          <strong>Commercial warning:</strong> {w.reason}
                        </li>
                      ))}
                    {builderGuardrails.trialWarningSlugs.map((w) => (
                      <li key={`tr-${w.slug}`}>
                        <strong>Trial/credit note:</strong> {w.reason}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* 8 Layer slots */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3.5">
                {STACK_BUILDER_LAYERS.map((layer) => {
                  const chosenSlug = buildState.slots[layer.key];
                  const chosenOffer = chosenSlug ? builderOffersBySlug[chosenSlug] : undefined;
                  const chosenRow = chosenSlug ? pickerRowsBySlug.get(chosenSlug) : undefined;
                  const label = chosenOffer?.identity.name ?? chosenRow?.[1] ?? (chosenSlug ? formatSlugLabel(chosenSlug) : '');
                  const cardBadge = chosenOffer
                    ? chosenOffer.access.requirements.card_required === 'not_required'
                      ? { label: 'No card', isNoCard: true }
                      : chosenOffer.access.requirements.card_required === 'required'
                        ? { label: 'Card required', isNoCard: false }
                        : { label: 'Card unconfirmed', isNoCard: false }
                    : cardLabelFromCode(chosenRow?.[4]);
                  const ncWarn = chosenSlug && buildState.commercialMode
                    ? getNonCommercialWarning(chosenSlug, chosenOffer, chosenRow)
                    : null;
                  const trialWarn = chosenSlug
                    ? getTrialWarning(chosenSlug, chosenOffer, chosenRow)
                    : null;
                  const pickerOpen = activeBuilderLayer === layer.key;

                  return (
                    <article
                      key={layer.key}
                      className={`rounded-[16px] border p-3.5 flex flex-col gap-2.5 ${
                        chosenSlug ? 'bg-paper border-midnight-mouth/15' : 'bg-daylight/50 border-dashed border-midnight-mouth/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-[var(--font-mono)] font-bold text-[10.5px] uppercase tracking-[0.04em] text-ink/65">
                          {layer.label}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              ensurePickerLoaded();
                              setActiveBuilderLayer(pickerOpen ? null : layer.key);
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-daylight hover:bg-midnight-mouth hover:text-daylight text-midnight-mouth px-2.5 py-1 min-h-[32px] font-[var(--font-wallop)] font-semibold text-[11.5px] cursor-pointer transition-colors"
                          >
                            {chosenSlug ? (
                              <>
                                <ArrowLeftRight className="w-3 h-3" aria-hidden="true" />
                                <span>Swap</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3 h-3" aria-hidden="true" />
                                <span>Add tool</span>
                              </>
                            )}
                          </button>
                          {chosenSlug && (
                            <button
                              type="button"
                              aria-label={`Remove ${label} from ${layer.label}`}
                              onClick={() => {
                                const nextSlots = { ...buildState.slots };
                                delete nextSlots[layer.key];
                                updateBuildState({ ...buildState, slots: nextSlots });
                              }}
                              className="w-8 h-8 rounded-full inline-flex items-center justify-center bg-paper border border-midnight-mouth/12 text-midnight-mouth/75 hover:bg-midnight-mouth hover:text-daylight cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>

                      {chosenSlug ? (
                        <div className="flex items-start justify-between gap-2.5">
                          <a
                            href={`/offer/${chosenSlug}`}
                            onClick={(e) => go(e, `/offer/${chosenSlug}`)}
                            className="flex items-center gap-2.5 min-w-0 group"
                          >
                            {chosenOffer ? (
                              <OfferLogo
                                offer={chosenOffer}
                                imgClassName="w-9 h-9 p-1 bg-paper border border-midnight-mouth/12 rounded-[9px]"
                              />
                            ) : (
                              <HubLogoTile
                                src={getHubOfferLogo(chosenSlug)}
                                alt=""
                                fallbackLabel={label}
                                size="sm"
                              />
                            )}
                            <div className="min-w-0">
                              <span className="block font-[var(--font-wallop)] font-extrabold text-[14px] text-midnight-mouth group-hover:underline underline-offset-4 truncate">
                                {label}
                              </span>
                              <span className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] font-[var(--font-inter)] text-ink/65">
                                <span
                                  className={`rounded-full px-2 py-0.5 font-[var(--font-wallop)] font-semibold text-[10.5px] ${
                                    cardBadge.isNoCard
                                      ? 'bg-grass-green/35 text-midnight-mouth'
                                      : 'bg-tangerine/35 text-midnight-mouth'
                                  }`}
                                >
                                  {cardBadge.label}
                                </span>
                                {ncWarn && (
                                  <span className="rounded-full bg-bubblegum-pink/40 text-midnight-mouth px-2 py-0.5 font-[var(--font-wallop)] font-semibold text-[10.5px]">
                                    ⚠ Non-commercial
                                  </span>
                                )}
                                {trialWarn && (
                                  <span className="rounded-full bg-sunshine-yellow/70 text-midnight-mouth px-2 py-0.5 font-[var(--font-wallop)] font-semibold text-[10.5px]">
                                    ⚠ Trial
                                  </span>
                                )}
                              </span>
                            </div>
                          </a>
                          <a
                            href={`/compare?a=${encodeURIComponent(chosenSlug)}`}
                            onClick={(e) => go(e, `/compare?a=${encodeURIComponent(chosenSlug)}`)}
                            className="shrink-0 font-[var(--font-wallop)] font-semibold text-[11px] text-midnight-mouth underline underline-offset-4 pt-1"
                          >
                            Compare
                          </a>
                        </div>
                      ) : (
                        <p className="font-[var(--font-inter)] text-[12px] text-ink/60 py-1">
                          Empty slot — click <strong>Add tool</strong> to search all catalog offers.
                        </p>
                      )}

                      {pickerOpen && (
                        <InlineToolPicker
                          label={`Pick ${layer.label}`}
                          placeholder={layer.placeholder}
                          pickerRows={pickerRows}
                          pickerLoading={pickerLoading}
                          pickerError={pickerError}
                          onRequestLoad={ensurePickerLoaded}
                          pickerRowsBySlug={pickerRowsBySlug}
                          preferredSlugs={chosenSlug ? getSuggestedAlternativeSlugs(chosenSlug) : []}
                          categoryHints={layer.categoryHints}
                          noCardOnly={buildState.noCardOnly}
                          excludeSlug={chosenSlug}
                          commercialMode={buildState.commercialMode}
                          onPick={(pickedSlug) => {
                            updateBuildState({
                              ...buildState,
                              slots: { ...buildState.slots, [layer.key]: pickedSlug },
                            });
                            setActiveBuilderLayer(null);
                          }}
                          onClose={() => setActiveBuilderLayer(null)}
                        />
                      )}
                    </article>
                  );
                })}
              </div>

              {/* Exports bar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-midnight-mouth/10">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-live="polite"
                    onClick={async () => {
                      const ok = await copyText(builderMarkdown);
                      if (ok) triggerCopied('builder-md');
                    }}
                    className="inline-flex items-center gap-1.5 bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[12.5px] rounded-full px-3.5 py-2 min-h-[40px] cursor-pointer spring-pill"
                  >
                    {copiedAction === 'builder-md' ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy Stack Markdown</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    aria-live="polite"
                    onClick={async () => {
                      const ok = await copyText(builderChecklist);
                      if (ok) triggerCopied('builder-checklist');
                    }}
                    className="inline-flex items-center gap-1.5 bg-paper border border-midnight-mouth/18 text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[12.5px] rounded-full px-3.5 py-2 min-h-[40px] cursor-pointer hover:bg-daylight"
                  >
                    {copiedAction === 'builder-checklist' ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy Setup Checklist</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    aria-live="polite"
                    onClick={async () => {
                      const url = `${window.location.origin}/stacks${builderShareHash}`;
                      const ok = await copyText(url);
                      if (ok) triggerCopied('builder-url');
                    }}
                    className="inline-flex items-center gap-1.5 bg-paper border border-midnight-mouth/18 text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[12.5px] rounded-full px-3.5 py-2 min-h-[40px] cursor-pointer hover:bg-daylight"
                  >
                    {copiedAction === 'builder-url' ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy Share URL</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBuilderMarkdown((v) => !v)}
                    className="font-[var(--font-wallop)] font-semibold text-[12px] text-midnight-mouth underline underline-offset-4 cursor-pointer"
                  >
                    {showBuilderMarkdown ? 'Hide Markdown' : 'Preview Markdown'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveBuilderLayer(null);
                      updateBuildState(createDefaultBuildState('blank'));
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-daylight text-midnight-mouth px-3 py-1.5 min-h-[36px] font-[var(--font-wallop)] font-semibold text-[12px] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                </div>
              </div>

              {showBuilderMarkdown && (
                <pre className="font-mono text-[11px] sm:text-[11.5px] text-ink/75 bg-daylight rounded-[12px] p-3.5 overflow-x-auto whitespace-pre-wrap break-all border border-midnight-mouth/10">
                  {builderMarkdown}
                </pre>
              )}
            </div>
          )}
        </section>

        {/* Index search & goal filter pills */}
        <section
          aria-label="Search and filter starter stack blueprints"
          className="bg-daylight rounded-[18px] p-3 sm:p-4 flex flex-col gap-2.5"
        >
          <div className="relative">
            <label htmlFor="stacks-search-input" className="sr-only">
              Search blueprints or tools across FreeStack
            </label>
            <Search className="w-4 h-4 text-midnight-mouth/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              id="stacks-search-input"
              type="search"
              value={indexQuery}
              onFocus={ensurePickerLoaded}
              onChange={(e) => {
                setIndexQuery(e.target.value);
                ensurePickerLoaded();
              }}
              placeholder="Search blueprints or tools (e.g. FastAPI, Supabase, RAG, student, self-host)..."
              autoComplete="off"
              className="w-full min-h-[44px] bg-paper border border-midnight-mouth/15 rounded-full pl-10 pr-10 py-2 text-[16px] font-[var(--font-inter)] text-midnight-mouth placeholder:text-ink/50"
            />
            {indexQuery && (
              <button
                type="button"
                aria-label="Clear stack search"
                onClick={() => {
                  setIndexQuery('');
                  setDebouncedIndexQuery('');
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full inline-flex items-center justify-center text-midnight-mouth/70 hover:bg-daylight cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {STACK_FILTER_PILLS.map((pill) => {
              const selected = activeStackFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setActiveStackFilter(pill.id);
                    if (pill.id === 'no-card') ensurePickerLoaded();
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

          {indexQueryLower && indexMatchingTools.length > 0 && (
            <div className="bg-paper rounded-[12px] border border-midnight-mouth/10 p-2.5 flex flex-col gap-1.5">
              <p className="font-[var(--font-mono)] text-[10.5px] font-bold uppercase tracking-[0.04em] text-ink/60 px-1">
                Matching catalog tools — add to your custom stack
              </p>
              <div className="flex flex-wrap gap-1.5">
                {indexMatchingTools.map((row) => (
                  <button
                    key={row[0]}
                    type="button"
                    onClick={() => addToolToBuilder(row[0], row[3])}
                    className="inline-flex items-center gap-1.5 rounded-full bg-daylight hover:bg-midnight-mouth hover:text-daylight text-midnight-mouth px-3 py-1.5 min-h-[34px] text-[12px] font-[var(--font-wallop)] font-semibold cursor-pointer transition-colors"
                  >
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    <span>{row[1]}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        <section
          aria-label="Starter stack blueprints"
          className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-5"
        >
          {filteredBlueprints.map((item, bpIdx) => (
            <a
              key={item.slug}
              href={`/stacks/${item.slug}`}
              onClick={(e) => go(e, `/stacks/${item.slug}`)}
              className="group bg-paper rounded-[18px] sm:rounded-[22px] border border-midnight-mouth/12 overflow-hidden flex flex-col justify-between transition-colors hover:border-midnight-mouth/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-blue"
            >
              <div>
                <div className={`h-2 w-full ${getCategoryBgClass(item.accentColor)}`} />
                <div className="p-4 sm:p-6 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className="font-[var(--font-mono)] font-semibold text-[10.5px] sm:text-[11px] uppercase tracking-[0.05em] text-ink/65">
                        Blueprint {String(bpIdx + 1).padStart(2, '0')} · {item.audience}
                      </p>
                      <h2 className="font-[var(--font-wallop)] font-extrabold text-[18px] sm:text-[22px] leading-[1.16] tracking-[-0.02em] text-midnight-mouth group-hover:underline underline-offset-4 mt-1">
                        {item.heading}
                      </h2>
                    </div>
                    <span className="shrink-0 rounded-full bg-daylight border border-midnight-mouth/10 px-2.5 py-1 font-[var(--font-mono)] font-bold text-[11px] text-midnight-mouth tabular-nums">
                      $0/mo
                    </span>
                  </div>

                  <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[13.5px] leading-[1.45] text-ink/80">
                    {item.summary}
                  </p>

                  {/* Scannable architecture layer preview */}
                  <ul
                    aria-label={`${item.heading} layers`}
                    className="rounded-[12px] sm:rounded-[14px] bg-daylight/75 border border-midnight-mouth/8 divide-y divide-midnight-mouth/8 overflow-hidden"
                  >
                    {item.layers.map((layer, layerIdx) => {
                      const label = formatSlugLabel(layer.slug);
                      return (
                        <li
                          key={layer.slug}
                          className="px-2.5 sm:px-3.5 py-2 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="hidden sm:inline font-[var(--font-mono)] text-[10.5px] font-semibold text-ink/50 tabular-nums shrink-0">
                              {String(layerIdx + 1).padStart(2, '0')}
                            </span>
                            <HubLogoTile
                              src={getHubOfferLogo(layer.slug)}
                              alt=""
                              fallbackLabel={label}
                              size="xs"
                              className="w-6 h-6 p-0.5 rounded-[7px]"
                            />
                            <span className="font-[var(--font-wallop)] font-bold text-[12.5px] sm:text-[13px] text-midnight-mouth truncate">
                              {label}
                            </span>
                          </div>
                          <span className="font-[var(--font-inter)] text-[11px] sm:text-[12px] text-ink/65 text-right truncate max-w-[46%]">
                            {layer.role}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              <div className="px-4 sm:px-6 py-3 bg-daylight/40 border-t border-midnight-mouth/8 flex items-center justify-between gap-3">
                <span className="font-[var(--font-inter)] text-[11.5px] sm:text-[12px] text-ink/70 tabular-nums">
                  {item.layers.length} verified free layers
                </span>
                <span className="inline-flex items-center gap-1.5 font-[var(--font-wallop)] font-bold text-[12.5px] sm:text-[13px] text-midnight-mouth shrink-0">
                  <span>View blueprint</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </div>
            </a>
          ))}
        </section>

        {filteredBlueprints.length === 0 && (
          <section className="bg-daylight rounded-[18px] p-6 flex flex-col items-start gap-2.5">
            <p className="font-[var(--font-wallop)] font-bold text-[16px] text-midnight-mouth">
              No blueprints match your current filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveStackFilter('all');
                setIndexQuery('');
                setDebouncedIndexQuery('');
              }}
              className="rounded-full bg-midnight-mouth text-daylight px-4 py-2 font-[var(--font-wallop)] font-semibold text-[12.5px] cursor-pointer"
            >
              Show all {STACK_BLUEPRINTS.length} blueprints
            </button>
          </section>
        )}

        <HubFaqAccordion faqs={INDEX_FAQS} defaultOpenFirst={false} />
      </div>
    );
  }

  // Detail View (/stacks/:slug — Mode A with live Swap tool)
  const loadedOffers = Object.values(offersBySlug);
  const noCardLoadedCount = visibleOffers.filter(
    (o) => o.access.requirements.card_required === 'not_required'
  ).length;
  const cardRequiredCount = visibleOffers.filter(
    (o) => o.access.requirements.card_required === 'required'
  ).length;
  const hasTrialCredits = visibleOffers.some(
    (o) =>
      o.access.validity.type === 'trial_period' ||
      o.access.validity.type === 'credit_based' ||
      (o.access.validity.type === 'fixed_period' && Boolean(o.access.end_date))
  );
  const costBadgeLabel =
    visibleOffers.length === 0
      ? '$0 · Checking card rules'
      : cardRequiredCount > 0
        ? `$0 · Card Required on ${cardRequiredCount}`
        : hasTrialCredits
          ? '$0 · Has Trial Credits'
          : noCardLoadedCount === visibleOffers.length
            ? '$0 · All No-Card'
            : `$0 · ${noCardLoadedCount}/${visibleOffers.length} No-Card`;

  const badge = formatGenerosityBadge(
    generosity.generous > 0
      ? 'Generous'
      : generosity.moderate > 0
        ? 'Moderate'
        : generosity.limited > 0
          ? 'Limited'
          : 'Unknown'
  );

  const selectedLayerArg = isCustom ? [...customLayers] : null;

  return (
    <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 sm:pt-5 pb-8 sm:pb-12 flex flex-col gap-4 sm:gap-6">
      <section className="bg-paper rounded-[18px] sm:rounded-[26px] border border-midnight-mouth/12 overflow-hidden">
        <div className={`h-2.5 w-full ${getCategoryBgClass(stack.accentColor)}`} />
        <div className="p-4 sm:p-7 md:p-9 flex flex-col gap-3 sm:gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <HubBackButton
              label="Back"
              fallbackHref="/stacks"
              onBack={onBack}
              onNavigate={onNavigate}
            />
            <a
              href="/stacks"
              onClick={(e) => go(e, '/stacks')}
              className="inline-flex items-center bg-daylight text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[12.5px] rounded-full px-3 py-1.5 min-h-[34px] hover:bg-midnight-mouth hover:text-daylight transition-colors"
            >
              All starter stacks
            </a>
          </div>

          <div className="flex flex-col gap-2 max-w-3xl">
            <p className="font-[var(--font-mono)] font-semibold text-[11px] uppercase tracking-[0.05em] text-ink/65">
              Best for: {stack.audience}
            </p>
            <h1 className="font-[var(--font-wallop)] font-extrabold text-[22px] sm:text-[36px] lg:text-[42px] leading-[1.06] sm:leading-[1.04] tracking-[-0.03em] text-midnight-mouth">
              {stack.heading}
            </h1>
            <p className="font-[var(--font-inter)] text-[13px] sm:text-[15px] leading-[1.5] text-ink/85 max-w-2xl">
              {stack.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11.5px] sm:text-[12.5px] font-[var(--font-wallop)] font-semibold text-midnight-mouth">
            <span className="inline-flex items-center gap-1.5 bg-daylight rounded-full px-3 py-1 tabular-nums">
              {costBadgeLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 bg-daylight rounded-full px-3 py-1 tabular-nums">
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              {visibleLayers.length} {visibleLayers.length === 1 ? 'layer' : 'layers'}
            </span>
            {visibleOffers.length > 0 && (
              <span className="inline-flex items-center gap-1.5 bg-grass-green/35 rounded-full px-3 py-1 tabular-nums">
                <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                {noCardLoadedCount}/{visibleOffers.length} no credit card
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 tabular-nums ${
                badge.color === '#1b8a44'
                  ? 'bg-grass-green/35 text-midnight-mouth'
                  : badge.color === '#b88200'
                    ? 'bg-sunshine-yellow/55 text-midnight-mouth'
                    : badge.color === '#c95c06'
                      ? 'bg-paper border border-midnight-mouth/10 text-midnight-mouth/85'
                      : 'bg-paper text-midnight-mouth/60'
              }`}
            >
              {badge.label === 'Unknown' ? (
                <span>Free tier: unconfirmed</span>
              ) : (
                <>
                  <CreditCard className="w-3 h-3" aria-hidden="true" />
                  {badge.label} free tier
                </>
              )}
            </span>
            {modeAGuardrails && modeAGuardrails.nonCommercialSlugs.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-bubblegum-pink/45 px-3 py-1 text-midnight-mouth">
                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                Non-commercial warning ({modeAGuardrails.nonCommercialSlugs.length})
              </span>
            )}
            {modeAGuardrails && modeAGuardrails.cardRequiredSlugs.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-tangerine/40 px-3 py-1 text-midnight-mouth">
                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                Card required ({modeAGuardrails.cardRequiredSlugs.length})
              </span>
            )}
            {hasSlotSwaps && (
              <button
                type="button"
                onClick={() => applyModeAHash(selectedLayerArg, {})}
                className="inline-flex items-center gap-1 rounded-full bg-paper border border-midnight-mouth/18 px-3 py-1 text-[11.5px] font-[var(--font-wallop)] font-semibold text-midnight-mouth cursor-pointer hover:bg-daylight"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reset all swaps</span>
              </button>
            )}
          </div>
          {modeAGuardrails &&
            (modeAGuardrails.nonCommercialSlugs.length > 0 ||
              modeAGuardrails.trialWarningSlugs.length > 0) && (
              <ul className="flex flex-col gap-1 text-[12px] font-[var(--font-inter)] text-midnight-mouth bg-daylight rounded-[12px] p-3 border border-midnight-mouth/10 max-w-3xl">
                {modeAGuardrails.nonCommercialSlugs.map((w) => (
                  <li key={`ma-nc-${w.slug}`}>
                    <strong>Non-commercial warning:</strong> {w.reason}
                  </li>
                ))}
                {modeAGuardrails.trialWarningSlugs.map((w) => (
                  <li key={`ma-tr-${w.slug}`}>
                    <strong>Trial/credit note:</strong> {w.reason}
                  </li>
                ))}
              </ul>
            )}
        </div>
      </section>

      {/* Copy Stack Markdown + Share URL */}
      {loadedOffers.length > 0 && (
        <section className="bg-daylight rounded-[16px] sm:rounded-[20px] p-3.5 sm:p-5 flex flex-col gap-2.5 sm:gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:items-start">
            <div>
              <p className="font-[var(--font-mono)] font-bold text-[10.5px] sm:text-[11px] uppercase tracking-[0.05em] text-ink/65">
                Copy this stack
              </p>
              <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[13px] leading-[1.45] text-ink/85">
                Markdown + citation for your README or docs{hasSlotSwaps ? ' (includes your swapped tools).' : '.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-live="polite"
                onClick={async () => {
                  const ok = await copyText(stackCopyMarkdown);
                  if (ok) triggerCopied('modea-md');
                }}
                className="inline-flex items-center gap-1.5 bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[12.5px] rounded-full px-3.5 py-1.5 min-h-[38px] shrink-0 cursor-pointer spring-pill"
              >
                {copiedAction === 'modea-md' ? (
                  <>
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Copy Markdown</span>
                  </>
                )}
              </button>
              <button
                type="button"
                aria-live="polite"
                onClick={async () => {
                  const ok = await copyText(window.location.href);
                  if (ok) triggerCopied('modea-url');
                }}
                className="inline-flex items-center gap-1.5 bg-paper border border-midnight-mouth/15 text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[12.5px] rounded-full px-3.5 py-1.5 min-h-[38px] shrink-0 cursor-pointer hover:bg-midnight-mouth hover:text-daylight transition-colors"
              >
                {copiedAction === 'modea-url' ? (
                  <>
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Copy Share URL</span>
                  </>
                )}
              </button>
            </div>
          </div>
          <pre className="font-mono text-[11px] sm:text-[11.5px] text-ink/70 bg-paper rounded-[10px] p-3 sm:p-4 overflow-x-auto whitespace-pre-wrap break-all border border-midnight-mouth/10">
            {stackCopyMarkdown}
          </pre>
          <p className="font-[var(--font-inter)] text-[11px] sm:text-[11.5px] text-ink/55 max-w-2xl">
            {generosity.generous > 0
              ? `${generosity.generous} of ${generosity.total} layers carry a generous ongoing free tier with no credit card and a documented quota.`
              : generosity.moderate > 0
                ? `${generosity.moderate} of ${generosity.total} layers are permanently free tiers.`
                : `All ${generosity.total} layers document free limits; card rules vary—check each listing.`}{' '}
            {collectionTrialWording(
              rollupCollectionGenerosity(
                hasSlotSwaps
                  ? visibleOffers
                  : layerCopy.map((l) => offersBySlug[l.slug]).filter(Boolean)
              )
            )}
          </p>
        </section>
      )}

      {/* Hash-based layer customizer (#layers=..., preserving #slots=...) */}
      {loadedOffers.length > 0 && (
        <section className="bg-daylight rounded-[16px] sm:rounded-[20px] p-3.5 sm:p-5 flex flex-col gap-2.5 sm:gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:items-start">
            <div>
              <p className="font-[var(--font-mono)] font-bold text-[10.5px] sm:text-[11px] uppercase tracking-[0.05em] text-ink/65">
                Customize layers
              </p>
              <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[13px] leading-[1.45] text-ink/85">
                Toggle layers or click <strong>Swap tool</strong> on any card below. The URL hash updates so you can share it.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {stack.layers.map((layer) => {
                const active = customLayers.has(layer.slug);
                const effSlug = effectiveSlugBySlot[layer.slot] ?? layer.slug;
                return (
                  <button
                    key={layer.slug}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      const next = new Set(customLayers);
                      if (next.has(layer.slug)) next.delete(layer.slug);
                      else next.add(layer.slug);
                      if (next.size === 0 || next.size === stack.layers.length) {
                        applyModeAHash(null, slotOverrides);
                      } else {
                        applyModeAHash([...next], slotOverrides);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-[11.5px] font-[var(--font-wallop)] font-semibold shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-midnight-mouth text-daylight'
                        : 'bg-paper text-midnight-mouth border border-midnight-mouth/10 hover:bg-midnight-mouth/25'
                    }`}
                  >
                    {active ? (
                      <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                    ) : null}
                    {formatSlugLabel(effSlug)}
                  </button>
                );
              })}
            </div>
          </div>
          {(isCustom || hasSlotSwaps) && (
            <p className="font-[var(--font-inter)] text-[11px] sm:text-[11.5px] text-ink/55 italic max-w-2xl">
              Custom variant: {customLayers.size} of {stack.layers.length} layers
              {hasSlotSwaps ? ' with swapped tool(s)' : ''}. Share this URL to{' '}
              <code className="font-mono text-ink">{hash || '#layers=...'}</code>
            </p>
          )}
        </section>
      )}

      {/* Architecture at a glance flow */}
      <section
        aria-label="Architecture overview"
        className="bg-daylight rounded-[16px] sm:rounded-[20px] p-3.5 sm:p-5 flex flex-col gap-2.5"
      >
        <p className="font-[var(--font-mono)] font-bold text-[10.5px] sm:text-[11px] uppercase tracking-[0.05em] text-ink/65">
          Stack overview · jump to any layer
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {visibleLayers.map((layer, index) => {
            const effSlug = effectiveSlugBySlot[layer.slot] ?? layer.slug;
            const label = offersBySlug[effSlug]?.identity.name ?? formatSlugLabel(effSlug);
            return (
              <a
                key={layer.slot}
                href={`#layer-${layer.slot}`}
                className="inline-flex items-center gap-2 bg-paper rounded-full pl-1.5 pr-3 py-1 border border-midnight-mouth/10 hover:border-midnight-mouth/30 transition-colors"
              >
                <HubLogoTile
                  src={offersBySlug[effSlug]?.identity.logo_url || getHubOfferLogo(effSlug)}
                  alt=""
                  fallbackLabel={label}
                  size="xs"
                  className="w-6 h-6 p-0.5 rounded-full border-0"
                />
                <span className="font-[var(--font-mono)] text-[10.5px] font-semibold text-ink/55 tabular-nums">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="font-[var(--font-wallop)] font-bold text-[12px] sm:text-[12.5px] text-midnight-mouth truncate max-w-[140px]">
                  {formatSlugLabel(effSlug)}
                </span>
              </a>
            );
          })}
        </div>
      </section>

      {/* Detailed layer cards (with Swap tool button outside <a>) */}
      <section
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4"
        aria-label="Architecture layers"
      >
        {visibleLayers.map((layer, index) => {
          const effSlug = effectiveSlugBySlot[layer.slot] ?? layer.slug;
          const isSwapped = effSlug !== layer.slug;
          const offer = offersBySlug[effSlug];
          const baseOffer = offersBySlug[layer.slug];
          const label = offer?.identity.name ?? formatSlugLabel(effSlug);
          const verdict = offer ? classifyTierGenerosity(offer) : null;
          const gBadge = verdict ? formatGenerosityBadge(verdict.label) : null;
          const pickerOpen = swappingSlot === layer.slot;
          const suggestedAlts = getSuggestedAlternativeSlugs(layer.slug);
          const categoryHints = baseOffer?.classification.category
            ? [baseOffer.classification.category]
            : offer?.classification.category
              ? [offer.classification.category]
              : [];
          const ncWarn = getNonCommercialWarning(effSlug, offer, pickerRowsBySlug.get(effSlug));
          const trialWarn = getTrialWarning(effSlug, offer, pickerRowsBySlug.get(effSlug));

          return (
            <article
              id={`layer-${layer.slot}`}
              key={layer.slot}
              className="group bg-paper rounded-[16px] sm:rounded-[20px] border border-midnight-mouth/12 overflow-hidden flex flex-col justify-between transition-colors hover:border-midnight-mouth/30 scroll-mt-24"
            >
              <div>
                <div className={`h-1.5 w-full ${getCategoryBgClass(stack.accentColor)}`} />
                <a
                  href={`/offer/${effSlug}`}
                  onClick={(e) => go(e, `/offer/${effSlug}`)}
                  className="p-4 sm:p-5 flex flex-col gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-blue"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-full bg-daylight px-2.5 py-0.5 font-[var(--font-mono)] font-bold text-[10.5px] uppercase tracking-[0.04em] text-midnight-mouth/80">
                      {String(index + 1).padStart(2, '0')} · {layer.role}
                    </span>
                    <span className="w-7 h-7 rounded-full bg-daylight text-midnight-mouth group-hover:bg-midnight-mouth group-hover:text-daylight transition-colors inline-flex items-center justify-center shrink-0">
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {offer ? (
                      <OfferLogo
                        offer={offer}
                        imgClassName="w-10 h-10 sm:w-11 sm:h-11 p-1 bg-paper border border-midnight-mouth/12 rounded-[10px]"
                      />
                    ) : (
                      <HubLogoTile
                        src={getHubOfferLogo(effSlug)}
                        alt={`${label} logo`}
                        fallbackLabel={label}
                        size="md"
                      />
                    )}
                    <div className="min-w-0">
                      <h2 className="font-[var(--font-wallop)] font-extrabold text-[15.5px] sm:text-[17px] leading-[1.2] text-midnight-mouth group-hover:underline underline-offset-4">
                        {label}
                      </h2>
                      {offer && (
                        <p className="font-[var(--font-inter)] text-[11.5px] text-ink/65 truncate mt-0.5">
                          {offer.identity.provider}
                        </p>
                      )}
                      {isSwapped && (
                        <p className="font-[var(--font-mono)] text-[10px] font-bold text-midnight-mouth/70 mt-0.5">
                          Swapped from {formatSlugLabel(layer.slug)}
                        </p>
                      )}
                    </div>
                  </div>

                  <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[13px] leading-[1.5] text-ink/85">
                    {isSwapped
                      ? offer?.description ?? 'Custom drop-in replacement selected for this stack slot.'
                      : layer.why}
                  </p>

                  {(ncWarn || trialWarn) && (
                    <div className="flex flex-wrap gap-1.5 text-[10.5px] font-[var(--font-wallop)] font-semibold">
                      {ncWarn && (
                        <span className="rounded-full bg-bubblegum-pink/40 text-midnight-mouth px-2 py-0.5">
                          ⚠ Non-commercial
                        </span>
                      )}
                      {trialWarn && (
                        <span className="rounded-full bg-sunshine-yellow/70 text-midnight-mouth px-2 py-0.5">
                          ⚠ Trial / credit
                        </span>
                      )}
                    </div>
                  )}

                  {offer && (
                    <div className="flex flex-col gap-1 rounded-[10px] bg-daylight/60 px-3 py-2 text-[11.5px] sm:text-[12px] font-[var(--font-inter)] text-ink/85">
                      <p className="font-[var(--font-wallop)] font-semibold text-midnight-mouth capitalize">
                        Pricing model: {offer.classification.pricing_model.replace(/_/g, ' ')}
                      </p>
                      <ul className="flex flex-col gap-0.5">
                        {formatLimits(offer).map((line, limitIndex) => (
                          <li key={limitIndex}>• {line}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </a>
              </div>

              <div className="px-4 sm:px-5 py-2.5 bg-daylight/40 border-t border-midnight-mouth/8 flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  {gBadge ? (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-[var(--font-wallop)] font-semibold ${
                        gBadge.color === '#1b8a44'
                          ? 'bg-grass-green/40 text-midnight-mouth'
                          : gBadge.color === '#b88200'
                            ? 'bg-sunshine-yellow/55 text-midnight-mouth'
                            : gBadge.color === '#c95c06'
                              ? 'bg-paper border border-midnight-mouth/10 text-midnight-mouth/85'
                              : 'bg-paper text-midnight-mouth/60'
                      }`}
                    >
                      {gBadge.label === 'Unknown' ? (
                        <span>Free tier: unconfirmed</span>
                      ) : (
                        <>
                          <CreditCard className="w-3 h-3" aria-hidden="true" />
                          {gBadge.label} free tier
                        </>
                      )}
                    </span>
                  ) : (
                    <span className="font-[var(--font-inter)] text-[11px] text-ink/65">
                      Inspect free tier
                    </span>
                  )}

                  <div className="flex items-center gap-1.5">
                    {isSwapped && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = { ...slotOverrides };
                          delete next[layer.slot];
                          applyModeAHash(selectedLayerArg, next);
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-paper border border-midnight-mouth/15 px-2.5 py-1 min-h-[30px] text-[11px] font-[var(--font-wallop)] font-semibold text-midnight-mouth cursor-pointer hover:bg-daylight"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>Reset</span>
                      </button>
                    )}
                    <button
                      type="button"
                      aria-expanded={pickerOpen}
                      onClick={() => {
                        ensurePickerLoaded();
                        setSwappingSlot(pickerOpen ? null : layer.slot);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-paper border border-midnight-mouth/18 hover:bg-midnight-mouth hover:text-daylight px-2.5 py-1 min-h-[32px] text-[11px] font-[var(--font-wallop)] font-semibold text-midnight-mouth cursor-pointer transition-colors"
                    >
                      <ArrowLeftRight className="w-3 h-3" aria-hidden="true" />
                      <span>Swap tool</span>
                    </button>
                  </div>
                </div>

                {offer?.access.requirements.card_required === 'not_required' && (
                  <p className="font-[var(--font-inter)] text-[10.5px] text-ink/55">
                    No credit card
                  </p>
                )}

                {pickerOpen && (
                  <InlineToolPicker
                    label={`Swap ${layer.role}`}
                    placeholder={`Replace ${formatSlugLabel(effSlug)}...`}
                    pickerRows={pickerRows}
                    pickerLoading={pickerLoading}
                    pickerError={pickerError}
                    onRequestLoad={ensurePickerLoaded}
                    pickerRowsBySlug={pickerRowsBySlug}
                    preferredSlugs={suggestedAlts}
                    categoryHints={categoryHints}
                    excludeSlug={effSlug}
                    commercialMode
                    onPick={(pickedSlug) => {
                      const next = { ...slotOverrides };
                      if (pickedSlug === layer.slug) {
                        delete next[layer.slot];
                      } else {
                        next[layer.slot] = pickedSlug;
                      }
                      applyModeAHash(selectedLayerArg, next);
                      setSwappingSlot(null);
                    }}
                    onClose={() => setSwappingSlot(null)}
                  />
                )}
              </div>
            </article>
          );
        })}
      </section>

      <section className="bg-daylight rounded-[16px] sm:rounded-[20px] p-3.5 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[13.5px] text-ink/80">
          Want to swap any layer or build from scratch? Browse verified drop-in options.
        </p>
        <div className="flex flex-wrap gap-2">
          <a
            href="/alternatives"
            onClick={(e) => go(e, '/alternatives')}
            className="inline-flex items-center gap-1.5 bg-paper text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[12.5px] rounded-full px-3.5 py-1.5 border border-midnight-mouth/12 hover:bg-midnight-mouth hover:text-daylight transition-colors"
          >
            <span>Free Alternatives</span>
          </a>
          <a
            href="/compare"
            onClick={(e) => go(e, '/compare')}
            className="inline-flex items-center gap-1.5 bg-paper text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[12.5px] rounded-full px-3.5 py-1.5 border border-midnight-mouth/12 hover:bg-midnight-mouth hover:text-daylight transition-colors"
          >
            <span>Comparisons</span>
          </a>
          <a
            href="/stacks"
            onClick={(e) => go(e, '/stacks')}
            className="inline-flex items-center gap-1.5 bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[12.5px] rounded-full px-3.5 py-1.5"
          >
            <span>All Starter Stacks</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </section>

      <HubFaqAccordion faqs={stack.faqs} defaultOpenFirst />
    </div>
  );
}
