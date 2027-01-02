# Neverwinter Knights: Fejder & Feylys, logbog

Logbogshjemmeside til Henriks D&D-kampagne (Henrik er DM). Spillerne er Dorrin (Paladin 3), Rosilys Morningdew og Saelos.
Siden: https://neverwinterknights.dk/ (domæne hos Simply.com, DNS peger på GitHub Pages; `CNAME` i repoet)

## Stak
- Én fil: `index.html` (HTML, CSS og JS i ét, ES-moduler). Ingen build. Datafilerne ved siden af er `data/monstre.json` (hentes under Kamp), `data/spells.json` og `data/regler.json` (magiske genstande og regelordbog; hentes, når der slås op), alle fra SRD 5.2.1, CC-BY-4.0; kreditteringen i encounter-byggeren og spell-opslaget skal blive stående. Kun SRD-indhold må ligge i repoet.
- 3D-terninger: `lib/dice-box-threejs.js` (MIT, v0.0.12, licensen ligger ved siden af), hentes ved første slag. Siden slår selv; `terningNotation` får terningerne til at lande på tallene. Brug ikke bibliotekets returværdier (forkerte for d4). d100 vises ikke i 3D.
- Fysiske terninger: fluebenet "Jeg slår selv terningerne" (øverst, pr. enhed, `localStorage.fysisk`). Nye slag skal gå gennem `slaaD20`/`slaaUdtryk`, så tallet kan tastes ind.
- Hosting: GitHub Pages fra `main`, repo `Lokkegaard/neverwinter-knights-kampagne`. Push til `main` deployer.
- Backend: Firebase-projekt `neverwinter-knights` (Spark-plan, gratis). Auth (e-mail/kodeord) og Cloud Firestore.
- Firebase-webconfig står i `index.html`. Den er offentlig af design. Sikkerheden ligger i `firestore.rules`.
- Deploy af regler: `firebase deploy --only firestore:rules`. Siden: `git push`.

- Billeder til designet ligger i `img/` (banner af kroen, pergament, læder, egetræ, segl, hjørneornament og portrætter, lavet med Gemini, under ca. 120 KB hver). `design/` er arbejdsmappe og ligger i `.gitignore`.
- Grafik: så vidt muligt skal alle designelementer (rammer, ornamenter, ikoner, knapper, portrætter) være lavet af Gemini og ligge som billeder i `img/`. CSS/SVG bruges kun til layout og det, der skal animeres.
- Portrætter: læg et kvadratisk billede i `img/` og tilføj det i `PORTRAETTER` i `index.html`. Helte uden billede får forbogstavet i rammen. Indtil videre Dorrin (visir lukket, udseendet er ikke beskrevet) og Rosilys (beskåret fra hendes sheet-app).

Siden opdaterer sig selv efter et deploy (`tjekVersion`, hvert minut og når fanen åbnes igen). Den venter, mens noget er i gang (`optaget`): dialog, byg helt, ret sheet, uafsendt tekst, valgt spell. Nye skjulte tilstande, der ikke må tabes, tilføjes i `optaget`.

## Regelsæt
Siden går efter D&D 5.5E (2024-reglerne). Hvile, ressourcer og hurtigreference er omlagt. Det gælder også level up-guiden. Gruppen spiller efter Player's Handbook 2024; kontrollér regler mod den, men læg kun SRD-tekst i repoet.

