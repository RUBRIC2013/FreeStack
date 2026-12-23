import type { Offer } from '../../types/resource.ts';
import type { SeoCollectionDefinition } from './collections.ts';
import {
  collectionTrialWording,
  classifyTierGenerosity,
  rollupCollectionGenerosity,
  formatGenerosityLabel,
} from './tierGenerosity.ts';
import { formatCatalogCount } from './catalogStats.ts';

const ORIGIN = 'https://thefreestack.com';

export interface CollectionLead {
  html: string;
  plain: string;
  rollup: ReturnType<typeof rollupCollectionGenerosity>;
}

/**
 * Answer-first dynamic lead for a collection page. Computes trial/credit
 * wording from structured fields only; never claims "zero trial bait" when any
 * matching offer is a trial or fixed-period offer.
 */
export function buildCollectionLead(
  collection: SeoCollectionDefinition,
  matches: readonly Offer[],
): CollectionLead {
  const rollup = rollupCollectionGenerosity(matches);
  const plain = collectionTrialWording(rollup);

  const generousBit =
    rollup.generous > 0
      ? `${rollup.generous} generous (ongoing, no card, documented quota)`
      : '';
  const cardBit =
    rollup.noCard > 0
      ? `${rollup.noCard} need no credit card`
      : rollup.cardRequired > 0
        ? `${rollup.cardRequired} require a card`
        : '';
  const trialBit =
    rollup.hasTrial || rollup.hasFixedPeriod
      ? `; some are time-limited or fixed-period`
      : '';

  const html = `<p><strong>${collection.name}:</strong> ${plain} ${generousBit ? `${generousBit}. ` : ''}${cardBit ? `${cardBit}. ` : ''}${trialBit ? `${trialBit} ` : ''}See each listing for exact quotas and official sources.</p>`;

  return { html, plain, rollup };
}

/**
 * Markdown comparison export for a collection. Caps at `maxRows` (default 20)
 * verified rows, follows the visible table order, and ends with the total
 * count plus an attribution link to the collection page.
 */
export function buildCollectionMarkdown(
  collection: SeoCollectionDefinition,
  matches: readonly Offer[],
  maxRows = 20,
  totalOverride?: number,
): string {
  const verified = matches.filter((o) => o.verification.status === 'verified');
  const rows = verified.slice(0, maxRows);
  const total = totalOverride ?? verified.length;

  const lines: string[] = [
    `# ${collection.name}`,
    '',
    collection.description,
    '',
    `Total verified rows: ${formatCatalogCount(total)} (showing ${formatCatalogCount(rows.length)}).`,
    '',
    '| Resource | Provider | Card rule | Generosity |',
    '| --- | --- | --- | --- |',
  ];

  for (const o of rows) {
    const verdict = classifyTierGenerosity(o);
    const card =
      o.access.requirements.card_required === 'not_required'
        ? 'No card'
        : o.access.requirements.card_required === 'required'
          ? 'Card required'
          : 'Unknown';
    lines.push(
      `| [${o.identity.name}](${ORIGIN}/offer/${encodeURIComponent(o.identity.slug)}) | ${o.identity.provider} | ${card} | ${formatGenerosityLabel(verdict.label)} |`,
    );
  }

  lines.push('');
  lines.push(
    `Source: [The FreeStack](${ORIGIN}/collections/${encodeURIComponent(collection.slug)}) — ${formatCatalogCount(total)} verified free resources.`,
  );
  return lines.join('\n');
}

/**
 * Build-time summary entry for one collection (or the students surface),
 * computed from the FULL matching offer set — never from client-loaded rows.
 */
export interface CollectionSummaryEntry {
  plain: string;
  total: number;
  generous: number;
  moderate: number;
  limited: number;
  unknown: number;
  noCard: number;
  cardRequired: number;
  cardUnknown: number;
  hasTrial: boolean;
  hasFixedPeriod: boolean;
}

export function summarizeOffers(offers: readonly Offer[]): CollectionSummaryEntry {
  const rollup = rollupCollectionGenerosity(offers);
  return {
    plain: collectionTrialWording(rollup),
    total: rollup.total,
    generous: rollup.generous,
    moderate: rollup.moderate,
    limited: rollup.limited,
    unknown: rollup.unknown,
    noCard: rollup.noCard,
    cardRequired: rollup.cardRequired,
    cardUnknown: rollup.cardUnknown,
    hasTrial: rollup.hasTrial,
    hasFixedPeriod: rollup.hasFixedPeriod,
  };
}

/**
 * Students-surface lead, computed from every verified student-benefits offer.
 */
export function buildStudentsLead(offers: readonly Offer[]): CollectionSummaryEntry {
  const verified = offers.filter(
    (o) => o.classification.category === 'student-benefits' && o.verification.status === 'verified',
  );
  return summarizeOffers(verified);
}

export interface CollectionSummariesFile {
  schemaVersion: string;
  generatedAt: string;
  collections: Record<string, CollectionSummaryEntry>;
  students: CollectionSummaryEntry;
}

/**
 * Emitted at build time to `/_data/collection-summaries.json` so collection
 * and students leads always carry full-catalog totals.
 */
export function buildCollectionSummaries(
  offers: readonly Offer[],
  collections: readonly SeoCollectionDefinition[],
  generatedAt?: string,
): CollectionSummariesFile {
  const out: Record<string, CollectionSummaryEntry> = {};
  for (const col of collections) {
    const verified = offers.filter(
      (o) => o.verification.status === 'verified' && col.matchesOffer(o),
    );
    out[col.slug] = summarizeOffers(verified);
  }
  return {
    schemaVersion: '1.0.0',
    generatedAt: generatedAt ?? new Date().toISOString().slice(0, 10),
    collections: out,
    students: buildStudentsLead(offers),
  };
}
