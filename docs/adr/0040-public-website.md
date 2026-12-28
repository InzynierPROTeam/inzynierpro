# Public website

The public website is `apps/web`, an Astro application with static output on Cloudflare, modelled on the V1 site so that its pages and URLs carry over. It follows the repository's frontend rules through its own guide, Oxlint rules and layout tests, like the TanStack applications. A refreshed design comes later. Pages about pricing, promotions and referrals are gone, because V2 is free, and their URLs redirect permanently.

Knowledge base articles, blog posts, FAQ and legal pages live in the database as rich content (ADR-0019) with structured fields, not as files in the repository. People with `site:edit` edit drafts in admin and people with `site:publish` publish them; editors' AI clients propose drafts through MCP (ADR-0033) under the site article and FAQ guidelines (ADR-0039). Legal pages keep every published version with its effective date. Nothing is imported from V1: content is written for V2.

Articles have a fixed shape for search engines and AI answers: slug, meta title and description, a lead that answers the question in a few sentences, sections, key takeaways, an FAQ block, sources with links, update date, author and reviewer with public profiles, related articles, and blocks computed from V2 data such as the next exam session or a syllabus document list. Validation requires the fields a page needs.

The site is built from a public read API at build time. Publication offers a debounced rebuild, and a daily rebuild refreshes computed blocks. There is no server rendering, so the site has no runtime dependency on the API.

The contact form opens a `contact_message` work item (ADR-0029) through a public endpoint protected by Cloudflare Turnstile and rate limits (ADR-0026). Editors handle it in admin and reply outside the system; a Telegram message announces each new one. Telegram is also the channel for operational alerts. Contact details are removed 180 days after the work item closes (ADR-0023).
