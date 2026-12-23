import React, { memo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  CheckCircle2,
  CreditCard,
  AlertCircle,
  Clock,
  GraduationCap,
  HelpCircle,
  Scale,
  Share2,
} from 'lucide-react';
import type { Offer } from '../../types/resource';
import {
  formatCardRequirement,
  formatPricingModel,
  formatVerificationStatus,
  getCompactLimitPair,
} from '../../lib/utils/formatters';
import { getCategoryBySlug, prefetchOfferDetail } from '../../lib/data/resources';
import { prefetchRouteChunk } from '../../lib/router/routePrefetch';
import { shareOrCopyOffer, useSavedOffers } from '../../lib/saved/savedOffers';
import { getCategoryBgClass } from '../illustrations/TocaStickers';
import { OfferLogo } from './OfferLogo';

interface ResourceCardProps {
  offer: Offer;
  onNavigate: (path: string) => void;
  surface?: 'daylight' | 'paper';
  priority?: boolean;
  /** Optional generosity badge (e.g. Generous / Moderate / Limited free tier). */
  badge?: { label: string; color: string };
  /** Optional secondary badge (e.g. Free Plan / Student Credits on /students). */
  secondaryBadge?: { label: string };
}

export const ResourceCard = memo(function ResourceCard({
  offer,
  onNavigate,
  surface = 'daylight',
  priority = false,
  badge,
  secondaryBadge,
}: ResourceCardProps) {
  const { isSaved, toggleSave } = useSavedOffers();
  const [sharedFeedback, setSharedFeedback] = useState(false);
  const hoverTimerRef = useRef<number | null>(null);

  const saved = isSaved(offer.identity.slug);
  const requiresStudentId = offer.eligibility.student_access === 'exclusive';
  const isNoStudentIdStudentBenefit =
    offer.classification.category === 'student-benefits' &&
    offer.eligibility.student_access === 'eligible';

  const category = getCategoryBySlug(offer.classification.category);
  const bgSwatchClass = category ? getCategoryBgClass(category.color) : 'bg-sky-blue';
  const cardBgClass = surface === 'paper' ? 'bg-paper' : 'bg-daylight';

  const compactLimit = getCompactLimitPair(offer);

  // Decision chips mirror collection predicates (collections.ts) + card rule.
  const decisionChips: string[] = [];
  if (offer.access.requirements.card_required === 'not_required') decisionChips.push('No card');
  if (offer.classification.tags.includes('no-api-key')) decisionChips.push('No API key');
  if (offer.classification.tags.includes('cors-enabled')) decisionChips.push('CORS');
  if (offer.classification.tags.includes('official-implementation')) decisionChips.push('Official');

  const statusIcon =
    offer.verification.status === 'verified' ? (
      <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-midnight-mouth shrink-0" aria-hidden="true" />
    ) : offer.verification.status === 'needs_review' ? (
      <AlertCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-midnight-mouth shrink-0" aria-hidden="true" />
    ) : offer.verification.status === 'unverified' ? (
      <HelpCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-midnight-mouth shrink-0" aria-hidden="true" />
    ) : (
      <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-midnight-mouth shrink-0" aria-hidden="true" />
    );

  const handleOpen = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    onNavigate(`/offer/${offer.identity.slug}`);
  };

  const handlePrefetchNow = () => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    prefetchRouteChunk('offer');
    prefetchOfferDetail(offer.identity.slug);
  };

  const handlePrefetchStart = () => {
    prefetchRouteChunk('offer');
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = window.setTimeout(() => {
      prefetchOfferDetail(offer.identity.slug);
    }, 40);
  };

  const handlePrefetchCancel = () => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  const handleShare = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await shareOrCopyOffer(offer);
    if (res === 'copied' || res === 'shared') {
      setSharedFeedback(true);
      window.setTimeout(() => setSharedFeedback(false), 1800);
    }
  };

  return (
    <article
      data-testid={`resource-card-${offer.identity.slug}`}
      onMouseEnter={handlePrefetchStart}
      onMouseLeave={handlePrefetchCancel}
      onFocus={handlePrefetchStart}
      onBlur={handlePrefetchCancel}
      onPointerDown={handlePrefetchNow}
      onTouchStart={handlePrefetchNow}
      className={`${cardBgClass} rounded-[15px] sm:rounded-[24px] p-2.5 sm:p-4 min-h-0 sm:min-h-[304px] h-full flex flex-col justify-between gap-2 sm:gap-2.5 spring-card min-w-0 overflow-hidden`}
    >
      <div className="flex flex-col gap-2 sm:gap-2.5 min-w-0">
        {/* Category-Colored Header Rectangle — White-backed Logo on Left + Tool Provider & Subcategory on Right */}
        <div
          data-testid={`resource-card-header-${offer.identity.slug}`}
          className={`${bgSwatchClass} rounded-[11px] sm:rounded-[16px] px-2.5 py-2 sm:p-3 flex items-center justify-between gap-2.5 sm:gap-3 min-w-0`}
        >
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-[8px] sm:rounded-[12px] bg-white shadow-2xs flex items-center justify-center shrink-0 overflow-hidden p-1 sm:p-1.5">
            <OfferLogo
              offer={offer}
              priority={priority}
              imgClassName="w-5.5 h-5.5 sm:w-7 sm:h-7 object-contain"
              fallbackClassName="w-4.5 h-4.5 sm:w-6 sm:h-6"
            />
          </div>

          <div className="text-right min-w-0 flex-1 flex flex-col justify-center gap-0.5 sm:gap-2">
            <span className="block font-[var(--font-wallop)] font-semibold text-[12.5px] sm:text-[14px] leading-[1.2] text-midnight-mouth truncate">
              {offer.identity.provider}
            </span>
            <span className="block font-[var(--font-inter)] text-[11px] sm:text-[12.5px] leading-[1.2] sm:leading-[1.25] text-ink/85 truncate">
              {offer.classification.subcategory}
            </span>
          </div>
        </div>

        {/* Verification Metadata Line + Title Below Header */}
        <div className="flex flex-col gap-1 sm:gap-2 min-w-0">
          <div className="flex flex-nowrap items-center justify-between gap-1.5 sm:gap-2 min-w-0">
            <div className="flex items-center gap-1 sm:gap-1.5 font-[var(--font-inter)] text-[11px] sm:text-[12px] leading-[1.25] sm:leading-[1.3] text-ink/75 min-w-0 truncate">
              {statusIcon}
              <span className="shrink-0">{formatVerificationStatus(offer.verification.status)}</span>
            </div>

            {requiresStudentId && (
              <span
                data-testid={`student-id-badge-${offer.identity.slug}`}
                className="bg-sunshine-yellow text-[#101014] font-[var(--font-wallop)] font-semibold text-[10px] sm:text-[11px] leading-none rounded-full px-1.5 sm:px-2.5 py-0.5 sm:py-1 inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                <GraduationCap className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" aria-hidden="true" />
                <span>Student ID / .edu Req.</span>
              </span>
            )}

            {isNoStudentIdStudentBenefit && (
              <span
                data-testid={`no-student-id-badge-${offer.identity.slug}`}
                className="bg-grass-green text-[#101014] font-[var(--font-wallop)] font-semibold text-[10px] sm:text-[11px] leading-none rounded-full px-1.5 sm:px-2.5 py-0.5 sm:py-1 inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                <CheckCircle2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" aria-hidden="true" />
                <span>No Student ID Req.</span>
              </span>
            )}

            {secondaryBadge && (
              <span
                data-testid={`student-tier-badge-${offer.identity.slug}`}
                className="bg-sunshine-yellow/70 text-[#101014] font-[var(--font-wallop)] font-semibold text-[10px] sm:text-[11px] leading-none rounded-full px-1.5 sm:px-2.5 py-0.5 sm:py-1 inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                <GraduationCap className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" aria-hidden="true" />
                <span>{secondaryBadge.label}</span>
              </span>
            )}

            {badge && (
              <span
                data-testid={`generosity-badge-${offer.identity.slug}`}
                className={`bg-daylight text-[#101014] font-[var(--font-wallop)] font-semibold text-[10px] sm:text-[11px] leading-none rounded-full px-1.5 sm:px-2.5 py-0.5 sm:py-1 inline-flex items-center gap-1 shrink-0 whitespace-nowrap border ${
                  badge.color === '#1b8a44'
                    ? 'border-grass-green/40 bg-grass-green/20'
                    : badge.color === '#b88200'
                      ? 'border-sunshine-yellow/55 bg-sunshine-yellow/30'
                      : badge.color === '#c95c06'
                        ? 'border-paper text-midnight-mouth/85'
                        : 'border-transparent text-midnight-mouth/60'
                }`}
                style={{ borderColor: badge.color }}
              >
                <CreditCard className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" aria-hidden="true" />
                <span>{badge.label}</span>
              </span>
            )}
          </div>

          <h3
            title={offer.identity.name}
            className="font-[var(--font-wallop)] font-bold text-[14.5px] sm:text-[17px] leading-[1.24] sm:leading-[1.3] tracking-[-0.015em] text-midnight-mouth min-w-0 line-clamp-2"
          >
            <a
              href={`/offer/${offer.identity.slug}`}
              onClick={handleOpen}
              className="hover:underline underline-offset-4"
            >
              {offer.identity.name}
            </a>
          </h3>
        </div>
      </div>

      {decisionChips.length > 0 && (
        <ul
          aria-label="Key access facts"
          className="flex flex-wrap gap-1 sm:gap-1.5 pt-2 sm:pt-2.5"
        >
          {decisionChips.map((chip) => (
            <li
              key={chip}
              data-testid={`decision-chip-${offer.identity.slug}-${chip.replace(/\s+/g, '-').toLowerCase()}`}
              className="bg-paper text-midnight-mouth border border-midnight-mouth/20 font-[var(--font-inter)] font-medium text-[10px] sm:text-[11px] leading-none rounded-full px-1.5 sm:px-2 py-1 whitespace-nowrap"
            >
              {chip}
            </li>
          ))}
        </ul>
      )}

      {/* Middle Free-Tier Truth Summary */}
      <div className="pt-2 sm:pt-2.5 border-t border-midnight-mouth/10 min-w-0 sm:mb-1">
        <dl className="flex flex-col gap-1 sm:gap-1.5 font-[var(--font-inter)] text-[11.5px] sm:text-[12.5px] leading-[1.3] sm:leading-[1.38] text-ink">
          <div className="flex items-baseline justify-between gap-2 sm:gap-2.5 min-w-0">
            <dt className="text-ink/70 shrink-0">Access model</dt>
            <dd className="font-medium text-right text-midnight-mouth min-w-0 truncate">
              {formatPricingModel(offer.classification.pricing_model)}
            </dd>
          </div>
          {offer.access.requirements.card_required === 'required' && (
            <div className="flex items-baseline justify-between gap-2 sm:gap-2.5 min-w-0">
              <dt className="text-ink/70 shrink-0">Payment card</dt>
              <dd className="font-medium text-right text-midnight-mouth min-w-0 truncate">
                {formatCardRequirement(offer.access.requirements.card_required)}
              </dd>
            </div>
          )}
          <div className="flex items-baseline justify-between gap-2 sm:gap-2.5 min-w-0">
            <dt className="text-ink/70 shrink-0">{compactLimit.label}</dt>
            <dd
              title={compactLimit.value}
              className="font-normal text-right text-midnight-mouth tabular-nums min-w-0 truncate"
            >
              {compactLimit.value}
            </dd>
          </div>
          {requiresStudentId && offer.access.requirements.card_required !== 'required' && (
            <div className="flex items-baseline justify-between gap-2 sm:gap-2.5 min-w-0">
              <dt className="text-ink/70 shrink-0">Verification</dt>
              <dd className="font-semibold text-right text-midnight-mouth min-w-0 truncate">
                Student ID / .edu email needed
              </dd>
            </div>
          )}
          {isNoStudentIdStudentBenefit && offer.access.requirements.card_required !== 'required' && (
            <div className="flex items-baseline justify-between gap-2 sm:gap-2.5 min-w-0">
              <dt className="text-ink/70 shrink-0">Verification</dt>
              <dd className="font-semibold text-right text-midnight-mouth min-w-0 truncate">
                No Student ID / .edu needed
              </dd>
            </div>
          )}
        </dl>
      </div>

      {/* Bottom Inspect + Compare, Save & Share Actions */}
      <div className="flex items-center justify-between gap-1 sm:gap-1.5 min-w-0 w-full">
          <a
            href={`/offer/${offer.identity.slug}`}
            onClick={handleOpen}
            className="flex-1 min-w-0 inline-flex items-center justify-center gap-1 bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[12.5px] leading-none rounded-full px-2 sm:px-2.5 xl:px-3 py-1.5 sm:py-2 min-h-[44px] sm:min-h-[38px] whitespace-nowrap spring-pill"
          >
            <span>Inspect</span>
            <span className="hidden md:inline lg:hidden 2xl:inline">offer</span>
            <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
          </a>

          <div className="flex items-center gap-1 xl:gap-1.5 shrink-0">
            <a
              href={`/compare?a=${encodeURIComponent(offer.identity.slug)}`}
              data-testid={`compare-btn-${offer.identity.slug}`}
              aria-label={`Compare ${offer.identity.name} with others`}
              title="Compare"
              onMouseEnter={() => prefetchRouteChunk('compare')}
              onFocus={() => prefetchRouteChunk('compare')}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onNavigate(`/compare?a=${encodeURIComponent(offer.identity.slug)}`);
              }}
              className="inline-flex items-center justify-center rounded-full w-[44px] h-[44px] sm:w-[38px] sm:h-[38px] shrink-0 bg-paper text-midnight-mouth border border-midnight-mouth/10 hover:bg-bubblegum-pink hover:text-[#101014] filter-pill"
            >
              <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>

            <button
              type="button"
              data-testid={`save-btn-${offer.identity.slug}`}
              aria-pressed={saved}
              aria-label={saved ? `Remove ${offer.identity.name} from saved tools` : `Save ${offer.identity.name}`}
              title={saved ? 'Saved to your stack' : 'Save tool'}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleSave(offer.identity.slug);
              }}
              className={`inline-flex items-center justify-center gap-1 font-[var(--font-wallop)] font-semibold text-[11px] sm:text-[11.5px] leading-none rounded-full px-2 xl:px-2.5 py-1 sm:py-1.5 min-h-[44px] sm:min-h-[38px] whitespace-nowrap filter-pill cursor-pointer border ${
                saved
                  ? 'bg-sunshine-yellow text-[#101014] border-midnight-mouth/15'
                  : 'bg-paper text-midnight-mouth border-midnight-mouth/10 hover:bg-sunshine-yellow hover:text-[#101014]'
              }`}
            >
              <Bookmark
                className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 ${saved ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              data-testid={`share-btn-${offer.identity.slug}`}
              aria-label={`Share ${offer.identity.name}`}
              title="Share tool link"
              onClick={handleShare}
              className={`inline-flex items-center justify-center gap-1 font-[var(--font-wallop)] font-semibold text-[11px] sm:text-[11.5px] leading-none rounded-full px-2 xl:px-2.5 py-1 sm:py-1.5 min-h-[44px] sm:min-h-[38px] whitespace-nowrap filter-pill cursor-pointer border ${
                sharedFeedback
                  ? 'bg-grass-green text-[#101014] border-midnight-mouth/15'
                  : 'bg-paper text-midnight-mouth border-midnight-mouth/10 hover:bg-sky-blue hover:text-[#101014]'
              }`}
            >
              {sharedFeedback ? (
                <>
                  <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                  <span>Share</span>
                </>
              )}
            </button>
          </div>
      </div>
    </article>
  );
});
