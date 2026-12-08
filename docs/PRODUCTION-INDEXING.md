# Production indexing – release-blocking correction (2026-12-05)

This supersedes the older development-only indexing instructions. It does not replace the privacy, authentication, demo or preview security rules.

## Ron: immediate fix on the current live branch

The existing shared `indexable()` function requires an HTTPS site origin, `SITE_INDEXABLE=true` and (on Vercel) Production. The Search Console report of a robots meta `noindex` is consistent with that gate. The exact live Vercel environment has not been inspected.

In Vercel → project → Settings → Environment Variables, set **Production** only:

```env
NEXT_PUBLIC_SITE_URL=https://www.peninsulasurfschool.com
SITE_INDEXABLE=true
PENINSULA_DEMO_MODE=false
PENINSULA_QUICK_LOGIN=false
PENINSULA_ASSISTANT_LOGGING=off
PENINSULA_SYNTHETIC_TEST_DATA=false
```

Keep existing credentials and real business settings unchanged. For Preview and Development, use the same canonical site URL and `SITE_INDEXABLE=false`. Never enable owner demo/quick-login on production. Confirm the custom `www` domain is assigned to the active Production deployment (not a preview or superseded deployment). Use Vercel's system-provided `VERCEL_ENV`, never manually spoof it. Make a fresh Production build/redeploy, not just a variable edit: metadata and sitemap are statically generated. This configuration change can fix the current site before merging the larger patch.

## Consolidated patch behavior

`src/lib/publication.ts` centralizes the policy. The approved canonical origin is `https://www.peninsulasurfschool.com`. A missing origin in Vercel Production falls back to that exact origin; a supplied invalid or different origin fails closed. Vercel Production is indexable by default if the flag is unset or explicitly true. A stale false or invalid flag blocks the production build in both the npm prebuild and Next build-phase config. Preview/development/unknown Vercel environments remain noindex regardless of the flag. Non-Vercel production requires explicit true and the approved origin. Keep any nonpublic deployments access-protected; noindex is not authentication.

The shared policy drives metadata for every registered localized page and `robots.txt`/sitemap generation. In a successful production build, public pages have `index, follow`, the sitemap lists all 36 registered URLs, and robots.txt advertises the sitemap and permits crawling of public pages. The admin page remains noindex/nofollow, APIs remain excluded from crawling and authentication is unchanged. The owner-approved Yoga page is included at `/en/yoga-las-terrenas`, `/es/yoga-las-terrenas` and `/fr/yoga-las-terrenas`. These URLs become eligible under the same production policy after this update is deployed; preview remains noindex. Do not add a broad `X-Robots-Tag: index` header to override privacy controls; it cannot override a more restrictive noindex directive.

## Release checks

Preserve Ron's existing fonts, redirects and live changes. Merge the full replacement patch against his current source. Check any other host-level rules in `vercel.json`, middleware, CDN/proxy, deployment protection and Vercel project settings, including any extra robots meta tag or `X-Robots-Tag: noindex`. Vercel adds this header to preview and outdated deployments automatically. The canonical custom domain must reach the current production deployment, and the apex hostname should permanently redirect to `www` (verify existing redirects instead of introducing a loop).

```bash
npm ci
npm test
npm run typecheck
npm run build
# after deployment on the canonical production domain
npm run verify:public -- https://www.peninsulasurfschool.com production
```

On a protected preview, run the same verifier with the preview URL and `preview` mode. The production verifier checks all registered URLs, status, language, title, description, every robots/googlebot meta tag, X-Robots-Tag, canonical, language alternates, exact sitemap URL membership, robots.txt advertisement and public crawl restrictions, admin noindex, genuine 404s and legacy redirects. It conservatively flags any Disallow pattern matching a public URL; manually review intentionally more nuanced rules. If an authenticated admin shell is protected by hosting rules, validate its noindex/access protection separately rather than disabling protection for the test. The verifier is read-only.

## Search Console after passing

1. Use URL Inspection → Test live URL on `/en`, the new surf guide, Cristian's profile, and one Spanish and French page. Confirm HTTP success, crawl allowed, indexing allowed, correct declared canonical.
2. Submit `https://www.peninsulasurfschool.com/sitemap.xml` in Sitemaps; ensure 36 discovered URLs after the updated build. The current older build may have fewer pages.
3. Request indexing for priority pages after deployment. Google chooses whether and when to index. Do not repeatedly submit failing URLs or request indexing for admin/preview. Request the three Yoga URLs only after Ron deploys the page and the live URL test passes.

References: https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag ; https://developers.google.com/search/docs/crawling-indexing/block-indexing ; https://vercel.com/docs/headers/response-headers
