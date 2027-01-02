import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './env.js';
import type { Db } from './db.js';
import { adminSessionToken, attachUser, isAdminNetworkAllowed, loadSessionUser, sessionToken } from './lib/auth.js';
import { auditContextStorage } from './lib/audit.js';
import { clientIp, corsMiddleware, csrfGuard, errorMiddleware } from './lib/http.js';
import { authRouter, type AuthRouterDeps } from './routes/auth.js';
import { publicRouter, sitemapRouter } from './routes/public.js';
import { shopRouter, type ShopRouterDeps } from './routes/shop.js';
import { accountRouter } from './routes/account.js';
import { sellerRouter } from './routes/seller.js';
import { adminRouter } from './routes/admin.js';
import { getSeoMetadata, injectSeoIntoHtml, type HtmlPreloadHints } from './lib/seo.js';
import { getOrComputeCachedValue } from './lib/publicCache.js';
import { resolveSlugRedirect } from './lib/himalayan.js';

import { MetricsRegistry } from './core/telemetry/metrics.js';

export type AppDeps = Partial<AuthRouterDeps> &
  Partial<ShopRouterDeps> & {
    requireAdminMfa?: boolean;
  };

export function createApp(db: Db, deps: AppDeps = {}): express.Express {
  const app = express();
  const requireAdminMfa = deps.requireAdminMfa ?? env.requireAdminMfa;
  app.disable('x-powered-by');
  if (env.trustProxy) app.set('trust proxy', 1);

  if (env.isProduction && env.appUrl.startsWith('https://')) {
    app.use((req, res, next) => {
      if (req.path.startsWith('/api/health')) {
        next();
        return;
      }
      const proto = (req.get('x-forwarded-proto') || req.protocol || '').split(',')[0].trim().toLowerCase();
      if (proto === 'https' || req.secure) {
        next();
        return;
      }
      const host = req.get('x-forwarded-host') || req.get('host');
      if (host && (req.method === 'GET' || req.method === 'HEAD')) {
        res.redirect(301, `https://${host}${req.originalUrl}`);
        return;
      }
      res.status(403).json({ error: { code: 'https_required', message: 'HTTPS is required.' } });
    });
  }

  app.use((req, res, next) => {
    const supplied = req.get('x-request-id');
    const requestId =
      supplied && /^[A-Za-z0-9._-]{8,64}$/.test(supplied) ? supplied : crypto.randomUUID();
    res.locals.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    const start = Date.now();
    res.on('finish', () => {
      MetricsRegistry.getInstance().recordRequest({
        path: req.path,
        method: req.method,
        statusCode: res.statusCode,
        durationMs: Date.now() - start,
        timestamp: start,
      });
    });

    auditContextStorage.run({ ip: clientIp(req) }, next);
  });

  app.use(
    helmet({
      contentSecurityPolicy: env.isProduction
        ? {
            useDefaults: true,
            directives: {
              'default-src': ["'self'"],
              'script-src': [
                "'self'",
                'https://accounts.google.com',
                'https://checkout.razorpay.com',
                'https://cdn.razorpay.com',
                ...(env.seo.gaMeasurementId ? ['https://www.googletagmanager.com'] : []),
              ],
              'style-src': ["'self'", "'unsafe-inline'", 'https://accounts.google.com'],
              'img-src': ["'self'", 'data:', 'https:'],
              'font-src': ["'self'", 'data:'],
              'connect-src': [
                "'self'",
                'https://accounts.google.com',
                'https://api.razorpay.com',
                'https://lumberjack.razorpay.com',
                'https://checkout.razorpay.com',
                'https://cdn.razorpay.com',
                ...(env.seo.gaMeasurementId
                  ? ['https://www.google-analytics.com', 'https://*.google-analytics.com', 'https://*.analytics.google.com']
                  : []),
              ],
              'frame-src': [
                'https://accounts.google.com',
                'https://api.razorpay.com',
                'https://checkout.razorpay.com',
              ],
              'object-src': ["'none'"],
              'base-uri': ["'self'"],
              'form-action': ["'self'"],
              'frame-ancestors': ["'none'"],
            },
          }
        : false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      hsts: env.isProduction ? { maxAge: 31536000, includeSubDomains: true } : false,
    }),
  );

  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });
  app.use('/api', corsMiddleware);

  app.use((_req, res, next) => {
    // Disable browser features the storefront never needs. Payment Sheet/Checkout
    // does not require any of these device APIs.
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), usb=()');
    next();
  });

  app.use(
    express.json({
      limit: '250kb',
      verify: (req, _res, buf) => {
        if (req.url?.includes('/api/webhooks/')) {
          (req as express.Request & { rawBody?: Buffer }).rawBody = Buffer.from(buf);
        }
      },
    }),
  );
  app.use(express.urlencoded({ extended: false, limit: '50kb' }));
  app.use(cookieParser());

  app.use('/api', csrfGuard);
  app.use('/api', attachUser(db));
  app.use(
    '/api',
    rateLimit({
      windowMs: 60_000,
      limit: env.isTest ? 100_000 : 600,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: { code: 'rate_limited', message: 'Too many requests. Please slow down.' } },
    }),
  );

  app.use('/api/auth', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use('/api/auth', authRouter(db, { ...deps, requireAdminMfa }));
  app.use('/api', publicRouter(db));
  app.use('/api', shopRouter(db, deps));
  app.use('/api/account', accountRouter(db));
  app.use('/api/seller', sellerRouter(db));
  app.use('/api/admin', adminRouter(db, { requireAdminMfa }));
  app.use('/', sitemapRouter(db));

  // Server-side deny-by-default guard for /admin and /admin/* HTML routes.
  app.use('/admin', (req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.setHeader('Pragma', 'no-cache');

    if (!isAdminNetworkAllowed(req)) {
      res.status(403).type('text/plain').send('Administrator access is restricted on this host or network.');
      return;
    }

    const adminUser = loadSessionUser(db, adminSessionToken(req), 'admin');
    const standardUser = loadSessionUser(db, sessionToken(req), 'standard');
    if (!adminUser && !standardUser) {
      res.redirect(302, `/login?next=${encodeURIComponent(req.originalUrl || '/admin')}`);
      return;
    }

    const actor = adminUser ?? standardUser!;
    if (!actor.roles.includes('admin')) {
      res
        .status(403)
        .type('text/html; charset=utf-8')
        .send('<!doctype html><html><head><title>403 Forbidden</title></head><body><h1>403 Forbidden</h1><p>Administrator access required.</p></body></html>');
      return;
    }

    if (!adminUser) {
      res.redirect(302, `/login?next=${encodeURIComponent(req.originalUrl || '/admin')}`);
      return;
    }

    if (requireAdminMfa && !adminUser.mfaEnabled) {
      res.redirect(302, '/account/profile?mfa=required');
      return;
    }

    next();
  });

  app.use(
    '/uploads',
    express.static(env.uploadDir, {
      index: false,
      dotfiles: 'deny',
      maxAge: '7d',
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    }),
  );

  // Serve the built SPA from dist if present (in production or when built).
  const dist = path.resolve(process.cwd(), 'dist');
  const distExists = fs.existsSync(path.join(dist, 'index.html'));

  if (env.isProduction || distExists) {
    // Immutable fingerprinted JS/CSS chunks: 1 year cache
    app.use(
      '/assets',
      express.static(path.join(dist, 'assets'), {
        index: false,
        immutable: true,
        maxAge: '1y',
        setHeaders: (res) => {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        },
      }),
    );
    // Missing fingerprinted chunks (for example from a tab opened prior to a deploy)
    // must return 404 plain text instead of falling through to the SPA HTML fallback.
    app.use('/assets', (_req, res) => {
      res.status(404).set('Cache-Control', 'no-store').type('text/plain').send('Asset not found.');
    });
    // Public images: 7 days cache with SWR (product images include revision query params)
    app.use(
      '/images',
      express.static(path.join(dist, 'images'), {
        index: false,
        maxAge: '7d',
        setHeaders: (res) => {
          res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
        },
      }),
    );
    // Public video assets: 30 days cache with stale-while-revalidate for instant repeat loads
    app.use(
      '/videos',
      express.static(path.join(dist, 'videos'), {
        index: false,
        maxAge: '30d',
        setHeaders: (res) => {
          res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
        },
      }),
    );
    app.use(express.static(dist, { index: false, maxAge: '1h' }));
    let cachedRawIndexHtml: string | null = null;
    let cachedRawIndexMtime = 0;
    let cachedFontPreloads: string[] = [];
    let cachedRouteChunks: Record<string, string> = {};

    const resolvePreloadHints = (reqPath: string): HtmlPreloadHints => {
      const normalized = reqPath === '/' ? '/' : reqPath.replace(/\/+$/, '');
      let chunkKey: string | null = null;
      if (normalized === '/') {
        chunkKey = 'src/pages/HomePage.tsx';
      } else if (
        normalized === '/shop' ||
        normalized.startsWith('/categories/')
      ) {
        chunkKey = 'src/pages/ShopPage.tsx';
      } else if (normalized.startsWith('/shop/')) {
        chunkKey = 'src/pages/ProductPage.tsx';
      } else if (
        normalized === '/blog' ||
        normalized.startsWith('/blog/') ||
        normalized === '/guides' ||
        normalized.startsWith('/guides/')
      ) {
        chunkKey = 'src/pages/BlogPage.tsx';
      } else if (
        normalized.startsWith('/policies/') ||
        normalized === '/about' ||
        normalized === '/sourcing' ||
        normalized === '/faq' ||
        normalized === '/contact'
      ) {
        chunkKey = 'src/pages/PublicPages.tsx';
      }
      const chunkFile = chunkKey ? cachedRouteChunks[chunkKey] : undefined;
      return {
        fontPreloads: cachedFontPreloads,
        modulePreloads: chunkFile ? [`/${chunkFile.replace(/^\/+/, '')}`] : [],
      };
    };

    app.use((req, res, next) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        next();
        return;
      }
      // RFC 9116 security contact metadata (trust signal)
      if (req.path === '/.well-known/security.txt') {
        const host = env.isProduction ? 'https://www.dearhills.in' : `https://${req.get('host') || 'www.dearhills.in'}`;
        res
          .type('text/plain; charset=utf-8')
          .set('Cache-Control', 'public, max-age=86400')
          .send(
            [
              'Contact: mailto:anshuar9065@gmail.com',
              'Contact: https://www.dearhills.in/contact',
              `Canonical: ${host}/.well-known/security.txt`,
              'Preferred-Languages: en, hi',
              'Expires: 2027-12-30T00:00:00.000Z',
              '',
            ].join('\n'),
          );
        return;
      }
      // Normalize non-root trailing slashes (e.g. /shop/ -> 301 /shop) on HTML routes only
      if (
        req.path.length > 1 &&
        req.path.endsWith('/') &&
        !req.path.startsWith('/assets/') &&
        !req.path.startsWith('/images/') &&
        !req.path.startsWith('/videos/') &&
        !req.path.includes('.')
      ) {
        const stripped = req.path.replace(/\/+$/, '') || '/';
        const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
        res.redirect(301, `${stripped}${qs}`);
        return;
      }
      const redirectTarget = resolveSlugRedirect(db, req.path);
      if (redirectTarget) {
        res.redirect(301, redirectTarget);
        return;
      }
      // Clean canonical 301 redirects for legacy plural/singular URL variants
      const legacyPath = req.path.replace(/\/+$/, '') || '/';
      if (legacyPath === '/custom-order') {
        res.redirect(301, '/bulk-orders');
        return;
      }
      if (legacyPath === '/blogs' || legacyPath === '/journal') {
        res.redirect(301, '/blog');
        return;
      }
      if (legacyPath.startsWith('/blogs/')) {
        res.redirect(301, `/blog/${legacyPath.slice('/blogs/'.length)}`);
        return;
      }
      if (legacyPath.startsWith('/products/')) {
        res.redirect(301, `/shop/${legacyPath.slice('/products/'.length)}`);
        return;
      }
      if (legacyPath.startsWith('/category/')) {
        res.redirect(301, `/categories/${legacyPath.slice('/category/'.length)}`);
        return;
      }
      const legacyBlogRedirects: Record<string, string> = {
        '/blog/best-himachali-products-to-buy-online': '/blog/himachal-pradesh-famous-items-souvenirs-complete-list',
        '/blog/kullu-vs-kinnauri-shawl-difference': '/guides/kullu-vs-kinnauri-shawls-weaving-motifs-guide',
        '/blog/famous-authentic-gifts-from-himachal-pradesh': '/blog/meaningful-himachali-winter-gift-ideas-shawls-caps-walnuts',
        '/blog/how-to-identify-authentic-pahadi-honey': '/guides/how-to-check-genuine-raw-himalayan-honey',
        '/blog/kangra-orthodox-tea-first-flush-guide': '/guides/kangra-tea-gi-tag-orthodox-brewing-guide',
        '/handmade-gifts': '/gifts/handmade-gifts',
        '/gifts/handmade': '/gifts/handmade-gifts',
        '/regions/india': '/himalayan-handmade-products',
        '/regions/kullu': '/regions/himachal-pradesh',
        '/regions/shimla': '/regions/himachal-pradesh',
        '/regions/chamba': '/regions/himachal-pradesh',
        '/regions/kinnaur': '/regions/himachal-pradesh',
        '/regions/kangra': '/regions/himachal-pradesh',
        '/regions/lahaul': '/regions/himachal-pradesh',
        '/regions/manali': '/regions/himachal-pradesh',
        '/regions/dharamshala': '/regions/himachal-pradesh',
        '/shop/bushahri-kinnauri-wool-cap': '/categories/caps-and-headwear',
        '/shop/himachali-wool-cap': '/categories/caps-and-headwear',
        '/shop/kullu-handwoven-wool-shawl': '/crafts/kullu-kinnauri-shawls',
        '/shop/himalayan-sheep-wool-muffler': '/categories/winter-accessories',
        '/shop/kinnaur-walnut-kernels': '/shop/chamba-thin-shell-kagzi-akhroat-walnuts-1kg',
        '/shop/kangra-first-flush-black-tea': '/guides/kangra-tea-gi-tag-orthodox-brewing-guide',
        '/shop/kangra-valley-green-tea': '/guides/kangra-tea-gi-tag-orthodox-brewing-guide',
        '/shop/dried-apricots-lahaul': '/guides/kinnaur-spiti-chuli-wild-apricot-kernel-oil',
        '/shop/spiti-wild-almonds-chuli': '/guides/kinnaur-spiti-chuli-wild-apricot-kernel-oil',
      };
      if (legacyBlogRedirects[legacyPath]) {
        res.redirect(301, legacyBlogRedirects[legacyPath]);
        return;
      }
      const indexPath = path.join(dist, 'index.html');
      if (!fs.existsSync(indexPath)) {
        res.status(503).type('text/plain').send('Frontend build not found. Run `npm run build`.');
        return;
      }

      try {
        const stats = fs.statSync(indexPath);
        if (!cachedRawIndexHtml || stats.mtimeMs > cachedRawIndexMtime) {
          cachedRawIndexHtml = fs.readFileSync(indexPath, 'utf8');
          cachedRawIndexMtime = stats.mtimeMs;
          try {
            const assetsDir = path.join(dist, 'assets');
            if (fs.existsSync(assetsDir)) {
              const files = fs.readdirSync(assetsDir);
              cachedFontPreloads = files
                .filter((f) => /^(manrope-latin-wght-normal|cormorant-garamond-latin-wght-normal)-.*\.woff2$/.test(f))
                .map((f) => `/assets/${f}`);
            }
            const manifestPath = path.join(dist, '.vite', 'manifest.json');
            if (fs.existsSync(manifestPath)) {
              const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Record<string, { file?: string }>;
              const map: Record<string, string> = {};
              for (const [k, v] of Object.entries(manifest)) {
                if (k.startsWith('src/pages/') && v?.file) {
                  map[k] = v.file;
                }
              }
              cachedRouteChunks = map;
            }
          } catch {
            // Preloads are an optimization only; never fail HTML serving.
          }
        }

        const host = req.get('x-forwarded-host') || req.get('host') || undefined;
        const cacheKey = `seo:${host ?? ''}:${req.originalUrl}`;
        const seo = getOrComputeCachedValue(
          db,
          cacheKey,
          () => getSeoMetadata(db, req.path, host, req.query as Record<string, string | string[] | undefined>),
          30_000,
        );
        const preloadHints = seo.noindex ? {} : resolvePreloadHints(req.path);
        const transformedHtml = injectSeoIntoHtml(cachedRawIndexHtml, seo, preloadHints);

        if (seo.noindex) {
          res.setHeader('X-Robots-Tag', 'noindex, nofollow');
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
          res.setHeader('Pragma', 'no-cache');
        } else {
          // Public pages: no-cache + max-age=0 ensures browsers always revalidate ETag and immediately load new fingerprinted bundles on deployment
          res.setHeader(
            'X-Robots-Tag',
            'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
          );
          res.setHeader('Cache-Control', 'no-cache, max-age=0, must-revalidate');
          res.setHeader('Pragma', 'no-cache');
        }

        res.status(seo.statusCode ?? 200).type('text/html; charset=utf-8').send(transformedHtml);
      } catch {
        res.sendFile(indexPath);
      }
    });
  } else {
    // Development fallback when dist is not built yet: redirect browser requests to Vite dev server
    app.use((req, res, next) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        next();
        return;
      }
      res.redirect(env.appUrl + req.originalUrl);
    });
  }

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: { code: 'not_found', message: 'API endpoint not found.' } });
  });

  app.use(errorMiddleware);
  return app;
}
