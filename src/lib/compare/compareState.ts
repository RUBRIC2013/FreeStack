import type {
  CommercialUseState,
  Offer,
  PricingModel,
  RequirementState,
  StudentAccessState,
  ValidityType,
  VerificationStatus,
} from '../../types/resource.ts';
import { PICKER_FLAGS, computeOfferFlags, hasPickerFlag } from './pickerSchema.ts';

export const MAX_COMPARE_SLUGS = 3;

const SLUG_KEYS = ['a', 'b', 'c'] as const;
const VALID_SLUG_RE = /^[a-z0-9-]{1,120}$/;

const PRICING_LABELS: Record<PricingModel, string> = {
  completely_free: 'Completely free',
  free_tier: 'Free tier',
  free_credits: 'Free credits',
  student_exclusive: 'Student exclusive',
  open_source: 'Open source',
  free_learning_material: 'Free learning material',
  free_trial: 'Free trial',
  freemium: 'Freemium',
};

function normalizeUniqueSlugs(slugs: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of slugs) {
    const slug = raw.trim().toLowerCase();
    if (!slug || !VALID_SLUG_RE.test(slug) || seen.has(slug)) continue;
    seen.add(slug);
    out.push(slug);
    if (out.length >= MAX_COMPARE_SLUGS) break;
  }
  return out;
}

export interface ParsedCompareParams {
  slugs: string[];
  q: string;
}

export function parseCompareParams(search: string): ParsedCompareParams {
  const normalizedSearch = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(normalizedSearch);
  const rawSlugs: string[] = [];
  for (const key of SLUG_KEYS) {
    const value = params.get(key);
    if (value) rawSlugs.push(value);
  }
  const q = (params.get('q') ?? '').trim();
  return {
    slugs: normalizeUniqueSlugs(rawSlugs),
    q,
  };
}

/**
 * Serializes up to 3 unique validated slugs (`a`, `b`, `c`) and optional `q`.
 * Omits empty params cleanly and returns `''` or a leading `'?'` query string.
 */
