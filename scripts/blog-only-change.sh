#!/bin/bash
# blog-only-change — sourced by autodeploy.sh.
#
# The daily blog routine commits only static blog content to master (site/blog/**, site/llms.txt) via POST /api/blog/publish.
# The server reads those files from disk on each request (the one cached page, /blog, is keyed by file mtime), so a blog-only
# commit needs NO restart, dependency install or slot flip — autodeploy only has to update the checkout.
#
# only_blog_content_changed <from-commit> <to-commit>
#   returns 0  when the diff is non-empty AND every changed path is blog content
#   returns 1  otherwise (any other path, an empty diff, or a git error) — the safe default is a normal deploy
only_blog_content_changed() {
  local from="$1" to="$2" changed other
  changed="$(git diff --name-only "$from" "$to" 2>/dev/null)" || return 1
  [ -n "$changed" ] || return 1
  other="$(printf '%s\n' "$changed" | grep -vE '^(site/blog/|site/llms\.txt$)' || true)"
  [ -z "$other" ]
}
