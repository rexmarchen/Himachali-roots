import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ManagedBlogPost } from '@shared/types';
import { api, errorMessage } from '@/lib/api';
import { useToast } from '@/lib/toast';
import {
  Badge,
  Button,
  ErrorState,
  Field,
  Input,
  LoadingBlock,
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui';

interface ProductSeoAuditItem {
  id: string;
  name: string;
  slug: string;
  sku: string;
  score: number;
  warnings: string[];
  passed: string[];
}

interface BlogFormState {
  title: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
  primaryKeyword: string;
  category: string;
  publishedAt: string;
  coverImage: string;
  coverAlt: string;
  summary: string;
  content: string;
  relatedProductSlugs: string;
  relatedCategorySlugs: string;
  tags: string;
  status: 'draft' | 'published' | 'archived';
  isFeatured: boolean;
  seoNoindex: boolean;
}

function emptyBlogForm(): BlogFormState {
  return {
    title: '',
    slug: '',
    metaTitle: '',
    metaDescription: '',
    primaryKeyword: '',
    category: 'Winter Styling & Guides',
    publishedAt: new Date().toISOString().slice(0, 10),
    coverImage: '/images/own/dh-own-ows-01-1.jpg',
    coverAlt: '',
    summary: '',
    content: '',
    relatedProductSlugs: '',
    relatedCategorySlugs: 'shawls-and-weaves',
    tags: '',
    status: 'published',
    isFeatured: false,
    seoNoindex: false,
  };
}

function slugifyTitle(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export function AdminBlogSeoPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [editing, setEditing] = useState<ManagedBlogPost | null>(null);
  const [form, setForm] = useState<BlogFormState>(emptyBlogForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const blogQuery = useQuery({
    queryKey: ['admin-blog'],
    queryFn: () => api<{ posts: ManagedBlogPost[] }>('/admin/blog'),
  });

  const auditQuery = useQuery({
    queryKey: ['admin-seo-audit'],
    queryFn: () => api<{ products: ProductSeoAuditItem[] }>('/admin/seo/audit'),
  });

  const posts = blogQuery.data?.posts ?? [];
  const audits = useMemo(() => auditQuery.data?.products ?? [], [auditQuery.data?.products]);
  const avgScore = useMemo(() => {
    if (!audits.length) return 0;
    return Math.round(audits.reduce((sum, item) => sum + item.score, 0) / audits.length);
  }, [audits]);

  const startEdit = (post: ManagedBlogPost) => {
    setEditing(post);
    setError('');
    setForm({
      title: post.title,
      slug: post.slug,
      metaTitle: post.metaTitle,
      metaDescription: post.metaDescription,
      primaryKeyword: post.primaryKeyword ?? '',
      category: post.category,
      publishedAt: post.publishedAt.slice(0, 10),
      coverImage: post.coverImage,
      coverAlt: post.coverAlt,
      summary: post.summary,
      content: post.content,
      relatedProductSlugs: post.relatedProductSlugs.join(', '),
      relatedCategorySlugs: post.relatedCategorySlugs.join(', '),
      tags: post.tags.join(', '),
      status: post.status,
      isFeatured: post.isFeatured,
      seoNoindex: post.seoNoindex,
    });
  };

  const resetEditor = () => {
    setEditing(null);
    setForm(emptyBlogForm());
    setError('');
  };

  const saveArticle = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        title: form.title.trim(),
        slug: form.slug.trim(),
        metaTitle: form.metaTitle.trim(),
        metaDescription: form.metaDescription.trim(),
        primaryKeyword: form.primaryKeyword.trim() || null,
        category: form.category.trim(),
        publishedAt: form.publishedAt.trim(),
        coverImage: form.coverImage.trim(),
        coverAlt: form.coverAlt.trim(),
        summary: form.summary.trim(),
        content: form.content.trim(),
        relatedProductSlugs: form.relatedProductSlugs.split(',').map((s) => s.trim()).filter(Boolean),
        relatedCategorySlugs: form.relatedCategorySlugs.split(',').map((s) => s.trim()).filter(Boolean),
        tags: form.tags.split(',').map((s) => s.trim()).filter(Boolean),
        status: form.status,
        isFeatured: form.isFeatured,
        seoNoindex: form.seoNoindex,
      };
      if (editing) {
        await api(`/admin/blog/${editing.id}`, { method: 'PATCH', body: payload });
        toast.push('Blog article updated.');
      } else {
        await api('/admin/blog', { method: 'POST', body: payload });
        toast.push('Blog article published.');
      }
      await queryClient.invalidateQueries({ queryKey: ['admin-blog'] });
      await queryClient.invalidateQueries({ queryKey: ['public-blog-posts'] });
      resetEditor();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  };

  if (blogQuery.isLoading || auditQuery.isLoading) return <LoadingBlock rows={4} />;
  if (blogQuery.isError) return <ErrorState body={errorMessage(blogQuery.error)} onRetry={() => void blogQuery.refetch()} />;

  const wordsCount = form.content.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Organic growth & CMS"
        title="SEO Health & Blog Manager"
        lede="Monitor live product SEO readiness, edit Mountain Journal articles, and publish keyword-targeted buying guides without touching code."
        actions={editing ? <Button size="sm" variant="secondary" onClick={resetEditor}>New article</Button> : undefined}
      />

      {/* Product SEO Audit Scorecard */}
      <section className="rounded-2xl border border-[#DFD5C6] bg-white p-5 shadow-[0_2px_14px_rgba(13,74,58,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE7DA] pb-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#0D4A3A]">Live Catalog SEO Health</h2>
            <p className="mt-0.5 text-xs text-[#5C6662]">
              {audits.length} approved products audited · Average SEO score{' '}
              <strong className="text-[#0D4A3A]">{avgScore}/100</strong>
            </p>
          </div>
          <Badge tone={avgScore >= 85 ? 'forest' : 'terra'}>{avgScore >= 85 ? 'Strong SEO' : 'Needs attention'}</Badge>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead className="bg-[#FAF6EE] text-[10px] uppercase tracking-[0.12em] text-[#5C6662]">
              <tr>
                <th className="px-3 py-2">Product</th>
                <th className="px-3 py-2">SKU</th>
                <th className="px-3 py-2">Score</th>
                <th className="px-3 py-2">Checks &amp; warnings</th>
                <th className="px-3 py-2 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE7DA]">
              {audits.map((item) => (
                <tr key={item.id} className="hover:bg-[#FAF6EE]/60">
                  <td className="px-3 py-2.5 font-medium text-[#172321]">{item.name}</td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-[#5C6662]">{item.sku}</td>
                  <td className="px-3 py-2.5">
                    <Badge tone={item.score >= 85 ? 'forest' : item.score >= 65 ? 'sand' : 'terra'}>
                      {item.score}/100
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5 text-[11px] text-[#5C6662]">
                    {item.warnings.length ? item.warnings[0] : item.passed[0] ?? 'All checks passed'}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <Link to={`/admin/products/${item.id}`} className="font-semibold text-terra hover:underline">
                      Optimize →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Blog CMS Editor & Articles List */}
      <div className="grid gap-6 xl:grid-cols-[1fr_0.95fr]">
        <form onSubmit={(event) => void saveArticle(event)} className="rounded-2xl border border-[#DFD5C6] bg-white p-5 shadow-[0_2px_14px_rgba(13,74,58,0.05)] space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-serif text-xl text-[#0D4A3A]">{editing ? 'Edit blog article' : 'Write new blog article'}</h2>
              <p className="text-xs text-[#5C6662]">Published posts are served on /blog and indexed automatically in /sitemap.xml.</p>
            </div>
            {editing ? <Badge tone="terra">Editing</Badge> : null}
          </div>

          <Field label="Article headline (H1)" required>
            <Input
              value={form.title}
              required
              onChange={(e) => {
                const title = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  title,
                  slug: editing ? prev.slug : prev.slug === slugifyTitle(prev.title) ? slugifyTitle(title) : prev.slug,
                }));
              }}
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="URL slug" required>
              <Input value={form.slug} required onChange={(e) => setForm((p) => ({ ...p, slug: slugifyTitle(e.target.value) }))} />
            </Field>
            <Field label="Primary keyword">
              <Input value={form.primaryKeyword} placeholder="e.g. winter shawls online India" onChange={(e) => setForm((p) => ({ ...p, primaryKeyword: e.target.value }))} />
            </Field>
          </div>

          <Field label={`SEO Title (${form.metaTitle.length}/60 chars)`} required>
            <Input value={form.metaTitle} maxLength={90} required onChange={(e) => setForm((p) => ({ ...p, metaTitle: e.target.value }))} />
          </Field>

          <Field label={`Meta Description (${form.metaDescription.length}/160 chars)`} required>
            <Textarea rows={2} value={form.metaDescription} maxLength={200} required onChange={(e) => setForm((p) => ({ ...p, metaDescription: e.target.value }))} />
          </Field>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Category" required>
              <Input value={form.category} required onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} />
            </Field>
            <Field label="Publish date" required>
              <Input type="date" value={form.publishedAt} required onChange={(e) => setForm((p) => ({ ...p, publishedAt: e.target.value }))} />
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as BlogFormState['status'] }))}>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </Select>
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Cover image path" required>
              <Input value={form.coverImage} required onChange={(e) => setForm((p) => ({ ...p, coverImage: e.target.value }))} />
            </Field>
            <Field label="Cover image alt text" required>
              <Input value={form.coverAlt} required onChange={(e) => setForm((p) => ({ ...p, coverAlt: e.target.value }))} />
            </Field>
          </div>

          <Field label="Short summary" required>
            <Textarea rows={2} value={form.summary} required onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))} />
          </Field>

          <Field label={`Markdown body (${wordsCount} words)`} required>
            <Textarea rows={10} value={form.content} required onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))} />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Related product slugs (comma-separated)">
              <Input value={form.relatedProductSlugs} placeholder="slug-1, slug-2" onChange={(e) => setForm((p) => ({ ...p, relatedProductSlugs: e.target.value }))} />
            </Field>
            <Field label="Related category slugs">
              <Input value={form.relatedCategorySlugs} placeholder="shawls-and-weaves, winter-accessories" onChange={(e) => setForm((p) => ({ ...p, relatedCategorySlugs: e.target.value }))} />
            </Field>
          </div>

          <Field label="Keywords / tags (comma-separated)">
            <Input value={form.tags} onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))} />
          </Field>

          <div className="flex flex-wrap gap-5 pt-1 text-xs">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm((p) => ({ ...p, isFeatured: e.target.checked }))} />
              Feature article
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.seoNoindex} onChange={(e) => setForm((p) => ({ ...p, seoNoindex: e.target.checked }))} />
              Exclude from indexing (noindex)
            </label>
          </div>

          {error ? <AlertPlaceholder message={error} /> : null}

          <div className="flex gap-2 pt-2">
            <Button type="submit" loading={saving}>{editing ? 'Save article changes' : 'Create article'}</Button>
            {editing ? <Button type="button" variant="ghost" onClick={resetEditor}>Cancel</Button> : null}
          </div>
        </form>

        <section className="rounded-2xl border border-[#DFD5C6] bg-white p-5 shadow-[0_2px_14px_rgba(13,74,58,0.05)] self-start">
          <h2 className="font-serif text-xl text-[#0D4A3A]">Published &amp; Draft Articles ({posts.length})</h2>
          <div className="mt-4 divide-y divide-[#EFE7DA]">
            {posts.map((post) => (
              <div key={post.id} className="py-3.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={post.status === 'published' ? 'forest' : 'sand'}>{post.status}</Badge>
                    <span className="text-[11px] text-[#5C6662]">{post.category}</span>
                    <span className="text-[11px] text-[#5C6662]">· {post.readTime}</span>
                  </div>
                  <p className="mt-1 font-medium text-sm text-[#172321]">{post.title}</p>
                  <p className="mt-0.5 text-[11px] text-[#5C6662] truncate">/blog/{post.slug}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <Button size="sm" variant="secondary" onClick={() => startEdit(post)}>Edit</Button>
                  <a href={`/blog/${post.slug}`} target="_blank" rel="noreferrer" className="text-[11px] text-terra hover:underline">
                    View ↗
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function AlertPlaceholder({ message }: { message: string }) {
  return <div className="rounded-lg border border-terra/40 bg-terra/10 px-3 py-2 text-xs text-[#8e4630]">{message}</div>;
}
