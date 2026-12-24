import type { CategoryColorToken } from '../../types/resource.ts';
import type { SeoFaqItem } from './faqs.ts';

export interface BadgeOption {
  id: 'listed' | 'verified' | 'no-card';
  label: string;
  description: string;
  svgPath: string;
  alt: string;
  width: number;
  height: number;
}

export const BADGE_OPTIONS: readonly BadgeOption[] = [
  {
    id: 'listed',
    label: 'Listed on FreeStack',
    description: 'Clean pill badge for any open-source repository, MCP server, API, or SaaS free tier.',
    svgPath: '/badges/listed-on-freestack.svg',
    alt: 'Listed on FreeStack',
    width: 166,
    height: 24,
  },
  {
    id: 'verified',
    label: 'Verified Free Tier',
    description: 'Highlight that your listing is link-verified against official HTTPS documentation.',
    svgPath: '/badges/verified-free-tier.svg',
    alt: 'FreeStack: Verified Free Tier',
    width: 188,
    height: 24,
  },
  {
    id: 'no-card',
    label: 'No Card Required',
    description: 'Signal to developers immediately that they can start without entering a billing card.',
    svgPath: '/badges/no-credit-card.svg',
    alt: 'FreeStack: No Card Required',
    width: 182,
    height: 24,
  },
];

export interface AlternativeHubDefinition {
  slug: string;
  targetName: string;
  title: string;
  description: string;
  heading: string;
  summary: string;
  editorialNote: string;
  accentColor: CategoryColorToken;
  offerSlugs: readonly string[];
  faqs: readonly SeoFaqItem[];
}

