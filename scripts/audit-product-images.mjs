/**
 * Audit every product image stored in the database.
 *
 * For each product it lists the primary and gallery images and verifies that
 * local files actually exist under the serving directory. Remote http(s)
 * images are reported separately because they are not served by this process.
 *
 * Usage:
 *   node scripts/audit-product-images.mjs [dbPath] [publicDir]
 *   node scripts/audit-product-images.mjs --scan-source
 *
 * Exit code is 1 when any product has no image or any local image file is
 * missing, so the script can gate CI or a deployment.
 */
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_DB = process.env.DATABASE_PATH || 'data/pahadi-roots.db';
const DEFAULT_PUBLIC = 'public';

const args = process.argv.slice(2);
const scanSource = args.includes('--scan-source');
const positional = args.filter((arg) => !arg.startsWith('--'));
const dbPath = positional[0] || DEFAULT_DB;
const publicDir = positional[1] || DEFAULT_PUBLIC;
const uploadDir = process.env.UPLOAD_DIR || 'uploads';

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.svg']);

function isRemote(url) {
  return /^https?:\/\//i.test(url);
}

function localFileFor(url) {
  if (!url) return null;
  const clean = url.split('?')[0].split('#')[0];
  if (clean.startsWith('/uploads/')) {
    return path.join(uploadDir, clean.slice('/uploads/'.length));
  }
  if (clean.startsWith('/')) {
    return path.join(publicDir, clean.slice(1));
  }
  return null;
}

function checkImage(url) {
  if (!url) return { status: 'empty' };
  if (isRemote(url)) return { status: 'remote' };
  if (url.startsWith('data:')) return { status: 'inline' };
  const file = localFileFor(url);
  if (!file) return { status: 'unknown' };
  return { status: fs.existsSync(file) ? 'ok' : 'missing', file };
}

function auditDatabase() {
  if (!fs.existsSync(dbPath)) {
    console.error(`Database not found: ${dbPath}`);
    process.exit(2);
  }
  const db = new DatabaseSync(dbPath);
  const products = db
    .prepare(
      `SELECT p.id, p.name, p.sku, p.slug, p.status,
              sp.business_name AS seller_name
         FROM products p
         LEFT JOIN seller_profiles sp ON sp.id = p.seller_id
        ORDER BY p.name COLLATE NOCASE`,
    )
    .all();

  const issues = [];
  const remote = [];
  let imageCount = 0;

  console.log(`Auditing ${products.length} products in ${dbPath}\n`);

  for (const product of products) {
    const images = db
      .prepare(
        `SELECT url, alt, sort_order
           FROM product_images
          WHERE product_id = ?
          ORDER BY sort_order ASC, created_at ASC`,
      )
      .all(product.id);

    if (images.length === 0) {
      issues.push({ product, kind: 'no-images', url: null });
      console.log(`✗ ${product.name} [${product.sku}] (${product.status}) — NO IMAGES`);
      continue;
    }

    const lines = [];
    let productBroken = false;
    images.forEach((image, index) => {
      imageCount += 1;
      const check = checkImage(image.url);
      if (check.status === 'missing') {
        productBroken = true;
        issues.push({ product, kind: 'missing-file', url: image.url });
      }
      if (check.status === 'remote') remote.push({ product, url: image.url });
      const label = index === 0 ? 'primary' : `gallery ${index}`;
      const marker =
        check.status === 'ok'
          ? '✓'
          : check.status === 'remote'
            ? '↗'
            : check.status === 'empty'
              ? '✗'
              : '✗';
      lines.push(`    ${marker} ${label}: ${image.url}${check.status === 'remote' ? ' (remote)' : ''}`);
    });

    const primaryStatus = checkImage(images[0].url);
    const headline = productBroken || primaryStatus.status === 'empty' ? '✗' : '✓';
    console.log(`${headline} ${product.name} [${product.sku}] (${product.status})`);
    for (const line of lines) console.log(line);
  }

  db.close();

  console.log('\n──────── Summary ────────');
  console.log(`Products: ${products.length}`);
  console.log(`Image rows: ${imageCount}`);
  console.log(`Products with no images: ${issues.filter((i) => i.kind === 'no-images').length}`);
  console.log(`Missing local image files: ${issues.filter((i) => i.kind === 'missing-file').length}`);
  console.log(`Remote images: ${remote.length}`);

  if (issues.length > 0) {
    console.log('\nIssues:');
    for (const issue of issues) {
      if (issue.kind === 'no-images') {
        console.log(` - ${issue.product.sku} "${issue.product.name}" has no product_images row`);
      } else {
        console.log(` - ${issue.product.sku} "${issue.product.name}" references missing file ${issue.url}`);
      }
    }
    return false;
  }
  return true;
}

function scanSourceReferences() {
  const roots = ['server', 'src', 'shared'];
  // Test fixtures intentionally use dummy and retired paths, and migration
  // constants point at historical placeholder files that are repaired in place.
  const ignoredUrls = new Set([
    '/images/product-apple.jpg',
    '/images/product-woodcraft.jpg',
    '/images/shawl.jpg',
  ]);
  const seen = new Map();
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'dist-server') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (path.normalize(full) === path.normalize(path.join('server', 'test'))) continue;
        walk(full);
        continue;
      }
      if (!/\.(ts|tsx|js|mjs|cjs|json|css|md)$/.test(entry.name)) continue;
      const text = fs.readFileSync(full, 'utf8');
      const matches = text.matchAll(/["'`](\/(?:images|uploads)\/[^"'`\s]+)["'`]/g);
      for (const match of matches) {
        const url = match[1];
        if (url.includes('${') || ignoredUrls.has(url)) continue;
        if (!seen.has(url)) seen.set(url, new Set());
        seen.get(url).add(path.relative(process.cwd(), full));
      }
    }
  };
  for (const root of roots) if (fs.existsSync(root)) walk(root);

  let missing = 0;
  console.log('\nSource image references:');
  for (const url of [...seen.keys()].sort()) {
    const ext = path.extname(url.split('?')[0]).toLowerCase();
    if (!IMAGE_EXTENSIONS.has(ext)) continue;
    const check = checkImage(url);
    if (check.status === 'missing') {
      missing += 1;
      console.log(`✗ ${url} ← ${[...seen.get(url)].join(', ')}`);
    } else if (check.status === 'ok') {
      console.log(`✓ ${url}`);
    }
  }
  console.log(`\nMissing source references: ${missing}`);
  return missing === 0;
}

const dbOk = auditDatabase();
const sourceOk = scanSource ? scanSourceReferences() : true;
process.exit(dbOk && sourceOk ? 0 : 1);
