# Chitom & Ihendu — Wedding Website

> **Single source of truth** for the project: requirements, decisions, structure, milestones, blockers and progress. It replaces the former `plan.md`. Update it whenever something is agreed with the owner, before any code for it is written. Section numbers §4, §5, §6 and §9 are cited in code comments; keep them stable.
>
> Last updated: 2026-12-06.

## 1. Objective

A beautiful, fast, responsive single-page wedding website built on the existing React + Vite project. Polished and working, without unnecessary infrastructure. Development is iterative: the shared foundation first, then one page at a time, each agreed with the owner before it's built.

## 2. Working agreement

- **The owner makes every commit.** The coding agent never commits or pushes. At the end of each piece of work it hands over a summary of what changed, how it was verified, remaining issues, and a proposed commit message.
- **Agree before building.** Before implementing a page, discuss its content, layout, assets, interactions and responsive behaviour with the owner, record the result in §9, and update the milestone in §10.
- **Never invent content.** No made-up wedding details, names, dates, venues, bank details, stories, hymns or final copy. Temporary placeholders are clearly labelled and listed as blockers in §12.
- **One page per milestone.** Keep each milestone focused so it can be committed on its own.
- **Verify before handing over.** Review the diff, run `npm run lint` and `npm run build`, check the wide and narrow layouts, and fix regressions. No secrets or unrelated changes.
- **Keep it simple.** Reuse components, avoid premature abstractions, unnecessary dependencies and speculative features. Don't scaffold a replacement project or migrate to another framework (e.g. Astro) during this build; keep components and data portable.
- After each milestone, add a row to the progress log (§13).

## 3. Technology and project setup

