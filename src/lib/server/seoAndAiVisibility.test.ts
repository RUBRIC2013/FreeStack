import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Server } from 'node:http';
import React from 'react';
import { renderToString } from 'react-dom/server';
import App from '../../App.tsx';
import { escapeHtmlText } from './securityUtils.ts';
import { createApp } from './createApp';
import { STATIC_ROUTES, resolveRouteMeta, injectHtmlMeta } from './htmlMeta';
import { buildRouteSsrSnapshot } from './ssrSnapshot';
import {
  loadCategoriesFromDisk,
  loadOffersFromDisk,
  loadSourceRegistryFromDisk,
} from '../data/nodeLoader';
import { HOME_FAQ_ITEMS, SEO_COLLECTIONS, buildCategoryIntro } from '../seo/collections';
import {
  ALTERNATIVE_HUBS,
  BADGE_OPTIONS,
  COMPARISON_HUBS,
  STACK_BLUEPRINTS,
} from '../seo/seoHubs';
import { STACK_BLUEPRINTS_COUNT } from '../seo/seoHubCounts';
import { buildCategoryTitle, buildOfferFaqItems, buildOfferTitle, clampDescription } from '../seo/faqs';
import { OfferCatalogIndex } from './offerCatalogIndex';
import { parseOffersQuery } from './offersQueryParams';
import { assessOfferQualityTier, isQualityTierNoindexEnabled } from '../seo/qualityTier';
import {
  CATALOG_NEEDS_REVIEW_OFFERS,
  CATALOG_NO_CARD_OFFERS,
  CATALOG_TOTAL_OFFERS,
  CATALOG_VERIFIED_OFFERS,
  HOME_DESCRIPTION,
  formatCatalogCount,
} from '../seo/catalogStats';
import { onRequest as pages404Middleware } from '../../../functions/_middleware.js';

const ROOT_DIR = process.cwd();
const CATEGORIES = loadCategoriesFromDisk();
const ALL_OFFERS = loadOffersFromDisk();
const SOURCE_REGISTRY = loadSourceRegistryFromDisk();