export const ALTERNATIVE_HUBS: readonly AlternativeHubDefinition[] = [
  {
    slug: 'claude-code',
    targetName: 'Claude Code',
    title: 'Free Claude Code Alternatives (2026) | FreeStack',
    description:
      'Replace Claude Code for $0 with verified open-source coding agents and free gateways: OpenCode Zen, Aider, Cline, Kilo AI, and Continue.',
    heading: 'Free Claude Code Alternatives for Agentic Coding',
    summary:
      'Open-source terminal and IDE coding agents you can pair with free LLM APIs to edit files, run commands, and review diffs at $0 cost.',
    editorialNote:
      'Pair Aider (Git-aware terminal coding) or OpenCode Zen (free coding gateway) with Cline, Kilo AI, and Continue in VS Code when you want agentic workflows without a monthly Claude subscription. Note: Google ended Gemini CLI consumer free-tier access on June 18, 2026 (directing individual users to Antigravity CLI or an AI Studio API key), and Qwen Code discontinued its free OAuth inference tier on April 15, 2026 (BYOK/paid API key or local models only).',
    accentColor: 'tangerine',
    offerSlugs: [
      'opencode-zen-free-coding-gateway',
      'aider-terminal-ai-pair-programmer',
      'cline-open-source-ide-coding-agent',
      'kilo-ai-opencode-zen-llm7-gateways',
      'continue-open-source-ai-code-assistant',
    ],
    faqs: [
      {
        question: 'What is the closest free alternative to Claude Code?',
        answer:
          'Aider offers Git-aware terminal pair programming similar to Claude Code, while OpenCode Zen and Cline provide free agentic coding workflows powered by zero-cost or bring-your-own LLM APIs.',
      },
      {
        question: 'Do Gemini CLI or Qwen Code still include free consumer tiers?',
        answer:
          'No. Google ended Gemini CLI free individual access on June 18, 2026 (moving personal accounts to Antigravity CLI; enterprise Code Assist and API-key usage continue separately), and Qwen Code discontinued its free OAuth inference tier on April 15, 2026 (use BYOK/API keys or local models instead).',
      },
      {
        question: 'Do these Claude Code alternatives require a credit card?',
        answer:
          'All five listed tools are free and open source or offer no-card free gateways. Check each listing card for current quota and API key rules.',
      },
    ],
  },
  {
    slug: 'cursor',
    targetName: 'Cursor (Grok Build Desktop)',
    title: 'Free Cursor / Grok Build Alternatives | FreeStack',
    description:
      'Cursor rebranded to Grok Build Desktop on Nov 30, 2026 (Free: native Grok/Composer only, no Claude/GPT/Gemini). Compare free open-source alternatives.',
    heading: 'Free Cursor (Grok Build Desktop) Alternatives for AI Coding',
    summary:
      'On November 30, 2026, Cursor rebranded as Grok Build Desktop, restricting its Free/Hobby tier to limited native Grok/Composer models without third-party Claude, GPT, or Gemini access. Compare open-source coding agents you can pair with any free LLM API.',
    editorialNote:
      'Developers look for Cursor (now Grok Build Desktop) alternatives when Free/Hobby limits native models only — third-party frontier models (Claude, GPT, Gemini) are excluded on Free and billed separately on higher paid tiers — or when they prefer open-source editors with bring-your-own keys. Pair Cline, Aider, or Continue with free tiers from Google AI Studio, Groq, Cerebras, or OpenRouter to keep coding costs at $0.',
    accentColor: 'sky-blue',
    offerSlugs: [
      'cline-open-source-ide-coding-agent',
      'aider-terminal-ai-pair-programmer',
      'continue-open-source-ai-code-assistant',
      'cursor-ai-code-editor-free',
      'cursor-pro-student-free',
    ],
    faqs: [
      {
        question: 'What happened to Cursor in November 2026?',
        answer:
          'On November 30, 2026, Cursor officially rebranded as Grok Build Desktop under the Grok ecosystem. The Free ($0) plan includes limited native Grok and Composer model usage only — third-party models like Claude, GPT, and Gemini are excluded on Free.',
      },
      {
        question: 'What is the best open-source alternative to Cursor / Grok Build?',
        answer:
          'Cline (for VS Code agentic editing), Aider (for terminal Git-aware pair programming), and Continue (for IDE autocomplete and chat) are popular open-source alternatives you can connect to free LLM APIs.',
      },
      {
        question: 'Can I use these Cursor alternatives without a credit card?',
        answer:
          'Yes. Open-source extensions like Cline, Aider, and Continue cost $0 to install and work with no-credit-card LLM API tiers indexed in FreeStack.',
      },
    ],
  },
  {
    slug: 'github-copilot',
    targetName: 'GitHub Copilot',
    title: 'Free GitHub Copilot Alternatives | FreeStack',
    description:
      'Compare GitHub Copilot Free (2K completions + AI Credits) with Devin Desktop, Antigravity, Kiro, TRAE, Continue, Cline, Zed & Copilot Student.',
    heading: 'Free GitHub Copilot Alternatives for Developers',
    summary:
      'GitHub Copilot Free gives individuals 2,000 completions/month plus metered AI Credits (1 credit = $0.01 USD, moved June 2026). Compare free AI IDEs, open-source autocomplete extensions, and student programs with honest commercial-use notes.',
    editorialNote:
      'Devin Desktop (formerly Windsurf, rebranded by Cognition June 2, 2026), Kiro (50 credits/mo), TRAE (one-time starter model allowance), and Google Antigravity Free (personal accounts only; commercial use restricted) cover hosted agentic IDEs. Continue, Cline, and Zed stay open source, while verified students can claim GitHub Copilot Student at $0 with monthly AI Credits and auto model selection.',
    accentColor: 'sky-blue',
    offerSlugs: [
      'github-copilot-free',
      'windsurf-agentic-ide-free',
      'google-antigravity-free',
      'kiro-free',
      'trae-free',
      'continue-open-source-ai-code-assistant',
      'cline-open-source-ide-coding-agent',
      'zed-high-performance-editor',
      'github-copilot-pro-students',
    ],
    faqs: [
      {
        question: 'What is included in GitHub Copilot Free?',
        answer:
          'GitHub Copilot Free requires no credit card for individual personal accounts and includes 2,000 code completions/month on entry-level models plus credit-based chat and agent access under GitHub’s June 2026 AI Credits model. The public-code-matching filter is excluded on Free.',
      },
      {
        question: 'Which free GitHub Copilot alternatives are fully open source?',
        answer:
          'Continue, Cline, and Zed are open source, letting you connect free LLM APIs or local models with full transparency and zero seat lock-in.',
      },
      {
        question: 'Are Google Antigravity Free and TRAE Free unrestricted for commercial teams?',
        answer:
          'No—Google Antigravity Free is limited to personal Google Accounts (organizational no-training defaults require Workspace/Cloud), and TRAE Free’s starter model allowance is one-time and non-recurring.',
      },
      {
        question: 'How did GitHub Copilot student access change in June 2026?',
        answer:
          'On June 1, 2026, GitHub transitioned Copilot plans to usage-based GitHub AI Credits (1 credit = $0.01 USD). Verified students still get Copilot Student at $0/month with a monthly AI Credits allowance, auto model selection only, and no third-party agents.',
      },
    ],
  },
  {
    slug: 'codex',
    targetName: 'OpenAI Codex CLI',
    title: 'Free OpenAI Codex CLI Alternatives | FreeStack',
    description:
      'OpenAI Codex CLI is Apache-2.0 open source; cloud coding needs ChatGPT Plus/Pro or an API key. Compare free coding agents and zero-card API gateways.',
    heading: 'Free OpenAI Codex CLI Alternatives',
    summary:
      'OpenAI Codex CLI (`openai/codex`) ships as an Apache-2.0 binary, but using OpenAI frontier models requires a paid ChatGPT Plus/Pro subscription or metered API key (local OSS models work via `--oss` / Ollama).',
    editorialNote:
      'If you do not want to pay for ChatGPT Plus ($20/mo) or OpenAI API token billing—and lack local GPU hardware for `codex --oss`—swap in Apache-2.0/MIT open-source agents paired with free hosted coding gateways. OpenCode Zen routes to free coding models with zero card, while Aider, Cline, and Continue let you bring any free API key (Gemini API, Groq, Cerebras, OpenRouter).',
    accentColor: 'tangerine',
    offerSlugs: [
      'opencode-zen-free-coding-gateway',
      'aider-terminal-ai-pair-programmer',
      'cline-open-source-ide-coding-agent',
      'continue-open-source-ai-code-assistant',
    ],
    faqs: [
      {
        question: 'Is OpenAI Codex CLI free to use?',
        answer:
          'The CLI client (`openai/codex`) is free and open source under Apache-2.0, but hosted OpenAI models require either a ChatGPT Plus/Pro plan or pay-as-you-go `OPENAI_API_KEY` billing. You can run local open-weight models via `--oss` (for example with Ollama) if you have capable hardware.',
      },
      {
        question: 'What is the closest free hosted alternative to Codex CLI?',
        answer:
          'OpenCode Zen provides a free coding gateway with no credit card required, and Aider gives you Git-aware terminal pair programming compatible with free-tier LLM APIs from Google AI Studio, Groq, and OpenRouter.',
      },
      {
        question: 'Do these Codex alternatives require a credit card?',
        answer:
          'No. OpenCode Zen, Aider, Cline, and Continue are all free open-source tools or zero-card gateways; check each listing card for current rate limits and provider rules.',
      },
    ],
  },
  {
    slug: 'gemini-cli',
    targetName: 'Gemini CLI',
    title: 'Free Gemini CLI Alternatives | FreeStack',
    description:
      'Google ended Gemini CLI consumer free access Jun 18, 2026 (moved to Antigravity CLI). Compare free open-source coding agent alternatives.',
    heading: 'Free Gemini CLI Alternatives for Terminal Coding',
    summary:
      'On June 18, 2026, Google stopped serving Gemini CLI requests for individual free consumer accounts, directing personal users to Antigravity CLI (`agy`) or a separate AI Studio API key. Compare open-source coding agents you can run at $0.',
    editorialNote:
      'While enterprise Gemini Code Assist paths and standalone Gemini API keys remain separate, developers looking for an open-source terminal or IDE replacement after the June 18, 2026 consumer cutoff can pair Aider, Cline, or Continue with a free Google AI Studio API key—or use OpenCode Zen for a ready-to-run free coding gateway with zero card required.',
    accentColor: 'sky-blue',
    offerSlugs: [
      'opencode-zen-free-coding-gateway',
      'aider-terminal-ai-pair-programmer',
      'cline-open-source-ide-coding-agent',
      'continue-open-source-ai-code-assistant',
    ],
    faqs: [
      {
        question: 'Did Google shut down the free Gemini CLI tier?',
        answer:
          'Yes—for individual consumer accounts. On June 18, 2026, Google ended Gemini CLI access for personal free, Google AI Pro, and Ultra accounts, transitioning users to Antigravity CLI (`agy`). Enterprise paths and API-key usage remain separate.',
      },
      {
        question: 'Can I still use Gemini free-tier models in Aider, Cline, or Continue?',
        answer:
          'Yes. Generate a no-card Gemini API key in Google AI Studio (within published free RPM/RPD limits) and configure it inside Aider, Cline, or Continue.',
      },
      {
        question: 'Do any of these Gemini CLI alternatives work with zero credit card?',
        answer:
          'All four listed options are open-source tools or zero-card gateways with no upfront billing required. Always review provider data-retention policies before sending private code.',
      },
    ],
  },
  {
    slug: 'chatgpt',
    targetName: 'ChatGPT Plus',
    title: 'Free ChatGPT Alternatives (No Card) | FreeStack',
    description:
      'Compare ChatGPT Free with DeepSeek Chat, Mistral Vibe, Qwen Chat (non-commercial), Gemini API, Ollama, and Open WebUI — privacy & license noted.',
    heading: 'Free ChatGPT Alternatives for Everyday & Dev Work',
    summary:
      'Compare ChatGPT’s no-card free tier against hosted AI assistants and private local runners, with commercial-use, privacy, and data-training defaults clearly flagged.',
    editorialNote:
      'ChatGPT Free covers unlimited everyday text chats (rolling limits on uploads, images, and advanced models). For European hosting, Mistral Vibe Free offers daily allowances — note non-enterprise data is eligible for model training unless opted out in Admin > Vibe > Privacy. Qwen Chat is strictly non-commercial under consumer ToS, and DeepSeek Chat warns against confidential data under PRC-governed terms (with dynamic peak throttling). For full privacy and commercial control, run Ollama locally with Open WebUI.',
    accentColor: 'bubblegum-pink',
    offerSlugs: [
      'chatgpt-free-tier',
      'deepseek-chat-free',
      'mistral-vibe-free',
      'qwen-chat-free',
      'google-ai-studio-gemini-free',
      'ollama-local-models',
      'open-webui-self-hosted-ai-interface',
    ],
    faqs: [
      {
        question: 'Which free ChatGPT alternative is safest for private or commercial prompts?',
        answer:
          'Ollama paired with Open WebUI runs open-weight models completely offline on your own hardware so prompts never leave your machine. For hosted APIs, check provider terms—Mistral allows manual opt-out of training, while Qwen Chat consumer web is strictly non-commercial.',
      },
      {
        question: 'Can I use DeepSeek Chat or Qwen Chat for business workflows?',
        answer:
          'Consumer DeepSeek Chat prohibits automated commercial pipelines and advises against confidential data (developer API is paid-only). Consumer Qwen Chat is strictly restricted to private, non-commercial use; use Alibaba Cloud Model Studio API or self-hosted Apache-2.0 weights instead.',
      },
      {
        question: 'Do any of these ChatGPT alternatives require a credit card?',
        answer:
          'No. Every listed option offers free access or open-source local execution with no credit card required.',
      },
    ],
  },
  {
    slug: 'midjourney',
    targetName: 'Midjourney',
    title: 'Free Midjourney Alternatives | FreeStack',
    description:
      'Midjourney is paid-only ($10/mo+; Pro/Mega over $1M revenue). Compare free image generators: FLUX.2 dev, ComfyUI local, and Recraft AI vectors.',
    heading: 'Free Midjourney Alternatives for AI Image Gen',
    summary:
      'Midjourney has no permanent free tier (Basic starts around $10/mo; companies exceeding $1M gross annual revenue require Pro or Mega plans). Compare free hosted image generators and local open-source pipelines.',
    editorialNote:
      'Because Ideogram Free grants 0 credits to new accounts, it is intentionally excluded here. Instead, use FLUX.2 dev via Cloudflare Workers AI (10,000 Neurons/day free), run ComfyUI (GPL-3.0) locally for unlimited FLUX/SDXL/Wan generation on your own GPU, or pick Recraft AI (30 free daily credits) for editable SVG vectors, icons, and illustrations.',
    accentColor: 'bubblegum-pink',
    offerSlugs: [
      'black-forest-labs-flux-2-dev-free',
      'comfyui-node-image-video-engine',
      'recraft-ai-free-image-vector-gen',
    ],
    faqs: [
      {
        question: 'Does Midjourney have a free tier?',
        answer:
          'No. Midjourney is paid-only starting at Basic ($10/mo+). Organizations earning over $1M in gross annual revenue must subscribe to Pro or Mega plans for commercial ownership.',
      },
      {
        question: 'Why is Ideogram Free not listed as a Midjourney alternative?',
        answer:
          'Ideogram Free gives 0 free credits to new accounts, so it does not qualify as an active free image generator in FreeStack.',
      },
      {
        question: 'Which free Midjourney alternative offers unlimited generation?',
        answer:
          'ComfyUI is GPL-3.0 open-source software that runs FLUX, SDXL, and video workflows locally on your own GPU or CPU with zero per-image credit caps.',
      },
    ],
  },
  {
    slug: 'photoshop',
    targetName: 'Adobe Photoshop',
    title: 'Free Photoshop Alternatives (No Card) | FreeStack',
    description:
      'Adobe Photoshop has no free desktop/web tier (7-day card trial only). Compare Photopea, GIMP, Krita, Inkscape & Penpot for $0.',
    heading: 'Free Adobe Photoshop Alternatives for Image Editing',
    summary:
      'Adobe Photoshop has no permanent free desktop or web tier — only a 7-day trial requiring a payment card. Switch to browser-based PSD editors and open-source creative suites with zero subscriptions.',
    editorialNote:
      'Photopea opens native PSD, AI, XD, PDF, and RAW files right in your browser with zero watermarks (ad-supported free tier; limited undo history/AI credits vs $5/mo Premium). For offline power, choose GIMP (GPLv3 raster editing) or Krita (GPLv3 digital painting), pair Inkscape for vector artwork, and use Penpot (MPL-2.0) for collaborative UI layouts.',
    accentColor: 'sky-blue',
    offerSlugs: [
      'photopea-free-editor',
      'gimp-gnu-image-editor',
      'krita-open-source-digital-painting',
      'inkscape-open-source-vector-editor',
      'penpot-open-design',
    ],
    faqs: [
      {
        question: 'Is there any permanent free version of Adobe Photoshop?',
        answer:
          'No. Adobe Photoshop desktop and web offer only a 7-day trial requiring a payment method; ongoing access requires a paid Creative Cloud plan.',
      },
      {
        question: 'Which free Photoshop alternative opens PSD files best?',
        answer:
          'Photopea runs directly in the browser and natively opens, edits, and exports PSD, AI, XD, PDF, and RAW files with no watermark and no credit card.',
      },
      {
        question: 'Which alternatives are completely open source?',
        answer:
          'GIMP, Krita, and Inkscape are GPL open-source desktop apps with zero ads or accounts, and Penpot is MPL-2.0 open source for vector UI design.',
      },
    ],
  },
  {
    slug: 'canva',
    targetName: 'Canva Pro',
    title: 'Free Canva Pro Alternatives | FreeStack',
    description:
      'Canva Free includes 1.6M+ templates, 4.7M+ media & 5 GB storage. Compare it with Penpot, Excalidraw, Figma Starter, and Inkscape.',
    heading: 'Free Canva Pro Alternatives for Design & Graphics',
    summary:
      'Canva’s forever-free tier remains generous (1.6M+ free templates, 4.7M+ free media assets, 5 GB cloud storage, and 1 basic 3-color Brand Kit). Compare it with open-source vector and diagram tools when you outgrow Pro paywalls.',
    editorialNote:
      'Stay on Canva Free for quick social graphics, decks, and templates without a credit card. Move to Penpot (MPL-2.0) when you want unrestricted files and SVG/CSS-native collaboration, Figma Starter for UI/product prototyping (unlimited personal drafts), Inkscape for print-ready vector logos and posters, or Excalidraw for instant architecture sketches.',
    accentColor: 'bubblegum-pink',
    offerSlugs: [
      'canva-free-graphic-design',
      'penpot-open-design',
      'excalidraw-whiteboard',
      'figma-starter-plan',
      'inkscape-open-source-vector-editor',
    ],
    faqs: [
      {
        question: 'What is included on Canva Free today?',
        answer:
          'Canva Free includes 1.6M+ free templates, 4.7M+ free photos, videos, graphics, and audio assets, 5 GB cloud storage, 1 basic Brand Kit (3 colors), and a basic monthly AI allowance — no credit card required.',
      },
      {
        question: 'What is the best open-source alternative to Canva Pro?',
        answer:
          'Penpot handles collaborative SVG layouts and design systems with unlimited files, while Inkscape excels at offline vector illustration and print exports.',
      },
    ],
  },
  {
    slug: 'ms-office',
    targetName: 'Microsoft 365',
    title: 'Free Microsoft Office Alternatives | FreeStack',
    description:
      'Compare LibreOffice, ONLYOFFICE Docs CE, CryptPad (1 GB E2EE), Microsoft 365 Web (non-commercial, 5 GB) & AppFlowy — no card required.',
    heading: 'Free Microsoft 365 & Office Alternatives',
    summary:
      'Microsoft 365 for the Web is free only for personal consumer accounts (browser/mobile apps, 5 GB OneDrive, 15 GB Outlook, no desktop apps). Compare open-source offline suites and self-hosted collaborative docs.',
    editorialNote:
      'For commercial and offline work, LibreOffice (MPL-2.0) delivers full desktop Word/Excel/PowerPoint compatibility with zero account needed. ONLYOFFICE Docs Community (AGPL-3.0) offers real-time OOXML team editing (note AGPLv3 §13 if embedding in commercial SaaS), CryptPad gives zero-knowledge encrypted collaboration (1 GB free on cryptpad.fr or self-host unlimited), and AppFlowy covers modular workspace docs.',
    accentColor: 'sky-blue',
    offerSlugs: [
      'libreoffice-onlyoffice-open-source-suite',
      'onlyoffice-docs-community',
      'cryptpad-encrypted-office',
      'microsoft-365-web-free',
      'appflowy-open-source-ai-workspace',
    ],
    faqs: [
      {
        question: 'Can businesses use Microsoft 365 for the Web for free?',
        answer:
          'No. The free web tier is restricted to personal consumer Microsoft accounts only; commercial deployments require paid Microsoft 365 Business or Enterprise licenses.',
      },
      {
        question: 'Which free Office alternative works best offline with DOCX/XLSX files?',
        answer:
          'LibreOffice is MPL-2.0 open source and installs locally across Windows, macOS, and Linux with no account or commercial restrictions.',
      },
      {
        question: 'What should SaaS teams watch out for with ONLYOFFICE Community Edition?',
        answer:
          'ONLYOFFICE Docs Community Edition uses AGPL-3.0; Section 13 triggers source disclosure if you embed or integrate it into a commercial SaaS product without purchasing a commercial license.',
      },
    ],
  },
  {
    slug: 'eu-alternatives',
    targetName: 'US Cloud & SaaS (EU)',
    title: 'Free EU & GDPR Alternatives to US SaaS | FreeStack',
    description:
      'EU-built or self-hostable developer tools: Mistral Vibe, Coolify, Penpot, Brevo, Docmost, Scaleway (card+KYC), Hetzner, Plausible & CryptPad.',
    heading: 'Free EU & GDPR-Friendly Developer Alternatives',
    summary:
      'Curated European-built platforms, EU-region clouds, and self-hostable open-source tools for teams seeking GDPR data residency — with card, KYC, and non-free VM caveats disclosed upfront.',
    editorialNote:
      'Mistral Vibe Free (France; opt out of model training in Admin > Vibe > Privacy), Brevo (France; 300 emails/day free), Penpot (Spain; MPL-2.0), Plausible CE (Estonia; AGPL-3.0 self-host only — Cloud is 30d trial), and CryptPad (France; 1 GB encrypted free) all avoid US vendor lock-in. Note cloud exceptions: Scaleway requires a payment card (€1 hold) plus government ID/selfie KYC, and Hetzner has NO free VMs (only DNS Console, Firewalls, and VPC are free; CX23 starts around €5.49/mo excl. VAT). Coolify, Docmost, and Mockoon run on your own EU VPS or laptop.',
    accentColor: 'grass-green',
    offerSlugs: [
      'mistral-vibe-free',
      'coolify-open-source-heroku-vercel',
      'penpot-open-design',
      'brevo-free-email',
      'docmost-open-source-collaborative-wiki',
      'scaleway-stardust-free-cloud',
      'hetzner-cloud-infrastructure',
      'plausible-community-edition',
      'cryptpad-encrypted-office',
      'mockoon-local-api-mocking',
    ],
    faqs: [
      {
        question: 'Which EU cloud providers here require a credit card or KYC?',
        answer:
          'Scaleway requires a credit card (€1 temporary hold) plus government ID/selfie KYC verification (corporate/VAT details for commercial EU hosting). Hetzner also requires payment verification and offers NO free VPS — only DNS Console, Cloud Firewalls, and Private VPC Networks are free.',
      },
      {
        question: 'Does Plausible Cloud have a permanent free plan?',
        answer:
          'No. Plausible Cloud offers only a 30-day free trial. Ongoing $0 usage requires self-hosting Plausible Community Edition (AGPL-3.0) on your own EU server.',
      },
      {
        question: 'Do Mistral Vibe Free prompts train models by default?',
        answer:
          'Yes—non-enterprise data is eligible for model training by default on Mistral Vibe unless you manually opt out inside Admin panel > Vibe > Privacy.',
      },
    ],
  },
  {
    slug: 'heroku',
    targetName: 'Heroku',
    title: 'Free Heroku Alternatives for Hosting | FreeStack',
    description:
      'Heroku entered sustaining engineering Feb 6, 2026. Migrate to free alternatives: Render, Cloudflare Pages & Workers, Coolify, Dokploy, or Oracle Cloud.',
    heading: 'Free Heroku Alternatives for App Hosting',
    summary:
      'On February 6, 2026, Heroku announced its shift to a sustaining engineering model (existing apps continue; new Enterprise contracts are limited) — and free dynos remain retired. These always-free PaaS platforms, edge networks, and open-source self-hostable tools offer zero-downtime migration paths.',
    editorialNote:
      'If you are planning a zero-downtime migration off Heroku: point DNS to Cloudflare Pages & Workers for static sites and edge APIs (unmetered bandwidth), run Git-connected Docker/web services on Render before cutting over custom domains, or deploy Coolify/Dokploy on Oracle Cloud Always Free to mirror Heroku buildpacks, Postgres, and environment configs without downtime.',
    accentColor: 'grass-green',
    offerSlugs: [
      'render-free-web-services-static',
      'cloudflare-pages-workers',
      'coolify-open-source-heroku-vercel',
      'dokploy-open-source-paas-docker',
      'oracle-cloud-always-free',
    ],
    faqs: [
      {
        question: 'Is Heroku shutting down after its February 6, 2026 update?',
        answer:
          'No. On February 6, 2026, Heroku transitioned to a sustaining engineering model; in its December 4, 2026 clarification, Heroku confirmed existing apps, credit-card billing, and dashboard signups continue operating, while new Enterprise Account contracts are available only in limited cases.',
      },
      {
        question: 'What is the closest free replacement for Heroku dynos?',
        answer:
          'Render offers free web services and static sites with Git deploys. If you want zero sleep limits and own a VPS, open-source PaaS tools like Coolify or Dokploy replicate Heroku workflows for zero-downtime cutovers.',
      },
      {
        question: 'Which free Heroku alternative needs no credit card?',
        answer:
          'Check each listing card on FreeStack for its current payment card status—some cloud providers waive billing cards for starter static/edge tiers while VPS providers may require card verification.',
      },
    ],
  },
  {
    slug: 'vercel',
    targetName: 'Vercel',
    title: 'Free Vercel Alternatives for Deploys | FreeStack',
    description:
      'Compare verified free Vercel alternatives including Cloudflare Pages, Netlify, Render, Deno Deploy, and GitHub Pages with real bandwidth limits.',
    heading: 'Free Vercel Alternatives for Frontend & Edge',
    summary:
      'Fast Git-connected hosting platforms and edge runtimes with generous free bandwidth, commercial use rules, and transparent quotas.',
    editorialNote:
      'Teams evaluate Vercel alternatives for commercial-use policies on hobby tiers, bandwidth caps, or serverless execution time. Cloudflare Pages & Workers, Netlify Starter, Render, Deno Deploy, and GitHub Pages each excel at different workloads from static docs to full-stack edge apps.',
    accentColor: 'sky-blue',
    offerSlugs: [
      'cloudflare-pages-workers',
      'netlify-starter-free-hosting',
      'render-free-web-services-static',
      'deno-deploy-edge-serverless',
      'github-pages-static',
    ],
    faqs: [
      {
        question: 'Which free Vercel alternative has generous bandwidth?',
        answer:
          'Cloudflare Pages provides global CDN hosting with unmetered static bandwidth on its free plan, making it a strong default for high-traffic docs and SPAs.',
      },
      {
        question: 'Can I deploy commercial projects on these free hosting tiers?',
        answer:
          'Always verify each provider’s latest acceptable-use policy via the official documentation link attached to every FreeStack listing before launching commercial traffic.',
      },
    ],
  },
  {
    slug: 'railway',
    targetName: 'Railway',
    title: 'Free Railway Alternatives for Backends | FreeStack',
    description:
      'Railway gives $5 one-time starter credit (no card). Compare Render, Koyeb, Coolify, Dokploy & Cloudflare Pages for ongoing $0 hosting.',
    heading: 'Free Railway Alternatives for Backends & Databases',
    summary:
      'Railway offers a one-time $5 starter credit (no card required) rather than a recurring monthly free tier. Compare always-free PaaS tiers and open-source self-hostable deployment panels.',
    editorialNote:
      'Choose Render for recurring 750 free web-service hours/mo (spins down after 15m idle) and 100 GB static bandwidth, or Koyeb for 1 always-on free micro container (512 MB RAM, 0.1 vCPU). For edge workloads, Cloudflare Pages & Workers ships unmetered static bandwidth and 100K Worker requests/day. If you own a VPS, Coolify and Dokploy replicate Railway’s Git-push Docker experience with zero per-service fees.',
    accentColor: 'grass-green',
    offerSlugs: [
      'render-free-web-services-static',
      'koyeb-free-serverless-containers',
      'coolify-open-source-heroku-vercel',
      'dokploy-open-source-paas-docker',
      'cloudflare-pages-workers',
      'railway-backend-databases-trial',
    ],
    faqs: [
      {
        question: 'Is Railway permanently free?',
        answer:
          'No—Railway’s starter tier provides a one-time $5.00 resource credit (no credit card required) rather than an ongoing recurring free compute tier.',
      },
      {
        question: 'Which free Railway alternative never charges per container on my own VPS?',
        answer:
          'Coolify and Dokploy are open-source self-hosted PaaS dashboards that deploy unlimited Docker apps, databases, and Compose stacks on any Linux VPS.',
      },
    ],
  },
  {
    slug: 'aws-free-tier',
    targetName: 'AWS Free Tier & S3',
    title: 'Free AWS & S3 Alternatives (No Card Options) | FreeStack',
    description:
      'Compare AWS Free Tier (up to $200 credits, 12-mo S3 5 GB) with always-free clouds. Card-required tiers flagged vs zero-card B2, Supabase & Cloudflare.',
    heading: 'Free AWS Free Tier & S3 Alternatives',
    summary:
      'This hub merges AWS Free Tier and Amazon S3 alternatives to avoid duplicate pages. New AWS accounts receive up to $200 in credits ($100 at signup + up to $100 via onboarding tasks, lasting up to 6 months) plus a 12-month S3 5 GB trial—both requiring a payment card.',
    editorialNote:
      'Amazon S3’s 5 GB Standard tier expires after 12 months rather than staying Always Free, and AWS always requires a payment method for identity verification. Below, card-required alternatives are flagged explicitly: Oracle Cloud Always Free (`card=required`), Google Cloud Run Always Free (`card=required`, billing account mandatory), and Cloudflare R2 (`card=required`, 10 GB/mo with $0 egress). For strict zero-card setups, pick Cloudflare Pages & Workers, Backblaze B2 (10 GB forever-free, free egress up to 3x avg storage), Supabase, or self-hosted MinIO (note: `minio/minio` community repo is AGPLv3 source-only/archived read-only).',
    accentColor: 'tangerine',
    offerSlugs: [
      'cloudflare-pages-workers',
      'backblaze-b2-cloud-storage-free',
      'supabase-free-plan',
      'minio-open-source-s3-object-storage',
      'oracle-cloud-always-free',
      'google-cloud-run-always-free',
      'cloudflare-r2-zero-egress-storage',
    ],
    faqs: [
      {
        question: 'Is Amazon S3 Always Free?',
        answer:
          'No. S3’s 5 GB Standard storage (20,000 GET / 2,000 PUT requests/mo) is a 12-month free trial for new accounts—not Always Free. New AWS customers also receive up to $200 in onboarding credits (up to 6 months). A payment card is required at signup.',
      },
      {
        question: 'Which AWS and S3 alternatives require a credit card?',
        answer:
          'Oracle Cloud Always Free, Google Cloud Run Always Free (2M requests/mo; billing account required), and Cloudflare R2 (10 GB/mo, $0 egress) all require a payment card on file (`card=required`). Cloudflare Pages & Workers, Backblaze B2 (10 GB free), Supabase, and self-hosted MinIO require no credit card.',
      },
      {
        question: 'What is the best zero-card S3-compatible alternative?',
        answer:
          'Backblaze B2 gives you 10 GB of S3-compatible storage forever free with no credit card and free downloads up to 3x your average monthly storage. For self-hosting, MinIO remains AGPLv3 source-only (repo archived read-only), so check Garage or SeaweedFS if you want actively maintained OSS builds.',
      },
    ],
  },
  {
    slug: 'supabase',
    targetName: 'Supabase',
    title: 'Free Supabase Alternatives (Postgres & BaaS) | FreeStack',
    description:
      'Supabase Free caps at 2 active projects, 500 MB Postgres, and pauses after 7 days idle. Compare Appwrite, PocketBase, Convex, Neon, and Turso free tiers.',
    heading: 'Free Supabase Alternatives for Postgres & BaaS',
    summary:
      'Supabase’s Free plan includes 2 active projects, 500 MB database storage, 50,000 Auth MAUs, and 5 GB egress—but pauses inactive projects after 7 days with no daily backups. Compare always-on, single-file, and higher-project-count alternatives.',
    editorialNote:
      'If 2 concurrent projects or the 7-day idle pause get in your way, Neon gives you 10 serverless Postgres projects (0.5 GB each, scale-to-zero after 5 minutes without manual unpausing), Turso offers 100 SQLite/libSQL databases (5 GB total), and PocketBase packs Auth + Realtime + SQLite into a single MIT-licensed Go binary you can host anywhere. Appwrite and Convex deliver complete open-source BaaS alternatives with zero credit card required.',
    accentColor: 'grass-green',
    offerSlugs: [
      'appwrite-cloud-open-source-baas',
      'pocketbase-single-file-go-backend',
      'convex-reactive-backend-database',
      'neon-serverless-postgres',
      'turso-starter-libsql',
    ],
    faqs: [
      {
        question: 'Why do developers look for Supabase free-tier alternatives?',
        answer:
          'Most migrations come from Supabase Free’s 2 active project cap, 500 MB Postgres limit per project, lack of daily automatic backups, and automatic pausing after 7 days of inactivity.',
      },
      {
        question: 'Which free Supabase alternative lets me run more than 2 projects?',
        answer:
          'Neon supports 10 concurrent Postgres projects (0.5 GB each, 100 CU-hours/mo), and Turso Starter supports up to 100 libSQL/SQLite databases (5 GB total storage) without requiring a credit card.',
      },
      {
        question: 'Which Supabase alternative is easiest to self-host without Docker?',
        answer:
          'PocketBase ships as a single MIT-licensed Go executable with embedded SQLite, built-in authentication, file storage, and real-time subscriptions.',
      },
    ],
  },
  {
    slug: 'docker-desktop',
    targetName: 'Docker Desktop',
    title: 'Free Docker Desktop Alternatives (Commercial OK) | FreeStack',
    description:
      'Docker Desktop requires a paid plan for organizations with 250+ employees or $10M+ annual revenue. Compare Apache-2.0 Podman, Rancher Desktop, and OrbStack.',
    heading: 'Free Docker Desktop Alternatives for Containers',
    summary:
      'Under the Docker Subscription Service Agreement, Docker Desktop is free only for personal, education, open-source, or businesses with fewer than 250 employees AND less than $10M in annual revenue. Compare drop-in free and Apache-2.0 alternatives.',
    editorialNote:
      'For commercial teams exceeding Docker Desktop’s 250-employee or $10M-revenue threshold, Podman (with Podman Desktop) and Rancher Desktop are both licensed under Apache-2.0—100% free for enterprise and commercial use with zero seat fees. On macOS, OrbStack delivers ultra-fast containers and Linux VMs free strictly for personal/non-commercial use (commercial/freelance use over $10K/yr requires OrbStack Pro at $8/user/mo). Underlying Docker Engine/Moby components also remain open source.',
    accentColor: 'sky-blue',
    offerSlugs: [
      'podman-rootless-containers',
      'rancher-desktop-kubernetes-containers',
      'colima-mac-containers',
      'orbstack-fast-mac-containers',
    ],
    faqs: [
      {
        question: 'When is Docker Desktop free vs paid?',
        answer:
          'Docker Desktop is free for personal use, education, non-commercial open source, and small businesses meeting BOTH conditions: fewer than 250 employees AND under $10 million in annual revenue. Larger organizations require a paid Pro, Team, or Business subscription.',
      },
      {
        question: 'Which Docker Desktop alternatives are free for commercial enterprise use?',
        answer:
          'Podman / Podman Desktop, Rancher Desktop (Apache-2.0), and Colima (MIT, lightweight Lima VM containers for macOS/Linux) are all open source and completely free for commercial and enterprise teams of any size.',
      },
      {
        question: 'Is OrbStack free for work or freelance projects?',
        answer:
          'No. OrbStack is free strictly for personal, non-commercial, and educational use. Commercial entities, nonprofits, government teams, and freelancers earning over $10,000/yr related to OrbStack require a paid Pro license ($8/user/mo billed annually).',
      },
    ],
  },
  {
    slug: 'ngrok',
    targetName: 'ngrok',
    title: 'Free ngrok Alternatives for Localhost Tunnels | FreeStack',
    description:
      'ngrok Free caps at 1 GB bandwidth and 20,000 HTTP requests/mo (plus browser interstitial). Compare Cloudflare Tunnel, Tailscale, Pinggy, zrok, and bore.',
    heading: 'Free ngrok Alternatives for Tunneling Localhost',
    summary:
      'ngrok’s Free tier gives you 1 static dev domain, 1 GB bandwidth/mo, and 20,000 HTTP requests/mo—with a browser warning page on HTML traffic (TCP requires card verification for 5,000 connections/mo). Compare unlimited and open-source tunnel alternatives.',
    editorialNote:
      'Pick Cloudflare Tunnel (`cloudflared`) for unlimited Quick Tunnels (`trycloudflare.com`) or custom-domain HTTPS tunnels without interstitial pages. Choose Tailscale for private WireGuard mesh access (3 users, 100 devices free), Pinggy for zero-install SSH tunnels (60-minute anonymous sessions), zrok/OpenZiti for Apache-2.0 zero-trust sharing, or `bore` for a minimal MIT-licensed Rust TCP tunnel.',
    accentColor: 'grass-green',
    offerSlugs: [
      'cloudflare-tunnels-cloudflared',
      'tailscale-free-wireguard-mesh-vpn',
      'pinggy-localhost-tunnels',
      'zrok-openziti-zero-trust-sharing',
      'bore-localtunnel-expose-localhost',
    ],
    faqs: [
      {
        question: 'What are ngrok Free’s monthly limits?',
        answer:
          'ngrok Free includes 1 static dev domain, 1 GB outbound bandwidth/mo, 20,000 HTTP requests/mo (4,000/min rate cap), and a browser interstitial warning on HTML pages. TCP connections (5,000/mo) require card verification.',
      },
      {
        question: 'Which free ngrok alternative has no browser warning page?',
        answer:
          'Cloudflare Tunnel (`cloudflared`) serves custom domains and Quick Tunnels over HTTPS with no visitor click-through warning page, and zero credit card required.',
      },
      {
        question: 'Which ngrok alternative needs zero installation?',
        answer:
          'Pinggy lets you open an anonymous localhost HTTPS tunnel using only the built-in `ssh` client with 60-minute sessions and a live HTTP inspector.',
      },
    ],
  },
  {
    slug: 'openai-api',
    targetName: 'OpenAI API',
    title: 'Free OpenAI API Alternatives (No Card) | FreeStack',
    description:
      'Build AI apps with free OpenAI-compatible LLM APIs: Gemini API, Groq, Cerebras, OpenRouter, NVIDIA NIM, and SambaNova. No credit card needed.',
    heading: 'Free OpenAI API Alternatives',
    summary:
      'Production-capable free LLM inference tiers—many OpenAI-SDK compatible—so you can prototype agents, RAG, and chat apps for $0.',
    editorialNote:
      'Most providers below expose OpenAI-compatible REST endpoints, letting you switch by changing a base URL and API key. Compare rate limits, context windows, and whether your prompts may be used for training inside each provider’s official docs before shipping user data.',
    accentColor: 'bubblegum-pink',
    offerSlugs: [
      'google-ai-studio-gemini-free',
      'groq-cloud-free-tier',
      'cerebras-inference-free-api',
      'openrouter-free-models-gateway',
      'nvidia-nim-free-api-catalog',
      'sambanova-cloud-free-api',
    ],
    faqs: [
      {
        question: 'Which free LLM APIs are OpenAI SDK compatible?',
        answer:
          'Groq, Cerebras, OpenRouter, NVIDIA NIM, SambaNova, and Google Gemini all provide OpenAI-compatible chat endpoints or lightweight SDK adapters.',
      },
      {
        question: 'Do these free AI APIs require a credit card?',
        answer:
          'Check each listing’s payment card badge on FreeStack—most developer free tiers on this page let you generate an API key without entering a billing card.',
      },
    ],
  },
  {
    slug: 'google-analytics',
    targetName: 'Google Analytics',
    title: 'Free Google Analytics Alternatives | FreeStack',
    description:
      'Replace GA4 with privacy-first, cookieless analytics: Umami (100K/mo or MIT OSS), Plausible CE (AGPL self-host), Cloudflare & PostHog.',
    heading: 'Free Google Analytics Alternatives (Privacy-First)',
    summary:
      'Lightweight, cookieless web analytics and product telemetry tools that avoid heavy GA4 scripts and GDPR cookie-banner sprawl.',
    editorialNote:
      'Umami Cloud Hobby gives you 100K events/month free on 1 website (6-month retention; NOT 3 sites) or unlimited MIT self-hosting. Plausible Community Edition is free exclusively when self-hosted under AGPL-3.0 (Plausible Cloud has NO permanent free tier — 30-day trial only). Cloudflare Web Analytics covers up to 1,000 sites for $0, and PostHog pairs 1M analytics events/mo with feature flags and replays.',
    accentColor: 'sky-blue',
    offerSlugs: [
      'umami-analytics-cloud-oss',
      'plausible-community-edition',
      'cloudflare-web-analytics',
      'posthog-free-analytics-feature-flags',
    ],
    faqs: [
      {
        question: 'How many websites are free on Umami Cloud Hobby?',
        answer:
          'Umami Cloud Hobby includes 100,000 events/month for 1 website with 6-month data retention (no credit card). Self-hosting Umami (MIT license) removes site and event caps.',
      },
      {
        question: 'Is Plausible Analytics free in the cloud?',
        answer:
          'No. Plausible Cloud has no permanent free plan — only a 30-day no-card trial. Self-host Plausible Community Edition (AGPL-3.0) for ongoing $0 analytics.',
      },
    ],
  },
  {
    slug: 'lovable',
    targetName: 'Lovable',
    title: 'Free Lovable Alternatives (AI Builders) | FreeStack',
    description:
      'Compare Lovable Free (5/day, 30/mo) with Bolt.new (1M tokens/mo), bolt.diy (MIT BYOK), Dyad (local OSS), v0 Free & Google AI Studio.',
    heading: 'Free Lovable Alternatives for AI App Building',
    summary:
      'Compare prompt-to-app builders with honest daily credit caps, open-source BYOK options, and local desktop editors requiring zero credit card.',
    editorialNote:
      'Lovable Free gives 5 daily build credits (max 30/mo) and 20 Cloud credits (no custom domains; badge shown). Bolt.new Free offers 300K tokens/day (1M/mo max) with bolt.host deploys. When you hit credit walls, switch to bolt.diy (MIT, BYOK or local Ollama), Dyad (local projects unlimited, 20 Basic Agent msgs/day), v0 Free ($5 starter + $2/day login credits), or Google AI Studio.',
    accentColor: 'bubblegum-pink',
    offerSlugs: [
      'lovable-free',
      'bolt-new-free',
      'bolt-diy-open-source',
      'dyad-open-source',
      'v0-free',
      'google-ai-studio-gemini-free',
    ],
    faqs: [
      {
        question: 'Which free Lovable alternative has no monthly build-credit ceiling?',
        answer:
          'bolt.diy (MIT) and Dyad run locally with your own free API key (such as Google AI Studio) or local Ollama models, avoiding hosted daily credit limits.',
      },
      {
        question: 'Can I attach custom domains on Lovable Free?',
        answer:
          'No. Lovable Free displays a badge, restricts publishing to invite-only or public projects, and hosts on lovable.app subdomains without custom domains.',
      },
    ],
  },
  {
    slug: 'replit',
    targetName: 'Replit Core',
    title: 'Free Replit Alternatives (Cloud IDEs) | FreeStack',
    description:
      'Replit Starter is non-commercial (1 app, 30-day expiry). Compare GitHub Codespaces (120 core-hrs/mo), StackBlitz, CodeSandbox & AI Studio.',
    heading: 'Free Replit Alternatives for Browser & Cloud IDEs',
    summary:
      'Replit Starter is strictly non-commercial (1 published app expiring after 30 days unless republished, Free/Lite AI mode). Compare cloud devboxes and browser IDEs with transparent quotas.',
    editorialNote:
      'GitHub Codespaces gives personal accounts 120 core-hours/month (60 hrs on 2-core) and 15 GB-month storage with no card. StackBlitz runs WebContainers right in your browser (unlimited public projects), CodeSandbox includes 400 cloud VM Devbox credits (~40 hrs/mo), and Google AI Studio handles rapid Gemini-powered app prototyping.',
    accentColor: 'tangerine',
    offerSlugs: [
      'replit-starter',
      'github-codespaces-free',
      'stackblitz-webcontainers-ide',
      'codesandbox-cloud-devboxes',
      'google-ai-studio-gemini-free',
    ],
    faqs: [
      {
        question: 'Can I deploy commercial apps on Replit Starter for free?',
        answer:
          'No. Replit Starter is restricted to evaluation, learning, and personal prototypes (shows a badge, sleeps after ~5m idle, expires in 30 days unless republished). Commercial use requires Core or Pro.',
      },
      {
        question: 'Which free Replit alternative gives full Linux VM containers?',
        answer:
          'GitHub Codespaces includes 120 core-hours/month and 15 GB-month storage for personal accounts, while CodeSandbox includes ~40 hours/month of cloud VM Devbox credits.',
      },
    ],
  },
  {
    slug: 'retool',
    targetName: 'Retool',
    title: 'Free Retool Alternatives (Open Source) | FreeStack',
    description:
      'Compare Retool Free (5 users, 500 runs/mo) with open-source internal tool builders: Appsmith, ToolJet, Budibase & Windmill.',
    heading: 'Free Retool Alternatives for Internal Tools',
    summary:
      'Build admin panels, CRUD dashboards, and approval workflows without per-builder enterprise seat fees using verified free tiers and self-hosted open-source platforms.',
    editorialNote:
      'Retool Free caps at 5 total users, 500 workflow runs/mo, and 250 pooled AI credits/mo. For open-source self-hosting, Appsmith (Apache-2.0) allows unlimited users and apps on Community Edition (5 users on Cloud Free), ToolJet covers 2 builders / 50 end users free (AGPL-3.0), Budibase allows up to 20 users self-hosted (5 Cloud Free), and Windmill gives 1,000 Cloud executions/mo or unlimited AGPLv3 self-hosting.',
    accentColor: 'sunshine-yellow',
    offerSlugs: [
      'retool-free-internal-tools',
      'appsmith-open-source-internal-tools',
      'tooljet-open-source-internal-tools',
      'budibase-open-source-internal-tools-forms',
      'windmill-open-source-developer-workflows',
    ],
    faqs: [
      {
        question: 'Which open-source Retool alternative uses the most permissive license?',
        answer:
          'Appsmith Community Edition uses Apache-2.0 with unlimited self-hosted users and apps, avoiding AGPL copyleft obligations.',
      },
      {
        question: 'How many users does Retool Free allow?',
        answer:
          'Retool Free covers up to 5 total users, 500 workflow runs/month, and 250 pooled AI credits/month with no credit card required.',
      },
    ],
  },
  {
    slug: 'elevenlabs',
    targetName: 'ElevenLabs',
    title: 'Free ElevenLabs Alternatives (Open TTS) | FreeStack',
    description:
      'ElevenLabs Free is non-commercial + attribution (10K credits/mo). Compare Apache-2.0 Kokoro-82M, GPL-3.0 Piper TTS & Chatterbox/Orpheus.',
    heading: 'Free ElevenLabs Alternatives for Voice & TTS',
    summary:
      'ElevenLabs Free grants 10,000 credits/mo (~10 min audio) strictly for non-commercial use with attribution. Compare open-weight text-to-speech engines you can self-host freely.',
    editorialNote:
      'Choose Kokoro-82M (Apache-2.0, 82M params, runs on CPU or <2 GB VRAM — only download from Hugging Face/GitHub to avoid unofficial lookalike scam domains) for unrestricted commercial local TTS. Piper TTS (OHF-Voice/piper1-gpl) delivers ultra-fast offline synthesis, but note the license shifted from legacy MIT to GPL-3.0-or-later because it embeds espeak-ng. Resemble Chatterbox / Orpheus add expressive MIT/Apache-2.0 open-weight voices.',
    accentColor: 'bubblegum-pink',
    offerSlugs: [
      'elevenlabs-free-voice-tts-api',
      'kokoro-82m-open-source-tts',
      'piper-tts-open-source',
      'resemble-chatterbox-orpheus-tts',
    ],
    faqs: [
      {
        question: 'Can I use ElevenLabs Free audio in commercial products?',
        answer:
          'No. ElevenLabs Free (10,000 credits/month) is restricted to non-commercial use and requires attribution to ElevenLabs.',
      },
      {
        question: 'Is Piper TTS still MIT licensed?',
        answer:
          'No. The actively maintained OHF-Voice/piper1-gpl repository is licensed GPL-3.0-or-later (migrated from legacy MIT rhasspy/piper) because it embeds espeak-ng. Use Kokoro-82M if you need Apache-2.0.',
      },
    ],
  },
  {
    slug: 'pinecone',
    targetName: 'Pinecone',
    title: 'Free Pinecone Alternatives (Vector DBs) | FreeStack',
    description:
      'Compare Pinecone Starter (2 GB) with Qdrant Cloud, pgvector, Chroma, Weaviate, Meilisearch & Typesense — no credit card required.',
    heading: 'Free Pinecone Alternatives for Vector & Search DBs',
    summary:
      'Managed serverless vector clusters, PostgreSQL extensions, embedded Python/JS stores, and hybrid search engines for RAG apps at $0.',
    editorialNote:
      'Pinecone Starter gives 2 GB storage (5 indexes, 2M write / 1M read units/mo). Qdrant Cloud pairs a forever-free 1 GB RAM / 4 GB disk cluster with Apache-2.0 self-hosting, while pgvector runs inside your existing Postgres database (Supabase/Neon) to avoid a second vendor. Use Chroma (Apache-2.0) for embedded prototyping, Weaviate (BSD-3-Clause) for hybrid OSS, or Meilisearch/Typesense for typo-tolerant search.',
    accentColor: 'grass-green',
    offerSlugs: [
      'pinecone-starter-vector-db',
      'qdrant-cloud-open-source-vector-db',
      'pgvector-postgres-vector-search',
      'chroma-open-source-embedding-db',
      'weaviate-vector-database',
      'meilisearch-lightning-fast-search',
      'typesense-open-source-search',
    ],
    faqs: [
      {
        question: 'Which free Pinecone alternative works directly inside PostgreSQL?',
        answer:
          'pgvector is an open-source PostgreSQL extension (PostgreSQL License) letting you store embeddings and run similarity search right alongside relational tables on Supabase, Neon, or self-hosted Postgres.',
      },
      {
        question: 'Does Qdrant Cloud require a credit card for its free cluster?',
        answer:
          'No. Qdrant Cloud’s free 1 GB RAM / 4 GB disk cluster requires no credit card and stays free forever alongside its Apache-2.0 Docker engine.',
      },
    ],
  },
  {
    slug: 'sendgrid',
    targetName: 'SendGrid',
    title: 'Free SendGrid Alternatives (Email APIs) | FreeStack',
    description:
      'SendGrid retired its permanent free plan. Compare Resend (3K/mo, 100/d), Brevo (300/d, EU), Cloudflare Email Routing & Listmonk.',
    heading: 'Free SendGrid Alternatives for Email & Newsletters',
    summary:
      'Developer-friendly transactional email APIs, EU-headquartered SMTP relays, free inbound forwarding, and self-hosted newsletter managers with no credit card required.',
    editorialNote:
      'Pick Resend for React Email templates and clean DX (3,000 emails/mo capped at 100/day, 1 custom domain). Choose EU-headquartered Brevo for 300 emails/day (~9,000/mo, no rollover) and up to 100,000 stored contacts (free forever; account approval required). Pair Cloudflare Email Routing for free inbound domain forwarding (200 rules) and Listmonk (AGPL-3.0) for self-hosted newsletters.',
    accentColor: 'tangerine',
    offerSlugs: [
      'resend-free-tier',
      'brevo-free-email',
      'cloudflare-email-routing',
      'listmonk-open-source-newsletter',
    ],
    faqs: [
      {
        question: 'Which free SendGrid alternative sends more emails per month: Resend or Brevo?',
        answer:
          'Brevo allows 300 emails/day (~9,000/month with no rollover) vs Resend’s 3,000 emails/month capped at 100/day. Brevo includes "Sent with Brevo" branding on campaigns and requires account approval before sending.',
      },
      {
        question: 'Can I receive custom-domain email for free with Cloudflare Email Routing?',
        answer:
          'Yes—Cloudflare Email Routing forwards inbound emails for up to 200 rules and 200 verified destination addresses per account free (note: inbound routing only; pair Resend or Brevo for outbound SMTP/API).',
      },
    ],
  },
  {
    slug: 'google-maps-api',
    targetName: 'Google Maps API',
    title: 'Free Google Maps API Alternatives | FreeStack',
    description:
      'Build interactive maps with zero API keys or billing cards using MapLibre (BSD-3-Clause SDK) and OpenFreeMap free vector tiles.',
    heading: 'Free Google Maps API Alternatives (No API Key)',
    summary:
      'Google Maps Platform requires a billing account on file even for free usage allowances. Pair open-source MapLibre SDKs with OpenFreeMap public vector tiles for unlimited zero-key maps.',
    editorialNote:
      'MapLibre GL JS/Native (BSD-3-Clause) renders smooth hardware-accelerated vector maps in web, iOS, and Android apps with zero account or token. Point its style URL straight at OpenFreeMap (CORS-enabled, no API key, no rate-limit paywall on the public instance, commercial OK) — or self-host your own OpenStreetMap tile stack when scaling past public community infrastructure.',
    accentColor: 'grass-green',
    offerSlugs: [
      'maplibre-open-source-maps',
      'openfreemap-free-vector-tiles',
    ],
    faqs: [
      {
        question: 'Do MapLibre and OpenFreeMap require an API key or credit card?',
        answer:
          'No. Both MapLibre (BSD-3-Clause rendering SDK) and OpenFreeMap (public CORS-enabled vector tile server) work completely without API keys, accounts, or billing cards.',
      },
      {
        question: 'Are MapLibre and OpenFreeMap allowed in commercial web apps?',
        answer:
          'Yes—both are permitted for commercial use under open-source terms (keep required OpenStreetMap attribution visible and consider self-hosting tiles at extreme traffic volume).',
      },
    ],
  },
  {
    slug: 'notion',
    targetName: 'Notion',
    title: 'Free Notion Alternatives (Open Source) | FreeStack',
    description:
      'Explore open-source and local-first Notion alternatives: AFFiNE, Docmost, Huly, AppFlowy, Obsidian, and Logseq with zero vendor lock-in.',
    heading: 'Free Notion Alternatives for Docs & Wikis',
    summary:
      'Open-source workspaces, Markdown vaults, and collaborative team wikis that give you full ownership of notes, docs, and project databases.',
    editorialNote:
      'Local-first Markdown tools like Obsidian and Logseq never lock your notes behind proprietary exports, while AFFiNE, AppFlowy, Docmost, and Huly offer self-hostable docs, whiteboards, and databases for teams migrating off Notion.',
    accentColor: 'sunshine-yellow',
    offerSlugs: [
      'affine-open-source-notion-miro-workspace',
      'docmost-open-source-collaborative-wiki',
      'huly-open-source-all-in-one-platform',
      'appflowy-open-source-ai-workspace',
      'obsidian-markdown-knowledge-base',
      'logseq-open-source-knowledge-graph',
    ],
    faqs: [
      {
        question: 'Which free Notion alternative works completely offline?',
        answer:
          'Obsidian and Logseq store your notes as plain local Markdown files, keeping them fast, private, and usable completely offline without an account.',
      },
      {
        question: 'Which alternatives support collaborative team wikis?',
        answer:
          'Docmost, AFFiNE, and Huly are open-source options built for real-time team editing and self-hosting.',
      },
    ],
  },
  {
    slug: 'postman',
    targetName: 'Postman',
    title: 'Free Postman Alternatives for Teams (2026) | FreeStack',
    description:
      'Postman Free became strictly single-user (1 user) on Mar 1, 2026. Compare open-source team alternatives like Hoppscotch and Bruno with Git-friendly collections.',
    heading: 'Free Postman Alternatives for API Testing',
    summary:
      'Effective March 1, 2026, Postman’s Free plan is strictly single-user (1 user; shared team workspaces require the paid Team plan). Switch to fast, open-source team alternatives like Hoppscotch and Bruno.',
    editorialNote:
      'Solo Postman developers still receive Native Git, Specs & mock servers, unlimited Collection Runner runs, and 100 AI credits/month on Free — but teams of 2+ must pay for Team ($19/user/month billed annually) or migrate. Bruno stores collections as plain-text files inside your Git repo for free PR-based collaboration, while Hoppscotch runs cleanly in the browser or self-hosted for teams.',
    accentColor: 'tangerine',
    offerSlugs: [
      'hoppscotch-api-client',
      'bruno-git-friendly-api-client',
      'postman-free-api-platform',
    ],
    faqs: [
      {
        question: 'Did Postman end free team collaboration in 2026?',
        answer:
          'Yes. Effective March 1, 2026, Postman Free is limited to 1 user (single-user only). Shared team workspaces and collaboration require the paid Team plan ($19/user/month billed annually).',
      },
      {
        question: 'What is the best Git-friendly Postman alternative for teams?',
        answer:
          'Bruno saves API collections directly as plain-text files in a folder you can version-control in Git alongside your application code, enabling free team reviews via pull requests.',
      },
      {
        question: 'Is there a free browser-based Postman alternative?',
        answer:
          'Yes—Hoppscotch is open source and runs directly in the browser, desktop, or self-hosted for teams.',
      },
    ],
  },
  {
    slug: 'figma',
    targetName: 'Figma',
    title: 'Free Figma Alternatives for UI Design | FreeStack',
    description:
      'Discover open-source and free Figma alternatives including Penpot, Excalidraw, shadcn/ui primitives, and Figma Starter plan limits.',
    heading: 'Free Figma Alternatives for Design & UI',
    summary:
      'Open-source vector design tools, collaborative whiteboards, and copy-paste React UI component kits for solo builders and teams.',
    editorialNote:
      'Penpot is the closest open-source SVG/CSS-native counterpart to Figma for teams avoiding seat-based pricing. For wireframing and architecture diagrams, Excalidraw stays fast and login-free, while shadcn/ui accelerates moving straight to React and Tailwind code.',
    accentColor: 'bubblegum-pink',
    offerSlugs: [
      'penpot-open-design',
      'excalidraw-whiteboard',
      'shadcn-ui-component-primitives',
      'figma-starter-plan',
    ],
    faqs: [
      {
        question: 'What is the best open-source alternative to Figma?',
        answer:
          'Penpot is built on open web standards (SVG, CSS Grid, Flexbox) and can be self-hosted or used free in the cloud without per-seat lock-in.',
      },
    ],
  },
  {
    slug: 'firebase',
    targetName: 'Firebase',
    title: 'Free Firebase Alternatives (SQL & BaaS) | FreeStack',
    description:
      'Compare open-source Firebase alternatives with generous free tiers: Supabase, Appwrite, PocketBase, Convex, and Firebase Spark limits.',
    heading: 'Free Firebase Alternatives for Backend & Auth',
    summary:
      'Relational Postgres backends, single-file Go servers, and reactive TypeScript platforms you can self-host or launch on permanent free tiers.',
    editorialNote:
      'Developers move beyond Firebase when they want relational SQL, open-source self-hosting, or predictable free quotas. Supabase gives you Postgres + Auth + Storage, Appwrite brings a full open-source BaaS, PocketBase fits in a single Go binary, and Convex offers reactive TypeScript functions.',
    accentColor: 'grass-green',
    offerSlugs: [
      'supabase-free-plan',
      'appwrite-cloud-open-source-baas',
      'pocketbase-single-file-go-backend',
      'convex-reactive-backend-database',
      'firebase-spark-firestore-baas',
    ],
    faqs: [
      {
        question: 'Which free Firebase alternative uses PostgreSQL?',
        answer:
          'Supabase provides a managed PostgreSQL database on its free tier with built-in authentication, row-level security, storage, and edge functions.',
      },
      {
        question: 'Which alternative is easiest to self-host cheaply?',
        answer:
          'PocketBase runs as a single Go executable with embedded SQLite, making it ideal for low-cost VPS deployments or side projects.',
      },
    ],
  },
  {
    slug: 'auth0',
    targetName: 'Auth0',
    title: 'Free Auth0 Alternatives for User Auth | FreeStack',
    description:
      'Compare verified free Auth0 alternatives for authentication: Clerk, Keycloak, Supabase Auth, and Appwrite with MAU limits and card rules.',
    heading: 'Free Auth0 Alternatives for Authentication',
    summary:
      'Drop-in hosted auth, OAuth/OIDC servers, and integrated BaaS authentication options that scale generously before you pay.',
    editorialNote:
      'Choose Clerk for drop-in React/Next.js components, Auth0 when you need broad enterprise presets, Supabase or Appwrite when bundling database + auth together, or Keycloak when self-hosting full OIDC/SAML SSO with zero MAU limits.',
    accentColor: 'sky-blue',
    offerSlugs: [
      'clerk-free-authentication-user-mgmt',
      'auth0-free-identity-platform',
      'keycloak-open-source-iam-sso',
      'supabase-free-plan',
      'appwrite-cloud-open-source-baas',
    ],
    faqs: [
      {
        question: 'Which free auth provider offers unlimited self-hosted users?',
        answer:
          'Keycloak is CNCF open-source IAM supporting OAuth 2.0, OIDC, and SAML 2.0 with no per-MAU vendor billing when self-hosted.',
      },
    ],
  },
  {
    slug: 'sentry',
    targetName: 'Sentry',
    title: 'Free Sentry Alternatives for Monitoring | FreeStack',
    description:
      'Compare free error tracking and uptime monitoring alternatives to Sentry, including GlitchTip, Uptime Kuma, and Sentry Developer free limits.',
    heading: 'Free Sentry Alternatives for Error Tracking',
    summary:
      'Open-source Sentry-compatible trackers, self-hosted uptime monitors, and developer free plans for keeping production apps healthy.',
    editorialNote:
      'GlitchTip implements Sentry’s SDK protocol so you can self-host error tracking with minimal code changes, while Uptime Kuma handles status pages and HTTP/TCP uptime alerts.',
    accentColor: 'tangerine',
    offerSlugs: [
      'glitchtip-open-source-error-tracking',
      'uptime-kuma-open-source-monitoring',
      'sentry-developer-error-tracking',
    ],
    faqs: [
      {
        question: 'Is GlitchTip compatible with existing Sentry SDKs?',
        answer:
          'Yes—GlitchTip accepts events directly from standard Sentry SDKs, making migration a DSN configuration change.',
      },
    ],
  },
  {
    slug: 'zapier',
    targetName: 'Zapier',
    title: 'Free Zapier Alternatives for Automation | FreeStack',
    description:
      'Automate APIs and AI agents for $0 with open-source Zapier alternatives including n8n Community Edition and Activepieces.',
    heading: 'Free Zapier Alternatives for Workflow Automation',
    summary:
      'Visual node-based workflow builders and AI agent orchestrators you can self-host without paying per-task fees.',
    editorialNote:
      'Self-hosting n8n or Activepieces removes strict monthly task limits and gives you full control over API keys, webhooks, and custom code nodes.',
    accentColor: 'grass-green',
    offerSlugs: [
      'n8n-workflow-automation-self-hosted',
      'activepieces-open-source-zapier-alternative',
    ],
    faqs: [
      {
        question: 'Which open-source Zapier alternative is best for AI agents?',
        answer:
          'n8n Community Edition includes native AI agent nodes and 400+ integrations, while Activepieces offers an MIT-licensed visual builder for team automations.',
      },
    ],
  },
  {
    slug: 'jira',
    targetName: 'Jira',
    title: 'Free Jira Alternatives for Dev Teams | FreeStack',
    description:
      'Compare fast, free Jira alternatives including Linear, Plane, Huly, and Focalboard for issue tracking, sprints, and roadmaps.',
    heading: 'Free Jira Alternatives for Issue Tracking',
    summary:
      'Lightweight sprint trackers and open-source project boards built for speed instead of slow enterprise configuration.',
    editorialNote:
      'Linear sets the bar for keyboard-first cloud issue tracking on small teams, while Plane, Huly, and Focalboard let teams self-host issues, cycles, and Kanban boards with zero per-seat vendor costs.',
    accentColor: 'sunshine-yellow',
    offerSlugs: [
      'linear-free-issue-tracking',
      'plane-open-source-jira-linear-alternative',
      'huly-open-source-all-in-one-platform',
      'focalboard-open-source-project-boards',
    ],
    faqs: [
      {
        question: 'Which free Jira alternative is open source and self-hostable?',
        answer:
          'Plane, Huly, and Focalboard are open-source project trackers you can self-host on your own infrastructure.',
      },
    ],
  },
  {
    slug: 'mongodb',
    targetName: 'MongoDB Atlas',
    title: 'Free MongoDB Atlas Alternatives (2026) | FreeStack',
    description:
      'Compare verified free MongoDB alternatives including FerretDB, Appwrite, CockroachDB, Filess.io, and MongoDB Atlas M0 free forever cluster.',
    heading: 'Free MongoDB Atlas Alternatives for Databases',
    summary:
      'Open-source wire-compatible document layers, serverless SQL databases, and always-free cloud clusters with clear storage limits.',
    editorialNote:
      'FerretDB lets you run MongoDB workloads on top of open-source PostgreSQL. Appwrite and CockroachDB offer generous free managed tiers when you prefer relational or integrated BaaS storage.',
    accentColor: 'grass-green',
    offerSlugs: [
      'ferretdb-open-source-mongodb-postgres',
      'appwrite-cloud-open-source-baas',
      'cockroachdb-cloud-free-serverless',
      'filess-io-free-sql-databases',
      'mongodb-atlas-free-forever-m0',
    ],
    faqs: [
      {
        question: 'What is the best open-source replacement for MongoDB?',
        answer:
          'FerretDB translates MongoDB wire-protocol queries into PostgreSQL, giving you a truly open-source license without SSPL restrictions.',
      },
      {
        question: 'Does MongoDB Atlas still have a permanent free tier?',
        answer:
          'Yes—the M0 shared cluster stays free forever with 512 MB storage and no credit card required.',
      },
    ],
  },
  {
    slug: 'redis',
    targetName: 'Redis',
    title: 'Free Redis Alternatives (Valkey & More) | FreeStack',
    description:
      'Compare open-source and serverless free Redis alternatives: Valkey, Dragonfly, KeyDB, Upstash, Aiven Valkey, and Redis Cloud free tier.',
    heading: 'Free Redis Alternatives for Caching & Queues',
    summary:
      'Drop-in Linux Foundation forks, multi-threaded in-memory stores, and serverless Redis-compatible free tiers with zero card friction.',
    editorialNote:
      'Valkey is the Linux Foundation open-source fork of Redis backed by major cloud providers. Dragonfly and KeyDB add multi-threaded throughput for self-hosters, while Upstash offers pay-per-request serverless free quotas.',
    accentColor: 'bubblegum-pink',
    offerSlugs: [
      'valkey-open-source-in-memory-store',
      'dragonfly-modern-in-memory-datastore',
      'keydb-multithreaded-redis',
      'upstash-serverless-redis-kafka',
      'aiven-free-postgresql-mysql',
      'redis-cloud-free-open-source',
    ],
    faqs: [
      {
        question: 'Is Valkey a drop-in replacement for Redis?',
        answer:
          'Yes—Valkey maintains protocol compatibility with existing Redis clients while staying strictly open source under the BSD license.',
      },
      {
        question: 'Which free Redis alternative works best on serverless edge apps?',
        answer:
          'Upstash exposes REST and Redis protocols designed for serverless runtimes with a permanent free tier requiring no credit card.',
      },
    ],
  },
  {
    slug: 'airtable',
    targetName: 'Airtable',
    title: 'Free Airtable Alternatives (Open Source) | FreeStack',
    description:
      'Replace Airtable for $0 with open-source spreadsheet databases: NocoDB, Baserow, Grist, Teable, and Airtable Free plan limits.',
    heading: 'Free Airtable Alternatives for Smart Databases',
    summary:
      'Open-source collaborative spreadsheet databases built on PostgreSQL and Python so your rows, forms, and views stay unrestricted.',
    editorialNote:
      'NocoDB and Teable attach a spreadsheet interface directly on top of your own Postgres, MySQL, or SQLite tables. Baserow and Grist excel for team apps and Python-powered formulas.',
    accentColor: 'sunshine-yellow',
    offerSlugs: [
      'nocodb-open-source-airtable-alternative',
      'baserow-open-source-no-code-database',
      'grist-open-source-relational-spreadsheet',
      'teable-nextjs-postgres-airtable-alternative',
      'airtable-free-connected-apps-database',
    ],
    faqs: [
      {
        question: 'Which free Airtable alternative connects to PostgreSQL?',
        answer:
          'NocoDB and Teable both turn existing PostgreSQL tables into fast, real-time collaborative spreadsheet views with REST APIs.',
      },
    ],
  },
  {
    slug: 'slack',
    targetName: 'Slack',
    title: 'Free Slack Alternatives for Dev Teams | FreeStack',
    description:
      'Compare free and open-source Slack alternatives without 90-day message limits: Mattermost, Element/Matrix, Rocket.Chat, Discord, and Huly.',
    heading: 'Free Slack Alternatives for Team Chat',
    summary:
      'Self-hostable open-source team messengers and free community workspaces without locked message history or per-seat bills.',
    editorialNote:
      'Mattermost and Rocket.Chat replicate Slack channels and slash commands on your own server. Element runs on the federated encrypted Matrix protocol, while Discord stays free for small dev communities with voice and screen share.',
    accentColor: 'bubblegum-pink',
    offerSlugs: [
      'mattermost-open-source-team-collaboration',
      'element-matrix-decentralized-secure-chat',
      'rocket-chat-open-source-communications',
      'discord-free-communities-voice-screen',
      'huly-open-source-all-in-one-platform',
      'slack-free-team-messaging',
    ],
    faqs: [
      {
        question: 'Which free Slack alternative keeps unlimited message history?',
        answer:
          'Self-hosted open-source options like Mattermost, Rocket.Chat, and Element/Matrix store full history on your infrastructure with no 90-day cutoff.',
      },
    ],
  },
  {
    slug: 'datadog',
    targetName: 'Datadog',
    title: 'Free Datadog Alternatives (Observability) | FreeStack',
    description:
      'Compare verified free Datadog alternatives for metrics, logs, and traces: Grafana Cloud, Prometheus, OpenObserve, Better Stack, and Axiom.',
    heading: 'Free Datadog Alternatives for Observability',
    summary:
      'Open-source metrics stacks, log analytics engines, and generous cloud free tiers to monitor production without surprise host fees.',
    editorialNote:
      'Grafana Cloud pairs dashboards, Loki logs, and Tempo traces on a permanent free tier. Prometheus and OpenObserve are ideal for self-hosters seeking full control over retention and alert rules.',
    accentColor: 'tangerine',
    offerSlugs: [
      'grafana-cloud-free-observability',
      'prometheus-monitoring-alerting',
      'openobserve-logs-metrics-traces',
      'better-stack-uptime-logs-free',
      'axiom-serverless-log-analytics',
      'datadog-pro-github-student',
    ],
    faqs: [
      {
        question: 'Can I replace Datadog logs and metrics for $0?',
        answer:
          'Yes—combining Grafana Cloud Free or self-hosted Prometheus and OpenObserve covers metrics, logs, dashboards, and alerts without per-host billing.',
      },
    ],
  },
  {
    slug: 'confluence',
    targetName: 'Confluence',
    title: 'Free Confluence Alternatives (Wikis & Docs) | FreeStack',
    description:
      'Compare open-source and free Confluence alternatives: Docmost, BookStack, AFFiNE, Anytype, Docusaurus, and Confluence Free limits.',
    heading: 'Free Confluence Alternatives for Team Wikis',
    summary:
      'Open-source knowledge bases, encrypted local-first workspaces, and docs-as-code frameworks for engineering teams.',
    editorialNote:
      'Docmost and BookStack offer self-hosted hierarchical wiki spaces built for fast onboarding. For public developer docs stored in Git, Docusaurus keeps documentation reviewable in pull requests.',
    accentColor: 'sky-blue',
    offerSlugs: [
      'docmost-open-source-collaborative-wiki',
      'bookstack-self-hosted-wiki-platform',
      'affine-open-source-notion-miro-workspace',
      'anytype-local-first-p2p-workspace',
      'docusaurus-meta-documentation-generator',
      'atlassian-confluence-free-wiki',
    ],
    faqs: [
      {
        question: 'What is the best self-hosted open-source Confluence alternative?',
        answer:
          'Docmost offers modern real-time collaborative wiki pages and spaces, while BookStack organizes documentation cleanly into shelves, books, and chapters.',
      },
    ],
  },
];

