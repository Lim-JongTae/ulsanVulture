import { defineEventHandler, setHeader } from 'h3'

const SITE_URL = 'https://xn--iq1bz5i5vggpbc3k.com'

interface SitemapEntry {
  loc: string
  lastmod?: string
  changefreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never'
  priority?: string
}

const STATIC_ROUTES: SitemapEntry[] = [
  { loc: '/', changefreq: 'daily', priority: '1.0' },
  { loc: '/views/blogs', changefreq: 'daily', priority: '0.9' },
  { loc: '/newsNotice', changefreq: 'daily', priority: '0.9' },
  { loc: '/about', changefreq: 'monthly', priority: '0.8' },
  { loc: '/donation', changefreq: 'monthly', priority: '0.8' },
  { loc: '/notice', changefreq: 'weekly', priority: '0.7' },
  { loc: '/privacy', changefreq: 'yearly', priority: '0.3' }
]

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function toIsoDate(value?: string | number): string | undefined {
  if (!value) return undefined
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return undefined
  return date.toISOString().split('T')[0]
}

async function fetchBlogPostEntries(projectId: string): Promise<SitemapEntry[]> {
  if (!projectId) return []

  try {
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/blogPosts?pageSize=100`
    const response = await $fetch<{
      documents?: Array<{
        name?: string
        updateTime?: string
        fields?: {
          date?: { integerValue?: string; doubleValue?: number; timestampValue?: string; stringValue?: string }
        }
      }>
    }>(endpoint, { timeout: 5000 })

    const documents = response?.documents ?? []
    const entries: SitemapEntry[] = []

    for (const doc of documents) {
      const docId = doc.name?.split('/').pop()
      if (!docId) continue

      const dateField = doc.fields?.date
      const rawDate =
        dateField?.timestampValue ??
        dateField?.stringValue ??
        (dateField?.integerValue ? Number(dateField.integerValue) : undefined) ??
        dateField?.doubleValue ??
        doc.updateTime

      entries.push({
        loc: `/detailCard/${encodeURIComponent(docId)}`,
        lastmod: toIsoDate(rawDate),
        changefreq: 'weekly',
        priority: '0.7'
      })
    }

    return entries
  } catch (error) {
    console.warn('[sitemap.xml] Failed to fetch blogPosts from Firestore:', error)
    return []
  }
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const projectId = String(config.public?.projectId || process.env.FIREBASE_PROJECT_ID || '')
  const today = new Date().toISOString().split('T')[0]

  const dynamicEntries = await fetchBlogPostEntries(projectId)
  const entries: SitemapEntry[] = [
    ...STATIC_ROUTES.map((route) => ({ ...route, lastmod: today })),
    ...dynamicEntries
  ]

  const urlNodes = entries
    .map((entry) => {
      const fullUrl = `${SITE_URL}${entry.loc}`
      const lines = [
        '  <url>',
        `    <loc>${escapeXml(fullUrl)}</loc>`
      ]
      if (entry.lastmod) lines.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`)
      if (entry.changefreq) lines.push(`    <changefreq>${entry.changefreq}</changefreq>`)
      if (entry.priority) lines.push(`    <priority>${entry.priority}</priority>`)
      lines.push('  </url>')
      return lines.join('\n')
    })
    .join('\n')

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlNodes,
    '</urlset>'
  ].join('\n')

  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  setHeader(event, 'Cache-Control', 'public, max-age=3600, s-maxage=3600')
  return xml
})
