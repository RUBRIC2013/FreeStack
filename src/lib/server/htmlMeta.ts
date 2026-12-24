import type { Category, Offer } from '../../types/resource.ts';
import {
  escapeHtmlAttr,
  escapeHtmlText,
  safeJsonLdSerialize,
} from './securityUtils.ts';
import {
  BRAND_SHORT_DESCRIPTION,
  EDITORIAL_POLICY,
} from '../verification/editorialPolicy.ts';
import {
  LIST_PAGE_SIZE,
  categoryPageCount,
  categoryPagePath,
  parseCategoryPagePath,
} from '../data/pagination.ts';
import {
  HOME_FAQ_ITEMS,
  SEO_COLLECTIONS,
  buildCategoryFaqItems,
  buildOfferFaqItems,
  getSeoCollectionBySlug,
  type SeoFaqItem,
} from '../seo/collections.ts';
import {
  buildCategoryTitle,
  buildOfferTitle,
  clampDescription,
  clampText,
} from '../seo/faqs.ts';
import {
  CUSTOM_ALT_OG_SLUGS,
  CUSTOM_COLLECTION_OG_SLUGS,
  CUSTOM_COMPARE_OG_SLUGS,
  CUSTOM_OFFER_OG_SLUGS,
  CUSTOM_REPORT_OG_SLUGS,
  CUSTOM_STACK_OG_SLUGS,
} from '../seo/customOgPaths.ts';
import { buildStackHowToJsonLd } from '../seo/stackShare.ts';
import {
  isQualityTierNoindexEnabled,
  shouldNoindexForQualityTier,
} from '../seo/qualityTier.ts';
import {
  CATALOG_TOTAL_OFFERS,
  EXPLORE_DESCRIPTION,
  EXPLORE_TITLE,
  HOME_DESCRIPTION,
  HOME_TITLE,
  formatCatalogCount,
} from '../seo/catalogStats.ts';
import {
  ALTERNATIVE_HUBS,
  COMPARISON_HUBS,
  STACK_BLUEPRINTS,
  getAlternativeHubBySlug,
  getComparisonHubBySlug,
  getStackBlueprintBySlug,
} from '../seo/seoHubs.ts';

const INDEX_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1' as const;

function toOfferItemList(
  cleanSiteUrl: string,
  name: string,
  pageOffers: Offer[],
  totalCount: number
): Record<string, unknown> {
  return {
    '@type': 'ItemList',
    name,
    numberOfItems: totalCount,
    itemListElement: pageOffers.map((o, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: o.identity.name,
      item: `${cleanSiteUrl}/offer/${encodeURIComponent(o.identity.slug)}`,
    })),
  };
}