export interface ComparisonHubDefinition {
  slug: string;
  title: string;
  description: string;
  heading: string;
  summary: string;
  leftSlug: string;
  rightSlug: string;
  verdict: string;
  accentColor: CategoryColorToken;
  faqs: readonly SeoFaqItem[];
}

export const COMPARISON_HUBS: readonly ComparisonHubDefinition[] = [
  {
    slug: 'supabase-vs-neon',
    title: 'Supabase vs Neon Free Tier (2026) | FreeStack',
    description:
      'Side-by-side comparison of Supabase vs Neon free PostgreSQL tiers, credit card rules, usage quotas, and official pricing citations.',
    heading: 'Supabase vs Neon — Free Tier Comparison',
    summary:
      'Compare Postgres storage, auth/storage extras, and payment card rules to choose the right free database for your next app.',
    leftSlug: 'supabase-free-plan',
    rightSlug: 'neon-serverless-postgres',
    verdict:
      'Choose Supabase if you want an all-in-one backend (Postgres + Auth + Storage + Edge Functions). Choose Neon if you only need serverless PostgreSQL with database branching.',
    accentColor: 'grass-green',
    faqs: [
      {
        question: 'Should I choose Supabase or Neon for a free Postgres project?',
        answer:
          'Pick Supabase for bundled authentication, file storage, and APIs. Pick Neon for dedicated serverless Postgres with copy-on-write branching for preview environments.',
      },
    ],
  },
  {
    slug: 'cloudflare-pages-vs-vercel',
    title: 'Cloudflare Pages vs Vercel Free Tier | FreeStack',
    description:
      'Compare Cloudflare Pages & Workers vs Vercel Hobby: unmetered bandwidth and commercial rules vs Vercel ToS §4 strictly personal / non-commercial restriction.',
    heading: 'Cloudflare Pages vs Vercel — Free Tier Comparison',
    summary:
      'Side-by-side comparison of two leading Jamstack and edge hosting platforms — including Vercel Hobby’s Terms of Service §4 rule restricting free accounts strictly to personal or non-commercial use.',
    leftSlug: 'cloudflare-pages-workers',
    rightSlug: 'vercel-hobby',
    verdict:
      'Choose Cloudflare Pages for commercial projects, unmetered static bandwidth, Workers edge compute, and strict $0 predictability. Vercel Hobby is strictly limited to personal or non-commercial use under Vercel Terms of Service §4 (with discretion to disable non-compliant deployments without notice) — upgrade to Pro for any commercial, business, or client site.',
    accentColor: 'sky-blue',
    faqs: [
      {
        question: 'Can I host a commercial or SaaS site on Vercel Hobby for free?',
        answer:
          'No. Section 4 of Vercel’s Terms of Service states: "You shall only use the Services under a Hobby plan for your personal or non-commercial use." Vercel may disable or remove non-compliant Hobby deployments with or without notice.',
      },
      {
        question: 'Which free hosting tier offers better bandwidth predictability?',
        answer:
          'Cloudflare Pages offers unmetered static bandwidth on its free tier, making it popular for public docs, commercial marketing sites, directories, and high-traffic static apps.',
      },
    ],
  },
  {
    slug: 'groq-vs-cerebras',
    title: 'Groq vs Cerebras Free LLM API (2026) | FreeStack',
    description:
      'Compare GroqCloud vs Cerebras Inference free LLM API tiers, rate limits, card requirements, and official developer documentation.',
    heading: 'Groq vs Cerebras — Free LLM API Comparison',
    summary:
      'Compare two ultra-fast AI inference free tiers designed for low-latency coding agents, chatbots, and real-time voice workflows.',
    leftSlug: 'groq-cloud-free-tier',
    rightSlug: 'cerebras-inference-free-api',
    verdict:
      'Both specialize in high-speed inference on open-weight models. Check current daily token and request-per-minute limits on their linked official docs before routing production fallbacks.',
    accentColor: 'bubblegum-pink',
    faqs: [
      {
        question: 'Can I use both Groq and Cerebras together for higher free throughput?',
        answer:
          'Yes—because both expose OpenAI-compatible APIs, you can configure automatic failover between free tiers to stay within rate limits.',
      },
    ],
  },
  {
    slug: 'turso-vs-supabase',
    title: 'Turso vs Supabase Free Tier (2026) | FreeStack',
    description:
      'Compare Turso (edge libSQL/SQLite) vs Supabase (PostgreSQL BaaS) free tiers, card rules, limits, and ideal developer use cases.',
    heading: 'Turso vs Supabase — Free Database Comparison',
    summary:
      'Edge-replicated SQLite vs full-featured managed PostgreSQL—compare free quotas and trade-offs side by side.',
    leftSlug: 'turso-starter-libsql',
    rightSlug: 'supabase-free-plan',
    verdict:
      'Choose Turso for multi-tenant SQLite databases with ultra-low read latency. Choose Supabase when your app needs PostgreSQL extensions, built-in auth, and storage.',
    accentColor: 'grass-green',
    faqs: [
      {
        question: 'Which free database is better for per-user isolated databases?',
        answer:
          'Turso’s libSQL architecture makes creating hundreds of lightweight SQLite databases straightforward on its starter tier.',
      },
    ],
  },
  {
    slug: 'render-vs-netlify',
    title: 'Render vs Netlify Free Tier (2026) | FreeStack',
    description:
      'Compare Render vs Netlify free hosting plans for static sites, Docker web services, serverless functions, and payment card policies.',
    heading: 'Render vs Netlify — Free Hosting Comparison',
    summary:
      'Traditional containers and web services on Render vs Jamstack sites and serverless functions on Netlify.',
    leftSlug: 'render-free-web-services-static',
    rightSlug: 'netlify-starter-free-hosting',
    verdict:
      'Choose Render when running long-lived Docker containers or Express/Python/Go backends. Choose Netlify for frontend Jamstack sites, forms, and serverless functions.',
    accentColor: 'sky-blue',
    faqs: [
      {
        question: 'Can I deploy Docker containers on Netlify or Render for free?',
        answer:
          'Render supports Docker web services on its free tier, while Netlify focuses on static frontends and serverless/edge functions.',
      },
    ],
  },
  {
    slug: 'clerk-vs-auth0',
    title: 'Clerk vs Auth0 Free Tier (2026) | FreeStack',
    description:
      'Compare Clerk vs Auth0 free authentication tiers: monthly active users (MAU), prebuilt UI, payment card requirements, and official docs.',
    heading: 'Clerk vs Auth0 — Free Auth Comparison',
    summary:
      'Compare MAU allowances, developer experience, and enterprise features across two top authentication platforms.',
    leftSlug: 'clerk-free-authentication-user-mgmt',
    rightSlug: 'auth0-free-identity-platform',
    verdict:
      'Choose Clerk for rapid React/Next.js drop-in UI components and clean DX. Choose Auth0 if you need its larger MAU allowance or classic OIDC/enterprise configuration options.',
    accentColor: 'sunshine-yellow',
    faqs: [
      {
        question: 'Which free auth plan includes more Monthly Active Users?',
        answer:
          'Compare the verified free quota table on this page and always confirm live MAU counts in each provider’s official pricing page.',
      },
    ],
  },
  {
    slug: 'coolify-vs-dokploy',
    title: 'Coolify vs Dokploy Free PaaS (2026) | FreeStack',
    description:
      'Compare Coolify vs Dokploy open-source self-hosted Heroku/Vercel alternatives for Docker apps, databases, and Traefik routing.',
    heading: 'Coolify vs Dokploy — Open-Source PaaS Comparison',
    summary:
      'Two leading open-source deployment dashboards that turn a single VPS into your own zero-seat PaaS.',
    leftSlug: 'coolify-open-source-heroku-vercel',
    rightSlug: 'dokploy-open-source-paas-docker',
    verdict:
      'Both are free and open source to self-host. Coolify has a vast library of one-click templates; Dokploy keeps a focused, lightweight Docker and Traefik workflow.',
    accentColor: 'tangerine',
    faqs: [
      {
        question: 'Do Coolify or Dokploy charge per-app or per-seat fees when self-hosted?',
        answer:
          'Both self-hosted open-source editions run directly on your own server without SaaS seat licensing—you only pay for (or use free-tier) VPS compute.',
      },
    ],
  },
  {
    slug: 'hoppscotch-vs-bruno',
    title: 'Hoppscotch vs Bruno API Client | FreeStack',
    description:
      'Compare Hoppscotch vs Bruno open-source Postman alternatives: browser vs desktop workflow, Git-friendly files, and offline usage.',
    heading: 'Hoppscotch vs Bruno — Free API Client Comparison',
    summary:
      'Pick the right lightweight open-source API client for fast REST, GraphQL, and WebSocket testing.',
    leftSlug: 'hoppscotch-api-client',
    rightSlug: 'bruno-git-friendly-api-client',
    verdict:
      'Choose Hoppscotch for instant browser-based testing and sharing. Choose Bruno when you want offline collections checked directly into your Git repository.',
    accentColor: 'bubblegum-pink',
    faqs: [
      {
        question: 'Which API client works best inside a Git monorepo?',
        answer:
          'Bruno stores API requests as human-readable plain-text files inside your repo folder so pull requests can review API specs alongside code.',
      },
    ],
  },
  {
    slug: 'gemini-api-vs-openrouter',
    title: 'Gemini API vs OpenRouter Free Tier | FreeStack',
    description:
      'Compare Google AI Studio (Gemini API) vs OpenRouter :free model gateway—rate limits, model variety, card rules, and official docs.',
    heading: 'Gemini API vs OpenRouter — Free AI Tier Comparison',
    summary:
      'Direct multimodal access to Gemini models vs a single unified API gateway spanning dozens of free open-weight models.',
    leftSlug: 'google-ai-studio-gemini-free',
    rightSlug: 'openrouter-free-models-gateway',
    verdict:
      'Choose Google AI Studio for native multimodal context windows directly from Google. Choose OpenRouter :free to test and swap across multiple model families through one key.',
    accentColor: 'sky-blue',
    faqs: [
      {
        question: 'Can I switch between Gemini and other free models using OpenRouter?',
        answer:
          'Yes—OpenRouter offers one OpenAI-compatible API endpoint routing to multiple :free models, though direct provider tiers often provide higher dedicated rate limits.',
      },
    ],
  },
  {
    slug: 'n8n-vs-activepieces',
    title: 'n8n vs Activepieces Free Automation | FreeStack',
    description:
      'Compare n8n Community Edition vs Activepieces open-source workflow automation tools for AI agents, webhooks, and Zapier replacement.',
    heading: 'n8n vs Activepieces — Free Automation Comparison',
    summary:
      'Two popular self-hostable automation platforms replacing expensive per-task SaaS subscriptions.',
    leftSlug: 'n8n-workflow-automation-self-hosted',
    rightSlug: 'activepieces-open-source-zapier-alternative',
    verdict:
      'Choose n8n for deep developer flexibility, custom code nodes, and mature AI agent orchestration. Choose Activepieces for its MIT license and clean business-friendly UI.',
    accentColor: 'grass-green',
    faqs: [
      {
        question: 'What is the main license difference between n8n and Activepieces?',
        answer:
          'Activepieces community edition uses the permissive MIT license, while n8n uses a Sustainable Use License—check each listing’s official docs for commercial redistribution terms.',
      },
    ],
  },
  {
    slug: 'supabase-vs-firebase',
    title: 'Supabase vs Firebase Free Tier | FreeStack',
    description:
      'Compare Supabase Free (Postgres, 2 projects, 7-day idle pause) vs Firebase Spark (Firestore 1 GiB, 50K reads/day, no card) side by side.',
    heading: 'Supabase vs Firebase — Free Tier Comparison',
    summary:
      'Open-source relational PostgreSQL vs Google’s NoSQL document backend — compare free quotas, pause policies, and lock-in trade-offs.',
    leftSlug: 'supabase-free-plan',
    rightSlug: 'firebase-spark-firestore-baas',
    verdict:
      'Choose Supabase for relational SQL, pgvector, open-source self-hosting, and predictable Postgres portability (note: 2 active projects, 500 MB DB, 5 GB egress, pauses after 7 days idle). Choose Firebase Spark for real-time mobile sync, 1 GiB Firestore with 50K reads/20K writes per day, and zero idle-project pausing—with hard daily caps requiring no card.',
    accentColor: 'grass-green',
    faqs: [
      {
        question: 'Which pauses inactive free projects: Supabase or Firebase?',
        answer:
          'Supabase Free automatically pauses projects after 7 days of inactivity (manually restorable from the dashboard). Firebase Spark Firestore databases do not pause for inactivity, though daily read/write quotas reset at midnight Pacific time.',
      },
      {
        question: 'Do Supabase Free or Firebase Spark require a credit card?',
        answer:
          'No. Both tiers allow sign-up and prototyping with no payment method required and apply hard caps instead of surprise billing.',
      },
    ],
  },
  {
    slug: 'vercel-vs-netlify',
    title: 'Vercel vs Netlify Free Tier | FreeStack',
    description:
      'Compare Vercel Hobby (ToS §4 personal / non-commercial only) vs Netlify Starter (300 pooled credits/mo hard cap, sites pause at zero).',
    heading: 'Vercel vs Netlify — Free Tier Comparison',
    summary:
      'Two flagship frontend hosts with very different free-tier rules: Vercel Hobby bans commercial traffic under ToS §4, while Netlify pools all usage into 300 monthly credits.',
    leftSlug: 'vercel-hobby',
    rightSlug: 'netlify-starter-free-hosting',
    verdict:
      'Do not run commercial, SaaS, or client sites on Vercel Hobby—Section 4 of Vercel’s Terms of Service restricts Hobby strictly to personal or non-commercial use. Netlify Free grants 300 pooled credits/month (15/prod deploy, 20/GB bandwidth, 2/10K reqs, 10/GB-hr compute, forms free) with a hard cap that pauses sites at zero. For high-traffic commercial $0 hosting, also compare Cloudflare Pages.',
    accentColor: 'sky-blue',
    faqs: [
      {
        question: 'How does Netlify’s 300-credit free plan work?',
        answer:
          'Netlify Free pools usage into 300 credits per month: production deploys cost 15 credits (previews are 0), bandwidth costs 20 credits/GB, web requests cost 2 credits/10K, serverless compute costs 10 credits/GB-hr, and forms are free. At 0 credits, sites pause until next cycle with no overage billing.',
      },
      {
        question: 'Can I host a business or indie SaaS on Vercel Hobby?',
        answer:
          'No. Vercel Terms of Service §4 restricts the Hobby plan strictly to personal or non-commercial use and allows Vercel to disable non-compliant deployments.',
      },
    ],
  },
  {
    slug: 'n8n-vs-zapier',
    title: 'n8n vs Zapier Free Tier | FreeStack',
    description:
      'n8n Cloud has no forever-free plan (14-day trial only; self-host free). Compare against Zapier Free (100 tasks/mo, two-step Zaps).',
    heading: 'n8n vs Zapier — Free Automation Comparison',
    summary:
      'A candid look at true $0 automation: Zapier gives you a hosted free tier capped at 100 tasks/mo, whereas n8n Cloud has no free tier—only a 14-day trial and a free self-hosted Community Edition.',
    leftSlug: 'n8n-workflow-automation-self-hosted',
    rightSlug: 'zapier-free-automation-platform',
    verdict:
      'Choose n8n Community Edition if you can self-host on a local machine or VPS—you get unlimited workflows, custom code, and AI agent nodes under the Sustainable Use License (n8n Cloud is a 14-day trial only, no free cloud tier). Choose Zapier Free if you want zero hosting overhead for simple 2-step Zaps (1 trigger + 1 action) under 100 tasks/month.',
    accentColor: 'tangerine',
    faqs: [
      {
        question: 'Does n8n Cloud have a forever-free plan?',
        answer:
          'No. n8n Cloud offers a 14-day free trial (1,000 executions), after which a paid plan is required. Ongoing $0 usage requires self-hosting n8n Community Edition on your own hardware or VPS.',
      },
      {
        question: 'What is included on Zapier’s Free plan?',
        answer:
          'Zapier Free includes 100 tasks per month, two-step Zaps (1 trigger + 1 action), and 15-minute polling—excluding multi-step Zaps, Filters, Paths, Webhooks, and premium apps.',
      },
    ],
  },
  {
    slug: 'postman-vs-bruno',
    title: 'Postman vs Bruno Free API Client | FreeStack',
    description:
      'Postman Free became single-user only (1 user) on Mar 1, 2026. Compare against Bruno’s MIT open-source, offline, Git-friendly `.bru` collections.',
    heading: 'Postman vs Bruno — Free API Client Comparison',
    summary:
      'Effective March 1, 2026, Postman Free covers 1 user only (shared team workspaces require Team at $19/user/mo billed annually), while Bruno keeps Git-first team collaboration free via plain-text repo files.',
    leftSlug: 'postman-free-api-platform',
    rightSlug: 'bruno-git-friendly-api-client',
    verdict:
      'Stay on Postman Free if you are a solo developer who wants cloud sync, Native Git, Specs & mock servers (0.0002 PCU/call hosted), unlimited Collection Runner, and 100 AI credits/mo. Switch to Bruno for teams of 2+, offline privacy, and zero-cost PR-based collaboration using plain-text `.bru` files under the MIT license.',
    accentColor: 'bubblegum-pink',
    faqs: [
      {
        question: 'Is Postman Free still usable for teams of 2–3 developers?',
        answer:
          'No. Effective March 1, 2026, Postman Free is strictly single-user (1 user). Shared team workspaces require the paid Team plan ($19/user/mo billed annually).',
      },
      {
        question: 'How does Bruno allow free team collaboration?',
        answer:
          'Bruno stores API collections as plain-text `.bru` files inside your local repository folder, so teams review, branch, and merge requests through Git for free without cloud seats.',
      },
    ],
  },
  {
    slug: 'jira-vs-linear',
    title: 'Jira vs Linear Free Tier | FreeStack',
    description:
      'Compare Atlassian Jira Free (10 users, unlimited issues, 2 GB) vs Linear Free (unlimited members, 2 teams, 250 active issues).',
    heading: 'Jira vs Linear — Free Plan Comparison',
    summary:
      'Enterprise-flexible Scrum boards vs keyboard-first speed: compare exact seat, team, storage, and active-issue ceilings on Jira Free and Linear Free.',
    leftSlug: 'atlassian-jira-free-plan',
    rightSlug: 'linear-free-issue-tracking',
    verdict:
      'Choose Jira Free for teams up to 10 users that need unlimited issues, Scrum/Kanban backlogs, timelines, and 2 GB storage. Choose Linear Free when more than 10 people need workspace access (unlimited members), speed matters most, and you can stay within 2 teams and 250 non-archived issues.',
    accentColor: 'sunshine-yellow',
    faqs: [
      {
        question: 'What happens when you hit Linear Free’s 250-issue limit?',
        answer:
          'The 250-issue cap counts non-archived issues (active, done, and canceled). Archiving old completed issues keeps your workspace on Free without paying per seat.',
      },
      {
        question: 'Does Jira Free cap total issues or projects?',
        answer:
          'No. Jira Free includes unlimited projects and issues for up to 10 users with 2 GB of file storage and 150 monthly automation executions.',
      },
    ],
  },
  {
    slug: 'redis-vs-valkey',
    title: 'Redis vs Valkey License & Free Tier | FreeStack',
    description:
      'Compare Redis 8 (AGPLv3 / RSALv2 / SSPLv1 tri-license + 30 MB Redis Cloud Free) vs Valkey (Linux Foundation BSD-3-Clause open-source fork).',
    heading: 'Redis vs Valkey — License & Free Tier Comparison',
    summary:
      'Redis 8 unified its open-source distribution under a tri-license (AGPLv3, RSALv2, or SSPLv1), whereas Valkey remains permissively BSD-3-Clause under the Linux Foundation.',
    leftSlug: 'redis-cloud-free-open-source',
    rightSlug: 'valkey-open-source-in-memory-store',
    verdict:
      'Choose Redis Cloud Free if you want a managed 30 MB cloud database with zero ops (30 connections, no credit card). Choose Valkey for self-hosted production and commercial SaaS/infrastructure deployments where permissive BSD-3-Clause licensing and neutral Linux Foundation governance eliminate AGPLv3/SSPL compliance friction.',
    accentColor: 'bubblegum-pink',
    faqs: [
      {
        question: 'What license does Redis 8 use?',
        answer:
          'Starting with Redis 8, Redis Open Source is tri-licensed under AGPLv3, RSALv2, and SSPLv1. Users may select one license; internal/app backends are typically unaffected, while offering a managed database service triggers source-sharing or commercial restrictions.',
      },
      {
        question: 'Is Valkey wire-compatible with Redis clients?',
        answer:
          'Yes. Forked from Redis OSS 7.2.4 under the permissive BSD-3-Clause license and governed by the Linux Foundation, Valkey stays drop-in compatible with existing Redis client libraries.',
      },
    ],
  },
  {
    slug: 'cursor-vs-github-copilot',
    title: 'Cursor (Grok Build) vs GitHub Copilot Free | FreeStack',
    description:
      'Compare Cursor/Grok Build Free (2K completions, native models only) vs GitHub Copilot Free (2K completions + AI Credits). No card on either.',
    heading: 'Grok Build (Cursor) vs GitHub Copilot — Free Tier',
    summary:
      'Side-by-side comparison of Cursor (rebranded Grok Build Desktop on Nov 30, 2026) and GitHub Copilot Free — including June 2026 AI Credits metering and IP/training opt-out rules.',
    leftSlug: 'cursor-ai-code-editor-free',
    rightSlug: 'github-copilot-free',
    verdict:
      'Both require no credit card and include 2,000 free completions/month. Pick GitHub Copilot Free if you stay inside VS Code, JetBrains, Xcode, or Neovim and want credit-based chat/agent access (note: public-code-matching filter is excluded on Free; opt out of training manually). Pick Grok Build (Cursor) if you prefer its VS Code-fork editor UX and native Grok/Composer models (third-party Claude/GPT/Gemini are excluded on Free).',
    accentColor: 'sky-blue',
    faqs: [
      {
        question: 'How does GitHub Copilot Free meter chat and agent requests?',
        answer:
          'On June 1, 2026, GitHub transitioned Copilot Free from flat 50 chat requests/month to usage-based GitHub AI Credits alongside 2,000 entry-level completions/month. Check GitHub’s official docs for current monthly credit allowances.',
      },
      {
        question: 'Are Claude, GPT, or Gemini included on Cursor / Grok Build Free?',
        answer:
          'No. Following its November 30, 2026 rebrand to Grok Build Desktop, the Free plan limits access to native Grok/Composer models only; third-party frontier models require separate paid plans.',
      },
    ],
  },
  {
    slug: 'cursor-vs-windsurf',
    title: 'Grok Build (Cursor) vs Devin Desktop (Windsurf) | FreeStack',
    description:
      'Compare Grok Build / Cursor Free (2K completions) vs Devin Desktop / Windsurf Free (unlimited Tab & inline edits, light agent quota).',
    heading: 'Grok Build (Cursor) vs Devin Desktop (Windsurf)',
    summary:
      'Compare two rebranded flagship AI IDEs: Cursor became Grok Build Desktop (Nov 30, 2026) while Windsurf became Devin Desktop (Cognition, Jun 2, 2026).',
    leftSlug: 'cursor-ai-code-editor-free',
    rightSlug: 'windsurf-agentic-ide-free',
    verdict:
      'Choose Devin Desktop (formerly Windsurf) for unlimited Tab completions, unlimited inline edits, and a light agent coding quota with no card (single seat, Devin Cloud and Slack/Linear/Git integrations require paid). Choose Grok Build Desktop (formerly Cursor) if you prefer its native Grok/Composer workflow within 2,000 free completions and 50 slow requests.',
    accentColor: 'tangerine',
    faqs: [
      {
        question: 'What happened to Windsurf?',
        answer:
          'Cognition rebranded Windsurf to Devin Desktop on June 2, 2026. The Free plan covers 1 seat with unlimited Tab completions, unlimited inline edits, limited model availability, and no Devin Cloud access.',
      },
      {
        question: 'Do either Grok Build or Devin Desktop require a credit card?',
        answer:
          'No. Both offer no-card Free tiers for individual developers.',
      },
    ],
  },
  {
    slug: 'lovable-vs-bolt',
    title: 'Lovable vs Bolt.new Free Tier | FreeStack',
    description:
      'Compare Lovable Free (5 daily / 30 mo credits + 20 Cloud credits) vs Bolt.new Free (300K tokens/day, 1M/mo, bolt.host 10 GB bandwidth).',
    heading: 'Lovable vs Bolt.new — Free AI Builder Comparison',
    summary:
      'Two leading browser-based full-stack AI app builders compared on daily ceilings, hosting quotas, custom domains, and branding badges.',
    leftSlug: 'lovable-free',
    rightSlug: 'bolt-new-free',
    verdict:
      'Choose Lovable Free for collaborative workspaces (unlimited members), 5 daily build credits (up to 30/mo), and 20 monthly Cloud credits on lovable.app subdomains (no custom domain; badge displayed; invite-only max 10 or public). Choose Bolt.new Free for full WebContainer flexibility with 300K tokens/day (1M/mo cap, no rollover) and bolt.host deploys (10 GB bandwidth; "Made in Bolt" badge).',
    accentColor: 'bubblegum-pink',
    faqs: [
      {
        question: 'Do unused free credits or tokens roll over on Lovable or Bolt.new?',
        answer:
          'No. Lovable daily credits expire at end of day (capped at 30/month) and Bolt.new unused daily (300K) and monthly (1M) tokens do not roll over.',
      },
      {
        question: 'Are commercial projects allowed on both free tiers?',
        answer:
          'Yes—both free tiers permit commercial exploration in FreeStack’s verified catalog metadata, though both display platform badges and exclude custom-domain branding removal.',
      },
    ],
  },
  {
    slug: 'obsidian-vs-notion',
    title: 'Obsidian vs Notion Free Tier | FreeStack',
    description:
      'Compare Obsidian (100% free local Markdown, commercial OK) vs Notion Free (unlimited solo pages, 5 MB upload cap, 1K-block team trial).',
    heading: 'Obsidian vs Notion — Free Notes & Wiki Comparison',
    summary:
      'Local-first plain-text Markdown vaults vs cloud collaborative databases — compare ownership, offline speed, plugins, and team limits.',
    leftSlug: 'obsidian-markdown-knowledge-base',
    rightSlug: 'notion-free-plan',
    verdict:
      'Choose Obsidian for complete file ownership, instant offline speed, 1,500+ community plugins, Canvas, and 100% free personal and commercial use with zero cloud lock-in (sync/publish are optional paid add-ons). Choose Notion Free for solo cloud docs, relational databases, web clippers, and sharing with up to 10 guests (5 MB upload cap, 7-day history, 1,000-block collaborative trial for multi-member workspaces).',
    accentColor: 'sunshine-yellow',
    faqs: [
      {
        question: 'Is Obsidian free for commercial work?',
        answer:
          'Yes. Obsidian is completely free for both personal and commercial use without requiring a license fee or account.',
      },
      {
        question: 'What is the main limit on Notion Free for small teams?',
        answer:
          'Adding extra full workspace members triggers a 1,000-block collaborative trial cap, whereas solo workspaces get unlimited pages and blocks with 10 guest collaborators.',
      },
    ],
  },
  {
    slug: 'figma-vs-penpot',
    title: 'Figma vs Penpot Free Tier | FreeStack',
    description:
      'Compare Figma Starter (unlimited drafts, 3 team files) vs Penpot (MPL-2.0 open source, unlimited files, native SVG/CSS Grid & self-hosting).',
    heading: 'Figma vs Penpot — Free UI Design Comparison',
    summary:
      'Industry-standard proprietary UI prototyping vs open-standards SVG/CSS design with zero per-seat vendor lock-in.',
    leftSlug: 'figma-starter-plan',
    rightSlug: 'penpot-open-design',
    verdict:
      'Choose Figma Starter for its massive plugin ecosystem and client familiarity when you can stay inside unlimited personal drafts and 3 collaborative team files (3 pages each; Dev Mode inspect and shared libraries require paid seats). Choose Penpot for MPL-2.0 open-source ownership, unlimited hosted Starter files/editors, native SVG + CSS Flexbox/Grid handoff, and full Docker self-hosting.',
    accentColor: 'bubblegum-pink',
    faqs: [
      {
        question: 'Which design tool supports unlimited collaborative files for free?',
        answer:
          'Penpot offers unlimited design files and editors on its hosted Starter plan and can also be self-hosted via Docker under MPL-2.0.',
      },
      {
        question: 'Do either Figma Starter or Penpot require a credit card?',
        answer:
          'No. Both Starter tiers let teams design and prototype immediately without entering a billing card.',
      },
    ],
  },
  {
    slug: 'ollama-vs-lm-studio',
    title: 'Ollama vs LM Studio Local LLMs | FreeStack',
    description:
      'Compare Ollama (CLI/daemon runner, easy Docker & Open WebUI) vs LM Studio / Jan.ai (desktop GUI, GGUF/MLX & local OpenAI server).',
    heading: 'Ollama vs LM Studio — Local LLM Runner Comparison',
    summary:
      'Headless CLI model daemon built for scripting and servers vs polished offline desktop GUIs for GGUF and Apple Silicon MLX models.',
    leftSlug: 'ollama-local-models',
    rightSlug: 'lm-studio-jan-ai-local-runners',
    verdict:
      'Choose Ollama for CLI automation, CI/dev servers, Docker integration, and pairing with Open WebUI, Aider, or Cline via an OpenAI-compatible local API. Choose LM Studio (or Jan.ai) for a one-click desktop GUI with visual Hugging Face GGUF/MLX downloads, prompt chat, and a toggleable local HTTP server — zero account or card on either.',
    accentColor: 'bubblegum-pink',
    faqs: [
      {
        question: 'Can both Ollama and LM Studio expose a local OpenAI-compatible API?',
        answer:
          'Yes. Both provide a local HTTP endpoint so coding agents and SDKs can switch from cloud APIs to offline weights by changing the base URL.',
      },
      {
        question: 'Do model weights inherit Ollama or LM Studio’s license?',
        answer:
          'No. Individual model weights (Llama, Qwen, Gemma, DeepSeek) retain their respective upstream licenses, which you should verify before commercial distribution.',
      },
    ],
  },
  {
    slug: 'appwrite-vs-supabase',
    title: 'Appwrite vs Supabase Free Tier | FreeStack',
    description:
      'Compare Appwrite (75K MAUs, 2 GB storage, OSS Docker) vs Supabase Free (Postgres, 500 MB DB, 50K MAUs, 2 projects, 7-day idle pause).',
    heading: 'Appwrite vs Supabase — Free BaaS Comparison',
    summary:
      'Document-friendly open-source BaaS across 13 function runtimes vs managed PostgreSQL with pgvector and row-level security.',
    leftSlug: 'appwrite-cloud-open-source-baas',
    rightSlug: 'supabase-free-plan',
    verdict:
      'Choose Supabase when your app centers on relational SQL, Postgres extensions like pgvector, and auto-generated PostgREST APIs (note: 2 active projects, 500 MB DB, 7-day idle pause, no daily backups). Choose Appwrite for higher free Auth MAUs (75,000 vs 50,000), 2 GB cloud storage, 750K function executions across 13 runtimes, and straightforward Docker self-hosting.',
    accentColor: 'grass-green',
    faqs: [
      {
        question: 'Which gives more free Auth MAUs: Appwrite or Supabase?',
        answer:
          'Appwrite Cloud Free includes 75,000 monthly active users vs Supabase Free’s 50,000 Auth MAUs — both require no credit card.',
      },
      {
        question: 'Can I self-host both Appwrite and Supabase?',
        answer:
          'Yes. Both are open-source platforms that can be deployed via Docker on your own infrastructure to eliminate hosted free-tier caps.',
      },
    ],
  },
  {
    slug: 'google-ai-studio-vs-groq',
    title: 'Google AI Studio vs Groq Free API | FreeStack',
    description:
      'Compare Gemini API (1M+ context, multimodal) vs GroqCloud (ultra-fast LPU inference, 1K–14.4K RPD, open weights). No card on either.',
    heading: 'Google AI Studio vs Groq — Free LLM API Comparison',
    summary:
      'Long-context multimodal Gemini models directly from Google vs ultra-low-latency LPU inference on open-weight Llama, Qwen, and Gemma models.',
    leftSlug: 'google-ai-studio-gemini-free',
    rightSlug: 'groq-cloud-free-tier',
    verdict:
      'Choose Google AI Studio (Gemini API) for huge 1M+ token context windows, native image/audio/video understanding, and structured JSON extraction (note: free-tier prompts may improve Google products unless upgraded). Choose GroqCloud for blazing-fast token generation, Whisper audio transcription, and open-weight models up to 1,000–14,400 RPD depending on model — pair both for free fallback resilience.',
    accentColor: 'sky-blue',
    faqs: [
      {
        question: 'Does Google AI Studio train on free-tier API prompts?',
        answer:
          'Google notes that free-tier prompts and responses in AI Studio / Gemini API may be used to improve Google products unless you upgrade to a paid billing tier.',
      },
      {
        question: 'Do GroqCloud or Gemini API require a credit card?',
        answer:
          'No. Both allow generating free-tier developer API keys without entering a payment card.',
      },
    ],
  },
  {
    slug: 'cline-vs-aider',
    title: 'Cline vs Aider Free Coding Agents | FreeStack',
    description:
      'Compare Cline (Apache-2.0 VS Code agent with Plan/Act & MCP) vs Aider (Apache-2.0 terminal Git-native pair programmer). Both BYOK.',
    heading: 'Cline vs Aider — Open-Source Coding Agent Comparison',
    summary:
      'Two flagship Apache-2.0 coding agents that let you pair bring-your-own free LLM APIs or local Ollama models with human-in-the-loop control.',
    leftSlug: 'cline-open-source-ide-coding-agent',
    rightSlug: 'aider-terminal-ai-pair-programmer',
    verdict:
      'Choose Cline if you live inside VS Code and want visual diff reviews, Plan/Act workflows, browser/terminal approvals, and first-class MCP server tooling. Choose Aider if you prefer a lightweight terminal loop that maps whole Git repos, edits multiple files cleanly, runs tests, and creates atomic commits automatically.',
    accentColor: 'tangerine',
    faqs: [
      {
        question: 'Are both Cline and Aider free for commercial use?',
        answer:
          'Yes. Both tools are released under the permissive Apache-2.0 license with zero subscription fees — you only supply your chosen API key or local model.',
      },
      {
        question: 'Which works better with MCP servers?',
        answer:
          'Cline ships with native MCP integration inside VS Code for connecting external tools and browsers directly into its agent loop.',
      },
    ],
  },
  {
    slug: 'cloudflare-r2-vs-aws-s3',
    title: 'Cloudflare R2 vs AWS S3 Free Tier | FreeStack',
    description:
      'Both require a credit card (card=required). Compare R2 (10 GB ongoing, $0 egress) vs AWS S3 (5 GB 12-month trial, 20K GET / 2K PUT).',
    heading: 'Cloudflare R2 vs AWS S3 — Free Storage Comparison',
    summary:
      'S3-compatible object storage compared honestly: BOTH Cloudflare R2 and Amazon S3 carry `card_required = required`, and S3’s 5 GB tier expires after 12 months.',
    leftSlug: 'cloudflare-r2-zero-egress-storage',
    rightSlug: 'aws-s3-cloud-storage-free',
    verdict:
      'Card required on BOTH (`card=required`). Choose Cloudflare R2 for ongoing 10 GB-month storage, 1M Class A / 10M Class B operations, and permanently $0 egress fees (ideal for public assets and downloads). AWS S3’s 5 GB Standard tier (20K GET / 2K PUT) expires 12 months after signup — choose it only when locked inside existing AWS IAM/VPC stacks. Need zero card? Use Backblaze B2 (10 GB forever free).',
    accentColor: 'tangerine',
    faqs: [
      {
        question: 'Do Cloudflare R2 or AWS S3 work without a credit card?',
        answer:
          'No. BOTH Cloudflare R2 and Amazon S3 require a valid payment card on file (`card_required = required`) for verification and potential overages.',
      },
      {
        question: 'Is Amazon S3’s 5 GB tier forever free like R2’s 10 GB?',
        answer:
          'No. AWS S3’s 5 GB Standard allowance lasts 12 months from signup, whereas Cloudflare R2’s 10 GB/mo free allowance with $0 egress is ongoing.',
      },
    ],
  },
  {
    slug: 'render-vs-railway',
    title: 'Render vs Railway Free Tier | FreeStack',
    description:
      'Compare Render (750 hrs/mo ongoing, 15m idle sleep, 100 GB static) vs Railway ($5 one-time starter credit). No card on either.',
    heading: 'Render vs Railway — Free Backend Hosting Comparison',
    summary:
      'Recurring free instance hours with idle sleep vs instant Postgres/Redis/Docker provisioning backed by a one-time starter credit.',
    leftSlug: 'render-free-web-services-static',
    rightSlug: 'railway-backend-databases-trial',
    verdict:
      'Choose Render for ongoing $0 projects that can tolerate a 15-minute idle spin-down (~1 min wake-up): 750 web-service hours/mo, 500 build mins/mo, and 100 GB static bandwidth with no card. Choose Railway when you want zero-sleep trial testing and one-click managed Postgres (with pgvector), Redis, MongoDB, or MySQL — noting Railway gives a one-time $5 credit, not a permanent recurring free compute tier.',
    accentColor: 'grass-green',
    faqs: [
      {
        question: 'Which platform stays free after your first month?',
        answer:
          'Render’s 750 free web-service hours and 100 GB static bandwidth renew every month (services sleep after 15m idle). Railway’s $5 starter credit is one-time only.',
      },
      {
        question: 'Do either Render or Railway require a credit card to start?',
        answer:
          'No. Both allow starting without a payment card on file.',
      },
    ],
  },
  {
    slug: 'github-vs-gitlab',
    title: 'GitHub vs GitLab Free Tier | FreeStack',
    description:
      'Compare GitHub Free (2,000 Actions min/mo, unlimited public CI) vs GitLab Free (400 CI min/mo, 5 users/namespace, built-in registry).',
    heading: 'GitHub vs GitLab — Free DevOps Comparison',
    summary:
      'Compare private CI/CD minutes, team seat limits, container registries, and self-hosting freedom across the two biggest Git platforms.',
    leftSlug: 'github-free',
    rightSlug: 'gitlab-free-tier-devops',
    verdict:
      'Choose GitHub Free for unmatched open-source network effects, unlimited Actions on public repos, 2,000 private Actions minutes/mo, Dependabot alerts, and default $0 spending limit (private branch protection requires Pro/Team). Choose GitLab Free for an all-in-one DevSecOps suite (5 users/namespace, 400 CI minutes/mo, 5 GB storage, container registry) plus free self-hosted Community Edition.',
    accentColor: 'sky-blue',
    faqs: [
      {
        question: 'Which includes more free private CI/CD minutes?',
        answer:
          'GitHub Free includes 2,000 Actions minutes/month on private repos (unlimited on public repos) vs GitLab Free’s 400 CI/CD compute minutes/month.',
      },
      {
        question: 'Can I self-host GitLab Free?',
        answer:
          'Yes. GitLab Community Edition is free to self-host on your own server, whereas GitHub Free is cloud-hosted only.',
      },
    ],
  },
  {
    slug: 'mongodb-vs-postgresql',
    title: 'MongoDB Atlas M0 vs PostgreSQL | FreeStack',
    description:
      'Compare MongoDB Atlas M0 (512 MB free forever managed, no card) vs PostgreSQL (open-source RDBMS, JSONB, ACID, self-host/PaaS ready).',
    heading: 'MongoDB Atlas vs PostgreSQL — Free Database Guide',
    summary:
      'Managed forever-free document cloud vs the world’s standard open-source relational engine with native JSONB and vector extensions.',
    leftSlug: 'mongodb-atlas-free-forever-m0',
    rightSlug: 'postgresql-open-source-rdbms',
    verdict:
      'Choose MongoDB Atlas M0 if you want a managed 512 MB cloud cluster in minutes (no card, Atlas Search & Vector Search included; pauses after 30 days of zero connections). Choose PostgreSQL (PostgreSQL License) for strict ACID transactions, complex joins, JSONB documents, pgvector embeddings, and zero vendor lock-in across Supabase, Neon, Aiven, or self-hosted Docker.',
    accentColor: 'grass-green',
    faqs: [
      {
        question: 'Can PostgreSQL store flexible JSON documents like MongoDB?',
        answer:
          'Yes. PostgreSQL’s indexed JSONB data type handles semi-structured documents alongside full SQL joins and ACID transactions.',
      },
      {
        question: 'Does MongoDB Atlas M0 expire after a trial period?',
        answer:
          'No. The 512 MB M0 cluster is free forever without a credit card, though inactive clusters pause after 30 days without connections.',
      },
    ],
  },
  {
    slug: 'umami-vs-plausible',
    title: 'Umami vs Plausible Free Analytics | FreeStack',
    description:
      'Compare Umami Cloud Free (100K events/mo, 1 site, MIT OSS) vs Plausible (NO free Cloud — 30d trial only; AGPL-3.0 self-host CE).',
    heading: 'Umami vs Plausible — Privacy Analytics Comparison',
    summary:
      'Crucial free-tier difference: Umami offers both a free hosted Hobby cloud AND MIT self-hosting, while Plausible Cloud has NO permanent free tier.',
    leftSlug: 'umami-analytics-cloud-oss',
    rightSlug: 'plausible-community-edition',
    verdict:
      'Choose Umami for a zero-ops hosted free tier (100K events/mo, 1 website, 6-month retention — NOT 3 sites) or permissive MIT self-hosting with unlimited sites. Choose Plausible Community Edition only if you self-host under AGPL-3.0 and prefer its EU-built dashboard — note Plausible Cloud has NO permanent free plan (30-day no-card trial only).',
    accentColor: 'sky-blue',
    faqs: [
      {
        question: 'Does Plausible Cloud have a free plan?',
        answer:
          'No. Plausible Cloud offers only a 30-day free trial without a card. Ongoing $0 usage requires self-hosting Plausible Community Edition (AGPL-3.0).',
      },
      {
        question: 'How does Umami’s license compare to Plausible CE?',
        answer:
          'Umami uses the permissive MIT license, while Plausible Community Edition uses AGPL-3.0 (which requires disclosing modified source if offered as a managed SaaS).',
      },
    ],
  },
  {
    slug: 'resend-vs-brevo',
    title: 'Resend vs Brevo Free Email API | FreeStack',
    description:
      'Compare Resend Free (3K/mo capped at 100/day, 1 domain) vs Brevo Free (300/day ~9K/mo, 100K contacts, EU-headquartered, SMTP & API).',
    heading: 'Resend vs Brevo — Free Email API Comparison',
    summary:
      'Developer-first React Email API vs EU-headquartered high-volume SMTP/REST relay with marketing contacts included.',
    leftSlug: 'resend-free-tier',
    rightSlug: 'brevo-free-email',
    verdict:
      'Choose Resend for React Email templates, sleek TypeScript DX, and crisp webhooks within 3,000 emails/mo (100/day cap, 1 custom domain). Choose EU-headquartered Brevo for 3× the daily sending volume (300/day, ~9,000/mo with no rollover), up to 100,000 stored contacts, and unlimited log retention — noting 1 user seat, "Sent with Brevo" branding on campaigns, and account approval before sending.',
    accentColor: 'tangerine',
    faqs: [
      {
        question: 'Does Resend let me send all 3,000 monthly emails in one day?',
        answer:
          'No. Resend Free enforces a 100 emails/day cap even when your monthly 3,000 allowance has room remaining.',
      },
      {
        question: 'Where is Brevo headquartered and does it require a credit card?',
        answer:
          'Brevo is EU-headquartered and offers its 300 emails/day free tier with no credit card required (subject to anti-spam account approval before sending).',
      },
    ],
  },
];

