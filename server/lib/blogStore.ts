import { BLOG_POSTS, type BlogPost } from '../../shared/blog.js';
import type { ManagedBlogPost } from '../../shared/types.js';
import { execute, queryAll, queryOne, type Db } from '../db.js';

interface BlogPostRow {
  id: string;
  slug: string;
  title: string;
  meta_title: string;
  meta_description: string;
  primary_keyword: string | null;
  category: string;
  author_name: string;
  author_role: string;
  author_avatar: string;
  published_at: string;
  read_time: string;
  cover_image: string;
  cover_alt: string;
  summary: string;
  content: string;
  related_product_slugs_json: string;
  related_category_slugs_json: string;
  tags_json: string;
  faqs_json: string;
  status: 'draft' | 'published' | 'archived';
  is_featured: number;
  seo_noindex: number;
  created_at: string;
  updated_at: string;
}

function parseJsonArray<T>(raw: string | null | undefined, fallback: T[] = []): T[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function staticToManaged(post: BlogPost): ManagedBlogPost {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    metaTitle: post.metaTitle,
    metaDescription: post.metaDescription,
    primaryKeyword: post.tags[0] ?? null,
    category: post.category,
    author: { ...post.author },
    publishedAt: post.publishedAt,
    readTime: post.readTime,
    coverImage: post.coverImage,
    coverAlt: post.coverAlt,
    summary: post.summary,
    content: post.content,
    relatedProductSlugs: [...post.relatedProductSlugs],
    relatedCategorySlugs: [...post.relatedCategorySlugs],
    tags: [...post.tags],
    faqs: post.faqs.map((f) => ({ ...f })),
    status: 'published',
    isFeatured: post.id === 'post_1' || post.id === 'post_3',
    seoNoindex: false,
  };
}

function rowToManaged(row: BlogPostRow): ManagedBlogPost {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    metaTitle: row.meta_title,
    metaDescription: row.meta_description,
    primaryKeyword: row.primary_keyword,
    category: row.category,
    author: {
      name: row.author_name,
      role: row.author_role,
      avatar: row.author_avatar,
    },
    publishedAt: row.published_at,
    readTime: row.read_time,
    coverImage: row.cover_image,
    coverAlt: row.cover_alt,
    summary: row.summary,
    content: row.content,
    relatedProductSlugs: parseJsonArray<string>(row.related_product_slugs_json),
    relatedCategorySlugs: parseJsonArray<string>(row.related_category_slugs_json),
    tags: parseJsonArray<string>(row.tags_json),
    faqs: parseJsonArray<{ question: string; answer: string }>(row.faqs_json),
    status: row.status,
    isFeatured: row.is_featured === 1,
    seoNoindex: row.seo_noindex === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function estimateReadTime(markdown: string): string {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(2, Math.round(words / 210));
  return `${mins} min read`;
}

export function seedDefaultBlogPosts(db: Db, overwriteExistingStatic = false): void {
  const now = new Date().toISOString();
  for (const post of BLOG_POSTS) {
    const existing = queryOne<{ id: string }>(db, 'SELECT id FROM blog_posts WHERE id = ? OR slug = ?', post.id, post.slug);
    if (!existing) {
      execute(
        db,
        `INSERT INTO blog_posts (
          id, slug, title, meta_title, meta_description, primary_keyword, category,
          author_name, author_role, author_avatar, published_at, read_time,
          cover_image, cover_alt, summary, content,
          related_product_slugs_json, related_category_slugs_json, tags_json, faqs_json,
          status, is_featured, seo_noindex, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, 0, ?, ?)`,
        post.id,
        post.slug,
        post.title,
        post.metaTitle,
        post.metaDescription,
        post.tags[0] ?? null,
        post.category,
        post.author.name,
        post.author.role,
        post.author.avatar,
        post.publishedAt,
        post.readTime,
        post.coverImage,
        post.coverAlt,
        post.summary,
        post.content,
        JSON.stringify(post.relatedProductSlugs),
        JSON.stringify(post.relatedCategorySlugs),
        JSON.stringify(post.tags),
        JSON.stringify(post.faqs),
        post.id === 'post_1' || post.id === 'post_3' ? 1 : 0,
        now,
        now,
      );
    } else if (overwriteExistingStatic) {
      execute(
        db,
        `UPDATE blog_posts SET
           title = ?, meta_title = ?, meta_description = ?, primary_keyword = ?, category = ?,
           author_name = ?, author_role = ?, author_avatar = ?, published_at = ?, read_time = ?,
           cover_image = ?, cover_alt = ?, summary = ?, content = ?,
           related_product_slugs_json = ?, related_category_slugs_json = ?, tags_json = ?, faqs_json = ?,
           updated_at = ?
         WHERE id = ?`,
        post.title,
        post.metaTitle,
        post.metaDescription,
        post.tags[0] ?? null,
        post.category,
        post.author.name,
        post.author.role,
        post.author.avatar,
        post.publishedAt,
        post.readTime,
        post.coverImage,
        post.coverAlt,
        post.summary,
        post.content,
        JSON.stringify(post.relatedProductSlugs),
        JSON.stringify(post.relatedCategorySlugs),
        JSON.stringify(post.tags),
        JSON.stringify(post.faqs),
        now,
        existing.id,
      );
    }
  }
}

export function listBlogPosts(
  db: Db,
  options: { includeUnpublished?: boolean; category?: string; search?: string } = {},
): ManagedBlogPost[] {
  const countRow = queryOne<{ total: number }>(db, 'SELECT COUNT(*) AS total FROM blog_posts');
  const hasDbRows = (countRow?.total ?? 0) > 0;

  let posts: ManagedBlogPost[];
  if (hasDbRows) {
    const conditions: string[] = [];
    const params: string[] = [];
    if (!options.includeUnpublished) {
      conditions.push("status = 'published'");
    }
    if (options.category && options.category !== 'All') {
      conditions.push('LOWER(category) = LOWER(?)');
      params.push(options.category);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = queryAll<BlogPostRow>(
      db,
      `SELECT * FROM blog_posts ${where} ORDER BY is_featured DESC, published_at DESC, created_at DESC`,
      ...params,
    );
    posts = rows.map(rowToManaged);
  } else {
    posts = BLOG_POSTS.map(staticToManaged);
    if (options.category && options.category !== 'All') {
      posts = posts.filter((p) => p.category.toLowerCase() === options.category!.toLowerCase());
    }
  }

  if (options.search?.trim()) {
    const q = options.search.trim().toLowerCase();
    posts = posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }

  return posts;
}

export function getBlogPostBySlug(db: Db, slug: string, includeUnpublished = false): ManagedBlogPost | undefined {
  const row = queryOne<BlogPostRow>(
    db,
    includeUnpublished
      ? 'SELECT * FROM blog_posts WHERE slug = ?'
      : "SELECT * FROM blog_posts WHERE slug = ? AND status = 'published'",
    slug,
  );
  if (row) return rowToManaged(row);

  // When a DB post with this slug exists (e.g. draft/archived) and includeUnpublished=false,
  // respect DB status and do NOT fall back to the static copy.
  const anyRow = queryOne<{ id: string }>(db, 'SELECT id FROM blog_posts WHERE slug = ?', slug);
  if (anyRow) return undefined;

  const fallback = BLOG_POSTS.find((p) => p.slug === slug);
  return fallback ? staticToManaged(fallback) : undefined;
}