function toFaqPageNode(faqs: readonly SeoFaqItem[]): Record<string, unknown> {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export interface RouteMetaResult {
  status: 200 | 404;
  title: string;
  description: string;
  canonicalUrl: string;
  robots:
    | 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    | 'noindex, follow';
  jsonLd: Record<string, unknown> | null;
  /** `<link rel="prev">` target for paginated collection pages. */
  prevUrl?: string;
  /** `<link rel="next">` target for paginated collection pages. */
  nextUrl?: string;
  /** Absolute RSS feed URL for routes that publish one (e.g. /changelog). */
  rssUrl?: string;
  /** Site-relative OpenGraph preview image path (defaults to `/og-image.png`). */
  ogImagePath?: string;
  /** Accessible alt text for the OpenGraph/Twitter preview card image. */
  ogImageAlt?: string;
}

const CATEGORY_OG_IMAGE_SLUGS = new Set<string>([
  'ai-ml',
  'mcp',
  'apis-integrations',
  'design-creative',
  'cloud-hosting',
  'databases-backend',
  'developer-tools',
  'learning',
  'student-benefits',
  'security-networking',
  'productivity-collaboration',
]);

function resolveCategoryOgImagePath(categorySlug: string | undefined): string {
  if (categorySlug && CATEGORY_OG_IMAGE_SLUGS.has(categorySlug)) {
    return `/og/category/${categorySlug}.png`;
  }
  return '/og-image.png';
}

/** Route metadata table, exported so SEO regression tests can assert sitemap parity. */
export const STATIC_ROUTES: Record<
  string,
  { title: string; description: string; noindex?: boolean }
> = {
  '/': {
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
  },
  '/explore': {
    // Utility/filter surface, not a landing page: home owns the head term and
    // /collections/no-credit-card owns the constraint phrase (DECISIONS.md).
    title: EXPLORE_TITLE,
    description: EXPLORE_DESCRIPTION,
    noindex: true,
  },
  '/collections': {
    title: 'Curated Free Developer Stacks & Guides | FreeStack',
    description:
      'Browse curated free developer collections: no-credit-card tools, no-API-key APIs, CORS APIs, free LLM APIs, official MCP servers, and databases.',
  },
  '/search': {
    title: 'Search Free Developer Resources — FreeStack',
    description:
      'Search the FreeStack catalog of verified free AI models, MCP servers, APIs, cloud tiers, databases, courses, and student developer packs.',
    noindex: true,
  },
  '/categories': {
    title: 'All 11 Free Developer Tool Categories | FreeStack',
    description:
      'Browse all 11 free developer categories on FreeStack: AI models, MCP servers, public APIs, cloud hosting, databases, security, and student packs.',
  },
  '/learning': {
    title: 'Free Coding Courses, Books & Roadmaps | FreeStack',
    description:
      'Curated free computer science courses, interactive tutorials, technical books, interview practice, and developer roadmaps with zero paywalls.',
  },
  '/students': {
    title: 'Free Student Developer Packs & Cloud Credits | FreeStack',
    description:
      'GitHub Student Pack, Azure credits, pro IDEs & AI tools for students — labeled Free Plan vs Student Credits, by ID/.edu need.',
  },
  '/changelog': {
    title: 'FreeStack Changelog — Recently Verified Free Tiers',
    description:
      'Latest verified additions and rechecks in FreeStack: free tiers, APIs, MCP servers, and student benefits with official-source verification dates.',
  },
  '/saved': {
    title: 'Saved Free Developer Stack — FreeStack',
    description:
      'Review your locally saved free developer tools, AI models, APIs, cloud tiers, and learning guides stored privately in your browser.',
    noindex: true,
  },
  '/about': {
    title: 'About FreeStack & Verification Policy — FreeStack',
    description: `Learn how FreeStack reviews ${formatCatalogCount(
      CATALOG_TOTAL_OFFERS
    )} free developer tools, usage quotas, payment card rules, and official HTTPS documentation sources.`,
  },
  '/contact': {
    title: 'Contact FreeStack — Support, Legal & Security — FreeStack',
    description:
      'Contact FreeStack (thefreestack.com) for listing corrections, legal and trademark takedowns, and security disclosures.',
  },
  '/methodology': {
    title: 'How FreeStack Verifies Free Tools — Methodology',
    description:
      'How FreeStack verifies free tiers against official documentation, decides free and no-credit-card status, re-checks listings, and handles corrections.',
  },
  '/privacy': {
    title: 'Privacy Policy (GDPR, CCPA & DPDP) — FreeStack',
    description:
      'Read FreeStack privacy practices, local-first zero-account storage architecture, and data protection rights under GDPR, CCPA, and India DPDP.',
  },
  '/privacy-requests': {
    title: 'Privacy Requests & Data Controls — FreeStack',
    description:
      'Inspect, export, or erase local FreeStack browser preferences and saved bookmarks anytime with full local-first privacy controls.',
  },
  '/terms': {
    title: 'Terms of Service & Disclaimers — FreeStack',
    description:
      'Read FreeStack AGPL-3.0 terms of use, independent directory disclaimers, third-party trademark notices, and quota verification notes.',
  },
  '/design-system': {
    title: 'FreeStack UI Design System & Tokens — FreeStack',
    description:
      'Explore the color tokens, typography scale, accessible focus styles, and tactile card primitives powering the FreeStack directory.',
    // Internal style reference: real page but thin prose, so it must not compete in the index.
    noindex: true,
  },
  '/badge': {
    title: 'Embeddable FreeStack Badges for READMEs | FreeStack',
    description:
      'Add a clean Listed on FreeStack, Verified Free Tier, or No Card Required SVG badge to your GitHub README with copyable Markdown and HTML snippets.',
  },
  '/for-providers': {
    title: 'For Providers & Maintainers | FreeStack',
    description:
      'Claim your FreeStack listing, submit verified free-tier updates via GitHub without an account, grab a live status badge, or request trademark/logo updates.',
  },
  '/status': {
    title: 'Free-Tier Verification Status | FreeStack',
    description:
      'Catalog verification summary and optional allowlisted endpoint probe status for FreeStack — zero fabricated uptime or synthetic latency numbers.',
  },
  '/submit': {
    title: 'Submit a Free Developer Tool or MCP | FreeStack',
    description:
      'Suggest a free developer tool, AI API, public API, cloud tier, or MCP server for FreeStack via GitHub Issue or pull request — zero fees or paid spots.',
  },
  '/alternatives': {
    title: 'Free Alternatives to Paid Dev Tools | FreeStack',
    description:
      'Compare verified free, open-source alternatives to Cursor, Heroku, Vercel, OpenAI API, Notion, Postman, Figma, Firebase, Auth0, Sentry, Zapier and Jira.',
  },
  '/compare': {
    title: 'Side-by-Side Free Tier Comparisons | FreeStack',
    description:
      'Compare popular developer free tiers head to head — Supabase vs Neon, Cloudflare Pages vs Vercel, Groq vs Cerebras, Turso vs Supabase, and more.',
  },
  '/stacks': {
    title: '$0 Developer Starter Stack Blueprints | FreeStack',
    description:
      'Ready-to-ship $0 developer stack blueprints for AI agent MCP apps, SaaS MVPs, secure self-hosted homelabs, and student hackathon teams.',
  },
  '/reports/free-tier-state-2026': {
    title: 'State of Developer Free Tiers (2026) | FreeStack',
    description:
      'Original 2026 data report from auditing FreeStack’s live catalog: verified vs needs-review ratios, no-credit-card availability, and category breakdowns.',
  },
};

export function resolveRouteMeta(
  pathname: string,
  hasQueryParams: boolean,
  siteUrl: string,
  offerBySlug: Map<string, Offer>,
  categoryBySlug: Map<string, Category>,
  offers?: Offer[],
  options?: { qualityTierNoindex?: boolean }
): RouteMetaResult {
  const cleanSiteUrl = siteUrl.replace(/\/+$/, '');
  const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const qualityTierNoindex =
    options?.qualityTierNoindex ?? isQualityTierNoindexEnabled();

  if (Object.prototype.hasOwnProperty.call(STATIC_ROUTES, normalizedPath)) {
    const spec = STATIC_ROUTES[normalizedPath];
    const shouldNoIndex =
      Boolean(spec.noindex) ||
      ((normalizedPath === '/explore' || normalizedPath === '/compare') && hasQueryParams);
    const categoryList = Array.from(categoryBySlug.values());
    return {
      status: 200,
      title: spec.title,
      description: spec.description,
      canonicalUrl: `${cleanSiteUrl}${normalizedPath}`,
      robots: shouldNoIndex ? 'noindex, follow' : INDEX_ROBOTS,
      ...(normalizedPath === '/learning'
        ? {
            ogImagePath: '/og/category/learning.png',
            ogImageAlt: 'Free Coding Courses, Books & Study Materials — FreeStack',
          }
        : normalizedPath === '/students'
          ? {
              ogImagePath: '/og/category/student-benefits.png',
              ogImageAlt: 'Free Student Developer Packs & Cloud Credits — FreeStack',
            }
          : normalizedPath === '/reports/free-tier-state-2026' &&
              CUSTOM_REPORT_OG_SLUGS.has('free-tier-state-2026')
            ? {
                ogImagePath: '/og/report/free-tier-state-2026.png',
                ogImageAlt: 'State of Developer Free Tiers (2026) — FreeStack Open Data Report',
              }
            : normalizedPath === '/changelog'
              ? { rssUrl: `${cleanSiteUrl}/changelog.xml` }
              : {}),
      jsonLd:
        normalizedPath === '/'
          ? {
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'WebSite',
                  '@id': `${cleanSiteUrl}/#website`,
                  name: 'The FreeStack',
                  // freestack.co.uk already occupies the global site name
                  // "FreeStack" in Google Search, and Google will not assign
                  // one site name to two sites — it fell back to our domain.
                  // Owner decision 2026-12-17 (capitalization refined
                  // 2026-12-18): preferred site name is the distinct
                  // "The FreeStack" so Google can assign it;
                  // alternateName is the documented strongly-considered
                  // fallback (developers.google.com/search/docs/appearance/site-names):
                  // "FreeStack", then a branded variant, then lowercase domain.
                  alternateName: ['FreeStack', 'Free Stack', 'FreeStack Directory', 'thefreestack.com'],
                  url: `${cleanSiteUrl}/`,
                  inLanguage: 'en',
                  description: spec.description,
                  publisher: { '@id': `${cleanSiteUrl}/#organization` },
                },
                {
                  '@type': 'WebPage',
                  '@id': `${cleanSiteUrl}/#webpage`,
                  name: spec.title,
                  description: spec.description,
                  url: `${cleanSiteUrl}/`,
                  inLanguage: 'en',
                  isPartOf: { '@id': `${cleanSiteUrl}/#website` },
                  publisher: { '@id': `${cleanSiteUrl}/#organization` },
                  dateModified: EDITORIAL_POLICY.lastReviewed,
                  primaryImageOfPage: {
                    '@type': 'ImageObject',
                    url: `${cleanSiteUrl}/og-image.png`,
                  },
                  about: { '@id': `${cleanSiteUrl}/#organization` },
                },
                {
                  '@type': 'Organization',
                  '@id': `${cleanSiteUrl}/#organization`,
                  name: 'FreeStack',
                  url: `${cleanSiteUrl}/`,
                  description: BRAND_SHORT_DESCRIPTION,
                  email: EDITORIAL_POLICY.supportEmail,
                  disambiguatingDescription:
                    'Independent, open-source, account-free directory of verified free developer tools, AI APIs, MCP servers, public APIs, cloud tiers, and student benefits, maintained in the open by the FreeStack project.',
                  founder: {
                    '@type': 'Person',
                    name: EDITORIAL_POLICY.namedEditor.name,
                    url: EDITORIAL_POLICY.namedEditor.profileUrl,
                    sameAs: [EDITORIAL_POLICY.namedEditor.profileUrl],
                    jobTitle: EDITORIAL_POLICY.namedEditor.role,
                  },
                  logo: {
                    '@type': 'ImageObject',
                    url: `${cleanSiteUrl}/icon-512.png`,
                    width: 512,
                    height: 512,
                  },
                  sameAs: ['https://github.com/aniketkolse/FreeStack'],
                  ...(categoryList.length > 0
                    ? { knowsAbout: categoryList.map((cat) => cat.name) }
                    : {}),
                  contactPoint: [
                    {
                      '@type': 'ContactPoint',
                      contactType: 'customer support',
                      email: EDITORIAL_POLICY.supportEmail,
                      url: `${cleanSiteUrl}/about`,
                    },
                    {
                      '@type': 'ContactPoint',
                      contactType: 'legal',
                      email: EDITORIAL_POLICY.legalEmail,
                      url: `${cleanSiteUrl}/privacy-requests`,
                    },
                    {
                      '@type': 'ContactPoint',
                      contactType: 'security',
                      email: EDITORIAL_POLICY.securityEmail,
                      url: `${cleanSiteUrl}/.well-known/security.txt`,
                    },
                  ],
                },
                toFaqPageNode(HOME_FAQ_ITEMS),
              ],
            }
          : normalizedPath === '/explore'
            ? {
                '@context': 'https://schema.org',
                '@graph': [
                  {
                    '@type': 'CollectionPage',
                    name: 'Explore Free Developer Tools, AI & APIs — FreeStack',
                    description: spec.description,
                    url: `${cleanSiteUrl}/explore`,
                    ...(categoryList.length > 0 ? { numberOfItems: categoryList.length } : {}),
                  },
                  {
                    '@type': 'ItemList',
                    name: 'Explore FreeStack Categories',
                    itemListElement: categoryList.map((cat, idx) => ({
                      '@type': 'ListItem',
                      position: idx + 1,
                      name: cat.name,
                      item: `${cleanSiteUrl}/category/${encodeURIComponent(cat.slug)}`,
                    })),
                  },
                  {
                    '@type': 'BreadcrumbList',
                    itemListElement: [
                      { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanSiteUrl}/` },
                      {
                        '@type': 'ListItem',
                        position: 2,
                        name: 'Explore',
                        item: `${cleanSiteUrl}/explore`,
                      },
                    ],
                  },
                ],
              }
            : normalizedPath === '/categories'
              ? {
                  '@context': 'https://schema.org',
                  '@graph': [
                    {
                      '@type': 'CollectionPage',
                      name: 'All Free Developer Tool Categories — FreeStack',
                      description: spec.description,
                      url: `${cleanSiteUrl}/categories`,
                      ...(categoryList.length > 0 ? { numberOfItems: categoryList.length } : {}),
                    },
                    {
                      '@type': 'ItemList',
                      name: 'FreeStack Developer Tool Categories',
                      itemListElement: categoryList.map((cat, idx) => ({
                        '@type': 'ListItem',
                        position: idx + 1,
                        name: cat.name,
                        item: `${cleanSiteUrl}/category/${encodeURIComponent(cat.slug)}`,
                      })),
                    },
                    {
                      '@type': 'BreadcrumbList',
                      itemListElement: [
                        { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanSiteUrl}/` },
                        {
                          '@type': 'ListItem',
                          position: 2,
                          name: 'All Categories',
                          item: `${cleanSiteUrl}/categories`,
                        },
                      ],
                    },
                  ],
                }
              : normalizedPath === '/collections'
                ? {
                    '@context': 'https://schema.org',
                    '@graph': [
                      {
                        '@type': 'CollectionPage',
                        name: 'Curated Free Developer Collections — FreeStack',
                        description: spec.description,
                        url: `${cleanSiteUrl}/collections`,
                        numberOfItems: SEO_COLLECTIONS.length,
                      },
                      {
                        '@type': 'ItemList',
                        name: 'Curated Free Developer Stacks',
                        itemListElement: SEO_COLLECTIONS.map((col, idx) => ({
                          '@type': 'ListItem',
                          position: idx + 1,
                          name: col.name,
                          item: `${cleanSiteUrl}/collections/${encodeURIComponent(col.slug)}`,
                        })),
                      },
                      {
                        '@type': 'BreadcrumbList',
                        itemListElement: [
                          { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanSiteUrl}/` },
                          {
                            '@type': 'ListItem',
                            position: 2,
                            name: 'Curated Collections',
                            item: `${cleanSiteUrl}/collections`,
                          },
                        ],
                      },
                    ],
                  }
                : normalizedPath === '/learning'
                  ? (() => {
                      const learningOffers =
                        offers?.filter((o) => o.classification.category === 'learning') ?? [];
                      return {
                        '@context': 'https://schema.org',
                        '@graph': [
                          {
                            '@type': 'CollectionPage',
                            name: 'Free Coding Courses, Books & Roadmaps — FreeStack',
                            description: spec.description,
                            url: `${cleanSiteUrl}/learning`,
                            ...(offers ? { numberOfItems: learningOffers.length } : {}),
                            ...(learningOffers.length > 0
                              ? {
                                  mainEntity: toOfferItemList(
                                    cleanSiteUrl,
                                    'Free Learning Resources',
                                    learningOffers.slice(0, LIST_PAGE_SIZE),
                                    learningOffers.length
                                  ),
                                }
                              : {}),
                          },
                        {
                          '@type': 'BreadcrumbList',
                          itemListElement: [
                            {
                              '@type': 'ListItem',
                              position: 1,
                              name: 'Home',
                              item: `${cleanSiteUrl}/`,
                            },
                            {
                              '@type': 'ListItem',
                              position: 2,
                              name: 'Free Learning Hub',
                              item: `${cleanSiteUrl}/learning`,
                            },
                          ],
                        },
                        ],
                      };
                    })()
                  : normalizedPath === '/students'
                    ? (() => {
                        const studentOffers =
                          offers?.filter(
                            (o) => o.classification.category === 'student-benefits'
                          ) ?? [];
                        return {
                          '@context': 'https://schema.org',
                          '@graph': [
                            {
                              '@type': 'CollectionPage',
                              name: 'Free Student Developer Packs & Cloud Credits — FreeStack',
                              description: spec.description,
                              url: `${cleanSiteUrl}/students`,
                              ...(offers ? { numberOfItems: studentOffers.length } : {}),
                              ...(studentOffers.length > 0
                                ? {
                                    mainEntity: toOfferItemList(
                                      cleanSiteUrl,
                                      'Free Student Developer Packs',
                                      studentOffers.slice(0, LIST_PAGE_SIZE),
                                      studentOffers.length
                                    ),
                                  }
                                : {}),
                            },
                          {
                            '@type': 'BreadcrumbList',
                            itemListElement: [
                              {
                                '@type': 'ListItem',
                                position: 1,
                                name: 'Home',
                                item: `${cleanSiteUrl}/`,
                              },
                              {
                                '@type': 'ListItem',
                                position: 2,
                                name: 'Student Benefits',
                                item: `${cleanSiteUrl}/students`,
                              },
                            ],
                          },
                          ],
                        };
                      })()
                    : normalizedPath === '/about'
                      ? {
                          '@context': 'https://schema.org',
                          '@graph': [
                            {
                              '@type': 'AboutPage',
                              '@id': `${cleanSiteUrl}/about#webpage`,
                              name: spec.title,
                              description: spec.description,
                              url: `${cleanSiteUrl}/about`,
                              inLanguage: 'en',
                              isPartOf: { '@id': `${cleanSiteUrl}/#website` },
                              publisher: { '@id': `${cleanSiteUrl}/#organization` },
                              dateModified: EDITORIAL_POLICY.lastReviewed,
                              author: { '@id': `${cleanSiteUrl}/#maintainer` },
                              about: { '@id': `${cleanSiteUrl}/#organization` },
                            },
                            {
                              '@type': 'Person',
                              '@id': `${cleanSiteUrl}/#maintainer`,
                              name: EDITORIAL_POLICY.namedEditor.name,
                              jobTitle: EDITORIAL_POLICY.namedEditor.role,
                              url: EDITORIAL_POLICY.namedEditor.profileUrl,
                              sameAs: [EDITORIAL_POLICY.namedEditor.profileUrl],
                              worksFor: { '@id': `${cleanSiteUrl}/#organization` },
                            },
                            {
                              '@type': 'Organization',
                              '@id': `${cleanSiteUrl}/#organization`,
                              name: 'FreeStack',
                              url: `${cleanSiteUrl}/`,
                              logo: {
                                '@type': 'ImageObject',
                                url: `${cleanSiteUrl}/icon-512.png`,
                                width: 512,
                                height: 512,
                              },
                              sameAs: ['https://github.com/aniketkolse/FreeStack'],
                            },
                            {
                              '@type': 'BreadcrumbList',
                              itemListElement: [
                                {
                                  '@type': 'ListItem',
                                  position: 1,
                                  name: 'Home',
                                  item: `${cleanSiteUrl}/`,
                                },
                                {
                                  '@type': 'ListItem',
                                  position: 2,
                                  name: 'About FreeStack & Verification Policy',
                                  item: `${cleanSiteUrl}/about`,
                                },
                              ],
                            },
                          ],
                        }
                      : normalizedPath === '/methodology'
                        ? {
                            '@context': 'https://schema.org',
                            '@graph': [
                              {
                                '@type': 'WebPage',
                                '@id': `${cleanSiteUrl}/methodology#webpage`,
                                name: spec.title,
                                description: spec.description,
                                url: `${cleanSiteUrl}/methodology`,
                                inLanguage: 'en',
                                isPartOf: { '@id': `${cleanSiteUrl}/#website` },
                                publisher: { '@id': `${cleanSiteUrl}/#organization` },
                                dateModified: EDITORIAL_POLICY.lastReviewed,
                                author: { '@id': `${cleanSiteUrl}/#maintainer` },
                              },
                              {
                                '@type': 'Person',
                                '@id': `${cleanSiteUrl}/#maintainer`,
                                name: EDITORIAL_POLICY.namedEditor.name,
                                jobTitle: EDITORIAL_POLICY.namedEditor.role,
                                url: EDITORIAL_POLICY.namedEditor.profileUrl,
                                sameAs: [EDITORIAL_POLICY.namedEditor.profileUrl],
                                worksFor: { '@id': `${cleanSiteUrl}/#organization` },
                              },
                              {
                                '@type': 'BreadcrumbList',
                                itemListElement: [
                                  { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanSiteUrl}/` },
                                  { '@type': 'ListItem', position: 2, name: 'Verification Methodology', item: `${cleanSiteUrl}/methodology` },
                                ],
                              },
                            ],
                          }
                        : normalizedPath === '/contact'
                          ? {
                              '@context': 'https://schema.org',
                              '@graph': [
                                {
                                  '@type': 'ContactPage',
                                  '@id': `${cleanSiteUrl}/contact#webpage`,
                                  name: spec.title,
                                  description: spec.description,
                                  url: `${cleanSiteUrl}/contact`,
                                  inLanguage: 'en',
                                  isPartOf: { '@id': `${cleanSiteUrl}/#website` },
                                  publisher: { '@id': `${cleanSiteUrl}/#organization` },
                                  mainEntity: { '@id': `${cleanSiteUrl}/#organization` },
                                },
                                {
                                  '@type': 'BreadcrumbList',
                                  itemListElement: [
                                    { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanSiteUrl}/` },
                                    { '@type': 'ListItem', position: 2, name: 'Contact FreeStack', item: `${cleanSiteUrl}/contact` },
                                  ],
                                },
                              ],
                            }
                      : normalizedPath === '/alternatives'
                        ? {
                            '@context': 'https://schema.org',
                            '@graph': [
                              {
                                '@type': 'CollectionPage',
                                name: 'Free Alternatives to Paid Developer Tools — FreeStack',
                                description: spec.description,
                                url: `${cleanSiteUrl}/alternatives`,
                                numberOfItems: ALTERNATIVE_HUBS.length,
                              },
                              {
                                '@type': 'ItemList',
                                name: 'Free Alternative Guides',
                                itemListElement: ALTERNATIVE_HUBS.map((hub, idx) => ({
                                  '@type': 'ListItem',
                                  position: idx + 1,
                                  name: hub.heading,
                                  item: `${cleanSiteUrl}/alternatives/${encodeURIComponent(hub.slug)}`,
                                })),
                              },
                              {
                                '@type': 'BreadcrumbList',
                                itemListElement: [
                                  { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanSiteUrl}/` },
                                  { '@type': 'ListItem', position: 2, name: 'Free Alternatives', item: `${cleanSiteUrl}/alternatives` },
                                ],
                              },
                            ],
                          }
                        : normalizedPath === '/compare'
                          ? {
                              '@context': 'https://schema.org',
                              '@graph': [
                                {
                                  '@type': 'CollectionPage',
                                  name: 'Side-by-Side Free Tier Comparisons — FreeStack',
                                  description: spec.description,
                                  url: `${cleanSiteUrl}/compare`,
                                  numberOfItems: COMPARISON_HUBS.length,
                                },
                                {
                                  '@type': 'ItemList',
                                  name: 'Free Tier Head-to-Head Comparisons',
                                  itemListElement: COMPARISON_HUBS.map((hub, idx) => ({
                                    '@type': 'ListItem',
                                    position: idx + 1,
                                    name: hub.heading,
                                    item: `${cleanSiteUrl}/compare/${encodeURIComponent(hub.slug)}`,
                                  })),
                                },
                                {
                                  '@type': 'BreadcrumbList',
                                  itemListElement: [
                                    { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanSiteUrl}/` },
                                    { '@type': 'ListItem', position: 2, name: 'Comparisons', item: `${cleanSiteUrl}/compare` },
                                  ],
                                },
                              ],
                            }
                          : normalizedPath === '/stacks'
                            ? {
                                '@context': 'https://schema.org',
                                '@graph': [
                                  {
                                    '@type': 'CollectionPage',
                                    name: '$0 Developer Starter Stacks — FreeStack',
                                    description: spec.description,
                                    url: `${cleanSiteUrl}/stacks`,
                                    numberOfItems: STACK_BLUEPRINTS.length,
                                  },
                                  {
                                    '@type': 'ItemList',
                                    name: '$0 Starter Stack Blueprints',
                                    itemListElement: STACK_BLUEPRINTS.map((stack, idx) => ({
                                      '@type': 'ListItem',
                                      position: idx + 1,
                                      name: stack.heading,
                                      item: `${cleanSiteUrl}/stacks/${encodeURIComponent(stack.slug)}`,
                                    })),
                                  },
                                  {
                                    '@type': 'BreadcrumbList',
                                    itemListElement: [
                                      { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanSiteUrl}/` },
                                      { '@type': 'ListItem', position: 2, name: 'Starter Stacks', item: `${cleanSiteUrl}/stacks` },
                                    ],
                                  },
                                ],
                              }
                            : normalizedPath === '/reports/free-tier-state-2026'
                              ? {
                                  '@context': 'https://schema.org',
                                  '@graph': [
                                    {
                                      '@type': 'Article',
                                      headline: 'State of Developer Free Tiers (2026)',
                                      description: spec.description,
                                      url: `${cleanSiteUrl}/reports/free-tier-state-2026`,
                                      datePublished: EDITORIAL_POLICY.lastReviewed,
                                      dateModified: EDITORIAL_POLICY.lastReviewed,
                                      author: {
                                        '@type': 'Organization',
                                        name: EDITORIAL_POLICY.editor.name,
                                        url: EDITORIAL_POLICY.editor.profileUrl,
                                      },
                                      publisher: { '@id': `${cleanSiteUrl}/#organization` },
                                    },
                                      {
                                        '@type': 'Dataset',
                                        name: 'FreeStack State of Developer Free Tiers (2026)',
                                        description: spec.description,
                                        url: `${cleanSiteUrl}/reports/free-tier-state-2026`,
                                        license: 'https://www.gnu.org/licenses/agpl-3.0.html',
                                        creator: { '@id': `${cleanSiteUrl}/#organization` },
                                        dateModified: EDITORIAL_POLICY.lastReviewed,
                                        isAccessibleForFree: true,
                                        distribution: [
                                          {
                                            '@type': 'DataDownload',
                                            encodingFormat: 'application/json',
                                            contentUrl: `${cleanSiteUrl}/_data/free-tier-state-2026.json`,
                                          },
                                          {
                                            '@type': 'DataDownload',
                                            encodingFormat: 'text/csv',
                                            contentUrl: `${cleanSiteUrl}/_data/free-tier-state-2026.csv`,
                                          },
                                          {
                                            '@type': 'DataDownload',
                                            encodingFormat: 'application/json',
                                            contentUrl: `${cleanSiteUrl}/_data/catalog-index.json`,
                                          },
                                        ],
                                      },
                                      {
                                        '@type': 'BreadcrumbList',
                                        itemListElement: [
                                          { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanSiteUrl}/` },
                                          { '@type': 'ListItem', position: 2, name: '2026 Free Tier Report', item: `${cleanSiteUrl}/reports/free-tier-state-2026` },
                                        ],
                                      },
                                    ],
                                  }
                              : normalizedPath === '/badge' ||
                                  normalizedPath === '/for-providers' ||
                                  normalizedPath === '/status' ||
                                  normalizedPath === '/submit' ||
                                  normalizedPath === '/changelog' ||
                                  normalizedPath === '/privacy' ||
                                  normalizedPath === '/privacy-requests' ||
                                  normalizedPath === '/terms'
                                ? {
                                    '@context': 'https://schema.org',
                                    '@graph': [
                                      {
                                        '@type': 'WebPage',
                                        name: spec.title,
                                        description: spec.description,
                                        url: `${cleanSiteUrl}${normalizedPath}`,
                                        isPartOf: { '@id': `${cleanSiteUrl}/#website` },
                                        publisher: { '@id': `${cleanSiteUrl}/#organization` },
                                      },
                                      {
                                        '@type': 'BreadcrumbList',
                                        itemListElement: [
                                          { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanSiteUrl}/` },
                                          {
                                            '@type': 'ListItem',
                                            position: 2,
                                            name:
                                              normalizedPath === '/badge'
                                                ? 'Embed Badge'
                                                : normalizedPath === '/for-providers'
                                                  ? 'For Providers'
                                                  : normalizedPath === '/status'
                                                    ? 'Status'
                                                    : normalizedPath === '/submit'
                                                      ? 'Submit a Tool'
                                                      : normalizedPath === '/changelog'
                                                        ? 'Changelog'
                                                        : normalizedPath === '/privacy'
                                                          ? 'Privacy Policy'
                                                          : normalizedPath === '/privacy-requests'
                                                            ? 'Privacy Requests'
                                                            : 'Terms of Service',
                                            item: `${cleanSiteUrl}${normalizedPath}`,
                                          },
                                        ],
                                      },
                                    ],
                                  }
                                : null,
    };
  }

  if (normalizedPath.startsWith('/collections/')) {
    const slug = normalizedPath.slice('/collections/'.length);
    const col = getSeoCollectionBySlug(slug);
    if (col) {
      const canonicalUrl = `${cleanSiteUrl}/collections/${encodeURIComponent(col.slug)}`;
      const matchedOffers = offers ? offers.filter((o) => col.matchesOffer(o)) : [];
      const itemCount = matchedOffers.length;
      const breadcrumb: Array<Record<string, unknown>> = [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanSiteUrl}/` },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Curated Collections',
          item: `${cleanSiteUrl}/collections`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: col.name,
          item: canonicalUrl,
        },
      ];
      return {
        status: 200,
        title: col.title,
        description: col.description,
        canonicalUrl,
        ogImagePath: CUSTOM_COLLECTION_OG_SLUGS.has(col.slug)
          ? `/og/collection/${col.slug}.png`
          : resolveCategoryOgImagePath(col.parentCategory),
        ogImageAlt: `${col.name} — FreeStack`,
        robots: hasQueryParams ? 'noindex, follow' : INDEX_ROBOTS,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              name: col.heroHeading,
              description: col.description,
              url: canonicalUrl,
              ...(itemCount > 0 ? { numberOfItems: itemCount } : {}),
              ...(itemCount > 0
                ? {
                    mainEntity: toOfferItemList(
                      cleanSiteUrl,
                      col.name,
                      matchedOffers.slice(0, LIST_PAGE_SIZE),
                      itemCount
                    ),
                  }
                : {}),
            },
            { '@type': 'BreadcrumbList', itemListElement: breadcrumb },
            toFaqPageNode(col.faqs),
          ],
        },
      };
    }
  }

  if (normalizedPath.startsWith('/alternatives/')) {
    const slug = normalizedPath.slice('/alternatives/'.length);
    const hub = getAlternativeHubBySlug(slug);
    if (hub) {
      const canonicalUrl = `${cleanSiteUrl}/alternatives/${encodeURIComponent(hub.slug)}`;
      const matchedOffers = hub.offerSlugs
        .map((s) => Map.prototype.get.call(offerBySlug, s) as Offer | undefined)
        .filter((o): o is Offer => Boolean(o));
      return {
        status: 200,
        title: hub.title,
        description: hub.description,
        canonicalUrl,
        robots: hasQueryParams ? 'noindex, follow' : INDEX_ROBOTS,
        ...(CUSTOM_ALT_OG_SLUGS.has(hub.slug)
          ? {
              ogImagePath: `/og/alt-${hub.slug}.png`,
              ogImageAlt: `Free ${hub.targetName} Alternatives — FreeStack`,
            }
          : {}),
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              name: hub.heading,
              description: hub.description,
              url: canonicalUrl,
              numberOfItems: matchedOffers.length,
              ...(matchedOffers.length > 0
                ? {
                    mainEntity: toOfferItemList(
                      cleanSiteUrl,
                      hub.heading,
                      matchedOffers,
                      matchedOffers.length
                    ),
                  }
                : {}),
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanSiteUrl}/` },
                { '@type': 'ListItem', position: 2, name: 'Free Alternatives', item: `${cleanSiteUrl}/alternatives` },
                { '@type': 'ListItem', position: 3, name: hub.targetName, item: canonicalUrl },
              ],
            },
            toFaqPageNode(hub.faqs),
          ],
        },
      };
    }
  }

  if (normalizedPath.startsWith('/compare/')) {
    const slug = normalizedPath.slice('/compare/'.length);
    const hub = getComparisonHubBySlug(slug);
    if (hub) {
      const canonicalUrl = `${cleanSiteUrl}/compare/${encodeURIComponent(hub.slug)}`;
      const pairOffers = [hub.leftSlug, hub.rightSlug]
        .map((s) => Map.prototype.get.call(offerBySlug, s) as Offer | undefined)
        .filter((o): o is Offer => Boolean(o));
      return {
        status: 200,
        title: hub.title,
        description: hub.description,
        canonicalUrl,
        robots: hasQueryParams ? 'noindex, follow' : INDEX_ROBOTS,
        ...(CUSTOM_COMPARE_OG_SLUGS.has(hub.slug)
          ? {
              ogImagePath: `/og/compare-${hub.slug}.png`,
              ogImageAlt: `${hub.heading} — FreeStack`,
            }
          : {}),
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'WebPage',
              name: hub.heading,
              description: hub.description,
              url: canonicalUrl,
              ...(pairOffers.length > 0
                ? {
                    mainEntity: toOfferItemList(
                      cleanSiteUrl,
                      hub.heading,
                      pairOffers,
                      pairOffers.length
                    ),
                  }
                : {}),
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanSiteUrl}/` },
                { '@type': 'ListItem', position: 2, name: 'Comparisons', item: `${cleanSiteUrl}/compare` },
                { '@type': 'ListItem', position: 3, name: hub.heading, item: canonicalUrl },
              ],
            },
            toFaqPageNode(hub.faqs),
          ],
        },
      };
    }
  }

  if (normalizedPath.startsWith('/stacks/')) {
    const slug = normalizedPath.slice('/stacks/'.length);
    const stack = getStackBlueprintBySlug(slug);
    if (stack) {
      const canonicalUrl = `${cleanSiteUrl}/stacks/${encodeURIComponent(stack.slug)}`;
      const stackOffers = stack.layers
        .map((l) => Map.prototype.get.call(offerBySlug, l.slug) as Offer | undefined)
        .filter((o): o is Offer => Boolean(o));
      const offersBySlug: Record<string, Offer> = {};
      for (const o of stackOffers) offersBySlug[o.identity.slug] = o;
      const howToNode = buildStackHowToJsonLd(stack, offersBySlug);
      return {
        status: 200,
        title: stack.title,
        description: stack.description,
        canonicalUrl,
        robots: hasQueryParams ? 'noindex, follow' : INDEX_ROBOTS,
        ...(CUSTOM_STACK_OG_SLUGS.has(stack.slug)
          ? {
              ogImagePath: `/og/stack/${stack.slug}.png`,
              ogImageAlt: `${stack.heading} — FreeStack`,
            }
          : {}),
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              name: stack.heading,
              description: stack.description,
              url: canonicalUrl,
              numberOfItems: stackOffers.length,
              ...(stackOffers.length > 0
                ? {
                    mainEntity: toOfferItemList(
                      cleanSiteUrl,
                      stack.heading,
                      stackOffers,
                      stackOffers.length
                    ),
                  }
                : {}),
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanSiteUrl}/` },
                { '@type': 'ListItem', position: 2, name: 'Starter Stacks', item: `${cleanSiteUrl}/stacks` },
                { '@type': 'ListItem', position: 3, name: stack.heading, item: canonicalUrl },
              ],
            },
            toFaqPageNode(stack.faqs),
            ...(howToNode ? [howToNode] : []),
          ],
        },
      };
    }
  }

  const categoryLocation = parseCategoryPagePath(normalizedPath);
  if (categoryLocation) {
    const cat = Map.prototype.get.call(categoryBySlug, categoryLocation.slug) as Category | undefined;
    if (cat) {
      const catOffers =
        offers?.filter((o) => o.classification.category === cat.slug) ?? [];
      const itemCount = catOffers.length;
      const totalPages = categoryPageCount(itemCount);
      if (categoryLocation.page <= totalPages) {
        const page = categoryLocation.page;
        const canonicalUrl = `${cleanSiteUrl}${categoryPagePath(cat.slug, page)}`;
        const title = buildCategoryTitle(cat.name, page);
        const description = clampText(
          page <= 1
            ? `${cat.description} Compare verified free ${cat.name.toLowerCase()} quotas, card rules, and official sources on FreeStack.`
            : `${cat.description} Page ${page} of ${totalPages} listing verified free ${cat.name.toLowerCase()} tools, quotas, card rules, and official sources on FreeStack.`,
          155
        );
        const breadcrumb: Array<Record<string, unknown>> = [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanSiteUrl}/` },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'All Categories',
            item: `${cleanSiteUrl}/categories`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: page <= 1 ? cat.name : `${cat.name} — Page 1`,
            item: `${cleanSiteUrl}${categoryPagePath(cat.slug, 1)}`,
          },
        ];
        if (page > 1) {
          breadcrumb.push({
            '@type': 'ListItem',
            position: 4,
            name: `${cat.name} — Page ${page}`,
            item: canonicalUrl,
          });
        }
        const catNoCardCount =
          offers?.filter(
            (o) =>
              o.classification.category === cat.slug &&
              o.access.requirements.card_required === 'not_required'
          ).length ?? 0;
        const pageWindowOffers = catOffers.slice(
          (page - 1) * LIST_PAGE_SIZE,
          page * LIST_PAGE_SIZE
        );
        const categoryLastVerified =
          catOffers
            .map((o) => o.verification.last_verified_at)
            .filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
            .sort()
            .pop() ?? null;
        const graphNodes: Array<Record<string, unknown>> = [
          {
            '@type': 'CollectionPage',
            name: page <= 1 ? `${cat.name} — FreeStack` : `${cat.name} — Page ${page} — FreeStack`,
            description,
            url: canonicalUrl,
            numberOfItems: itemCount,
            ...(categoryLastVerified ? { dateModified: categoryLastVerified } : {}),
            ...(pageWindowOffers.length > 0
              ? {
                  mainEntity: toOfferItemList(
                    cleanSiteUrl,
                    `${cat.name} offers`,
                    pageWindowOffers,
                    itemCount
                  ),
                }
              : {}),
          },
          { '@type': 'BreadcrumbList', itemListElement: breadcrumb },
        ];
        if (page <= 1 && itemCount > 0) {
          graphNodes.push(toFaqPageNode(buildCategoryFaqItems(cat, itemCount, catNoCardCount)));
        }
        return {
          status: 200,
          title,
          description,
          canonicalUrl,
          robots: hasQueryParams ? 'noindex, follow' : INDEX_ROBOTS,
          ogImagePath: resolveCategoryOgImagePath(cat.slug),
          ogImageAlt: `${cat.name} — Verified Free Developer Tools on FreeStack`,
          ...(page > 1 ? { prevUrl: `${cleanSiteUrl}${categoryPagePath(cat.slug, page - 1)}` } : {}),
          ...(page < totalPages
            ? { nextUrl: `${cleanSiteUrl}${categoryPagePath(cat.slug, page + 1)}` }
            : {}),
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': graphNodes,
          },
        };
      }
    }
  }

  if (normalizedPath.startsWith('/offer/')) {
    const slug = normalizedPath.slice('/offer/'.length);
    if (/^[a-z0-9-]{1,120}$/.test(slug)) {
      const offer = Map.prototype.get.call(offerBySlug, slug) as Offer | undefined;
      if (offer) {
        const canonicalUrl = `${cleanSiteUrl}/offer/${encodeURIComponent(offer.identity.slug)}`;
        const title = buildOfferTitle(offer.identity.name, offer.classification.category);
        const offerCategory = categoryBySlug.get(offer.classification.category);
        const candidateDate = offer.verification.last_verified_at ?? offer.metadata.updated_at;
        const lastVerified = /^\d{4}-\d{2}-\d{2}$/.test(candidateDate ?? '')
          ? candidateDate
          : undefined;
        const isVerified = offer.verification.status === 'verified';
        const isThinNoindex = shouldNoindexForQualityTier(offer, qualityTierNoindex);
        const rawDesc = offer.description.trim();
        const firstLimit = offer.access.free_limits[0];
        const COLLIDING_DESC_SLUGS = new Set<string>([
          'crawlbrulee-development-api',
          'crawlbrulee-mcp',
          'mcp-goyohan0611-png-graph-mind',
          'mcp-goyohan0611-png-turnbook',
          'mcp-koda-ai-studio-agent-bom',
          'mcp-msaad00-agent-bom',
        ]);
        let enrichedDesc = COLLIDING_DESC_SLUGS.has(offer.identity.slug)
          ? `${offer.identity.name}: ${rawDesc}`
          : rawDesc;
        if (enrichedDesc.length < 85) {
          const extras: string[] = [];
          if (offer.access.requirements.card_required === 'not_required') {
            extras.push('No credit card required');
          }
          if (firstLimit?.name) {
            extras.push(`Free limit: ${firstLimit.name}`);
          }
          if (extras.length > 0 && rawDesc.length > 0) {
            enrichedDesc = `${enrichedDesc.replace(/\.$/, '')}. ${extras.join('. ')}.`;
          }
        }
        const description = clampDescription(enrichedDesc, 155);
        const providerUrls = [
          ...new Set(
            [offer.links.official, offer.links.pricing, offer.links.documentation].filter(
              (u): u is string => typeof u === 'string' && u.startsWith('https://')
            )
          ),
        ];
        return {
          status: 200,
          title,
          description,
          canonicalUrl,
          ogImagePath: CUSTOM_OFFER_OG_SLUGS.has(offer.identity.slug)
            ? `/og/offer/${offer.identity.slug}.png`
            : resolveCategoryOgImagePath(offer.classification.category),
          ogImageAlt: `${offer.identity.name} by ${offer.identity.provider} — FreeStack`,
          // needs_review/unverified offers stay out of the index until their
          // limits are human-verified (sitemap mirrors this allowlist).
          // QUALITY_TIER_NOINDEX defaults OFF so thin offers remain unchanged until enabled.
          robots: hasQueryParams || !isVerified || isThinNoindex ? 'noindex, follow' : INDEX_ROBOTS,
          jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'WebPage',
                '@id': `${canonicalUrl}#webpage`,
                name: title,
                description,
                url: canonicalUrl,
                inLanguage: 'en',
                isPartOf: { '@id': `${cleanSiteUrl}/#website` },
                publisher: { '@id': `${cleanSiteUrl}/#organization` },
                ...(isVerified && lastVerified ? { dateModified: lastVerified } : {}),
                mainEntity: {
                  '@type': 'Organization',
                  name: offer.identity.provider,
                  ...(providerUrls[0] ? { url: providerUrls[0] } : {}),
                  ...(providerUrls.length > 1 ? { sameAs: providerUrls.slice(1) } : {}),
                },
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Home', item: `${cleanSiteUrl}/` },
                  {
                    '@type': 'ListItem',
                    position: 2,
                    name: offerCategory?.name ?? 'All Categories',
                    item: offerCategory
                      ? `${cleanSiteUrl}/category/${encodeURIComponent(offerCategory.slug)}`
                      : `${cleanSiteUrl}/categories`,
                  },
                  {
                    '@type': 'ListItem',
                    position: 3,
                    name: offer.identity.name,
                    item: canonicalUrl,
                  },
                ],
              },
              ...(isVerified ? [toFaqPageNode(buildOfferFaqItems(offer, offerCategory))] : []),
            ],
          },
        };
      }
    }
  }

  return {
    status: 404,
    title: 'Page Not Found (404) — FreeStack',
    description:
      'The requested page or resource could not be found in the FreeStack catalog of verified free developer tools and learning materials.',
    canonicalUrl: '',
    robots: 'noindex, follow',
    jsonLd: null,
  };
}

