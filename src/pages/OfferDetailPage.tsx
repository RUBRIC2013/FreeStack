import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Check,
  CheckCircle2,
  AlertCircle,
  Clock,
  GraduationCap,
  HelpCircle,
  ExternalLink,
  Scale,
  Share2,
  ShieldCheck,
  FileText,
  BookOpen,
  Copy,
  Flag,
} from 'lucide-react';
import {
  getCategoryBySlug,
  getOfferBySlug,
} from '../lib/data/resources';
import { useOfferDetailQuery } from '../lib/data/useOffersApi';
import { OffersErrorState } from '../components/offers/CardGridSkeleton';
import { ErrorFallbackPage } from '../components/layout/ErrorFallbackPage';
import {
  formatAccountRequirement,
  formatCardRequirement,
  formatDate,
  formatLearningDifficulty,
  formatLearningFormat,
  formatPricingModel,
  formatResourceType,
  formatStudentAccess,
  formatValidityType,
  formatVerificationStatus,
  getSafeGoUrl,
} from '../lib/utils/formatters';
import { shareOrCopyOffer, useSavedOffers } from '../lib/saved/savedOffers';
import { getBackNavigationMeta } from '../lib/router/navigationHistory';
import { prefetchRouteWithData } from '../lib/router/routePrefetch';
import { buildOfferFaqItems, getMatchingCollectionsForOffer } from '../lib/seo/collections';
import {
  ALTERNATIVE_HUBS,
  COMPARISON_HUBS,
  STACK_BLUEPRINTS,
} from '../lib/seo/seoHubs';
import { safeExternalUrl } from '../lib/utils/safeExternalUrl';
import { getCategoryBgClass } from '../components/illustrations/TocaStickers';
import { OfferLogo } from '../components/offers/OfferLogo';
import { ResourceCard } from '../components/offers/ResourceCard';
import type { ReportContext } from '../lib/feedback/reportIssue';
import {
  extractExtraRequirements,
  extractStructuredQuotas,
  formatEvidenceTypeLabel,
  formatQuotaNumber,
  inferEvidenceType,
} from '../lib/seo/offerStructuredFacts';
import { buildOfferQuickstart } from '../lib/seo/offerQuickstart';
import { getMcpGithubMeta } from '../lib/seo/mcpSidecar';

interface OfferDetailPageProps {
  slug: string;
  onNavigate: (path: string) => void;
  onBack?: (fallbackPath?: string) => void;
  previousPath?: string | null;
  onOpenReport?: (context: ReportContext) => void;
}

