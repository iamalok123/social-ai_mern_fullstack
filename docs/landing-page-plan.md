# Social AI: landing page plan

Status: **built on 25 December 2026, on `feat/landing-redesign`.** Section 12 lists the results and what changed from the plan.
Written 25 December 2026, from live captures of the five reference sites and a read of this codebase.

## 1. What we are building

A public marketing site for Social AI, separate from the logged-in app, made of 11 pages built from 4 templates:

| Template | Pages | Routes |
|---|---|---|
| Home | 1 | `/` |
| Feature page | 4 | `/features/publish`, `/features/create`, `/features/ideas`, `/features/previews` |
| Channel page | 5 | `/channels/x`, `/channels/linkedin`, `/channels/instagram`, `/channels/facebook`, `/channels/youtube` |
| Pricing | 1 | `/pricing` |

There is also a "page not found" screen, because unknown URLs currently show a blank page.

**The idea that makes it better than the references:** all five sites mostly show pictures of their product. Buffer's Publish page goes furthest, letting visitors plan posts without an account. We already have working preview components for all five networks in `components/Media/`. So our hero is the product: a visitor types a sentence and sees it as a real X post, LinkedIn post, Instagram post, Facebook post and YouTube video, with live character limits. No signup needed.

**What "better" means here, so we can check it:**

