import { describe, expect, test } from 'vitest'
import { LOCALES } from '../i18n/locales.ts'
import { PAGE_PATHS, UNINDEXED_PATHS } from './pages.ts'
import { pageHead } from './seo.ts'
import { indexedPaths, robotsTxt, sitemapXml } from './sitemap.ts'

const SITE = 'https://cube.example'
const xml = sitemapXml(SITE)
const locs = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => match[1])

describe('sitemapXml', () => {
  test('lists every indexed page once in every language, with whole addresses', () => {
    expect(locs).toHaveLength(indexedPaths().length * LOCALES.length)
    expect(new Set(locs).size).toBe(locs.length)
    expect(locs).toContain(`${SITE}/`)
    expect(locs).toContain(`${SITE}/solver`)
    expect(locs).toContain(`${SITE}/fr`)
    expect(locs).toContain(`${SITE}/ar/learn/beginner/cross`)
    for (const loc of locs) expect(loc.startsWith(`${SITE}/`)).toBe(true)
  })

  test('leaves out the pages kept from search engines, in every language', () => {
    expect(indexedPaths().length).toBe(PAGE_PATHS.length - UNINDEXED_PATHS.length)
    for (const path of UNINDEXED_PATHS) {
      for (const loc of locs) expect(loc.endsWith(path)).toBe(false)
      expect(xml).not.toContain(`${path}"`)
    }
  })

  test('names the same page in every language, as the head of the page does', () => {
    const entry = xml.split('<url>').find((part) => part.includes(`<loc>${SITE}/fr/solver</loc>`))
    const { links } = pageHead({ title: '', description: '', locale: 'fr', path: '/solver' })
    const alternates = links.filter((link) => link.rel === 'alternate') as { hrefLang: string; href: string }[]
    expect(alternates.length).toBe(LOCALES.length + 1)
    for (const { hrefLang, href } of alternates) {
      expect(entry).toContain(`<xhtml:link rel="alternate" hreflang="${hrefLang}" href="${SITE}${href}"/>`)
    }
  })

  test('a trailing slash on the site address changes nothing', () => {
    expect(sitemapXml(`${SITE}/`)).toBe(xml)
  })
})

describe('robotsTxt', () => {
  test('lets every page be read and names the sitemap', () => {
    expect(robotsTxt(`${SITE}/`)).toBe(`User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)
  })

  test('names no sitemap when the site address is not known', () => {
    expect(robotsTxt('')).toBe('User-agent: *\nAllow: /\n')
  })

  test('does not block the pages kept from search engines, whose own tag must be read', () => {
    expect(robotsTxt(SITE)).not.toContain('Disallow')
  })
})