export function buildCompareSearch(slugs: readonly string[], q?: string): string {
  const cleanSlugs = normalizeUniqueSlugs(slugs);
  const params = new URLSearchParams();
  cleanSlugs.forEach((slug, idx) => {
    params.set(SLUG_KEYS[idx], slug);
  });
  const cleanQuery = (q ?? '').trim();
  if (cleanQuery) {
    params.set('q', cleanQuery);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export interface ComparisonHubRef {
  slug: string;
  leftSlug: string;
  rightSlug: string;
  title: string;
}

/**
 * Order-independent match of the selected `{a, b}` pair against curated hubs.
 * Still surfaces the hub when a 3rd tool `c` is selected alongside `{a, b}`.
 */
export function findMatchingComparisonHub<T extends ComparisonHubRef>(
  slugs: readonly string[],
  hubs: readonly T[]
): T | undefined {
  const clean = normalizeUniqueSlugs(slugs);
  if (clean.length < 2) return undefined;
  const first = clean[0];
  const second = clean[1];
  return hubs.find(
    (hub) =>
      (hub.leftSlug === first && hub.rightSlug === second) ||
      (hub.leftSlug === second && hub.rightSlug === first)
  );
}

export interface CompareOfferAttributes {
  slug: string;
  name: string;
  provider: string;
  category: string;
  subcategory: string;
  pricingModel: PricingModel;
  pricingModelLabel: string;
  freeLimits: string[];
  quotas: {
    rpm: number | null;
    rpd: number | null;
    tpm: number | null;
    tpd: number | null;
    context: number | null;
  };
  cardRequired: RequirementState;
  cardLabel: string;
  paymentMethodNotes: string | null;
  commercialUse: CommercialUseState;
  commercialUseLabel: string;
  validity: {
    type: ValidityType;
    duration: string | null;
    autoRenewal: string | null;
    endDate: string | null;
    label: string;
  };
  accountRequired: RequirementState;
  phoneVerification: RequirementState;
  idKyc: RequirementState;
  waitlist: RequirementState;
  studentAccess: StudentAccessState;
  regions: string[];
  regionLimits: string | null;
  restrictions: string[];
  flags: {
    noApiKey: boolean;
    cors: boolean;
    mcp: boolean;
    official: boolean;
    openSource: boolean;
    eu: boolean;
    student: boolean;
  };
  verificationStatus: VerificationStatus;
  lastVerifiedAt: string | null;
  links: {
    official: string;
    pricing: string | null;
    documentation: string | null;
    signup: string | null;
  };
}

function formatRequirementLabel(state: RequirementState): string {
  if (state === 'required') return 'Required';
  if (state === 'not_required') return 'Not required';
  return 'Unknown';
}

function formatCardLabel(state: RequirementState): string {
  if (state === 'not_required') return 'No card required';
  if (state === 'required') return 'Card required';
  return 'Unknown — check docs';
}

function formatCommercialUseLabel(state: CommercialUseState): string {
  if (state === 'allowed') return 'Allowed';
  if (state === 'restricted') return 'Restricted — check docs';
  if (state === 'not_allowed') return 'Not allowed';
  return 'Unknown — check docs';
}

function formatValidityLabel(
  type: ValidityType,
  duration: string | null,
  endDate: string | null
): string {
  const base = type.replace(/_/g, ' ');
  const labeled = base.charAt(0).toUpperCase() + base.slice(1);
  const parts: string[] = [labeled];
  if (duration) parts.push(`(${duration})`);
  if (endDate) parts.push(`ends ${endDate}`);
  return parts.join(' ');
}

function formatStudentAccessLabel(state: StudentAccessState): string {
  if (state === 'exclusive') return 'Student exclusive';
  if (state === 'eligible') return 'Eligible';
  if (state === 'not_eligible') return 'Not eligible';
  return 'Unknown';
}

/**
 * Extracts strictly documented fields from an Offer for side-by-side comparison.
 * Absent `commercial_use` and unstated requirements stay `"Unknown"` — never guessed.
 */
export function extractCompareAttributes(offer: Offer): CompareOfferAttributes {
  const req = offer.access.requirements;
  const rawCommercial = offer.access.commercial_use;
  const commercialUse: CommercialUseState =
    rawCommercial === 'allowed' ||
    rawCommercial === 'restricted' ||
    rawCommercial === 'not_allowed'
      ? rawCommercial
      : 'unknown';

  const freeLimits = offer.access.free_limits.map((limit) => {
    const val = limit.value === null ? 'See official docs' : String(limit.value);
    return `${limit.name}: ${val}${limit.period ? ` (${limit.period})` : ''}`;
  });

  const q = offer.access.quotas;
  const bitmask = computeOfferFlags(offer);

  return {
    slug: offer.identity.slug,
    name: offer.identity.name,
    provider: offer.identity.provider,
    category: offer.classification.category,
    subcategory: offer.classification.subcategory,
    pricingModel: offer.classification.pricing_model,
    pricingModelLabel: PRICING_LABELS[offer.classification.pricing_model] ?? offer.classification.pricing_model,
    freeLimits,
    quotas: {
      rpm: typeof q?.rpm === 'number' ? q.rpm : null,
      rpd: typeof q?.rpd === 'number' ? q.rpd : null,
      tpm: typeof q?.tpm === 'number' ? q.tpm : null,
      tpd: typeof q?.tpd === 'number' ? q.tpd : null,
      context: typeof q?.context === 'number' ? q.context : null,
    },
    cardRequired: req.card_required,
    cardLabel: formatCardLabel(req.card_required),
    paymentMethodNotes: req.payment_method_notes ?? null,
    commercialUse,
    commercialUseLabel: formatCommercialUseLabel(commercialUse),
    validity: {
      type: offer.access.validity.type,
      duration: offer.access.validity.duration ?? null,
      autoRenewal: offer.access.validity.auto_renewal ?? null,
      endDate: offer.access.end_date ?? null,
      label: formatValidityLabel(
        offer.access.validity.type,
        offer.access.validity.duration ?? null,
        offer.access.end_date ?? null
      ),
    },
    accountRequired: req.account_required,
    phoneVerification: req.phone_verification ?? 'unknown',
    idKyc: req.id_kyc ?? 'unknown',
    waitlist: req.waitlist ?? 'unknown',
    studentAccess: offer.eligibility.student_access,
    regions: offer.eligibility.regions,
    regionLimits: offer.eligibility.region_limits ?? null,
    restrictions: offer.access.restrictions,
    flags: {
      noApiKey: hasPickerFlag(bitmask, PICKER_FLAGS.NO_API_KEY),
      cors: hasPickerFlag(bitmask, PICKER_FLAGS.CORS),
      mcp: hasPickerFlag(bitmask, PICKER_FLAGS.MCP),
      official: hasPickerFlag(bitmask, PICKER_FLAGS.OFFICIAL),
      openSource: hasPickerFlag(bitmask, PICKER_FLAGS.OPEN_SOURCE),
      eu: hasPickerFlag(bitmask, PICKER_FLAGS.EU),
      student: hasPickerFlag(bitmask, PICKER_FLAGS.STUDENT),
    },
    verificationStatus: offer.verification.status,
    lastVerifiedAt: offer.verification.last_verified_at ?? null,
    links: {
      official: offer.links.official,
      pricing: offer.links.pricing ?? null,
      documentation: offer.links.documentation ?? null,
      signup: offer.links.signup ?? null,
    },
  };
}

function escapeMdCell(value: string): string {
  return value
    .replace(/\r?\n+/g, ' ')
    .replace(/\|/g, '\\|')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function escapeMdLinkText(value: string): string {
  return escapeMdCell(value).replace(/\[/g, '\\[').replace(/\]/g, '\\]');
}

function sanitizeMdUrl(url: string): string {
  return url.trim().replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/\s/g, '%20');
}

function formatQuotasCell(quotas: CompareOfferAttributes['quotas']): string {
  const parts: string[] = [];
  if (quotas.rpm !== null) parts.push(`RPM: ${quotas.rpm.toLocaleString('en-US')}`);
  if (quotas.rpd !== null) parts.push(`RPD: ${quotas.rpd.toLocaleString('en-US')}`);
  if (quotas.tpm !== null) parts.push(`TPM: ${quotas.tpm.toLocaleString('en-US')}`);
  if (quotas.tpd !== null) parts.push(`TPD: ${quotas.tpd.toLocaleString('en-US')}`);
  if (quotas.context !== null) parts.push(`Context: ${quotas.context.toLocaleString('en-US')}`);
  return parts.length > 0 ? parts.join('; ') : 'Not stated';
}

function formatFlagsCell(flags: CompareOfferAttributes['flags']): string {
  const active: string[] = [];
  if (flags.noApiKey) active.push('No API key');
  if (flags.cors) active.push('CORS');
  if (flags.mcp) active.push('MCP');
  if (flags.official) active.push('Official');
  if (flags.openSource) active.push('Open source');
  if (flags.eu) active.push('EU');
  return active.length > 0 ? active.join(', ') : '—';
}

function formatLinksCell(links: CompareOfferAttributes['links']): string {
  const parts: string[] = [`[Official](${sanitizeMdUrl(links.official)})`];
  if (links.pricing) parts.push(`[Pricing](${sanitizeMdUrl(links.pricing)})`);
  if (links.documentation) parts.push(`[Docs](${sanitizeMdUrl(links.documentation)})`);
  return parts.join(' · ');
}

function formatRegionsCell(regions: string[], regionLimits: string | null): string {
  const base = regions.length > 0 ? regions.join(', ') : 'Unknown';
  return regionLimits ? `${base} (${regionLimits})` : base;
}

/**
 * Formats up to 3 compared offers as a copy-ready GitHub-flavored Markdown table
 * with source links and canonical `thefreestack.com` attribution.
 */
export function formatCompareMarkdown(
  offers: readonly Offer[],
  origin = 'https://thefreestack.com'
): string {
  const sliced = offers.slice(0, MAX_COMPARE_SLUGS);
  if (sliced.length === 0) return '';

  const cleanOrigin = origin.replace(/\/+$/, '');
  const attrs = sliced.map(extractCompareAttributes);

  const headerCells = attrs.map(
    (a) =>
      `[${escapeMdLinkText(a.name)}](${sanitizeMdUrl(`${cleanOrigin}/offer/${encodeURIComponent(a.slug)}`)})`
  );
  const sepCells = attrs.map(() => '---');

  const rows: Array<[string, string[]]> = [
    ['Provider', attrs.map((a) => escapeMdCell(a.provider))],
    ['Pricing model', attrs.map((a) => escapeMdCell(a.pricingModelLabel))],
    [
      'Free limits',
      attrs.map((a) =>
        a.freeLimits.length > 0 ? escapeMdCell(a.freeLimits.join('; ')) : 'Not stated'
      ),
    ],
    ['Quotas', attrs.map((a) => escapeMdCell(formatQuotasCell(a.quotas)))],
    ['Credit card', attrs.map((a) => escapeMdCell(a.cardLabel))],
  ];

  if (attrs.some((a) => Boolean(a.paymentMethodNotes))) {
    rows.push([
      'Payment notes',
      attrs.map((a) => (a.paymentMethodNotes ? escapeMdCell(a.paymentMethodNotes) : '—')),
    ]);
  }

  rows.push(
    ['Commercial use', attrs.map((a) => escapeMdCell(a.commercialUseLabel))],
    ['Validity / expiry', attrs.map((a) => escapeMdCell(a.validity.label))],
    ['Account required', attrs.map((a) => escapeMdCell(formatRequirementLabel(a.accountRequired)))],
    [
      'Phone / KYC / Waitlist',
      attrs.map((a) =>
        escapeMdCell(
          `Phone: ${formatRequirementLabel(a.phoneVerification)}; KYC: ${formatRequirementLabel(a.idKyc)}; Waitlist: ${formatRequirementLabel(a.waitlist)}`
        )
      ),
    ],
    ['Student access', attrs.map((a) => escapeMdCell(formatStudentAccessLabel(a.studentAccess)))],
    ['Regions', attrs.map((a) => escapeMdCell(formatRegionsCell(a.regions, a.regionLimits)))],
    [
      'Restrictions',
      attrs.map((a) =>
        a.restrictions.length > 0 ? escapeMdCell(a.restrictions.join('; ')) : 'None stated'
      ),
    ],
    ['Flags', attrs.map((a) => escapeMdCell(formatFlagsCell(a.flags)))],
    [
      'Verification',
      attrs.map((a) => escapeMdCell(a.verificationStatus.replace(/_/g, ' '))),
    ],
    ['Sources', attrs.map((a) => formatLinksCell(a.links))]
  );

  const heading = `# ${attrs.map((a) => a.name).join(' vs ')} — Free Tier Comparison`;
  const compareUrl = `${cleanOrigin}/compare${buildCompareSearch(attrs.map((a) => a.slug))}`;

  const lines: string[] = [
    heading,
    '',
    `| Attribute | ${headerCells.join(' | ')} |`,
    `| --- | ${sepCells.join(' | ')} |`,
    ...rows.map(([label, values]) => `| ${label} | ${values.join(' | ')} |`),
    '',
    `Source: [FreeStack](${sanitizeMdUrl(compareUrl)}) — verified against official provider docs. Always confirm current limits before deploying.`,
  ];

  return lines.join('\n');
}