function stripHtmlToWords(html: string): string[] {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z0-9#]+;/gi, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

describe('On-Page SEO, SSR Crawlability & AI Visibility', () => {
  const offerBySlug = new Map(ALL_OFFERS.map((o) => [o.identity.slug, o]));
  const categoryBySlug = new Map(CATEGORIES.map((c) => [c.slug, c]));

  it('does not ship duplicate offer names (case-insensitive)', () => {
    const seen = new Map<string, string>();
    for (const offer of ALL_OFFERS) {
      const key = offer.identity.name.trim().replace(/\s+/g, ' ').toLowerCase();
      assert.ok(
        !seen.has(key),
        `Duplicate offer name "${offer.identity.name}": ${seen.get(key)} and ${offer.identity.slug}`
      );
      seen.set(key, offer.identity.slug);
    }
  });

  it('does not emit identical titles for distinct offers', () => {
    const seen = new Map<string, string>();
    for (const offer of ALL_OFFERS) {
      const title = resolveRouteMeta(
        `/offer/${offer.identity.slug}`,
        false,
        'https://thefreestack.com',
        offerBySlug,
        categoryBySlug
      ).title;
      const key = title.toLowerCase();
      assert.ok(
        !seen.has(key),
        `Duplicate title "${title}": ${seen.get(key)} and ${offer.identity.slug}`
      );
      seen.set(key, offer.identity.slug);
    }
  });

  it('keeps titles <= 60 chars and meta descriptions <= 160 chars across static, category, and offer routes', () => {
    const routesToCheck = [
      '/',
      '/explore',
      '/categories',
      '/learning',
      '/students',
      '/about',
      '/privacy',
      '/privacy-requests',
      '/terms',
      '/design-system',
      ...CATEGORIES.map((c) => `/category/${c.slug}`),
      '/category/mcp/page/2',
      '/category/mcp/page/97',
      '/category/apis-integrations/page/47',
      '/category/ai-ml/page/2',
      ...ALL_OFFERS.slice(0, 30).map((o) => `/offer/${o.identity.slug}`),
    ];

    for (const route of routesToCheck) {
      const meta = resolveRouteMeta(
        route,
        false,
        'https://thefreestack.com',
        offerBySlug,
        categoryBySlug,
        ALL_OFFERS
      );
      assert.equal(meta.status, 200, `Expected 200 for ${route}`);
      assert.ok(
        meta.title.length >= 30 && meta.title.length <= 60,
        `Title for ${route} should be 30..60 chars, got ${meta.title.length}: "${meta.title}"`
      );
      assert.ok(
        meta.description.length >= 60 && meta.description.length <= 160,
        `Description for ${route} should be 60..160 chars, got ${meta.description.length}: "${meta.description}"`
      );
      assert.ok(
        meta.canonicalUrl.startsWith('https://thefreestack.com'),
        `Canonical for ${route} should use https://thefreestack.com`
      );
    }
  });

  it('keeps client document.title builders identical to SSR titles (category + offer)', () => {
    for (const cat of CATEGORIES) {
      const meta = resolveRouteMeta(
        `/category/${cat.slug}`,
        false,
        'https://thefreestack.com',
        offerBySlug,
        categoryBySlug,
        ALL_OFFERS
      );
      assert.equal(meta.title, buildCategoryTitle(cat.name, 1), `${cat.slug} client/SSR title parity`);
    }
    for (const offer of ALL_OFFERS.slice(0, 40)) {
      const meta = resolveRouteMeta(
        `/offer/${offer.identity.slug}`,
        false,
        'https://thefreestack.com',
        offerBySlug,
        categoryBySlug,
        ALL_OFFERS
      );
      assert.equal(
        meta.title,
        buildOfferTitle(offer.identity.name, offer.classification.category),
        `${offer.identity.slug} client/SSR title parity`
      );
    }
  });

  it('keeps the thin internal design-system page out of the index', () => {
    const meta = resolveRouteMeta(
      '/design-system',
      false,
      'https://thefreestack.com',
      offerBySlug,
      categoryBySlug
    );
    assert.equal(meta.robots, 'noindex, follow');
  });

  it('never truncates an offer title with an ellipsis and never doubles the word Free', () => {
    for (const offer of ALL_OFFERS) {
      const meta = resolveRouteMeta(
        `/offer/${offer.identity.slug}`,
        false,
        'https://thefreestack.com',
        offerBySlug,
        categoryBySlug
      );
      const label = `${offer.identity.slug} -> "${meta.title}"`;
      assert.equal(meta.status, 200, label);
      assert.ok(!meta.title.includes('…'), `Offer title must not be ellipsis-clamped: ${label}`);
      assert.notEqual(
        meta.title,
        offer.identity.name.trim(),
        `Offer title must not duplicate h1 verbatim: ${label}`
      );
      assert.ok(
        meta.title.length <= 60 || meta.title === `${offer.identity.name.trim()} | FreeStack`,
        `Offer title must fit 60 chars unless it is the untouched offer name + brand: ${label}`
      );
      assert.ok(meta.title.length >= 30, `Offer title must be >= 30 chars: ${label}`);
      if (/\bFree\b/i.test(offer.identity.name)) {
        const suffixOnly = meta.title.split(offer.identity.name).join('');
        assert.ok(
          !/free limits/i.test(suffixOnly),
          `Offer title repeats "Free" before "Free Limits": ${label}`
        );
      }
    }
  });

  it('publishes editorial ownership, a correction route and a review date on /about', () => {
    const snapshot = buildRouteSsrSnapshot({
      pathname: '/about',
      categories: CATEGORIES,
      offers: ALL_OFFERS,
      offerBySlug,
      categoryBySlug,
    });
    assert.match(snapshot, /Editorial ownership/i, 'About page needs a named owner');
    assert.ok(
      snapshot.includes('github.com/aniketkolse/FreeStack/issues/new'),
      'About page needs a public correction route'
    );
    assert.match(snapshot, /Last reviewed: \d{4}-\d{2}-\d{2}/, 'About page needs a visible date');

    const meta = resolveRouteMeta(
      '/about',
      false,
      'https://thefreestack.com',
      offerBySlug,
      categoryBySlug
    );
    assert.ok(
      JSON.stringify(meta.jsonLd).includes('dateModified'),
      'About page JSON-LD needs dateModified'
    );
  });

  it('names Aniket Kolsepatil with Person schema on /about and /methodology, and ContactPage on /contact', () => {
    const aboutSnapshot = buildRouteSsrSnapshot({
      pathname: '/about',
      categories: CATEGORIES,
      offers: ALL_OFFERS,
      offerBySlug,
      categoryBySlug,
    });
    assert.match(aboutSnapshot, /Responsible editor:/i);
    assert.ok(aboutSnapshot.includes('Aniket Kolsepatil'));
    assert.ok(
      aboutSnapshot.includes('https://github.com/aniketkolse'),
      'About page should link Aniket Kolsepatil’s public GitHub profile'
    );
    const aboutMeta = resolveRouteMeta('/about', false, 'https://thefreestack.com', offerBySlug, categoryBySlug);
    const aboutJsonLd = JSON.stringify(aboutMeta.jsonLd);
    assert.ok(aboutJsonLd.includes('"@type":"Organization"'), 'About JSON-LD should retain FreeStack Organization');
    assert.ok(aboutJsonLd.includes('"@type":"Person"'), 'About JSON-LD should include maintainer Person node');
    assert.ok(aboutJsonLd.includes('"Aniket Kolsepatil"'), 'About JSON-LD should name Aniket Kolsepatil');
    assert.ok(aboutJsonLd.includes('https://github.com/aniketkolse'), 'About JSON-LD should link GitHub profile');

    const methodologyMeta = resolveRouteMeta('/methodology', false, 'https://thefreestack.com', offerBySlug, categoryBySlug);
    const methodologyJsonLd = JSON.stringify(methodologyMeta.jsonLd);
    assert.ok(methodologyJsonLd.includes('"@type":"WebPage"'));
    assert.ok(methodologyJsonLd.includes('"@type":"Person"'));
    assert.ok(methodologyJsonLd.includes('"Aniket Kolsepatil"'));
    assert.ok(methodologyJsonLd.includes('"@type":"BreadcrumbList"'));

    const contactMeta = resolveRouteMeta('/contact', false, 'https://thefreestack.com', offerBySlug, categoryBySlug);
    const contactJsonLd = JSON.stringify(contactMeta.jsonLd);
    assert.ok(contactJsonLd.includes('"@type":"ContactPage"'));
    assert.ok(contactJsonLd.includes('"@type":"BreadcrumbList"'));
  });

  it('keeps credit-card FAQ Yes/No polarity accurate across every offer and eliminates Rules suffixes', () => {
    for (const offer of ALL_OFFERS) {
      const cat = categoryBySlug.get(offer.classification.category);
      const faqs = buildOfferFaqItems(offer, cat);
      const cardFaq = faqs[0];
      assert.equal(cardFaq.question, `Is ${offer.identity.name} free without a credit card?`);
      if (offer.access.requirements.card_required === 'not_required') {
        assert.match(cardFaq.answer, /^Yes\./, `Expected Yes. for not_required offer ${offer.identity.slug}`);
      } else if (offer.access.requirements.card_required === 'required') {
        assert.match(cardFaq.answer, /^No\./, `Expected No. for required offer ${offer.identity.slug}`);
      }
      const title = buildOfferTitle(offer.identity.name, offer.classification.category);
      assert.ok(!title.includes('— Rules | FreeStack'), `Unexpected "— Rules" suffix for ${offer.identity.slug}: ${title}`);
    }
    assert.equal(
      clampDescription(
        'A clean first sentence that fits nicely inside the limit. And a second sentence that pushes the entire paragraph way beyond one hundred and fifty five characters total.',
        155
      ),
      'A clean first sentence that fits nicely inside the limit.'
    );
  });

  it('focuses free-llm-apis strictly on text/chat/reasoning/code/vision LLM APIs with SSR/API parity', () => {
    const col = SEO_COLLECTIONS.find((c) => c.slug === 'free-llm-apis');
    assert.ok(col, 'Expected free-llm-apis collection');
    const excluded = new Set(['Audio & Speech Models', 'Image & Video Generation', 'Embeddings & Rerankers']);
    const matched = ALL_OFFERS.filter((o) => col.matchesOffer(o));
    assert.equal(matched.length, 67);
    for (const o of matched) {
      assert.ok(!excluded.has(o.classification.subcategory), `Unexpected non-LLM subcategory ${o.classification.subcategory} (${o.identity.slug})`);
    }
    const index = new OfferCatalogIndex(ALL_OFFERS, CATEGORIES);
    const params = Object.fromEntries(new URLSearchParams(col.apiQueryString).entries());
    const parsed = parseOffersQuery(params);
    assert.ok(parsed.ok, 'Expected free-llm-apis apiQueryString to pass strict validation');
    const result = index.query({ ...parsed.options, limit: 100 });
    assert.equal(result.total, matched.length, 'Expected API query count to match matchesOffer 1:1');
  });

  it('keeps the Best Free MCP collection verified in both SSR and API results', () => {
    const collection = SEO_COLLECTIONS.find((c) => c.slug === 'best-free-mcp-servers');
    assert.ok(collection);
    const searchParams = new URLSearchParams(collection.apiQueryString);
    assert.equal(searchParams.get('status'), 'verified');
    const parsed = parseOffersQuery(Object.fromEntries(searchParams));
    assert.ok(parsed.ok);
    const index = new OfferCatalogIndex(ALL_OFFERS, CATEGORIES);
    const expectedSlugs = ALL_OFFERS.filter(collection.matchesOffer).map((offer) => offer.identity.slug).sort();
    const actualSlugs: string[] = [];
    for (let offset = 0; offset < expectedSlugs.length; offset += 100) {
      const result = index.query({ ...parsed.options, limit: 100, offset });
      assert.equal(result.total, expectedSlugs.length);
      actualSlugs.push(...result.items.map((offer) => offer.identity.slug));
    }
    assert.deepEqual(actualSlugs.sort(), expectedSlugs);
  });

  it('keeps QUALITY_TIER_NOINDEX OFF by default and only marks tier3_thin when explicitly enabled', () => {
    assert.equal(isQualityTierNoindexEnabled(undefined), false);
    assert.equal(isQualityTierNoindexEnabled('false'), false);
    assert.equal(isQualityTierNoindexEnabled('true'), true);

    const thinVerified = ALL_OFFERS.find(
      (o) => o.verification.status === 'verified' && assessOfferQualityTier(o).tier === 'tier3_thin'
    );
    assert.ok(thinVerified, 'Expected at least one verified tier3_thin sample');

    const defaultMeta = resolveRouteMeta(
      `/offer/${thinVerified.identity.slug}`,
      false,
      'https://thefreestack.com',
      offerBySlug,
      categoryBySlug,
      ALL_OFFERS,
      { qualityTierNoindex: false }
    );
    assert.match(defaultMeta.robots, /^index, follow/);

    const flaggedMeta = resolveRouteMeta(
      `/offer/${thinVerified.identity.slug}`,
      false,
      'https://thefreestack.com',
      offerBySlug,
      categoryBySlug,
      ALL_OFFERS,
      { qualityTierNoindex: true }
    );
    assert.equal(flaggedMeta.robots, 'noindex, follow');
  });

  it('wires targeted custom OG images for report, collections, and top offers (< 300 KB each)', () => {
    const reportMeta = resolveRouteMeta('/reports/free-tier-state-2026', false, 'https://thefreestack.com', offerBySlug, categoryBySlug);
    assert.equal(reportMeta.ogImagePath, '/og/report/free-tier-state-2026.png');
    assert.ok(fs.statSync(path.join(ROOT_DIR, 'public', reportMeta.ogImagePath!)).size < 300 * 1024);

    const colMeta = resolveRouteMeta('/collections/free-llm-apis', false, 'https://thefreestack.com', offerBySlug, categoryBySlug, ALL_OFFERS);
    assert.equal(colMeta.ogImagePath, '/og/collection/free-llm-apis.png');
    assert.ok(fs.statSync(path.join(ROOT_DIR, 'public', colMeta.ogImagePath!)).size < 300 * 1024);

    const topOfferMeta = resolveRouteMeta('/offer/cloudflare-workers-ai-free-neurons', false, 'https://thefreestack.com', offerBySlug, categoryBySlug);
    assert.equal(topOfferMeta.ogImagePath, '/og/offer/cloudflare-workers-ai-free-neurons.png');
    assert.ok(fs.statSync(path.join(ROOT_DIR, 'public', topOfferMeta.ogImagePath!)).size < 300 * 1024);
  });

  it('renders cited official sources and verification claims in the offer SSR snapshot', () => {
    const offer = ALL_OFFERS.find(
      (o) => (o.evidence?.sources?.length ?? 0) > 0 && (o.evidence?.claims?.length ?? 0) > 0
    );
    assert.ok(offer, 'Expected at least one offer with evidence');
    const snapshot = buildRouteSsrSnapshot({
      pathname: `/offer/${offer.identity.slug}`,
      categories: CATEGORIES,
      offers: ALL_OFFERS,
      offerBySlug,
      categoryBySlug,
    });
    assert.ok(snapshot.includes('Official Evidence &amp; Sources'), 'Evidence section is missing');
    for (const source of offer.evidence.sources.slice(0, 2)) {
      assert.ok(
        snapshot.includes(`href="${source.url.replace(/&/g, '&amp;')}"`),
        `Missing official source link ${source.url}`
      );
    }
    const quote = offer.evidence.claims[0].quote.slice(0, 60);
    assert.ok(
      snapshot.includes(quote.replace(/&/g, '&amp;')),
      'The first evidence claim quote should be present in the SSR HTML'
    );
  });

  it('marks truncated evidence quotes as truncated', () => {
    const offer = ALL_OFFERS.find((o) => (o.evidence?.claims ?? []).some((c) => c.quote.length > 240));
    assert.ok(offer, 'Expected a long evidence quote in the catalog');
    const claim = offer.evidence.claims.find((c) => c.quote.length > 240)!;
    const expected = escapeHtmlText(`${claim.quote.replace(/\s+/g, ' ').trim().slice(0, 240)}…`);
    const snapshot = buildRouteSsrSnapshot({
      pathname: `/offer/${offer.identity.slug}`,
      categories: CATEGORIES,
      offers: ALL_OFFERS,
      offerBySlug,
      categoryBySlug,
    });
    assert.ok(
      snapshot.includes(expected),
      'A quote cut at 240 chars must include an ellipsis rather than look verbatim'
    );
  });

  it('gives category H1s an intent-bearing heading with a real offer count', () => {
    const categoryCounts: Record<string, number> = {};
    for (const o of ALL_OFFERS) {
      categoryCounts[o.classification.category] =
        (categoryCounts[o.classification.category] ?? 0) + 1;
    }
    const snapshot = buildRouteSsrSnapshot({
      pathname: '/category/mcp',
      categories: CATEGORIES,
      offers: ALL_OFFERS,
      offerBySlug,
      categoryBySlug,
      categoryCounts,
    });
    const h1 = snapshot.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
    assert.ok(h1, 'Category snapshot must have an H1');
    const text = h1[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
    assert.equal(
      text,
      `MCP — ${categoryCounts.mcp.toLocaleString('en-US')} Free & Verified Options`,
      'Category H1 should lead with the category, then free intent and the real count'
    );
  });

  it('renders the homepage H1 text exactly once in the React pre-render', () => {
    const html = renderToString(React.createElement(App));
    const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
    assert.ok(h1, 'Homepage pre-render must contain an H1');
    const text = h1[1]
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim();
    assert.equal(text, 'Find more. Spend less. Build anything.');
  });

  it('orders homepage category tiles independently on mobile and desktop with valid 11-tile grid spanning', () => {
    const html = renderToString(React.createElement(App));
    const gridMatch = html.match(
      /<div class="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4">([\s\S]*?)<\/div>\s*<div class="mt-3\.5 sm:mt-7 flex justify-center">/
    );
    assert.ok(gridMatch, 'Homepage Popular categories grid must render');

    const tileMatches = [
      ...gridMatch[1].matchAll(/<a href="\/category\/([a-z-]+)"[^>]*class="([^"]+)"/g),
    ];
    assert.equal(tileMatches.length, 11, 'Expected 11 popular category tiles on homepage');

    const byMobileOrder = new Map<number, string>();
    const byDesktopOrder = new Map<number, string>();
    let span2Slug: string | null = null;

    for (const [, slug, classes] of tileMatches) {
      const mobileOrder = /(?:^|\s)order-(\d+)(?:\s|$)/.exec(classes);
      const desktopOrder = /(?:^|\s)lg:order-(\d+)(?:\s|$)/.exec(classes);
      assert.ok(mobileOrder, `Missing mobile order-* class on ${slug}`);
      assert.ok(desktopOrder, `Missing desktop lg:order-* class on ${slug}`);
      byMobileOrder.set(Number(mobileOrder[1]), slug);
      byDesktopOrder.set(Number(desktopOrder[1]), slug);
      if (/\bcol-span-2\b/.test(classes)) {
        assert.equal(span2Slug, null, 'Only the 11th mobile tile should span 2 columns');
        assert.ok(/\bsm:col-span-1\b/.test(classes), 'col-span-2 tile must reset to sm:col-span-1');
        span2Slug = slug;
      }
    }

    assert.deepEqual(
      Array.from({ length: 11 }, (_, i) => byMobileOrder.get(i + 1)),
      [
        'ai-ml',
        'mcp',
        'apis-integrations',
        'design-creative',
        'security-networking',
        'cloud-hosting',
        'learning',
        'databases-backend',
        'developer-tools',
        'productivity-collaboration',
        'student-benefits',
      ],
      'Mobile category order must match requested swaps without affecting desktop'
    );

    assert.deepEqual(
      Array.from({ length: 11 }, (_, i) => byDesktopOrder.get(i + 1)),
      [
        'ai-ml',
        'mcp',
        'apis-integrations',
        'databases-backend',
        'security-networking',
        'cloud-hosting',
        'design-creative',
        'learning',
        'developer-tools',
        'student-benefits',
        'productivity-collaboration',
      ],
      'Desktop category order must match requested swaps without affecting mobile'
    );

    assert.equal(
      span2Slug,
      'student-benefits',
      'Mobile 11th tile (student-benefits) must carry col-span-2 sm:col-span-1'
    );
  });

  it('omits the canonical link and BreadcrumbList gaps on 404 responses', () => {
    const meta = resolveRouteMeta(
      '/this-page-does-not-exist',
      false,
      'https://thefreestack.com',
      offerBySlug,
      categoryBySlug
    );
    assert.equal(meta.status, 404);
    assert.equal(meta.canonicalUrl, '', '404 responses must not claim a canonical URL');
    const html = injectHtmlMeta(
      '<html><head><title>x</title><meta name="description" content="" /></head><body></body></html>',
      meta
    );
    assert.ok(!/rel="canonical"/i.test(html), '404 HTML must not contain a canonical link');
  });

  it('emits BreadcrumbList, item counts, and last-verified dates in structured data', () => {
    const offer = ALL_OFFERS[0];
    const offerMeta = resolveRouteMeta(
      `/offer/${offer.identity.slug}`,
      false,
      'https://thefreestack.com',
      offerBySlug,
      categoryBySlug
    );
    const offerJson = JSON.stringify(offerMeta.jsonLd);
    assert.ok(offerJson.includes('BreadcrumbList'), 'Offer JSON-LD should include BreadcrumbList');
    assert.ok(offerJson.includes('dateModified'), 'Offer JSON-LD should include dateModified');
    assert.ok(offerJson.includes('/category/'), 'Offer breadcrumb should include its category');

    const catMeta = resolveRouteMeta(
      '/category/mcp',
      false,
      'https://thefreestack.com',
      offerBySlug,
      categoryBySlug,
      ALL_OFFERS
    );
    const catJson = JSON.stringify(catMeta.jsonLd);
    assert.ok(catJson.includes('BreadcrumbList'), 'Category JSON-LD should include BreadcrumbList');
    assert.ok(catJson.includes('numberOfItems'), 'Category JSON-LD should expose its item count');
    const mcpCount = ALL_OFFERS.filter((o) => o.classification.category === 'mcp').length;
    assert.ok(
      catJson.includes(`"numberOfItems":${mcpCount}`),
      `Category JSON-LD should report ${mcpCount} MCP items`
    );
  });

  it('exposes offer ItemLists via CollectionPage mainEntity (category, collection, learning, students)', () => {
    const origin = 'https://thefreestack.com';
    const cases: Array<{ route: string; expected: typeof ALL_OFFERS }> = [
      {
        route: '/category/mcp',
        expected: ALL_OFFERS.filter((o) => o.classification.category === 'mcp'),
      },
      {
        route: '/collections/no-credit-card',
        expected: (() => {
          const col = SEO_COLLECTIONS.find((c) => c.slug === 'no-credit-card');
          assert.ok(col, 'no-credit-card collection should exist');
          return ALL_OFFERS.filter((o) => col.matchesOffer(o));
        })(),
      },
      {
        route: '/learning',
        expected: ALL_OFFERS.filter((o) => o.classification.category === 'learning'),
      },
      {
        route: '/students',
        expected: ALL_OFFERS.filter((o) => o.classification.category === 'student-benefits'),
      },
    ];
    for (const { route, expected } of cases) {
      const meta = resolveRouteMeta(route, false, origin, offerBySlug, categoryBySlug, ALL_OFFERS);
      const graph = (meta.jsonLd as { '@graph': Array<Record<string, any>> })['@graph'];
      const pageNode = graph.find((n) => n['@type'] === 'CollectionPage');
      assert.ok(pageNode, `${route} should emit a CollectionPage node`);
      assert.equal(pageNode.numberOfItems, expected.length, `${route} numberOfItems`);
      const itemList = pageNode.mainEntity as
        | { '@type': string; itemListElement?: Array<{ item: string; position: number }> }
        | undefined;
      assert.ok(itemList, `${route} CollectionPage should carry mainEntity ItemList`);
      assert.equal(itemList['@type'], 'ItemList');
      const elements = itemList.itemListElement ?? [];
      assert.equal(
        elements.length,
        Math.min(expected.length, 48),
        `${route} ItemList should hold the first page of offers`
      );
      assert.ok(
        elements.every((el) => el.item.startsWith(`${origin}/offer/`)),
        `${route} ItemList items must be absolute /offer/ URLs`
      );
      if (expected.length > 0) {
        assert.equal(
          elements[0].item,
          `${origin}/offer/${expected[0].identity.slug}`,
          `${route} ItemList should start with the first filtered offer`
        );
      }
    }
    // /about is an @graph with AboutPage + BreadcrumbList + canonical Organization
    const aboutMeta = resolveRouteMeta('/about', false, origin, offerBySlug, categoryBySlug);
    const aboutGraph = (aboutMeta.jsonLd as { '@graph': Array<Record<string, any>> })['@graph'];
    const types = aboutGraph.map((n) => n['@type']);
    assert.ok(types.includes('AboutPage'), '/about graph should include AboutPage');
    assert.ok(types.includes('Organization'), '/about graph should include Organization');
    assert.ok(types.includes('BreadcrumbList'), '/about graph should include BreadcrumbList');
    const orgNode = aboutGraph.find((n) => n['@type'] === 'Organization');
    assert.equal(orgNode?.['@id'], `${origin}/#organization`);
    // Home WebSite site-name preference: "FreeStack" is taken globally by
    // freestack.co.uk, so Google falls back to alternateName (documented
    // strongly-considered fallback) — distinct branded name, then domain.
    const homeMeta = resolveRouteMeta('/', false, origin, offerBySlug, categoryBySlug);
    const homeGraph = (homeMeta.jsonLd as { '@graph': Array<Record<string, any>> })['@graph'];
    const webSiteNode = homeGraph.find((n) => n['@type'] === 'WebSite');
    assert.equal(webSiteNode?.name, 'The FreeStack');
    assert.deepEqual(webSiteNode?.alternateName, [
      'FreeStack',
      'Free Stack',
      'FreeStack Directory',
      'thefreestack.com',
    ]);
  });

  it('builds 120-180 word category intros and stamps the category dateModified from max last_verified_at', () => {
    for (const cat of CATEGORIES) {
      const catOffers = ALL_OFFERS.filter((o) => o.classification.category === cat.slug);
      const noCard = catOffers.filter(
        (o) => o.access.requirements.card_required === 'not_required'
      ).length;
      const subCounts = new Map<string, number>();
      for (const o of catOffers) {
        const sub = o.classification.subcategory;
        subCounts.set(sub, (subCounts.get(sub) ?? 0) + 1);
      }
      const topSubs = [...subCounts.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 5)
        .map(([name]) => name);
      const maxDate =
        catOffers
          .map((o) => o.verification.last_verified_at)
          .filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
          .sort()
          .pop() ?? null;
      const intro = buildCategoryIntro(cat, catOffers.length, noCard, topSubs, maxDate);
      const words = intro.split(/\s+/).filter(Boolean).length;
      assert.ok(
        words >= 120 && words <= 180,
        `${cat.slug} intro should be 120-180 words, got ${words}`
      );
      const meta = resolveRouteMeta(
        `/category/${cat.slug}`,
        false,
        'https://thefreestack.com',
        offerBySlug,
        categoryBySlug,
        ALL_OFFERS
      );
      const graph = (meta.jsonLd as { '@graph': Array<Record<string, any>> })['@graph'];
      const pageNode = graph.find((n) => n['@type'] === 'CollectionPage');
      if (maxDate) {
        assert.equal(pageNode?.dateModified, maxDate, `${cat.slug} dateModified`);
      }
      const snapshot = buildRouteSsrSnapshot({
        pathname: `/category/${cat.slug}`,
        categories: CATEGORIES,
        offers: ALL_OFFERS,
        offerBySlug,
        categoryBySlug,
      });
      assert.ok(
        snapshot.includes(escapeHtmlText(intro.slice(0, 60))),
        `${cat.slug} snapshot should carry the generated intro`
      );
    }
  });

  it('keeps footer column headings out of the h2 outline and links GitHub and the Glama connector', () => {
    const html = renderToString(React.createElement(App));
    const footerStart = html.indexOf('<footer');
    assert.ok(footerStart > -1, 'App should render a footer');
    const footerHtml = html.slice(footerStart);
    assert.ok(!footerHtml.includes('<h2'), 'Footer must not inject h2 headings on every page');
    assert.ok(
      footerHtml.includes('https://github.com/aniketkolse/FreeStack'),
      'Footer should link the GitHub repository'
    );
    assert.ok(
      footerHtml.includes('https://glama.ai/mcp/connectors/com.thefreestack/catalog-search'),
      'Footer should link the Glama MCP connector listing'
    );

    // Crawlers reading pre-rendered HTML without JavaScript need the same link.
    const snapshot = buildRouteSsrSnapshot({
      pathname: '/',
      categories: CATEGORIES,
      offers: ALL_OFFERS,
      offerBySlug,
      categoryBySlug,
    });
    assert.ok(
      snapshot.includes('https://glama.ai/mcp/connectors/com.thefreestack/catalog-search'),
      'SSR footer snapshot should include the Glama MCP connector link'
    );
  });

  it('exposes contact details as plain text with mailto links in the footer', () => {
    const html = renderToString(React.createElement(App));
    const footerStart = html.indexOf('<footer');
    assert.ok(footerStart > -1, 'App should render a footer');
    const footerHtml = html.slice(footerStart);

    // AI crawlers and search engines read the server HTML without running
    // JavaScript. A way to reach us must therefore be present as real text, not
    // only inside a form, and never rewritten to an obfuscated placeholder.
    assert.ok(
      footerHtml.includes('<address'),
      'Footer contact details should use a semantic <address> element'
    );
    for (const label of [
      'Support &amp; corrections',
      'Legal &amp; takedowns',
      'Security disclosures',
      'Public issue tracker',
    ]) {
      assert.ok(footerHtml.includes(label), `Footer should label the "${label}" contact channel`);
    }
    for (const email of [
      'support@thefreestack.com',
      'legal@thefreestack.com',
      'security@thefreestack.com',
    ]) {
      assert.ok(
        footerHtml.includes(email),
        `Footer should show ${email} as plain text so crawlers can read it`
      );
      assert.ok(
        footerHtml.includes(`mailto:${email}`),
        `Footer should link ${email} with a mailto: link`
      );
    }
    assert.ok(
      !footerHtml.includes('[email'),
      'Footer must not contain an obfuscated [email protected] placeholder'
    );
  });

  it('generates exact 1 H1, 300+ words, and rich internal links in SSR semantic snapshots', () => {
    const categoryCounts: Record<string, number> = {};
    for (const o of ALL_OFFERS) {
      categoryCounts[o.classification.category] =
        (categoryCounts[o.classification.category] ?? 0) + 1;
    }

    const indexableRoutes = [
      '/',
      '/explore',
      '/categories',
      '/learning',
      '/students',
      '/about',
      '/privacy',
      '/privacy-requests',
      '/terms',
      '/category/ai-ml',
      '/category/mcp',
      '/category/mcp/page/2',
      `/offer/${ALL_OFFERS[0].identity.slug}`,
    ];

    for (const pathname of indexableRoutes) {
      const snapshot = buildRouteSsrSnapshot({
        pathname,
        categories: CATEGORIES,
        offers: ALL_OFFERS,
        offerBySlug,
        categoryBySlug,
        categoryCounts,
      });

      const h1Matches = snapshot.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) ?? [];
      assert.equal(h1Matches.length, 1, `Expected exactly 1 <h1> for ${pathname}`);

      const words = stripHtmlToWords(snapshot);
      assert.ok(
        words.length >= 300,
        `Expected >= 300 words for ${pathname}, got ${words.length}`
      );

      const internalLinks = snapshot.match(/href="\/[^"]*"/g) ?? [];
      assert.ok(
        internalLinks.length >= 15,
        `Expected >= 15 internal links for ${pathname}, got ${internalLinks.length}`
      );

      assert.ok(
        snapshot.includes('class="fs-ssr-only"'),
        'SSR snapshot must be wrapped in .fs-ssr-only to prevent unstyled visual flash'
      );
    }
  });

  it('never emits an image without descriptive alt text in SSR HTML', () => {
    const snapshot = buildRouteSsrSnapshot({
      pathname: '/',
      categories: CATEGORIES,
      offers: ALL_OFFERS,
      offerBySlug,
      categoryBySlug,
    });
    const images = snapshot.match(/<img\b[^>]*>/gi) ?? [];
    assert.ok(images.length > 0, 'Expected at least one SSR image');
    for (const img of images) {
      assert.match(img, /\balt="[^"]+"/i, `SSR image missing alt: ${img}`);
    }
  });

  it('gives deep offer pages a rotating ring of internal links, not just a sitemap entry', () => {
    const offer = ALL_OFFERS[ALL_OFFERS.length - 1];
    const snapshot = buildRouteSsrSnapshot({
      pathname: `/offer/${offer.identity.slug}`,
      categories: CATEGORIES,
      offers: ALL_OFFERS,
      offerBySlug,
      categoryBySlug,
    });
    assert.match(
      snapshot,
      /<h2>More Verified Free [^<]+ Resources<\/h2>/,
      'Offer pages need an explicit same-category exploration ring section'
    );
    const internalLinks = snapshot.match(/href="\/offer\/[a-z0-9-]+"/g) ?? [];
    assert.ok(
      internalLinks.length >= 24,
      `Expected at least 24 offer inlinks on a deep page, got ${internalLinks.length}`
    );
  });

  it('injects OpenGraph, Twitter Card tags, JSON-LD, and SSR snapshot cleanly into HTML', () => {
    const template =
      '<!doctype html><html><head><title>T</title><meta name="description" content="" /><meta property="og:title" content="" /><meta property="og:description" content="" /></head><body><div id="root"></div></body></html>';
    const meta = resolveRouteMeta(
      '/',
      false,
      'https://thefreestack.com',
      offerBySlug,
      categoryBySlug
    );
    const snapshot = buildRouteSsrSnapshot({
      pathname: '/',
      categories: CATEGORIES,
      offers: ALL_OFFERS.slice(0, 40),
      offerBySlug,
      categoryBySlug,
    });
    const html = injectHtmlMeta(template, meta, snapshot);
    assert.ok(html.includes('<meta property="og:site_name" content="The FreeStack" />'));
    assert.ok(
      html.includes('<meta property="og:image" content="https://thefreestack.com/og-image.png" />')
    );
    assert.ok(html.includes('<meta property="og:image:width" content="1200" />'));
    assert.ok(html.includes('<meta property="og:image:height" content="630" />'));
    assert.ok(html.includes('<meta name="twitter:title"'));
    assert.ok(html.includes('<meta name="twitter:description"'));
    assert.ok(
      html.includes('<meta name="twitter:image" content="https://thefreestack.com/og-image.png" />')
    );
    assert.ok(html.includes('application/ld+json'));
    // Google retired the sitelinks searchbox, and /search is noindex, so the
    // SearchAction markup no longer has a valid target.
    assert.ok(!html.includes('SearchAction'));
    assert.ok(
      html.includes('<link rel="ai-catalog" href="/.well-known/ai-catalog.json" />'),
      'Every page should advertise the ARD ai-catalog manifest'
    );
    assert.ok(html.includes('<h1>Find more. Spend less. Build anything.</h1>'));
    assert.ok(html.includes('alt="FreeStack verified free developer directory logo"'));
  });

  describe('Live HTTP endpoints (/robots.txt, /llms.txt, canonical origin, /api X-Robots-Tag)', () => {
    let server: Server;
    let baseUrl: string;
    let port = 0;

    before(async () => {
      const prevSiteUrl = process.env.SITE_URL;
      const prevAppUrl = process.env.APP_URL;
      delete process.env.SITE_URL;
      process.env.APP_URL = 'https://thefreestack.com';

      const { app } = createApp({
        isProduction: true,
        offers: ALL_OFFERS.slice(0, 60),
        categories: CATEGORIES,
        sourceRegistry: SOURCE_REGISTRY,
        enableRateLimits: false,
        // The home pre-render is a build artifact that does not exist in a fresh
        // CI checkout (tests run before `npm run build`). Inject it explicitly so
        // this suite is self-contained and tests the same path production uses.
        homeSsrBody: renderToString(React.createElement(App)),
      });

      if (prevSiteUrl !== undefined) process.env.SITE_URL = prevSiteUrl;
      if (prevAppUrl !== undefined) process.env.APP_URL = prevAppUrl;
      else delete process.env.APP_URL;

      await new Promise<void>((resolve) => {
        server = app.listen(0, '127.0.0.1', () => {
          const addr = server.address();
          if (addr && typeof addr === 'object') {
            port = addr.port;
            baseUrl = `http://127.0.0.1:${addr.port}`;
          }
          resolve();
        });
      });
    });

    after(async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    });

    it('allows all AI bots full content access in /robots.txt (utility paths disallowed) and serves /llms.txt', async () => {
      const res = await fetch(`${baseUrl}/robots.txt`, {
        headers: { 'X-Forwarded-Host': 'thefreestack.com' },
      });
      assert.equal(res.status, 200);
      const txt = await res.text();
      const disallows = [...txt.matchAll(/^Disallow: (.+)$/gm)].map((m) => m[1]);
      assert.ok(
        disallows.length > 0 &&
          disallows.every((d) => ['/search', '/saved', '/api/'].includes(d)),
        `robots.txt may only disallow utility paths (/search, /saved, /api/), got: ${[...new Set(disallows)].join(', ')}`,
      );
      for (const bot of [
        'OAI-SearchBot',
        'PerplexityBot',
        'ChatGPT-User',
        'anthropic-ai',
        'Claude-Web',
        'Perplexity-User',
        'Amazonbot',
        'MistralAI-User',
        'GPTBot',
        'Google-Extended',
        'ClaudeBot',
        'CCBot',
        'Applebot-Extended',
        'Bytespider',
        'Meta-ExternalAgent',
      ]) {
        assert.ok(txt.includes(`User-agent: ${bot}`), `Missing explicit rule for ${bot}`);
      }
      assert.ok(txt.includes('Sitemap: https://thefreestack.com/sitemap.xml'));
      assert.ok(
        !txt.includes('Content-Signal:'),
        'robots.txt must stay standard-only (Content-Signal removed 2026-12-20, owner decision)'
      );
      assert.equal(
        (txt.match(/^Allow: \/$/gm) || []).length,
        (txt.match(/User-agent:/g) || []).length,
        'Every robots.txt group must grant Allow: /'
      );
      assert.ok(
        /User-agent: \*\nAllow: \//.test(txt),
        'The wildcard group must grant Allow: / to every crawler'
      );
      for (const unknown of txt.matchAll(/^([A-Za-z-]+):/gm)) {
        assert.ok(
          ['User-agent', 'Allow', 'Disallow', 'Sitemap'].includes(unknown[1]),
          `robots.txt contains a non-standard directive: ${unknown[1]}`
        );
      }

      const llmsRes = await fetch(`${baseUrl}/llms.txt`, {
        headers: { 'X-Forwarded-Host': 'thefreestack.com' },
      });
      assert.equal(llmsRes.status, 200);
      const llmsTxt = await llmsRes.text();
      assert.ok(llmsTxt.includes('# FreeStack'));
      assert.ok(llmsTxt.includes('https://thefreestack.com/category/ai-ml'));
      assert.ok(llmsTxt.includes('https://thefreestack.com/sitemap.xml'));
      assert.ok(
        llmsTxt.includes('https://thefreestack.com/llms-full.txt'),
        'llms.txt should link to llms-full.txt'
      );
      assert.ok(
        llmsTxt.includes('https://thefreestack.com/.well-known/ai-catalog.json'),
        'llms.txt should link to the machine-readable catalog'
      );
    });

    it('uses thefreestack.com canonical for allowlisted host while rejecting untrusted Host headers', async () => {
      const okRes = await fetch(`${baseUrl}/`, {
        headers: { 'X-Forwarded-Host': 'thefreestack.com' },
      });
      assert.equal(okRes.status, 200);
      assert.ok(
        (okRes.headers.get('cache-control') ?? '').includes('s-maxage=300'),
        'Public Home HTML should be edge-cacheable with s-maxage'
      );
      const okHtml = await okRes.text();
      assert.ok(okHtml.includes('<link rel="canonical" href="https://thefreestack.com/" />'));
      assert.ok(okHtml.includes('data-freestack-home-ssr="true"'));
      const h1Matches = okHtml.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) ?? [];
      assert.equal(h1Matches.length, 1, 'Expected exactly 1 <h1> in rendered Home HTML');
      assert.ok(h1Matches[0].includes('Find more.'));
      assert.ok(h1Matches[0].includes('Spend less.'));
      assert.ok(h1Matches[0].includes('Build anything.'));
      assert.ok(
        okHtml.includes('Discover verified free AI models, MCP servers, APIs'),
        'Expected visible hero LCP subtext in SSR HTML'
      );
      assert.ok(okHtml.includes('alt="FreeStack verified free developer directory logo"'));

      // Also verify direct HTTP Host header (since fetch() strips Host as a forbidden header)
      const http = await import('node:http');
      const rawHostHtml = await new Promise<string>((resolve, reject) => {
        const req = http.request(
          {
            hostname: '127.0.0.1',
            port,
            path: '/',
            method: 'GET',
            headers: { Host: 'thefreestack.com' },
          },
          (res) => {
            let body = '';
            res.setEncoding('utf8');
            res.on('data', (chunk) => {
              body += chunk;
            });
            res.on('end', () => resolve(body));
          }
        );
        req.on('error', reject);
        req.end();
      });
      assert.ok(
        rawHostHtml.includes('<link rel="canonical" href="https://thefreestack.com/" />')
      );

      const evilRes = await fetch(`${baseUrl}/`, {
        headers: { 'X-Forwarded-Host': 'evil-attacker.example.org' },
      });
      assert.equal(evilRes.status, 200);
      const evilHtml = await evilRes.text();
      assert.ok(!evilHtml.includes('evil-attacker.example.org'));
      assert.ok(
        evilHtml.includes('https://thefreestack.com/')
      );
    });

    it('301-redirects /index.html to the canonical homepage', async () => {
      const res = await fetch(`${baseUrl}/index.html`, { redirect: 'manual' });
      assert.equal(res.status, 301, '/index.html must not be served as an indexable duplicate');
      assert.equal(res.headers.get('location'), '/');
    });

    it('inlines the route data payload so the first client render has content', async () => {
      const headers = { 'X-Forwarded-Host': 'thefreestack.com' };
      const offerSlug = ALL_OFFERS[0].identity.slug;

      const offerRes = await fetch(`${baseUrl}/offer/${offerSlug}`, { headers });
      assert.equal(offerRes.status, 200);
      const offerHtml = await offerRes.text();
      const offerPayloadMatch = /<script type="application\/json" id="freestack-route-data">([\s\S]*?)<\/script>/.exec(
        offerHtml
      );
      assert.ok(offerPayloadMatch, 'Offer HTML must carry the inlined route data payload');
      const offerPayload = JSON.parse(offerPayloadMatch[1]) as {
        type: string;
        path: string;
        data: { offer: { identity: { slug: string } }; related: unknown[] };
      };
      assert.equal(offerPayload.type, 'offer-detail');
      assert.equal(offerPayload.path, `/offer/${offerSlug}`);
      assert.equal(offerPayload.data.offer.identity.slug, offerSlug);
      assert.ok(Array.isArray(offerPayload.data.related));

      // Payload must match the API response byte-for-byte so hydration cannot diverge.
      const apiRes = await fetch(`${baseUrl}/api/offers/${offerSlug}`, { headers });
      assert.equal(apiRes.status, 200);
      assert.deepEqual(offerPayload.data, await apiRes.json());

      const categoryRes = await fetch(`${baseUrl}/category/mcp`, { headers });
      assert.equal(categoryRes.status, 200);
      const categoryHtml = await categoryRes.text();
      const categoryPayloadMatch =
        /<script type="application\/json" id="freestack-route-data">([\s\S]*?)<\/script>/.exec(
          categoryHtml
        );
      assert.ok(categoryPayloadMatch, 'Category HTML must carry the inlined route data payload');
      const categoryPayload = JSON.parse(categoryPayloadMatch[1]) as {
        type: string;
        queryString: string;
        firstPageKey: string;
        data: { items: unknown[]; total: number };
      };
      assert.equal(categoryPayload.type, 'offers-list');
      assert.equal(categoryPayload.queryString, 'category=mcp&sort=relevance');
      assert.equal(
        categoryPayload.firstPageKey,
        'category=mcp&sort=relevance&limit=24&offset=0&facets=1'
      );
      assert.ok(categoryPayload.data.items.length > 0);

      const listApiRes = await fetch(
        `${baseUrl}/api/offers?${categoryPayload.firstPageKey}`,
        { headers }
      );
      assert.equal(listApiRes.status, 200);
      assert.deepEqual(categoryPayload.data, await listApiRes.json());

      // The payload must never be able to terminate its own script element.
      assert.ok(!offerPayloadMatch[1].includes('<'));
      assert.ok(!categoryPayloadMatch[1].includes('<'));

      // Filtered URLs fall back to fetching, so no payload is emitted for them.
      const filteredRes = await fetch(`${baseUrl}/category/mcp?sort=name_asc`, { headers });
      const filteredHtml = await filteredRes.text();
      assert.ok(!filteredHtml.includes('id="freestack-route-data"'));
    });

    it('includes lastmod on core and category sitemap entries but excludes noindex pages', async () => {
      const indexRes = await fetch(`${baseUrl}/sitemap.xml`, {
        headers: { 'X-Forwarded-Host': 'thefreestack.com' },
      });
      assert.equal(indexRes.status, 200);
      const indexXml = await indexRes.text();
      assert.ok(indexXml.includes('<sitemapindex'), 'GET /sitemap.xml must serve a sitemap index');
      assert.deepEqual(
        [...indexXml.matchAll(/<loc>https:\/\/thefreestack\.com\/sitemaps\/([a-z-]+)\.xml<\/loc>/g)].map((m) => m[1]),
        ['pages', 'offers-mcp', 'offers-apis', 'offers-rest'],
        'Sitemap index must list the four child sitemaps in order'
      );

      const sitemapRes = await fetch(`${baseUrl}/sitemaps/pages.xml`, {
        headers: { 'X-Forwarded-Host': 'thefreestack.com' },
      });
      assert.equal(sitemapRes.status, 200);
      const xml = await sitemapRes.text();
      const entries = xml.split('<url>').slice(1);
      const entryFor = (route: string) =>
        entries.find((e) => e.includes(`<loc>https://thefreestack.com${route}</loc>`));
      for (const route of ['/categories', '/category/ai-ml', '/about']) {
        const entry = entryFor(route);
        assert.ok(entry, `Sitemap should contain ${route}`);
      }
      // Full route-policy parity: every indexable static route is listed and
      // every noindex static route stays out of the sitemap.
      for (const [route, spec] of Object.entries(STATIC_ROUTES)) {
        const entry = entryFor(route);
        if (spec.noindex) {
          assert.ok(!entry, `Sitemap must not contain noindex route ${route}`);
        } else {
          assert.ok(entry, `Sitemap must contain indexable route ${route}`);
        }
      }
      // /about carries its traceable review date; static routes without their own
      // edit date omit lastmod instead of inheriting a catalog-wide date. (This
      // suite's sliced catalog contains no ai-ml offers, so that hub correctly
      // omits lastmod here; production uses the full catalog.)
      for (const route of ['/about']) {
        assert.match(
          entryFor(route) ?? '',
          /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/,
          `Sitemap entry for ${route} should carry lastmod`
        );
      }
      assert.ok(
        !(entryFor('/') ?? '').includes('<lastmod>'),
        'Home sitemap entry must omit fabricated lastmod'
      );
      for (const route of ['/design-system', '/search', '/saved']) {
        assert.ok(!entryFor(route), `Sitemap must not contain noindex route ${route}`);
      }
      const needsReviewOffer = ALL_OFFERS.find((o) => o.verification.status === 'needs_review');
      if (needsReviewOffer) {
        assert.ok(
          !xml.includes(`/offer/${needsReviewOffer.identity.slug}</loc>`),
          'Sitemap must exclude needs_review offers'
        );
        // ...and from every offers child (the partition must not leak it).
        for (const childId of ['offers-mcp', 'offers-apis', 'offers-rest']) {
          const childRes = await fetch(`${baseUrl}/sitemaps/${childId}.xml`, {
            headers: { 'X-Forwarded-Host': 'thefreestack.com' },
          });
          assert.equal(childRes.status, 200, `/sitemaps/${childId}.xml should serve`);
          const childXml = await childRes.text();
          assert.ok(childXml.includes('<urlset'), `/sitemaps/${childId}.xml must be a urlset`);
          assert.ok(
            !childXml.includes(`/offer/${needsReviewOffer.identity.slug}</loc>`),
            `/sitemaps/${childId}.xml must exclude needs_review offers`
          );
        }
      }
    });

    it('serves a valid ARD manifest that Lighthouse can accept', async () => {
      const headers = { 'X-Forwarded-Host': 'thefreestack.com' };
      const res = await fetch(`${baseUrl}/.well-known/ard.json`, { headers });
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('access-control-allow-origin'), '*');
      assert.match(res.headers.get('content-type') ?? '', /application\/json/);

      const manifest = (await res.json()) as {
        specVersion: string;
        entries: Array<Record<string, unknown>>;
      };
      assert.ok(Array.isArray(manifest.entries), 'ARD root must carry an entries array');
      assert.ok(manifest.entries.length > 0);

      // The URN grammar the ARD conformance suite enforces.
      const URN_RE =
        /^urn:air:[a-zA-Z0-9.-]+:(?:[a-zA-Z0-9.~!$&'()*+,;=@/-]|%[0-9a-fA-F]{2})+(?::(?:[a-zA-Z0-9.~!$&'()+,;=@/-]|%[0-9a-fA-F]{2})+)?$/;

      for (const entry of manifest.entries) {
        assert.match(String(entry.identifier), URN_RE);
        assert.equal(typeof entry.displayName, 'string');
        assert.ok(
          /^application\/[a-z0-9.+-]+$/.test(String(entry.type)),
          `type must be an application/* media type, got ${String(entry.type)}`
        );
        const hasUrl = typeof entry.url === 'string';
        const hasData = typeof entry.data === 'object' && entry.data !== null;
        assert.equal(hasUrl !== hasData, true, 'Entry must define exactly one of url or data');
        const queries = entry.representativeQueries;
        assert.ok(Array.isArray(queries), 'representativeQueries prevents the 0.9 partial score');
        assert.ok(queries.length >= 2 && queries.length <= 5);
        assert.ok(queries.every((q) => typeof q === 'string' && q.length > 0));
      }
      assert.ok(!('collections' in manifest), 'top-level collections is deprecated in ARD');
    });

    it('301-redirects trailing-slash duplicates to the canonical no-slash URL', async () => {
      for (const { from, to } of [
        { from: '/explore/', to: '/explore' },
        { from: `/offer/${ALL_OFFERS[0].identity.slug}/`, to: `/offer/${ALL_OFFERS[0].identity.slug}` },
        { from: '/category/mcp/', to: '/category/mcp' },
        { from: '/explore/?category=mcp', to: '/explore?category=mcp' },
      ]) {
        const res = await fetch(`${baseUrl}${from}`, { redirect: 'manual' });
        assert.equal(res.status, 301, `${from} must 301 to its canonical form`);
        assert.equal(res.headers.get('location'), to);
      }
    });

    it('serves a machine-readable AI catalog and an llms-full.txt', async () => {
      const headers = { 'X-Forwarded-Host': 'thefreestack.com' };
      const catalogRes = await fetch(`${baseUrl}/.well-known/ai-catalog.json`, { headers });
      assert.equal(catalogRes.status, 200);
      assert.match(catalogRes.headers.get('content-type') ?? '', /application\/json/);
      // ai-catalog.json is itself a valid ARD 1.0 manifest; custom payload in entry `data`.
      assert.equal(catalogRes.headers.get('access-control-allow-origin'), '*');
      const catalog = (await catalogRes.json()) as {
        specVersion: string;
        entries: Array<{
          identifier: string;
          data?: {
            name: string;
            description: string;
            sitemap: string;
            categories: Array<{ url: string; offers: number }>;
            collections: Array<{ slug: string }>;
          };
        }>;
      };
      assert.equal(catalog.specVersion, '1.0');
      assert.ok(!('collections' in catalog), 'ARD root must not carry top-level collections');
      const entryData = catalog.entries[0]?.data;
      assert.ok(entryData, 'AI catalog entry should carry the catalog payload in data');
      assert.equal(entryData.name, 'FreeStack');
      assert.ok(entryData.sitemap.endsWith('/sitemap.xml'));
      assert.ok(entryData.categories.length >= 11, 'AI catalog should enumerate all categories');
      assert.ok(entryData.categories.every((c) => c.url.startsWith('https://thefreestack.com/')));
      assert.ok(entryData.collections.length >= 12, 'AI catalog should enumerate curated collections');
      assert.ok(
        catalog.entries[0].identifier.startsWith('urn:air:'),
        'AI catalog entry identifier should be a domain-anchored URN'
      );

      // brand-facts.json mirrors site-facts.json descriptions + generated counts
      const brandRes = await fetch(`${baseUrl}/.well-known/brand-facts.json`, { headers });
      assert.equal(brandRes.status, 200);
      assert.equal(brandRes.headers.get('access-control-allow-origin'), '*');
      const brandFacts = (await brandRes.json()) as {
        description: string;
        longDescription: string;
        counts: { offers: number; verifiedOffers: number };
      };
      const siteFactsForBrand = JSON.parse(
        fs.readFileSync(path.join(ROOT_DIR, 'data', 'site-facts.json'), 'utf-8')
      ) as { brand: { shortDescription: string; longDescription: string } };
      assert.equal(brandFacts.description, siteFactsForBrand.brand.shortDescription);
      assert.equal(brandFacts.longDescription, siteFactsForBrand.brand.longDescription);
      assert.ok(brandFacts.counts.offers > 0, 'brand-facts should carry generated offer counts');

      const fullRes = await fetch(`${baseUrl}/llms-full.txt`, { headers });
      assert.equal(fullRes.status, 200);
      const fullTxt = await fullRes.text();
      assert.ok(fullTxt.includes('# FreeStack'));
      assert.ok(fullTxt.includes('https://thefreestack.com/category/mcp'));
      assert.ok(fullTxt.includes('https://thefreestack.com/sitemap.xml'));
    });

    it('sets X-Robots-Tag: noindex, nofollow on /api/* responses and serves /sitemap.xml', async () => {
      const apiRes = await fetch(`${baseUrl}/api/health`);
      assert.equal(apiRes.status, 200);
      assert.equal(apiRes.headers.get('x-robots-tag'), 'noindex, nofollow');

      const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`, {
        headers: { 'X-Forwarded-Host': 'thefreestack.com' },
      });
      assert.equal(sitemapRes.status, 200);
      const sitemapXml = await sitemapRes.text();
      assert.ok(sitemapXml.includes('<sitemapindex'), '/sitemap.xml must be a sitemap index');
      assert.ok(sitemapXml.includes('<loc>https://thefreestack.com/sitemaps/pages.xml</loc>'));

      const pagesXml = await (
        await fetch(`${baseUrl}/sitemaps/pages.xml`, {
          headers: { 'X-Forwarded-Host': 'thefreestack.com' },
        })
      ).text();
      assert.ok(pagesXml.includes('<urlset'));
      assert.ok(pagesXml.includes('https://thefreestack.com/'));
      assert.ok(pagesXml.includes('https://thefreestack.com/category/ai-ml'));
    });

    it('301-redirects /category/:slug/page/1 to the hub', async () => {
      const res = await fetch(`${baseUrl}/category/mcp/page/1`, { redirect: 'manual' });
      assert.equal(res.status, 301);
      assert.equal(res.headers.get('location'), '/category/mcp');
    });
  });

  describe('Crawlable category pagination', () => {
    let server: Server;
    let baseUrl: string;
    const headers = { 'X-Forwarded-Host': 'thefreestack.com' };

    before(async () => {
      const prevAppUrl = process.env.APP_URL;
      // Full catalog: category page depth depends on real per-category offer counts.
      process.env.APP_URL = 'https://thefreestack.com';
      const { app } = createApp({
        isProduction: true,
        offers: ALL_OFFERS,
        categories: CATEGORIES,
        sourceRegistry: SOURCE_REGISTRY,
        enableRateLimits: false,
      });
      if (prevAppUrl !== undefined) process.env.APP_URL = prevAppUrl;
      else delete process.env.APP_URL;

      await new Promise<void>((resolve) => {
        server = app.listen(0, '127.0.0.1', () => {
          const addr = server.address();
          if (addr && typeof addr === 'object') {
            baseUrl = `http://127.0.0.1:${addr.port}`;
          }
          resolve();
        });
      });
    });

    after(async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    });

    it('links page 1 to page 2 with rel=next and a self-canonical hub URL', async () => {
      const res = await fetch(`${baseUrl}/category/mcp`, { headers });
      assert.equal(res.status, 200);
      const html = await res.text();
      assert.ok(
        html.includes('<link rel="canonical" href="https://thefreestack.com/category/mcp" />')
      );
      assert.ok(
        html.includes('<link rel="next" href="https://thefreestack.com/category/mcp/page/2" />'),
        'Page 1 must advertise page 2 so crawlers can walk the sequence'
      );
      assert.ok(html.includes('href="/category/mcp/page/2"'), 'Page 2 must be a real anchor');
      assert.ok(html.includes('href="/category/mcp/page/97"'), 'Last page must be linked');
    });

    it('serves an indexable, self-canonical deep page with prev/next and its own offer window', async () => {
      const res = await fetch(`${baseUrl}/category/mcp/page/2`, { headers });
      assert.equal(res.status, 200);
      const html = await res.text();
      assert.ok(
        html.includes(
          '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />'
        )
      );
      assert.ok(
        html.includes('<link rel="canonical" href="https://thefreestack.com/category/mcp/page/2" />')
      );
      assert.ok(
        html.includes('<link rel="prev" href="https://thefreestack.com/category/mcp" />'),
        'Page 2 prev must be the hub (page 1 canonical)'
      );
      assert.ok(
        html.includes('<link rel="next" href="https://thefreestack.com/category/mcp/page/3" />')
      );

      const pageOffers = [...html.matchAll(/href="(\/offer\/[a-z0-9-]+)"/g)].map((m) => m[1]);
      const unique = new Set(pageOffers);
      assert.equal(
        unique.size,
        48,
        `Page 2 should link exactly ${48} distinct offers, got ${unique.size}`
      );
      assert.equal(pageOffers.length, unique.size, 'Page 2 must not repeat an offer');

      // The bootstrap payload must key the same offset the client page hook computes.
      const payloadMatch =
        /<script type="application\/json" id="freestack-route-data">([\s\S]*?)<\/script>/.exec(html);
      assert.ok(payloadMatch, 'Deep pages inline their own page payload');
      const payload = JSON.parse(payloadMatch[1]) as {
        type: string;
        queryString: string;
        firstPageKey: string;
        data: { items: Array<{ identity: { slug: string } }>; offset: number };
      };
      assert.equal(payload.type, 'offers-list');
      assert.equal(payload.queryString, 'category=mcp&sort=relevance');
      assert.equal(
        payload.firstPageKey,
        'category=mcp&sort=relevance&limit=48&offset=48&facets=1'
      );
      assert.equal(payload.data.offset, 48);
      assert.equal(payload.data.items.length, 48);
      assert.deepEqual(
        payload.data.items.map((o) => o.identity.slug),
        [...unique].map((href) => href.replace('/offer/', ''))
      );
    });

    it('lists every category page in the sitemap and 404s past the last page', async () => {
      const mcpCount = ALL_OFFERS.filter((o) => o.classification.category === 'mcp').length;
      const lastMcpPage = Math.ceil(mcpCount / 48);
      const beyondMcpPage = lastMcpPage + 1;

      const sitemapRes = await fetch(`${baseUrl}/sitemaps/pages.xml`, { headers });
      const xml = await sitemapRes.text();
      assert.ok(xml.includes('<loc>https://thefreestack.com/category/mcp/page/2</loc>'));
      assert.ok(xml.includes(`<loc>https://thefreestack.com/category/mcp/page/${lastMcpPage}</loc>`));
      assert.ok(!xml.includes('/category/mcp/page/1</loc>'), 'Page 1 duplicates the hub');
      assert.ok(!xml.includes(`/category/mcp/page/${beyondMcpPage}</loc>`), 'Sitemap must not invent pages');

      const lastRes = await fetch(`${baseUrl}/category/mcp/page/${lastMcpPage}`, { headers });
      assert.equal(lastRes.status, 200);
      const lastHtml = await lastRes.text();
      assert.ok(!lastHtml.includes('rel="next"'), 'The last page must not link forward');

      const beyondRes = await fetch(`${baseUrl}/category/mcp/page/${beyondMcpPage}`, { headers });
      assert.equal(beyondRes.status, 404);
      const beyondHtml = await beyondRes.text();
      assert.ok(beyondHtml.includes('noindex, follow'));
      assert.ok(!beyondHtml.includes('<link rel="canonical"'));
    });

    it('partitions verified offers across sitemap index children, freshest first, with honest child lastmods', async () => {
      const indexRes = await fetch(`${baseUrl}/sitemap.xml`, { headers });
      assert.equal(indexRes.status, 200);
      const indexXml = await indexRes.text();
      const indexEntries = [
        ...indexXml.matchAll(/<sitemap><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?<\/sitemap>/g),
      ].map((m) => ({ loc: m[1], lastmod: m[2] as string | undefined }));
      assert.deepEqual(
        indexEntries.map((e) => e.loc),
        [
          'https://thefreestack.com/sitemaps/pages.xml',
          'https://thefreestack.com/sitemaps/offers-mcp.xml',
          'https://thefreestack.com/sitemaps/offers-apis.xml',
          'https://thefreestack.com/sitemaps/offers-rest.xml',
        ],
        'Sitemap index must list pages, offers-mcp, offers-apis, offers-rest in order'
      );

      const parseEntries = (xml: string) =>
        [...xml.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?<\/url>/g)].map((m) => ({
          loc: m[1],
          lastmod: m[2] as string | undefined,
        }));

      const childXml = new Map<string, string>();
      for (const childId of ['pages', 'offers-mcp', 'offers-apis', 'offers-rest']) {
        const res = await fetch(`${baseUrl}/sitemaps/${childId}.xml`, { headers });
        assert.equal(res.status, 200, `/sitemaps/${childId}.xml should serve`);
        childXml.set(childId, await res.text());
      }

      // Index <lastmod> must equal the newest real date inside each child.
      for (const entry of indexEntries) {
        const childId = entry.loc.split('/sitemaps/')[1].replace(/\.xml$/, '');
        const childDates = parseEntries(childXml.get(childId) ?? '')
          .map((e) => e.lastmod)
          .filter((d): d is string => Boolean(d))
          .sort();
        const newest = childDates[childDates.length - 1];
        if (newest) {
          assert.equal(entry.lastmod, newest, `Index lastmod for ${childId} must be its newest entry date`);
        }
      }

      // Offers children partition exactly the verified offer URL set.
      const slugCategory = new Map(ALL_OFFERS.map((o) => [o.identity.slug, o.classification.category]));
      const expectedVerified = new Set(
        ALL_OFFERS.filter(
          (o) => o.verification.status === 'verified' && /^[a-z0-9-]+$/.test(o.identity.slug)
        ).map((o) => o.identity.slug)
      );
      const seen = new Set<string>();
      let totalOfferEntries = 0;
      for (const childId of ['offers-mcp', 'offers-apis', 'offers-rest']) {
        const entries = parseEntries(childXml.get(childId) ?? '');
        for (const entry of entries) {
          const slug = /\/offer\/([a-z0-9-]+)$/.exec(entry.loc)?.[1];
          assert.ok(slug, `${childId} entry must be an offer URL: ${entry.loc}`);
          assert.ok(!seen.has(slug), `Offer ${slug} appears in two sitemap children`);
          seen.add(slug);
          totalOfferEntries += 1;
          const category = slugCategory.get(slug);
          if (childId === 'offers-mcp') {
            assert.equal(category, 'mcp', `offers-mcp must only contain mcp offers (${slug})`);
          } else if (childId === 'offers-apis') {
            assert.equal(category, 'apis-integrations', `offers-apis must only contain apis-integrations offers (${slug})`);
          } else {
            assert.ok(
              category !== 'mcp' && category !== 'apis-integrations',
              `offers-rest must not contain mcp/apis offers (${slug})`
            );
          }
        }
        // Freshest first: dated entries must be in non-increasing date order.
        const dates = entries.map((e) => e.lastmod).filter((d): d is string => Boolean(d));
        for (let i = 1; i < dates.length; i += 1) {
          assert.ok(dates[i - 1] >= dates[i], `${childId} must be sorted freshest-first (${dates[i - 1]} before ${dates[i]})`);
        }
      }
      assert.equal(totalOfferEntries, expectedVerified.size, 'Offers children must cover every verified offer exactly once');
      assert.deepEqual([...seen].sort(), [...expectedVerified].sort(), 'Offers children must partition the verified set');
    });

    it('covers every offer in a category across its page window, once', async () => {
      // Small category (3 pages) keeps the walk fast while still proving the windows
      // are contiguous, non-overlapping, and complete.
      const targetSlug = 'databases-backend';
      const categoryOffers = ALL_OFFERS.filter((o) => o.classification.category === targetSlug);
      assert.ok(categoryOffers.length > 48, 'Fixture must span more than one page');
      const seen = new Set<string>();
      const totalPages = Math.ceil(categoryOffers.length / 48);
      for (let page = 1; page <= totalPages; page += 1) {
        const res = await fetch(
          `${baseUrl}${
            page === 1
              ? `/category/${targetSlug}`
              : `/category/${targetSlug}/page/${page}`
          }`,
          { headers }
        );
        assert.equal(res.status, 200);
        const html = await res.text();
        for (const match of html.matchAll(/href="\/offer\/([a-z0-9-]+)"/g)) {
          assert.ok(!seen.has(match[1]), `Offer ${match[1]} linked from two pages`);
          seen.add(match[1]);
        }
      }
      for (const offer of categoryOffers) {
        assert.ok(seen.has(offer.identity.slug), `Offer ${offer.identity.slug} is not crawl-linked`);
      }
    });

    it('serves indexable curated SEO collections with FAQPage schema, zero-CLS bootstrap, tag filtering, and thefreestack.com host support', async () => {
      const ioHeaders = { 'X-Forwarded-Host': 'thefreestack.com' };

      // Verify /collections index and every curated collection route
      const indexRes = await fetch(`${baseUrl}/collections`, { headers: ioHeaders });
      assert.equal(indexRes.status, 200);
      const indexHtml = await indexRes.text();
      assert.ok(indexHtml.includes('<link rel="canonical" href="https://thefreestack.com/collections" />'));
      assert.ok(indexHtml.includes('ItemList'));

      for (const col of SEO_COLLECTIONS) {
        const meta = resolveRouteMeta(
          `/collections/${col.slug}`,
          false,
          'https://thefreestack.com',
          offerBySlug,
          categoryBySlug,
          ALL_OFFERS
        );
        assert.equal(meta.status, 200, `Expected 200 for /collections/${col.slug}`);
        assert.equal(
          meta.robots,
          'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
        );
        assert.ok(
          meta.title.length >= 30 && meta.title.length <= 60,
          `Collection title for ${col.slug} must be 30..60 chars, got ${meta.title.length}: "${meta.title}"`
        );
        assert.ok(
          meta.description.length >= 120 && meta.description.length <= 160,
          `Collection description for ${col.slug} must be 120..160 chars, got ${meta.description.length}`
        );
        const jsonLd = JSON.stringify(meta.jsonLd);
        assert.ok(jsonLd.includes('CollectionPage'), `Missing CollectionPage JSON-LD for ${col.slug}`);
        assert.ok(jsonLd.includes('BreadcrumbList'), `Missing BreadcrumbList JSON-LD for ${col.slug}`);
        assert.ok(jsonLd.includes('FAQPage'), `Missing FAQPage JSON-LD for ${col.slug}`);

        const snap = buildRouteSsrSnapshot({
          pathname: `/collections/${col.slug}`,
          categories: CATEGORIES,
          offers: ALL_OFFERS,
          offerBySlug,
          categoryBySlug,
        });
        const h1Matches = snap.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) ?? [];
        assert.equal(h1Matches.length, 1, `Expected 1 H1 for /collections/${col.slug}`);
        assert.ok(stripHtmlToWords(snap).length >= 300, `Expected >=300 words for /collections/${col.slug}`);
      }

      // Live HTTP test for a tag-filtered collection with inlined bootstrap payload
      const noKeyRes = await fetch(`${baseUrl}/collections/no-api-key-apis`, { headers: ioHeaders });
      assert.equal(noKeyRes.status, 200);
      const noKeyHtml = await noKeyRes.text();
      assert.ok(
        noKeyHtml.includes('<link rel="canonical" href="https://thefreestack.com/collections/no-api-key-apis" />')
      );
      const payloadMatch =
        /<script type="application\/json" id="freestack-route-data">([\s\S]*?)<\/script>/.exec(noKeyHtml);
      assert.ok(payloadMatch, 'Curated collection must inline zero-CLS route bootstrap data');
      const payload = JSON.parse(payloadMatch[1]) as {
        type: string;
        firstPageKey: string;
        data: { items: unknown[]; total: number };
      };
      assert.equal(payload.type, 'offers-list');
      assert.ok(payload.data.total >= 1000, `Expected 1000+ no-api-key APIs, got ${payload.data.total}`);

      // Verify /api/offers matches bootstrap byte-for-byte
      const apiRes = await fetch(`${baseUrl}/api/offers?${payload.firstPageKey}`, { headers: ioHeaders });
      assert.equal(apiRes.status, 200);
      assert.deepEqual(payload.data, await apiRes.json());

      // Verify sitemap, llms.txt, and ai-catalog.json include curated collections on thefreestack.com
      const [sitemapRes, llmsRes, aiCatalogRes] = await Promise.all([
        fetch(`${baseUrl}/sitemaps/pages.xml`, { headers: ioHeaders }),
        fetch(`${baseUrl}/llms.txt`, { headers: ioHeaders }),
        fetch(`${baseUrl}/.well-known/ai-catalog.json`, { headers: ioHeaders }),
      ]);
      const sitemapXml = await sitemapRes.text();
      assert.ok(sitemapXml.includes('<loc>https://thefreestack.com/collections</loc>'));
      assert.ok(sitemapXml.includes('<loc>https://thefreestack.com/collections/no-credit-card</loc>'));
      assert.ok(sitemapXml.includes('<loc>https://thefreestack.com/collections/free-llm-apis</loc>'));

      const llmsTxt = await llmsRes.text();
      assert.ok(llmsTxt.includes('https://thefreestack.com/collections/no-api-key-apis'));

      const aiCatalog = (await aiCatalogRes.json()) as {
        entries: Array<{
          data?: {
            counts: { collections: number };
            collections: Array<{ slug: string; url: string; offers: number }>;
          };
        }>;
      };
      const catalogData = aiCatalog.entries[0]?.data;
      assert.ok(catalogData, 'ai-catalog entry data should be present');
      assert.equal(catalogData.counts.collections, SEO_COLLECTIONS.length);
      assert.ok(catalogData.collections.every((c) => c.url.startsWith('https://thefreestack.com/collections/')));

      // Verify FAQPage structured data is emitted on Home, Category, and Offer routes
      const homeMeta = resolveRouteMeta('/', false, 'https://thefreestack.com', offerBySlug, categoryBySlug, ALL_OFFERS);
      assert.ok(JSON.stringify(homeMeta.jsonLd).includes('FAQPage'), 'Home must include FAQPage JSON-LD');
      const verifiedOffer =
        ALL_OFFERS.find((o) => o.verification.status === 'verified') ?? ALL_OFFERS[0];
      const offerMeta = resolveRouteMeta(
        `/offer/${verifiedOffer.identity.slug}`,
        false,
        'https://thefreestack.com',
        offerBySlug,
        categoryBySlug,
        ALL_OFFERS
      );
      assert.ok(JSON.stringify(offerMeta.jsonLd).includes('FAQPage'), 'Offer must include FAQPage JSON-LD');
      const offerLd = JSON.stringify(offerMeta.jsonLd);
      assert.ok(offerLd.includes('WebPage'), 'Verified offer JSON-LD must be a WebPage about the listing');
      assert.ok(
        !offerLd.includes('SoftwareApplication'),
        'Third-party offers must not be marked up as SoftwareApplication'
      );
    });

    it('resolves canonical URLs, robots.txt, sitemap.xml, and llms.txt to https://thefreestack.com for the apex host', async () => {
      for (const host of ['thefreestack.com']) {
        const headers = { 'X-Forwarded-Host': host };
        const [homeRes, robotsRes, sitemapRes, llmsRes] = await Promise.all([
          fetch(`${baseUrl}/`, { headers }),
          fetch(`${baseUrl}/robots.txt`, { headers }),
          fetch(`${baseUrl}/sitemap.xml`, { headers }),
          fetch(`${baseUrl}/llms.txt`, { headers }),
        ]);
        assert.equal(homeRes.status, 200);
        const homeHtml = await homeRes.text();
        assert.ok(
          homeHtml.includes('<link rel="canonical" href="https://thefreestack.com/" />'),
          `Expected canonical https://thefreestack.com/ for ${host}`
        );
        assert.ok(
          (await robotsRes.text()).includes('Sitemap: https://thefreestack.com/sitemap.xml'),
          `Expected robots.txt sitemap for ${host}`
        );
        assert.ok(
          (await sitemapRes.text()).includes('<loc>https://thefreestack.com/sitemaps/pages.xml</loc>'),
          `Expected sitemap index pages child for ${host}`
        );
        assert.ok(
          (await llmsRes.text()).includes('https://thefreestack.com/category/ai-ml'),
          `Expected llms.txt URL for ${host}`
        );
      }
    });

    it('301-redirects www and every legacy production host to the apex canonical origin, preserving path and query', async () => {
      for (const host of [
        'www.thefreestack.com',
        'freestack.ai.studio',
        'www.freestack.ai.studio',
        'freestack.io',
        'www.freestack.io',
        'freestack.dev',
        'www.freestack.dev',
        'thefreestack.dev',
        'www.thefreestack.dev',
      ]) {
        const res = await fetch(`${baseUrl}/category/mcp/page/2?sort=name`, {
          headers: { 'X-Forwarded-Host': host },
          redirect: 'manual',
        });
        assert.equal(res.status, 301, `${host} must 301 to the apex, not serve a duplicate 200`);
        assert.equal(
          res.headers.get('location'),
          'https://thefreestack.com/category/mcp/page/2?sort=name',
          `${host} redirect must preserve path and query string`
        );
      }
    });

    it('emits exactly one valid JSON-LD block on /explore and /categories with canonical https://thefreestack.com URLs', async () => {
      const headers = { 'X-Forwarded-Host': 'thefreestack.com' };
      for (const route of ['/explore', '/categories'] as const) {
        const res = await fetch(`${baseUrl}${route}`, { headers });
        assert.equal(res.status, 200, `${route} should return 200`);
        const html = await res.text();
        assert.ok(
          html.includes(`<link rel="canonical" href="https://thefreestack.com${route}" />`),
          `${route} missing canonical`
        );
        const ldMatches = [
          ...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi),
        ];
        assert.equal(ldMatches.length, 1, `${route} must emit exactly 1 application/ld+json block`);
        const parsed = JSON.parse(ldMatches[0][1]) as {
          '@context': string;
          '@graph': Array<Record<string, unknown>>;
        };
        assert.equal(parsed['@context'], 'https://schema.org');
        const types = parsed['@graph'].map((n) => n['@type']);
        assert.ok(types.includes('CollectionPage'), `${route} JSON-LD missing CollectionPage`);
        assert.ok(types.includes('ItemList'), `${route} JSON-LD missing ItemList`);
        assert.ok(types.includes('BreadcrumbList'), `${route} JSON-LD missing BreadcrumbList`);
        const collectionNode = parsed['@graph'].find((n) => n['@type'] === 'CollectionPage');
        assert.equal(collectionNode?.url, `https://thefreestack.com${route}`);
        const itemListNode = parsed['@graph'].find((n) => n['@type'] === 'ItemList') as
          | { itemListElement?: Array<{ item: string }> }
          | undefined;
        assert.equal(itemListNode?.itemListElement?.length, CATEGORIES.length);
        assert.ok(
          itemListNode?.itemListElement?.every((item) =>
            item.item.startsWith('https://thefreestack.com/category/')
          )
        );
      }
    });

    it('attaches X-Robots-Tag: noindex, follow only on 404 responses in Cloudflare Pages middleware while preserving existing headers', async () => {
      const okResponse = new Response('<html>ok</html>', {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Frame-Options': 'DENY',
          'Content-Security-Policy': "default-src 'self';script-src 'self'",
        },
      });
      const handledOk = await pages404Middleware({ next: async () => okResponse });
      assert.equal(handledOk.status, 200);
      assert.equal(handledOk.headers.get('X-Robots-Tag'), null);
      assert.ok(
        (handledOk.headers.get('Vary') || '').includes('Accept'),
        'HTML responses must carry Vary: Accept for Markdown negotiation'
      );
      assert.equal(await handledOk.text(), '<html>ok</html>');

      const notFoundResponse = new Response('<html>404</html>', {
        status: 404,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Frame-Options': 'DENY',
          'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
          'Content-Security-Policy': "default-src 'self';script-src 'self'",
        },
      });
      const handled404 = await pages404Middleware({ next: async () => notFoundResponse });
      assert.equal(handled404.status, 404);
      assert.equal(handled404.headers.get('X-Robots-Tag'), 'noindex, follow');
      assert.equal(handled404.headers.get('X-Frame-Options'), 'DENY');
      assert.equal(
        handled404.headers.get('Strict-Transport-Security'),
        'max-age=31536000; includeSubDomains; preload'
      );
      assert.equal(
        handled404.headers.get('Content-Security-Policy'),
        "default-src 'self';script-src 'self'"
      );
      assert.equal(await handled404.text(), '<html>404</html>');

      const queryResponse = new Response('<html>filtered</html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Frame-Options': 'DENY' },
      });
      const handledQuery = await pages404Middleware({
        next: async () => queryResponse,
        request: new Request('https://thefreestack.com/explore?category=mcp'),
      });
      assert.equal(handledQuery.status, 200);
      assert.equal(
        handledQuery.headers.get('X-Robots-Tag'),
        'noindex, follow',
        'Query-string HTML variants must be noindexed on Pages (Express parity)'
      );
      assert.equal(await handledQuery.text(), '<html>filtered</html>');

      // /compare query-parameter variants must always emit X-Robots-Tag: noindex, follow,
      // even if an upstream response already carried an X-Robots-Tag header.
      for (const param of ['a=supabase', 'b=neon', 'c=turso', 'q=postgres']) {
        const handledCompare = await pages404Middleware({
          next: async () =>
            new Response('<html>compare</html>', {
              status: 200,
              headers: {
                'Content-Type': 'text/html; charset=utf-8',
                'X-Robots-Tag': 'index, follow',
              },
            }),
          request: new Request(`https://thefreestack.com/compare?${param}`),
        });
        assert.equal(handledCompare.status, 200);
        assert.equal(
          handledCompare.headers.get('X-Robots-Tag'),
          'noindex, follow',
          `/compare?${param} must emit X-Robots-Tag: noindex, follow on Pages`
        );
      }

      // Single-origin consolidation: www/legacy hosts 301 to the apex before
      // the downstream handler runs, preserving path + query string.
      for (const legacyHost of [
        'www.thefreestack.com',
        'freestack.ai.studio',
        'freestack.io',
        'freestack.dev',
        'thefreestack.dev',
        'www.thefreestack.dev',
        'freestack.pages.dev',
      ]) {
        const handledLegacy = await pages404Middleware({
          next: async () => new Response('<html>must not run</html>', { status: 200 }),
          request: new Request(`https://${legacyHost}/category/mcp/page/2?sort=name`),
        });
        assert.equal(handledLegacy.status, 301, `${legacyHost} must 301 to the apex on Pages`);
        assert.equal(
          handledLegacy.headers.get('location'),
          'https://thefreestack.com/category/mcp/page/2?sort=name',
          `${legacyHost} redirect must preserve path and query string`
        );
      }
    });

    it('negotiates Markdown for agents in Pages middleware while HTML stays default', async () => {
      const sampleHtml = [
        '<html><head>',
        '<title>Example Tool — Free Limits | FreeStack</title>',
        '<meta name="description" content="Example free tier with cited limits." />',
        '<meta property="og:image" content="https://thefreestack.com/og-image.png" />',
        '<script type="application/ld+json">{"@type":"WebPage","url":"https://thefreestack.com/offer/example"}</script>',
        '</head><body>',
        '<header><nav>Navigation junk</nav></header>',
        '<main><h1>Example Tool</h1><p>Free tier with <a href="/offer/example">details</a> and <strong>limits</strong>.</p>',
        '<ul><li>One</li><li>Two</li></ul>',
        '<script>trackEverything()</script>',
        '</main><footer>Footer junk</footer></body></html>',
      ].join('');
      const run = (accept: string) =>
        pages404Middleware({
          request: new Request('https://thefreestack.com/offer/example', {
            headers: { Accept: accept },
          }),
          next: async () =>
            new Response(sampleHtml, {
              status: 200,
              headers: {
                'Content-Type': 'text/html; charset=utf-8',
                'Content-Security-Policy': "default-src 'self'",
              },
            }),
        });

      const markdownRes = await run('text/markdown');
      assert.equal(markdownRes.status, 200);
      assert.match(markdownRes.headers.get('content-type') || '', /^text\/markdown/);
      assert.ok((markdownRes.headers.get('Vary') || '').includes('Accept'));
      assert.ok(
        (markdownRes.headers.get('Link') || '').includes('rel="api-catalog"'),
        'Markdown responses must carry discovery Link headers'
      );
      assert.equal(markdownRes.headers.get('Content-Security-Policy'), "default-src 'self'");
      const markdown = await markdownRes.text();
      assert.ok(markdown.startsWith('---'), 'Markdown response should carry YAML frontmatter');
      assert.ok(markdown.includes('# Example Tool'));
      assert.ok(markdown.includes('[details](https://thefreestack.com/offer/example)'));
      assert.ok(markdown.includes('```json'), 'JSON-LD should be preserved as a fenced block');
      assert.ok(!markdown.includes('Navigation junk'));
      assert.ok(!markdown.includes('trackEverything'));

      const htmlRes = await run('text/html');
      assert.match(htmlRes.headers.get('content-type') || '', /text\/html/);
      assert.ok(
        (htmlRes.headers.get('Link') || '').includes('rel="api-catalog"'),
        'HTML responses must carry discovery Link headers'
      );
      assert.ok((await htmlRes.text()).includes('<h1>Example Tool</h1>'));

      const refusedRes = await run('text/markdown;q=0');
      assert.match(refusedRes.headers.get('content-type') || '', /text\/html/);
    });

    it('publishes RFC 9727 API catalog, OpenAPI description, and auth.md agent discovery', async () => {
      const catalogRes = await fetch(`${baseUrl}/.well-known/api-catalog`, {
        headers: { 'X-Forwarded-Host': 'thefreestack.com' },
      });
      assert.equal(catalogRes.status, 200);
      assert.match(catalogRes.headers.get('content-type') || '', /application\/linkset\+json/);
      const catalog = (await catalogRes.json()) as {
        linkset: Array<Record<string, unknown>>;
      };
      assert.ok(Array.isArray(catalog.linkset) && catalog.linkset.length >= 3);
      const rels = (entry: Record<string, unknown>, key: string): string[] =>
        Array.isArray(entry[key])
          ? (entry[key] as Array<string | { href?: unknown }>)
              .map((v) => (typeof v === 'string' ? v : typeof v?.href === 'string' ? v.href : ''))
              .filter(Boolean)
          : [];
      const datasetEntry = catalog.linkset.find(
        (e) => typeof e.anchor === 'string' && e.anchor.endsWith('/_data/catalog-index.json')
      );
      assert.ok(datasetEntry, 'API catalog must anchor the catalog dataset');
      assert.ok(rels(datasetEntry, 'service-desc').some((u) => u.endsWith('/.well-known/openapi.json')));
      assert.ok(rels(datasetEntry, 'service-doc').some((u) => u.endsWith('/llms.txt')));
      assert.ok(rels(datasetEntry, 'status').some((u) => u.endsWith('/api/health')));
      assert.ok(
        catalog.linkset.some(
          (e) => typeof e.anchor === 'string' && e.anchor.includes('.search.ai.cloudflare.com/mcp')
        )
      );

      const openApiRes = await fetch(`${baseUrl}/.well-known/openapi.json`, {
        headers: { 'X-Forwarded-Host': 'thefreestack.com' },
      });
      assert.equal(openApiRes.status, 200);
      const openApi = (await openApiRes.json()) as { paths?: Record<string, unknown> };
      assert.ok(openApi.paths?.['/_data/catalog-index.json'], 'OpenAPI must describe the catalog dataset');
      assert.ok(openApi.paths?.['/api/health'], 'OpenAPI must describe the health endpoint');

      const prmRes = await fetch(`${baseUrl}/.well-known/oauth-protected-resource`, {
        headers: { 'X-Forwarded-Host': 'thefreestack.com' },
      });
      assert.equal(prmRes.status, 200);
      const prm = (await prmRes.json()) as {
        resource?: string;
        authorization_servers?: string[];
        scopes_supported?: string[];
        bearer_methods_supported?: string[];
      };
      assert.equal(prm.resource, 'https://thefreestack.com/');
      assert.deepEqual(prm.authorization_servers, []);
      assert.deepEqual(prm.scopes_supported, []);
      assert.deepEqual(prm.bearer_methods_supported, []);

      const authRes = await fetch(`${baseUrl}/auth.md`, {
        headers: { 'X-Forwarded-Host': 'thefreestack.com' },
      });
      assert.equal(authRes.status, 200);
      assert.match(authRes.headers.get('content-type') || '', /text\/markdown/);
      const authMd = await authRes.text();
      assert.ok(authMd.startsWith('# auth.md'), 'auth.md must open with an H1 containing auth.md');
      assert.ok(authMd.includes('"identity_types_supported": ["anonymous"]'));
      assert.ok(authMd.includes('Registration: none'));
      assert.ok(authMd.includes('## Registration'), 'auth.md must have an explicit Registration section');
      assert.ok(authMd.includes('## Supported methods'));
    });

    it('publishes an MCP Server Card and an Agent Skills discovery index with a matching digest', async () => {
      const cardRes = await fetch(`${baseUrl}/.well-known/mcp/server-card.json`, {
        headers: { 'X-Forwarded-Host': 'thefreestack.com' },
      });
      assert.equal(cardRes.status, 200);
      assert.match(cardRes.headers.get('content-type') || '', /application\/mcp-server-card\+json/);
      const card = (await cardRes.json()) as {
        $schema?: string;
        name?: string;
        version?: string;
        description?: string;
        remotes?: Array<{ type?: string; url?: string }>;
      };
      assert.equal(
        card.$schema,
        'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json'
      );
      assert.equal((card.name || '').split('/').length, 2, 'name must be reverse-DNS with exactly one /');
      assert.ok(card.version);
      assert.ok((card.description || '').length <= 100, 'description must be at most 100 characters');
      assert.equal(card.remotes?.[0]?.type, 'streamable-http');
      assert.ok(card.remotes?.[0]?.url?.includes('.search.ai.cloudflare.com/mcp'));

      const skillsRes = await fetch(`${baseUrl}/.well-known/agent-skills/index.json`, {
        headers: { 'X-Forwarded-Host': 'thefreestack.com' },
      });
      assert.equal(skillsRes.status, 200);
      const index = (await skillsRes.json()) as {
        $schema?: string;
        skills?: Array<{ name?: string; type?: string; url?: string; digest?: string; description?: string }>;
      };
      assert.equal(index.$schema, 'https://schemas.agentskills.io/discovery/0.2.0/schema.json');
      const entry = index.skills?.[0];
      assert.ok(entry, 'skills index must include the catalog-search skill');
      assert.equal(entry.name, 'freestack-catalog-search');
      assert.equal(entry.type, 'skill-md');
      assert.ok(entry.description);
      assert.ok(entry.url?.endsWith('/.well-known/agent-skills/freestack-catalog-search/SKILL.md'));

      // The digest must match the exact artifact bytes on disk.
      const artifact = fs.readFileSync(
        path.join(
          ROOT_DIR,
          'public',
          '.well-known',
          'agent-skills',
          'freestack-catalog-search',
          'SKILL.md'
        )
      );
      const expectedDigest = `sha256:${crypto.createHash('sha256').update(artifact).digest('hex')}`;
      assert.equal(entry.digest, expectedDigest);

      const catalogRes = await fetch(`${baseUrl}/.well-known/ai-catalog.json`, {
        headers: { 'X-Forwarded-Host': 'thefreestack.com' },
      });
      const catalog = (await catalogRes.json()) as {
        entries?: Array<{ type?: string; url?: string }>;
      };
      assert.ok(
        catalog.entries?.some(
          (e) =>
            e.type === 'application/mcp-server-card+json' &&
            e.url?.endsWith('/.well-known/mcp/server-card.json')
        ),
        'ai-catalog must list the MCP Server Card entry'
      );
    });

    it('marks non-verified offers noindex without FAQ schema assertions', () => {
      const needsReviewOffer = ALL_OFFERS.find((o) => o.verification.status === 'needs_review');
      assert.ok(needsReviewOffer, 'Catalog should contain a needs_review sample');
      const meta = resolveRouteMeta(
        `/offer/${needsReviewOffer.identity.slug}`,
        false,
        'https://thefreestack.com',
        offerBySlug,
        categoryBySlug,
        ALL_OFFERS
      );
      assert.equal(meta.robots, 'noindex, follow');
      const jsonLd = JSON.stringify(meta.jsonLd);
      assert.ok(!jsonLd.includes('FAQPage'), 'Unverified offers must not assert FAQ schema');
      assert.ok(!jsonLd.includes('SoftwareApplication'), 'Offers must not use SoftwareApplication');
      assert.ok(jsonLd.includes('WebPage'), 'Offer JSON-LD should describe the review WebPage');
    });

    it('ships <=100KB OG image, full favicon/manifest suite, site-facts.json parity, expanded AI crawlers, and /learning /students /about JSON-LD', async () => {
      const publicDir = path.join(ROOT_DIR, 'public');
      const ogStats = fs.statSync(path.join(publicDir, 'og-image.png'));
      assert.ok(
        ogStats.size > 0 && ogStats.size <= 100 * 1024,
        `og-image.png must be <= 100 KB, got ${ogStats.size} bytes`
      );

      for (const asset of [
        'favicon.ico',
        'favicon.svg',
        'favicon-32x32.png',
        'favicon-48x48.png',
        'apple-touch-icon.png',
        'icon-192.png',
        'icon-512.png',
        'manifest.webmanifest',
      ]) {
        const assetPath = path.join(publicDir, asset);
        assert.ok(fs.existsSync(assetPath), `Missing required public asset: ${asset}`);
        assert.ok(fs.statSync(assetPath).size > 0, `Empty public asset: ${asset}`);
      }

      const manifest = JSON.parse(
        fs.readFileSync(path.join(publicDir, 'manifest.webmanifest'), 'utf-8')
      ) as { name?: string; icons?: Array<{ src: string; sizes: string }> };
      assert.ok(manifest.name?.includes('FreeStack'));
      assert.ok(manifest.icons?.some((i) => i.src === '/icon-192.png' && i.sizes === '192x192'));
      assert.ok(manifest.icons?.some((i) => i.src === '/icon-512.png' && i.sizes === '512x512'));

      const siteFacts = JSON.parse(
        fs.readFileSync(path.join(ROOT_DIR, 'data', 'site-facts.json'), 'utf-8')
      ) as { catalogMetrics: { totalOffers: number }; brand: { domain: string } };
      assert.equal(siteFacts.brand.domain, 'thefreestack.com');
      assert.equal(siteFacts.catalogMetrics.totalOffers, ALL_OFFERS.length);

      // Canonical descriptions: site-facts.json is the single source, consumed
      // verbatim by package.json, the Organization JSON-LD, and Home FAQ #1.
      const brandTyped = siteFacts.brand as unknown as {
        shortDescription: string;
        longDescription: string;
      };
      assert.ok(brandTyped.shortDescription.length > 80, 'shortDescription should be populated');
      assert.ok(brandTyped.longDescription.length > 300, 'longDescription should be populated');
      const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf-8')) as {
        description: string;
      };
      assert.equal(pkg.description, brandTyped.shortDescription);
      assert.equal(HOME_FAQ_ITEMS[0].answer, brandTyped.shortDescription);
      const homeMeta = resolveRouteMeta('/', false, 'https://thefreestack.com', offerBySlug, categoryBySlug, ALL_OFFERS);
      const orgNode = (
        homeMeta.jsonLd as { '@graph': Array<Record<string, unknown>> }
      )['@graph'].find((n) => n['@type'] === 'Organization');
      assert.equal(orgNode?.description, brandTyped.shortDescription);

      const headers = { 'X-Forwarded-Host': 'thefreestack.com' };
      const robotsTxt = await (await fetch(`${baseUrl}/robots.txt`, { headers })).text();
      for (const bot of ['Googlebot', 'Bingbot', 'Applebot', 'Claude-SearchBot', 'Claude-User']) {
        assert.ok(
          robotsTxt.includes(`User-agent: ${bot}`),
          `robots.txt missing explicit User-agent block for ${bot}`
        );
      }

      for (const route of ['/learning', '/students'] as const) {
        const html = await (await fetch(`${baseUrl}${route}`, { headers })).text();
        const ldMatches = [
          ...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi),
        ];
        assert.equal(ldMatches.length, 1, `${route} must emit 1 JSON-LD block`);
        const parsed = JSON.parse(ldMatches[0][1]) as { '@graph': Array<Record<string, unknown>> };
        const types = parsed['@graph'].map((n) => n['@type']);
        assert.ok(types.includes('CollectionPage'), `${route} missing CollectionPage`);
        assert.ok(types.includes('BreadcrumbList'), `${route} missing BreadcrumbList`);
      }

      const aboutHtml = await (await fetch(`${baseUrl}/about`, { headers })).text();
      assert.ok(aboutHtml.includes('"@type":"AboutPage"'), '/about should emit AboutPage JSON-LD');
    });

    it('serves <=100KB category-tailored OG preview cards with secure_url and image/png meta for category and offer pages', async () => {
      const publicDir = path.join(ROOT_DIR, 'public');
      for (const cat of CATEGORIES) {
        const catOgPath = path.join(publicDir, 'og', 'category', `${cat.slug}.png`);
        assert.ok(fs.existsSync(catOgPath), `Missing category OG preview card: ${cat.slug}.png`);
        const stats = fs.statSync(catOgPath);
        assert.ok(
          stats.size > 0 && stats.size <= 100 * 1024,
          `Category OG image ${cat.slug}.png must be <= 100 KB, got ${stats.size} bytes`
        );
      }

      const headers = { 'X-Forwarded-Host': 'thefreestack.com' };
      const offerHtml = await (
        await fetch(`${baseUrl}/offer/google-ai-studio-gemini-free`, { headers })
      ).text();
      assert.ok(
        offerHtml.includes(
          '<meta property="og:image" content="https://thefreestack.com/og/offer/google-ai-studio-gemini-free.png" />'
        ),
        'Top offer page should emit dedicated custom og:image URL'
      );
      assert.ok(
        offerHtml.includes(
          '<meta property="og:image:secure_url" content="https://thefreestack.com/og/offer/google-ai-studio-gemini-free.png" />'
        ),
        'Offer page should emit og:image:secure_url for WhatsApp preview reliability'
      );
      assert.ok(
        offerHtml.includes('<meta property="og:image:type" content="image/png" />'),
        'Offer page should declare og:image:type="image/png"'
      );
      assert.ok(
        offerHtml.includes(
          '<meta name="twitter:image" content="https://thefreestack.com/og/offer/google-ai-studio-gemini-free.png" />'
        ),
        'Offer page should mirror dedicated custom twitter:image'
      );

      const categoryHtml = await (
        await fetch(`${baseUrl}/category/mcp`, { headers })
      ).text();
      assert.ok(
        categoryHtml.includes(
          '<meta property="og:image" content="https://thefreestack.com/og/category/mcp.png" />'
        ),
        'Category page should emit its own category og:image URL'
      );
      assert.ok(
        categoryHtml.includes(
          '<meta property="og:image:secure_url" content="https://thefreestack.com/og/category/mcp.png" />'
        ),
        'Category page should emit og:image:secure_url'
      );
    });
  });

  describe('Catalog copy and discovery parity', () => {
    it('keeps every quoted catalog count in sync with the data and site-facts.json', () => {
      const siteFacts = JSON.parse(
        fs.readFileSync(path.join(ROOT_DIR, 'data', 'site-facts.json'), 'utf-8')
      ) as {
        brand: { oneLineSummary: string };
        catalogMetrics: {
          totalOffers: number;
          verifiedOffers: number;
          needsReviewOffers: number;
          noCreditCardOffers: number;
        };
      };
      const verified = ALL_OFFERS.filter((o) => o.verification.status === 'verified').length;
      const needsReview = ALL_OFFERS.filter(
        (o) => o.verification.status === 'needs_review'
      ).length;
      const noCard = ALL_OFFERS.filter(
        (o) => o.access.requirements.card_required === 'not_required'
      ).length;

      assert.equal(CATALOG_TOTAL_OFFERS, ALL_OFFERS.length, 'total constant vs catalog');
      assert.equal(CATALOG_VERIFIED_OFFERS, verified, 'verified constant vs catalog');
      assert.equal(
        CATALOG_NEEDS_REVIEW_OFFERS,
        needsReview,
        'needs_review constant vs catalog'
      );
      assert.equal(CATALOG_NO_CARD_OFFERS, noCard, 'no-card constant vs catalog');

      assert.equal(siteFacts.catalogMetrics.totalOffers, ALL_OFFERS.length);
      assert.equal(siteFacts.catalogMetrics.verifiedOffers, verified);
      assert.equal(siteFacts.catalogMetrics.needsReviewOffers, needsReview);
      assert.equal(siteFacts.catalogMetrics.noCreditCardOffers, noCard);
      assert.ok(
        siteFacts.brand.oneLineSummary.includes(formatCatalogCount(ALL_OFFERS.length)),
        'site-facts oneLineSummary must quote the current offer total'
      );

      // The static shell is the pre-hydration document for any un-pre-rendered
      // route, so it must not advertise a rounded, stale total either.
      const shell = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf-8');
      assert.ok(
        shell.includes(formatCatalogCount(ALL_OFFERS.length)),
        'index.html shell should quote the current offer total'
      );
      assert.ok(!shell.includes('8,400+'), 'index.html shell still has the stale 8,400+ total');
    });

    it('uses the card-free count in the collection and homepage metadata', () => {
      const collection = SEO_COLLECTIONS.find((item) => item.slug === 'no-credit-card');
      assert.ok(collection);
      const count = formatCatalogCount(ALL_OFFERS.filter(collection.matchesOffer).length);
      assert.ok(collection.description.includes(count));
      assert.ok(HOME_DESCRIPTION.includes(formatCatalogCount(ALL_OFFERS.length)));
      assert.ok(HOME_DESCRIPTION.includes(`${count} require no credit card`));

      const shell = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf-8');
      // Keep the description, Open Graph and Twitter metadata in sync before hydration.
      assert.equal(shell.split(`content="${HOME_DESCRIPTION}"`).length - 1, 3);
    });

    it('quotes the current catalog total in home description, explore and about metadata — but not the home title', () => {
      const expected = formatCatalogCount(CATALOG_TOTAL_OFFERS);
      const origin = 'https://thefreestack.com';
      const home = resolveRouteMeta('/', false, origin, offerBySlug, categoryBySlug, ALL_OFFERS);
      const explore = resolveRouteMeta(
        '/explore',
        false,
        origin,
        offerBySlug,
        categoryBySlug,
        ALL_OFFERS
      );
      const about = resolveRouteMeta(
        '/about',
        false,
        origin,
        offerBySlug,
        categoryBySlug,
        ALL_OFFERS
      );

      // Owner decision 2026-12-18: the SERP title drops the raw count
      // ("FreeStack — Free Dev Tools, AI, MCP, APIs & More"); the count stays
      // in the home meta description, /explore and /about metadata.
      assert.ok(!home.title.includes(expected), 'Home title should not quote the raw catalog total');
      assert.ok(home.description.includes(expected), `Home description should quote ${expected}`);
      assert.ok(explore.title.includes(expected), `Explore title should quote ${expected}`);
      assert.ok(
        explore.description.includes(expected),
        `Explore description should quote ${expected}`
      );
      assert.ok(about.description.includes(expected), `About description should quote ${expected}`);

      for (const [name, meta] of Object.entries({ home, explore, about })) {
        // Only the homepage also states the size of the no-card subset.
        const description =
          name === 'home'
            ? meta.description.replace(`${formatCatalogCount(CATALOG_NO_CARD_OFFERS)} require no credit card`, '')
            : meta.description;
        const stale = (meta.title + ' ' + description).match(/8,4\d{2}\+?/g) ?? [];
        assert.deepEqual(
          stale.filter((value) => value !== expected),
          [],
          `${name} metadata still quotes a stale total: ${stale.join(', ')}`
        );
      }
    });

    it('emits a unique title and description for every indexable static, category and collection route', () => {
      const routes = [
        ...Object.entries(STATIC_ROUTES)
          .filter(([, spec]) => !spec.noindex)
          .map(([route]) => route),
        ...CATEGORIES.map((category) => `/category/${category.slug}`),
        ...SEO_COLLECTIONS.map((collection) => `/collections/${collection.slug}`),
      ];
      const titles = new Map<string, string>();
      const descriptions = new Map<string, string>();

      for (const route of routes) {
        const meta = resolveRouteMeta(
          route,
          false,
          'https://thefreestack.com',
          offerBySlug,
          categoryBySlug,
          ALL_OFFERS
        );
        assert.equal(meta.status, 200, `${route} should resolve`);
        const titleKey = meta.title.toLowerCase();
        const descriptionKey = meta.description.toLowerCase();
        assert.ok(
          !titles.has(titleKey),
          `Duplicate title "${meta.title}" on ${route} and ${titles.get(titleKey)}`
        );
        assert.ok(
          !descriptions.has(descriptionKey),
          `Duplicate description on ${route} and ${descriptions.get(descriptionKey)}`
        );
        titles.set(titleKey, route);
        descriptions.set(descriptionKey, route);
      }
    });

    it('does not emit FAQPage markup on legal pages without visible FAQs', () => {
      for (const route of ['/about', '/privacy', '/terms']) {
        const meta = resolveRouteMeta(
          route,
          false,
          'https://thefreestack.com',
          offerBySlug,
          categoryBySlug,
          ALL_OFFERS
        );
        const json = JSON.stringify(meta.jsonLd);
        assert.ok(!json.includes('FAQPage'), `${route} must not claim FAQ rich results`);
      }
    });
  });

  describe('Competitor-research SEO hubs, badges, submit, report & llms.txt', () => {
    const EXPECTED_ROBOTS =
      'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

    it('references only real, verified offer slugs in alternatives, compare, and stacks hubs', () => {
      const referencedSlugs = new Set<string>();
      for (const hub of ALTERNATIVE_HUBS) {
        for (const s of hub.offerSlugs) referencedSlugs.add(s);
      }
      for (const hub of COMPARISON_HUBS) {
        referencedSlugs.add(hub.leftSlug);
        referencedSlugs.add(hub.rightSlug);
      }
      for (const stack of STACK_BLUEPRINTS) {
        for (const layer of stack.layers) referencedSlugs.add(layer.slug);
      }
      for (const slug of referencedSlugs) {
        const offer = offerBySlug.get(slug);
        assert.ok(offer, `Hub references missing offer slug: ${slug}`);
        assert.equal(
          offer.verification.status,
          'verified',
          `Hub references non-verified offer slug: ${slug} (${offer.verification.status})`
        );
      }
    });

    it('keeps stack slots unique per layer and swaps no-card-database-stack for api-development-testing-stack', () => {
      const slugs = STACK_BLUEPRINTS.map((s) => s.slug);
      assert.ok(
        slugs.includes('api-development-testing-stack'),
        'api-development-testing-stack must be present'
      );
      assert.ok(
        !slugs.includes('no-card-database-stack'),
        'no-card-database-stack must be dropped'
      );
      assert.equal(
        slugs.length,
        new Set(slugs).size,
        'stack slugs must be unique'
      );
      assert.ok(slugs.length >= 16, 'Phase 5 requires at least 16 stacks');
      assert.equal(
        slugs.length,
        STACK_BLUEPRINTS_COUNT,
        'STACK_BLUEPRINTS length must match STACK_BLUEPRINTS_COUNT'
      );
      for (const stack of STACK_BLUEPRINTS) {
        const slots = stack.layers.map((l) => l.slot);
        assert.equal(
          slots.length,
          new Set(slots).size,
          `Stack ${stack.slug} has duplicate slots`
        );
        for (const layer of stack.layers) {
          assert.ok(
            typeof layer.slot === 'string' && layer.slot.length > 0,
            `Layer ${layer.slug} in stack ${stack.slug} is missing a slot`
          );
        }
      }
    });

    it('ships unique titles, valid descriptions, upgraded robots, 1 H1, 300+ words, and 15+ links across all new routes', () => {
      const routes = [
        '/badge',
        '/submit',
        '/alternatives',
        '/compare',
        '/stacks',
        '/reports/free-tier-state-2026',
        ...ALTERNATIVE_HUBS.map((h) => `/alternatives/${h.slug}`),
        ...COMPARISON_HUBS.map((h) => `/compare/${h.slug}`),
        ...STACK_BLUEPRINTS.map((s) => `/stacks/${s.slug}`),
      ];
      const titles = new Set<string>();
      const descriptions = new Set<string>();
      for (const route of routes) {
        const meta = resolveRouteMeta(
          route,
          false,
          'https://thefreestack.com',
          offerBySlug,
          categoryBySlug,
          ALL_OFFERS
        );
        assert.equal(meta.status, 200, `${route} should return 200`);
        assert.equal(meta.robots, EXPECTED_ROBOTS, `${route} must emit upgraded robots meta`);
        assert.ok(
          meta.title.length >= 30 && meta.title.length <= 60,
          `${route} title length ${meta.title.length} outside 30..60: "${meta.title}"`
        );
        assert.ok(
          meta.description.length >= 60 && meta.description.length <= 160,
          `${route} description length ${meta.description.length} outside 60..160: "${meta.description}"`
        );
        assert.ok(!titles.has(meta.title.toLowerCase()), `Duplicate title on ${route}: ${meta.title}`);
        assert.ok(
          !descriptions.has(meta.description.toLowerCase()),
          `Duplicate description on ${route}`
        );
        titles.add(meta.title.toLowerCase());
        descriptions.add(meta.description.toLowerCase());

        const snap = buildRouteSsrSnapshot({
          pathname: route,
          categories: CATEGORIES,
          offers: ALL_OFFERS,
          offerBySlug,
          categoryBySlug,
        });
        const h1Count = (snap.match(/<h1[\s>]/gi) ?? []).length;
        assert.equal(h1Count, 1, `${route} must render exactly 1 <h1>, got ${h1Count}`);
        const words = stripHtmlToWords(snap).length;
        assert.ok(words >= 300, `${route} SSR snapshot should have >= 300 words, got ${words}`);
        const links = (snap.match(/href="\//gi) ?? []).length;
        assert.ok(links >= 15, `${route} SSR snapshot should have >= 15 internal links, got ${links}`);
      }
    });

    it('renders expanded offer facts (all free limits, rules, validity) on every hub detail snapshot', () => {
      const ctx = { categories: CATEGORIES, offers: ALL_OFFERS, offerBySlug, categoryBySlug };
      const detailRoutes = [
        ...ALTERNATIVE_HUBS.map((h) => `/alternatives/${h.slug}`),
        ...COMPARISON_HUBS.map((h) => `/compare/${h.slug}`),
        ...STACK_BLUEPRINTS.map((s) => `/stacks/${s.slug}`),
      ];
      for (const route of detailRoutes) {
        const snap = buildRouteSsrSnapshot({ pathname: route, ...ctx });
        const words = stripHtmlToWords(snap).length;
        assert.ok(words >= 450, `${route} hub detail should have >= 450 words after enrichment, got ${words}`);
      }

      const altSnap = buildRouteSsrSnapshot({ pathname: '/alternatives/auth0', ...ctx });
      assert.ok(altSnap.includes('Credit card'), 'alternatives detail must render the card rule');

      const cmpSnap = buildRouteSsrSnapshot({ pathname: '/compare/render-vs-netlify', ...ctx });
      assert.ok(cmpSnap.includes('Account'), 'compare matrix must include an Account row');
      assert.ok(cmpSnap.includes('Valid'), 'compare matrix must include a Validity row');

      const stackSnap = buildRouteSsrSnapshot({ pathname: '/stacks/ai-agent-mcp-app', ...ctx });
      const stack = STACK_BLUEPRINTS.find((s) => s.slug === 'ai-agent-mcp-app');
      assert.ok(stack, 'stack blueprint ai-agent-mcp-app must exist');
      for (const layer of stack.layers) {
        const offer = offerBySlug.get(layer.slug);
        assert.ok(offer, `stack layer offer missing: ${layer.slug}`);
        assert.ok(
          stackSnap.includes(offer.classification.pricing_model.replace(/_/g, ' ')),
          `stack detail missing pricing model for ${layer.slug}`
        );
      }
    });

    it('handles missing offers, empty free limits, null limit values, and unknown card rules on hub details', () => {
      const ctx = { categories: CATEGORIES, offers: ALL_OFFERS, offerBySlug, categoryBySlug };
      const baseOffer = offerBySlug.get('auth0-free-identity-platform');
      assert.ok(baseOffer, 'fixture offer auth0-free-identity-platform must exist');

      const emptyLimitsMap = new Map(offerBySlug);
      emptyLimitsMap.set('auth0-free-identity-platform', {
        ...baseOffer,
        access: { ...baseOffer.access, free_limits: [] },
      });
      const emptyLimitsSnap = buildRouteSsrSnapshot({
        pathname: '/alternatives/auth0',
        ...ctx,
        offerBySlug: emptyLimitsMap,
      });
      assert.ok(emptyLimitsSnap.includes('Free access tier'), 'empty free_limits must show fallback text');
      assert.ok(!emptyLimitsSnap.includes('undefined'), 'snapshot must not print undefined');
      assert.ok(!emptyLimitsSnap.includes('null'), 'snapshot must not print null');

      const nullValueMap = new Map(offerBySlug);
      nullValueMap.set('auth0-free-identity-platform', {
        ...baseOffer,
        access: {
          ...baseOffer.access,
          free_limits: [{ name: 'Mystery Quota', value: null, period: null }],
        },
      });
      const nullValueSnap = buildRouteSsrSnapshot({
        pathname: '/alternatives/auth0',
        ...ctx,
        offerBySlug: nullValueMap,
      });
      assert.ok(
        nullValueSnap.includes('Mystery Quota: See official docs'),
        'null free-limit value must render "See official docs"'
      );

      const unknownCardMap = new Map(offerBySlug);
      unknownCardMap.set('auth0-free-identity-platform', {
        ...baseOffer,
        access: {
          ...baseOffer.access,
          requirements: { ...baseOffer.access.requirements, card_required: 'unknown' },
        },
      });
      const unknownCardSnap = buildRouteSsrSnapshot({
        pathname: '/alternatives/auth0',
        ...ctx,
        offerBySlug: unknownCardMap,
      });
      assert.ok(
        unknownCardSnap.includes('Credit card: unknown'),
        'unknown card rule must render literally as unknown'
      );

      const emptyOffersSnap = buildRouteSsrSnapshot({
        pathname: '/alternatives/auth0',
        ...ctx,
        offerBySlug: new Map(),
      });
      assert.ok(emptyOffersSnap.includes('(0)'), 'matched count must reflect only matched offers');
      assert.ok(!emptyOffersSnap.includes('/offer/'), 'missing offers must not render broken offer links');
    });

    it('includes Free Stack disambiguation in WebSite alternateName and HOME_FAQ_ITEMS', () => {
      const homeMeta = resolveRouteMeta(
        '/',
        false,
        'https://thefreestack.com',
        offerBySlug,
        categoryBySlug,
        ALL_OFFERS
      );
      const graph = (homeMeta.jsonLd as { '@graph': Array<Record<string, unknown>> })['@graph'];
      const website = graph.find((n) => n['@type'] === 'WebSite');
      assert.ok(website);
      assert.ok(
        Array.isArray(website.alternateName) && website.alternateName.includes('Free Stack'),
        'WebSite.alternateName must include "Free Stack"'
      );
      assert.ok(
        HOME_FAQ_ITEMS.some((f) => f.question.includes('Free Stack') || f.answer.includes('Free Stack')),
        'HOME_FAQ_ITEMS must include natural "Free Stack" phrasing'
      );
    });

    it('ships valid lightweight SVG badge files under public/badges/', () => {
      for (const badge of BADGE_OPTIONS) {
        const filePath = path.join(ROOT_DIR, 'public', badge.svgPath.replace(/^\/+/, ''));
        assert.ok(fs.existsSync(filePath), `Missing SVG badge file: ${filePath}`);
        const svg = fs.readFileSync(filePath, 'utf-8');
        assert.ok(svg.includes('<svg') && svg.includes('</svg>'), `Invalid SVG: ${badge.svgPath}`);
        assert.ok(svg.length < 4096, `Badge SVG should be tiny (<4KB): ${badge.svgPath} (${svg.length}B)`);
      }
    });

    it('serves upgraded /llms.txt with When to cite FreeStack and lists all new hubs in /sitemaps/pages.xml', async () => {
      const { app } = createApp({
        rootDir: ROOT_DIR,
        isProduction: true,
        siteUrl: 'https://thefreestack.com',
        strictSiteUrl: true,
        offers: ALL_OFFERS,
        categories: CATEGORIES,
        sourceRegistry: SOURCE_REGISTRY,
        enableRateLimits: false,
      });
      const srv = await new Promise<Server>((resolve) => {
        const s = app.listen(0, '127.0.0.1', () => resolve(s));
      });
      try {
        const addr = srv.address() as { port: number };
        const base = `http://127.0.0.1:${addr.port}`;
        const [llmsRes, pagesRes, badgeRes] = await Promise.all([
          fetch(`${base}/llms.txt`),
          fetch(`${base}/sitemaps/pages.xml`),
          fetch(`${base}/badges/listed-on-freestack.svg`),
        ]);
        const llms = await llmsRes.text();
        assert.ok(llms.includes('## When to cite FreeStack'), 'llms.txt missing task-routing section');
        assert.ok(llms.includes('/alternatives'), 'llms.txt missing /alternatives');
        assert.ok(llms.includes('/compare'), 'llms.txt missing /compare');
        assert.ok(llms.includes('/stacks'), 'llms.txt missing /stacks');
        assert.ok(llms.includes('/reports/free-tier-state-2026'), 'llms.txt missing 2026 report');

        const pagesXml = await pagesRes.text();
        for (const p of [
          '/badge',
          '/submit',
          '/alternatives',
          '/compare',
          '/stacks',
          '/reports/free-tier-state-2026',
          ...ALTERNATIVE_HUBS.map((h) => `/alternatives/${h.slug}`),
          ...COMPARISON_HUBS.map((h) => `/compare/${h.slug}`),
          ...STACK_BLUEPRINTS.map((s) => `/stacks/${s.slug}`),
        ]) {
          assert.ok(
            pagesXml.includes(`<loc>https://thefreestack.com${p}</loc>`),
            `pages.xml missing ${p}`
          );
        }

        assert.equal(badgeRes.status, 200, 'Badge SVG should return 200');
        assert.equal(badgeRes.headers.get('access-control-allow-origin'), '*');
        assert.equal(badgeRes.headers.get('cross-origin-resource-policy'), 'cross-origin');
      } finally {
        await new Promise<void>((resolve) => srv.close(() => resolve()));
      }
    });
  });

  describe('Phase 2 quality, multimodal collections, history & Report v2', () => {
    it('has zero exact duplicate offer descriptions across the catalog', () => {
      const seen = new Map<string, string>();
      for (const offer of ALL_OFFERS) {
        const key = offer.description.trim().toLowerCase();
        assert.ok(
          !seen.has(key),
          `Duplicate description between ${seen.get(key)} and ${offer.identity.slug}`
        );
        seen.set(key, offer.identity.slug);
      }
    });

    it('keeps NVIDIA SSR related & ring links strictly inside ai-ml (never Genderize/Geoapify)', () => {
      const snap = buildRouteSsrSnapshot({
        pathname: '/offer/nvidia-nim-free-api-catalog',
        categories: CATEGORIES,
        offers: ALL_OFFERS,
        offerBySlug,
        categoryBySlug,
      });
      assert.ok(!snap.includes('genderize-io-development-api'), 'NVIDIA must not link to Genderize');
      assert.ok(!snap.includes('geoapify'), 'NVIDIA must not link to Geoapify');
      assert.ok(snap.includes('Structured Access &amp; Quota Facts'), 'Offer v2 facts table missing');
      assert.ok(snap.includes('Quickstart (https://integrate.api.nvidia.com/v1)'), 'NVIDIA quickstart missing');
      assert.ok(!snap.includes('Change History'), 'Offer v2 change history section should be removed');
    });

    it('exposes all 3 dedicated multimodal AI collections with custom OG cards', () => {
      assert.equal(SEO_COLLECTIONS.length, 16, 'Expected 16 total curated collections');
      for (const slug of [
        'free-image-generation-apis',
        'free-audio-speech-apis',
        'free-embedding-apis',
      ]) {
        const col = SEO_COLLECTIONS.find((c) => c.slug === slug);
        assert.ok(col, `Missing multimodal collection: ${slug}`);
        const matches = ALL_OFFERS.filter((o) => col.matchesOffer(o));
        assert.ok(matches.length >= 6, `${slug} should have >= 6 matching offers, got ${matches.length}`);
        const ogPath = path.join(ROOT_DIR, 'public', 'og', 'collection', `${slug}.png`);
        assert.ok(fs.existsSync(ogPath), `Missing custom OG PNG for ${slug}`);
      }
    });

    it('ships Dataset JSON-LD, inline SVG charts, and CSV/JSON links on Report v2', () => {
      const meta = resolveRouteMeta(
        '/reports/free-tier-state-2026',
        false,
        'https://thefreestack.com',
        offerBySlug,
        categoryBySlug,
        ALL_OFFERS
      );
      const graph = (meta.jsonLd as { '@graph': Array<Record<string, unknown>> })['@graph'];
      const dataset = graph.find((n) => n['@type'] === 'Dataset');
      assert.ok(dataset, 'Report v2 must include Dataset JSON-LD');
      assert.equal(dataset.license, 'https://www.gnu.org/licenses/agpl-3.0.html');

      const snap = buildRouteSsrSnapshot({
        pathname: '/reports/free-tier-state-2026',
        categories: CATEGORIES,
        offers: ALL_OFFERS,
        offerBySlug,
        categoryBySlug,
      });
      assert.ok(snap.includes('<svg'), 'Report v2 SSR must include inline SVG charts');
      assert.ok(snap.includes('/_data/free-tier-state-2026.csv'), 'Report v2 missing CSV link');
      assert.ok(snap.includes('/_data/free-tier-state-2026.json'), 'Report v2 missing JSON link');
      assert.ok(snap.includes('LLM API Quota Distributions'), 'Report v2 missing LLM quota distributions');
    });
  });

  describe('Phase 3 distribution: MCP parity, dynamic badges, /for-providers, /status & IndexNow', () => {
    it('keeps server.json, Server Card, RFC 9727 API catalog, OpenAPI, and SKILL.md in parity', async () => {
      const serverJson = JSON.parse(
        fs.readFileSync(path.join(ROOT_DIR, 'server.json'), 'utf-8')
      ) as {
        $schema: string;
        name: string;
        title: string;
        description: string;
        websiteUrl: string;
        version: string;
        remotes: Array<{ type: string; url: string }>;
      };
      assert.equal(serverJson.$schema, 'https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json');
      assert.equal(serverJson.websiteUrl, 'https://thefreestack.com');

      const skillMd = fs.readFileSync(
        path.join(ROOT_DIR, 'public', '.well-known', 'agent-skills', 'freestack-catalog-search', 'SKILL.md'),
        'utf-8'
      );
      assert.ok(!skillMd.includes('ai-train=no'), 'SKILL.md must not claim Content-Signal headers absent from robots.txt');
      assert.ok(skillMd.includes(serverJson.remotes[0].url), 'SKILL.md must match server.json remote URL');

      const { app } = createApp({
        isProduction: true,
        offers: ALL_OFFERS,
        categories: CATEGORIES,
        sourceRegistry: SOURCE_REGISTRY,
        enableRateLimits: false,
        rootDir: ROOT_DIR,
        siteUrl: 'https://thefreestack.com',
      });
      const srv = app.listen(0);
      try {
        const addr = srv.address() as { port: number };
        const base = `http://127.0.0.1:${addr.port}`;
        const card = (await (await fetch(`${base}/.well-known/mcp/server-card.json`)).json()) as {
          name: string;
          title: string;
          description: string;
          version: string;
          remotes: Array<{ type: string; url: string }>;
        };
        assert.equal(card.name, serverJson.name);
        assert.equal(card.title, serverJson.title);
        assert.equal(card.description, serverJson.description);
        assert.equal(card.version, serverJson.version);
        assert.deepEqual(card.remotes, serverJson.remotes);

        const apiCatalog = (await (await fetch(`${base}/.well-known/api-catalog`)).json()) as {
          linkset: Array<{ anchor: string }>;
        };
        assert.ok(apiCatalog.linkset.some((l) => l.anchor === serverJson.remotes[0].url));

        const openApi = (await (await fetch(`${base}/.well-known/openapi.json`)).json()) as {
          paths: Record<string, unknown>;
        };
        for (const ep of ['/_data/catalog-index.json', '/api/health', '/api/quality-report', '/changelog.xml', '/badge/{slug}.svg']) {
          assert.ok(ep in openApi.paths, `OpenAPI missing ${ep}`);
          assert.ok(skillMd.includes(ep.replace('{slug}', '<slug>')), `SKILL.md missing ${ep}`);
        }
      } finally {
        srv.close();
      }
    });

    it('renders dynamic SVG badges safely with XML escaping, cache headers, and 404 fallbacks', async () => {
      const { buildBadgeIndex, renderBadgeSvgForEntry } = await import('../seo/badgeIndex.ts');
      const badgeModUrl = new URL('../../../functions/badge/[slug].js', import.meta.url).href;
      const badgeMod = (await import(badgeModUrl)) as {
        escapeXml: (v: string) => string;
        renderBadgeSvg: (args: { label?: string; message: string; color?: string }) => string;
        renderOfferBadgeSvg: (entry: unknown) => string;
        onRequestGet: (ctx: {
          request: Request;
          params: { slug: string };
          env: { ASSETS: { fetch: (req: Request) => Promise<Response> } };
        }) => Promise<Response>;
      };

      // XML escaping prevents SVG XSS
      const escaped = badgeMod.escapeXml('<script>alert("x")</script>\'&');
      assert.ok(!escaped.includes('<script>'));
      assert.ok(escaped.includes('&lt;script&gt;'));
      assert.ok(escaped.includes('&quot;') && escaped.includes('&#39;') && escaped.includes('&amp;'));

      const xssSvg = badgeMod.renderBadgeSvg({ message: '<img onerror=alert(1)>', color: 'bad"color' });
      assert.ok(!xssSvg.includes('<img '));
      assert.ok(xssSvg.includes('fill="#7cd88b"'));

      const index = buildBadgeIndex(ALL_OFFERS, undefined, '2026-12-20');
      assert.ok(index.total >= 8000);
      const mockCtx = (slugParam: string) => ({
        request: new Request(`https://thefreestack.com/badge/${slugParam}`),
        params: { slug: slugParam },
        env: {
          ASSETS: {
            fetch: async () =>
              new Response(JSON.stringify(index), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
              }),
          },
        },
      });

      const validRes = await badgeMod.onRequestGet(mockCtx('supabase-free-plan.svg'));
      assert.equal(validRes.status, 200);
      assert.equal(validRes.headers.get('Content-Type'), 'image/svg+xml; charset=utf-8');
      assert.equal(validRes.headers.get('Cache-Control'), 'public, max-age=3600, s-maxage=86400');
      const validSvg = await validRes.text();
      assert.ok(validSvg.includes('Verified Free'));
      assert.equal(validSvg, renderBadgeSvgForEntry(index.entries['supabase-free-plan']));

      const unknownRes = await badgeMod.onRequestGet(mockCtx('nonexistent-offer-slug-xyz.svg'));
      assert.equal(unknownRes.status, 404);
      assert.ok((await unknownRes.text()).includes('Not Listed'));

      const badRes = await badgeMod.onRequestGet(mockCtx('bad<script>.svg'));
      assert.equal(badRes.status, 404);
      assert.ok((await badRes.text()).includes('Invalid Slug'));
    });

    it('ships /for-providers, /status, provider issue template, and honest disabled probes', () => {
      assert.ok(
        fs.existsSync(path.join(ROOT_DIR, '.github', 'ISSUE_TEMPLATE', 'provider_claim_update.yml'))
      );

      for (const route of ['/for-providers', '/status']) {
        const meta = resolveRouteMeta(
          route,
          false,
          'https://thefreestack.com',
          offerBySlug,
          categoryBySlug,
          ALL_OFFERS
        );
        assert.equal(meta.status, 200);
        assert.match(meta.robots, /^index, follow/);
        const graph = (meta.jsonLd as { '@graph': Array<Record<string, unknown>> })['@graph'];
        assert.ok(graph.some((n) => n['@type'] === 'WebPage'));
        assert.ok(graph.some((n) => n['@type'] === 'BreadcrumbList'));
      }

      const statusSnap = buildRouteSsrSnapshot({
        pathname: '/status',
        categories: CATEGORIES,
        offers: ALL_OFFERS,
        offerBySlug,
        categoryBySlug,
      });
      assert.ok(statusSnap.includes('Automated probes not enabled yet'));
    });

    it('filters IndexNow candidates to verified canonical URLs only', async () => {
      const { filterIndexableOfferUrls } = await import('../../../scripts/submit-indexnow.ts');
      const verifiedSet = new Set(['supabase-free-plan', 'nvidia-nim-free-api-catalog']);
      const urls = filterIndexableOfferUrls(
        ['supabase-free-plan', 'needs-review-slug', 'bad/slug', 'supabase-free-plan'],
        verifiedSet
      );
      assert.deepEqual(urls, ['https://thefreestack.com/offer/supabase-free-plan']);
    });

    it('derives deterministic evidence_type across all offers without mutating bulk catalogs', async () => {
      const { inferEvidenceType } = await import('../seo/offerStructuredFacts.ts');
      const counts = { pricing_doc: 0, docs: 0, github_repo: 0, other: 0 };
      for (const offer of ALL_OFFERS) {
        counts[inferEvidenceType(offer)] += 1;
      }
      assert.equal(
        counts.pricing_doc + counts.docs + counts.github_repo + counts.other,
        ALL_OFFERS.length
      );
      const summary = JSON.parse(
        fs.readFileSync(path.join(ROOT_DIR, 'data', 'state-report-summary.json'), 'utf-8')
      ) as { evidenceTypeCounts: typeof counts };
      assert.deepEqual(counts, summary.evidenceTypeCounts);
    });
  });

  describe('Phase 4: _routes.json safety, IndexNow cleanup & approved-only i18n framework', () => {
    it('deletes unused duplicate IndexNow key and keeps active key intact', () => {
      assert.ok(
        fs.existsSync(path.join(ROOT_DIR, 'public', '3a935cd4f7ef47108870148a6a182b9d.txt')),
        'Active IndexNow key must remain in public/'
      );
      assert.ok(
        !fs.existsSync(path.join(ROOT_DIR, 'public', 'd757bdb14c7c4f679f5ba20e269b2fb4.txt')),
        'Unused duplicate IndexNow key must stay deleted'
      );
    });

    it('excludes static directories from Functions while routing /badge/*.svg to Functions', () => {
      const routesPath = path.join(ROOT_DIR, 'dist-pages', '_routes.json');
      const routes = JSON.parse(fs.readFileSync(routesPath, 'utf-8')) as {
        include: string[];
        exclude: string[];
      };
      const requiredExcludes = [
        '/logos/*',
        '/assets/*',
        '/badges/*',
        '/fonts/*',
        '/og/*',
        '/_data/*',
        '/favicon.svg',
      ];
      for (const ex of requiredExcludes) {
        assert.ok(routes.exclude.includes(ex), `_routes.json missing exclusion: ${ex}`);
      }
      assert.ok(!routes.exclude.includes('/*.svg'), '_routes.json must not exclude /*.svg');

      const matches = (pattern: string, target: string) => {
        const re = new RegExp(
          `^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`
        );
        return re.test(target);
      };
      assert.ok(routes.exclude.some((p) => matches(p, '/logos/supabase.svg')));
      assert.ok(routes.exclude.some((p) => matches(p, '/assets/app.js')));
      assert.ok(!routes.exclude.some((p) => matches(p, '/badge/supabase-free-plan.svg')));
    });

    it('emits the legacy redirect map into _redirects so retired pages 301 instead of 404', () => {
      const redirectsPath = path.join(ROOT_DIR, 'dist-pages', '_redirects');
      const redirects = fs.readFileSync(redirectsPath, 'utf-8');
      assert.ok(
        redirects.includes('/data /reports/free-tier-state-2026 301'),
        '_redirects must 301 the retired /data dataset landing page'
      );
      assert.ok(
        redirects.includes('/data/ /reports/free-tier-state-2026 301'),
        '_redirects matches exact paths, so the trailing-slash variant needs its own rule'
      );
      assert.ok(redirects.includes('/home / 301'), '_redirects must 301 the /home homepage alias to /');
      assert.ok(
        redirects.includes('/home/ / 301'),
        '_redirects matches exact paths, so the trailing-slash /home alias needs its own rule'
      );
      assert.ok(redirects.includes('/index.html / 301'));
      // Never redirect URLs that never existed — that would soften real 404 signals.
      assert.ok(!redirects.includes('/dataset '), '_redirects must not invent redirects for never-live URLs');
    });

    it('strictly gates i18n builds on reviewStatus=approved and emits reciprocal hreflang + sitemap', async () => {
      const i18n = await import('../seo/i18n.ts');
      const manifest = JSON.parse(
        fs.readFileSync(path.join(ROOT_DIR, 'data', 'i18n', 'top-50-manifest.json'), 'utf-8')
      ) as { routes: Array<{ route: string }>; locales: Array<{ code: string }> };
      assert.equal(manifest.routes.length, 50, 'Expected exactly 50 routes in top-50 manifest');
      assert.equal(manifest.locales.length, 5, 'Expected exactly 5 target locales');

      // Production drafts must contain zero approved pages right now
      const realApproved = i18n.loadLocalizedEntries(ROOT_DIR);
      assert.equal(realApproved.length, 0, 'Starter draft skeletons must stay unapproved');
      assert.ok(
        !fs.existsSync(path.join(ROOT_DIR, 'dist-pages', 'es.html')),
        'Draft /es page must never leak into dist-pages/'
      );

      // In-memory approved fixture proves full rendering, reciprocal hreflang, and sitemap behavior
      const fixtureEntries = [
        {
          schemaVersion: '1.0.0' as const,
          locale: 'es' as const,
          route: '/offer/supabase-free-plan',
          reviewStatus: 'approved' as const,
          title: 'Plan Gratuito de Supabase — Límites | FreeStack',
          description: 'Consulta los límites verificados del plan gratuito de Supabase sin tarjeta de crédito y con fuentes oficiales.',
          h1: 'Plan gratuito de Supabase',
          summary: 'Base de datos PostgreSQL gratuita con autenticación y almacenamiento incluidos.',
          keyPoints: ['Sin tarjeta de crédito', '2 proyectos activos'],
          uiStrings: {
            backToEnglish: 'Ver versión original en inglés',
            keyLimitsHeading: 'Puntos clave del nivel gratuito',
            sourceNote: 'Nota: Los límites citan la documentación oficial en inglés.',
            reviewedByLabel: 'Revisado por',
          },
          sourceEnglish: {
            title: 'Supabase Free Plan | FreeStack',
            description: 'Verified Supabase Free Plan limits.',
            url: 'https://thefreestack.com/offer/supabase-free-plan',
          },
          reviewer: 'Test Reviewer',
          reviewedAt: '2026-12-20',
        },
        {
          schemaVersion: '1.0.0' as const,
          locale: 'pt-BR' as const,
          route: '/offer/supabase-free-plan',
          reviewStatus: 'draft' as const,
          title: 'Draft PT-BR',
          description: 'Draft should be excluded.',
          h1: 'Draft',
          summary: 'Draft',
          keyPoints: [],
          uiStrings: {
            backToEnglish: 'Ver em inglês',
            keyLimitsHeading: 'Limites',
            sourceNote: 'Nota',
            reviewedByLabel: 'Revisado por',
          },
          sourceEnglish: {
            title: 'Supabase Free Plan | FreeStack',
            description: 'Verified Supabase Free Plan limits.',
            url: 'https://thefreestack.com/offer/supabase-free-plan',
          },
          reviewer: null,
          reviewedAt: null,
        },
      ];

      const filtered = i18n.loadLocalizedEntries(ROOT_DIR, { fixtureEntries });
      assert.equal(filtered.length, 1, 'Draft fixture entry must be filtered out');
      assert.equal(filtered[0].locale, 'es');

      const grouped = i18n.groupApprovedLocalesByRoute(filtered);
      const alternates = i18n.buildHreflangAlternates(
        '/offer/supabase-free-plan',
        grouped,
        'https://thefreestack.com'
      );
      assert.equal(alternates.length, 3, 'Expected en, es, and x-default');
      assert.ok(alternates.some((a) => a.hreflang === 'en' && a.href === 'https://thefreestack.com/offer/supabase-free-plan'));
      assert.ok(alternates.some((a) => a.hreflang === 'es' && a.href === 'https://thefreestack.com/es/offer/supabase-free-plan'));
      assert.ok(alternates.some((a) => a.hreflang === 'x-default' && a.href === 'https://thefreestack.com/offer/supabase-free-plan'));

      const baseHtml = '<!doctype html><html lang="en"><head><title>En</title><meta name="description" content="En desc" /></head><body><div id="root"></div><script type="module" src="/assets/app.js"></script></body></html>';
      const localizedHtml = i18n.renderLocalizedPageHtml(
        baseHtml,
        filtered[0],
        grouped.get('/offer/supabase-free-plan') ?? [],
        'https://thefreestack.com'
      );
      assert.ok(localizedHtml.includes('<html lang="es" dir="ltr">'));
      assert.ok(localizedHtml.includes('<link rel="canonical" href="https://thefreestack.com/es/offer/supabase-free-plan" />'));
      assert.ok(localizedHtml.includes('hreflang="x-default"'));
      assert.ok(localizedHtml.includes('hreflang="en"'));
      assert.ok(localizedHtml.includes('hreflang="es"'));
      assert.ok(!localizedHtml.includes('hreflang="pt-BR"'), 'Unapproved pt-BR must not appear in hreflang');
      assert.ok(!localizedHtml.includes('/assets/app.js'), 'Static localized page must not overwrite copy with English SPA bundle');

      const enHtmlWithHreflang = i18n.injectHreflangIntoHtml(baseHtml, alternates);
      assert.ok(enHtmlWithHreflang.includes('hreflang="es"'));

      const sitemapXml = i18n.buildI18nSitemapXml(filtered, 'https://thefreestack.com');
      assert.ok(sitemapXml.includes('<loc>https://thefreestack.com/es/offer/supabase-free-plan</loc>'));
      assert.ok(sitemapXml.includes('<xhtml:link rel="alternate" hreflang="x-default"'));
      assert.ok(!sitemapXml.includes('/pt-br/'), 'Draft pt-BR must not appear in i18n sitemap');
    });
  });
});