export interface InjectHtmlMetaOptions {
  isHomeSsr?: boolean;
  ssrAsideHtml?: string;
  /** Serialized route bootstrap JSON, embedded so the client's first render has data. */
  routeDataJson?: string;
}

export function injectHtmlMeta(
  rawHtml: string,
  meta: RouteMetaResult,
  ssrBodyHtml?: string,
  options?: InjectHtmlMetaOptions
): string {
  const safeTitle = escapeHtmlText(meta.title);
  const safeTitleAttr = escapeHtmlAttr(meta.title);
  const safeDescAttr = escapeHtmlAttr(meta.description);
  const safeCanonicalAttr = escapeHtmlAttr(meta.canonicalUrl);
  const safeRobotsAttr = escapeHtmlAttr(meta.robots);
  const canonicalOrigin = meta.canonicalUrl
    ? new URL(meta.canonicalUrl).origin
    : 'https://thefreestack.com';
  const resolvedOgPath =
    meta.ogImagePath && meta.ogImagePath.startsWith('/') ? meta.ogImagePath : '/og-image.png';
  const safeOgImageAttr = escapeHtmlAttr(`${canonicalOrigin}${resolvedOgPath}`);
  const safeOgAltAttr = escapeHtmlAttr(meta.ogImageAlt ?? meta.title);

  let html = rawHtml
    .replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      () => `<meta name="description" content="${safeDescAttr}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      () => `<meta property="og:title" content="${safeTitleAttr}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      () => `<meta property="og:description" content="${safeDescAttr}" />`
    )
    .replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      () => `<meta property="og:image" content="${safeOgImageAttr}" />`
    )
    .replace(
      /<meta\s+property="og:image:secure_url"\s+content="[^"]*"\s*\/?>/i,
      () => `<meta property="og:image:secure_url" content="${safeOgImageAttr}" />`
    )
    .replace(
      /<meta\s+property="og:image:type"\s+content="[^"]*"\s*\/?>/i,
      () => `<meta property="og:image:type" content="image/png" />`
    )
    .replace(
      /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i,
      () => `<meta property="og:image:alt" content="${safeOgAltAttr}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      () => `<meta name="twitter:title" content="${safeTitleAttr}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      () => `<meta name="twitter:description" content="${safeDescAttr}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      () => `<meta name="twitter:image" content="${safeOgImageAttr}" />`
    )
    .replace(
      /<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/?>/i,
      () => `<meta name="twitter:image:alt" content="${safeOgAltAttr}" />`
    );

  const extraTags = [`<meta name="robots" content="${safeRobotsAttr}" />`];

  // Primary agent discovery: ai-catalog.json is itself a valid ARD 1.0 manifest
  // (the same document is aliased at /.well-known/ard.json).
  if (!/rel="ai-catalog"/i.test(html)) {
    extraTags.push('<link rel="ai-catalog" href="/.well-known/ai-catalog.json" />');
  }

  if (meta.canonicalUrl) {
    extraTags.unshift(`<link rel="canonical" href="${safeCanonicalAttr}" />`);
    extraTags.push(`<meta property="og:url" content="${safeCanonicalAttr}" />`);
  }

  // Paginated collections advertise their neighbours so crawlers can walk the sequence.
  if (meta.prevUrl) {
    extraTags.push(`<link rel="prev" href="${escapeHtmlAttr(meta.prevUrl)}" />`);
  }
  if (meta.nextUrl) {
    extraTags.push(`<link rel="next" href="${escapeHtmlAttr(meta.nextUrl)}" />`);
  }
  if (meta.rssUrl) {
    extraTags.push(
      `<link rel="alternate" type="application/rss+xml" title="FreeStack Changelog" href="${escapeHtmlAttr(meta.rssUrl)}" />`
    );
  }

  if (!/property="og:site_name"/i.test(html)) {
    extraTags.push(`<meta property="og:site_name" content="The FreeStack" />`);
  }
  if (!/property="og:image"/i.test(html)) {
    extraTags.push(`<meta property="og:image" content="${safeOgImageAttr}" />`);
    extraTags.push(`<meta property="og:image:secure_url" content="${safeOgImageAttr}" />`);
    extraTags.push(`<meta property="og:image:type" content="image/png" />`);
    extraTags.push(`<meta property="og:image:width" content="1200" />`);
    extraTags.push(`<meta property="og:image:height" content="630" />`);
    extraTags.push(`<meta property="og:image:alt" content="${safeOgAltAttr}" />`);
  } else {
    if (!/property="og:image:secure_url"/i.test(html)) {
      extraTags.push(`<meta property="og:image:secure_url" content="${safeOgImageAttr}" />`);
    }
    if (!/property="og:image:type"/i.test(html)) {
      extraTags.push(`<meta property="og:image:type" content="image/png" />`);
    }
  }
  if (!/name="twitter:card"/i.test(html)) {
    extraTags.push(`<meta name="twitter:card" content="summary_large_image" />`);
  }
  if (!/name="twitter:title"/i.test(html)) {
    extraTags.push(`<meta name="twitter:title" content="${safeTitleAttr}" />`);
  }
  if (!/name="twitter:description"/i.test(html)) {
    extraTags.push(`<meta name="twitter:description" content="${safeDescAttr}" />`);
  }
  if (!/name="twitter:image"/i.test(html)) {
    extraTags.push(`<meta name="twitter:image" content="${safeOgImageAttr}" />`);
    extraTags.push(`<meta name="twitter:image:alt" content="${safeOgAltAttr}" />`);
  }

  if (meta.jsonLd) {
    extraTags.push(
      `<script type="application/ld+json">${safeJsonLdSerialize(meta.jsonLd)}</script>`
    );
  }

  html = html.replace('</head>', () => `  ${extraTags.join('\n    ')}\n  </head>`);

  if (ssrBodyHtml) {
    const rootReplacement = options?.isHomeSsr
      ? `<div id="root" data-freestack-home-ssr="true">${ssrBodyHtml}</div>${options.ssrAsideHtml ?? ''}`
      : `<div id="root">${ssrBodyHtml}</div>`;
    html = html.replace('<div id="root"></div>', () => rootReplacement);
  }

  if (options?.routeDataJson) {
    // Inserted before the deferred module bundle, so the payload is parsed before React mounts.
    html = html.replace(
      '</body>',
      () =>
        `  <script type="application/json" id="freestack-route-data">${options.routeDataJson}</script>\n</body>`
    );
  }

  return html;
}