| Area | Current state |
| --- | --- |
| Stack | React 19, Vite 8, TypeScript 6, ESLint 10 (flat config) |
| Package manager | npm (`package-lock.json`). Scripts: `dev`, `build` (`tsc -b && vite build` → `dist/`; `tsc -b` also type-checks `functions/`, `server/`, `shared/`, `tests/`), `lint`, `preview`, `test` (Node's built-in test runner, no extra dependency), `pages:dev` (build + run the site and its Functions locally), `db:migrate:local` |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite`. No `tailwind.config`; theme tokens live in the `@theme` block in `src/index.css` |
| Fonts | Self-hosted via `@fontsource`: Parisienne 400; Cormorant Garamond 400, 400 italic, 600; Raleway 400, 400 italic, 700. `font-display: swap` |
| Path alias | `@/` → `src/` |
| Routing | None. One scrolling page with anchor deep links; the template's `react-router-dom` and pages were removed |
| Backend | Only for Well wishes (§9.6): **Cloudflare Pages Functions** (`functions/api/wishes.ts`) with **Cloudflare D1** (database `wedding-wishes`, binding `DB`) and **Turnstile** spam protection. No other server, database, payment gateway, admin or authentication. Wrangler is a devDependency for local development and migrations |
| Hosting | Intended: Cloudflare Pages (static, from `dist/`). The template's `public/_redirects` SPA fallback has since been removed; a single page with hash links doesn't need it, but a `/gallery` QR link would (blocker 7) |
| Guest photos | GuestDrop official embed in the Gallery section (§8, §9.8). External script `https://guestdrop.app/embed.js`, loaded only when the Gallery nears the viewport. If a Content-Security-Policy is ever added, allow `https://guestdrop.app` in `script-src`, `frame-src` and `img-src` |
| Git | GitHub `MaxKolbe/chitomandihendu`, connected to the Cloudflare Pages project **`theihenduseverafter`** (Git integration: every push builds and deploys, including `functions/`). The owner commits and pushes (§2) |
| Cloudflare config | `wrangler.jsonc` (committed): project name, `pages_build_output_dir`, `compatibility_date`, and the D1 binding (`database_id` `962fb4bc-b959-4466-93d2-a699480dcef9`). Committed, it's the source of truth for those fields; Cloudflare shows them read-only in the dashboard. `TURNSTILE_SECRET_KEY` stays an encrypted dashboard secret and is never in a file. The public site key is read at build time from `VITE_TURNSTILE_SITE_KEY` (set in the committed `.env.production`); if a build has none, `src/lib/turnstile.ts` falls back to the same public key, so the form never ships without one |

### File structure

```text
src/
  main.tsx                   // font imports, React root
  App.tsx                    // SiteShell + one Section per entry in config/sections.ts
  index.css                  // Tailwind import, @theme tokens, `wide` variant, base styles
  config/                    // content and settings, separate from layout
    sections.ts              // the 7 sections: id, nav label, component, ownHeading (single source)
    carousel.ts              // 5 photos: alt text, focal point; autoplay interval
    wedding.ts               // ceremony start (3pm WAT, 19 Dec 2026) and date label
    story.ts                 // Our Story entries (optional heading, paragraphs)
    weddingProgram.ts        // wedding program items
    orderOfService.ts        // order of service items, with the two hymns
    gift.ts                  // Support us bank details
    gallery.ts               // GuestDrop event ID, script and guest-page URLs; archive link for after the wedding
  hooks/
    useActiveSection.ts      // which section is being read (scroll position; last section at page bottom)
    useNearViewport.ts       // true once an element nears the viewport (lazy GuestDrop, wishes)
  lib/
    loadScript.ts            // adds an external script once (GuestDrop, Turnstile)
    turnstile.ts             // Turnstile site key + script loader
    wishesApi.ts             // fetchWishes / postWish for /api/wishes
  components/
    SiteShell.tsx            // split layout (wide) / single column (narrow); logo; carousel title
    Carousel.tsx             // crossfading photo carousel, used in both layouts
    Menu.tsx                 // hamburger button + native <dialog> navigation panel
    SectionNav.tsx           // sticky, horizontally scrolling section links (narrow only)
    Section.tsx              // <section id> wrapper with its <h2> (or ownHeading)
    Logo.tsx                 // monogram image (CSS-cropped margin)
    Countdown.tsx            // live countdown, then an ended message
    FlowerIcon.tsx           // burgundy five-petal flower (bullets, dividers)
    FlowerListItem.tsx       // flower-bulleted list item (Wedding Program, Order Of Service)
    Divider.tsx              // blush line + flower + blush line (Support us, Gallery)
    GuestDropEmbed.tsx       // lazy-loaded GuestDrop embed with fallback link
    WishesMarquee.tsx        // moving row of wish cards, Read more dialog
    LeaveWish.tsx            // "Leave a Wish" button + form dialog with Turnstile
    CloseButton.tsx          // round × button for dialogs
    Placeholder.tsx          // clearly marked stand-in for unagreed content
  sections/                  // one file per page
    Welcome.tsx  OurStory.tsx  WeddingProgram.tsx  OrderOfService.tsx
    WellWishes.tsx  SupportUs.tsx  Gallery.tsx
  assets/images/             // owner-supplied photos and logo
functions/api/wishes.ts      // Pages Function: GET/POST /api/wishes (thin wrapper)
server/                      // API logic (wishes.ts), D1 queries (d1Store.ts), minimal Cloudflare types
shared/wishRules.ts          // name/message rules shared by the API and the form
migrations/                  // D1 migrations (0001_create_wishes.sql)
tests/wishes.test.ts         // API unit tests (`npm test`)
wrangler.jsonc               // Cloudflare Pages config (see table above)
.dev.vars.example            // local secrets template (copy to .dev.vars, ignored by Git)
```

## 4. Design system

### Colour palette (final, confirmed 2026-12-06)

| Token | Colour | Hex | Role |
| --- | --- | --- | --- |
| `burgundy` | Burgundy (also "wine red") | `#641521` | Headings, accents, links, key actions |
| `blush` | Blush pink | `#E8C4C4` | Soft backgrounds, borders, decorative accents |
| `ivory` | Ivory | `#FFFFF0` | Main background |
| `dark-brown` | Dark brown | `#1a1717` | Body text |
| `olive` | Dark olive green | `#3F482B` | Strong accents, selected states |

Tokens are defined once in `src/index.css`; don't hard-code colours in components. (`dark-brown` was originally called `gray`; renamed to avoid clashing with Tailwind's `gray-*` scale.)

### Typography

- **Headings:** Parisienne (cursive fallback). Reserved for headings, never long text or dense navigation.
- **Paragraphs (`<p>`) and the countdown:** Raleway (sans-serif fallback). Applied to every `<p>` in the base styles. Raleway's default numbers vary in height, so dates, the countdown and account numbers use lining figures. (Chosen 2026-12-06; replaced an earlier Calibri request.)
- **Other text** (menu and nav links, labels, buttons, Support us message): Cormorant Garamond (serif fallback).
- **Small headings** (Our Story entries, hymn titles): Raleway bold, small uppercase, wide letter spacing, burgundy.
- Readable sizes and line heights on mobile; a consistent scale across sections.

### Visual direction and decoration

Elegant, romantic, editorial. The wedding photography is the main visual element. Consistent spacing, typography, colours and transitions across all pages. Shared decorative pieces:

- **Flower icon** (`FlowerIcon`): a simple burgundy five-petal flower. Used in dividers and, via `FlowerListItem`, as the bullet for every item in the Wedding Program and Order Of Service lists (bold Raleway item titles).
- **Divider** (`Divider`): thin blush lines either side of a small flower. Used in Support us and Gallery.
- Animations are subtle (fades, gentle hover changes) and respect `prefers-reduced-motion`.

## 5. Site structure and navigation

Seven sections, on one continuously scrolling page, in this order. (Originally eight; Hymns was removed on 2026-12-06 and its hymns moved into Order Of Service. Order Of Service was moved before Wedding Program on 2026-12-13; the §9 numbers were kept so references stay valid.)

