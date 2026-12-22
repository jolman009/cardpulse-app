<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture
- Website saves and the phone's createCard operation share the pure sport-container matching in src/lib/sport-container.ts (re-exported by containers.ts); prefer a unique exact-name binder, fall back to a unique box, and report filing failures separately from completed card saves to prevent duplicates.
- Text-only estimateValue delegates to valuation.server.ts using the approved lightweight model, streaming and validated structured output; photo identification retains its independent model to avoid changing scan recognition during valuation tuning.
- Single and batch identification use browser-only AI photo copies from src/lib/ai-photo.ts; keep source state for Vault uploads so AI size limits never lower stored photo quality.
- Agent connection instructions live on the public /connect page linked from the shared footer; derive the MCP URL from the browser origin after hydration so custom domains and previews stay accurate without changing the MCP server.
- Public legal pages live at /terms and /privacy; the shared footer is rendered once around the root Outlet so legal links remain available on public and signed-in screens without being covered by the bottom tabs.
- Header logos use CDN asset pointers; crawler and home-screen icons stay real square files in public with versioned head links to refresh cached branding.
- The Home wordmark and the landing lockup are alpha-mask CDN images (Card, Pulse) filled with semantic color tokens, so they follow the theme and never trap background pixels inside letters.
- Two accent tokens: primary for value and actions, pulse for live status, scanning and AI-estimate cues; each theme defines its own contrast-safe shade.
- Site-wide tracking scripts live immediately inside the root shell head so every page includes them without duplicate page-level tags.
- Theme state is shared by a root provider, applied through semantic CSS tokens and persisted in browser storage; this keeps every screen consistent without changing card data.
- Card data is read/written from the browser via the Cloud client under RLS (owner-only); AI calls live in `src/lib/ai.functions.ts` server functions behind `requireSupabaseAuth` — keeps the AI key server-side.
- Value history is append-only rows in `valuations`; charts derive from them — no external pricing feed yet, so all values are labeled AI estimates.
- "Authenticated" verification is never user-selectable — only a trusted third-party source may set it.
- Signed-in screens live under `src/routes/_authenticated/` and share `AppShell` (bottom tab bar).
- Camera capture maps its visible guide through object-cover coordinates; a shared browser photo cropper handles scan review and existing Vault photos so saved images match the card boundary.
- Full-screen camera and crop dialogs portal to document.body to avoid transformed page containers clipping or covering their controls.
- Pre-grade inspections use Claude (Messages format) in src/lib/inspect.functions.ts, with photos sent inline by inspection-photo.server.ts; results append to card_inspections and the ROI verdict is computed in code (src/lib/grading.ts) so the fee rule is testable.
- Vault Advisor recommendations (grade/sell/trade/check first) are computed in code in src/lib/advisor.ts from estimates, latest inspection and latest eBay asking median — deterministic and testable, no extra AI call.
- Google Analytics 4 loads from the root shell using the connector's public measurement ID; custom GA events (scan_identify, save_card, advisor_tab_view) are called inline via window.gtag?.() in the handlers — no wrapper module.
- Agent integrations use an OAuth-protected app MCP server with caller-scoped Cloud access; browser-local WebMCP tools stay separate and follow the owning screen's existing controls.
- Public collection pages use revocable UUID share links and a constrained public projection; private photos stream through stable token-checked URLs only after share validation, and owner-only card fields never enter the shared payload.

- Rebrands preserve OAuth/MCP identifiers and browser storage keys; explicit domain changes update public share links, sitemap origin and robots sitemap together — keep connections and discovery consistent.

- Sign-out clears protected query state before ending the session and replaces history with the public landing page; the auth screen links back there to avoid a navigation dead end.

- Portfolio report totals are computed in code in src/lib/report.ts and drawn in the browser with pdf-lib (src/lib/report-pdf.ts, loaded on demand); the file is built first and downloaded by a second tap — keeps figures testable and downloads working on phones.

- Trade Desk math (side totals, spread, balance, cash-to-balance) is computed in code in src/lib/trade.ts; the desk keeps an in-memory draft and never writes card values — keeps deal figures testable and the Vault untouched until a deal is explicitly completed.

- The Showcase renders only the projection from src/lib/showcase.ts (showcaseCards), never raw card rows; add a field there deliberately — keeps owner-only details off a screen handed to another collector.

- identifyCard takes an optional `variations` flag (default on); callers that never show parallels, such as batch scan, pass false — avoids paying for discarded AI output.

- All AI calls go through src/lib/ai-gateway.server.ts to Vercel AI Gateway with our own AI_GATEWAY_API_KEY, never the Lovable AI Gateway — keeps AI working when hosting leaves Lovable.

- Photo identification uses streaming in identification.server.ts with explicit prompt cache mode and no breakpoints; keep that setting on both single and batch requests to avoid unused cache writes.

- The phone app lives in expo/ and shares the web app's accounts and data; it reads and writes only through zod-declared operations under src/routes/api/public/ and the generated expo/lib/api.gen.ts, keeping its Cloud client for sign-in — installed builds depend on those schemas, so change them additively.

- Phone tabs are declared once in expo/lib/tabs.ts and both tab layouts (native and Quick view) map over it; each tab folder wraps its screens in the shared TabStack and the tabs layout owns the signed-in guard — keeps phones and Quick view from drifting.

- Phone Vault search, filters, binder/box selection and sorting run in the database inside the listCards operation (optional inputs), never over loaded pages on the phone — keeps counts and paging right for large collections.

- The phone Scan tab identifies through identifyCardPhotos and saves through createCard (photos, card, value history and sport filing in one operation); the website's scan and the phone share the instruction in identification.server.ts, and the phone keeps its in-progress scan in expo/lib/scan-draft.ts — keeps both scans reading cards the same way and the AI key off the phone.
- Phone camera and photo packages load only through expo/lib/photo.ts behind a native-module check — an installed build without them shows an unavailable state instead of crashing at launch.
- Account deletion runs in src/lib/account-deletion.server.ts behind the phone's deleteAccount operation: photos, then one literal delete per user-owned table, then the sign-in; a test fails when a table with user_id is missing — a new table must never survive a deleted account.
- Every card value save, website and phone, goes through saveCardValue in src/lib/card-value.ts (the save_card_value database function) with an explicit source; new cards are inserted without a value and valued through it; clearing uses clearCardValue; the eBay lookup lives in src/lib/ebay.server.ts for both — a value, its note and its history entry are saved together or not at all, and a test fails on any other history write.
- Store screenshots use the phone's sample-data mode in expo/lib/sample-data.ts (a link with lovable-sample-data=1, memory only): screens that read the collection or the account import those reads and useSession from it, and writes stay real — keeps real collectors' cards out of store listings.
