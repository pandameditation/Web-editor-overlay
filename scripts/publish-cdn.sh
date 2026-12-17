#!/usr/bin/env bash
# Publish the standalone IIFE bundle to the `cdn` branch so jsDelivr can serve it:
#
#   https://cdn.jsdelivr.net/gh/pandameditation/Web-editor-overlay@cdn/html-editor-overlay.iife.js
#
# The `cdn` branch is an orphan branch holding only the built file, so `dist/` stays
# gitignored on every source branch. Each publish is a normal (non-force) commit on top
# of the previous one; its message names the source commit it was built from.
set -euo pipefail

cd "$(dirname "$0")/.."
REPO_SLUG="pandameditation/Web-editor-overlay"
FILE="html-editor-overlay.iife.js"
BRANCH="cdn"

npm run build:lib

SRC_SHA="$(git rev-parse --short HEAD)"
SRC_BRANCH="$(git branch --show-current || true)"
DIRTY=""
git diff --quiet HEAD -- src || DIRTY=" (+uncommitted src changes)"

TMP="$(mktemp -d)"
ROOT="$PWD"
cleanup() {
  cd "$ROOT"
  git worktree remove --force "$TMP" >/dev/null 2>&1 || true
  rm -rf "$TMP"
  # The first-ever publish creates a throwaway local orphan branch; drop it.
  git branch -D "cdn-publish-$$" >/dev/null 2>&1 || true
}
trap cleanup EXIT

# Tell "the branch does not exist yet" apart from "the remote could not be reached".
# Treating a network failure as a missing branch built an unrelated orphan commit,
# which the remote then rejected as a non-fast-forward.
set +e
git ls-remote --exit-code --heads origin "$BRANCH" >/dev/null
REMOTE_STATUS=$?
set -e
if [ "$REMOTE_STATUS" -eq 0 ]; then
  git fetch -q origin "$BRANCH"
  git worktree add -q --detach "$TMP" "origin/$BRANCH"
elif [ "$REMOTE_STATUS" -eq 2 ]; then
  git worktree add -q --detach "$TMP"
  (cd "$TMP" && git checkout -q --orphan "cdn-publish-$$" && git rm -rfq .)
else
  echo "Could not reach origin (git exit $REMOTE_STATUS). Nothing was published." >&2
  exit 1
fi

cp "dist/$FILE" "$TMP/$FILE"
cd "$TMP"
git add "$FILE"
if git diff --cached --quiet; then
  echo "Bundle unchanged; nothing to publish."
  exit 0
fi
git commit -q -m "Publish $FILE from ${SRC_BRANCH:-detached}@$SRC_SHA$DIRTY"
git push -q origin "HEAD:refs/heads/$BRANCH"
PUBLISHED_SHA="$(git rev-parse HEAD)"

# Branch URLs are cached by jsDelivr for up to ~12h; ask it to refresh now.
curl -fsS "https://purge.jsdelivr.net/gh/$REPO_SLUG@$BRANCH/$FILE" >/dev/null || echo "jsDelivr purge request failed (the cache refreshes on its own)."

echo "Published:"
echo "  latest: https://cdn.jsdelivr.net/gh/$REPO_SLUG@$BRANCH/$FILE"
echo "  pinned: https://cdn.jsdelivr.net/gh/$REPO_SLUG@$PUBLISHED_SHA/$FILE"