| # | Nav label | Section ID | Requirements |
| --- | --- | --- | --- |
| 1 | Welcome | `welcome` | §9.1 |
| 2 | Our Story | `our-story` | §9.2 |
| 3 | Order Of Service | `order-of-service` | §9.4 |
| 4 | Wedding Program | `wedding-program` | §9.3 |
| 5 | Well wishes | `well-wishes` | §9.6 |
| 6 | Support us | `support-us` | §9.7 |
| 7 | Gallery | `gallery` | §9.8 |

- Labels and IDs live only in `src/config/sections.ts`.
- Every section supports deep links (`/#gallery`), including on first load.
- Menu and nav links scroll to their section, update the URL hash and the active state, and close the menu. `scroll-padding-top` keeps headings clear of the sticky header (7.5rem narrow, 2rem wide).
- The active section is tracked from scroll position; the last section becomes active at the bottom of the page.
- A section's on-page heading is its nav label unless it sets `ownHeading` and renders its own `<h2 id="{id}-heading">` (used by Support us).

## 6. Shared responsive layout

The split layout applies only when there's room for both panels: Tailwind custom variant `wide` = `min-width: 64rem` **and** landscape orientation. Everything else, including landscape phones, uses the single column.

### 6.1 Wide layout

```text
┌──────────────────────────┬──────────────────────────┐
│ ☰                   LOGO │ Welcome                  │
│                          │                          │
│                          │ Our Story                │
│   Five-photo carousel    │                          │
│   (stationary panel)     │ Order Of Service         │
│                          │                          │
│                          │ ... remaining sections   │
│ Chitom & Ihendu          │                          │
│      ● ○ ○ ○ ○           │                          │
└──────────────────────────┴──────────────────────────┘
```

- **60/40 split** (carousel/content). The carousel panel is `sticky`, full viewport height, and stays put while the page scrolls normally (no nested scroll container).
- The hamburger is fixed at the top left of the carousel. The logo floats at its top right on an ivory badge, level with the hamburger. The content panel starts directly with the first section.
- No horizontal overflow, no scroll trapping, nothing overlapping the content panel.

### 6.2 Narrow layout

```text
┌──────────────────────────┐
│ ☰                   LOGO │  ← sticky header
├──────────────────────────┤
│   Five-photo carousel    │
│ Chitom & Ihendu          │
│      ● ○ ○ ○ ○           │
├──────────────────────────┤
│ Welcome                  │
│ Our Story                │
│ ...                      │
└──────────────────────────┘
```

- Single column. The full-width carousel is in normal flow at the top and scrolls away.
- A sticky header holds the hamburger (left) and the logo (right).
- Once the carousel has scrolled away, a sticky strip of section links appears under the header. It scrolls horizontally, highlights the active section and keeps it in view. It overlays the content, so showing it causes no layout shift.

### 6.3 Carousel

