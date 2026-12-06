---
description: Commit, deploy regler (hvis ændret) og push siden
---

1. Kør `git status --short` og `git diff --stat`, og læs ændringerne igennem.
2. Skriv en kort dansk commit-besked (første linje under ca. 60 tegn, evt. kort forklaring), uden lange tankestreger. Afslut med den attributionslinje, som sessionen kræver.
3. Kør `./deploy.sh "<besked>"`. Scriptet committer, deployer kun reglerne, hvis `firestore.rules` er ændret, og pusher til `main`.
4. Rapportér kort: commit-hash, om reglerne blev deployet, og at siden bygges om af GitHub Pages om et øjeblik.

Hvis scriptet fejler, så stop og vis fejlen. Prøv ikke at omgå den.