export interface StackBlueprintDefinition {
  slug: string;
  title: string;
  description: string;
  heading: string;
  summary: string;
  audience: string;
  accentColor: CategoryColorToken;
  layers: readonly {
    role: string;
    slug: string;
    why: string;
    /** Unique architecture slot within this stack (no competing tools in the same slot). */
    slot: string;
  }[];
  faqs: readonly SeoFaqItem[];
}

export const STACK_BLUEPRINTS: readonly StackBlueprintDefinition[] = [
  {
    slug: 'ai-agent-mcp-app',
    title: '$0 AI Agent + MCP Web App Stack (2026) | FreeStack',
    description:
      'Build an AI agent and MCP-powered web app for $0 using free LLM APIs, Vercel AI SDK, Official MCP Inspector, Chrome DevTools MCP, and E2B.',
    heading: '$0 AI Agent + MCP Web App Stack',
    summary:
      'A complete, verified zero-budget blueprint for prototyping tool-calling AI agents and Model Context Protocol apps.',
    audience: 'AI engineers, indie hackers & hackathon builders',
    accentColor: 'bubblegum-pink',
    layers: [
      { role: 'Primary Free LLM API', slug: 'nvidia-nim-free-api-catalog', why: 'High-throughput OpenAI-compatible NIM endpoints with zero billing friction.', slot: 'llm-provider' },
      { role: 'Multimodal Fallback LLM', slug: 'google-ai-studio-gemini-free', why: 'Long context window and vision/audio inputs for free prototyping.', slot: 'llm-fallback' },
      { role: 'Agent Streaming SDK', slug: 'vercel-ai-sdk-open-source', why: 'Clean TypeScript abstractions for streaming, tool calls, and structured output.', slot: 'agent-sdk' },
      { role: 'MCP Debugger', slug: 'official-mcp-inspector', why: 'Inspect tools, prompts, and resources while developing MCP servers locally.', slot: 'mcp-debugger' },
      { role: 'Browser Automation MCP', slug: 'chrome-devtools-mcp-official', why: 'Official Chrome MCP server for testing UI, console logs, and traces.', slot: 'browser-automation' },
      { role: 'Code Sandbox', slug: 'e2b-code-interpreter-sandboxes-free', why: 'Isolated cloud sandboxes for safely executing agent-generated code.', slot: 'code-sandbox' },
    ],
    faqs: [
      {
        question: 'Can I really run an AI agent prototype for $0?',
        answer:
          'Yes—combining open-source SDKs, local MCP servers, and free developer inference tiers keeps prototyping costs at zero until traffic exceeds published quotas.',
      },
    ],
  },
  {
    slug: 'full-stack-saas-mvp',
    title: '$0 Full-Stack SaaS MVP Stack (2026) | FreeStack',
    description:
      'Launch a production-ready SaaS MVP for $0 using Cloudflare Pages, Supabase Postgres, Resend email, and PostHog analytics.',
    heading: '$0 Full-Stack SaaS MVP Stack',
    summary:
      'A battle-tested developer free stack covering global hosting, Postgres, auth, transactional email, and product analytics.',
    audience: 'Solo founders, indie makers & startup MVPs',
    accentColor: 'grass-green',
    layers: [
      { role: 'Edge Hosting & CDN', slug: 'cloudflare-pages-workers', why: 'Unmetered static bandwidth with global edge deployment and serverless functions.', slot: 'edge-hosting' },
      { role: 'Database, Auth & Storage', slug: 'supabase-free-plan', why: 'Managed PostgreSQL bundled with authentication, storage, and edge functions.', slot: 'database-auth-storage' },
      { role: 'DNS, WAF & DDoS', slug: 'cloudflare-1-1-1-1-dns-waf-ddos', why: 'Universal SSL, authoritative DNS, and unmetered DDoS protection.', slot: 'dns-waf-ddos' },
      { role: 'Transactional Email', slug: 'resend-free-tier', why: 'Clean REST email API for sign-in links, receipts, and onboarding alerts.', slot: 'transactional-email' },
      { role: 'Product Analytics & Flags', slug: 'posthog-free-analytics-feature-flags', why: 'Generous monthly free events, session replays, and feature flags in one tool.', slot: 'product-analytics' },
      { role: 'Error Tracking', slug: 'sentry-developer-error-tracking', why: 'Catch frontend and backend exceptions early on the free developer tier.', slot: 'error-tracking' },
    ],
    faqs: [
      {
        question: 'When will this $0 SaaS stack start costing money?',
        answer:
          'Every component has a permanent free tier—costs only start after your active users, emails, or events exceed the official limits linked on each listing page.',
      },
    ],
  },
  {
    slug: 'secure-self-hosted-lab',
    title: '$0 Secure Self-Hosted Lab Stack (2026) | FreeStack',
    description:
      'Harden your homelab or VPS for $0 using Cloudflare Zero Trust, Tailscale mesh VPN, Bitwarden, OWASP ZAP, and Uptime Kuma.',
    heading: '$0 Secure Self-Hosted Lab Stack',
    summary:
      'Zero-trust networking, encrypted secrets, web app scanning, and uptime monitoring without monthly SaaS bills.',
    audience: 'Homelabbers, DevSecOps & self-hosters',
    accentColor: 'sky-blue',
    layers: [
      { role: 'Always-Free Compute', slug: 'oracle-cloud-always-free', why: 'Persistent free ARM/AMD cloud compute for Docker services.', slot: 'always-free-compute' },
      { role: 'Zero-Trust Tunnels', slug: 'cloudflare-zero-trust-free', why: 'Expose internal services safely without opening public router ports.', slot: 'zero-trust-tunnels' },
      { role: 'Private Mesh VPN', slug: 'tailscale-free-wireguard-mesh-vpn', why: 'Encrypted WireGuard mesh connecting laptops, phones, and servers.', slot: 'private-mesh-vpn' },
      { role: 'Secrets & Passwords', slug: 'bitwarden-open-source-password-manager', why: 'Open-source encrypted vault across desktop, mobile, and CLI.', slot: 'secrets-passwords' },
      { role: 'Security Scanner', slug: 'owasp-zap-zed-attack-proxy', why: 'Automated web vulnerability scanning before deploying public endpoints.', slot: 'security-scanner' },
      { role: 'Uptime Monitoring', slug: 'uptime-kuma-open-source-monitoring', why: 'Self-hosted status pages with instant Discord, Slack, or email alerts.', slot: 'uptime-monitoring' },
    ],
    faqs: [
      {
        question: 'Do I need to open ports on my home router for this stack?',
        answer:
          'No—pairing Tailscale for private access with Cloudflare Zero Trust tunnels keeps your home IP and inbound ports shielded.',
      },
    ],
  },
  {
    slug: 'student-hackathon-stack',
    title: '$0 Student Hackathon Stack (2026) | FreeStack',
    description:
      'Ship winning hackathon projects for $0 with GitHub Student Pack, Azure for Students, JetBrains IDEs, .TECH domain, Figma, and Cline.',
    heading: '$0 Student Hackathon Stack',
    summary:
      'Verified student benefits, pro IDEs, free domains, cloud credits, and AI coding agents you can activate before demo day.',
    audience: 'University students & first-time hackathon teams',
    accentColor: 'sunshine-yellow',
    layers: [
      { role: 'Master Student Bundle', slug: 'github-student-developer-pack', why: 'Unlocks dozens of partner pro developer tools and cloud perks in one approval.', slot: 'student-bundle' },
      { role: 'Cloud Credits (No Card)', slug: 'azure-for-students', why: 'Starter cloud credits for hosting APIs, VMs, and databases without a billing card.', slot: 'cloud-credits' },
      { role: 'Professional IDEs', slug: 'jetbrains-educational-pack', why: 'Full access to IntelliJ IDEA, WebStorm, PyCharm, and DataGrip while enrolled.', slot: 'professional-ides' },
      { role: 'Custom Domain', slug: 'dot-tech-free-student-domain', why: 'Free 1-year .tech domain for pitching your live hackathon demo cleanly.', slot: 'custom-domain' },
      { role: 'UI Prototyping', slug: 'figma-starter-plan', why: 'Rapid collaborative mockups and pitch assets with zero software cost.', slot: 'ui-prototyping' },
      { role: 'AI Coding Agent', slug: 'cline-open-source-ide-coding-agent', why: 'Open-source autonomous VS Code agent powered by your choice of free LLM API.', slot: 'ai-coding-agent' },
    ],
    faqs: [
      {
        question: 'What if I do not have a .edu email address?',
        answer:
          'Check our Student Benefits Without .edu Email collection (/collections/student-no-edu) for perks accepting student IDs, ISIC cards, or open enrollment.',
      },
    ],
  },
  {
    slug: 'api-development-testing-stack',
    title: '$0 API Development & Testing Stack (2026) | FreeStack',
    description:
      'Design, test, and monitor APIs for $0 using Hoppscotch, Postman free plan, Grafana k6, Playwright, and Checkly.',
    heading: '$0 API Development & Testing Stack',
    summary:
      'A verified zero-budget stack for building, testing, and monitoring REST APIs without upfront billing.',
    audience: 'Backend engineers, QA engineers & API product teams',
    accentColor: 'sky-blue',
    layers: [
      { role: 'API Client', slug: 'hoppscotch-api-client', why: 'Open-source API client for designing and testing REST and GraphQL requests.', slot: 'api-client' },
      { role: 'API Collaboration Platform', slug: 'postman-free-api-platform', why: 'Free plan for API design, collaboration, and test collections.', slot: 'api-collaboration' },
      { role: 'Load Testing', slug: 'grafana-k6-load-testing', why: 'Developer load and performance testing with scriptable thresholds.', slot: 'load-testing' },
      { role: 'End-to-End Testing', slug: 'playwright-end-to-end-testing', why: 'Cross-browser end-to-end testing for API-driven web flows.', slot: 'e2e-testing' },
      { role: 'API Monitoring', slug: 'checkly-synthetic-api-monitoring', why: 'Synthetic API monitoring and uptime alerts on the free hobby plan.', slot: 'api-monitoring' },
    ],
    faqs: [
      {
        question: 'Can I really test APIs for $0?',
        answer:
          'Yes—open-source API clients, free-tier collaboration platforms, and scriptable load testing keep API development and verification at zero cost until you exceed published quotas.',
      },
    ],
  },
  {
    slug: 'frontend-ui-stack',
    title: '$0 Frontend UI Stack (2026) | FreeStack',
    description:
      'Build modern UIs for $0 using Tailwind CSS, Lucide icons, shadcn/ui components, and Figma.',
    heading: '$0 Frontend UI Stack',
    summary:
      'A verified zero-budget stack for designing and shipping responsive, accessible frontend interfaces.',
    audience: 'Frontend engineers, product designers & indie makers',
    accentColor: 'bubblegum-pink',
    layers: [
      { role: 'CSS Framework', slug: 'tailwind-css-framework', why: 'Utility-first CSS framework for rapid UI development.', slot: 'css-framework' },
      { role: 'Icon Library', slug: 'lucide-icons', why: 'Consistent open-source SVG icon set for interfaces.', slot: 'icon-library' },
      { role: 'Component Library', slug: 'shadcn-ui-component-primitives', why: 'Accessible copy-paste React components built on Tailwind.', slot: 'component-library' },
      { role: 'UI Design Tool', slug: 'figma-starter-plan', why: 'Collaborative UI design and prototyping with unlimited personal drafts.', slot: 'ui-design-tool' },
    ],
    faqs: [
      {
        question: 'Can I build production UIs entirely for $0?',
        answer:
          'Yes—Tailwind, Lucide, shadcn/ui, and Figma Starter are all permanently free for personal and commercial projects within their published limits.',
      },
    ],
  },
  {
    slug: 'design-collab-stack',
    title: '$0 Design & Collaboration Stack (2026) | FreeStack',
    description:
      'Design and diagram for $0 using Penpot, Excalidraw, daisyUI, and Heroicons.',
    heading: '$0 Design & Collaboration Stack',
    summary:
      'A verified zero-budget stack for UI/UX design, whiteboarding, and component libraries.',
    audience: 'Product designers, frontend engineers & design teams',
    accentColor: 'tangerine',
    layers: [
      { role: 'UI/UX Design', slug: 'penpot-open-design', why: 'Open-source design and prototyping platform for teams.', slot: 'ui-ux-design' },
      { role: 'Whiteboard & Diagramming', slug: 'excalidraw-whiteboard', why: 'Hand-drawn style collaborative whiteboard for sketches and diagrams.', slot: 'whiteboard-diagramming' },
      { role: 'CSS Components', slug: 'daisyui-tailwind-components', why: 'Semantic Tailwind CSS component library for faster UI builds.', slot: 'css-components' },
      { role: 'Icons & Illustrations', slug: 'heroicons-tailwind-svg-icons', why: 'Hand-crafted SVG icons by Tailwind Labs for clean interfaces.', slot: 'icons-illustrations' },
    ],
    faqs: [
      {
        question: 'Are these design tools really free forever?',
        answer:
          'Yes—Penpot and Excalidraw are open-source, and daisyUI and Heroicons are permanently free component and icon libraries.',
      },
    ],
  },
  {
    slug: 'ai-local-stack',
    title: '$0 Local AI Stack (2026) | FreeStack',
    description:
      'Run AI locally for $0 using Ollama, Open WebUI, Continue, and your choice of free LLM APIs.',
    heading: '$0 Local AI Stack',
    summary:
      'A verified zero-budget stack for running open-weight models locally and self-hosting AI chat.',
    audience: 'AI engineers, researchers & privacy-conscious builders',
    accentColor: 'bubblegum-pink',
    layers: [
      { role: 'Local LLM Runtime', slug: 'ollama-local-models', why: 'Run open-weight LLMs locally on your machine with no cloud billing.', slot: 'local-llm' },
      { role: 'Cloud Inference API', slug: 'nvidia-nim-free-api-catalog', why: 'Free OpenAI-compatible NIM inference API for cloud fallback when local capacity is exhausted.', slot: 'cloud-inference-api' },
      { role: 'AI Chat UI', slug: 'open-webui-self-hosted-ai-interface', why: 'Self-hosted AI chat and RAG interface for local models.', slot: 'ai-chat-ui' },
      { role: 'Multimodal LLM API', slug: 'google-ai-studio-gemini-free', why: 'Google Gemini free tier for vision and long-context inputs.', slot: 'multimodal-llm-api' },
      { role: 'AI Coding Assistant', slug: 'continue-open-source-ai-code-assistant', why: 'Open-source IDE autocomplete and chat powered by your choice of free LLM API.', slot: 'ai-coding-assistant' },
    ],
    faqs: [
      {
        question: 'Can I run AI locally without a GPU bill?',
        answer:
          'Yes—Ollama runs models on your CPU or local GPU, and Open WebUI plus Continue give you a chat and coding interface at zero cloud cost.',
      },
    ],
  },
  {
    slug: 'database-stack',
    title: '$0 Database Stack (2026) | FreeStack',
    description:
      'Store and query data for $0 using Neon serverless Postgres with pgvector vector search.',
    heading: '$0 Database Stack',
    summary:
      'A verified zero-budget stack for managed PostgreSQL with vector search for AI applications.',
    audience: 'Backend engineers, AI engineers & full-stack developers',
    accentColor: 'tangerine',
    layers: [
      { role: 'PostgreSQL Hosting', slug: 'neon-serverless-postgres', why: 'Serverless Postgres with a generous free tier and branching.', slot: 'postgres-hosting' },
      { role: 'Vector Search', slug: 'pgvector-postgres-vector-search', why: 'Open-source vector similarity search extension for PostgreSQL.', slot: 'vector-search' },
      { role: 'Key-Value Store', slug: 'redis-cloud-free-open-source', why: 'Free tier for Redis in-memory data store and caching.', slot: 'key-value-store' },
      { role: 'Message Queue', slug: 'bullmq-redis-distributed-queues-jobs', why: 'Fast Redis-backed distributed message queue and job scheduler.', slot: 'message-queue' },
    ],
    faqs: [
      {
        question: 'Can I run a vector database for $0?',
        answer:
          'Yes—Neon\'s free tier plus pgvector gives you Postgres with vector search without a managed vector database bill.',
      },
    ],
  },
  {
    slug: 'monitoring-observability-stack',
    title: '$0 Monitoring & Observability Stack (2026) | FreeStack',
    description:
      'Monitor apps for $0 using Grafana Cloud, Prometheus, and Pyroscope continuous profiling.',
    heading: '$0 Monitoring & Observability Stack',
    summary:
      'A verified zero-budget stack for metrics, logs, traces, and continuous profiling.',
    audience: 'DevOps engineers, SREs & backend engineers',
    accentColor: 'grass-green',
    layers: [
      { role: 'Metrics, Logs & Traces', slug: 'grafana-cloud-free-observability', why: 'Grafana Cloud free forever tier for metrics, logs, and traces.', slot: 'metrics-logs-traces' },
      { role: 'Alerting', slug: 'prometheus-monitoring-alerting', why: 'CNCF metrics and alerting toolkit with a free open-source edition.', slot: 'alerting' },
      { role: 'Continuous Profiling', slug: 'pyroscope-continuous-profiling', why: 'Open-source continuous profiling for finding CPU and memory regressions.', slot: 'continuous-profiling' },
      { role: 'Product Analytics', slug: 'posthog-free-analytics-feature-flags', why: 'Generous monthly free events, session replays, and feature flags in one tool.', slot: 'product-analytics' },
    ],
    faqs: [
      {
        question: 'Can I get observability for $0?',
        answer:
          'Yes—Grafana Cloud\'s free forever tier plus open-source Prometheus and Pyroscope cover metrics, logs, traces, and profiling at zero cost.',
      },
    ],
  },
  {
    slug: 'ci-cd-stack',
    title: '$0 CI/CD Stack (2026) | FreeStack',
    description:
      'Automate builds and deploys for $0 using CircleCI, Codemagic, Act, and Dagger.',
    heading: '$0 CI/CD Stack',
    summary:
      'A verified zero-budget stack for continuous integration and deployment of web and mobile apps.',
    audience: 'DevOps engineers, mobile developers & platform teams',
    accentColor: 'sunshine-yellow',
    layers: [
      { role: 'CI/CD', slug: 'circleci-free-cicd-plan', why: '6,000 free build credits per month for web and mobile pipelines.', slot: 'ci-cd' },
      { role: 'Mobile CI/CD', slug: 'codemagic-mobile-cicd-free', why: 'Free tier for building and publishing Flutter, iOS, and Android apps.', slot: 'mobile-ci-cd' },
      { role: 'Local GitHub Actions', slug: 'nektos-act-local-github-actions', why: 'Run GitHub Actions locally in Docker without pushing commits.', slot: 'local-github-actions' },
      { role: 'Programmable CI/CD', slug: 'dagger-programmable-cicd', why: 'Programmable CI/CD engine in containers with a free open-source edition.', slot: 'programmable-ci-cd' },
    ],
    faqs: [
      {
        question: 'Can I run CI/CD pipelines for $0?',
        answer:
          'Yes—CircleCI, Codemagic, Act, and Dagger all offer free tiers or open-source editions for automating builds and deployments.',
      },
    ],
  },
  {
    slug: 'vcs-git-stack',
    title: '$0 Version Control Stack (2026) | FreeStack',
    description:
      'Manage code and CI for $0 using GitHub CLI and GitLab free tier.',
    heading: '$0 Version Control Stack',
    summary:
      'A verified zero-budget stack for Git collaboration, code hosting, and CI/CD.',
    audience: 'Software engineers, open-source maintainers & teams',
    accentColor: 'daylight',
    layers: [
      { role: 'GitHub CLI', slug: 'github-cli-official', why: 'Official GitHub CLI for managing repositories, issues, and PRs from the terminal.', slot: 'github-cli' },
      { role: 'GitHub API', slug: 'github-development-api', why: 'Free REST and GraphQL API for automating GitHub workflows.', slot: 'github-api' },
      { role: 'GitLab CI/CD', slug: 'gitlab-free-tier-devops', why: 'Free tier for SaaS and self-managed GitLab with CI/CD.', slot: 'gitlab-ci-cd' },
      { role: 'Static Hosting', slug: 'gitlab-pages-static-hosting', why: 'Free static site hosting with custom domains and CI/CD.', slot: 'static-hosting' },
    ],
    faqs: [
      {
        question: 'Can I host code and run CI for $0?',
        answer:
          'Yes—GitHub and GitLab both offer free tiers for public and private repositories with CI/CD minutes included.',
      },
    ],
  },
  {
    slug: 'paas-hosting-stack',
    title: '$0 PaaS & Hosting Stack (2026) | FreeStack',
    description:
      'Deploy apps for $0 using Render, Railway, Upstash, and PythonAnywhere.',
    heading: '$0 PaaS & Hosting Stack',
    summary:
      'A verified zero-budget stack for hosting backend services, managed databases, serverless Redis, and Python apps.',
    audience: 'Full-stack developers, backend engineers & indie makers',
    accentColor: 'grass-green',
    layers: [
      { role: 'Backend Services', slug: 'render-free-postgres-redis-backend', why: 'Free backend services including managed Postgres and key-value stores.', slot: 'backend-services' },
      { role: 'Managed Databases', slug: 'railway-backend-databases-trial', why: 'Free tier trial credits for managed Postgres, Redis, and MongoDB.', slot: 'managed-databases' },
      { role: 'Serverless Redis & Vector', slug: 'upstash-serverless-redis-kafka', why: 'Serverless Redis, vector, and QStash with a free tier.', slot: 'serverless-redis-vector' },
      { role: 'Python Hosting', slug: 'pythonanywhere-beginner-free-hosting', why: 'Free beginner plan for Django, Flask, and FastAPI cloud hosting.', slot: 'python-hosting' },
    ],
    faqs: [
      {
        question: 'Can I deploy full-stack apps for $0?',
        answer:
          'Yes—Render, Railway, Upstash, and PythonAnywhere all offer free tiers or trial credits for hosting backend services and databases.',
      },
    ],
  },
  {
    slug: 'cdn-tunnel-stack',
    title: '$0 CDN & Tunnel Stack (2026) | FreeStack',
    description:
      'Expose and secure services for $0 using Cloudflare Tunnel, Tailscale, and Cloudflare DNS/WAF.',
    heading: '$0 CDN & Tunnel Stack',
    summary:
      'A verified zero-budget stack for tunneling local servers, mesh VPN, and edge DNS/WAF protection.',
    audience: 'Homelabbers, DevOps engineers & self-hosters',
    accentColor: 'sky-blue',
    layers: [
      { role: 'Serverless Tunnel', slug: 'cloudflare-tunnels-cloudflared', why: 'Expose self-hosted servers without opening public router ports.', slot: 'serverless-tunnel' },
      { role: 'Lightweight Tunnel', slug: 'bore-localtunnel-expose-localhost', why: 'Minimal Rust TCP tunnel for exposing localhost to the cloud.', slot: 'lightweight-tunnel' },
      { role: 'Mesh VPN', slug: 'tailscale-free-wireguard-mesh-vpn', why: 'Encrypted WireGuard mesh connecting laptops, phones, and servers.', slot: 'mesh-vpn' },
      { role: 'DNS, WAF & DDoS', slug: 'cloudflare-1-1-1-1-dns-waf-ddos', why: 'Universal SSL, authoritative DNS, and unmetered DDoS protection.', slot: 'dns-waf-ddos' },
    ],
    faqs: [
      {
        question: 'Can I expose localhost securely for $0?',
        answer:
          'Yes—Cloudflare Tunnel and Tailscale let you expose internal services without opening router ports, both with free tiers.',
      },
    ],
  },
  {
    slug: 'secrets-security-stack',
    title: '$0 Secrets & Security Stack (2026) | FreeStack',
    description:
      'Manage secrets and scan for $0 using Infisical, Trivy, and Snyk free developer plan.',
    heading: '$0 Secrets & Security Stack',
    summary:
      'A verified zero-budget stack for secrets management, container scanning, and application security.',
    audience: 'DevSecOps engineers, security teams & backend engineers',
    accentColor: 'grass-green',
    layers: [
      { role: 'Secrets Management', slug: 'infisical-open-source-secrets-management', why: 'Open-source secrets management, internal PKI, and SSH with a free tier.', slot: 'secrets-management' },
      { role: 'Container Scanning', slug: 'trivy-vulnerability-scanner', why: 'Open-source container, filesystem, and IaC security scanner.', slot: 'container-scanning' },
      { role: 'IaC Scanning', slug: 'checkov-iac-static-security-scanner', why: 'Open-source infrastructure-as-code security and compliance scanner.', slot: 'iac-scanning' },
      { role: 'Application Security', slug: 'snyk-free-developer-security-platform', why: 'Free developer plan for code SAST, open-source SCA, container, and IaC scanning.', slot: 'application-security' },
    ],
    faqs: [
      {
        question: 'Can I secure my supply chain for $0?',
        answer:
          'Yes—Infisical, Trivy, and Snyk\'s free developer tier cover secrets, container scanning, and application security at zero cost.',
      },
    ],
  },
  {
    slug: 'cms-content-stack',
    title: '$0 CMS & Content Stack (2026) | FreeStack',
    description:
      'Manage content for $0 using Strapi and Payload CMS open-source headless CMS.',
    heading: '$0 CMS & Content Stack',
    summary:
      'A verified zero-budget stack for headless content management on Next.js and Node.js.',
    audience: 'Frontend engineers, content teams & indie makers',
    accentColor: 'bubblegum-pink',
    layers: [
      { role: 'Headless CMS', slug: 'strapi-open-source-headless-cms', why: 'Open-source Node.js and TypeScript headless CMS with a community edition.', slot: 'headless-cms' },
      { role: 'Next.js CMS', slug: 'payload-cms-nextjs-native-backend', why: 'MIT open-source Next.js-native headless CMS and app framework.', slot: 'nextjs-cms' },
      { role: 'Slide Decks', slug: 'slidev-markdown-presentations-developers', why: 'Open-source web-based Markdown presentation slides for developers.', slot: 'slide-decks' },
      { role: 'Reference Documentation', slug: 'mdn-web-docs', why: 'Mozilla MDN Web Docs—authoritative HTML, CSS, and JavaScript reference.', slot: 'reference-documentation' },
    ],
    faqs: [
      {
        question: 'Can I run a headless CMS for $0?',
        answer:
          'Yes—Strapi Community Edition and Payload are both open-source headless CMS platforms you can self-host for free.',
      },
    ],
  },
  {
    slug: 'rag-chatbot-stack',
    title: '$0 RAG Chatbot Stack | FreeStack',
    description:
      'Build a retrieval-augmented generation (RAG) chatbot for $0 using Gemini API, OpenRouter, pgvector, Upstash Redis, Cloudflare Pages, and PostHog.',
    heading: '$0 RAG Chatbot Stack',
    summary:
      'Focused on document retrieval, vector indexing, semantic caching, and chat hosting—distinct from our tool-calling AI Agent + MCP stack. All 6 layers require no credit card.',
    audience: 'AI engineers, full-stack builders & RAG app prototypes',
    accentColor: 'bubblegum-pink',
    layers: [
      { role: 'Primary Multimodal LLM', slug: 'google-ai-studio-gemini-free', why: 'Long context windows (1M+ tokens) for grounded RAG synthesis on a no-card free tier.', slot: 'retrieval-llm' },
      { role: 'Fallback Model Gateway', slug: 'openrouter-free-models-gateway', why: 'Single OpenAI-compatible key spanning free open-weight models when primary RPM limits hit.', slot: 'model-fallback' },
      { role: 'Vector Search Extension', slug: 'pgvector-postgres-vector-search', why: 'Open-source PostgreSQL vector indexing for chunk embeddings without a separate vector DB bill.', slot: 'vector-store' },
      { role: 'Semantic Cache & Rate Limits', slug: 'upstash-serverless-redis-kafka', why: 'Serverless Redis (256 MB, 500K commands/mo free) for prompt caching and per-user throttling.', slot: 'semantic-cache' },
      { role: 'Commercial Edge Hosting', slug: 'cloudflare-pages-workers', why: 'Unmetered static bandwidth and edge API endpoints with zero non-commercial restriction.', slot: 'edge-hosting' },
      { role: 'RAG Analytics & Flags', slug: 'posthog-free-analytics-feature-flags', why: 'Track retrieval quality, citation clicks, and prompt experiments (1M events/mo free).', slot: 'retrieval-analytics' },
    ],
    faqs: [
      {
        question: 'How is this different from the AI Agent + MCP Web App stack?',
        answer:
          'The AI Agent + MCP stack focuses on tool-calling, MCP debugging, and code sandboxes. This RAG Chatbot stack focuses on document retrieval, pgvector embeddings, Upstash caching, and production edge hosting.',
      },
      {
        question: 'Do any layers require a credit card?',
        answer:
          'No—every component in this stack offers a no-credit-card free tier or open-source release (pgvector runs inside your Postgres host such as Supabase or Neon).',
      },
    ],
  },
  {
    slug: 'mern-stack',
    title: '$0 MERN Stack Hosting Blueprint | FreeStack',
    description:
      'Deploy MongoDB, Express, React, and Node.js for $0 using MongoDB Atlas M0, Render (15m idle sleep noted), Cloudflare Pages, and Hoppscotch.',
    heading: '$0 MERN Stack Blueprint',
    summary:
      'Classic MongoDB + Express + React + Node.js setup built for students, bootcamps, and portfolio APIs with zero credit card required. Note Render’s 15-minute idle spin-down and Atlas M0’s 30-day inactivity pause.',
    audience: 'CS students, bootcamp graduates & full-stack JavaScript developers',
    accentColor: 'grass-green',
    layers: [
      { role: 'MongoDB Database', slug: 'mongodb-atlas-free-forever-m0', why: 'Forever-free M0 cluster (512 MB, no card). Note: auto-pauses after 30 days of zero connections.', slot: 'document-database' },
      { role: 'Express & Node API Host', slug: 'render-free-web-services-static', why: '750 free instance hrs/mo with Git deploys. Note: spins down after 15 minutes idle (~1 min cold wake-up).', slot: 'node-express-api' },
      { role: 'React Frontend CDN', slug: 'cloudflare-pages-workers', why: 'Unmetered static bandwidth on a global CDN—ideal for Vite/React SPAs without commercial limits.', slot: 'react-frontend-cdn' },
      { role: 'API Testing Client', slug: 'hoppscotch-api-client', why: 'Fast browser-based open-source REST/GraphQL client for testing Express endpoints instantly.', slot: 'api-testing' },
    ],
    faqs: [
      {
        question: 'Why does my free Render Express API take ~1 minute on the first request?',
        answer:
          'Render free web services automatically spin down after 15 minutes without inbound HTTP/WebSocket traffic and take roughly a minute to wake back up on the next request.',
      },
      {
        question: 'Does MongoDB Atlas M0 expire or pause?',
        answer:
          'M0 (512 MB) does not expire, requires no credit card, and automatically pauses after 30 days of zero connections (updated from 60 days; MongoDB sends a warning email 7 days prior).',
      },
    ],
  },
  {
    slug: 'python-fastapi-backend-stack',
    title: '$0 Python FastAPI Backend Stack | FreeStack',
    description:
      'Build and deploy a Python FastAPI backend for $0 using Render, Neon Postgres, Upstash Redis, GroqCloud, Bruno, and Sentry.',
    heading: '$0 Python FastAPI Backend Stack',
    summary:
      'Production-ready Python API blueprint combining serverless Postgres, Redis caching, ultra-fast LLM inference, Git-friendly API testing, and error monitoring with zero card friction.',
    audience: 'Python engineers, backend developers & AI API builders',
    accentColor: 'sky-blue',
    layers: [
      { role: 'FastAPI Web Hosting', slug: 'render-free-web-services-static', why: 'Git-connected Python/Docker service (750 hrs/mo free; spins down after 15 minutes idle).', slot: 'fastapi-hosting' },
      { role: 'Serverless PostgreSQL', slug: 'neon-serverless-postgres', why: '10 free Postgres projects (0.5 GB each, 100 CU-hrs/mo) with instant branch previews for Alembic migrations.', slot: 'postgres-database' },
      { role: 'Cache & Rate Limiting', slug: 'upstash-serverless-redis-kafka', why: '256 MB serverless Redis with 500K commands/mo free—works smoothly over HTTP or standard redis-py.', slot: 'redis-cache-queue' },
      { role: 'Low-Latency LLM API', slug: 'groq-cloud-free-tier', why: 'OpenAI-compatible fast inference for AI-powered FastAPI routes with no billing card.', slot: 'fast-llm-inference' },
      { role: 'Git-Friendly API Client', slug: 'bruno-git-friendly-api-client', why: 'Store FastAPI endpoint collections as plain-text `.bru` files directly in your repo.', slot: 'git-api-client' },
      { role: 'Error Tracking & Tracing', slug: 'sentry-developer-error-tracking', why: 'Catch FastAPI exceptions with Sentry’s Developer free plan (5,000 errors/mo, 1 user, 30-day retention).', slot: 'error-tracking' },
    ],
    faqs: [
      {
        question: 'Does Render free hosting sleep FastAPI services?',
        answer:
          'Yes—Render free web services spin down after 15 minutes of inactivity and wake on the next request (~1 minute cold start). Keep Neon and Upstash serverless so everything scales cleanly to zero.',
      },
      {
        question: 'Why pair Bruno instead of Postman for FastAPI teams?',
        answer:
          'Postman Free became strictly single-user on March 1, 2026. Bruno is MIT-licensed and stores collections directly in Git so teams collaborate free through pull requests.',
      },
    ],
  },
  {
    slug: 'portfolio-website-stack',
    title: '$0 Developer Portfolio Website Stack | FreeStack',
    description:
      'Build a blazing-fast developer portfolio for $0 using Astro, GitHub Pages, Tally unlimited forms, and Excalidraw diagrams.',
    heading: '$0 Developer Portfolio Website Stack',
    summary:
      'Zero-runtime static HTML, free global hosting, unlimited contact-form submissions, and crisp architecture diagrams for case studies—no backend server or card required.',
    audience: 'Developers, designers, students & job seekers',
    accentColor: 'sunshine-yellow',
    layers: [
      { role: 'Static Site Framework', slug: 'astro-web-framework-open-source', why: 'MIT-licensed islands framework shipping minimal JS for top Lighthouse scores and Markdown blogs.', slot: 'static-framework' },
      { role: 'Free Static Hosting', slug: 'github-pages-static', why: 'Host public repos directly from GitHub Actions (1 GB recommended size, 100 GB/mo soft bandwidth).', slot: 'static-hosting' },
      { role: 'Contact Form Builder', slug: 'tally-free-unlimited-form-builder', why: 'Unlimited forms, unlimited submissions, and conditional logic forever free—zero backend code.', slot: 'contact-form' },
      { role: 'Case-Study Diagrams', slug: 'excalidraw-whiteboard', why: 'Export clean PNG/SVG architecture diagrams for project write-ups with zero signup.', slot: 'architecture-diagrams' },
    ],
    faqs: [
      {
        question: 'Can I attach a custom domain on GitHub Pages for free?',
        answer:
          'Yes—GitHub Pages supports custom domains with free automated HTTPS certificates; you only pay your domain registrar (or use a free student domain perk).',
      },
      {
        question: 'Is Tally really unlimited on its free plan?',
        answer:
          'Tally includes unlimited forms and unlimited submissions on its forever-free tier without a credit card, making it ideal for portfolio contact forms.',
      },
    ],
  },
  {
    slug: 'no-credit-card-beginner-stack',
    title: '$0 No-Credit-Card Beginner Dev Stack | FreeStack',
    description:
      'Start shipping real web apps with 0/6 credit-card-required services: GitHub CLI, Cloudflare Pages, Supabase, GroqCloud, Resend, and PostHog.',
    heading: '$0 No-Credit-Card Beginner Stack (0/6 Card Required)',
    summary:
      'Every single layer in this starter stack is verified `card_required = not_required` in FreeStack’s catalog—no debit card, virtual card, or surprise billing risk required to launch your first real app.',
    audience: 'Students, first-time builders & developers without international credit cards',
    accentColor: 'grass-green',
    layers: [
      { role: 'Git & PR Workflow CLI', slug: 'github-cli-official', why: 'MIT-licensed official `gh` CLI for repos, PRs, and Actions—zero card required.', slot: 'git-cli' },
      { role: 'Frontend & Edge Hosting', slug: 'cloudflare-pages-workers', why: 'Unmetered static bandwidth and 100K Worker reqs/day free, commercial use allowed, no card.', slot: 'edge-hosting' },
      { role: 'Postgres, Auth & Storage', slug: 'supabase-free-plan', why: '2 active projects (500 MB DB, 50K Auth MAUs, 5 GB egress, pauses after 7d idle)—no card.', slot: 'database-auth' },
      { role: 'Free LLM API', slug: 'groq-cloud-free-tier', why: 'Fast OpenAI-compatible open-weight inference API keys created without entering a payment method.', slot: 'llm-api' },
      { role: 'Transactional Email', slug: 'resend-free-tier', why: '3,000 emails/mo (100/day cap, 1 custom domain) for sign-in links and alerts—no card.', slot: 'transactional-email' },
      { role: 'Product Analytics', slug: 'posthog-free-analytics-feature-flags', why: '1M analytics events, 1M flag requests, and 5K replays/mo free with zero card upfront.', slot: 'product-analytics' },
    ],
    faqs: [
      {
        question: 'Do any of these 6 services require a credit card at signup?',
        answer:
          'No—0 of 6 layers require a credit card (`card_required = not_required` verified across FreeStack catalog JSONs). Hard quota caps protect you from unexpected charges.',
      },
      {
        question: 'Why are AWS, Oracle Cloud, and Cloudflare R2 excluded here?',
        answer:
          'AWS Free Tier, Oracle Cloud Always Free, Google Cloud Run, and Cloudflare R2 all require a valid payment card on file for identity verification or overages, so they are intentionally excluded from this zero-card beginner stack.',
      },
    ],
  },
  {
    slug: 'ai-automation-stack',
    title: '$0 AI Automation Stack (Self-Hosted) | FreeStack',
    description:
      'Build AI workflow automations for $0 using self-hosted n8n, Activepieces, Cloudflare Tunnel, GroqCloud, and NocoDB. Hardware/VPS note included.',
    heading: '$0 AI Automation Stack (Self-Hosted)',
    summary:
      'Replace per-task automation bills with self-hosted visual workflows, fast LLM routing, spreadsheet databases, and secure webhook tunneling. Note: self-hosting n8n, Activepieces, and NocoDB requires your own always-on hardware or a VPS (n8n Cloud has no free tier—only a 14-day trial).',
    audience: 'Automation builders, ops engineers & indie founders',
    accentColor: 'tangerine',
    layers: [
      { role: 'AI Agent Orchestrator', slug: 'n8n-workflow-automation-self-hosted', why: 'Complex AI agent pipelines and custom JS/Python nodes (Sustainable Use License; self-host required for $0).', slot: 'ai-agent-orchestrator' },
      { role: 'MIT Webhook Automations', slug: 'activepieces-open-source-zapier-alternative', why: 'Permissive MIT-licensed builder for clean, commercially embeddable team flows and triggers (self-hosted).', slot: 'mit-webhook-automations' },
      { role: 'Public Webhook Tunnel', slug: 'cloudflare-tunnels-cloudflared', why: 'Receive Slack, Stripe, or GitHub webhooks securely on localhost or homelab with no open router ports.', slot: 'webhook-tunnel' },
      { role: 'Fast LLM Inference', slug: 'groq-cloud-free-tier', why: 'OpenAI-compatible fast inference powering triage, summarization, and routing nodes without a card.', slot: 'fast-llm-inference' },
      { role: 'Automation Database UI', slug: 'nocodb-open-source-airtable-alternative', why: 'AGPLv3 self-hosted Airtable alternative turning Postgres/SQLite into unlimited spreadsheet tables and APIs.', slot: 'automation-database' },
    ],
    faqs: [
      {
        question: 'Can I run this entire AI automation stack without a VPS or home server?',
        answer:
          'No—n8n Community Edition, Activepieces self-hosted, and NocoDB require your own machine or VPS to run continuously (n8n Cloud is a 14-day trial only). If you have zero server hardware, consider Zapier Free’s 100 tasks/mo hosted limit instead.',
      },
      {
        question: 'Why include both n8n and Activepieces?',
        answer:
          'They serve distinct licensing and workflow slots: n8n excels at complex developer AI agent orchestration under its Sustainable Use License, while Activepieces offers a permissive MIT license for clean commercial team automations.',
      },
    ],
  },
  {
    slug: 'vibe-coding-stack',
    title: '$0 Vibe Coding Stack (Commercial OK) | FreeStack',
    description:
      'Ship full-stack commercial apps for $0 using OpenCode Zen, Cline, Gemini API, Supabase, and Cloudflare Pages — deliberately avoiding Vercel Hobby ToS §4 limits.',
    heading: '$0 Vibe Coding Stack (No Vercel Hobby Trap)',
    summary:
      'A complete AI-assisted coding-to-deployment stack with zero credit card required and zero Vercel Hobby Terms of Service §4 non-commercial trap—Cloudflare Pages allows commercial launches out of the box.',
    audience: 'Solo builders, indie hackers & rapid AI-assisted prototypers',
    accentColor: 'bubblegum-pink',
    layers: [
      { role: 'Free Coding Model Gateway', slug: 'opencode-zen-free-coding-gateway', why: 'Ready-to-use free coding and reasoning gateway requiring zero credit card.', slot: 'free-coding-gateway' },
      { role: 'Autonomous IDE Agent', slug: 'cline-open-source-ide-coding-agent', why: 'Open-source VS Code agent that edits files, runs terminal commands, and supports BYOK APIs.', slot: 'ide-coding-agent' },
      { role: 'Multimodal LLM API', slug: 'google-ai-studio-gemini-free', why: 'Generate a no-card Gemini API key for screenshot-to-UI debugging and long-context refactors.', slot: 'multimodal-llm-api' },
      { role: 'Backend Database & Auth', slug: 'supabase-free-plan', why: 'Managed Postgres, Auth, and Storage (2 active projects, 500 MB DB, pauses after 7d idle)—no card.', slot: 'backend-database-auth' },
      { role: 'Commercial Edge Hosting', slug: 'cloudflare-pages-workers', why: 'Unmetered static bandwidth and commercial-OK hosting—replacing Vercel Hobby’s non-commercial ToS §4.', slot: 'commercial-edge-hosting' },
    ],
    faqs: [
      {
        question: 'Why does this vibe coding stack use Cloudflare Pages instead of Vercel Hobby?',
        answer:
          'Vercel Terms of Service §4 restricts the Hobby plan strictly to personal or non-commercial use. Cloudflare Pages & Workers lets indie founders deploy commercial SaaS MVPs on its free tier with unmetered static bandwidth.',
      },
      {
        question: 'Can I start vibe coding with zero credit card?',
        answer:
          'Yes—all 5 layers (OpenCode Zen, Cline, Google AI Studio, Supabase Free, and Cloudflare Pages) work with no credit card required.',
      },
      {
        question: 'What if I prefer a browser prompt-to-app builder instead of VS Code?',
        answer:
          'Swap in Lovable Free (5 daily / 30 monthly credits) or self-hosted bolt.diy (MIT, BYOK with free Gemini API or local Ollama) while keeping Cloudflare Pages for commercial-OK deploys.',
      },
    ],
  },
  {
    slug: 'eu-gdpr-privacy-saas-stack',
    title: '$0 EU & GDPR-Friendly SaaS Stack | FreeStack',
    description:
      'Build GDPR-conscious apps for $0 with Mistral Vibe, Umami, Brevo, Penpot, Keycloak & Docmost — EU residency & self-host notes included.',
    heading: '$0 EU & GDPR-Friendly SaaS Stack',
    summary:
      'European-built tools and self-hostable open-source building blocks designed to minimize US SaaS transfers and keep cookies out of your stack — zero credit card required across all 6 listings.',
    audience: 'EU founders, privacy-focused teams & GDPR-conscious SaaS builders',
    accentColor: 'grass-green',
    layers: [
      { role: 'EU AI Assistant', slug: 'mistral-vibe-free', why: 'EU-headquartered Mistral AI free plan. Note: opt out of training in Admin > Vibe > Privacy for non-enterprise use.', slot: 'eu-ai-assistant' },
      { role: 'Cookieless Analytics', slug: 'umami-analytics-cloud-oss', why: 'MIT self-hosted unlimited (or Cloud Hobby: 100K events/mo, 1 website, 6-mo retention) with no cookie banners.', slot: 'privacy-analytics' },
      { role: 'EU Email & SMTP API', slug: 'brevo-free-email', why: 'EU-headquartered transactional SMTP/REST API with 300 emails/day free forever and up to 100K contacts.', slot: 'eu-email-api' },
      { role: 'EU UI Design Platform', slug: 'penpot-open-design', why: 'Spain-built MPL-2.0 open-source design tool with native SVG/CSS layouts and optional EU self-hosting.', slot: 'design-platform' },
      { role: 'Self-Hosted IAM & SSO', slug: 'keycloak-open-source-iam-sso', why: 'CNCF Apache-2.0 identity provider (OIDC, OAuth 2.0, SAML 2.0) with full self-hosted data residency.', slot: 'identity-sso' },
      { role: 'Self-Hosted Team Wiki', slug: 'docmost-open-source-collaborative-wiki', why: 'Open-source real-time collaborative wiki via Docker Compose so internal docs stay on your EU server.', slot: 'team-wiki' },
    ],
    faqs: [
      {
        question: 'Can this entire stack stay hosted inside the EU?',
        answer:
          'Yes—Brevo and Mistral are EU-headquartered, and Umami, Penpot, Keycloak, and Docmost can all be self-hosted inside an EU datacenter or VPS (verify your VPS provider’s billing/KYC terms separately).',
      },
      {
        question: 'Does Umami Cloud Free cover 3 websites?',
        answer:
          'No—Umami Cloud Hobby is limited to 1 website and 6-month retention (100K events/mo). Self-hosting the MIT edition gives unlimited sites and events.',
      },
    ],
  },
  {
    slug: 'self-hosted-paas-stack',
    title: '$0 Self-Hosted PaaS Stack (VPS Ready) | FreeStack',
    description:
      'Turn any Linux VPS into a private PaaS for $0 software fees with Coolify, Dokploy, Valkey, Uptime Kuma & Cloudflare Zero Trust.',
    heading: '$0 Self-Hosted PaaS Stack',
    summary:
      'Run unlimited apps, Compose stacks, caching, and status pages with zero SaaS seat licensing. Note: requires your own Linux VPS or homelab hardware, and Cloudflare Zero Trust billing/card status is unconfirmed in catalog metadata.',
    audience: 'Self-hosters, indie founders & DevOps engineers owning a VPS',
    accentColor: 'sky-blue',
    layers: [
      { role: 'Primary Self-Hosted PaaS', slug: 'coolify-open-source-heroku-vercel', why: 'Apache-2.0 Heroku/Vercel alternative with 280+ one-click templates, Git PR previews, and Let’s Encrypt SSL.', slot: 'primary-paas' },
      { role: 'Lightweight Compose Panel', slug: 'dokploy-open-source-paas-docker', why: 'Focused Docker/Traefik panel with automated S3 database backups and built-in monitoring.', slot: 'compose-panel' },
      { role: 'In-Memory Cache & Store', slug: 'valkey-open-source-in-memory-store', why: 'BSD-3-Clause Linux Foundation Redis fork — unrestricted for commercial caching and queues.', slot: 'in-memory-cache' },
      { role: 'Uptime & Status Pages', slug: 'uptime-kuma-open-source-monitoring', why: 'MIT self-hosted uptime alerts and public status pages with Discord, Slack, or email notifications.', slot: 'uptime-monitoring' },
      { role: 'Zero-Trust Ingress', slug: 'cloudflare-zero-trust-free', why: 'Expose services without opening inbound ports (50 seats free; confirm payment verification rules in docs).', slot: 'zero-trust-ingress' },
    ],
    faqs: [
      {
        question: 'Is there zero hardware cost with this self-hosted PaaS stack?',
        answer:
          'No—the software licenses are $0, but Coolify, Dokploy, Valkey, and Uptime Kuma require your own Linux VPS or home server (note providers like Hetzner charge for VMs; Oracle Cloud Always Free requires a card).',
      },
      {
        question: 'Why pick Valkey instead of Redis for self-hosting?',
        answer:
          'Valkey stays strictly BSD-3-Clause under the Linux Foundation, avoiding Redis 8’s AGPLv3/RSALv2/SSPLv1 tri-license considerations.',
      },
    ],
  },
  {
    slug: 'data-science-ml-stack',
    title: '$0 Data Science & ML Stack | FreeStack',
    description:
      'Train, track, and query ML experiments for $0 with Colab, Kaggle GPUs/TPUs, Hugging Face, DuckDB, MLflow & W&B Academic (students).',
    heading: '$0 Data Science & ML Stack',
    summary:
      'Zero-card notebooks, free weekly T4 GPUs and TPUs, in-process SQL analytics, open-source experiment tracking, and academic team sweeps.',
    audience: 'Data scientists, ML engineers & university researchers',
    accentColor: 'bubblegum-pink',
    layers: [
      { role: 'Interactive GPU Notebooks', slug: 'google-colab-free-gpu-notebooks', why: 'Zero-setup browser notebooks with dynamic free NVIDIA T4 GPU sessions up to 12 hours.', slot: 'interactive-notebooks' },
      { role: 'Scheduled GPU/TPU Compute', slug: 'kaggle-notebooks-free-gpu-tpu', why: '30 hrs/week Dual T4 GPUs plus 20 hrs/week TPU v5e-8 quota for reproducible training runs.', slot: 'gpu-tpu-quota' },
      { role: 'Model & Dataset Hub', slug: 'hugging-face-hub-spaces', why: 'Unlimited public model/dataset repos plus free 2 vCPU / 16 GB RAM Spaces for live demos.', slot: 'model-dataset-hub' },
      { role: 'In-Process OLAP SQL', slug: 'duckdb-in-process-olap-sql', why: 'MIT columnar SQL engine for blazing local Parquet/CSV analysis (plus 10 GB free MotherDuck).', slot: 'olap-sql-engine' },
      { role: 'OSS Experiment Tracking', slug: 'mlflow-open-source', why: 'Apache-2.0 self-hosted tracking, LLM tracing, and model registry with zero seat limits.', slot: 'experiment-tracking' },
      { role: 'Academic Team Sweeps', slug: 'weights-and-biases-academic-plan', why: 'Student/academic-exclusive free unlimited collaborative team tracking and private runs (requires university eligibility).', slot: 'academic-tracking' },
    ],
    faqs: [
      {
        question: 'Can non-students use Weights & Biases Academic free?',
        answer:
          'No—the W&B Academic plan is exclusively for eligible university students, faculty, and academic researchers. Non-academic commercial teams can rely on Apache-2.0 MLflow self-hosted.',
      },
      {
        question: 'Which platform here gives a predictable weekly GPU allowance?',
        answer:
          'Kaggle Notebooks publishes explicit weekly allowances of 30 GPU hours (Dual T4) and 20 TPU hours (v5e-8), complementing Google Colab’s dynamic availability.',
      },
    ],
  },
  {
    slug: 'mobile-app-stack',
    title: '$0 Mobile App Stack (iOS & Android) | FreeStack',
    description:
      'Ship iOS & Android apps for $0 using Expo EAS, Flutter SDK, Supabase, Codemagic (500 min/mo), Sentry & PostHog — no card required.',
    heading: '$0 Mobile App Stack',
    summary:
      'A complete zero-card blueprint for building, signing, deploying, and monitoring cross-platform mobile apps with zero commercial trap.',
    audience: 'Mobile developers, indie app makers & Flutter/React Native teams',
    accentColor: 'tangerine',
    layers: [
      { role: 'React Native Cloud Builds', slug: 'expo-eas-free', why: '15 Android + 15 iOS EAS builds/mo (low-priority queue) plus OTA updates for 1,000 MAUs free.', slot: 'rn-cloud-builds' },
      { role: 'Cross-Platform UI SDK', slug: 'flutter-open-source-sdk', why: 'Open-source Dart SDK compiling unlimited mobile, web, and desktop apps locally.', slot: 'cross-platform-sdk' },
      { role: 'Backend, DB & Auth', slug: 'supabase-free-plan', why: 'Managed Postgres (500 MB), 50K Auth MAUs, and 1 GB storage — no card (pauses after 7d idle).', slot: 'mobile-backend' },
      { role: 'macOS M2 Mobile CI/CD', slug: 'codemagic-mobile-cicd-free', why: '500 free build minutes/month on macOS M2/Linux runners for individuals shipping Flutter/iOS/Android.', slot: 'mobile-cicd' },
      { role: 'Crash & Performance Alerts', slug: 'sentry-developer-error-tracking', why: '5,000 errors/mo, 10M spans, and 50 replays on Developer Free for catching native crashes.', slot: 'crash-monitoring' },
      { role: 'Product Analytics & Flags', slug: 'posthog-free-analytics-feature-flags', why: '1M events/mo, feature flags, and rollouts to gate mobile releases safely without app-store delays.', slot: 'mobile-analytics' },
    ],
    faqs: [
      {
        question: 'Do I need both Expo EAS and Flutter in one app?',
        answer:
          'No—pick Expo EAS if your app is React Native / TypeScript, or Flutter SDK paired with Codemagic if you prefer Dart. Both are included in separate slots so you can swap easily.',
      },
      {
        question: 'Can I build iOS binaries without owning a Mac?',
        answer:
          'Yes—Expo EAS Free (15 iOS builds/mo) and Codemagic Free (500 macOS M2 minutes/mo for individuals) compile iOS binaries in the cloud (note: Apple App Store submission still requires a paid Apple Developer account).',
      },
    ],
  },
  {
    slug: 'freelancer-agency-stack',
    title: '$0 Freelancer & Small Agency Stack | FreeStack',
    description:
      'Run client ops for $0 with Cal.com, Tally unlimited forms, Plane (12 users), Docmost wiki, Penpot & Uptime Kuma. Zero card required.',
    heading: '$0 Freelancer & Agency Stack',
    summary:
      'Replace bloated SaaS ops bills for booking calls, client intake, sprint tracking, wikis, design reviews, and site uptime monitoring — all no-card.',
    audience: 'Freelancers, solo consultants & boutique dev/design studios',
    accentColor: 'sunshine-yellow',
    layers: [
      { role: 'Client Scheduling', slug: 'cal-com-open-source-scheduling-platform', why: 'Unlimited event types and bookings free for individuals, plus open-source self-hosting.', slot: 'client-scheduling' },
      { role: 'Intake & Lead Forms', slug: 'tally-free-unlimited-form-builder', why: 'Unlimited forms, unlimited submissions, and conditional logic forever free with no card.', slot: 'intake-forms' },
      { role: 'Project & Sprint Tracking', slug: 'plane-open-source-jira-linear-alternative', why: 'Cloud Free up to 12 users (or unlimited AGPLv3 self-hosted) for client milestones and issues.', slot: 'project-tracking' },
      { role: 'Client Specs & SOP Wiki', slug: 'docmost-open-source-collaborative-wiki', why: 'Self-hosted real-time wiki with nested spaces and built-in Mermaid/Excalidraw diagrams.', slot: 'specs-wiki' },
      { role: 'UI & Brand Prototyping', slug: 'penpot-open-design', why: 'Open-source collaborative design files with unlimited editors and zero per-seat agency surcharges.', slot: 'design-review' },
      { role: 'Client Site Uptime', slug: 'uptime-kuma-open-source-monitoring', why: 'Self-hosted status pages and instant outage alerts covering all client domains at $0.', slot: 'client-uptime' },
    ],
    faqs: [
      {
        question: 'Does this stack lock me into per-seat fees when adding contractors?',
        answer:
          'No—Plane Cloud allows up to 12 users free (unlimited self-hosted), Penpot offers unlimited hosted editors, and Docmost plus Uptime Kuma have zero seat limits when self-hosted.',
      },
      {
        question: 'Can I embed Tally intake forms on client marketing sites?',
        answer:
          'Yes—Tally allows unlimited forms and submissions with custom embeds on its free tier without requiring a credit card.',
      },
    ],
  },
  {
    slug: 'oss-maintainer-stack',
    title: '$0 Open-Source Maintainer Stack | FreeStack',
    description:
      'Host, document, and monitor open-source projects for $0 using GitHub Free, Docusaurus, Cloudflare Pages, Umami & Sentry.',
    heading: '$0 Open-Source Maintainer Stack',
    summary:
      'Everything an open-source repo needs — unlimited public CI minutes, versioned docs, global CDN bandwidth, cookieless analytics, and error reporting at $0 with zero credit card.',
    audience: 'Open-source maintainers, library authors & community teams',
    accentColor: 'daylight',
    layers: [
      { role: 'Code Hosting & Public CI', slug: 'github-free', why: 'Unlimited public repos, unlimited standard Actions runners, and Dependabot alerts at $0.', slot: 'code-hosting-ci' },
      { role: 'Versioned Docs Framework', slug: 'docusaurus-meta-documentation-generator', why: 'MIT docs-as-code site generator supporting versioned docs, MDX, and PR review workflows.', slot: 'docs-framework' },
      { role: 'Global Docs CDN', slug: 'cloudflare-pages-workers', why: 'Unmetered static bandwidth and 500 builds/mo so popular OSS launches never trigger egress bills.', slot: 'docs-cdn' },
      { role: 'Cookieless Docs Analytics', slug: 'umami-analytics-cloud-oss', why: '100K events/mo free on 1 docs site (or MIT self-hosted) with zero privacy-banner friction.', slot: 'docs-analytics' },
      { role: 'Demo & CLI Error Tracking', slug: 'sentry-developer-error-tracking', why: 'Catch live demo/playground exceptions on Sentry Developer Free (5,000 errors/mo).', slot: 'error-tracking' },
    ],
    faqs: [
      {
        question: 'Are GitHub Actions minutes limited for public open-source repositories?',
        answer:
          'No—GitHub Free provides unlimited standard GitHub Actions minutes for public repositories (private repos include 2,000 minutes/month).',
      },
      {
        question: 'Why deploy Docusaurus on Cloudflare Pages?',
        answer:
          'Cloudflare Pages supplies unmetered static bandwidth on its free tier with commercial use allowed, ensuring viral documentation traffic never causes surprise charges.',
      },
    ],
  },
];

export function getAlternativeHubBySlug(slug: string): AlternativeHubDefinition | undefined {
  return ALTERNATIVE_HUBS.find((h) => h.slug === slug);
}

export function getComparisonHubBySlug(slug: string): ComparisonHubDefinition | undefined {
  return COMPARISON_HUBS.find((h) => h.slug === slug);
}

export function getStackBlueprintBySlug(slug: string): StackBlueprintDefinition | undefined {
  return STACK_BLUEPRINTS.find((s) => s.slug === slug);
}