- **Photos:** five, `carousel-01` to `carousel-05` in that order. Alt text and focal points (`50% 25%`–`50% 35%`, keeping faces in view) were delegated to the coding agent and are final, in `src/config/carousel.ts`.
- **Motion:** crossfades (~1.2 s) to the next photo every ~6 s, indefinitely. **No pause button**, by the owner's decision; this knowingly departs from the WCAG 2.2.2 recommendation. Under reduced motion it keeps advancing but swaps without the fade.
- **Controls:** subtle prev/next arrows, five dots, swipe (pointer events, no library).
- **Loading:** the first photo loads eagerly at high priority; the others load after it. Autoplay waits until the next photo is ready, so a slow connection never fades to blank. The container fixes the size, so there's no layout shift.
- **Title overlay:** "Chitom & Ihendu" (Parisienne, white, the page's `<h1>`) at the bottom left, just above the dots, over a soft dark gradient. It stays put while photos change. (An accompanying paragraph was added and then removed in M1.)

### 6.4 Menu and accessibility

- The hamburger opens a slide-in panel listing all seven sections, built on the native `<dialog>`: focus is trapped inside, Esc or a backdrop click closes it, and focus returns to the button. The active section is marked.
- Keyboard navigation, visible focus, descriptive accessible names, correct expanded/current states, and a skip link to the content.
- Semantic landmarks, one `<h1>`, logical section headings, descriptive photo alt text.
- `prefers-reduced-motion` disables decorative animation and smooth scrolling.

## 7. Performance and deployment

- **Mobile-first:** many guests will be on mobile data. Minimal JavaScript and fonts, no large animation libraries or third-party scripts.
- **Images:** the owner supplies photos already converted and optimized; the site uses them as supplied (no resize script or originals folder in the repo). The current exports are still full resolution (blockers 1–2, §12). Don't lazy-load the first photo.
- **Targets** (not guarantees; record real test conditions): mobile Lighthouse Performance 90+ (stretch 95+), LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms.
- **Deployment:** Git-integrated Cloudflare Pages (project `theihenduseverafter`, live at `theihenduseverafter-8td.pages.dev`) with HTTPS: every push to GitHub builds with `npm run build`, serves `dist/`, and deploys the Pages Functions in `functions/`. (Dashboard drag-and-drop uploads would not deploy Functions; don't use them.) Confirm the custom domain before release.
- **Database changes** go through D1 migrations in `migrations/`, applied with Wrangler: locally `npm run db:migrate:local`, in production `npx wrangler d1 migrations apply wedding-wishes --remote` (only with the owner's approval).

## 8. Guest photo sharing

- GuestDrop collects, displays and lets guests download photos and videos. The Gallery section uses **GuestDrop's official embed** for the event (an iframe GuestDrop sizes itself), following its integration rules: keep the GuestDrop credit link, don't change the event ID or script URL, no fixed height, and use only options from https://guestdrop.app/docs/embed.md. Don't build an upload service or load guest photos into the site's own code.
- Before launch: verify the free-plan limits, guest access, downloads, expiry and backup on the real event, and test the upload/view/download journey on a guest's phone without an organizer account. Don't promise unlimited storage or permanent access.
- After the wedding: back up the photos, then in `src/config/gallery.ts` set `mode: "archive"` and fill in `archive.url` (Google Drive proposed). The section then shows a link to the archive and no longer loads GuestDrop. Keep the website link stable for printed QR codes, and decide `/gallery` vs `/#gallery` before printing (blocker 7).
- Never put credentials or secrets in client code. The Well wishes backend (§9.6) is the only server-side code.

## 9. Page requirements

Each page is filled in only once its requirements are agreed with the owner.

### 9.1 Welcome

**Agreed 2026-12-06.** Built in M1.

1. Section heading "Welcome".
2. This text, word for word:
   > By God's grace, two hearts have found their home in each other. We invite you to celebrate with us as we begin this beautiful journey together.
3. **Wedding date:** "Saturday, 19th December 2026" (bold, burgundy, uppercase, lining figures). Fixed text, not formatted per locale, so visitors abroad never see a different date.
4. **Countdown** to the ceremony start, **3:00 pm West Africa Time (WAT, UTC+1)**, i.e. `2026-12-19T15:00:00+01:00`, so it's correct in any time zone.
   - Days / hours / minutes / seconds as `00   00   00   00`, spread across the full section width, with labels Days, Hours, Mins, Secs underneath. Days show three digits if more than 99 days remain.
   - Raleway, lining tabular figures (no jitter). Numbers are 48px, rising to 60px from 1280px wide.
   - Ticks every second. Screen readers get a readable label, not an announcement every tick.
   - Afterwards it's replaced by **"IT'S HAPPENING NOW!"**, live at 3:00 pm WAT and on every later visit.
5. **"Discover our story"**: a text-style link, no underline, followed by ▾ (`&#9662;`), scrolling to Our Story.

Not included: venue details, RSVP or any other copy.

### 9.2 Our Story

**Agreed 2026-12-06.** Built in M2.

- **The real story** (supplied by the owner 2026-12-13, word for word): nine paragraphs under the "Our Story" heading, with no subheading. It replaced the original lorem ipsum placeholder.
- Content lives in `src/config/story.ts` as a list of entries, each with an optional `heading` and a `body` list of paragraphs (`
` inside a paragraph is a line break). Every entry renders in order; no code changes needed to edit the text. For a Q&A, add one entry per question (question → `heading`, answer → `body`).
- Optional headings use the shared small-heading style (§4); paragraphs are Raleway, spaced evenly, at a comfortable reading width.

### 9.3 Wedding Program

**Agreed 2026-12-13.** Built in M3. Same style and pattern as Order Of Service (§9.4): a list with a burgundy flower bullet per item (shared `FlowerListItem`).

- Items, in order: Arrival of Guests; Introduction of Special Guests; Introduction/Grand Entrance of Both Families (Bride’s Family & Groom’s Family); Introduction/Grand Entrance of the Couple; Opening Prayer; Opening Remark by the Chairman of the Occasion; Breaking of Kola Nut; Cutting of Cake; Wedding Toast; Couples First Dance; Bouquet Toss; Dance Dance Dance; Presentation of Gifts; Vote of Thanks; Closing Remarks & Closing Prayers.
- The owner's list marked items with ★ (one with ⭐️); on the site every item uses the flower bullet, matching Order Of Service.
- Item names are as supplied by the owner, tidied to consistent title case at the owner's request (2026-12-13), in `src/config/weddingProgram.ts`.

### 9.4 Order Of Service

**Agreed 2026-12-06.** Built in M4. Also holds the hymns (replacing the Hymns page).

- Items, in order: Opening Prayer; Songs of Worship; Bridal Entry; First Hymn; Sermon; Vows, Joining & Blessing; Signing of Marriage Certificate; Announcement/Closing; Recessional Hymn; Order of Photography (added 2026-12-14).
- Each item has a burgundy flower icon as its bullet (shared `FlowerListItem`, as in §9.3).
- Two items show their hymn under the name: the hymn title (small-heading style), then numbered verses, one line per hymn line. Wrapped lines get a hanging indent so each line stays distinct on phones.
  - **First Hymn: "God, Give Us Christian Homes"**, 4 verses.
  - **Recessional Hymn: "To God Be the Glory"**, 3 verses. The refrain is printed in full (italic) after verse 1, and shown as "Refrain" after verses 2 and 3.
- **Order of Photography** lists 24 photo groups under its title, in the owner's order (Couple with PPA … Couple with Grace & Laurels Attorneys). It's a compact numbered list: numbers styled like the hymn verse numbers, tight spacing, slightly smaller text, and two columns where the column is wide enough (the single-column layout on tablets); one column on phones and in the wide layout's content panel.
- Item names, hymn text and photo groups are as supplied by the owner (photo groups tidied at the owner's request: possessive apostrophes, "best man", "Obra Legal", "well-wishers"), in `src/config/orderOfService.ts`. An item can have a `hymn` or a numbered `list` under its title.

### 9.5 Hymns

**Removed 2026-12-06.** The hymns are part of Order Of Service (§9.4). The number is kept so other references stay valid.

### 9.6 Well wishes

**Agreed 2026-12-14.** Built in M6. A digital guestbook: guests read each other's wishes and leave their own; new wishes appear immediately, without a reload. Wishes that pass validation and Turnstile are published straight away; there's no admin screen (manage entries in the D1 dashboard if needed).

**Page**
- Section heading "Well wishes". Below it, a **continuously moving marquee** of wish cards, then a centred **Leave a Wish** button (filled burgundy pill).
- **Cards:** white, blush border, rounded, fixed width. Message in Raleway (plain text, line breaks kept), visually clamped to about 6 lines; clamped cards get **Read more**, which opens the full wish in a small dialog. The guest's name sits below in the small-heading style.
- **Marquee:** CSS animation (no JavaScript loop). Two identical halves, each repeating the wishes to at least 8 cards, so the loop has no visible jump; speed about 7 s per card. Pauses on hover and keyboard focus. Loop copies are `aria-hidden` and `inert`, so each wish is announced once and copies can't be tabbed to. Under reduced motion it becomes a still row the visitor scrolls sideways. Bleeds to the content panel's edges with soft faded ends, without page overflow.
- **States:** placeholder cards while loading; an empty state ("No wishes yet. Be the first to leave Chitom & Ihendu a wish.") instead of invented messages; an error state ("The wishes couldn't load right now.") with **Try again**. *(That copy was written by the coding agent; the owner may change it.)*
- Wishes are only fetched when the section approaches the viewport.

**Leave a Wish dialog** (native `<dialog>`: focus moves to the name field, focus is trapped, Esc / × / backdrop close it)
- Fields: **Your name** (max 60 characters) and **Your wish** (max 500, with a live counter). Character counts treat an emoji as one character.
- A hidden **honeypot** field (`website`) for basic spam filtering.
- **Turnstile** widget (explicit render, script loaded once); full width when there's room, compact on very narrow phones. Token expiry and errors are handled; the widget resets after every attempt because tokens are single-use. The site key comes from `VITE_TURNSTILE_SITE_KEY`, falling back to the site's public key in code (requested by the owner, 2026-12-14). The dialog still has a configuration-error state that disables sending if no key is available, so protection is never skipped.
- Errors appear under the relevant field (and focus moves there); server errors appear as an alert. While sending, the button reads "Sending…" and is disabled, and the dialog can't be closed, so a wish can't be sent twice by accident.
- On success: "Thank you! Your wish has been added to the guestbook." The new wish is added to the front of the marquee.

**API** (`functions/api/wishes.ts` → `server/wishes.ts`; same origin only, no CORS)
- `GET /api/wishes` → `{ "wishes": [{ id, name, message, created_at }] }`, the latest 100, newest first.
- `POST /api/wishes` with `{ name, message, turnstileToken, website }` → `201 { "wish": {…} }`. In order:
  1. Reject cross-origin requests (403), non-JSON (415), bodies over 4 KB (413), malformed JSON (400).
  2. Validate on the server with the same rules as the form (`shared/wishRules.ts`): trim, collapse whitespace, remove control and invisible formatting characters (keeping line breaks and emoji joiners), reject empty or too-long values, reject a filled honeypot (400 with field errors).
  3. **Rate limit:** 5 submissions per IP per 10 minutes (429 with `Retry-After`). Stored in D1 as an HMAC-SHA256 of the IP, keyed with the Turnstile secret, never the raw IP. A single statement checks and records, so parallel requests can't slip past. Rows older than an hour are deleted.
  4. **Turnstile:** server-side Siteverify with `TURNSTILE_SECRET_KEY`; requires success **and** a hostname matching the request (403 otherwise). Unreachable Siteverify → 502. A missing secret fails closed (500).
  5. Insert with a prepared statement and return the new wish.
- Every error response is generic JSON; database errors, stack traces and Turnstile details are never returned. All responses are `no-store`.

**Database** (`migrations/0001_create_wishes.sql`): `wishes` (id, name, message, created_at, with length checks and a `created_at` index) and `rate_limits` (key_hash, created_at, with an index).

**Local development**
1. Copy `.dev.vars.example` to `.dev.vars` (Cloudflare's always-pass test secret, plus `TURNSTILE_ALLOWED_HOSTNAMES=example.com`, because the test secret reports that hostname). Create `.env.production.local` with the test site key from `.env.example`.
2. `npm run db:migrate:local` (creates the tables in a local SQLite copy under `.wrangler/`).
3. `npm run pages:dev`, then open http://localhost:8788. (`npm run dev` doesn't run Functions, so the guestbook can't load there.)

### 9.7 Support us

**Agreed 2026-12-06.** Built in M7. Centred, elegant, minimal. Display only: no payment gateway or backend.

- **Botanical heart ornament** (heart outline with small olive leaves) above the heading.
- **Heading:** "With Grateful Hearts" (Parisienne, burgundy). The nav label stays "Support us" (the section uses `ownHeading`).
- **Message** (Cormorant Garamond, olive): "Celebrating with you means the world to us. If you would like to contribute towards the beginning of our forever, we would be incredibly grateful."
- **Divider** below the message (§4).
- **"A Gift of Love" card:** white, subtle blush border, rounded, soft shadow that deepens on hover, small gift icon. Shows the real details (supplied 2026-12-13): Account Name **Chitom Ani**, Bank **Guarantee Trust Bank (GT Bank)**, Account Number **0665971676**. The account number is large, bold and burgundy.
- **Copy button:** copies the account number and shows "Copied!" for 2 seconds; the result is announced to screen readers. Falls back to a hidden-text copy, then "Copy failed".
- **Sign-off:** *With love and appreciation,* then **Chitom & Ihendu** (burgundy).
- Details live in `src/config/gift.ts`. They're public by design; no secrets in client code.

### 9.8 Gallery

**Agreed 2026-12-13.** Built in M8. Centred text like Support us, with the embed at full content width.

- **Heading:** "Through Your Eyes" (Parisienne, burgundy). The nav label stays "Gallery" (`ownHeading`).
- **Message** (Cormorant Garamond, olive): "Every photograph tells a story. Help us preserve the beautiful, unexpected and unforgettable moments of our special day."
- **Divider** (§4), then the **GuestDrop embed**, then the **closing line** (Cormorant italic, olive): "Our day, through the eyes of those we love."
- **Embed** (`GuestDropEmbed`), with GuestDrop's supplied options for event `cmxlsxndc000hli08yckkepq1`: opens on the photo gallery, with a switch to upload (`data-view="gallery"`, `data-views="upload,gallery"`), `data-theme="light"`, `data-accent="#641521"` (burgundy), `data-font="serif"`, `data-surface="none"`. Plus `data-heading="off"` (our heading sits above it, as GuestDrop recommends) and a descriptive `data-title` for the iframe. The GuestDrop credit link stays inside.
  - **Loading:** nothing from GuestDrop loads until the Gallery is within about 800px of the viewport (or on a `/#gallery` deep link). The script is added to the page once and never again (it also survives React's double effects in development). The embed markup is never re-rendered by React, because GuestDrop reads it once and inserts its iframe.
  - **Sizing:** full width of the content column (the right-hand panel on wide screens, the page width on phones), no fixed height; GuestDrop sizes the iframe to its content, so there's no nested scrolling. Some space is reserved while it loads.
  - **Fallback:** if the script fails to load, or no iframe appears within 15 seconds, a card says the gallery couldn't load and links to the guest page, https://guestdrop.app/u/cmxlsxndc000hli08yckkepq1 (new tab).
- All event links live in `src/config/gallery.ts`, including the after-the-wedding switch to an archive link (§8).

## 10. Milestones

Each milestone is handed over with a summary and the commit message below; the owner commits it (§2).

| # | Milestone | Status | Commit message | Notes |
| --- | --- | --- | --- | --- |
| M0 | Foundation: theme, shell, carousel, menu, navigation | Done | `feat: establish wedding site layout and design system` | Includes the 60/40 split, logo placement and carousel title overlay |
| M1 | Welcome (§9.1) | Done | `feat: implement welcome page` | Countdown to 3pm WAT; Raleway paragraphs |
| M2 | Our Story (§9.2) | Done | `feat: implement our story page` | Real story text added 2026-12-13 |
| M3 | Wedding Program (§9.3) | Done | `feat: implement wedding program page` | Same pattern as Order Of Service; shared `FlowerListItem` |
| M4 | Order Of Service (§9.4) | Done | `feat: implement order of service page` | Includes removing the Hymns section |
| M5 | ~~Hymns~~ | Removed | — | Merged into M4 |
| M6 | Well wishes (§9.6) | Done (live) | `feat: implement well wishes guestbook` | Live on `theihenduseverafter-8td.pages.dev`; awaiting the owner's first real test wish |
| M7 | Support us (§9.7) | Done | `feat: implement support us page` | Real bank details added 2026-12-13 |
| M8 | Gallery (§9.8) | Done | `feat: implement gallery page` | GuestDrop embed, lazy-loaded, with fallback link and archive mode |
| M9 | Polish: integration, responsive and performance fixes | To do | `fix: polish wedding site for production` | After all pages; real content and optimized images in place; Lighthouse run recorded |
| M10 | Deployment configuration (if needed) | To do | `chore: configure static site deployment` | After M9 and hosting/domain confirmation |

## 11. Definition of done

**A page milestone** is done when its agreed requirements (§9) are implemented; it uses the shared theme and navigation; it works in the wide and narrow layouts; placeholders are labelled and listed in §12; its interactions pass keyboard and screen-reader checks; `lint` and `build` pass; and it's ready to be committed on its own.

**The site is release-ready** when all page milestones are done; real content and optimized photos have replaced every placeholder; the carousel and navigation work across viewport sizes; external links and GuestDrop are tested on a guest's phone; production hosting and HTTPS are verified; and no unexpected paid dependencies are needed.

## 12. Blockers and owner inputs

| # | Item | Needed by | Status |
| --- | --- | --- | --- |
| 1 | **Optimized photo exports.** Current carousel files are full resolution (4480px wide, up to 7 MB each). Re-export at about 1600–2000px on the long side, roughly 200–400 KB each. | M9 | Open |
| 2 | **Optimized logo export.** Source is 2000×2000 but displays at about 50px. Export at about 2× display size. If the margin is trimmed, change `w-[165%]` to `w-full` in `Logo.tsx`. | M9 | Open |
| 3 | Alt text and focal points for the carousel photos | — | Resolved 2026-12-06 (delegated; final) |
| 4 | Colour palette sign-off | — | Resolved 2026-12-06 |
| 5 | Requirements for every page | — | Resolved 2026-12-14 |
| 6 | Event-specific GuestDrop embed (event ID received 2026-12-13). Still to do before launch: check the plan limits, expiry and downloads, and test uploading from a guest's phone without an organizer account (§8) | Before launch | Partly resolved |
| 7 | `/gallery` or `/#gallery` for printed QR codes | Before anything is printed | Open |
| 8 | Domain and Cloudflare Pages hosting confirmation | M10 | Open |
| 9 | Wedding date, start time, time zone, after-the-moment text | — | Resolved 2026-12-06 |
| 10 | Real Our Story text to replace the lorem ipsum | — | Resolved 2026-12-13 |
| 11 | Real bank details to replace the placeholders | — | Resolved 2026-12-13 |
| 12 | Public Turnstile site key at build time | — | Resolved 2026-12-14: `.env.production` fixed by the owner (now picked up by builds; live bundle confirmed), plus a code fallback to the same public key in `src/lib/turnstile.ts` |
| 13 | Apply the D1 migration to production, and compare dashboard settings with `wrangler.jsonc` | — | Resolved 2026-12-14: `0001_create_wishes.sql` applied to `wedding-wishes` (tables and indexes confirmed). Dashboard settings matched apart from a newer `compatibility_date` (harmless) and the secret issue in blocker 14 |
| 14 | Set `TURNSTILE_SECRET_KEY` as an encrypted secret | — | Resolved 2026-12-14: set as an encrypted Production secret and redeployed; a safe probe now reaches Siteverify (403 for an invalid token) |
| 15 | **Duplicate Pages project.** A second Cloudflare account (`219fad75…`) also builds this GitHub repo and fails on every push, because it can't reach the D1 database. The live project is `theihenduseverafter` in `Maxmarvict@gmail.com's Account` (`theihenduseverafter-8td.pages.dev`). Disconnect or delete the other one to stop the failed checks | When convenient | Open |

## 13. Progress log

Verification for every milestone: `npm run lint` and `npm run build` pass, plus automated headless-Chrome checks against the production build. A shared regression suite (navigation, menu, deep links, carousel, overflow, reduced motion) is re-run on every milestone. None of the work has yet been tested on a real phone or in Safari/Firefox.

| Date | Milestone | What changed | Notes |
| --- | --- | --- | --- |
| 2026-12-05 | Planning | Spec reviewed; decisions recorded | |
| 2026-12-05 | M0 | Router/template removed; theme tokens and self-hosted fonts; split/single-column shell, carousel, `<dialog>` menu, section nav, active-section tracking; placeholder sections | Checked at 1440×900, 1024×768, 844×390, 390×844, 360×740 |
| 2026-12-06 | M0 follow-ups | 60/40 split; logo moved into the carousel (wide) and header (narrow); carousel title overlay | |
| 2026-12-06 | M1 | Overlay reduced to the title; `config/wedding.ts`, `Countdown`, Welcome content; Raleway for paragraphs (after a brief Calibri version); full-width countdown; ▾ link | Countdown checked with a frozen test clock in Lagos, New York and Tokyo, including the switch at 3pm WAT |
| 2026-12-06 | — | Blockers 3, 4 resolved; M1 requirements recorded | |
| 2026-12-06 | M2 | `config/story.ts` and data-driven Our Story | |
| 2026-12-06 | M4 | Hymns section removed (7 sections); `config/orderOfService.ts`, `FlowerIcon`, Order of Service with both hymns; Raleway italic | |
| 2026-12-06 | M7 | `ownHeading` option; `config/gift.ts`; Support us with ornament, card and copy button | Clipboard contents and "Copied!" feedback verified |
| 2026-12-06 | Docs | `plan.md` merged into this document, which is now the single source of truth | |
| 2026-12-13 | M2 | Real Our Story text replaces the lorem ipsum; entries now have an optional heading and a list of paragraphs | |
| 2026-12-13 | M7 | Real bank details replace the placeholders | Copy button verified with the real number |
| 2026-12-13 | — | Wedding Program items tidied to title case; Order Of Service moved before Wedding Program (nav and page order) | |
| 2026-12-14 | M6 | Well wishes guestbook: Pages Function `GET/POST /api/wishes`, D1 migration, server validation, honeypot, D1 rate limit (hashed IPs), Turnstile Siteverify with hostname check; marquee, cards with Read more, Leave a Wish dialog with Turnstile; shared `useNearViewport`/`loadScript` (GuestDrop refactored onto them); `wrangler.jsonc`, `.gitignore` for secrets, Node test runner | 30 unit tests pass. Locally against `wrangler pages dev` and a local D1: valid/invalid/oversized/cross-origin/honeypot requests, the 6th submission → 429, Cloudflare's always-fail test secret → 403, hostname mismatch → 403, UTF-8 and emoji round trip, only hashes stored. 34 browser checks at 1440×900 and 375×812 (marquee loop, pause on hover/focus, reduced motion, Read more, modal keyboard use and validation, Sending… state, new wish appears without reload, loading/empty/error states). GuestDrop and M0 suites still pass. Nothing applied remotely yet (Wrangler not logged in) |
| 2026-12-14 | M6 production | Owner created `.env.production`, pushed and logged in to Wrangler. Migration applied to production D1 (tables confirmed). `8f6f017` deployed to `theihenduseverafter-8td.pages.dev`; live `GET /api/wishes` returns `{"wishes":[]}` from production D1. A safe POST probe (invalid token, nothing stored) returned 500: the Turnstile secret isn't reaching the Function (blocker 14). Found a duplicate Pages project in another account (blocker 15) | Sending wishes blocked until blocker 14 is fixed |
| 2026-12-14 | M6 production | Secret set as encrypted and redeployed (`3387d1c`): safe probe returns 403 from Siteverify, so the server side works end to end. But the live bundle has no site key (the form shows its configuration error); a local build doesn't pick up `.env.production` either (blocker 12 reopened) | Sending wishes blocked until blocker 12 is fixed |
| 2026-12-14 | M6 live | `.env.production` fixed by the owner (`6ba2927`): the live bundle has the real site key and the Turnstile loader; the live form opens with no configuration error and the widget loads on the production domain. Added a code fallback to the public site key (`src/lib/turnstile.ts`); an explicit `VITE_TURNSTILE_SITE_KEY` still overrides it (test key for local dev) | A real end-to-end send not yet done (headless browsers can't pass a real Turnstile check) |
| 2026-12-14 | M4 | Order of Photography added to Order of Service: 24 groups as a compact numbered list (two columns on tablets) | Checked at 1440×900, 820×1180 and 375×812; no overflow |
| 2026-12-13 | M8 | `config/gallery.ts`, `GuestDropEmbed` (lazy, single script load, iframe detection, fallback), shared `Divider`; Gallery section with heading, message, embed, closing line; archive mode for after the wedding | Tested against the live GuestDrop service at 1440×900 and 375×812: nothing loads at page start, the script loads once near the section, the iframe fills the column with auto height and no overflow, the deep link works, and blocking GuestDrop shows the fallback link. Uploading was not tested |
| 2026-12-13 | M3 | `config/weddingProgram.ts` (15 items); shared `FlowerListItem` used by Wedding Program and Order Of Service | Checked at 1440×900, 1024×768, 390×844, 360×740, 844×390; both lists render identically |

**Next:** the owner leaves one real test wish on the live site from a phone; then M9 polish.
