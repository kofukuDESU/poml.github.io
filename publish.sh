#!/usr/bin/env bash
# Publish this folder to GitHub Pages in one command.
#
#   ./publish.sh --owner YOUR_GITHUB_USER --repo YOUR_REPO_NAME --token ghp_xxx
#
# Needs: git, curl, and a GitHub personal access token with "public_repo" scope.
# The token is used for this run only and is never stored.

set -euo pipefail

REPO_NAME=""
OWNER=""
BRANCH="main"
TOKEN="${GITHUB_TOKEN:-}"

while [ $# -gt 0 ]; do
  case "$1" in
    --owner) OWNER="${2:-}"; shift 2 ;;
    --repo)  REPO_NAME="${2:-}"; shift 2 ;;
    --branch) BRANCH="${2:-}"; shift 2 ;;
    --token) TOKEN="${2:-}"; shift 2 ;;
    -h|--help) sed -n '2,9p' "$0"; exit 0 ;;
    *) echo "Unknown option: $1" >&2; exit 1 ;;
  esac
done

SRC_DIR="$(cd "$(dirname "$0")" && pwd)"

if [ -z "$OWNER" ] || [ -z "$REPO_NAME" ] || [ -z "$TOKEN" ]; then
  echo "Usage: ./publish.sh --owner YOUR_GITHUB_USER --repo YOUR_REPO_NAME --token ghp_xxx" >&2
  echo "" >&2
  echo "The token is only needed if this script should create the repository for you." >&2
  echo "If the repository already exists, you can push by hand without a token." >&2
  exit 1
fi

command -v git >/dev/null  || { echo "git is required" >&2; exit 1; }
command -v curl >/dev/null || { echo "curl is required" >&2; exit 1; }

API="https://api.github.com"
AUTH_HEADER="Authorization: Bearer $TOKEN"
API_VERSION="X-GitHub-Api-Version: 2022-11-28"

echo "==> Checking repository $OWNER/$REPO_NAME"
STATUS="$(curl -sS -o /dev/null -w '%{http_code}' -H "$AUTH_HEADER" -H "$API_VERSION" "$API/repos/$OWNER/$REPO_NAME")"

if [ "$STATUS" = "404" ]; then
  echo "==> Creating repository"
  curl -sS -X POST -H "$AUTH_HEADER" -H "$API_VERSION" -H "Content-Type: application/json" \
    "$API/user/repos" \
    -d "{\"name\":\"$REPO_NAME\",\"description\":\"My personal index of useful things\",\"private\":false,\"auto_init\":false}" \
    >/dev/null
else
  echo "==> Repository already exists, continuing"
fi

cd "$SRC_DIR"

if [ ! -d ".git" ]; then
  echo "==> Initialising git repository"
  git init -q
fi

git add -A
if git diff --cached --quiet; then
  echo "==> Nothing to commit, keeping the existing commit"
else
  git -c user.name="${GIT_AUTHOR_NAME:-GitHub Pages}" -c user.email="${GIT_AUTHOR_EMAIL:-pages@users.noreply.github.com}" commit -q -m "Update site content"
fi

git branch -M "$BRANCH"
git remote remove origin 2>/dev/null || true
git remote add origin "https://github.com/$OWNER/$REPO_NAME.git"

BASIC="$(printf '%s' "x-access-token:$TOKEN" | base64 | tr -d '\n')"
echo "==> Pushing to $BRANCH"
git -c credential.helper= -c "http.extraheader=AUTHORIZATION: basic $BASIC" push -q -u origin "$BRANCH"

echo "==> Enabling GitHub Pages"
PAGES_STATUS="$(curl -sS -o /dev/null -w '%{http_code}' -H "$AUTH_HEADER" -H "$API_VERSION" "$API/repos/$OWNER/$REPO_NAME/pages")"
if [ "$PAGES_STATUS" = "404" ]; then
  curl -sS -X POST -H "$AUTH_HEADER" -H "$API_VERSION" -H "Content-Type: application/json" \
    "$API/repos/$OWNER/$REPO_NAME/pages" \
    -d "{\"source\":{\"branch\":\"$BRANCH\",\"path\":\"/\"}}" >/dev/null
  echo "    Pages site requested."
elif [ "$PAGES_STATUS" = "409" ]; then
  echo "    Pages already configured for this repository."
else
  curl -sS -X PUT -H "$AUTH_HEADER" -H "$API_VERSION" -H "Content-Type: application/json" \
    "$API/repos/$OWNER/$REPO_NAME/pages" \
    -d "{\"source\":{\"branch\":\"$BRANCH\",\"path\":\"/\"}}" >/dev/null
  echo "    Pages source updated."
fi

echo ""
echo "Done. Your site will be live at:"
echo "  https://$OWNER.github.io/$REPO_NAME/"
echo ""
echo "The first build takes one to two minutes."
