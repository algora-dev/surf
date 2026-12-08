# Fast public enquiry flow

This update keeps Cristian in control of quotes, availability and final arrangements. It prepares a useful enquiry; it does not make a booking or promise a particular beach, instructor language, board, time or price.

## Normal visitor paths

| Entry | Questions before review |
| --- | --- |
| Homepage/general CTA | Service, then the matching path below |
| Lessons or coaching | Preferred date; number of surfers and experience |
| Guided trip | Preferred date; number of surfers and experience |
| Rental | Date and rental length; number of boards and optional board preference |
| Board sales or repair | Current stock/custom board/repair; optional requirements |
| Clothing | Style, size or question |

Common choices and FAQ expanders run locally. No OpenAI turn is required for these paths. A visitor may skip an individual unknown detail, use the single form, ask an optional free-text question, or contact Cristian directly. Skipping acknowledges only the current missing field; it does not imply consent to submit.

The contextual lesson path has two question screens followed by one review. The general homepage path adds service selection. This reduces the work needed to send an enquiry, but a sub-20-second completion target still needs real user measurement. Typing, reading, device speed and the final WhatsApp Send action vary.

## Shared facts and tone

`src/lib/business-facts.ts` supplies approved EN/ES/FR answers used by public copy, FAQs and the assistant. Keep this source in step with Cristian's confirmed information. Normal lessons and coaching last two hours unless Cristian agrees another arrangement. Rentals start at one hour. Lesson equipment, swimming, child ages, teaching languages, seasons, weather cancellation and custom-board terms come from the supplied questionnaire.

`src/lib/enquiry-flow-copy.ts` contains short interface text. It avoids repeated “Great”/“Nice” openings. Unknown prices, stock, delivery estimates, locations and final arrangements remain Cristian's responsibility. French interface text does not imply French-speaking instruction.

## State and corrections

`Enquiry.tsx` owns the draft across quick steps, the one-form view and optional help. `LegacyEnquiry.tsx` is a compatibility wrapper for that same component, not a separate state tree. Changing modes must not reset the enquiry. Recognized presets can be translated when changing language; visitor-written details remain verbatim.

A native calendar saves a specific date directly as YYYY-MM-DD. Today, Tomorrow and Flexible remain quick choices. Rough dates already extracted by optional help stay visible until replaced or cleared; additional date-range context can go in notes. A deliberate calendar or quick-choice date cannot be silently replaced by an AI reply. Back preserves answers across questions, form, help and review, and is unavailable after an ambiguous save freezes the approved enquiry. “Today” and “Tomorrow” use the Dominican Republic timezone. Children’s ages are optional and retained in the approved message. An existing AI-extracted time, nonstandard duration or extra requirement remains editable. People counts are not copied into board-count fields when changing service. A requested lesson-duration exception is retained when moving between lessons and coaching. Board choices must not overwrite visitor prose.

The optional help path retains unsent text when moving to the form. An unanswered information question is retained for Cristian; answered FAQ text does not itself authorize an enquiry. A suggested service remains a visitor choice. Group suggestions express interest only and do not reserve a place. Accepted group interest is stored separately from the visitor’s notes; material changes to date, time, participants, level, duration, format or service invalidate that request. The visitor can also remove it explicitly before approval.

## Approval and delivery contract

1. `buildEnquiryApproval` normalizes the draft in the same way as the server and builds the exact localized message shown in review, including the request reference.
2. The visitor chooses WhatsApp or email. Email requires a valid address. WhatsApp does not require entering a phone number into the website.
3. One explicit final button authorizes submission. The server still validates locale, consent, channel, request ID and the exact message before saving.
4. An uncertain network/server result freezes the approved payload and request ID for a retry. Do not silently create a new request after a timeout. A definite validation rejection permits correction.
5. Saving, email provider acceptance and WhatsApp delivery are distinct states. Opening WhatsApp does not send the message; the visitor still presses Send. Email acceptance is not a delivery receipt.

The existing server-side origin checks, rate limits, owner-selected enquiry mode, database idempotency and email retry behavior remain. No database migration or production credential change is part of this patch.

The one-hour rental minimum is enforced in the chat route and both submission routes as well as the interface. A recognized shorter duration produces a localized correction message; the requested value and other draft details remain available for editing. Arbitrary natural-language extraction and live provider behavior still require integration checks in the actual environment.

## Loading and accessibility

The assistant is loaded on demand. The public page keeps functional WhatsApp anchors for direct mode and no-JavaScript navigation. Opening feedback is visible while the enquiry mode and UI load; a failed optional UI chunk offers direct contact.

The native modal has an accessible name, stable control labels, keyboard focus handling and focus restoration to the invoking CTA. New styles inherit the deployed brand fonts and palette. They do not replace font assets or existing global CSS.

## Measurement hooks

`trackEnquiry` emits a local `peninsula:enquiry` CustomEvent. It does not send data to an analytics service or create cookies. Ron can connect an existing approved measurement system to these events:

| Event | Meaning |
| --- | --- |
| `cta_clicked` | Public enquiry CTA selected |
| `opened` | Assistant opened |
| `step` | A quick step or the one-form view selected |
| `help_open` | Optional question panel opened |
| `review` | Exact-message review reached |
| `saved` | Save endpoint returned success |
| `whatsapp_open` | Prepared WhatsApp handoff attempted/opened |
| `email_accepted` | Email provider acceptance reported |
| `direct_contact` | Direct contact route selected |
| `submit_error` | Submission returned an error or uncertain result |

Attributes are limited to service index, interface locale, channel and an allowlisted step. Never add names, emails, phone numbers, message contents, child ages, request IDs or free-text dates to these analytics events. These hooks are not a complete attribution or analytics installation.

## Tests

`npm test` includes the existing regression suites plus business-fact, enquiry-flow, media-delivery and public-discovery tests. Mocked tests cover rental minimums, compound FAQ answers, normalized approval, confirmation requirements, email retries and private event attributes. The public HTTP release checker is `npm run verify:public -- BASE_URL preview|production`; it does not submit enquiries or change indexing.

Before release, use a controlled test in the deployed environment to verify configured database saving, request retry, email delivery and the actual mobile WhatsApp handoff. Synthetic browser automation does not replace an iPhone/Safari check or prove a universal completion time.
