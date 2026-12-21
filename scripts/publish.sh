#!/usr/bin/env bash
# Changes what GitHub Pages serves, which is whatever is on the gh-pages branch.
#
#   scripts/publish.sh dist .                  replaces the live app, and leaves previews alone
#   scripts/publish.sh dist preview/pr-3       adds or replaces one preview
#   scripts/publish.sh --remove preview/pr-3   removes one preview
set -euo pipefail

source=$1
folder=$2
if [[ ! $folder =~ ^(\.|preview/pr-[0-9]+)$ ]]; then
  echo "Can only publish to . or preview/pr-<number>, not $folder" >&2
  exit 1
fi

change_site() {
  local site
  site=$(mktemp -d)
  git clone -q --depth 1 --branch gh-pages "https://github.com/$GITHUB_REPOSITORY" "$site"

  if [[ $folder == . ]]; then
    # Everything at the top belongs to the live app, except the previews and Git itself.
    find "$site" -mindepth 1 -maxdepth 1 ! -name .git ! -name preview -exec rm -r {} +
  else
    rm -rf "${site:?}/$folder"
  fi
  if [[ $source != --remove ]]; then
    mkdir -p "$site/$folder"
    cp -R "$source/." "$site/$folder"
  fi
  # Stops GitHub from treating the built files as a Jekyll site.
  touch "$site/.nojekyll"

  git -C "$site" add -A
  git -C "$site" -c user.name=github-actions \
    -c user.email=github-actions@users.noreply.github.com \
    commit -q --allow-empty -m "Update $folder from $GITHUB_SHA"
  git -C "$site" push -q origin gh-pages
}

gh auth setup-git
# A push is refused if another one got in since the clone, so start again from the newest copy.
for attempt in 1 2 3 4 5; do
  # In a subshell of its own, because `if change_site` would carry on past a failed step.
  set +e
  (set -e; change_site)
  result=$?
  set -e
  if [[ $result == 0 ]]; then
    # A push made by a workflow does not start a Pages build by itself.
    gh api -X POST "repos/$GITHUB_REPOSITORY/pages/builds" --silent
    exit 0
  fi
  echo "Try $attempt did not work"
  sleep $((attempt * 3))
done
exit 1
