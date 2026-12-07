#!/usr/bin/env bash
# Builds the landing page locally and publishes it to the gh-pages branch.
# No GitHub Actions minutes: Pages serves the branch as it is (.nojekyll).
set -euo pipefail
cd "$(dirname "$0")"
npm ci --silent
npx astro build
touch dist/.nojekyll
repo_root=$(git rev-parse --show-toplevel)
tmp=$(mktemp -d)
trap 'git -C "$repo_root" worktree remove --force "$tmp" >/dev/null 2>&1 || true; git -C "$repo_root" branch -D gh-pages >/dev/null 2>&1 || true' EXIT
if git -C "$repo_root" ls-remote --exit-code --heads origin gh-pages >/dev/null 2>&1; then
  git -C "$repo_root" fetch -q origin gh-pages
  git -C "$repo_root" worktree add -q "$tmp" origin/gh-pages
else
  git -C "$repo_root" worktree add -q --orphan -b gh-pages "$tmp"
fi
# Replace everything with the fresh build.
find "$tmp" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -a dist/. "$tmp"/
git -C "$tmp" add -A
git -C "$tmp" commit -qm "site: deploy $(git -C "$repo_root" rev-parse --short HEAD)" || { echo "nothing to deploy"; exit 0; }
git -C "$tmp" push -q origin HEAD:gh-pages
echo "deployed"
