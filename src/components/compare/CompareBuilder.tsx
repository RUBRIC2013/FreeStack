import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  Link2,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { Offer } from '../../types/resource';
import { COMPARISON_HUBS } from '../../lib/seo/seoHubs';
import { formatSlugLabel, getHubOfferLogo } from '../../lib/seo/hubLogos';
import { fetchOfferDetailApi } from '../../lib/data/resources';
import { useDebouncedValue } from '../../lib/data/useOffersApi';
import { loadPickerIndex } from '../../lib/data/pickerIndex';
import {
  PICKER_CARD,
  filterPickerRows,
  type PickerIndexRow,
} from '../../lib/compare/pickerSchema';
import {
  MAX_COMPARE_SLUGS,
  buildCompareSearch,
  extractCompareAttributes,
  findMatchingComparisonHub,
  formatCompareMarkdown,
  type CompareOfferAttributes,
} from '../../lib/compare/compareState';
import { safeExternalUrl } from '../../lib/utils/safeExternalUrl';
import { HubLogoTile } from '../offers/HubLogoTile';
import { OfferLogo } from '../offers/OfferLogo';

export interface SharedPickerState {
  rows: PickerIndexRow[] | null;
  isLoading: boolean;
  error: string | null;
  ensureLoaded: () => void;
  retry: () => void;
}

/** Shared hook so ComparePage search and CompareBuilder slots share one lazy fetch. */
export function useLazyPickerIndex(): SharedPickerState {
  const [rows, setRows] = useState<PickerIndexRow[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const startedRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const triggerLoad = useCallback(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    setIsLoading(true);
    setError(null);
    loadPickerIndex()
      .then((payload) => {
        if (!mountedRef.current) return;
        setRows(payload.rows);
        setIsLoading(false);
        setError(null);
      })
      .catch(() => {
        if (!mountedRef.current) return;
        startedRef.current = false;
        setIsLoading(false);
        setError('Unable to load the tool catalog index right now.');
      });
  }, []);

  const retry = useCallback(() => {
    startedRef.current = false;
    triggerLoad();
  }, [triggerLoad]);

  return { rows, isLoading, error, ensureLoaded: triggerLoad, retry };
}

interface CompareBuilderProps {
  slugs: string[];
  /** Optional query param `q` preserved when updating compare URLs. */
  query?: string;
  onChangeSlugs: (nextSlugs: string[], options?: { replace?: boolean; scrollTop?: boolean }) => void;
  onNavigate: (path: string, options?: { replace?: boolean; scrollTop?: boolean }) => void;
  /** Pass shared picker state when mounted on ComparePage so search reuses the same load. */
  pickerState?: SharedPickerState;
  /** Syncs `<meta name="robots">` with query params while mounted on /compare index. */
  syncRobotsMeta?: boolean;
  /** Optional callback to copy the current share URL with exact current query string. */
  sectionId?: string;
}

type OfferLoadEntry =
  | { status: 'loading' }
  | { status: 'loaded'; offer: Offer }
  | { status: 'not_found' }
  | { status: 'error'; message: string };

interface MatrixRowSpec {
  id: string;
  label: string;
  compareDiff?: boolean;
  render: (attrs: CompareOfferAttributes, offer: Offer) => React.ReactNode;
  diffKey: (attrs: CompareOfferAttributes) => string;
}

function formatReq(state: 'required' | 'not_required' | 'unknown'): string {
  if (state === 'required') return 'Required';
  if (state === 'not_required') return 'Not required';
  return 'Unknown';
}

function formatStudentLabel(state: 'eligible' | 'exclusive' | 'not_eligible' | 'unknown'): string {
  if (state === 'exclusive') return 'Student exclusive';
  if (state === 'eligible') return 'Eligible';
  if (state === 'not_eligible') return 'Not eligible';
  return 'Unknown';
}

function formatCategoryLabel(category: string): string {
  return category.replace(/-/g, ' ');
}

function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text: string): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    el.style.pointerEvents = 'none';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

function boolBadge(value: boolean): React.ReactNode {
  if (!value) return <span className="text-ink/55">—</span>;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-grass-green/30 text-midnight-mouth px-2 py-0.5 text-[11.5px] font-[var(--font-wallop)] font-semibold">
      <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>Yes</span>
    </span>
  );
}

function ToolLogo({
  slug,
  name,
  provider,
  offer,
  size = 'sm',
}: {
  slug: string;
  name: string;
  provider?: string;
  offer?: Offer;
  size?: 'xs' | 'sm' | 'md';
}) {
  if (offer && offer.identity.logo_url) {
    const boxClass =
      size === 'xs'
        ? 'w-6 h-6 p-0.5 rounded-[7px]'
        : size === 'md'
          ? 'w-10 h-10 p-1.5 rounded-[11px]'
          : 'w-8 h-8 p-1 rounded-[9px]';
    const imgClass =
      size === 'xs' ? 'w-5 h-5' : size === 'md' ? 'w-7 h-7' : 'w-6 h-6';
    return (
      <span
        className={`inline-flex items-center justify-center shrink-0 bg-paper border border-midnight-mouth/12 overflow-hidden ${boxClass}`}
      >
        <OfferLogo offer={offer} imgClassName={`${imgClass} object-contain`} />
      </span>
    );
  }
  return (
    <HubLogoTile
      src={getHubOfferLogo(slug)}
      alt={`${provider || name} logo`}
      fallbackLabel={provider || name}
      size={size}
    />
  );
}

interface ToolPickerSlotProps {
  label: string;
  placeholder: string;
  excludeSlugs: readonly string[];
  picker: SharedPickerState;
  onSelect: (slug: string) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  autoFocus?: boolean;
  onCancel?: () => void;
  testId?: string;
}