## Menu (hold den enkel)
- Henriks krav: siden skal holdes så simpel som muligt, og en kamp skal kunne gennemføres så let som muligt. Sjældent brugte knapper foldes væk; tilføj hellere intet end en knap mere.
- Kamp: kortet viser kun Målebånd, Spell og "Visning ▾". DM trykker på en brik og giver skade lige under kortet (`valgtHtml`). Under en kamp er "Tilføj og indstillinger" foldet.
- Spillerens Kamp-side viser hele sheetet under kortet i D&D Beyond-stil (`sheetView(d,true)`, bindes med `bindSheet`). Sheet-bindinger tegner om med `tegnIgen()`, ikke `render()`, så kortet ikke genindlæses.
- Spell-menuen på kampkortet viser kun heltens cantrips og forberedte/altid kendte spells (`kanSpells`). De almene effekter har kun DM, til monstre og uden afsender.
- `sd.haand {h,a}` er det, helten holder (vælges over angrebene). `// <udstyr-logic>` retter skaden: Versatile, anden hånd uden modifier, Dueling, og Great Weapon Fighting kun med to hænder. `sd.rustning` ("" = `sd.ac` fra sheetet, "ingen" eller en rustning) regner AC ud i `acBase` med skjold i anden hånd og Defense.
- `sd.acsp` er AC-spells, der virker på helten (`ACSPELLS`). Sættes selv ved kast på kampkortet (for en anden helt via `effekter.acsp`, som DM's side skriver) og fra spell-opslaget; Shield falder ved ny runde, alle ved lang hvile.
- Skade registreres selv: efter et skadesslag vælger spilleren målet (`rolls.maal`), og DM's side trækker det fra (`skadeFraSlag`); DM vælger helten efter monstrets slag. Alt går i `T.log` med Fortryd. Område-spells går gennem DM's liste over de ramte. Efter et kast får spilleren knappen "Slå XdY" (`slaaSpell`), og tallet udfyldes selv i DM's liste (`trRamtSlag`).
- DM: Spilbord (Bordet, Kamp; her kører scener, vises kort og handouts for spillerne, og advarsler står øverst), Eventyr (Historiekort, Bibliotek: import og valg af eventyr), Historien, Gruppen (Sheets med level up, Spillere med én adgangs-dropdown pr. konto), Skatte, Noter, Beskeder.
- Spillere: Historien, Min helt, Skatte, Noter, Beskeder, Kamp.
- Sheetet har fanerne Kamp, Færdigheder, Magi og Udstyr (`arkHtml`). Portræt, AC, HP, tilstande og fordel/ulempe står over fanerne.
- Hver DM-side har en foldet vejledning nederst ("? Sådan gør du her", `HJAELP`). Ændres en funktion, så ret teksten.
- Nye funktioner lægges ind i en eksisterende side, ikke i en ny fane. Formularer foldes bag en "+"-knap (`fold()`).
- Noter: "Kun mig" gemmes i `diaries`, alt andet i `notes`. Flyttes en note fra "Kun mig" til delt, skal spilleren bekræfte.

- "Vis som spiller" (DM's menu, `?som={helt}`): siden kører med spillerens rolle og forespørgsler, og alle skrivninger er slået fra (`skriv()`). Nye skrivninger skal bruge `setDoc`/`addDoc`/`updateDoc`/`deleteDoc`/`runTransaction`-omslagene, ikke `fs*` direkte.

## Regler for indhold (vigtigt)
- Al tekst på dansk, med korrekte æ, ø, å. Ingen lange tankestreger (em dashes).
- Journalindlæg skrives som dagbog i datid med "jeg" og "vi", uden at sige hvilken karakter der skriver.
- Spillere må ALDRIG se: planlagte eventyr, DM-viden, genstande med owner `ikke-hentet` eller `solgt`, andre spilleres sheets/noter/beskeder, ting markeret skjult.
- DM må ikke kunne se spillernes private noter på siden (`diaries`). Giv aldrig `isDm()` adgang til dem.
- DM-viden lægges i journalindlæg med `published:false` (titel starter med "DM:").
- Skrift: IM Fell English og MedievalSharp. Pergament-tema.
- Brugeren ønsker korte, direkte svar.

## Datamodel (Firestore)
- `users/{uid}`: `{role: pending|player|dm, character: ''|dorin|rosilys|saelos, email}`. Nye brugere oprettes selv som `pending`. DM tildeler rolle og karakter under Gruppen, Spillere. Karakter-nøglen `dorin` vises som "Dorrin".
- `journal`: `{sort, title, status: Afsluttet|I gang|Planlagt, body: string[], published, draft?, target?}`. `draft:true` får knappen Udgiv (med `target` føjes teksten til det indlæg).
- `threads`: `{text}` (åbne tråde). Kun DM kan se og rette dem.
- `aften/next`: `{dato, tid, sted}` (DM sætter den på Spilbordet; vises øverst, til datoen er passeret). `aften/{helt}`: `{svar: ja|nej, dato}`, spillerens svar, synligt for alle medlemmer.
- `rolls/{id}`: `{who, label, total, text, nat, created}`, gruppens terningslag fra sheetet. DM's slag på Spilbordet deles ikke. Et slag med label `Initiativ` overføres af DM's side til trackeren (`initFraSlag`; spillerne har også knappen under Kamp).
- Kampkort (under Kamp): `tokens/{id}` `{name, kind, char, size, dead, x, y}` (kun synlige brikker; id er heltenøglen eller trackerens væsen-id), `dm/mapskjult` `{t}` (skjulte brikker), `dm/map` `{on, cols, ratio, iid}` + `dm/mapimg` (DM's opsætning) og `live/map` + `live/mapimg` (det spillerne ser; kun udfyldt, når kortet er vist). Spillere må kun ændre `x`,`y` på egen brik. Brikkerne følger trackeren (`kortSync` fra `trSave`). Et nyt kortbillede måles for tern (`// <gitter-logic>`); findes de, sættes `cols`, de tegnede tern males over (`fjernGitter`), og billedet fyldes ud i kanten til hele felter. Tern vises kun, når enheden har slået dem til med knappen Tern (`localStorage.kortTern`).
- 3D-spillepladen: `lib/kort3d.js` (egen kode; Three.js 0.170 hentes fra jsDelivr via import map). 3D er standard, "Fladt kort" huskes i `localStorage.kort3d`, og kan enheden ikke vise 3D, bruges det flade kort. Modellen ligger som JSON-tekst `m3d` i `adventureImgs`, og følger med til `dm/mapimg` og `live/mapimg` (`ud` er udsnittet, når kortet er fyldt ud til hele felter). Importeres under Eventyr, Bibliotek (`{modeller:[{slug,key,model}]}`). Modellerne bygger på andres kort og ligger kun i `eventyr/3d/` (`byg.py` laver dem), aldrig i repoet.
- Målebånd og rækkevidde (`// <maal-logic>`): begge dele er lokale og gemmes ikke. Rækkevidden vises omkring den valgte brik; bevægelse bruger heltens `sd.speed`, monstre 6 felter.
- Afstande på kampkortet vises i ft. (1 felt = 5 ft.). Efter et kast får DM de ramte i trackeren (`ramtHtml`) og kan give skade eller halv skade til alle. Kaster en spiller, sendes `spell`, `tern`, `save` og `ramt` (kun id'er på synlige brikker) med i `effekter/{uid}`; DM's egne ramte deles aldrig. En koncentrations-spell sætter Koncentration på afsenderen i trackeren (`konc` = heltenøglen), og spilleren kan notere slot og koncentration på sit sheet (`// <slot-logic>`). `deploy.sh` sætter `?v=` på modulerne i `lib/`.
- Spell-animationer: knappen Spell på kampkortet (`lib/effekter.js`, `// <effekt-logic>`). Første tryk viser de felter, der rammes; Kast eller samme felt igen affyrer. Hver bruger skriver sin seneste i `effekter/{uid}` `{type, fra?, til, r, t}`; alle medlemmer kan læse. Ingen navne, og en skjult afsender udelades (`fra`).
- "Send til kamp" lægger også scenens kort (ikke DM-kort) klar, hvis der ikke er en kamp i gang. Et monster med `ven:true` er allieret (gul brik, ingen XP).
- Brikkerne i 3D er malede figurer (`img/figurer/{type}.webp`, lavet med Gemini, fritlagt, soklen 200 px bred i alle) der altid vender mod kameraet; holdfarve (guld/rød) og markering tegnes ind under den malede sokkel (ingen 3D-sokkel, den ville sidde skævt). `figurType` (`lib/figurer.js`) vælger ud fra heltenøglen eller monsterets navn (engelsk eller dansk); ukendte monstre får `udyr`. Nye typer: et billede i `img/figurer/` og en linje i `NAVNE`.
- `dm/session` `{aktiv, start, trin, besked}`: spilaftenen på Spilbordet (i gang med opsamling, eller afslutning). Gruppen går efter milepæle, ikke XP: ved afslutningen gives level up. XP bruges kun til at vurdere en kamps sværhed. Kampkortet skjules for spillerne, når kampen afsluttes.
- `bog/valg` `{json}`: subclasses, baggrunde, Aasimar, feats, Fighting Styles og spells fra PHB med korte forklaringer i egne ord (`brugPhb` i heltebyggeren). Læses af gruppen, skrives af DM. Spells har `eff` (tal til kampkortet) og `u` (opskalering). Kilden er `regler/phb-valg.py` (regler/ er uden for git; læg aldrig PHB-indhold i repoet).
- `lore`: `{type: npc|sted, name, text, published}`, "NPC'er og steder" under Historien. Alt i et vist opslag kan spillerne læse, så læg ikke DM-viden i `text`.
- `loot`: `{owner: dorin|rosilys|saelos|faelles|ufordelt|ikke-hentet|solgt, item, qty, source, note}`. Skjulte genstande ligger hos `ikke-hentet` (vises som "Skjult / ikke hentet"). Det gamle felt `hidden` bruges ikke mere, og reglerne afviser `hidden:true`.
- `brug/{id}` `{loot, who, created}`: en drukket Potion of healing (på sheetet). Spillere må oprette for egen helt og kun for potions, de må se (egne, fælles, ufordelt). DM's side trækker 1 fra `loot.qty` og sletter posten (`watchBrug`).
- `purse/{faelles|dorin|rosilys|saelos}`: `{pp, gp, ep, sp, cp}`, pungen øverst under Skatte. Spillere ser og ændrer fælleskassen og egen pung; kun DM kan dele fælleskassen ud.
- `notes`: `{author, about, body, visibility: private|shared|all, sharedWith[], created}`.
- Skjult ekstra helt: `users/{uid}.ekstra: true` (DM sætter fluebenet under Spillere) giver spilleren `characters/ekstra_{uid}`, som kun spilleren og DM kan se. Kun på sheet-siden; slag deles ikke, og den er ikke med i tracker, loot, pung eller tilmelding. Nævn aldrig dens navn i kode eller delte data.
- `characters/{char}`: `{bio, sd: {...sheet-data...}, qs: [{t, a}]}`. `sd` er det levende character sheet (stats, saves, skills, angreb, udstyr, spells, slots, HP). `qs` er spørgsmål fra DM, som spilleren får ved login. `sd.hdbrugt` er brugte Hit Dice (Kort hvile og Lang hvile på sheetet). `sd.res` er klasseressourcer som tekst, én pr. linje: `navn | total | brugt | lang|kort|kort1` (kort1: ét brug igen ved kort hvile; selv: fyldes aldrig automatisk), evt. `| note` (fx Portent-slag). `sd.tid[]` `{n,r}` er effekter med runder tilbage og `sd.condr[]` runder på egne tilstande; "Næste runde" tæller begge ned; er der en kamp i gang i trackeren, sker det selv på spillerens eget sheet (`sd.runde` er sidst talte runde). `sd.cond[]` er spillerens egne tilstande; sheetet viser dem sammen med trackerens (`live/current`) og giver selv fordel, ulempe eller automatisk fejl på d20-slag. `sd.udm` (0-6) og `sd.insp` er Udmattelse og Heroic Inspiration. `sd.mestring` (`Våben | egenskab` pr. linje), `sd.feats` (ét pr. linje), `sd.prep[]` (forberedte spells) og `sd.ds{s,f}` (dødssaves, nulstilles når HP er over 0). `sd.actemp` er midlertidig AC-bonus (nulstilles ved lang hvile). `levelup: true` sættes af DM i Gruppen og giver spilleren level up-guiden på sheetet (D&D 5.5E, ikke multiclass).
- Heltebyggeren (`// <byg-logic>` og guiden nederst i `index.html`): "Byg helten forfra (5.5E)" på sheetet. Kun SRD; andet skrives under "Anden" eller "Ret sheet". Valgene huskes i `localStorage.byg_{helt}`, og sheetet ændres først ved gem. Et sheet, der ikke selv er bygget (`sd.bygget`), gemmes i `characters/{char}.sdFoer` og kan hentes tilbage. `sd.ex[]` er Expertise.
- `diaries/{uid}/entries/{id}` (kun ejeren, heller ikke DM): `{title, about, body, created}`, noter markeret "Kun mig" i fanen Noter.
- `chats/{char}/messages/{id}` (DM og den spiller): `{from: dm|player, body, created, read}`, fanen Beskeder.
- `encounters/current` (kun DM): initiativtrackerens fulde tilstand (pr. væsen også `konc` = DC på ventende koncentrationssave, `stat` = statblok, `sidst` = DM's seneste slag, `condr` = runder tilbage på tilstande, tælles ned ved ny runde). `live/current`: den filtrerede version spillerne ser (ingen skjulte væsener, ingen monster-HP-tal).
- `adventures/{slug}` (kun DM): `{title, level, summary, source, scenes[{id, group, title, reads[{label,t}], dm, checks[{dc,t}], encounters[{name,tactics,monsters[{name,count,hp,ac,bonus,stat}]}], loot[{item,qty,note}], maps[]}], maps[{key,title,dm,th}], done{}, given{}}`. `adventureImgs/{slug}__{kortnøgle}` (kun DM): `{img}`.
- `dm/screen` (kun DM): `{notes}` (én fri tekst, DM's egne noter, "Mine noter" på Spilbordet; de gamle felter `scene`, `npcs`, `husk` samles i `notes` første gang), og `{adv, sceneId}`, hvor Spilbordet er nået til. `dm/plan`: `{updated, title, recap, sections:[{h,t}]}` (skrives af `/forbered-session`; `recap` kan vises for spillerne). `dm/log`: `{entries:[{t, created, auto}]}`, hændelser under spil til `/efter-session`.
- `dm/flow_{slug}` (kun DM): historiekortet `{title, adv, start, side[], nodes[{id,title,kind,text,warn,scene,extra,choices[{t,to,set,unset,if,ifnot}]}], path[]}`. DM klikker spillernes valg under Eventyr, Historiekort; hvert valg gemmes i `path` og i hændelsesloggen. Claude tegner kortet med `/forgreninger`. Kortets felt er DM's spilvisning: er punktet koblet til en scene, står oplæsning, checks, encounters, baggrund, fund og kort direkte på feltet (`advDele`, samme knapper som på Spilbordet). "Send til kamp" herfra går til trackeren. Spilbordet har knappen "▶ Spil historien". `dm/screen.flow` husker det valgte kort.
- Heltenes HP: sheetet (`sd.hpcur`) er sandheden. Trackeren og Spilbordet holder sig synkrone med det.
- `handouts/{id}` (kun DM): `{title, kind: kort|handout, th, text, hasImg, created}`. `handoutImgs/{id}` (kun DM): `{img}` (JPEG data-URL under ca. 850 KB). `live/show`: `{active, hid, title, kind, text, img, updated}`, det spillerne ser lige nu som overlay.

## Deploy (semiautomatisk)
`/deploy` eller `./deploy.sh "besked"` committer, deployer regler kun hvis `firestore.rules` er ændret, og pusher til `main`. Henrik har sagt ja til automatisk deploy: når en opgave er færdig og testet, så kør `/deploy` uden at spørge, og rapportér bagefter. Stop og spørg i stedet, hvis tests fejler, hvis `./deploy.sh` fejler, eller hvis en regelændring kunne give en spiller adgang til andres data.

## Tests
`./test.sh` kører `tests/logik.test.mjs` (blokkene `// <navn-logic>` i `index.html`) og `tests/adgang.test.mjs` (hvem må se og rette hvad, i Firebase-emulatoren). `./deploy.sh` kører dem selv. Ny samling eller regel: føj den til adgangstesten.

## Sikkerhedsregler (se firestore.rules)
Rollen læses via `get()` på `users/{uid}`. Spørgsmål mod databasen skal passe til reglerne (fx loot: `owner == myChar` eller `owner in ['faelles','ufordelt']`). Ændr aldrig regler, så en spiller kan læse andres data. Test med en rigtig spillerkonto. Nye (pending) konti må intet se, da alle kan oprette en konto: brug `member()` i reglerne, ikke bare `hasProfile()` eller `signedIn()`. Kun DM må opdatere loot.

## Mål
Siden bruges under sessioner. Bygget og i drift: "Vis for spillerne" (kort/handouts live), initiativtracker, DM-oversigt over gruppen, Spilbord, Historiekort, Eventyr, private spillernoter, beskeder mellem DM og spiller og level up. Kampkortet har gitter og brikker; tåge og sigtelinjer findes ikke (Owlbear Rodeo kan bruges til det). Billeder skal være under ca. 900 KB (gemmes som data-URL i Firestore). Firebase Storage kræver betalt plan, så undgå det.

### Eventyr: fra PDF til spilbart
Henrik uploader et færdigt eventyr (PDF og kort, fx "The Road to Swordfall") til Claude, som gør det spilbart på siden:
1. Henrik kører `/importer-eventyr <mappe>`. Claude læser PDF'en og kortene og skriver `eventyr/<slug>/eventyr.json` (dansk tekst, scener, oplæsning, checks, encounters med HP/AC, fund) og kopierer kortene dertil. Skemaet står i `.claude/commands/importer-eventyr.md`.
2. Henrik vælger JSON og kortfilerne på én gang under Eventyr, Bibliotek, Importér eventyr. Kortene komprimeres i browseren.
3. Under spil: oplæsning og kort kan vises for spillerne, encounters sendes til trackeren, fund gives til gruppen, og scener kan afkrydses.
`eventyr/` ligger i `.gitignore`, fordi eventyr og kort er andres ophavsretsbeskyttede værker og repoet er offentligt. Læg dem aldrig i repoet.

## Kendt tilstand
- Spillerne er endnu ikke inviteret (siden skal være en overraskelse).
- Canva-sheets blev droppet. Sheets er nu levende i siden.
- Åbne spørgsmål til Dorrin ligger som `qs` i `characters/dorin`.