- Every claim on the page is something the product really does.
- A visitor can try the core value within 10 seconds of arriving.
- Text contrast is at least 4.5:1 everywhere (today's main button is 2.80:1).
- It works fully on a phone, by keyboard, and in light and dark.
- Adding a new channel or feature page means adding data, not a new layout.

## 2. What the reference sites do

I captured the home page of all five sites, plus four inner pages: Buffer Publish, Buffer Instagram, Buffer Pricing and Later Scheduler. I did not capture every page of every site. The 37 screenshots are in [docs/landing-references](landing-references/), which git ignores because they are other companies' work. Some animated panels on Metricool and Planable came out blank.

| Site | What works | What we take | What we leave |
|---|---|---|---|
| **Buffer** | Calm near-white page, one accent colour, large pastel panels holding product UI, menu with icon + title + one line, one dark band for contrast | Page rhythm, pastel panels, menu structure, email field in the hero, channel strip, page templates | Customer count, logos, open metrics (we have none) |
| **Metricool** | Product screenshot cropped under the headline, bento of loud colour blocks, numbered steps on a dark band | Product directly under the headline, dark numbered band | Long story section, decorative stripes |
| **SocialBee** | Four clear jobs (Create, Schedule, Analyze, Engage), accordion beside a visual, audience tabs, six-card feature grid, pricing on the home page | Audience tabs, six-card grid, accordion | Cookie popup, chat bubble and promo bar all at once over the hero |
| **Planable** | Feed / Calendar / Grid / List switcher that changes the visual, alternating coloured panels | The switcher, reused in our hero to change network | Very long page (14,169 px), scroll-driven text |
| **Later** | Strong type, asymmetric hero, tool sub-navigation on inner pages | Sub-navigation on feature pages, confident closing statement | Influencer focus, photography we don't have |

We copy structure and patterns only. Logos, text, images, illustrations and licensed fonts stay theirs, and our colour and hero are our own.

## 3. What is wrong with the current landing page

### Claims the product can't back up

| On the page now | Reality in the code |
|---|---|
| TikTok and Pinterest support | Only 5 networks are registered in `backend/services/social/index.ts` |
| Team workspaces, roles, approvals | No team, role or approval model exists |
| "7-day free trial" (Hero) and "14-day" (FAQ) | They contradict each other, and there is no trial or billing code |
| $45 and $79 plans, account manager, 24/7 support | No payments, plan limits or seats exist |
| Named testimonials with results | Written into the code, with Unsplash stock photos |
| "4.0 from 500+ reviews", "thousands of creators" | No source |
| "Deep Analytics", "+40% growth" | Only a per-post results lookup exists |

Made-up reviews and unavailable paid features can mislead real users, and may break consumer rules in some countries. They all go.

### Design and code problems

- **Contrast:** white on orange is 2.80:1 and white on amber is 2.15:1. The minimum is 4.5:1.
- **Mobile:** the navigation links disappear below 768 px and there is no menu button.
- **Signup:** every "Get Started" button opens the sign-**in** form, because `Login.tsx` always starts in login mode.
- **Footer:** most links are `#` and go nowhere.
- **Code:** 10 files and 2,410 lines, with over 20 copies of social icon components and content mixed into the layout.
- **Loading:** the home page ships in the main bundle (445.6 kB, 127.5 kB gzipped), and Google's sign-in script loads on every page.
- **Fonts:** three families are requested from Google; `index.html` asks for Inter, which the theme doesn't use.
- **Theme:** dark mode is applied after the first paint, so colours visibly shift on load.
- **Search:** no page description, no share image, one title for the whole site.

## 4. Design system

**Direction:** a bright workspace with pop-art energy, where colour means something. Each part of the product owns one bold colour, and that colour follows it from the home page to its menu item to its own page.

### Colours

| Token | Light | Dark | Use |
|---|---|---|---|
| `canvas` | `#FCFBFD` | `#141118` | Page background |
| `surface` | `#FFFFFF` | `#1F1A24` | Cards, menus |
| `ink` | `#1F1A24` | `#F6F3F8` | Main text (16.53 / 17.00) |
| `muted` | `#625A6B` | `#ADA4B8` | Secondary text (6.37 / 7.82) |
| `brand` | `#F15757` | `#F15757` | Logo colour, main button with `#1F1A24` text (5.07) |
| `brand-text` | `#C2323A` | `#FF8A84` | Links and small accents (5.34 / 8.21) |

The numbers are measured contrast ratios against the canvas, or for the main button against the button.

| Colour | Hex | Contrast with ink text | Used for |
|---|---|---|---|
| Sun | `#FFD24D` | 11.84 | Ideas, YouTube, pricing, headline marker |
| Violet | `#B9A8FF` | 8.21 | Create, LinkedIn |
| Sky | `#8CCBFF` | 9.83 | Previews, X |
| Mint | `#7FE3B5` | 11.01 | Publish |
| Coral | `#FF9D92` | 8.52 | Facebook |
| Pink | `#FFA6D9` | 9.51 | Instagram |

Panels keep these colours and dark text in dark mode, so they stay recognisable.

### Type, spacing, shape

- **Headings:** Outfit (already the app font), weight 500 to 600. **Body:** Figtree. Both are free and served from our own site.
- **Scale:** hero 40 px on phones to 76 px on desktop; section heading 30 to 48; card heading 20 to 24; body 16 to 18; nothing below 13.
- **Width:** 1200 px content, 20 px side margin on phones, 32 px above.
- **Section spacing:** 72 px on phones, 120 px on desktop.
- **Corners:** panels 24 px, cards 16 px, inputs 12 px. Buttons are full pills.
- **Depth:** a 1 px border by default. Main buttons and the composer get the pop signature: a 2 px ink edge with a solid shadow below, which presses down on click.
- **Stickers:** a few flat shapes around the hero on large screens, and circles in the closing panel. Nowhere else.

### Motion

- One signature moment: switching network in the hero reshapes the same post into the new format (about 250 ms).
- Hover and menu transitions of 150 ms. No scroll-jacking, looping marquees, glows or floating particles.
- Everything is instant when the visitor has reduced motion turned on.

## 5. Home page, section by section

| # | Section | Layout | Inspired by |
|---|---|---|---|
| 0 | Header | Sticky bar, menus, mobile drawer | Buffer |
| 1 | Hero with live composer | Centred headline, product below | Metricool + Planable |
| 2 | Channel strip | One row, 5 links | Buffer |
| 3 | Four product areas | 2 × 2 large pastel panels | Buffer |
| 4 | "Every network has its own rules" | Dark band with a real limits table | Buffer's dark band |
| 5 | How it works | 3 numbered steps | Metricool |
| 6 | Who it's for | Tabs: Creators, Small businesses, Freelancers | SocialBee |
| 7 | Smaller tools | 6-card grid | SocialBee |
| 8 | Pricing summary | One wide card | SocialBee |
| 9 | Questions | Accordion | All |
| 10 | Closing call to action | Full-width coral panel | Buffer |
| 11 | Footer | 4 columns, real links only | Buffer |

### 0. Header

- Logo, **Features** menu (4 items), **Channels** menu (5 items), **Pricing**, theme switch, **Log in**, **Start free**.
- Menu items show a coloured icon, a name and one line of text.
- Menus open on click and keyboard, close on Escape or an outside click, and return focus to their button.
- Below 1024 px: a menu button opens a full-height drawer with the same links and a pinned **Start free**.
- Signed-in visitors see **Open dashboard** instead of the two account buttons.

### 1. Hero with live composer

- Headline: **"Write it once. Post it everywhere it fits."**
- Text: "Social AI helps you draft, preview and schedule posts for X, LinkedIn, Instagram, Facebook and YouTube."
- Email field with **Start free**. It opens the signup form with the email filled in, passed in memory and never in the URL.
- Below, the composer in one framed panel:
  - Left: a text box with a sample post, and three sample chips (Product launch, Behind the scenes, Quick tip).
  - Centre: five network tabs and a live count such as `142 / 280`.
  - Right: the real preview for the chosen network, with a sample image.
  - Over the limit: the counter turns red and says "18 characters over X's limit".
- X counting uses the existing `calculateTwitterLength`, so links count as 23 characters, as in the app.
- Phone layout: text box, then tabs, then preview.
- Nothing is sent to the server. The preview code loads after first paint into a fixed-height frame, so the page doesn't jump.

### 2. Channel strip

"Publish to five networks", then X, LinkedIn, Instagram, Facebook and YouTube with icons and names, each linking to its page.

### 3. Four product areas

| Panel | Heading | Visual, built in code |
|---|---|---|
| Ideas | Keep every idea in one board | Kanban: Backlog, In Progress, Ready to Post |
| Create | Start from a prompt, not a blank page | Prompt, then a caption and image |
| Previews | See the post before your audience does | The same post in two network formats |
| Publish | Pick a time and let it go out | Week calendar with a post being moved |

The visuals are small HTML components matching the real app screens, so they stay sharp and support both themes.

### 4. "Every network has its own rules"

"Social AI checks them before you schedule." The table comes from our own platform adapters:

| | X | LinkedIn | Instagram | Facebook | YouTube |
|---|---|---|---|---|---|
| Characters | 280 | 3,000 | 2,200 | 63,206 | 5,000 |
| Media per post | 4 | 10* | 10 | 10 | 1 |
| Formats | Posts | Posts | Posts, Reels, Stories | Posts, Reels, Stories | Videos, Shorts |

*The LinkedIn adapter allows 20, but our upload route accepts 10, so the page says 10. On phones this becomes one card per network.

### 5. How it works

1. **Connect your accounts.** Link the networks you use.
2. **Write or generate a post.** Preview it as you go.
3. **Choose a time.** The scheduler checks for due posts every minute.

### 6. Who it's for

Three tabs, each with a sentence, three relevant tools and a small visual. No invented customers or results.

### 7. Smaller tools

Hashtag vault, caption variations, first comment, suggested time slots, drag to reschedule, and calendar export (.ics).

"Suggested time slots" is deliberate wording: the app offers three fixed suggestions, not personalised best times.

### 8. Pricing summary

"Free to use today", what's included, and a link to `/pricing`. See decision A in section 11.

### 9. Questions

Six answers: supported networks, whether it's free, what the AI does, whether posts publish automatically, whether one post can go to several networks, and how accounts connect. The first starts open.

### 10 and 11. Closing panel and footer

- Closing: **"Your next post is one sentence away."** with **Start free**.
- Footer columns: Features, Channels, Product (Pricing, Questions, Log in), and the brand with the theme switch. No dead links.

## 6. Inner pages

**Feature page:** sub-navigation, hero in the feature's colour, three benefits, two detailed sections with visuals, related tools, questions, closing panel.

**Channel page:** split hero with the live preview locked to that network, what you can publish, that network's limits, three steps, questions, closing panel. Each has its own content:

| Channel | Specific features to show |
|---|---|
| X | Links counted as 23, up to 4 images, captions from a prompt |
| LinkedIn | First comment, link preview control, "see more" cut-off |
| Instagram | Feed, Reels and Stories, collaborators, audio |
| Facebook | Feed, Stories and Reels, up to 10 images |
| YouTube | Titles, playlists, visibility, Shorts |

**Pricing:** the current offer, everything included, limits by network, questions.

## 7. Structure

You asked for a micro-frontend style. I recommend **one app with a strictly separated marketing module**, not separately deployed micro-frontends. Those suit several teams releasing independently; here they would add duplicate builds, slower loading and harder login sharing. This gives the same clean boundary and can be split out later.

```text
frontend/src/marketing/
├── MarketingLayout.tsx        header + page + footer
├── routes.tsx                 all public routes, loaded on demand
├── marketing.css              design tokens, limited to .mkt
├── content/                   every word and number on the site
│   ├── types.ts
│   ├── channels.ts            5 networks and their limits
│   ├── features.ts            4 product areas
│   ├── home.ts  pricing.ts  faqs.ts  navigation.ts
├── ui/                        Button, Container, Section, Panel, Tabs,
│                              Accordion, ChannelIcon
├── layout/                    Header, NavMenu, MobileMenu, Footer
├── composer/                  LiveComposer, ChannelTabs, PreviewStage,
│                              CharacterMeter, useComposer
├── sections/                  one file per home section
├── visuals/                   IdeasBoard, PromptToPost, PreviewPair, WeekCalendar
├── pages/                     HomePage, FeaturePage, ChannelPage,
│                              PricingPage, NotFoundPage
└── hooks/                     usePageMeta
```

**Rules**

- Marketing code may import only the network previews, `useAuth`, `ThemeToggle` and the character-count helper from the app. ESLint enforces this.
- Text lives in `content/`; components contain none of the marketing copy.
- One icon component replaces all the copies.
- Files stay under about 200 lines.

**Core data shape**

```ts
type ChannelSlug = "x" | "linkedin" | "instagram" | "facebook" | "youtube";
type FeatureSlug = "publish" | "create" | "ideas" | "previews";

interface Channel {
  slug: ChannelSlug;
  platformId: "twitter" | "linkedin" | "instagram" | "facebook" | "youtube";
  name: string;
  limits: { characters: number; media: number };
  supports: { firstComment: boolean; stories: boolean; reels: boolean };
  headline: string;
  formats: { title: string; text: string }[];
  faqs: { question: string; answer: string }[];
}
```

**Existing files that change**

| File | Change |
|---|---|
| `src/App.tsx` | Load marketing routes and app layout on demand; add the not-found route |
| `src/pages/Login.tsx` | Open in signup mode from `/login?mode=signup`, accept the email, load Google's script here only |
| `index.html` | Description, share tags, early theme script; remove Google sign-in and font links |
| `src/index.css` | Use self-hosted fonts |
| `eslint.config.js` | Import boundary |
| `package.json` | Three font packages: Outfit, Figtree, and Urbanist (still used inside the app) |
| `public/` | Add `robots.txt`, `sitemap.xml` and a share image |
| `src/pages/Home.tsx`, `src/components/Home/*` | Removed at the end, once the new pages pass |

No backend changes, and no UI or animation library.

## 8. Build steps

Each step ends with the build, lint and all tests passing. The starting point is a clean build, 75 of 75 frontend tests passing, and lint at 0 errors and 4 warnings.

| Step | Small tasks | Done when |
|---|---|---|
| **1. Foundation** | Tokens, fonts, early theme script, `ui/` parts, content types | Parts display correctly in both themes with no colour shift on load |
| **2. Content** | Channels, features, questions, pricing, navigation; content tests | Every link resolves and every limit matches the backend |
| **3. Shell** | Routes, layout, header, menus, mobile drawer, footer, not-found page | All routes open; menus work by mouse, touch and keyboard |
| **4. Live composer** | State, tabs, counter, five previews, loading frame | Typing updates all 5 previews; X links count as 23 |
| **5. Home** | Sections 2 to 10 and the four visuals | Complete at 375, 768, 1024 and 1440 px |
| **6. Inner pages** | Feature, channel and pricing templates | All 10 inner pages open directly by URL |
| **7. Signup path** | Signup mode, email handoff, Google script move | Hero email reaches the signup form; Google login still works |
| **8. Search and speed** | Titles, descriptions, sitemap, share image, bundle check | Targets in section 9 met |
| **9. Clean up and check** | Remove the old landing files, full browser pass, before/after screenshots | Section 9 complete |

Steps 1 to 3 must come first. Everything happens on a new branch, `feat/landing-redesign`, leaving `main` untouched.

## 9. How it will be checked

**Automatic tests**

- Every internal link points to a real route.
- Channel limits match the backend adapters.
- Marketing content never mentions TikTok, Pinterest, trials, team seats or review counts.
- Composer counting: empty, exactly at the limit, one over, links, emoji.

**In the browser**

- All 11 pages at 375, 768, 1024 and 1440 px, light and dark, with no sideways scrolling and no console errors.
- Full keyboard run through menus, tabs, accordion and composer, with visible focus.
- Reduced motion, 200% zoom, and long text in the composer.
- Existing login, signup and dashboard still work.

**Targets**

| Measure | Today | Target |
|---|---|---|
| Lowest button contrast | 2.15:1 | At least 4.5:1 |
| JavaScript for first load of `/` (gzipped) | 127.5 kB | 110 kB or less, excluding the preview code that loads later |
| Third-party requests on `/` | Google sign-in, Google Fonts, Unsplash | None |
| Layout shift | Not measured | Below 0.1 |
| Lighthouse accessibility | Not measured | 95 or more |

The 110 kB figure is an estimate. If React and the router alone make it unrealistic, I'll report the real number.

## 10. Not in this phase

- **Later, towards Buffer's features:** more networks, teams and approvals, comment inbox, public API, billing, blog and free tools. Each gets a marketing page only when it exists.
- **Carrying a visitor's draft into the app after signup:** a strong follow-up, but it changes the Scheduler.
- **Privacy policy and terms:** these need your real legal and contact details. You will want them before promoting the site.
- **Server-rendered pages:** link previews on social networks will show the home page's details for every page until this is added.

## 11. Decisions

I'll use these defaults unless you say otherwise.

| | Question | Default | Alternative |
|---|---|---|---|
| **A** | What should pricing say? | One free offer, because no billing exists | Show paid plans marked "Coming soon", using prices you confirm |
| **B** | Testimonials? | Remove until you have real ones | Send me real quotes with permission |
| **C** | Main theme? | Light design, dark fully supported, follows the visitor's setting | Always start light |
| **D** | Brand name? | "Social AI", as in the site and logo | "SocialAI Studio", as in the README |
| **E** | Public address? | `https://social-ai-v69.vercel.app`, found in the repo | Your own domain |

## 12. Results

### Changed from the plan

- **Bolder colours.** The pastels became the pop palette in section 4.
- **Claims corrected.** Threads, polls, reply settings, LinkedIn document titles and per-network text editing exist in the backend but not in the app's screens, so the site doesn't mention them. The composer offers a first comment for LinkedIn and YouTube only.
- **Preview cards.** The app's previews showed made-up likes, comments and subscribers. These are gone, in the app as well as on the site.
- **Dashboard analytics.** Fixed in the same branch. The numbers now come from the connected networks through `GET /api/posts/analytics/summary`. A number a network doesn't report shows as a dash.

### Second pass: less text, more motion

Sections 5 and 6 describe the first version. After feedback, most copy was replaced with animated graphics:

- **Hero:** the email field is gone, leaving one button. An animation shows a post being written once and landing on five networks.
- **Infographics:** the limits table is now a scale drawing of the five character limits. Steps, audiences, extras and pricing are illustrated.
- **Product panels:** each has a looping scene and a short title, with no paragraph.
- **Inner pages:** channel pages show the formats you can publish. Feature pages show where the feature sits in the workflow.
- **Navbar:** a floating bar with the ink edge. Each link has its own pop colour, and the menus are colour tiles with an icon and a name.
- **Login page:** uses the same bar, colours and animated scene, with a Log in / Sign up switch.
- **Motion rules:** animations play only on screen, stop with the pause button, and are off for people who prefer reduced motion. Every graphic is complete without them. They live in `marketing/motion.css`.

### Measured

| Check | Result |
|---|---|
| 11 pages and not-found at 375, 768, 1024 and 1440 px | No sideways scrolling, no broken images |
| Third-party requests on public pages | None |
| Lowest main button contrast | 5.07:1 |
| JavaScript for first load of `/` (gzipped) | About 129 kB. **Misses the 110 kB target.** React, the router, Axios and the notification library make up about 100 kB, and the whole app loads them |
| Lighthouse accessibility | 100 on home, pricing and a channel page (SEO also 100) |
| Layout shift | 0.002 or less on the same pages |
