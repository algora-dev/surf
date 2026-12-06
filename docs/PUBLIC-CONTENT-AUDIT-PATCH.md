# Public content and discovery patch

This is a local implementation candidate against the supplied `9f15e34` archive. It does not change production configuration, enable indexing, install dependencies or add database migrations. Merge it into Ron's current branch after reviewing his newer changes.

## Fonts and design

The patch does not edit `brand.css`, `globals.css`, `fonts.local.css` or existing font binaries. New public-page styles are isolated in `src/styles/local-guide.css` and inherit the existing font and colour tokens. The approved original hero logo/video, service card structure, Instagram post screenshots and personal Cristian Instagram link remain. The hero now has a small visible service/location H1 beneath the logo. The homepage coastline section uses a compact 200px desktop / 160px mobile image and a localized link to the guide.

## Added public pages

Each page has EN/ES/FR content, distinct metadata, canonical and language alternate URLs via the existing route system. The indexing switch remains unchanged. Existing sitemap generation reads these routes automatically.

| Page key | English slug | Spanish slug | French slug |
| --- | --- | --- | --- |
| profile | cristian-padilla | cristian-padilla | cristian-padilla |
| surfSpots | surf-spots-las-terrenas-samana | spots-surf-las-terrenas-samana | spots-surf-las-terrenas-samana |
| privacy | privacy | privacidad | confidentialite |
| serviceInfo | service-information | informacion-del-servicio | informations-pratiques |

These bring the existing seven page types to eleven (33 localized URLs). Privacy/service information are utility pages; they are not additional destination articles.

### Cristian profile

The previously approved profile design and its four original image assets are integrated without replacing the main Site or route files wholesale. The current questionnaire takes precedence for the first-surf story: age 11, first a bodyboard at Playa Bonita, then a surfboard borrowed from another boy a few weeks later. The profile says multiple-time national champion; it does not resolve the conflicting three-title versus seven-year answers by guessing a count. The age-11 starting point is used instead of an inferred calendar year or a teaching-tenure claim. Historical story/competition entries retained from his supplied presentation are described as his own account. The public profile uses the supplied first-person account and approved career presentation; it does not add a precise national-title count. ProfilePage/Person data uses the same corrected copy and his confirmed personal Instagram.

### One surf-spots guide

The guide covers the two beaches with detailed owner answers, Playa Bonita and Playa Cosón. It includes suitability, seabed, conditional local advice, the October–March consistency / October–late-May broader season distinction, and a concise Las Terrenas town introduction. No unconfirmed additional beaches, generic stock photos or new country/Caribbean articles were invented. The page links naturally to lessons, rental, coaching, trips and Cristian's profile. Sea-state judgments are conditional; no one-metre universal beginner threshold or all-conditions promise is published. Existing coast photography is only labelled generally on the home link, not falsely identified as either detailed beach.

Nagua, Cabarete/Encuentro and other destinations need their exact beach/break, advice and offered-trip scope confirmed before they are added. Those outside Samaná must be identified separately even if they are included in the same guide.

### Yoga remains disabled

`src/lib/yoga.ts` defines a typed content structure for a single page with exactly two teachers. It is explicitly awaiting information and has no public route, metadata, navigation entry or sitemap URL. Supply each teacher's approved name, bio, styles, formats, locations, actual teaching languages, duration, equipment, contact and real photo/alt text. Then implement the one yoga page and restore the planned two-card home section. Do not publish empty placeholder pages or invented classes while waiting.

### Privacy and service information

The privacy page describes actual website processing: local button-based draft preparation, free-text AI request processing before final confirmation, confirmed enquiry storage in Supabase, configured Resend email, the customer's WhatsApp Send action, technical misuse prevention, external links and the published contact address. The service information page uses owner-confirmed practical rules rather than invented contractual conditions.

Before publication, the owner should review that the live operators/providers and contact process match this description, and supply any required business identity, retention practice or other jurisdiction-specific disclosures. The patch does not invent retention periods, consumer-law terms, company registration details or a broad refund entitlement. The weather refund applies only when the school cancels for unsuitable sea conditions and cannot reschedule. Legacy privacy and terms URL redirects are handled in the root integration work.

## Corrected shared facts and page copy

`src/lib/business-facts.ts`, maintained by the enquiry patch, supplies public FAQs and the practical information page, including lesson inclusions, swimming, children, lesson languages, season, weather cancellation, advance notice and custom-board details. Standard lessons/coaching remain two hours. Quotes depend on group/format/location; routine lesson duration negotiation is removed. French booking guidance has the same assistant/WhatsApp/email channels as EN/ES.

The beginner page retains exactly three short blocks under its hero and no new FAQ strip. Included board/rash guard/instructor, what to bring, swimming and age 5+ conditions are inside those blocks. Rental retains two blocks. The sales section describes Milano distribution in the Dominican Republic, the custom-board conversation, 50% custom-order deposit, about a month subject to Cristian's confirmation, and repairs; gallery images remain examples rather than live stock. The clothing hero now asks about styles/sizes instead of promising a browsable catalogue while inventory is empty.

## Metadata and structured data

Metadata retains the production origin/indexability gate, self-canonical URLs and reciprocal EN/ES/FR/x-default alternates. New descriptive titles identify school, service or guide intent. Social images use truthful existing captions; the generic coastline image is no longer labelled specifically Playa Bonita without confirmation. Stable school/person identifiers connect the homepage, services, profile and authored guide. Breadcrumb data is added to non-home pages. No invented ratings, reviews, prices, stock, hours, street address or special AI schema was added.

## Validation performed by the page/content task

- `npm run typecheck` passed with current integrated files.
- Rendered all 33 locale/page combinations to static markup.
- Confirmed exactly one H1 and nonempty metadata per page.
- Checked internal localized hrefs resolve to registered pages.
- Checked image source files exist.
- Confirmed beginner three-block and rental two-block limits, and no yoga route.
- Profile images use the shared responsive-media helper and generated derivatives while preserving original assets.

These checks do not substitute for the full integrated test/build/browser run, live service credentials, actual email delivery, Safari-device testing or production index validation. The integrated patch updates the existing route-count regression test and includes a read-only public release check; see Ron’s implementation handover for final validation and deployment checks.
