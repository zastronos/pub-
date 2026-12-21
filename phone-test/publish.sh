#!/bin/sh
# Replaces the gh-pages branch with the built page. That branch only ever holds built files.
set -e
repo=$(git remote get-url origin)
out=$(mktemp -d)
cp -R public/. "$out"
touch "$out/.nojekyll"
cd "$out"
git init -q -b gh-pages
git add -A
git commit -q -m "${MESSAGE:-Publish the iPhone test page}"
git push -q -f "$repo" gh-pages
rm -rf "$out"
