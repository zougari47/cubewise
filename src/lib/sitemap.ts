/**
 * The two files search engines ask a site for: `sitemap.xml`, every indexed
 * page in every language, and `robots.txt`, which points to it. Both are
 * plain text made from the page list, and the build writes them out (see
 * `vite.config.ts`), so this file must not read `import.meta.env`.
 */
import { DEFAULT_LOCALE, LOCALES, localizedPath } from '../i18n/locales.ts'
import { PAGE_PATHS, UNINDEXED_PATHS } from './pages.ts'

const withoutTrailingSlash = (siteUrl: string): string => siteUrl.replace(/\/$/, '')

const escaped = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** The pages search engines may list, as addresses without a language prefix. */
export const indexedPaths = (): string[] => PAGE_PATHS.filter((path) => !UNINDEXED_PATHS.includes(path))

/**
 * The sitemap: one entry for each indexed page in each language, each naming
 * the same page in every language as the page's own head does (`pageHead`).
 * `siteUrl` is where the site is published; a sitemap needs whole addresses.
 */
export function sitemapXml(siteUrl: string): string {
  const site = withoutTrailingSlash(siteUrl)
  const address = (path: string, locale: (typeof LOCALES)[number]) => escaped(`${site}${localizedPath(path, locale)}`)
  const entries = indexedPaths().flatMap((path) => {
    const alternates = [
      ...LOCALES.map((locale) => `    <xhtml:link rel="alternate" hreflang="${locale}" href="${address(path, locale)}"/>`),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${address(path, DEFAULT_LOCALE)}"/>`,
    ]
    return LOCALES.map((locale) => ['  <url>', `    <loc>${address(path, locale)}</loc>`, ...alternates, '  </url>'].join('\n'))
  })
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n')
}

/**
 * `robots.txt`: every page may be read, and the sitemap is named when the
 * site's address is known. A page kept from search engines is not disallowed
 * here, because its own `noindex` tag can only be seen by reading it.
 */
export function robotsTxt(siteUrl: string): string {
  const site = withoutTrailingSlash(siteUrl)
  return ['User-agent: *', 'Allow: /', ...(site ? ['', `Sitemap: ${site}/sitemap.xml`] : []), ''].join('\n')
}
