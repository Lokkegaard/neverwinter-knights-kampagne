#!/bin/bash
# Kør alle tests. Adgangstesten kræver Java (brew install openjdk) og "npm install" i tests/ første gang.
set -euo pipefail
cd "$(dirname "$0")"
node --test tests/logik.test.mjs
[ -d /opt/homebrew/opt/openjdk/bin ] && export PATH="/opt/homebrew/opt/openjdk/bin:$PATH"
[ -d tests/node_modules ] || (cd tests && npm install)
tests/node_modules/.bin/firebase emulators:exec --only firestore --project demo-test "node --test tests/adgang.test.mjs"
