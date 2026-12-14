export function slugify(input: string): string {
  return input
    .toString()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 200);
}

export async function ensureUniqueSlug(
  db: D1Database,
  base: string,
  excludeId?: number
): Promise<string> {
  let slug = base || `post-${Date.now()}`;
  let n = 1;
  while (true) {
    const row = await db
      .prepare(
        `SELECT id FROM posts WHERE slug = ? AND (? IS NULL OR id <> ?) LIMIT 1`
      )
      .bind(slug, excludeId ?? null, excludeId ?? null)
      .first<{ id: number }>();
    if (!row) return slug;
    n += 1;
    slug = `${base}-${n}`;
  }
}
