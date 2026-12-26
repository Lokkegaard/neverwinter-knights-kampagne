#!/bin/bash
# Commit, deploy regler (kun hvis de er ændret) og push i ét hug.
# Brug: ./deploy.sh "Commit-besked"   (beskeden er kun nødvendig, hvis der er ucommittede ændringer)
set -euo pipefail
cd "$(dirname "$0")"

git fetch -q origin main

# Tests før alt andet: regnestykkerne altid, adgangen når reglerne er ændret
node --test tests/logik.test.mjs >/dev/null || { echo "Logiktests fejler: kør ./test.sh"; exit 1; }
if ! git diff --quiet origin/main -- firestore.rules; then ./test.sh || { echo "Adgangstests fejler: intet er deployet."; exit 1; }; fi

# Nyt versionsnummer på modulerne i lib/, så en browser aldrig blander ny side med gammel kode fra cachen
V=$(sed 's/?v=[0-9a-f]*//g' lib/kort3d.js lib/figurer.js lib/effekter.js | shasum | cut -c1-8)
sed -i '' -E "s#(\./(lib/)?(kort3d|effekter|figurer)\.js)(\?v=[0-9a-f]*)?\"#\1?v=$V\"#g" index.html lib/kort3d.js

if [ -n "$(git status --porcelain)" ]; then
  [ -n "${1:-}" ] || { echo "Der er ucommittede ændringer. Brug: ./deploy.sh \"Commit-besked\""; exit 1; }
  echo "Committer:"; git status --short
  git add -A
  git commit -q -m "$1"
fi

if [ -z "$(git log origin/main..HEAD --oneline)" ]; then
  echo "Intet nyt at deploye."; exit 0
fi

# Regler skal ud før siden, så ny kode aldrig rammer gamle regler
if ! git diff --quiet origin/main HEAD -- firestore.rules; then
  echo "firestore.rules er ændret: deployer regler ..."
  if command -v firebase >/dev/null; then firebase deploy --only firestore:rules --non-interactive
  else npx --yes firebase-tools deploy --only firestore:rules --non-interactive; fi
else
  echo "Reglerne er uændrede: springer regel-deploy over."
fi

git push origin main
echo "Færdig: $(git log -1 --oneline)"
