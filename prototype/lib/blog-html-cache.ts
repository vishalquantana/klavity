// Cache key for htmlPage()'s in-memory page cache. Marketing pages never change under a running process (a deploy restarts it), but the
// blog does: the daily auto-published post rewrites site/blog/index.html on disk, and a blog-only commit is deployed without a restart
// (scripts/blog-only-change.sh). Blog files are therefore keyed by their modification time, so the cache follows the file.
export function htmlCacheKey(path: string, blogDir: string, mtimeMs: number): string {
  return path.startsWith(blogDir) ? path + "@" + mtimeMs : path
}
