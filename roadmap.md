# Roadmap

- [x] Disable scan cache writes with explicit cache mode and no breakpoints; preserve identification model and single/batch parallel rules, verify with mocked Gateway requests (no additional paid calls)

- [x] Trade Night Companion step 1: Trade Desk deal calculator (Vault picks, their quick-add cards, cash balancing) on a new Trade tab; full deal browser-verified at phone size, nothing saved to the Vault
- [x] Trade Night Companion step 2: For Trade tag (card page switch, Vault bulk mark, filter, badges) and Showcase browse view without costs, notes or tabs; browser-verified at phone size with simulated saves
- [ ] Trade Night Companion step 3: complete a deal (move traded cards out, add received cards, trade ledger)

- [x] Automatically file newly saved Basketball, Football and Baseball cards into their existing sport binder/box; single and batch browser saves, binder counts and filing failure handling verified with intercepted AI responses and writes

- [x] Compare lightweight text-only valuations on three cards (five new calls, one reused baseline); candidate prepared and tested without changing saved values
- [x] Connect approved Mini text-only valuations for card refresh and batch AI fallback; preserve photo identification and existing saved values

- [x] Downsample AI-only scan photos in single and batch flows; dimensions, original-photo preservation and browser submissions verified without paid AI calls

- [x] Add a public agent connection guide with runtime MCP URL, copy controls, client-specific connect/refresh steps and shared footer access

- [x] Add public Terms of Service and Privacy Policy drafts with shared footer links
- [ ] Finalize legal drafts (Jolman Press and jolmanpress@gmail.com confirmed; awaiting owner/legal review)

- [x] Extract owner-designed CardPulse logo variants from the brand sheet and replace homepage/browser icons

- [x] Prepare CardPulse's unpaid collector campaign plan and outreach copy (United States and Canada; goal: sign up and save three cards)
- [ ] Launch collector outreach (awaiting owner-created social accounts, approved copy and community permissions; three-card activation attribution remains unverified)

- [x] Verify cardpulse.app in Google Search Console, submit its sitemap and inspect homepage indexing (Google reports URL unknown; live test/indexing request must be done in Search Console)
- [x] Light/dark toggle with a saved preference
- [x] eBay asking-price lookup on card page
- [x] Add eBay keys and verify access after exemption
- [ ] Switch to sold prices (blocked: eBay Marketplace Insights approval)

- [x] Crop card photos for captures, uploads and existing Vault images
- [x] Enlarge mobile camera frame and verify front/back capture with simulated camera
- [x] Showcase share slab (branded image: photo, grade badge, value, save/share/copy link)
- [x] Share shortcut in card page top bar; share dialog fits the app column width
- [x] Pre-Grade Inspector (Claude, PSA Value pricing) on card page
- [x] Update PSA Value fee to $39.99 and check the $500 insured-value limit in Inspector and Advisor
- [ ] Publish so the share slab, eBay pricing and Vault CSV export reach the live site (needs user action)
- [x] Vault CSV export of the cards currently shown (search, filter and sort applied)
- [x] Value freshness dots, Needs refresh filter and batch refresh with review in the Vault
- [x] Binders & boxes (icon types, many-to-many) + Vault multi-select add/remove
- [x] Binders view page with multi-select organize panel (Rookies/Team/Graded Slabs quick start)
- [x] Shareable binder/box links with owner enable/revoke controls and a read-only public page (browser-verified)
- [x] Agent integrations: OAuth consent, read-only Vault MCP tools and Vault browser tools (live use needs republish)

- [x] Rename app branding to CardPulse; retain Vault and Vault Advisor terminology
- [ ] Publish CardPulse branding to the existing site (needs user action)

- [x] Return sign-out to the expanded landing page and add a sign-in back link; both paths browser-verified
- [x] Portfolio PDF report on Analytics (summary, breakdowns, top cards with photos, full inventory; download browser-verified)
- [x] CardPulse logo for Google search, browser tabs and Apple touch icons (96px/180px assets and homepage links verified)
- [x] Phone app (iPhone and Android): shared CardPulse sign-in (email and Google) and a Vault screen with the collection estimate and saved cards; checked in Quick view in both themes against the local backend
- [ ] Phone app: confirm sign-in and the Vault on an Android emulator, then on iPhone (Quick view only so far)
- [x] Phone app: in-app account deletion (Me → Delete account) and a privacy policy screen linked from sign-in and Me; deletion run end to end in Quick view with a temporary test collector
- [ ] Phone app before store submission: publish so deletion and the updated privacy page are live, enter the privacy and deletion web addresses in Play Console, Sign in with Apple beside Google (needs the owner's Apple credentials) and a CardPulse app icon

- [x] Phone app: bottom tabs (Home, Scan, Vault, Trade, Me) with Home summary and account screen
- [x] Phone app: Vault search, status and sport filters, binder/box selection, sorting and grid/list view
- [x] Phone app: Scan tab (camera or library photo, AI identification, review form, save to Vault with sport filing); checked in Quick view in both themes
- [x] Phone app: Home tab matches the website Home (value history bars, Analytics and Vault Advisor links, top holdings, recently added, scan prompt when empty); checked in Quick view in both themes
- [x] Phone app: card details screen (photos, value and its source, value history, details, notes) opened by tapping a card on Home or in the Vault; checked in Quick view in both themes
- [x] Phone app: edit card details, notes, For trade and value from the card screen, plus AI estimate and eBay asking price checks; run end to end in Quick view with a temporary test collector
- [x] Every card value save (website and phone) saves the value, its note and its history entry together in one database step; checked on the website and through the phone operations with a temporary test collector
- [ ] Phone app: Pre-grade, photo replacement and deleting a card on the phone; Analytics and Vault Advisor screens
- [ ] Phone app: build the Trade Desk screen (tab currently points to cardpulse.app)
- [ ] Phone app Scan: confirm the camera, permission prompt and 5:7 crop on Android, then add card-shaped cropping on iPhone and the parallel picker
- [ ] Phone app: confirm the tab bar on Android and iPhone while signed in
- [x] App Store screenshot 1 (Home, 1290x2796) in expo/assets/app-store/, captured on the iPhone simulator with made-up sample cards
- [x] Google Play screenshots 1-2 (Home, Vault, 1080x1920) in expo/assets/play/, captured in Quick view with made-up sample cards; Play prefers at least 4, plus a feature graphic and 512px icon
- [x] Landing page redesigned as "The Scan Bench" (scan hero with made-up sample cards, scrolling steps, bento grid, Straight talk, questions); checked on phone and desktop in both themes
