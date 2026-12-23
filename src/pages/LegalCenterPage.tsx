import React, { useEffect, useState } from 'react';
import {
  Home,
  ShieldCheck,
  Scale,
  FileText,
  Globe,
  CheckCircle2,
  Trash2,
  Download,
  Lock,
  Building2,
  UserCheck,
  Gavel,
  ExternalLink,
  ShieldAlert,
  Mail,
} from 'lucide-react';
import { JURISDICTION_SPECS, type LegalJurisdiction } from '../lib/legal/privacyRequests';
import {
  downloadPrivacyExportPdf,
  type LocalStorageExportEntry,
} from '../lib/legal/privacyPdfExport';
import { EDITORIAL_POLICY } from '../lib/verification/editorialPolicy';
import { CATALOG_TOTAL_OFFERS, formatCatalogCount } from '../lib/seo/catalogStats';
import type { NavigateOptions } from '../lib/router/useRouter';

export type LegalTab = 'privacy' | 'privacy-requests' | 'terms';

interface LegalCenterPageProps {
  activeTab: LegalTab;
  onNavigate: (path: string, options?: NavigateOptions) => void;
}

const SAVED_OFFERS_KEY = 'freestack-saved-offers-v1';
const CHUNK_RELOAD_KEY = 'freestack-chunk-reload-ts';
const FUNNEL_COUNTS_KEY = 'fs_funnel_counts';

const LEGACY_KEYS_TO_PURGE = [
  'freestack-privacy-requests-v1',
  'freestack-privacy-receipts-v2',
  'freestack-reports-v1',
  'freestack-theme',
];

const KNOWN_LOCAL_KEYS: Array<{
  key: string;
  storage: 'localStorage' | 'sessionStorage';
  purpose: string;
  category: string;
}> = [
  {
    key: SAVED_OFFERS_KEY,
    storage: 'localStorage',
    purpose:
      'Stores only the tool slugs you explicitly bookmark on this device (capped at 500 slugs, strictly user-initiated).',
    category: 'User-Initiated Bookmarks',
  },
  {
    key: CHUNK_RELOAD_KEY,
    storage: 'sessionStorage',
    purpose:
      'Stores a temporary timestamp during an app update to prevent infinite reload loops (strictly necessary; auto-clears when tab closes).',
    category: 'Strictly Necessary Session Guard',
  },
  {
    key: FUNNEL_COUNTS_KEY,
    storage: 'sessionStorage',
    purpose:
      'Stores aggregate, non-personal interaction counters (event names only, no queries or URLs) for the current tab; skipped when Do Not Track or GPC is enabled and never sent over the network.',
    category: 'Local Session Counter (No Network Transmission)',
  },
];

function summarizeStoredValue(raw: string | null): string {
  if (raw === null) return 'Not set';
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return `${parsed.length} ${parsed.length === 1 ? 'entry' : 'entries'}`;
    }
    if (parsed && typeof parsed === 'object') {
      return 'Stored object';
    }
  } catch {
    // Non-JSON scalar value
  }
  return `${raw.length} chars`;
}

function readSavedOfferSlugs(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_OFFERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  } catch {
    return [];
  }
}

function detectBrowserGpcSignal(): boolean {
  if (typeof navigator === 'undefined') return false;
  const navWithGpc = navigator as Navigator & { globalPrivacyControl?: boolean };
  return navWithGpc.globalPrivacyControl === true;
}

