/**
 * Vercel Routing Middleware: writes the saved branding into the HTML itself.
 *
 * The app sets the tab's title and icon from JavaScript (BrandingContext), which
 * link previews in chat apps and crawlers never run: they read the HTML as served.
 * Any failure here serves index.html as built.
 */

// Pages only: anything with a file extension (assets, index.html itself) is skipped.
export const config = { matcher: '/((?!.*\\.).*)' }

interface Branding {
  name: string | null
  logo: string | null
  favicon: string | null
}

const API_BASE_URL = process.env.VITE_API_BASE_URL
const CACHE_MS = 60_000
const TIMEOUT_MS = 1500
// Keep in step with BrandingContext.
const DEFAULT_NAME = 'De León'

let cached: { branding: Branding | null; at: number } | null = null

async function getBranding(): Promise<Branding | null> {
  if (!API_BASE_URL) return null
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.branding
  let branding: Branding | null = null
  try {
    const response = await fetch(`${API_BASE_URL}/branding`, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (response.ok) branding = (await response.json()) as Branding
  } catch {
    // API slow or down: the defaults, and the app corrects the tab once it loads.
  }
  cached = { branding, at: Date.now() }
  return branding
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const isHttpUrl = (value: string | null | undefined): value is string => !!value && /^https?:\/\//i.test(value)

export default async function middleware(request: Request): Promise<Response> {
  const passThrough = new Response(null, { headers: { 'x-middleware-next': '1' } })
  if (request.method !== 'GET') return passThrough

  try {
    const url = new URL(request.url)
    const [page, branding] = await Promise.all([
      // The cookie carries Vercel's deployment protection on preview deployments.
      fetch(new URL('/index.html', url), { headers: { cookie: request.headers.get('cookie') ?? '' } }),
      getBranding(),
    ])
    if (!page.ok) return passThrough

    const name = branding?.name?.trim() || DEFAULT_NAME
    const title = escapeHtml(/\bcms\b/i.test(name) ? name : `${name} CMS`)
    const favicon = isHttpUrl(branding?.favicon) ? escapeHtml(branding.favicon) : null
    const image = isHttpUrl(branding?.logo) ? escapeHtml(branding.logo) : favicon

    let html = await page.text()
    // Functions as replacements: a "$" in the name is not a pattern.
    html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
    if (favicon) {
      html = html.replace(/<link rel="icon"[^>]*>/, () => `<link rel="icon" href="${favicon}" />`)
    }
    const meta = [
      `<meta property="og:title" content="${title}" />`,
      `<meta property="og:site_name" content="${title}" />`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:image" content="${image ?? `${url.origin}/favicon.png`}" />`,
      `<meta name="twitter:card" content="summary" />`,
    ].join('\n    ')
    html = html.replace('</head>', () => `  ${meta}\n  </head>`)

    return new Response(html, {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'public, max-age=0, must-revalidate',
      },
    })
  } catch {
    return passThrough
  }
}
