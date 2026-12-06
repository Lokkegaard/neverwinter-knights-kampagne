# Opsætning i Claude Code

1. Installer Node, git og Firebase CLI: `npm install -g firebase-tools` og kør `firebase login`.
2. Klon repoet og læg disse filer i det:
   ```
   cd "/Users/henriklokkegaard/Desktop/36 Free 5e Adventures"
   git clone https://github.com/Lokkegaard/neverwinter-knights-kampagne.git
   cp neverwinter-knights-logbog/{CLAUDE.md,README.md,firebase.json,.firebaserc,.gitignore,firestore.rules} neverwinter-knights-kampagne/
   cd neverwinter-knights-kampagne
   ```
   `index.html` i repoet er allerede den nyeste.
3. Start Claude Code i mappen: `claude`.
4. Test lokalt: `python3 -m http.server 8000`, og åbn http://localhost:8000. Tilføj `localhost` som godkendt domæne i Firebase > Authentication > Settings, hvis login ikke virker lokalt (det er normalt allerede der).
5. Deploy: `git add -A && git commit -m "..." && git push` for siden, og `firebase deploy --only firestore:rules` for regler.

Slet derefter mappen `neverwinter-knights-logbog` (den var kun en pakke).