export function LegalCenterPage({ activeTab, onNavigate }: LegalCenterPageProps) {
  const [selectedJurisdiction, setSelectedJurisdiction] = useState<LegalJurisdiction>('india');
  const [browserGpcDetected, setBrowserGpcDetected] = useState<boolean>(false);
  const [localStorageSnapshot, setLocalStorageSnapshot] = useState<LocalStorageExportEntry[]>([]);
  const [purgedNotice, setPurgedNotice] = useState(false);
  const [exportedNotice, setExportedNotice] = useState(false);

  const refreshLocalSnapshot = () => {
    if (typeof window === 'undefined') return;

    // Automatically remove any legacy unused storage keys from older versions
    for (const legacyKey of LEGACY_KEYS_TO_PURGE) {
      try {
        window.localStorage.removeItem(legacyKey);
        window.sessionStorage.removeItem(legacyKey);
      } catch {
        // Ignore storage errors
      }
    }

    const snap: LocalStorageExportEntry[] = KNOWN_LOCAL_KEYS.map((item) => {
      try {
        const store =
          item.storage === 'sessionStorage' ? window.sessionStorage : window.localStorage;
        const val = store.getItem(item.key);
        return {
          key: item.key,
          storage: item.storage,
          present: val !== null,
          valuePreview: summarizeStoredValue(val),
          purpose: item.purpose,
        };
      } catch {
        return {
          key: item.key,
          storage: item.storage,
          present: false,
          valuePreview: 'Unavailable',
          purpose: item.purpose,
        };
      }
    });

    setLocalStorageSnapshot(snap);
    setBrowserGpcDetected(detectBrowserGpcSignal());
  };

  useEffect(() => {
    refreshLocalSnapshot();
  }, [activeTab]);

  const handlePurgeAllLocalData = () => {
    setExportedNotice(false);
    try {
      for (const item of KNOWN_LOCAL_KEYS) {
        window.localStorage.removeItem(item.key);
        window.sessionStorage.removeItem(item.key);
      }
      for (const legacyKey of LEGACY_KEYS_TO_PURGE) {
        window.localStorage.removeItem(legacyKey);
        window.sessionStorage.removeItem(legacyKey);
      }
    } catch {
      // ignore storage errors
    }
    setPurgedNotice(true);
    refreshLocalSnapshot();
  };

  const handleExportPortabilityPdf = () => {
    setPurgedNotice(false);
    const savedOfferSlugs = readSavedOfferSlugs();
    downloadPrivacyExportPdf({
      exportedAtIso: new Date().toISOString(),
      selectedJurisdictionLabel: JURISDICTION_SPECS[selectedJurisdiction].name,
      browserGpcDetected,
      localKeys: localStorageSnapshot,
      savedOfferSlugs,
    });
    setExportedNotice(true);
  };

  const currentSpec = JURISDICTION_SPECS[selectedJurisdiction];

  const headerSlabColor =
    activeTab === 'privacy'
      ? 'bg-sky-blue'
      : activeTab === 'privacy-requests'
      ? 'bg-grass-green'
      : 'bg-sunshine-yellow';

  return (
    <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-5 pb-14 flex flex-col gap-5 sm:gap-7">
      {/* Header Slab with Home Option & Legal Section Switcher */}
      <section
        className={`${headerSlabColor} rounded-[20px] sm:rounded-[26px] p-4 sm:p-7 md:p-8 flex flex-col items-center text-center gap-3`}
      >
        <div className="flex flex-wrap items-center justify-center gap-2 max-w-full">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="bg-paper text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[12.5px] sm:text-[13px] rounded-full px-3.5 py-1.5 min-h-[32px] inline-flex items-center gap-1.5 spring-pill shrink-0"
          >
            <Home className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Home</span>
          </a>
          <span className="bg-paper/85 text-midnight-mouth font-[var(--font-mono)] font-semibold text-[11px] sm:text-[11.5px] leading-snug rounded-[10px] px-3 py-1.5 max-w-full break-words">
            Last Updated: December 20, 2026 · Privacy &amp; Legal Transparency Center
          </span>
        </div>

        <h1 className="font-[var(--font-wallop)] font-extrabold text-[24px] sm:text-[36px] lg:text-[44px] leading-[1.06] tracking-[-0.03em] text-midnight-mouth max-w-4xl">
          {activeTab === 'privacy' && 'Privacy Policy & Global Data Protection'}
          {activeTab === 'privacy-requests' && 'Privacy Controls & Grievance Redressal Center'}
          {activeTab === 'terms' && 'Terms of Service & Global Legal Terms'}
        </h1>

        <p className="font-[var(--font-inter)] text-[13.5px] sm:text-[15px] leading-[1.5] text-ink max-w-2xl">
          {activeTab === 'privacy' &&
            'Built with zero user accounts, zero cookies, and zero ad networks. Uses cookieless Cloudflare Web Analytics and self-hosted fonts/logos. Aligned with India’s Digital Personal Data Protection Act (DPDP Act, 2023) & IT Act 2000, United States Federal & State Privacy Laws (CCPA/CPRA, VCDPA, CPA, CTDPA, TDPSA, COPPA), EU/UK GDPR, Brazil LGPD, and Canada PIPEDA.'}
          {activeTab === 'privacy-requests' &&
            'Inspect, export as PDF, or erase your local browser storage in one click, review our no-sale/no-share commitment, and view our grievance and contact channels.'}
          {activeTab === 'terms' &&
            'Terms of Service governing public use of the FreeStack open-source informational directory, source citations, community catalog corrections, and third-party outbound links.'}
        </p>

        {/* Top Legal Section Switcher Tabs */}
        <div
          role="tablist"
          aria-label="Legal and compliance pages"
          className="mt-1 inline-flex flex-wrap items-center justify-center bg-paper p-1.5 rounded-[16px] sm:rounded-full border border-midnight-mouth/10 gap-1 max-w-full"
        >
          {[
            { id: 'privacy', label: 'Privacy Policy', path: '/privacy', icon: ShieldCheck },
            {
              id: 'privacy-requests',
              label: 'Privacy & Data Controls',
              path: '/privacy-requests',
              icon: UserCheck,
            },
            { id: 'terms', label: 'Terms of Service', path: '/terms', icon: Scale },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <a
                key={tab.id}
                href={tab.path}
                role="tab"
                aria-selected={active}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(tab.path);
                }}
                className={`inline-flex items-center justify-center gap-1.5 font-[var(--font-wallop)] font-semibold text-[12px] sm:text-[13.5px] rounded-[12px] sm:rounded-full px-3.5 sm:px-4 py-2 min-h-[36px] filter-pill ${
                  active
                    ? 'bg-midnight-mouth text-daylight shadow-xs'
                    : 'text-midnight-mouth hover:bg-sunshine-yellow/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </a>
            );
          })}
        </div>
      </section>

      {/* Interactive Jurisdiction Compliance Bar */}
      <section
        aria-label="Jurisdiction compliance overview"
        className="bg-daylight rounded-[20px] sm:rounded-[24px] p-4 sm:p-5 flex flex-col gap-3.5 border border-midnight-mouth/8"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Globe className="w-4 h-4 text-midnight-mouth shrink-0" aria-hidden="true" />
            <h2 className="font-[var(--font-wallop)] font-bold text-[15px] sm:text-[16px] text-midnight-mouth">
              Select Jurisdiction Framework (India, USA, EU/UK &amp; Global)
            </h2>
          </div>
          <span className="font-[var(--font-mono)] text-[11px] sm:text-[11.5px] leading-snug text-ink/80 bg-paper px-3 py-1 rounded-[8px] border border-midnight-mouth/8 max-w-full">
            Our target response times: {currentSpec.ackWindowHours}h Ack · {currentSpec.resolutionDays}d Resolution
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {(Object.keys(JURISDICTION_SPECS) as LegalJurisdiction[]).map((key) => {
            const spec = JURISDICTION_SPECS[key];
            const active = selectedJurisdiction === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedJurisdiction(key)}
                className={`rounded-[14px] p-3 text-left flex flex-col justify-between gap-1.5 filter-pill cursor-pointer border ${
                  active
                    ? 'bg-grass-green/25 text-midnight-mouth border-grass-green ring-1 ring-grass-green/60 shadow-xs'
                    : 'bg-paper text-midnight-mouth border-midnight-mouth/8 hover:bg-sunshine-yellow/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-[var(--font-wallop)] font-bold text-[13px] leading-snug">
                    {spec.shortLabel}
                  </span>
                  {active && (
                    <span className="bg-grass-green text-midnight-mouth text-[10.5px] font-[var(--font-wallop)] font-bold px-2 py-0.5 rounded-[6px] shrink-0">
                      Active
                    </span>
                  )}
                </div>
                <span className="font-[var(--font-inter)] text-[11.5px] text-ink/85 line-clamp-2">
                  {spec.primaryLaws[0]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="bg-paper rounded-[16px] p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-3 gap-3.5 border border-midnight-mouth/6">
          <div>
            <span className="font-[var(--font-wallop)] font-semibold text-[11px] uppercase tracking-wider text-ink/65">
              Maintainer &amp; Privacy Contact
            </span>
            <p className="font-[var(--font-wallop)] font-bold text-[13.5px] text-midnight-mouth mt-0.5">
              {currentSpec.officerTitle}
            </p>
            <p className="font-[var(--font-inter)] text-[12px] text-ink/85 mt-0.5">
              <a
                href={`mailto:${currentSpec.officerEmail}?subject=${encodeURIComponent('[Privacy / Grievance Request] FreeStack')}`}
                className="font-[var(--font-mono)] font-semibold text-midnight-mouth underline underline-offset-2 hover:opacity-80 break-all"
              >
                {currentSpec.officerEmail}
              </a>
            </p>
            <p className="font-[var(--font-inter)] text-[12px] text-ink/80 mt-0.5">
              Target response: {currentSpec.ackWindowHours}h Ack · {currentSpec.resolutionDays}d Resolution
            </p>
          </div>
          <div>
            <span className="font-[var(--font-wallop)] font-semibold text-[11px] uppercase tracking-wider text-ink/65">
              Primary Enacted Statutes Covered
            </span>
            <ul className="font-[var(--font-inter)] text-[12px] text-ink/90 mt-0.5 list-disc pl-4 space-y-0.5">
              {currentSpec.primaryLaws.slice(0, 2).map((law) => (
                <li key={law}>{law}</li>
              ))}
            </ul>
          </div>
          <div>
            <span className="font-[var(--font-wallop)] font-semibold text-[11px] uppercase tracking-wider text-ink/65">
              Supervisory / Appellate Authority
            </span>
            <p className="font-[var(--font-inter)] font-medium text-[12.5px] text-midnight-mouth mt-0.5">
              {currentSpec.authorityName}
            </p>
          </div>
        </div>
      </section>

      {/* =====================================================================
          TAB 1: PRIVACY POLICY (/privacy)
         ===================================================================== */}
      {activeTab === 'privacy' && (
        <div
          data-testid="privacy-policy-content"
          className="flex flex-col gap-5 card-enter"
        >
          {/* Key Privacy Highlights */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              {
                title: 'Zero Accounts or Cookies',
                desc: `Browse all ${formatCatalogCount(
                  CATALOG_TOTAL_OFFERS
                )} developer offers, quotas, and source citations publicly without signing up. Live responses set 0 Set-Cookie headers.`,
              },
              {
                title: 'Cookieless Analytics Only',
                desc: 'Fonts and provider logos are self-hosted. Cloudflare Pages injects cookieless Cloudflare Web Analytics (static.cloudflareinsights.com) and same-origin /.webmcp/bridge.js for traffic/performance metrics and agent interop. No ad networks or cross-site tracking cookies are used.',
              },
              {
                title: 'No On-Site PII Forms',
                desc: 'FreeStack has no login walls or backend contact forms. The Report Issue dialog drafts a client-side email (mailto:), public GitHub Issue link, or clipboard copy that you choose to send yourself.',
              },
              {
                title: 'Hosting Logs & Public MCP',
                desc: 'Cloudflare processes standard HTTP request metadata for delivery and DDoS mitigation. Natural-language queries sent to the optional public MCP search endpoint are processed by Cloudflare AI Search (search.ai.cloudflare.com).',
              },
            ].map((card) => (
              <div
                key={card.title}
                className="bg-daylight rounded-[18px] p-4 flex flex-col gap-1.5 border border-midnight-mouth/6"
              >
                <h3 className="font-[var(--font-wallop)] font-bold text-[15px] text-midnight-mouth">
                  {card.title}
                </h3>
                <p className="font-[var(--font-inter)] text-[13px] leading-[1.45] text-ink/85">
                  {card.desc}
                </p>
              </div>
            ))}
          </section>

          {/* Detailed Clauses */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 flex flex-col gap-4">
              {/* 1. India Specific Privacy Notice */}
              <article className="bg-daylight rounded-[20px] p-4 sm:p-6 flex flex-col gap-3 border border-midnight-mouth/8">
                <div className="flex flex-col items-start gap-2">
                  <span className="inline-flex items-center max-w-full rounded-[8px] bg-tangerine text-[#101014] font-[var(--font-wallop)] font-bold text-[11px] sm:text-[11.5px] leading-snug tracking-[0.04em] uppercase px-3 py-1 whitespace-normal break-words">
                    India Law
                  </span>
                  <h2 className="font-[var(--font-wallop)] font-bold text-[17px] sm:text-[20px] leading-[1.25] text-midnight-mouth">
                    1. India Compliance: DPDP Act, 2023 &amp; IT Act, 2000
                  </h2>
                </div>
                <p className="font-[var(--font-inter)] text-[13.5px] sm:text-[14px] leading-[1.55] text-ink/90">
                  For users located in the Republic of India, FreeStack is engineered under data minimization principles so that browsing the directory requires <strong>no personal data</strong>. To the limited extent any personal data is voluntarily shared with the maintainer via external statutory communication channels (such as GitHub Issues or security notices), FreeStack aligns with the <strong>Digital Personal Data Protection Act, 2023 (DPDP Act)</strong>, the <strong>Information Technology Act, 2000</strong>, the <strong>IT (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011 (SPDI Rules)</strong>, the <strong>IT (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021</strong>, and applicable <strong>CERT-In Directions (2022)</strong>.
                </p>
                <div className="bg-paper rounded-[14px] p-3.5 sm:p-4 flex flex-col gap-2">
                  <h3 className="font-[var(--font-wallop)] font-bold text-[14px] sm:text-[14.5px] text-midnight-mouth">
                    Your Statutory Rights as a Data Principal in India (Sections 11–14, DPDP Act 2023):
                  </h3>
                  <ul className="font-[var(--font-inter)] text-[13px] leading-[1.5] text-ink list-disc pl-5 space-y-1.5">
                    <li>
                      <strong>Right to Access Information (Section 11):</strong> Inspect and export a portable PDF summary of your local browser storage at any time on the Privacy &amp; Data Controls page.
                    </li>
                    <li>
                      <strong>Right to Correction &amp; Erasure (Section 12):</strong> Permanently clear all local FreeStack browser data in one click or request removal of any voluntary public catalog report via our official repository channel.
                    </li>
                    <li>
                      <strong>Right of Grievance Redressal (Section 13 &amp; IT Rules Rule 3(2)):</strong> Formal grievances sent to the maintainer are targeted for acknowledgement within <strong>24 hours</strong> and resolution within <strong>15 days</strong> prior to escalation to the <strong>Data Protection Board of India (DPBI)</strong>.
                    </li>
                    <li>
                      <strong>Right to Nominate (Section 14) &amp; Eighth Schedule Languages (Section 5(3)):</strong> Statutory notices and rights apply without restriction, and users may communicate through our public contact channel to exercise nomination or translated notice requests.
                    </li>
                  </ul>
                </div>
              </article>

              {/* 2. United States Privacy Notice */}
              <article className="bg-daylight rounded-[20px] p-4 sm:p-6 flex flex-col gap-3 border border-midnight-mouth/8">
                <div className="flex flex-col items-start gap-2">
                  <span className="inline-flex items-center max-w-full rounded-[8px] bg-sky-blue text-[#101014] font-[var(--font-wallop)] font-bold text-[11px] sm:text-[11.5px] leading-snug tracking-[0.04em] uppercase px-3 py-1 whitespace-normal break-words">
                    USA Federal &amp; State Law
                  </span>
                  <h2 className="font-[var(--font-wallop)] font-bold text-[17px] sm:text-[20px] leading-[1.25] text-midnight-mouth">
                    2. United States Compliance: CCPA/CPRA, VCDPA, CPA, CTDPA, TDPSA &amp; COPPA
                  </h2>
                </div>
                <p className="font-[var(--font-inter)] text-[13.5px] sm:text-[14px] leading-[1.55] text-ink/90">
                  For residents of the United States—including California (<strong>CCPA / CPRA</strong>, Cal. Civ. Code § 1798.100 et seq.), Virginia (<strong>VCDPA</strong>), Colorado (<strong>CPA</strong>), Connecticut (<strong>CTDPA</strong>), Utah (<strong>UCPA</strong>), Texas (<strong>TDPSA</strong>), Oregon (<strong>OCPA</strong>), Delaware (<strong>DPDPA</strong>), and all other US states—FreeStack extends full statutory privacy protections to every US visitor automatically.
                </p>
                <div className="bg-paper rounded-[14px] p-3.5 sm:p-4 flex flex-col gap-2">
                  <h3 className="font-[var(--font-wallop)] font-bold text-[14px] sm:text-[14.5px] text-midnight-mouth">
                    Your US Consumer Privacy Rights &amp; “Notice at Collection”:
                  </h3>
                  <ul className="font-[var(--font-inter)] text-[13px] leading-[1.5] text-ink list-disc pl-5 space-y-1.5">
                    <li>
                      <strong>Categories of Personal Information Collected in Last 12 Months:</strong> Zero passive personal identifiers, zero account profiles, and zero email/name intake forms on the website. Please do not include personal information in optional catalog correction notes.
                    </li>
                    <li>
                      <strong>No Sale or Sharing of Personal Information:</strong> We do not sell or share personal information for monetary consideration or cross-context behavioral advertising.
                    </li>
                    <li>
                      <strong>Right to Know, Access, Portability &amp; Delete:</strong> Export your local browser preferences as a PDF or erase them instantaneously from Privacy &amp; Data Controls.
                    </li>
                    <li>
                      <strong>Right to Non-Discrimination &amp; Right to Appeal:</strong> Exercising your privacy rights never degrades access to FreeStack. Any disputed maintainer decision may be escalated to your State Attorney General or the California Privacy Protection Agency (CPPA).
                    </li>
                    <li>
                      <strong>COPPA Compliance (15 U.S.C. §§ 6501–6506):</strong> FreeStack does not knowingly collect personal information from children under 13 years of age.
                    </li>
                  </ul>
                </div>
              </article>

              {/* 3. EU/EEA, UK & Global Privacy Notice */}
              <article className="bg-daylight rounded-[20px] p-4 sm:p-6 flex flex-col gap-3 border border-midnight-mouth/8">
                <div className="flex flex-col items-start gap-2">
                  <span className="inline-flex items-center max-w-full rounded-[8px] bg-grass-green text-[#101014] font-[var(--font-wallop)] font-bold text-[11px] sm:text-[11.5px] leading-snug tracking-[0.04em] uppercase px-3 py-1 whitespace-normal break-words">
                    EU / UK / Global Law
                  </span>
                  <h2 className="font-[var(--font-wallop)] font-bold text-[17px] sm:text-[20px] leading-[1.25] text-midnight-mouth">
                    3. European Union (GDPR), UK GDPR, Brazil (LGPD), Canada (PIPEDA) &amp; Global Laws
                  </h2>
                </div>
                <p className="font-[var(--font-inter)] text-[13.5px] sm:text-[14px] leading-[1.55] text-ink/90">
                  For visitors in the European Economic Area (EEA), the United Kingdom, Switzerland, Brazil, Canada, Singapore, Japan, Australia, and all other international jurisdictions:
                </p>
                <ul className="font-[var(--font-inter)] text-[13px] leading-[1.55] text-ink list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Lawful Basis (GDPR Art. 6):</strong> Public delivery of technical documentation and edge security rate-limiting rely on Legitimate Interests (Art. 6(1)(f)). Bookmarks are stored solely on your own device at your explicit click.
                  </li>
                  <li>
                    <strong>Why There Is No Cookie Consent Pop-Up (ePrivacy Directive Art. 5(3) &amp; UK PECR):</strong> Cookie banners are required for non-essential tracking or advertising cookies. FreeStack sets <strong>0 HTTP cookies</strong>, uses only cookieless Cloudflare Web Analytics (no cross-site ad tracking), and keeps browser storage strictly local on your device.
                  </li>
                  <li>
                    <strong>Data Subject Rights (GDPR Arts. 15–22, LGPD Art. 18, PIPEDA):</strong> Right of access, rectification, erasure (“Right to be Forgotten”), restriction, portable PDF export (Art. 20), objection, and freedom from automated profiling or decision-making.
                  </li>
                </ul>
              </article>
            </div>

            {/* Right Column: Storage Transparency Table & Target Response Times */}
            <aside className="lg:col-span-4 flex flex-col gap-4">
              <div className="bg-daylight rounded-[20px] p-4 sm:p-5 flex flex-col gap-3 border border-midnight-mouth/8">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-midnight-mouth shrink-0" aria-hidden="true" />
                  <h2 className="font-[var(--font-wallop)] font-bold text-[16px] sm:text-[16.5px] text-midnight-mouth">
                    Local Storage &amp; Zero-Cookie Ledger
                  </h2>
                </div>
                <p className="font-[var(--font-inter)] text-[12.5px] leading-[1.45] text-ink/85">
                  FreeStack sets <strong>0 cookies</strong> (first-party or third-party) and runs <strong>0 ad scripts</strong> (Cloudflare Web Analytics is cookieless). Only these three local browser storage keys are used on your device:
                </p>
                <div className="flex flex-col gap-2">
                  {KNOWN_LOCAL_KEYS.map((item) => (
                    <div
                      key={item.key}
                      className="bg-paper rounded-[12px] p-3 flex flex-col gap-1 border border-midnight-mouth/6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <code className="font-[var(--font-mono)] font-semibold text-[11.5px] text-midnight-mouth break-all">
                          {item.key}
                        </code>
                        <span className="font-[var(--font-wallop)] text-[10.5px] bg-daylight px-2 py-0.5 rounded-[6px] text-ink/80 shrink-0">
                          {item.storage}
                        </span>
                      </div>
                      <p className="font-[var(--font-inter)] text-[12px] leading-[1.45] text-ink/85">
                        {item.purpose}
                      </p>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/privacy-requests')}
                  className="mt-1 w-full bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[13px] rounded-full px-4 py-2.5 min-h-[38px] cursor-pointer spring-pill"
                >
                  Open PDF Exporter &amp; Storage Eraser
                </button>
              </div>

              <div className="bg-sunshine-yellow rounded-[20px] p-4 sm:p-5 flex flex-col gap-2.5">
                <div className="flex items-center gap-2 text-midnight-mouth">
                  <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <h3 className="font-[var(--font-wallop)] font-bold text-[15.5px] sm:text-[16px]">
                    Our Target Response Times
                  </h3>
                </div>
                <div className="font-[var(--font-inter)] text-[12.5px] leading-[1.45] text-midnight-mouth space-y-2">
                  <p>
                    <strong>Maintainer &amp; Grievance Contact:</strong>
                    <br />
                    {EDITORIAL_POLICY.editor.name} (Independent Maintainer)
                    <br />
                    <a
                      href={`mailto:${EDITORIAL_POLICY.legalEmail}?subject=${encodeURIComponent('[Takedown / Legal Complaint] FreeStack')}`}
                      className="font-[var(--font-mono)] font-semibold underline underline-offset-2 hover:opacity-80 break-all"
                    >
                      {EDITORIAL_POLICY.legalEmail}
                    </a>
                  </p>
                  <p>
                    These are self-set target response times (not statutory guarantees):
                  </p>
                  <p>
                    <strong>India / Grievance Requests:</strong> 24h target ack · 15d target resolution
                  </p>
                  <p>
                    <strong>United States (State Privacy &amp; Copyright):</strong> 10 business days target ack · 45d target resolution
                  </p>
                  <p>
                    <strong>EU / UK / Global Privacy:</strong> 72h target ack · 30d target resolution
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: PRIVACY & DATA CONTROLS (/privacy-requests)
         ===================================================================== */}
      {activeTab === 'privacy-requests' && (
        <div
          data-testid="privacy-requests-content"
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start card-enter"
        >
          {/* Left Column: Instant Local Data Inspector, PDF Portability Export & One-Click Eraser */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="bg-daylight rounded-[22px] p-4 sm:p-6 flex flex-col gap-3.5 border border-midnight-mouth/8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-[var(--font-wallop)] font-bold text-[18px] sm:text-[20px] text-midnight-mouth">
                  Instant Local Data Inspector &amp; Erasure
                </h2>
                <span className="font-[var(--font-mono)] text-[11px] bg-paper px-2.5 py-1 rounded-[8px] border border-midnight-mouth/8 text-midnight-mouth shrink-0">
                  100% On-Device Self-Service
                </span>
              </div>
              <p className="font-[var(--font-inter)] text-[13px] leading-[1.5] text-ink/85">
                FreeStack does not store personal user profiles or account databases on a server. Your saved tool bookmarks stay strictly on your own device—inspect them, export a portable <strong>PDF</strong> report (GDPR Art. 20 / CCPA / India DPDP Sec. 11), or permanently erase them right now:
              </p>

              {purgedNotice && (
                <div
                  role="status"
                  className="bg-sunshine-yellow text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[12.5px] rounded-[12px] px-3.5 py-2.5"
                >
                  All FreeStack local &amp; session storage keys have been permanently erased from this browser.
                </div>
              )}

              {exportedNotice && (
                <div
                  role="status"
                  className="bg-grass-green/25 border border-grass-green text-midnight-mouth font-[var(--font-wallop)] font-semibold text-[12.5px] rounded-[12px] px-3.5 py-2.5"
                >
                  Your local browser data portability report has been downloaded as a PDF file.
                </div>
              )}

              <div className="flex flex-col gap-2">
                {localStorageSnapshot.map((entry) => (
                  <div
                    key={entry.key}
                    className="bg-paper rounded-[12px] px-3.5 py-2.5 flex flex-col gap-1 border border-midnight-mouth/6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <code className="font-[var(--font-mono)] font-semibold text-[12px] text-midnight-mouth break-all">
                          {entry.key}
                        </code>
                        <span className="font-[var(--font-mono)] text-[10.5px] text-ink/65 bg-daylight px-2 py-0.5 rounded-[6px]">
                          {entry.storage}
                        </span>
                      </div>
                      <span
                        className={`font-[var(--font-mono)] text-[11px] px-2.5 py-0.5 rounded-[6px] shrink-0 ${
                          entry.present
                            ? 'bg-grass-green text-[#101014] font-semibold'
                            : 'bg-daylight text-ink/65'
                        }`}
                      >
                        {entry.present ? entry.valuePreview : 'Empty'}
                      </span>
                    </div>
                    <p className="font-[var(--font-inter)] text-[12px] leading-[1.45] text-ink/80">
                      {entry.purpose}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  data-testid="export-pdf-button"
                  onClick={handleExportPortabilityPdf}
                  className="bg-midnight-mouth hover:opacity-92 text-daylight font-[var(--font-wallop)] font-semibold text-[13px] rounded-full px-4 py-2.5 min-h-[42px] inline-flex items-center justify-center gap-2 spring-pill cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Export PDF (Portability)</span>
                </button>
                <button
                  type="button"
                  data-testid="erase-local-data-button"
                  onClick={handlePurgeAllLocalData}
                  className="bg-tangerine hover:opacity-92 text-[#101014] font-[var(--font-wallop)] font-semibold text-[13px] rounded-full px-4 py-2.5 min-h-[42px] inline-flex items-center justify-center gap-2 spring-pill cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Erase All Local Data</span>
                </button>
              </div>
            </div>

            {/* Direct Statutory Contact & Escalation Channels (Zero-PII Architecture) */}
            <div className="bg-daylight rounded-[22px] p-4 sm:p-6 flex flex-col gap-3 border border-midnight-mouth/8">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-midnight-mouth shrink-0" aria-hidden="true" />
                <h2 className="font-[var(--font-wallop)] font-bold text-[17px] sm:text-[18px] text-midnight-mouth">
                  Official Grievance, Takedown &amp; Privacy Contact Channels
                </h2>
              </div>
              <p className="font-[var(--font-inter)] text-[13px] leading-[1.5] text-ink/85">
                To uphold strict data minimization, FreeStack does <strong>not</strong> host an on-site form collecting your name or email address. For takedown requests, copyright notices, trademark/logo removals, India DPDP/IT Rules grievances, abuse complaints, or privacy inquiries, email us directly or use our verified open-source channels:
              </p>
              <a
                href={`mailto:${EDITORIAL_POLICY.legalEmail}?subject=${encodeURIComponent('[Takedown / Complaint] FreeStack')}`}
                className="bg-sunshine-yellow/75 hover:bg-sunshine-yellow rounded-[14px] p-3.5 sm:p-4 border border-midnight-mouth/12 flex flex-col gap-1 transition-colors"
              >
                <span className="font-[var(--font-wallop)] font-bold text-[14px] text-midnight-mouth inline-flex items-center gap-1.5 flex-wrap">
                  <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Direct Takedown, Grievance &amp; Complaint Email:</span>
                  <span className="font-[var(--font-mono)] underline underline-offset-2 break-all">
                    {EDITORIAL_POLICY.legalEmail}
                  </span>
                </span>
                <span className="font-[var(--font-inter)] text-[12px] text-midnight-mouth/85">
                  Handled by {EDITORIAL_POLICY.editor.name} (Maintainer &amp; Grievance Contact). Send copyright notices, trademark/brand logo removals (48h target), India IT Rules/DPDP grievances (24h target ack), or listing takedown complaints privately.
                </span>
              </a>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href="https://github.com/aniketkolse/FreeStack/issues"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-paper hover:bg-sunshine-yellow/40 rounded-[14px] p-3.5 border border-midnight-mouth/8 flex flex-col gap-1 transition-colors"
                >
                  <span className="font-[var(--font-wallop)] font-bold text-[13.5px] text-midnight-mouth inline-flex items-center gap-1.5">
                    <span>GitHub Public Maintainer Channel</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </span>
                  <span className="font-[var(--font-inter)] text-[12px] text-ink/80">
                    Submit catalog corrections, trademark/copyright takedowns, or compliance notices openly.
                  </span>
                </a>
                <a
                  href="/.well-known/security.txt"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-paper hover:bg-sunshine-yellow/40 rounded-[14px] p-3.5 border border-midnight-mouth/8 flex flex-col gap-1 transition-colors"
                >
                  <span className="font-[var(--font-wallop)] font-bold text-[13.5px] text-midnight-mouth inline-flex items-center gap-1.5">
                    <span>Security &amp; Legal Disclosure Policy</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </span>
                  <span className="font-[var(--font-inter)] text-[12px] text-ink/80">
                    View RFC 9116 security contact metadata ({EDITORIAL_POLICY.securityEmail}) and disclosure timelines.
                  </span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Locked US Do Not Sell/Share + GPC Enforcement & Zero-Cookie Notice */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* US Do Not Sell or Share / Global Privacy Control (Locked Always-On) */}
            <div
              data-testid="us-gpc-optout-card"
              className="bg-daylight rounded-[22px] p-4 sm:p-5 flex flex-col gap-3.5 border border-midnight-mouth/8"
            >
              <div className="flex flex-col items-start gap-2">
                <span className="inline-flex items-center max-w-full rounded-[8px] bg-sky-blue text-[#101014] font-[var(--font-wallop)] font-bold text-[11px] leading-snug tracking-[0.04em] uppercase px-3 py-1">
                  CCPA / CPRA &amp; US State Privacy
                </span>
                <h3 className="font-[var(--font-wallop)] font-bold text-[17px] text-midnight-mouth leading-[1.25]">
                  US “Do Not Sell or Share” &amp; GPC Signal
                </h3>
              </div>

              <p className="font-[var(--font-inter)] text-[12.5px] leading-[1.5] text-ink/85">
                We do not sell or share personal information for monetary consideration or cross-context behavioral advertising.
              </p>

              {/* Opt-Out Status Row */}
              <div className="flex flex-col gap-2">
                <div className="bg-paper rounded-[14px] p-3.5 border border-grass-green/70 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-[var(--font-wallop)] font-bold text-[13px] text-midnight-mouth">
                      Do Not Sell or Share
                    </span>
                    <span
                      className="inline-flex items-center gap-1.5 rounded-[8px] bg-grass-green text-[#101014] font-[var(--font-wallop)] font-bold text-[11px] px-2.5 py-1 select-none shrink-0"
                    >
                      <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>No Sale / No Sharing</span>
                    </span>
                  </div>
                  <p className="font-[var(--font-inter)] text-[12px] leading-[1.45] text-ink/80">
                    FreeStack never sells, rents, or shares personal information with data brokers or ad networks.
                  </p>
                </div>

                <div className="bg-paper rounded-[14px] p-3.5 border border-grass-green/70 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-[var(--font-wallop)] font-bold text-[13px] text-midnight-mouth">
                      Browser GPC Signal (<code className="font-[var(--font-mono)] text-[11.5px]">navigator.globalPrivacyControl</code>)
                    </span>
                    <span
                      className="inline-flex items-center gap-1.5 rounded-[8px] bg-grass-green text-[#101014] font-[var(--font-wallop)] font-bold text-[11px] px-2.5 py-1 select-none shrink-0"
                    >
                      <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{browserGpcDetected ? 'Detected' : 'Not Detected'}</span>
                    </span>
                  </div>
                  <p className="font-[var(--font-inter)] text-[12px] leading-[1.45] text-ink/80">
                    <strong>Local Counters:</strong>{' '}
                    {browserGpcDetected
                      ? 'GPC signal detected in this browser — local session funnel counters are skipped.'
                      : 'No GPC signal detected — local session funnel counters still send zero network requests.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Zero-Cookie Banner Transparency Card */}
            <div className="bg-sunshine-yellow/85 rounded-[22px] p-4 sm:p-5 flex flex-col gap-2 border border-midnight-mouth/10">
              <div className="flex items-center gap-2 text-midnight-mouth">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <h3 className="font-[var(--font-wallop)] font-bold text-[15.5px]">
                  Why FreeStack Has No Cookie Pop-Up
                </h3>
              </div>
              <p className="font-[var(--font-inter)] text-[12.5px] leading-[1.5] text-midnight-mouth/90">
                FreeStack sets <strong>0 HTTP cookies</strong> and runs <strong>0 ad scripts</strong>. Cloudflare Web Analytics is cookieless (no cross-site tracking cookies), and local browser storage holds only your optional bookmarks, chunk-reload guard, and in-tab counter.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: TERMS OF SERVICE (/terms)
         ===================================================================== */}
      {activeTab === 'terms' && (
        <div
          data-testid="terms-of-service-content"
          className="flex flex-col gap-5 card-enter"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 flex flex-col gap-4">
              {/* 1. Scope & Nature of Service */}
              <article className="bg-daylight rounded-[20px] p-4 sm:p-6 flex flex-col gap-2.5 border border-midnight-mouth/8">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-midnight-mouth shrink-0" aria-hidden="true" />
                  <h2 className="font-[var(--font-wallop)] font-bold text-[17px] sm:text-[20px] leading-[1.25] text-midnight-mouth">
                    1. Acceptance of Terms &amp; Informational Nature of FreeStack
                  </h2>
                </div>
                <p className="font-[var(--font-inter)] text-[13.5px] sm:text-[14px] leading-[1.55] text-ink/90">
                  By accessing or using FreeStack, you agree to be bound by these Terms of Service and our Privacy Policy. FreeStack is an independent, open-source (AGPL-3.0), public, source-cited informational directory cataloging free tiers, APIs, Model Context Protocol (MCP) servers, open-source developer tools, learning resources, and academic benefits offered by third-party providers.
                </p>
                <p className="font-[var(--font-inter)] text-[13.5px] sm:text-[14px] leading-[1.55] text-ink/90">
                  <strong>No Billing or Contractual Relationship with Third-Party Providers:</strong> FreeStack is not a cloud reseller, broker, or agent of any listed provider. When you click an external link to an official provider (such as Google Cloud, GitHub, Cloudflare, Supabase, Groq, or Microsoft Azure), your use of that service is governed exclusively by that provider&apos;s own Terms of Service and billing agreements.
                </p>
              </article>

              {/* 2. Verification Disclaimer & "Verify Before Use" Rule */}
              <article className="bg-daylight rounded-[20px] p-4 sm:p-6 flex flex-col gap-2.5 border border-midnight-mouth/8">
                <h2 className="font-[var(--font-wallop)] font-bold text-[17px] sm:text-[20px] leading-[1.25] text-midnight-mouth">
                  2. Quotas, Card Policies &amp; “Verify Before Use” Disclaimer
                </h2>
                <p className="font-[var(--font-inter)] text-[13.5px] sm:text-[14px] leading-[1.55] text-ink/90">
                  While every verified record on FreeStack cites official HTTPS documentation, third-party providers may modify their free quotas, rate limits, regional restrictions, student eligibility criteria, or credit-card requirements at any time without notice to FreeStack. You are solely responsible for verifying current pricing and billing thresholds on the provider&apos;s official website before deploying workloads or entering payment credentials.
                </p>
              </article>

              {/* 3. Trademarks, Nominative Fair Use & Brand Owner Removal Policy */}
              <article className="bg-daylight rounded-[20px] p-4 sm:p-6 flex flex-col gap-3 border border-midnight-mouth/8">
                <h2 className="font-[var(--font-wallop)] font-bold text-[17px] sm:text-[20px] leading-[1.25] text-midnight-mouth">
                  3. Official Logos, Trademarks, Nominative Fair Use &amp; Brand Owner Removal Policy
                </h2>
                <p className="font-[var(--font-inter)] text-[13.5px] sm:text-[14px] leading-[1.55] text-ink/90">
                  All third-party company names, brand marks, and official product logos displayed on FreeStack remain the exclusive property of their respective trademark and copyright owners. They are used strictly for <strong>nominative fair-use identification</strong> of each provider&apos;s own publicly available developer offering under applicable laws in India (<strong>Trade Marks Act, 1999 Section 30(2)(d)</strong>), the United States (<strong>Lanham Act, 15 U.S.C. § 1115(b)(4)</strong>), the European Union &amp; UK (<strong>EU Trade Mark Regulation Art. 14(1)(c)</strong>), and international conventions. FreeStack claims no ownership over third-party marks and implies no affiliation, sponsorship, or endorsement.
                </p>
                <div className="bg-paper rounded-[14px] p-3.5 sm:p-4 flex flex-col gap-2">
                  <h3 className="font-[var(--font-wallop)] font-bold text-[14px] sm:text-[14.5px] text-midnight-mouth">
                    Logo Licensing Rules &amp; 48-Hour Brand Owner Opt-Out:
                  </h3>
                  <ul className="font-[var(--font-inter)] text-[13px] leading-[1.5] text-ink list-disc pl-5 space-y-1.5">
                    <li>
                      <strong>Excluded from AGPL-3.0:</strong> Third-party brand logos in <code className="font-[var(--font-mono)] text-[12px]">public/logos/</code> are <strong>expressly excluded</strong> from FreeStack&apos;s AGPL-3.0 open-source license grant and may not be redistributed or reused outside nominative identification without the trademark owner&apos;s permission.
                    </li>
                    <li>
                      <strong>Icon &amp; Font Attribution:</strong> Generic UI and category icons derive from Lucide Icons (ISC) and Simple Icons (CC0 1.0, subject to brand guidelines); self-hosted fonts use SIL OFL-1.1; FreeStack&apos;s custom stickers are original works © 2026 FreeStack Team.
                    </li>
                    <li>
                      <strong>48-Hour Brand Owner Update or Removal:</strong> If you are a trademark holder or authorized brand representative and would like your logo updated to an official press-kit file or removed entirely (replaced with a neutral category icon), email{' '}
                      <a
                        href={`mailto:${EDITORIAL_POLICY.legalEmail}?subject=${encodeURIComponent('[Brand/Trademark Request] FreeStack')}`}
                        className="font-semibold text-midnight-mouth underline underline-offset-2 hover:opacity-80"
                      >
                        {EDITORIAL_POLICY.legalEmail}
                      </a>
                      , open a request via our{' '}
                      <a
                        href="https://github.com/aniketkolse/FreeStack/issues"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-midnight-mouth underline underline-offset-2 hover:opacity-80"
                      >
                        GitHub Maintainer Channel
                      </a>
                      , or see our{' '}
                      <a
                        href="/.well-known/security.txt"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-midnight-mouth underline underline-offset-2 hover:opacity-80"
                      >
                        Legal &amp; Security Contact
                      </a>
                      . Valid requests are actioned within <strong>48 hours</strong>.
                    </li>
                  </ul>
                </div>
              </article>

              {/* 4. India Specific Legal Terms */}
              <article className="bg-daylight rounded-[20px] p-4 sm:p-6 flex flex-col gap-3 border border-midnight-mouth/8">
                <div className="flex flex-col items-start gap-2">
                  <span className="inline-flex items-center max-w-full rounded-[8px] bg-tangerine text-[#101014] font-[var(--font-wallop)] font-bold text-[11px] sm:text-[11.5px] leading-snug tracking-[0.04em] uppercase px-3 py-1 whitespace-normal break-words">
                    India Legal Provisions
                  </span>
                  <h2 className="font-[var(--font-wallop)] font-bold text-[17px] sm:text-[20px] leading-[1.25] text-midnight-mouth">
                    4. India Law: IT Act 2000, Intermediary Guidelines 2021 &amp; Indian Contract Act 1872
                  </h2>
                </div>
                <ul className="font-[var(--font-inter)] text-[13px] sm:text-[13.5px] leading-[1.55] text-ink/90 list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>Electronic Record (IT Act, 2000):</strong> This document is an electronic record in terms of the Information Technology Act, 2000 and rules thereunder as applicable and does not require any physical or digital signatures.
                  </li>
                  <li>
                    <strong>User Obligations under Rule 3(1)(b) of IT (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021:</strong> When submitting community catalog corrections or resource links, you shall not host, display, upload, modify, publish, transmit, store, update, or share any information that belongs to another person without right, is defamatory, obscene, invasive of privacy, infringes any patent/trademark/copyright, deceives or misleads the addressee, contains software viruses or malicious code, or threatens the unity, integrity, defence, security or sovereignty of India.
                  </li>
                  <li>
                    <strong>Intermediary Safe Harbour (Section 79, IT Act 2000):</strong> With respect to third-party links and directory listings, FreeStack operates as an information curator/intermediary and responds promptly to lawful takedown notices or grievances emailed to{' '}
                    <a
                      href={`mailto:${EDITORIAL_POLICY.legalEmail}?subject=${encodeURIComponent('[India IT Rules / Takedown Notice] FreeStack')}`}
                      className="font-semibold text-midnight-mouth underline underline-offset-2 hover:opacity-80"
                    >
                      {EDITORIAL_POLICY.legalEmail}
                    </a>{' '}
                    within 24 hours.
                  </li>
                </ul>
              </article>

              {/* 5. United States Specific Legal Terms */}
              <article className="bg-daylight rounded-[20px] p-4 sm:p-6 flex flex-col gap-3 border border-midnight-mouth/8">
                <div className="flex flex-col items-start gap-2">
                  <span className="inline-flex items-center max-w-full rounded-[8px] bg-sky-blue text-[#101014] font-[var(--font-wallop)] font-bold text-[11px] sm:text-[11.5px] leading-snug tracking-[0.04em] uppercase px-3 py-1 whitespace-normal break-words">
                    USA Legal Provisions
                  </span>
                  <h2 className="font-[var(--font-wallop)] font-bold text-[17px] sm:text-[20px] leading-[1.25] text-midnight-mouth">
                    5. United States Law: Section 230, Copyright Takedowns &amp; Warranty Disclaimers
                  </h2>
                </div>
                <ul className="font-[var(--font-inter)] text-[13px] sm:text-[13.5px] leading-[1.55] text-ink/90 list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>47 U.S.C. § 230 Protection:</strong> FreeStack is an interactive computer service cataloging third-party provider offerings and documentation. FreeStack shall not be treated as the publisher or speaker of any information provided by third-party information content providers.
                  </li>
                  <li>
                    <strong>Copyright Takedown Requests:</strong> If you believe any content or metadata on FreeStack infringes your copyright, please send a written notice identifying the affected URL, your copyright claim, and contact details to{' '}
                    <a
                      href={`mailto:${EDITORIAL_POLICY.legalEmail}?subject=${encodeURIComponent('[Copyright Takedown Notice] FreeStack')}`}
                      className="font-semibold text-midnight-mouth underline underline-offset-2 hover:opacity-80"
                    >
                      {EDITORIAL_POLICY.legalEmail}
                    </a>{' '}
                    or through our GitHub maintainer channel listed in Privacy &amp; Data Controls.
                  </li>
                  <li>
                    <strong>“AS-IS” Disclaimer of Warranties &amp; Limitation of Liability:</strong> TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW IN THE UNITED STATES, INDIA, AND GLOBALLY, FREESTACK IS PROVIDED “AS IS” AND “AS AVAILABLE” WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, OR NON-INFRINGEMENT. IN NO EVENT SHALL FREESTACK OR ITS CONTRIBUTORS BE LIABLE FOR ANY INDIRECT, INCIDENTAL, CONSEQUENTIAL, OR UNEXPECTED CLOUD BILLING DAMAGES.
                  </li>
                </ul>
              </article>

              {/* 6. EU/UK/Global Terms, Open-Source License & Acceptable Use */}
              <article className="bg-daylight rounded-[20px] p-4 sm:p-6 flex flex-col gap-3 border border-midnight-mouth/8">
                <div className="flex flex-col items-start gap-2">
                  <span className="inline-flex items-center max-w-full rounded-[8px] bg-grass-green text-[#101014] font-[var(--font-wallop)] font-bold text-[11px] sm:text-[11.5px] leading-snug tracking-[0.04em] uppercase px-3 py-1 whitespace-normal break-words">
                    EU / UK &amp; Global Provisions
                  </span>
                  <h2 className="font-[var(--font-wallop)] font-bold text-[17px] sm:text-[20px] leading-[1.25] text-midnight-mouth">
                    6. Open-Source License (AGPL-3.0), Acceptable Use &amp; Mandatory Consumer Rights
                  </h2>
                </div>
                <ul className="font-[var(--font-inter)] text-[13px] sm:text-[13.5px] leading-[1.55] text-ink/90 list-disc pl-5 space-y-1.5">
                  <li>
                    <strong>AGPL-3.0 Open-Source Software License (Third-Party Logos Excluded):</strong> FreeStack&apos;s original source code and curated catalog metadata are published under the GNU Affero General Public License v3.0 (<code className="font-[var(--font-mono)] text-[12px]">AGPL-3.0-only</code>). Third-party trademarks, logos in <code className="font-[var(--font-mono)] text-[12px]">public/logos/</code>, and documentation quotes are expressly excluded from AGPL-3.0 and remain the exclusive property of their respective owners (see <code className="font-[var(--font-mono)] text-[12px]">TRADEMARKS.md</code> and <code className="font-[var(--font-mono)] text-[12px]">THIRD_PARTY_NOTICES.md</code>).
                  </li>
                  <li>
                    <strong>Acceptable Automated Access &amp; Rate Limits:</strong> Responsible crawlers and AI assistants are welcome to consume public endpoints subject to <code className="font-[var(--font-mono)] text-[12px]">/robots.txt</code>, <code className="font-[var(--font-mono)] text-[12px]">/llms.txt</code>, and hosting rate limits. Abusive scraping or DDoS attempts are prohibited.
                  </li>
                  <li>
                    <strong>Non-Waivable Statutory Protections:</strong> Nothing in these Terms excludes or limits any mandatory consumer or data protection rights under EU/UK law (including Rome I Regulation Art. 6) or your country of habitual residence.
                  </li>
                </ul>
              </article>
            </div>

            {/* Right Column: Governing Law Matrix & Quick Actions */}
            <aside className="lg:col-span-4 flex flex-col gap-4">
              <div className="bg-daylight rounded-[20px] p-4 sm:p-5 flex flex-col gap-3 border border-midnight-mouth/8">
                <div className="flex items-center gap-2">
                  <Gavel className="w-4 h-4 text-midnight-mouth shrink-0" aria-hidden="true" />
                  <h3 className="font-[var(--font-wallop)] font-bold text-[16px] sm:text-[16.5px] text-midnight-mouth">
                    Governing Law &amp; Venue by Region
                  </h3>
                </div>
                <div className="flex flex-col gap-2.5 font-[var(--font-inter)] text-[12.5px] leading-[1.45] text-ink/90">
                  <div className="bg-paper rounded-[12px] p-3">
                    <strong className="text-midnight-mouth block mb-0.5">
                      1. Users in the Republic of India
                    </strong>
                    Governed by the laws of the Republic of India (Indian Contract Act, 1872, IT Act, 2000, and DPDP Act, 2023), with direct grievance contact via the project maintainer ({EDITORIAL_POLICY.editor.name} · {EDITORIAL_POLICY.legalEmail}) and statutory escalation to the Data Protection Board of India.
                  </div>
                  <div className="bg-paper rounded-[12px] p-3">
                    <strong className="text-midnight-mouth block mb-0.5">
                      2. Users in the United States of America
                    </strong>
                    Governed by US Federal Law and the laws of the State of California / Delaware, preserving all mandatory state consumer privacy remedies under CCPA/CPRA, VCDPA, CPA, CTDPA, and TDPSA.
                  </div>
                  <div className="bg-paper rounded-[12px] p-3">
                    <strong className="text-midnight-mouth block mb-0.5">
                      3. Users in the EU/EEA, UK &amp; Rest of World
                    </strong>
                    Nothing in these Terms limits or waives any non-waivable statutory consumer protection or data protection rights under the laws of your country of habitual residence (including EU Rome I Regulation Art. 6 &amp; GDPR).
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/privacy-requests')}
                  className="mt-1 w-full bg-midnight-mouth text-daylight font-[var(--font-wallop)] font-semibold text-[13px] rounded-full px-4 py-2.5 min-h-[38px] cursor-pointer spring-pill"
                >
                  Open Privacy &amp; Data Controls
                </button>
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
