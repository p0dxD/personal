# Podoi public pages

Choose ES or EN on Home, Projects, Build notes, Tutorials or About me. Spanish URLs retain «?lang=es». Existing /blog and /blog/<slug> links still work.

Only published entries appear. For a build note use four level-two Markdown headings.

    ## What I built
    ## What changed
    ## Data
    ## Improvements

Include the period and source under Data. Tutorials can use free-form steps. The bilingual editor provides a section and translation group. Older posts default to English notes unless tagged «tutorial». When a published translation is missing, the site identifies the original language and keeps that text available.

For missing entries check PostgreSQL connectivity and publication status. If stats are unavailable the lab is omitted. The other sections work independently of Rendimiento.

## Sharing posts

Set `PODOI_ORIGIN` to the public HTTPS origin without a trailing slash. Open Graph and X large-image cards use the approved title, excerpt and cover. If the excerpt is empty, the beginning of the article is used. The 1200 × 630 JPEG falls back to the section illustration. Social sites may cache earlier previews.

Canonical links and language alternates refer to published articles. Check `/sitemap.xml` for public pages and published entries. Without a configured origin, absolute links are omitted and the sitemap is empty. Append `/portada` to a published post path without query parameters to inspect its image. Withdrawing the post also withdraws the image.