function ToolPickerSlot({
  label,
  placeholder,
  excludeSlugs,
  picker,
  onSelect,
  inputRef,
  autoFocus = false,
  onCancel,
  testId,
}: ToolPickerSlotProps) {
  const localRef = useRef<HTMLInputElement | null>(null);
  const resolvedRef = inputRef ?? localRef;
  const listboxId = useId();
  const inputId = useId();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const debouncedQuery = useDebouncedValue(query, 150);

  useEffect(() => {
    if (autoFocus) {
      resolvedRef.current?.focus({ preventScroll: true });
    }
  }, [autoFocus, resolvedRef]);

  const results = useMemo(() => {
    if (!picker.rows) return [];
    return filterPickerRows(picker.rows, debouncedQuery, {
      excludeSlugs,
      limit: 16,
    });
  }, [picker.rows, debouncedQuery, excludeSlugs]);

  useEffect(() => {
    setActiveIndex(0);
  }, [debouncedQuery, results.length]);

  const commitSelection = (row: PickerIndexRow) => {
    setQuery('');
    setIsOpen(false);
    onSelect(row[0]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) setIsOpen(true);
      if (results.length > 0) {
        setActiveIndex((prev) => (prev + 1) % results.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) setIsOpen(true);
      if (results.length > 0) {
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
      }
    } else if (e.key === 'Enter') {
      if (isOpen && results.length > 0) {
        e.preventDefault();
        const chosen = results[activeIndex] ?? results[0];
        commitSelection(chosen);
      }
    } else if (e.key === 'Escape') {
      if (isOpen) {
        e.preventDefault();
        setIsOpen(false);
      } else if (query) {
        setQuery('');
      } else if (onCancel) {
        onCancel();
      }
    }
  };

  const showDropdown = isOpen && (picker.isLoading || Boolean(picker.error) || picker.rows !== null);
  const activeOptionId =
    showDropdown && results[activeIndex]
      ? `${listboxId}-opt-${activeIndex}`
      : undefined;

  return (
    <div className="relative flex flex-col gap-1.5 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="font-[var(--font-wallop)] font-bold text-[12px] sm:text-[13px] text-midnight-mouth"
        >
          {label}
        </label>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1 text-[11.5px] font-[var(--font-wallop)] font-semibold text-ink/70 hover:text-midnight-mouth cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Cancel</span>
          </button>
        )}
      </div>

      <div className="relative flex items-center">
        <Search
          className="w-4 h-4 text-ink/55 absolute left-3.5 pointer-events-none shrink-0"
          aria-hidden="true"
        />
        <input
          id={inputId}
          ref={resolvedRef}
          data-testid={testId}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-activedescendant={activeOptionId}
          value={query}
          placeholder={placeholder}
          onFocus={() => {
            picker.ensureLoaded();
            setIsOpen(true);
          }}
          onBlur={() => {
            window.setTimeout(() => setIsOpen(false), 140);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
            picker.ensureLoaded();
          }}
          onKeyDown={handleKeyDown}
          className="w-full text-[16px] leading-[1.25] font-[var(--font-inter)] text-midnight-mouth placeholder:text-ink/50 bg-paper border border-midnight-mouth/18 focus:border-midnight-mouth rounded-[14px] pl-10 pr-9 py-2.5 min-h-[46px] transition-colors"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setQuery('');
              resolvedRef.current?.focus({ preventScroll: true });
            }}
            className="absolute right-2.5 w-7 h-7 rounded-full inline-flex items-center justify-center text-ink/60 hover:text-midnight-mouth hover:bg-daylight cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-paper border border-midnight-mouth/18 rounded-[16px] shadow-[0_12px_32px_rgba(16,16,20,0.12)] overflow-hidden dropdown-enter">
          {picker.isLoading && !picker.rows && (
            <div className="px-4 py-3 flex items-center gap-2 text-[13px] font-[var(--font-inter)] text-ink/75">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              <span>Loading tool catalog…</span>
            </div>
          )}

          {picker.error && !picker.rows && (
            <div className="px-4 py-3 flex items-center justify-between gap-2 text-[13px] font-[var(--font-inter)] text-ink">
              <span className="inline-flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                {picker.error}
              </span>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={picker.retry}
                className="shrink-0 bg-sunshine-yellow text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[12px] rounded-full px-3 py-1 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {picker.rows && (
            <ul
              id={listboxId}
              role="listbox"
              aria-label={label}
              className="max-h-[280px] overflow-y-auto divide-y divide-midnight-mouth/8"
            >
              {results.length === 0 ? (
                <li className="px-4 py-3 text-[13px] font-[var(--font-inter)] text-ink/70">
                  No matching tools found for &ldquo;{query.trim()}&rdquo;.
                </li>
              ) : (
                results.map((row, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <li
                      key={row[0]}
                      id={`${listboxId}-opt-${idx}`}
                      role="option"
                      aria-selected={isActive}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => commitSelection(row)}
                      className={`px-3 py-2.5 flex items-center justify-between gap-2.5 cursor-pointer transition-colors ${
                        isActive ? 'bg-daylight' : 'hover:bg-daylight/70'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <HubLogoTile
                          src={getHubOfferLogo(row[0])}
                          alt={`${row[2] || row[1]} logo`}
                          fallbackLabel={row[2] || row[1]}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <span className="block font-[var(--font-wallop)] font-bold text-[13.5px] leading-[1.2] text-midnight-mouth truncate">
                            {row[1]}
                          </span>
                          <span className="block font-[var(--font-inter)] text-[11.5px] leading-[1.3] text-ink/70 truncate capitalize">
                            {row[2]} · {formatCategoryLabel(row[3])}
                          </span>
                        </div>
                      </div>
                      {row[4] === PICKER_CARD.NOT_REQUIRED ? (
                        <span className="shrink-0 rounded-full bg-grass-green/25 text-midnight-mouth px-2 py-0.5 text-[10.5px] font-[var(--font-wallop)] font-semibold whitespace-nowrap">
                          No card
                        </span>
                      ) : row[4] === PICKER_CARD.REQUIRED ? (
                        <span className="shrink-0 rounded-full bg-tangerine/30 text-midnight-mouth px-2 py-0.5 text-[10.5px] font-[var(--font-wallop)] font-semibold whitespace-nowrap">
                          Card req.
                        </span>
                      ) : null}
                    </li>
                  );
                })
              )}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function CompareBuilder({
  slugs,
  query,
  onChangeSlugs,
  onNavigate,
  pickerState,
  syncRobotsMeta = true,
  sectionId = 'compare-builder',
}: CompareBuilderProps) {
  const internalPicker = useLazyPickerIndex();
  const picker = pickerState ?? internalPicker;

  const [entries, setEntries] = useState<Record<string, OfferLoadEntry>>({});
  const [retryMap, setRetryMap] = useState<Record<string, number>>({});
  const [highlightDiffs, setHighlightDiffs] = useState(false);
  const [showThirdSlot, setShowThirdSlot] = useState(false);
  const [copiedAction, setCopiedAction] = useState<'markdown' | 'link' | null>(null);
  const [liveMessage, setLiveMessage] = useState('');

  const slot2InputRef = useRef<HTMLInputElement | null>(null);
  const slot3InputRef = useRef<HTMLInputElement | null>(null);
  const prevSlugsLenRef = useRef<number>(slugs.length);
  const didSetNoindexRef = useRef(false);

  // Sync <meta name="robots"> on /compare index strictly mirroring htmlMeta.ts.
  useEffect(() => {
    if (!syncRobotsMeta || typeof document === 'undefined') return;
    const rawSearch = typeof window !== 'undefined' ? window.location.search : '';
    const sp = new URLSearchParams(rawSearch);
    const hasCompareQuery =
      slugs.length > 0 ||
      Boolean((query ?? '').trim()) ||
      ['a', 'b', 'c', 'q'].some((k) => Boolean(sp.get(k)?.trim()));

    const desired = hasCompareQuery ? 'noindex, follow' : 'index, follow';
    let tag = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute('name', 'robots');
      document.head.appendChild(tag);
    }
    if (tag.getAttribute('content') !== desired) {
      tag.setAttribute('content', desired);
    }
    didSetNoindexRef.current = hasCompareQuery;

    return () => {
      if (didSetNoindexRef.current && typeof document !== 'undefined') {
        const existing = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
        if (existing) {
          existing.setAttribute('content', 'index, follow');
        }
        didSetNoindexRef.current = false;
      }
    };
  }, [syncRobotsMeta, slugs, query]);

  // Collapse the optional 3rd picker slot once 3 tools exist or fewer than 2 remain.
  useEffect(() => {
    if (slugs.length >= MAX_COMPARE_SLUGS || slugs.length < 2) {
      setShowThirdSlot(false);
    }
  }, [slugs.length]);

  // Auto-focus Tool 2 picker when landing on /compare?a=X (or transitioning to 1 tool).
  useEffect(() => {
    const wasOne = prevSlugsLenRef.current === 1;
    prevSlugsLenRef.current = slugs.length;
    if (slugs.length === 1 && (!wasOne || typeof document !== 'undefined')) {
      const id = window.requestAnimationFrame(() => {
        slot2InputRef.current?.focus({ preventScroll: true });
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, [slugs.length, slugs[0]]);

  // Focus Tool 3 picker immediately after clicking "+ Add 3rd tool".
  useEffect(() => {
    if (showThirdSlot) {
      const id = window.requestAnimationFrame(() => {
        slot3InputRef.current?.focus({ preventScroll: true });
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, [showThirdSlot]);

  // Fetch ONLY the 1–3 currently selected offers via fetchOfferDetailApi(slug).
  useEffect(() => {
    if (slugs.length === 0) return;
    const controllers: AbortController[] = [];

    for (const slug of slugs) {
      const current = entries[slug];
      if (current && (current.status === 'loaded' || current.status === 'not_found')) {
        continue;
      }
      const controller = new AbortController();
      controllers.push(controller);

      setEntries((prev) =>
        prev[slug]?.status === 'loading' ? prev : { ...prev, [slug]: { status: 'loading' } }
      );

      fetchOfferDetailApi(slug, controller.signal)
        .then((res) => {
          if (controller.signal.aborted) return;
          setEntries((prev) => ({
            ...prev,
            [slug]: { status: 'loaded', offer: res.offer },
          }));
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
            return;
          }
          const isNotFound = err instanceof Error && err.message === 'NOT_FOUND';
          setEntries((prev) => ({
            ...prev,
            [slug]: isNotFound
              ? { status: 'not_found' }
              : {
                  status: 'error',
                  message: err instanceof Error ? err.message : 'Unable to load tool details.',
                },
          }));
        });
    }

    return () => {
      for (const c of controllers) c.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slugs.join(','), JSON.stringify(retryMap)]);

  const retrySlug = (slug: string) => {
    setEntries((prev) => {
      const next = { ...prev };
      delete next[slug];
      return next;
    });
    setRetryMap((prev) => ({ ...prev, [slug]: (prev[slug] ?? 0) + 1 }));
  };

  const handleAddSlug = (newSlug: string) => {
    if (slugs.includes(newSlug) || slugs.length >= MAX_COMPARE_SLUGS) return;
    onChangeSlugs([...slugs, newSlug], { scrollTop: false });
  };

  const handleRemoveAt = (index: number) => {
    const next = slugs.filter((_, i) => i !== index);
    onChangeSlugs(next, { scrollTop: false });
  };

  const handleSwapAt = (index: number) => {
    if (slugs.length < 2) return;
    const partnerIndex = index === slugs.length - 1 ? index - 1 : index + 1;
    const next = [...slugs];
    const tmp = next[index];
    next[index] = next[partnerIndex];
    next[partnerIndex] = tmp;
    onChangeSlugs(next, { scrollTop: false });
  };

  const handleReset = () => {
    setShowThirdSlot(false);
    setHighlightDiffs(false);
    onChangeSlugs([], { scrollTop: false });
  };

  const loadedPairs = useMemo(
    () =>
      slugs.map((slug) => {
        const entry = entries[slug];
        const offer = entry?.status === 'loaded' ? entry.offer : undefined;
        const attrs = offer ? extractCompareAttributes(offer) : undefined;
        return { slug, entry, offer, attrs };
      }),
    [slugs, entries]
  );

  const loadedOffers = useMemo(
    () => loadedPairs.map((p) => p.offer).filter((o): o is Offer => Boolean(o)),
    [loadedPairs]
  );

  const matchingHub = useMemo(
    () => findMatchingComparisonHub(slugs, COMPARISON_HUBS),
    [slugs]
  );

  // Build smart "Suggested matchups for {Tool 1}" pills when exactly 1 tool is picked.
  const tool1Slug = slugs.length === 1 ? slugs[0] : null;
  const tool1Offer = tool1Slug ? entries[tool1Slug]?.status === 'loaded' ? entries[tool1Slug].offer : undefined : undefined;
  const tool1PickerRow = useMemo(() => {
    if (!tool1Slug || !picker.rows) return undefined;
    return picker.rows.find((row) => row[0] === tool1Slug);
  }, [tool1Slug, picker.rows]);
  const tool1Name = tool1Offer?.identity.name ?? tool1PickerRow?.[1] ?? (tool1Slug ? formatSlugLabel(tool1Slug) : '');

  const suggestedMatchups = useMemo(() => {
    if (!tool1Slug) return [];
    const out: Array<{ slug: string; label: string; badge: 'Verified guide' | 'Same category'; provider?: string }> = [];
    const seen = new Set<string>([tool1Slug]);

    for (const hub of COMPARISON_HUBS) {
      if (hub.leftSlug === tool1Slug && !seen.has(hub.rightSlug)) {
        seen.add(hub.rightSlug);
        out.push({
          slug: hub.rightSlug,
          label: formatSlugLabel(hub.rightSlug),
          badge: 'Verified guide',
        });
      } else if (hub.rightSlug === tool1Slug && !seen.has(hub.leftSlug)) {
        seen.add(hub.leftSlug);
        out.push({
          slug: hub.leftSlug,
          label: formatSlugLabel(hub.leftSlug),
          badge: 'Verified guide',
        });
      }
    }

    const category = tool1Offer?.classification.category ?? tool1PickerRow?.[3];
    if (category && picker.rows) {
      const sameCat = filterPickerRows(picker.rows, '', {
        category,
        excludeSlugs: seen,
        limit: 8,
      });
      for (const row of sameCat) {
        if (out.length >= 8) break;
        if (seen.has(row[0])) continue;
        seen.add(row[0]);
        out.push({
          slug: row[0],
          label: row[1],
          badge: 'Same category',
          provider: row[2],
        });
      }
    }

    return out;
  }, [tool1Slug, tool1Offer, tool1PickerRow, picker.rows]);

  const handleCopyMarkdown = async () => {
    if (loadedOffers.length < 1) return;
    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://thefreestack.com';
    const md = formatCompareMarkdown(loadedOffers, origin);
    const ok = await copyTextToClipboard(md);
    if (ok) {
      setCopiedAction('markdown');
      setLiveMessage('Comparison Markdown copied to clipboard.');
      window.setTimeout(() => setCopiedAction((c) => (c === 'markdown' ? null : c)), 2000);
    }
  };

  const handleCopyShareLink = async () => {
    if (slugs.length === 0) return;
    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://thefreestack.com';
    const url = `${origin}/compare${buildCompareSearch(slugs)}`;
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopiedAction('link');
      setLiveMessage('Share link copied to clipboard.');
      window.setTimeout(() => setCopiedAction((c) => (c === 'link' ? null : c)), 2000);
    }
  };

  const matrixRows: MatrixRowSpec[] = useMemo(
    () => [
      {
        id: 'pricing',
        label: 'Pricing model',
        compareDiff: true,
        diffKey: (a) => a.pricingModelLabel,
        render: (a) => <span className="font-semibold text-midnight-mouth">{a.pricingModelLabel}</span>,
      },
      {
        id: 'limits',
        label: 'Free limits & quotas',
        compareDiff: true,
        diffKey: (a) =>
          JSON.stringify({ l: a.freeLimits, q: a.quotas }),
        render: (a) => {
          const quotaParts: string[] = [];
          if (a.quotas.rpm !== null) quotaParts.push(`RPM: ${a.quotas.rpm.toLocaleString('en-US')}`);
          if (a.quotas.rpd !== null) quotaParts.push(`RPD: ${a.quotas.rpd.toLocaleString('en-US')}`);
          if (a.quotas.tpm !== null) quotaParts.push(`TPM: ${a.quotas.tpm.toLocaleString('en-US')}`);
          if (a.quotas.tpd !== null) quotaParts.push(`TPD: ${a.quotas.tpd.toLocaleString('en-US')}`);
          if (a.quotas.context !== null) {
            quotaParts.push(`Context: ${a.quotas.context.toLocaleString('en-US')} tokens`);
          }
          if (a.freeLimits.length === 0 && quotaParts.length === 0) {
            return <span className="text-ink/60">Not stated — check docs</span>;
          }
          return (
            <div className="flex flex-col gap-1.5">
              {a.freeLimits.length > 0 && (
                <ul className="space-y-0.5">
                  {a.freeLimits.map((line, i) => (
                    <li key={i} className="leading-[1.4]">
                      • {line}
                    </li>
                  ))}
                </ul>
              )}
              {quotaParts.length > 0 && (
                <p className="text-[11.5px] font-[var(--font-mono)] text-midnight-mouth bg-paper rounded-[8px] px-2 py-1 border border-midnight-mouth/10">
                  {quotaParts.join(' · ')}
                </p>
              )}
            </div>
          );
        },
      },
      {
        id: 'card',
        label: 'Card required',
        compareDiff: true,
        diffKey: (a) => a.cardRequired,
        render: (a) => (
          <div className="flex flex-col gap-1">
            <span
              className={`inline-flex items-center gap-1 self-start rounded-full px-2.5 py-0.5 text-[11.5px] font-[var(--font-wallop)] font-semibold ${
                a.cardRequired === 'not_required'
                  ? 'bg-grass-green/30 text-midnight-mouth'
                  : a.cardRequired === 'required'
                    ? 'bg-tangerine/35 text-midnight-mouth'
                    : 'bg-paper text-midnight-mouth border border-midnight-mouth/15'
              }`}
            >
              <CreditCard className="w-3 h-3 shrink-0" aria-hidden="true" />
              {a.cardLabel}
            </span>
            {a.paymentMethodNotes && (
              <span className="text-[11.5px] leading-[1.38] text-ink/75">
                {a.paymentMethodNotes}
              </span>
            )}
          </div>
        ),
      },
      {
        id: 'commercial',
        label: 'Commercial use',
        compareDiff: true,
        diffKey: (a) => a.commercialUse,
        render: (a) => (
          <span
            className={
              a.commercialUse === 'unknown'
                ? 'text-ink/75'
                : a.commercialUse === 'allowed'
                  ? 'font-semibold text-midnight-mouth'
                  : 'font-semibold text-midnight-mouth bg-sunshine-yellow/40 rounded-[6px] px-1.5 py-0.5'
            }
          >
            {a.commercialUseLabel}
          </span>
        ),
      },
      {
        id: 'validity',
        label: 'Validity / expiry',
        compareDiff: true,
        diffKey: (a) => `${a.validity.label}|${a.validity.autoRenewal ?? ''}`,
        render: (a) => (
          <div className="flex flex-col gap-0.5">
            <span>{a.validity.label}</span>
            {a.validity.autoRenewal && (
              <span className="text-[11.5px] text-ink/70">
                Auto-renewal: {a.validity.autoRenewal}
              </span>
            )}
          </div>
        ),
      },
      {
        id: 'requirements',
        label: 'Account / Phone / KYC / Waitlist',
        compareDiff: true,
        diffKey: (a) =>
          `${a.accountRequired}|${a.phoneVerification}|${a.idKyc}|${a.waitlist}`,
        render: (a) => (
          <ul className="space-y-0.5 text-[12px] leading-[1.4]">
            <li>Account: <span className="font-medium text-midnight-mouth">{formatReq(a.accountRequired)}</span></li>
            <li>Phone: <span className="font-medium text-midnight-mouth">{formatReq(a.phoneVerification)}</span></li>
            <li>ID / KYC: <span className="font-medium text-midnight-mouth">{formatReq(a.idKyc)}</span></li>
            <li>Waitlist: <span className="font-medium text-midnight-mouth">{formatReq(a.waitlist)}</span></li>
          </ul>
        ),
      },
      {
        id: 'student',
        label: 'Student access',
        compareDiff: true,
        diffKey: (a) => a.studentAccess,
        render: (a) => <span>{formatStudentLabel(a.studentAccess)}</span>,
      },
      {
        id: 'regions',
        label: 'Regions / EU note',
        compareDiff: true,
        diffKey: (a) => `${a.regions.join(',')}|${a.regionLimits ?? ''}|${a.flags.eu}`,
        render: (a) => (
          <div className="flex flex-col gap-1">
            <span>{a.regions.length > 0 ? a.regions.join(', ') : 'Unknown'}</span>
            {a.regionLimits && (
              <span className="text-[11.5px] text-ink/75">{a.regionLimits}</span>
            )}
            {a.flags.eu && (
              <span className="self-start rounded-full bg-sky-blue/25 text-midnight-mouth px-2 py-0.5 text-[10.5px] font-[var(--font-wallop)] font-semibold">
                EU / GDPR tagged
              </span>
            )}
          </div>
        ),
      },
      {
        id: 'restrictions',
        label: 'Restrictions (sleep / pause)',
        compareDiff: true,
        diffKey: (a) => a.restrictions.join('|'),
        render: (a) =>
          a.restrictions.length > 0 ? (
            <ul className="space-y-0.5 leading-[1.4]">
              {a.restrictions.map((r, i) => (
                <li key={i}>• {r}</li>
              ))}
            </ul>
          ) : (
            <span className="text-ink/55">None stated</span>
          ),
      },
      {
        id: 'noApiKey',
        label: 'No API key',
        compareDiff: true,
        diffKey: (a) => String(a.flags.noApiKey),
        render: (a) => boolBadge(a.flags.noApiKey),
      },
      {
        id: 'cors',
        label: 'CORS',
        compareDiff: true,
        diffKey: (a) => String(a.flags.cors),
        render: (a) => boolBadge(a.flags.cors),
      },
      {
        id: 'mcp',
        label: 'MCP',
        compareDiff: true,
        diffKey: (a) => String(a.flags.mcp),
        render: (a) => boolBadge(a.flags.mcp),
      },
      {
        id: 'official',
        label: 'Official',
        compareDiff: true,
        diffKey: (a) => String(a.flags.official),
        render: (a) => boolBadge(a.flags.official),
      },
      {
        id: 'openSource',
        label: 'Open source',
        compareDiff: true,
        diffKey: (a) => String(a.flags.openSource),
        render: (a) => boolBadge(a.flags.openSource),
      },
      {
        id: 'links',
        label: 'Links',
        compareDiff: false,
        diffKey: (a) => a.slug,
        render: (a) => {
          const officialHref = safeExternalUrl(a.links.official);
          const pricingHref = a.links.pricing ? safeExternalUrl(a.links.pricing) : null;
          const docsHref = a.links.documentation ? safeExternalUrl(a.links.documentation) : null;
          return (
            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              <a
                href={`/offer/${encodeURIComponent(a.slug)}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/offer/${encodeURIComponent(a.slug)}`);
                }}
                className="inline-flex items-center gap-0.5 font-[var(--font-wallop)] font-bold text-midnight-mouth underline underline-offset-4"
              >
                <span>Listing</span>
                <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
              </a>
              {officialHref && (
                <a
                  href={officialHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-ink/80 hover:text-midnight-mouth underline underline-offset-2"
                >
                  <span>Official</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
              )}
              {pricingHref && (
                <a
                  href={pricingHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-ink/80 hover:text-midnight-mouth underline underline-offset-2"
                >
                  <span>Pricing</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
              )}
              {docsHref && (
                <a
                  href={docsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-ink/80 hover:text-midnight-mouth underline underline-offset-2"
                >
                  <span>Docs</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
              )}
            </div>
          );
        },
      },
    ],
    [onNavigate]
  );

  const rowDiffMap = useMemo(() => {
    const map: Record<string, boolean> = {};
    const loadedAttrs = loadedPairs
      .map((p) => p.attrs)
      .filter((a): a is CompareOfferAttributes => Boolean(a));
    if (loadedAttrs.length < 2) return map;
    for (const row of matrixRows) {
      if (!row.compareDiff) {
        map[row.id] = false;
        continue;
      }
      const unique = new Set(loadedAttrs.map((a) => row.diffKey(a)));
      map[row.id] = unique.size > 1;
    }
    return map;
  }, [loadedPairs, matrixRows]);

  const colWidthClass =
    slugs.length === 3 ? 'w-[26%]' : 'w-[39%]';

  return (
    <section
      id={sectionId}
      data-testid="compare-builder"
      aria-label="Custom side-by-side tool comparison builder"
      className="bg-daylight rounded-[18px] sm:rounded-[26px] p-3.5 sm:p-6 md:p-7 border border-midnight-mouth/10 flex flex-col gap-4"
    >
      <span className="sr-only" aria-live="polite">
        {liveMessage}
      </span>

      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h2 className="font-[var(--font-wallop)] font-extrabold text-[18px] sm:text-[22px] leading-[1.15] text-midnight-mouth">
            Build a custom side-by-side comparison
          </h2>
          <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[13.5px] text-ink/80 mt-0.5">
            Compare any 2 or 3 free tiers side by side using live FreeStack records. Catalog index loads only when you click a picker.
          </p>
        </div>

        {slugs.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            {slugs.length >= 2 && (
              <button
                type="button"
                data-testid="compare-highlight-diffs"
                aria-pressed={highlightDiffs}
                onClick={() => setHighlightDiffs((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 min-h-[36px] font-[var(--font-wallop)] font-semibold text-[12px] cursor-pointer border transition-colors ${
                  highlightDiffs
                    ? 'bg-sunshine-yellow text-midnight-mouth border-midnight-mouth/25'
                    : 'bg-paper text-midnight-mouth border-midnight-mouth/12 hover:bg-sunshine-yellow/50'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Highlight differences</span>
              </button>
            )}

            {loadedOffers.length >= 1 && (
              <button
                type="button"
                data-testid="compare-copy-markdown"
                onClick={handleCopyMarkdown}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 min-h-[36px] font-[var(--font-wallop)] font-semibold text-[12px] cursor-pointer border transition-colors ${
                  copiedAction === 'markdown'
                    ? 'bg-grass-green text-midnight-mouth border-midnight-mouth/20'
                    : 'bg-paper text-midnight-mouth border-midnight-mouth/12 hover:bg-sunshine-yellow/60'
                }`}
              >
                {copiedAction === 'markdown' ? (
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
            )}

            <button
              type="button"
              data-testid="compare-copy-link"
              onClick={handleCopyShareLink}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 min-h-[36px] font-[var(--font-wallop)] font-semibold text-[12px] cursor-pointer border transition-colors ${
                copiedAction === 'link'
                  ? 'bg-grass-green text-midnight-mouth border-midnight-mouth/20'
                  : 'bg-paper text-midnight-mouth border-midnight-mouth/12 hover:bg-sky-blue/35'
              }`}
            >
              {copiedAction === 'link' ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Copy share link</span>
                </>
              )}
            </button>

            <button
              type="button"
              data-testid="compare-reset"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 min-h-[36px] font-[var(--font-wallop)] font-semibold text-[12px] bg-paper text-ink/80 hover:text-midnight-mouth hover:bg-midnight-mouth/5 border border-midnight-mouth/12 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        )}
      </div>

      {/* State 0: Two clean side-by-side picker slots */}
      {slugs.length === 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          <ToolPickerSlot
            label="Tool 1"
            placeholder="Search a database, host, AI API, or MCP…"
            excludeSlugs={slugs}
            picker={picker}
            onSelect={handleAddSlug}
            testId="compare-picker-1"
          />
          <ToolPickerSlot
            label="Tool 2"
            placeholder="Pick a second tool to compare…"
            excludeSlugs={slugs}
            picker={picker}
            onSelect={handleAddSlug}
            testId="compare-picker-2"
          />
        </div>
      )}

      {/* State 1: Locked Tool 1 chip + auto-focused Tool 2 picker + Suggested matchups */}
      {slugs.length === 1 && tool1Slug && (
        <div className="flex flex-col gap-3.5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 items-end">
            <div className="flex flex-col gap-1.5 min-w-0">
              <span className="font-[var(--font-wallop)] font-bold text-[12px] sm:text-[13px] text-midnight-mouth">
                Tool 1
              </span>
              <div
                data-testid={`compare-locked-chip-${tool1Slug}`}
                className="flex items-center justify-between gap-2.5 bg-paper border border-midnight-mouth/18 rounded-[14px] px-3 py-2 min-h-[46px] min-w-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <ToolLogo
                    slug={tool1Slug}
                    name={tool1Name}
                    provider={tool1Offer?.identity.provider ?? tool1PickerRow?.[2]}
                    offer={tool1Offer}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <span className="block font-[var(--font-wallop)] font-bold text-[14px] leading-[1.2] text-midnight-mouth truncate">
                      {tool1Name}
                    </span>
                    <span className="block font-[var(--font-inter)] text-[11.5px] text-ink/70 truncate">
                      {entries[tool1Slug]?.status === 'not_found'
                        ? 'Tool not found in catalog'
                        : tool1Offer?.identity.provider ??
                          tool1PickerRow?.[2] ??
                          'Loading details…'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${tool1Name}`}
                  title={`Remove ${tool1Name}`}
                  onClick={() => handleRemoveAt(0)}
                  className="w-8 h-8 rounded-full inline-flex items-center justify-center text-ink/70 hover:text-midnight-mouth hover:bg-daylight shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <ToolPickerSlot
              label="Tool 2"
              placeholder={`Compare ${tool1Name} against…`}
              excludeSlugs={slugs}
              picker={picker}
              onSelect={handleAddSlug}
              inputRef={slot2InputRef}
              autoFocus
              testId="compare-picker-2"
            />
          </div>

          {entries[tool1Slug]?.status === 'not_found' && (
            <div className="bg-tangerine/25 border border-midnight-mouth/15 rounded-[12px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12.5px] font-[var(--font-inter)] text-midnight-mouth">
              <span>
                We could not find <strong>{tool1Slug}</strong> in the catalog. Remove it and choose another tool.
              </span>
              <button
                type="button"
                onClick={() => handleRemoveAt(0)}
                className="shrink-0 bg-paper text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[12px] rounded-full px-3 py-1 cursor-pointer border border-midnight-mouth/12"
              >
                Clear
              </button>
            </div>
          )}

          {suggestedMatchups.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="font-[var(--font-wallop)] font-bold text-[12.5px] sm:text-[13px] text-midnight-mouth">
                Suggested matchups for {tool1Name}
              </p>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {suggestedMatchups.map((item) => (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => handleAddSlug(item.slug)}
                    className="inline-flex items-center gap-1.5 bg-paper hover:bg-sunshine-yellow text-midnight-mouth border border-midnight-mouth/12 rounded-full pl-1.5 pr-3 py-1 min-h-[34px] font-[var(--font-wallop)] font-semibold text-[12px] cursor-pointer transition-colors"
                  >
                    <HubLogoTile
                      src={getHubOfferLogo(item.slug)}
                      alt=""
                      fallbackLabel={item.provider || item.label}
                      size="xs"
                    />
                    <span className="truncate max-w-[180px]">{item.label}</span>
                    {item.badge === 'Verified guide' && (
                      <span className="hidden sm:inline rounded-full bg-grass-green/30 text-midnight-mouth px-1.5 py-0.5 text-[10px] leading-none">
                        Guide
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Curated verified-pair banner (order-independent match on {a, b}) */}
      {slugs.length >= 2 && matchingHub && (
        <a
          href={`/compare/${matchingHub.slug}`}
          data-testid="compare-verified-guide-banner"
          onClick={(e) => {
            e.preventDefault();
            onNavigate(`/compare/${matchingHub.slug}`);
          }}
          className="bg-sunshine-yellow/55 hover:bg-sunshine-yellow border border-midnight-mouth/15 rounded-[14px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-midnight-mouth transition-colors group"
        >
          <span className="font-[var(--font-wallop)] font-bold text-[12.5px] sm:text-[13.5px] leading-[1.35]">
            Verified guide available: {matchingHub.heading}
          </span>
          <ArrowRight
            className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </a>
      )}

      {/* State 2–3: Side-by-side matrix + Add 3rd tool pill */}
      {slugs.length >= 2 && (
        <div className="flex flex-col gap-3.5">
          {slugs.length === 2 && !showThirdSlot && (
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="font-[var(--font-inter)] text-[12px] sm:text-[12.5px] text-ink/75">
                Comparing {slugs.length} tools side by side.
              </p>
              <button
                type="button"
                data-testid="compare-add-third-btn"
                onClick={() => {
                  picker.ensureLoaded();
                  setShowThirdSlot(true);
                }}
                className="inline-flex items-center gap-1.5 bg-paper hover:bg-sunshine-yellow text-midnight-mouth border border-midnight-mouth/15 rounded-full px-3.5 py-1.5 min-h-[36px] font-[var(--font-wallop)] font-semibold text-[12.5px] cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Add 3rd tool</span>
              </button>
            </div>
          )}

          {slugs.length === 2 && showThirdSlot && (
            <div className="bg-paper/75 border border-midnight-mouth/12 rounded-[16px] p-3">
              <ToolPickerSlot
                label="Tool 3 (optional)"
                placeholder="Add a 3rd tool to compare…"
                excludeSlugs={slugs}
                picker={picker}
                onSelect={(s) => {
                  setShowThirdSlot(false);
                  handleAddSlug(s);
                }}
                inputRef={slot3InputRef}
                autoFocus
                onCancel={() => setShowThirdSlot(false)}
                testId="compare-picker-3"
              />
            </div>
          )}

          {/* Mobile stacked cards (<768px) */}
          <div className="flex flex-col gap-3 md:hidden" data-testid="compare-mobile-cards">
            {loadedPairs.map((pair, idx) => {
              const displayName = pair.offer?.identity.name ?? formatSlugLabel(pair.slug);
              const partnerName =
                loadedPairs[idx === loadedPairs.length - 1 ? idx - 1 : idx + 1]?.offer?.identity.name ??
                formatSlugLabel(slugs[idx === slugs.length - 1 ? idx - 1 : idx + 1]);
              return (
                <article
                  key={pair.slug}
                  className="bg-paper rounded-[16px] p-3.5 border border-midnight-mouth/12 flex flex-col gap-2.5 min-w-0"
                >
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ToolLogo
                        slug={pair.slug}
                        name={displayName}
                        provider={pair.offer?.identity.provider}
                        offer={pair.offer}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <h3 className="font-[var(--font-wallop)] font-extrabold text-[15px] leading-[1.2] text-midnight-mouth truncate">
                          {displayName}
                        </h3>
                        <p className="font-[var(--font-inter)] text-[11.5px] text-ink/70 truncate">
                          {pair.offer?.identity.provider ?? `Column ${idx + 1}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Swap ${displayName} with ${partnerName}`}
                        title={`Swap with ${partnerName}`}
                        onClick={() => handleSwapAt(idx)}
                        className="w-9 h-9 rounded-full inline-flex items-center justify-center bg-daylight text-midnight-mouth border border-midnight-mouth/10 cursor-pointer"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${displayName}`}
                        title={`Remove ${displayName}`}
                        onClick={() => handleRemoveAt(idx)}
                        className="w-9 h-9 rounded-full inline-flex items-center justify-center bg-daylight text-midnight-mouth border border-midnight-mouth/10 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {pair.entry?.status === 'loading' && (
                    <div className="space-y-2 animate-pulse pt-1" aria-busy="true">
                      <div className="h-4 bg-daylight rounded-full w-2/3" />
                      <div className="h-4 bg-daylight rounded-full w-full" />
                      <div className="h-4 bg-daylight rounded-full w-4/5" />
                    </div>
                  )}

                  {pair.entry?.status === 'not_found' && (
                    <p className="text-[12.5px] font-[var(--font-inter)] text-midnight-mouth bg-tangerine/25 rounded-[10px] p-2.5">
                      Tool slug <strong>{pair.slug}</strong> was not found in the catalog.
                    </p>
                  )}

                  {pair.entry?.status === 'error' && (
                    <div className="text-[12.5px] font-[var(--font-inter)] text-midnight-mouth bg-tangerine/20 rounded-[10px] p-2.5 flex items-center justify-between gap-2">
                      <span>{pair.entry.message}</span>
                      <button
                        type="button"
                        onClick={() => retrySlug(pair.slug)}
                        className="shrink-0 bg-paper rounded-full px-2.5 py-1 text-[11.5px] font-[var(--font-wallop)] font-semibold border border-midnight-mouth/12 cursor-pointer"
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {pair.attrs && pair.offer && (
                    <dl className="flex flex-col divide-y divide-midnight-mouth/8 text-[12px] font-[var(--font-inter)] text-ink/90">
                      {matrixRows.map((row) => {
                        const differs = highlightDiffs && Boolean(rowDiffMap[row.id]);
                        return (
                          <div
                            key={row.id}
                            className={`py-2 flex flex-col gap-0.5 ${
                              differs ? 'bg-sunshine-yellow/25 rounded-[8px] px-2 -mx-2' : ''
                            }`}
                          >
                            <dt className="font-[var(--font-wallop)] font-semibold text-[11px] uppercase tracking-wide text-ink/65 flex items-center gap-1.5">
                              <span>{row.label}</span>
                              {differs && (
                                <span className="rounded-full bg-sunshine-yellow text-midnight-mouth px-1.5 py-0.5 text-[9.5px] leading-none normal-case tracking-normal">
                                  Differs
                                </span>
                              )}
                            </dt>
                            <dd className="text-[12.5px] leading-[1.4] break-words">
                              {row.render(pair.attrs!, pair.offer!)}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  )}
                </article>
              );
            })}
          </div>

          {/* Desktop matrix table (>=768px) */}
          <div
            className="hidden md:block bg-paper rounded-[20px] border border-midnight-mouth/12 overflow-x-auto"
            data-testid="compare-desktop-table"
          >
            <table className="w-full min-w-[640px] table-fixed text-left border-collapse">
              <thead>
                <tr className="border-b border-midnight-mouth/12 bg-paper">
                  <th
                    scope="col"
                    className="py-3.5 px-4 font-[var(--font-wallop)] font-bold text-[12.5px] text-ink/70 align-bottom w-[22%]"
                  >
                    Attribute
                  </th>
                  {loadedPairs.map((pair, idx) => {
                    const displayName = pair.offer?.identity.name ?? formatSlugLabel(pair.slug);
                    const partnerName =
                      loadedPairs[idx === loadedPairs.length - 1 ? idx - 1 : idx + 1]?.offer?.identity
                        .name ??
                      formatSlugLabel(slugs[idx === slugs.length - 1 ? idx - 1 : idx + 1]);
                    return (
                      <th
                        key={pair.slug}
                        scope="col"
                        className={`py-3.5 px-4 align-top ${colWidthClass} border-l border-midnight-mouth/8`}
                      >
                        <div className="flex items-start justify-between gap-2 min-w-0">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <ToolLogo
                              slug={pair.slug}
                              name={displayName}
                              provider={pair.offer?.identity.provider}
                              offer={pair.offer}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <span className="block font-[var(--font-wallop)] font-extrabold text-[14.5px] leading-[1.2] text-midnight-mouth truncate">
                                {displayName}
                              </span>
                              <span className="block font-[var(--font-inter)] font-normal text-[11.5px] text-ink/65 truncate">
                                {pair.offer?.identity.provider ?? 'Loading…'}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label={`Swap ${displayName} with ${partnerName}`}
                              title={`Swap with ${partnerName}`}
                              onClick={() => handleSwapAt(idx)}
                              className="w-8 h-8 rounded-full inline-flex items-center justify-center bg-daylight hover:bg-sunshine-yellow text-midnight-mouth border border-midnight-mouth/10 cursor-pointer transition-colors"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${displayName}`}
                              title={`Remove ${displayName}`}
                              onClick={() => handleRemoveAt(idx)}
                              className="w-8 h-8 rounded-full inline-flex items-center justify-center bg-daylight hover:bg-bubblegum-pink text-midnight-mouth border border-midnight-mouth/10 cursor-pointer transition-colors"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="font-[var(--font-inter)] text-[13px] text-ink/90">
                {matrixRows.map((row) => {
                  const differs = highlightDiffs && Boolean(rowDiffMap[row.id]);
                  return (
                    <tr
                      key={row.id}
                      className={`border-b border-midnight-mouth/8 last:border-b-0 ${
                        differs ? 'bg-sunshine-yellow/25' : ''
                      }`}
                    >
                      <th
                        scope="row"
                        className="py-3 px-4 font-[var(--font-wallop)] font-semibold text-[12.5px] text-midnight-mouth align-top"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{row.label}</span>
                          {differs && (
                            <span className="rounded-full bg-sunshine-yellow text-midnight-mouth px-1.5 py-0.5 text-[10px] leading-none font-bold">
                              Differs
                            </span>
                          )}
                        </div>
                      </th>
                      {loadedPairs.map((pair) => (
                        <td
                          key={`${row.id}-${pair.slug}`}
                          className="py-3 px-4 align-top break-words border-l border-midnight-mouth/8"
                        >
                          {pair.entry?.status === 'loading' ? (
                            <div className="h-4 bg-daylight rounded-full w-3/4 animate-pulse" />
                          ) : pair.entry?.status === 'not_found' ? (
                            row.id === 'pricing' ? (
                              <span className="text-midnight-mouth bg-tangerine/25 rounded-[6px] px-2 py-0.5 text-[12px]">
                                Not found ({pair.slug})
                              </span>
                            ) : (
                              <span className="text-ink/40">—</span>
                            )
                          ) : pair.entry?.status === 'error' ? (
                            row.id === 'pricing' ? (
                              <button
                                type="button"
                                onClick={() => retrySlug(pair.slug)}
                                className="bg-sunshine-yellow/60 text-midnight-mouth rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold cursor-pointer"
                              >
                                Retry load
                              </button>
                            ) : (
                              <span className="text-ink/40">—</span>
                            )
                          ) : pair.attrs && pair.offer ? (
                            row.render(pair.attrs, pair.offer)
                          ) : (
                            <span className="text-ink/40">—</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