export function OfferDetailPage({
  slug,
  onNavigate,
  onBack,
  previousPath = null,
  onOpenReport,
}: OfferDetailPageProps) {
  const [sharedFeedback, setSharedFeedback] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const { isSaved, toggleSave } = useSavedOffers();

  const { offer, related, isLoading, notFound, error, retry } = useOfferDetailQuery(slug);
  const category = offer ? getCategoryBySlug(offer.classification.category) : undefined;
  const fallbackPath = category ? `/category/${category.slug}` : '/explore';
  const backMeta = getBackNavigationMeta(previousPath, fallbackPath, {
    getCategoryName: (catSlug) => getCategoryBySlug(catSlug)?.name,
    getOfferName: (offerSlug) => getOfferBySlug(offerSlug)?.identity.name,
  });

  const handleBackClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (onBack) {
      onBack(fallbackPath);
    } else {
      onNavigate(backMeta.targetHref);
    }
  };

  if (isLoading && !offer) {
    return (
      <div
        data-testid="offer-detail-skeleton"
        aria-busy="true"
        className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 sm:pt-5 pb-8 sm:pb-12 flex flex-col gap-3.5 sm:gap-7 animate-pulse"
      >
        <div className="h-8 sm:h-9 w-36 sm:w-40 rounded-full bg-daylight" />
        <div className="bg-daylight rounded-[16px] sm:rounded-[26px] p-4 sm:p-8 min-h-[160px] sm:min-h-[210px] flex flex-col justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-[11px] sm:rounded-[14px] bg-paper" />
            <div className="h-4 sm:h-5 w-40 sm:w-48 rounded-full bg-paper" />
          </div>
          <div className="h-7 sm:h-9 w-2/3 rounded-full bg-paper" />
          <div className="h-3.5 sm:h-4 w-3/4 rounded-full bg-paper" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 lg:gap-6">
          <div className="lg:col-span-8 h-64 sm:h-80 rounded-[16px] sm:rounded-[24px] bg-daylight" />
          <div className="lg:col-span-4 h-56 sm:h-72 rounded-[16px] sm:rounded-[24px] bg-daylight" />
        </div>
      </div>
    );
  }

  if (error && !offer && !notFound) {
    return (
      <div className="max-w-[1360px] mx-auto px-6 py-12">
        <OffersErrorState message={error} onRetry={retry} onNavigate={onNavigate} />
      </div>
    );
  }

  if (!offer || notFound) {
    return (
      <ErrorFallbackPage
        explicitVariant="not_found"
        notFound
        onNavigate={onNavigate}
        onBack={() => {
          if (onBack) {
            onBack(fallbackPath);
          } else {
            onNavigate(backMeta.targetHref);
          }
        }}
        backLabel={backMeta.label}
        backHref={backMeta.targetHref}
      />
    );
  }

  const saved = isSaved(offer.identity.slug);
  const requiresStudentId = offer.eligibility.student_access === 'exclusive';
  const bgClass = category ? getCategoryBgClass(category.color) : 'bg-sky-blue';
  const sourceById = new Map((offer.evidence?.sources ?? []).map((s) => [s.id, s]));

  const handleShare = async () => {
    const res = await shareOrCopyOffer(offer);
    if (res === 'copied' || res === 'shared') {
      setSharedFeedback(true);
      window.setTimeout(() => setSharedFeedback(false), 2000);
    }
  };

  const handleCopy = (key: string, text: string) => {
    if (!navigator.clipboard?.writeText) return;
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedKey(key);
        window.setTimeout(() => {
          setCopiedKey((current) => (current === key ? null : current));
        }, 1800);
      })
      .catch(() => {});
  };

  const statusIcon =
    offer.verification.status === 'verified' ? (
      <CheckCircle2 className="w-4 h-4 text-midnight-mouth shrink-0" aria-hidden="true" />
    ) : offer.verification.status === 'needs_review' ? (
      <AlertCircle className="w-4 h-4 text-midnight-mouth shrink-0" aria-hidden="true" />
    ) : offer.verification.status === 'unverified' ? (
      <HelpCircle className="w-4 h-4 text-midnight-mouth shrink-0" aria-hidden="true" />
    ) : (
      <Clock className="w-4 h-4 text-midnight-mouth shrink-0" aria-hidden="true" />
    );

  const goOfficial = getSafeGoUrl(offer.identity.slug, offer.links.official);
  const goSignup = offer.links.signup
    ? getSafeGoUrl(offer.identity.slug, offer.links.signup, 'signup')
    : null;
  const goDocs = offer.links.documentation
    ? getSafeGoUrl(offer.identity.slug, offer.links.documentation, 'docs')
    : null;
  const goPricing = offer.links.pricing
    ? getSafeGoUrl(offer.identity.slug, offer.links.pricing, 'pricing')
    : null;

  const offerFaqs = buildOfferFaqItems(offer, category);
  const evidenceType = inferEvidenceType(offer);
  const evidenceLabel = formatEvidenceTypeLabel(evidenceType);
  const quotas = extractStructuredQuotas(offer);
  const extraReq = extractExtraRequirements(offer);
  const quickstart = buildOfferQuickstart(offer);
  const mcpMeta = offer.classification.category === 'mcp' ? getMcpGithubMeta(offer.identity.slug) : null;
  const answerSummaryParts = [
    `${offer.identity.name} by ${offer.identity.provider} offers a ${formatPricingModel(offer.classification.pricing_model)} plan`,
    `with payment card rule: ${formatCardRequirement(offer.access.requirements.card_required)}.`,
    quotas.context != null ? `Context window: ${formatQuotaNumber(quotas.context)} tokens.` : '',
    quotas.rpm != null ? `Rate limit: ${formatQuotaNumber(quotas.rpm)} RPM.` : '',
    quotas.rpd != null ? `Daily cap: ${formatQuotaNumber(quotas.rpd)} RPD.` : '',
    `Evidence: ${evidenceLabel}.`,
  ].filter(Boolean);

  return (
    <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 sm:pt-5 pb-8 sm:pb-12 flex flex-col gap-3.5 sm:gap-7">
      {/* Top Back & Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
          <a
            href={backMeta.targetHref}
            data-testid="offer-back-btn"
            onClick={handleBackClick}
            className="bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[13.5px] rounded-full px-3 sm:px-4 py-1 sm:py-1.5 min-h-[32px] sm:min-h-[36px] inline-flex items-center gap-1.5 spring-pill shadow-2xs max-w-full"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate max-w-[200px] sm:max-w-[360px]">{backMeta.label}</span>
          </a>

          {category && (
            <a
              href={`/category/${category.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/category/${category.slug}`);
              }}
              className="bg-daylight text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[13px] rounded-full px-2.5 sm:px-3.5 py-1 sm:py-1.5 min-h-[32px] sm:min-h-[36px] inline-flex items-center gap-1.5 spring-pill border border-midnight-mouth/10"
            >
              <span>{category.name}</span>
            </a>
          )}
        </div>

        <nav
          aria-label="Breadcrumb"
          className="hidden sm:flex font-[var(--font-inter)] text-[12.5px] sm:text-[13px] text-ink/75 flex-wrap items-center gap-1.5"
        >
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="hover:underline py-0.5"
          >
            Home
          </a>
          <span aria-hidden="true">/</span>
          {category && (
            <>
              <a
                href={`/category/${category.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/category/${category.slug}`);
                }}
                className="hover:underline py-0.5"
              >
                {category.name}
              </a>
              <span aria-hidden="true">/</span>
            </>
          )}
          <span className="text-midnight-mouth font-medium">{offer.identity.name}</span>
        </nav>
      </div>

      {/* Compact Hero Intro Slab */}
      <section className={`${bgClass} rounded-[16px] sm:rounded-[26px] p-3.5 sm:p-7 md:p-9 flex flex-col gap-2.5 sm:gap-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-[11px] sm:rounded-[16px] bg-white shadow-xs flex items-center justify-center shrink-0 overflow-hidden p-1.5 sm:p-2">
              <OfferLogo
                offer={offer}
                priority
                imgClassName="w-6 h-6 sm:w-9 sm:h-9 object-contain"
                fallbackClassName="w-6 h-6 sm:w-8 sm:h-8"
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <p className="font-[var(--font-wallop)] font-semibold text-[13.5px] sm:text-[16px] text-midnight-mouth truncate">
                  {offer.identity.provider}
                </p>
                {requiresStudentId && (
                  <span className="bg-sunshine-yellow text-[#101014] font-[var(--font-wallop)] font-semibold text-[10.5px] sm:text-[11.5px] rounded-full px-2 sm:px-2.5 py-0.5 inline-flex items-center gap-1">
                    <GraduationCap className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                    <span>Student ID / .edu Required</span>
                  </span>
                )}
              </div>
              <p className="font-[var(--font-inter)] text-[11.5px] sm:text-[13.5px] text-ink/85 mt-0.5 sm:mt-1 truncate">
                {category?.name ?? offer.classification.category} · {offer.classification.subcategory} ·{' '}
                {formatResourceType(offer.classification.resource_type)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            <a
              href={`/compare?a=${encodeURIComponent(offer.identity.slug)}`}
              data-testid="detail-compare-btn"
              onMouseEnter={() => prefetchRouteWithData('/compare')}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/compare?a=${encodeURIComponent(offer.identity.slug)}`);
              }}
              className="font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[13px] rounded-full px-3 sm:px-4 py-1.5 sm:py-2 min-h-[32px] sm:min-h-[36px] inline-flex items-center justify-center gap-1 sm:gap-1.5 spring-pill bg-paper text-midnight-mouth hover:bg-bubblegum-pink"
            >
              <Scale className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
              <span>Compare</span>
            </a>

            <button
              type="button"
              data-testid="detail-save-btn"
              aria-pressed={saved}
              onClick={() => toggleSave(offer.identity.slug)}
              className={`font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[13px] rounded-full px-3 sm:px-4 py-1.5 sm:py-2 min-h-[32px] sm:min-h-[36px] inline-flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer spring-pill ${
                saved
                  ? 'bg-midnight-mouth text-daylight'
                  : 'bg-paper text-midnight-mouth hover:bg-sunshine-yellow'
              }`}
            >
              <Bookmark className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
              <span>{saved ? 'Saved to stack' : 'Save tool'}</span>
            </button>

            <button
              type="button"
              data-testid="detail-share-btn"
              onClick={handleShare}
              className={`font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[13px] rounded-full px-3 sm:px-4 py-1.5 sm:py-2 min-h-[32px] sm:min-h-[36px] inline-flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer spring-pill ${
                sharedFeedback
                  ? 'bg-grass-green text-[#101014]'
                  : 'bg-paper text-midnight-mouth hover:bg-sunshine-yellow'
              }`}
            >
              {sharedFeedback ? (
                <>
                  <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                  <span>Link copied!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                  <span>Share tool</span>
                </>
              )}
            </button>
          </div>
        </div>

        <h1 className="font-[var(--font-wallop)] font-extrabold text-[20px] sm:text-[36px] lg:text-[44px] leading-[1.08] sm:leading-[1.05] tracking-[-0.03em] text-midnight-mouth">
          {offer.identity.name}
        </h1>

        <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[15.5px] leading-[1.45] sm:leading-[1.5] text-ink max-w-3xl">
          {offer.description}
        </p>

        <p
          data-testid="offer-answer-summary"
          className="font-[var(--font-inter)] text-[12px] sm:text-[13.5px] leading-[1.45] text-midnight-mouth bg-paper/85 rounded-[12px] px-3 sm:px-4 py-2 max-w-3xl"
        >
          <strong>At a glance:</strong> {answerSummaryParts.join(' ')}
        </p>
      </section>

      {/* 70/30 Desktop Main/Sidebar Arrangement */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 lg:gap-6 items-start">
        {/* Main Column (~70%: 8 cols on PC, 2nd on mobile) */}
        <div className="order-2 lg:order-1 lg:col-span-8 flex flex-col gap-3.5 sm:gap-6 min-w-0">
          {/* Free-Tier Usage Limits */}
          <section className="bg-daylight rounded-[15px] sm:rounded-[24px] p-3.5 sm:p-6 md:p-7 flex flex-col gap-3 sm:gap-4">
            <div>
              <h2 className="font-[var(--font-wallop)] font-bold text-[16.5px] sm:text-[22px] leading-[1.15] tracking-[-0.02em] text-midnight-mouth">
                What is actually free
              </h2>
              <p className="font-[var(--font-inter)] text-[12px] sm:text-[14px] text-ink/80 mt-0.5 sm:mt-1">
                Classification:{' '}
                <strong className="text-midnight-mouth">
                  {formatPricingModel(offer.classification.pricing_model)}
                </strong>
              </p>
            </div>

            {offer.access.free_limits.length > 0 ? (
              <div className="flex flex-col gap-1.5 sm:gap-2">
                {offer.access.free_limits.map((limit) => (
                  <div
                    key={limit.name}
                    className="bg-paper rounded-[11px] sm:rounded-[14px] px-3 sm:px-4 py-2 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-0.5 sm:gap-3"
                  >
                    <span className="font-[var(--font-inter)] font-medium text-[12px] sm:text-[14px] text-ink">
                      {limit.name}
                    </span>
                    <span className="font-[var(--font-wallop)] font-bold text-[13px] sm:text-[15.5px] text-midnight-mouth tabular-nums sm:text-right break-words">
                      {limit.value === null ? 'Unknown' : String(limit.value)}
                      {limit.period ? ` · ${limit.period}` : ''}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="bg-paper rounded-[11px] sm:rounded-[14px] p-3 sm:p-4 font-[var(--font-inter)] text-[12.5px] sm:text-[14px] text-ink/80">
                Specific quota numbers not published by provider.
              </p>
            )}

            {/* Restrictions & Conditions */}
            {offer.access.restrictions.length > 0 && (
              <div className="bg-paper rounded-[12px] sm:rounded-[16px] p-3 sm:p-5 flex flex-col gap-1.5 sm:gap-2">
                <h3 className="font-[var(--font-wallop)] font-semibold text-[13.5px] sm:text-[15px] text-midnight-mouth">
                  Conditions &amp; restrictions
                </h3>
                <ul className="flex flex-col gap-1 sm:gap-1.5 font-[var(--font-inter)] text-[12px] sm:text-[13.5px] leading-[1.45] text-ink/90 list-disc pl-4">
                  {offer.access.restrictions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Learning Metadata Panel when present */}
          {offer.learning && (
            <section className="bg-sunshine-yellow rounded-[15px] sm:rounded-[24px] p-3.5 sm:p-6 md:p-7 flex flex-col gap-3 sm:gap-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-midnight-mouth shrink-0" aria-hidden="true" />
                <h2 className="font-[var(--font-wallop)] font-bold text-[16.5px] sm:text-[22px] leading-[1.15] text-midnight-mouth">
                  Study material profile
                </h2>
              </div>
              <dl className="grid grid-cols-3 gap-1.5 sm:gap-3">
                <div className="bg-paper rounded-[11px] sm:rounded-[14px] p-2.5 sm:p-3.5">
                  <dt className="font-[var(--font-inter)] text-[11px] sm:text-[12px] text-ink/70">Format</dt>
                  <dd className="font-[var(--font-wallop)] font-bold text-[12.5px] sm:text-[15px] text-midnight-mouth mt-0.5">
                    {formatLearningFormat(offer.learning.format)}
                  </dd>
                </div>
                <div className="bg-paper rounded-[11px] sm:rounded-[14px] p-2.5 sm:p-3.5">
                  <dt className="font-[var(--font-inter)] text-[11px] sm:text-[12px] text-ink/70">Difficulty</dt>
                  <dd className="font-[var(--font-wallop)] font-bold text-[12.5px] sm:text-[15px] text-midnight-mouth mt-0.5">
                    {formatLearningDifficulty(offer.learning.difficulty)}
                  </dd>
                </div>
                <div className="bg-paper rounded-[11px] sm:rounded-[14px] p-2.5 sm:p-3.5">
                  <dt className="font-[var(--font-inter)] text-[11px] sm:text-[12px] text-ink/70">Language</dt>
                  <dd className="font-[var(--font-wallop)] font-bold text-[12.5px] sm:text-[15px] text-midnight-mouth mt-0.5">
                    {offer.learning.language ?? 'Unknown'}
                  </dd>
                </div>
              </dl>
              <div className="font-[var(--font-inter)] text-[12px] sm:text-[13.5px] text-midnight-mouth">
                <strong>Topics:</strong> {offer.learning.topics.join(' · ')}
              </div>
            </section>
          )}

          {/* Eligibility, Validity & Auto-Renewal */}
          <section className="bg-daylight rounded-[15px] sm:rounded-[24px] p-3.5 sm:p-6 md:p-7 flex flex-col gap-3 sm:gap-4">
            <h2 className="font-[var(--font-wallop)] font-bold text-[16.5px] sm:text-[22px] leading-[1.15] tracking-[-0.02em] text-midnight-mouth">
              Eligibility, validity &amp; expiry rules
            </h2>

            <dl className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-3">
              <div className="bg-paper rounded-[11px] sm:rounded-[14px] p-3 sm:p-4">
                <dt className="font-[var(--font-wallop)] font-semibold text-[12.5px] sm:text-[14px] text-midnight-mouth mb-0.5">
                  Student eligibility
                </dt>
                <dd className="font-[var(--font-inter)] text-[12px] sm:text-[13.5px] leading-[1.45] text-ink/90">
                  {formatStudentAccess(offer.eligibility.student_access)}
                </dd>
              </div>

              <div className="bg-paper rounded-[11px] sm:rounded-[14px] p-3 sm:p-4">
                <dt className="font-[var(--font-wallop)] font-semibold text-[12.5px] sm:text-[14px] text-midnight-mouth mb-0.5">
                  Supported regions
                </dt>
                <dd className="font-[var(--font-inter)] text-[12px] sm:text-[13.5px] leading-[1.45] text-ink/90">
                  {offer.eligibility.regions.length > 0
                    ? offer.eligibility.regions.join(', ')
                    : 'Region availability unknown'}
                </dd>
              </div>

              <div className="bg-paper rounded-[11px] sm:rounded-[14px] p-3 sm:p-4">
                <dt className="font-[var(--font-wallop)] font-semibold text-[12.5px] sm:text-[14px] text-midnight-mouth mb-0.5">
                  Validity &amp; duration
                </dt>
                <dd className="font-[var(--font-inter)] text-[12px] sm:text-[13.5px] leading-[1.45] text-ink/90">
                  {formatValidityType(offer.access.validity.type)}
                  {offer.access.validity.duration ? ` — ${offer.access.validity.duration}` : ''}
                </dd>
              </div>

              <div className="bg-paper rounded-[11px] sm:rounded-[14px] p-3 sm:p-4">
                <dt className="font-[var(--font-wallop)] font-semibold text-[12.5px] sm:text-[14px] text-midnight-mouth mb-0.5">
                  Auto-renewal &amp; overages
                </dt>
                <dd className="font-[var(--font-inter)] text-[12px] sm:text-[13.5px] leading-[1.45] text-ink/90">
                  {offer.access.validity.auto_renewal ?? 'Unknown / not specified by provider'}
                </dd>
              </div>
            </dl>

            <div className="bg-paper rounded-[11px] sm:rounded-[14px] p-3 sm:p-4">
              <h3 className="font-[var(--font-wallop)] font-semibold text-[12.5px] sm:text-[14px] text-midnight-mouth mb-0.5">
                Who qualifies
              </h3>
              <p className="font-[var(--font-inter)] text-[12px] sm:text-[13.5px] leading-[1.45] text-ink/90">
                {offer.eligibility.conditions ?? 'Unknown / not explicitly stated.'}
              </p>
            </div>

            <div className="overflow-x-auto bg-paper rounded-[11px] sm:rounded-[14px] p-3 sm:p-4">
              <h3 className="font-[var(--font-wallop)] font-semibold text-[12.5px] sm:text-[14px] text-midnight-mouth mb-2">
                Structured access &amp; quota facts
              </h3>
              <table className="w-full text-left border-collapse font-[var(--font-inter)] text-[12px] sm:text-[13px]">
                <tbody>
                  {[
                    ['Phone verification', extraReq.phone_verification.replace(/_/g, ' ')],
                    ['ID / KYC', extraReq.id_kyc.replace(/_/g, ' ')],
                    ['Waitlist', extraReq.waitlist.replace(/_/g, ' ')],
                    ['Commercial use', extraReq.commercial_use.replace(/_/g, ' ')],
                    ['Region limits', offer.eligibility.region_limits ?? (offer.eligibility.regions.length > 0 ? offer.eligibility.regions.join(', ') : 'unknown')],
                    ['Evidence type', `${evidenceLabel} (${evidenceType})`],
                    ...(offer.access.end_date ? [['End date', offer.access.end_date]] : []),
                    ...(quotas.rpm != null ? [['RPM', formatQuotaNumber(quotas.rpm)]] : []),
                    ...(quotas.rpd != null ? [['RPD', formatQuotaNumber(quotas.rpd)]] : []),
                    ...(quotas.tpm != null ? [['TPM', formatQuotaNumber(quotas.tpm)]] : []),
                    ...(quotas.tpd != null ? [['TPD', formatQuotaNumber(quotas.tpd)]] : []),
                    ...(quotas.context != null ? [['Context window', `${formatQuotaNumber(quotas.context)} tokens`]] : []),
                    ...(mcpMeta?.stars != null ? [['GitHub stars', mcpMeta.stars.toLocaleString('en-US')]] : []),
                    ...(mcpMeta?.license ? [['License', mcpMeta.license]] : []),
                    ...(mcpMeta?.language ? [['Language', mcpMeta.language]] : []),
                    ...(mcpMeta?.last_commit ? [['Last commit', mcpMeta.last_commit]] : []),
                    ...(mcpMeta?.install_command ? [['Install command', mcpMeta.install_command]] : []),
                  ].map(([label, value]) => (
                    <tr key={label} className="border-t border-midnight-mouth/10 first:border-t-0">
                      <th scope="row" className="py-1.5 pr-3 font-semibold text-midnight-mouth whitespace-nowrap">
                        {label}
                      </th>
                      <td className="py-1.5 text-ink/90 break-words">{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {quickstart && (
            <section className="bg-daylight rounded-[15px] sm:rounded-[24px] p-3.5 sm:p-6 md:p-7 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-[var(--font-wallop)] font-bold text-[16.5px] sm:text-[22px] leading-[1.15] text-midnight-mouth break-all">
                  Quickstart ({quickstart.baseUrl})
                </h2>
                <button
                  type="button"
                  onClick={() => handleCopy('quickstart-url', quickstart.baseUrl)}
                  aria-label={`Copy Quickstart base URL ${quickstart.baseUrl}`}
                  className="inline-flex items-center gap-1.5 bg-paper hover:bg-sunshine-yellow/70 border border-midnight-mouth/15 text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[12.5px] rounded-full px-3 py-1.5 min-h-[32px] transition-colors cursor-pointer shrink-0"
                >
                  {copiedKey === 'quickstart-url' ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Copied URL</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Copy URL</span>
                    </>
                  )}
                </button>
              </div>
              <p className="font-[var(--font-inter)] text-[12px] sm:text-[13.5px] text-ink/80">
                Auth scheme: {quickstart.authScheme === 'anonymous' ? 'Anonymous / no API key noted' : 'API key via API_KEY environment variable'}.
              </p>
              <div className="flex flex-col gap-2.5">
                {[
                  { key: 'quickstart-curl', label: 'curl', code: quickstart.curl },
                  { key: 'quickstart-python', label: 'Python', code: quickstart.python },
                  { key: 'quickstart-js', label: 'JavaScript', code: quickstart.javascript },
                ].map((snippet) => (
                  <div key={snippet.key}>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h3 className="font-[var(--font-wallop)] font-semibold text-[12.5px] text-midnight-mouth">
                        {snippet.label}
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleCopy(snippet.key, snippet.code)}
                        aria-label={`Copy ${snippet.label} quickstart script`}
                        className="inline-flex items-center gap-1 bg-paper hover:bg-sunshine-yellow/70 border border-midnight-mouth/15 text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[11px] sm:text-[11.5px] rounded-full px-2.5 py-1 min-h-[28px] transition-colors cursor-pointer shrink-0"
                      >
                        {copiedKey === snippet.key ? (
                          <>
                            <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="bg-paper rounded-[11px] p-3 overflow-x-auto font-[var(--font-mono)] text-[11.5px] text-midnight-mouth">{snippet.code}</pre>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Section 21: 10-Question FreeStack Standard Summary */}
          <section
            data-testid="ten-point-checklist"
            className="bg-daylight rounded-[15px] sm:rounded-[24px] p-3.5 sm:p-6 md:p-7 flex flex-col gap-3 sm:gap-4"
          >
            <div>
              <h2 className="font-[var(--font-wallop)] font-bold text-[16.5px] sm:text-[22px] leading-[1.15] tracking-[-0.02em] text-midnight-mouth">
                10-point FreeStack verification summary
              </h2>
              <p className="font-[var(--font-inter)] text-[12px] sm:text-[13.5px] text-ink/80 mt-0.5 sm:mt-1">
                Every listing in FreeStack answers these 10 core questions without hidden assumptions.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2.5">
              {[
                {
                  q: '01. What is this resource?',
                  a: `${offer.identity.name} by ${offer.identity.provider} (${formatResourceType(offer.classification.resource_type)}).`,
                },
                {
                  q: '02. What can I use it for?',
                  a: `${category?.name ?? offer.classification.category} — ${offer.classification.subcategory}.`,
                },
                {
                  q: '03. What part is actually free?',
                  a: `${formatPricingModel(offer.classification.pricing_model)} (${offer.access.free_limits[0]?.name ?? 'Core access'}).`,
                },
                {
                  q: '04. What are the limits?',
                  a:
                    offer.access.free_limits.length > 0
                      ? offer.access.free_limits
                          .map((l) => `${l.name}: ${l.value ?? 'Unknown'}${l.period ? ` (${l.period})` : ''}`)
                          .join(' · ')
                      : 'Quota numbers not published by provider.',
                },
                {
                  q: '05. Do I need a payment card?',
                  a: formatCardRequirement(offer.access.requirements.card_required),
                },
                {
                  q: '06. Who is eligible?',
                  a: `${formatStudentAccess(offer.eligibility.student_access)}${offer.eligibility.conditions ? ` — ${offer.eligibility.conditions}` : ''}`,
                },
                {
                  q: '07. Which regions are supported?',
                  a:
                    offer.eligibility.regions.length > 0
                      ? offer.eligibility.regions.join(', ')
                      : 'Unknown',
                },
                {
                  q: '08. Does access expire?',
                  a: `${formatValidityType(offer.access.validity.type)}${offer.access.validity.duration ? ` (${offer.access.validity.duration})` : ''}`,
                },
                {
                  q: '09. Where is the official source?',
                  a: offer.links.official,
                },
                {
                  q: '10. Verification status?',
                  a: `${formatVerificationStatus(offer.verification.status)}`,
                },
              ].map((item) => (
                <div key={item.q} className="bg-paper rounded-[11px] sm:rounded-[14px] p-2.5 sm:p-3.5 flex flex-col gap-0.5">
                  <span className="font-[var(--font-wallop)] font-bold text-[12px] sm:text-[13.5px] text-midnight-mouth">
                    {item.q}
                  </span>
                  <span className="font-[var(--font-inter)] text-[11.5px] sm:text-[13px] leading-[1.4] sm:leading-[1.45] text-ink/90 break-words">
                    {item.a}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Evidence & Official Sources */}
          <section className="bg-daylight rounded-[15px] sm:rounded-[24px] p-3.5 sm:p-6 md:p-7 flex flex-col gap-3 sm:gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-2.5">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-midnight-mouth shrink-0" aria-hidden="true" />
                <h2 className="font-[var(--font-wallop)] font-bold text-[16.5px] sm:text-[22px] leading-[1.15] tracking-[-0.02em] text-midnight-mouth">
                  Official evidence &amp; sources
                </h2>
              </div>
              <span className="font-[var(--font-inter)] text-[11px] sm:text-[12.5px] text-ink/75 tabular-nums">
                Schema v{offer.schema_version}
              </span>
            </div>

            {offer.evidence.claims.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-3">
                {offer.evidence.claims.map((claim, idx) => {
                  const src = sourceById.get(claim.source_id);
                  return (
                    <blockquote
                      key={`${claim.field_path}-${idx}`}
                      className="bg-paper rounded-[12px] sm:rounded-[16px] p-3 sm:p-4 flex flex-col justify-between gap-2 sm:gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1 sm:mb-1.5">
                          <span className="font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[13px] text-midnight-mouth flex items-center gap-1.5">
                            <FileText className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                            {claim.field_path}
                          </span>
                          <span className="font-[var(--font-inter)] text-[10px] sm:text-[11px] text-ink/70 uppercase tracking-wide">
                            {claim.confidence} confidence
                          </span>
                        </div>
                        <p className="font-[var(--font-inter)] text-[12px] sm:text-[13.5px] leading-[1.42] sm:leading-[1.45] text-ink">
                          &ldquo;{claim.quote}&rdquo;
                        </p>
                        {claim.notes && (
                          <p className="font-[var(--font-inter)] text-[11px] sm:text-[12px] text-ink/75 mt-1 sm:mt-1.5">
                            Note: {claim.notes}
                          </p>
                        )}
                      </div>

                      {src && safeExternalUrl(src.url) && (
                        <a
                          href={safeExternalUrl(src.url)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-[var(--font-inter)] text-[11px] sm:text-[12px] text-midnight-mouth underline underline-offset-4 break-all inline-flex items-center gap-1"
                        >
                          <span>
                            {src.source_type.replace('_', ' ')}: {src.url}
                          </span>
                          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                        </a>
                      )}
                    </blockquote>
                  );
                })}
              </div>
            ) : (
              <p className="font-[var(--font-inter)] text-[12.5px] sm:text-[14px] text-ink/80 bg-paper rounded-[11px] sm:rounded-[14px] p-3 sm:p-4">
                No verbatim claim quotes recorded yet. Verify directly on the official provider links before relying on limits.
              </p>
            )}

            {offer.classification.tags.length > 0 && (
              <div className="font-[var(--font-inter)] text-[11.5px] sm:text-[12.5px] text-ink/75">
                Tags: {offer.classification.tags.join(' · ')}
              </div>
            )}

            {(() => {
              const matchingCollections = getMatchingCollectionsForOffer(offer, 4);
              if (matchingCollections.length === 0) return null;
              return (
                <div className="pt-2.5 border-t border-midnight-mouth/10 flex flex-col gap-2">
                  <h3 className="font-[var(--font-wallop)] font-semibold text-[12.5px] sm:text-[14px] text-midnight-mouth">
                    Featured in curated free collections
                  </h3>
                  <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {matchingCollections.map((col) => {
                      const href = `/collections/${col.slug}`;
                      return (
                        <a
                          key={col.slug}
                          href={href}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(href);
                          }}
                          onMouseEnter={() => prefetchRouteWithData(href)}
                          className="bg-paper text-midnight-mouth hover:bg-sunshine-yellow font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[12.5px] rounded-full px-3 py-1.5 min-h-[30px] inline-flex items-center border border-midnight-mouth/10 transition-colors"
                        >
                          {col.name}
                        </a>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {(() => {
              const offerSlug = offer.identity.slug;
              const altHubs = ALTERNATIVE_HUBS.filter((h) => h.offerSlugs.includes(offerSlug));
              const cmpHubs = COMPARISON_HUBS.filter(
                (h) => h.leftSlug === offerSlug || h.rightSlug === offerSlug
              );
              const stackHubs = STACK_BLUEPRINTS.filter((s) =>
                s.layers.some((l) => l.slug === offerSlug)
              );
              if (altHubs.length === 0 && cmpHubs.length === 0 && stackHubs.length === 0) {
                return null;
              }
              return (
                <div
                  data-testid="offer-hub-crosslinks"
                  className="pt-2.5 border-t border-midnight-mouth/10 flex flex-col gap-2"
                >
                  <h3 className="font-[var(--font-wallop)] font-semibold text-[12.5px] sm:text-[14px] text-midnight-mouth">
                    Guides, comparisons &amp; stacks featuring {offer.identity.name}
                  </h3>
                  <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {cmpHubs.map((cmp) => {
                      const href = `/compare/${cmp.slug}`;
                      const shortLabel = cmp.heading.replace(/\s+[—-]\s+.*$/, '').trim();
                      return (
                        <a
                          key={cmp.slug}
                          href={href}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(href);
                          }}
                          onMouseEnter={() => prefetchRouteWithData(href)}
                          className="bg-paper text-midnight-mouth hover:bg-bubblegum-pink font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[12.5px] rounded-full px-3 py-1.5 min-h-[30px] inline-flex items-center gap-1.5 border border-midnight-mouth/10 transition-colors"
                        >
                          <span className="font-[var(--font-mono)] text-[10px] uppercase tracking-wider text-ink/60">
                            vs
                          </span>
                          <span>{shortLabel}</span>
                        </a>
                      );
                    })}
                    {altHubs.map((hub) => {
                      const href = `/alternatives/${hub.slug}`;
                      return (
                        <a
                          key={hub.slug}
                          href={href}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(href);
                          }}
                          onMouseEnter={() => prefetchRouteWithData(href)}
                          className="bg-paper text-midnight-mouth hover:bg-sky-blue/40 font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[12.5px] rounded-full px-3 py-1.5 min-h-[30px] inline-flex items-center gap-1.5 border border-midnight-mouth/10 transition-colors"
                        >
                          <span className="font-[var(--font-mono)] text-[10px] uppercase tracking-wider text-ink/60">
                            alt
                          </span>
                          <span>{hub.targetName} alternatives</span>
                        </a>
                      );
                    })}
                    {stackHubs.map((stack) => {
                      const href = `/stacks/${stack.slug}`;
                      return (
                        <a
                          key={stack.slug}
                          href={href}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(href);
                          }}
                          onMouseEnter={() => prefetchRouteWithData(href)}
                          className="bg-paper text-midnight-mouth hover:bg-grass-green/40 font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[12.5px] rounded-full px-3 py-1.5 min-h-[30px] inline-flex items-center gap-1.5 border border-midnight-mouth/10 transition-colors"
                        >
                          <span className="font-[var(--font-mono)] text-[10px] uppercase tracking-wider text-ink/60">
                            stack
                          </span>
                          <span>{stack.heading}</span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </section>

          {/* Visible Quick Answers FAQ (mirrors Offer FAQPage JSON-LD 1:1) */}
          <section className="bg-daylight rounded-[15px] sm:rounded-[24px] p-3.5 sm:p-6 md:p-7 flex flex-col gap-3 sm:gap-4">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5 text-midnight-mouth shrink-0" aria-hidden="true" />
              <h2 className="font-[var(--font-wallop)] font-bold text-[16.5px] sm:text-[22px] leading-[1.15] tracking-[-0.02em] text-midnight-mouth">
                Quick answers about {offer.identity.name}
              </h2>
            </div>
            <dl className="grid grid-cols-1 md:grid-cols-3 gap-2 sm:gap-3">
              {offerFaqs.map((faq) => (
                <div
                  key={faq.question}
                  className="bg-paper rounded-[12px] sm:rounded-[16px] p-3 sm:p-4 flex flex-col gap-1"
                >
                  <dt className="font-[var(--font-wallop)] font-bold text-[12.5px] sm:text-[14px] leading-[1.3] text-midnight-mouth">
                    {faq.question}
                  </dt>
                  <dd className="font-[var(--font-inter)] text-[12px] sm:text-[13px] leading-[1.48] text-ink/85">
                    {faq.answer}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        {/* Right Sidebar (~30%: 4 cols on PC, 1st on Mobile) */}
        <aside className="order-1 lg:order-2 lg:col-span-4 flex flex-col gap-3 sm:gap-4 lg:sticky lg:top-[82px]">
          <div className="bg-daylight rounded-[15px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col gap-2.5 sm:gap-3.5">
            <div className="flex items-center gap-1.5 sm:gap-2">
              {statusIcon}
              <span className="font-[var(--font-wallop)] font-bold text-[16px] sm:text-[20px] text-midnight-mouth">
                {formatVerificationStatus(offer.verification.status)}
              </span>
            </div>

            <dl className="flex flex-col gap-1.5 sm:gap-2.5 pt-2.5 sm:pt-3.5 border-t border-midnight-mouth/10 font-[var(--font-inter)] text-[12px] sm:text-[13.5px]">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-ink/70 shrink-0">Pricing model</dt>
                <dd className="font-semibold text-midnight-mouth text-right break-words">
                  {formatPricingModel(offer.classification.pricing_model)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-ink/70 shrink-0">Payment card</dt>
                <dd className="font-semibold text-midnight-mouth text-right break-words">
                  {formatCardRequirement(offer.access.requirements.card_required)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-ink/70 shrink-0">Account needed</dt>
                <dd className="font-semibold text-midnight-mouth text-right break-words">
                  {formatAccountRequirement(offer.access.requirements.account_required)}
                </dd>
              </div>
            </dl>

            {offer.access.requirements.payment_method_notes && (
              <p className="font-[var(--font-inter)] text-[11.5px] sm:text-[13px] leading-[1.4] sm:leading-[1.45] text-ink/85 bg-paper rounded-[11px] sm:rounded-[14px] p-2.5 sm:p-3.5">
                {offer.access.requirements.payment_method_notes}
              </p>
            )}

            {/* Safe Outbound Links (/go/:slug on Express, verified HTTPS on Cloudflare Pages) */}
            <div className="flex flex-col gap-1.5 sm:gap-2 pt-0.5 sm:pt-1">
              {goOfficial && (
                <a
                  href={goOfficial}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[12.5px] sm:text-[14px] rounded-full px-4 sm:px-5 py-2 sm:py-2.5 min-h-[36px] sm:min-h-[40px] inline-flex items-center justify-center gap-1.5 spring-pill"
                >
                  <span>Visit official site</span>
                  <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                </a>
              )}
              {goSignup && (
                <a
                  href={goSignup}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-paper text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[13.5px] rounded-full px-3.5 sm:px-4 py-1.5 sm:py-2 min-h-[34px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 spring-pill"
                >
                  <span>Direct signup</span>
                  <ExternalLink className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                </a>
              )}
              {goPricing && (
                <a
                  href={goPricing}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-paper text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[13.5px] rounded-full px-3.5 sm:px-4 py-1.5 sm:py-2 min-h-[34px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 spring-pill"
                >
                  <span>Official pricing page</span>
                  <ExternalLink className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                </a>
              )}
              {goDocs && (
                <a
                  href={goDocs}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-paper text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[13.5px] rounded-full px-3.5 sm:px-4 py-1.5 sm:py-2 min-h-[34px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 spring-pill"
                >
                  <span>Documentation</span>
                  <ExternalLink className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                </a>
              )}
              {onOpenReport ? (
                <button
                  type="button"
                  data-testid="detail-report-offer-btn"
                  onClick={() =>
                    onOpenReport({
                      pagePath: `/offer/${offer.identity.slug}`,
                      offerName: offer.identity.name,
                      offerSlug: offer.identity.slug,
                      defaultCategory: 'broken_offer',
                    })
                  }
                  aria-label="Report broken offer or wrong limits"
                  className="mt-1 bg-transparent hover:bg-sunshine-yellow/70 text-midnight-mouth/85 hover:text-midnight-mouth border border-midnight-mouth/15 font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[12.5px] rounded-full px-3.5 py-1.5 min-h-[34px] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Flag className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                  <span>Report</span>
                </button>
              ) : (
                <a
                  href={`mailto:support@thefreestack.com?subject=${encodeURIComponent(`[Broken Offer] ${offer.identity.name} (${offer.identity.slug})`)}`}
                  aria-label="Report broken offer or wrong limits"
                  className="mt-1 bg-transparent hover:bg-sunshine-yellow/70 text-midnight-mouth/85 hover:text-midnight-mouth border border-midnight-mouth/15 font-[var(--font-wallop)] font-semibold text-[11.5px] sm:text-[12.5px] rounded-full px-3.5 py-1.5 min-h-[34px] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Flag className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                  <span>Report</span>
                </a>
              )}
            </div>

            <div className="bg-paper rounded-[11px] sm:rounded-[14px] p-2.5 sm:p-3.5 font-[var(--font-inter)] text-[11px] sm:text-[12px] leading-[1.4] sm:leading-[1.45] text-ink/80">
              <strong className="text-midnight-mouth">Independent notice:</strong> FreeStack is not affiliated with {offer.identity.provider}. Free quotas, pricing, and card rules can change at any time—verify on the official page before use. Listing a tool, API, or MCP server is not a security audit; review permissions and source code before connecting credentials.
            </div>
          </div>
        </aside>
      </div>

      {/* Related Resources */}
      {related.length > 0 && (
        <section className="flex flex-col gap-2.5 sm:gap-4 pt-1 sm:pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-[var(--font-wallop)] font-extrabold text-[18px] sm:text-[28px] leading-[1.1] tracking-[-0.025em] text-midnight-mouth">
              More in {category?.name}
            </h2>
            <a
              href={backMeta.targetHref}
              onClick={handleBackClick}
              className="bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[13.5px] rounded-full px-3 sm:px-4 py-1 sm:py-1.5 min-h-[32px] sm:min-h-[36px] inline-flex items-center gap-1.5 spring-pill"
            >
              <ArrowLeft className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
              <span>{backMeta.label}</span>
            </a>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 sm:gap-4">
            {related.map((item) => (
              <ResourceCard key={item.identity.id} offer={item} onNavigate={onNavigate} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
