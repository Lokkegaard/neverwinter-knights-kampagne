---
description: Skriv journaludkast og opdatér tråde og loot efter en spilaften
argument-hint: [evt. ting, der skete, som ikke blev noteret]
---

Saml op på spilaftenen i "Neverwinter Knights". Henriks tilføjelser: `$ARGUMENTS`

## 1. Hent data
Som i `.claude/commands/forbered-session.md`, afsnit 1. Det vigtigste er `dm/log` (`entries: [{t, created, auto}]`), det aktive eventyr med `done`, `journal`, `threads` og `loot`.

Er `dm/log` tom, og har Henrik ikke skrevet noget, så spørg ham, hvad der skete. Opdigt aldrig begivenheder. Er noget uklart (hvem gjorde hvad, hvordan en kamp endte), så spørg i få, konkrete spørgsmål, før du skriver.

## 2. Journaludkast
Dagbog i datid med "jeg" og "vi", uden at sige hvilken karakter der skriver. Kun det, karaktererne har oplevet: ingen DM-viden, ingen skjulte væsener, intet fra private beskeder, ingen monster-tal.

Gem som udkast, aldrig udgivet:

```js
// Nyt indlæg:
await F.addDoc(F.collection(db,"journal"),{sort:N,title:"...",status:"I gang",body:["afsnit","afsnit"],published:false,draft:true});
// Fortsættelse af et indlæg, der findes (tilføjes til det, når Henrik trykker Udgiv):
await F.addDoc(F.collection(db,"journal"),{sort:N,title:"Fortsættelse: ...",status:"I gang",body:["..."],published:false,draft:true,target:"<id>"});
```

Nye åbne tråde gemmes på samme måde: `threads` med `{text, published:false, draft:true}`.

## 3. Foreslå resten, og vent på ja
Vis Henrik en kort liste med forslag til: tråde, der kan lukkes, loot, der skal tilføjes, fordeles eller markeres solgt/brugt, HP og forbrug på sheets og status på journalindlæg. Udfør først efter hans ja. Skriv aldrig DM-viden i loot-noter (spillerne kan se dem).

## 4. Ryd op
Når Henrik har godkendt, flyt hændelserne til arkivet:

```js
const log=await one("dm","log");
await F.setDoc(F.doc(db,"dm","log_"+new Date().toISOString().slice(0,10)),log);
await F.setDoc(F.doc(db,"dm","log"),{entries:[]});
```

Mind Henrik om, at udkastene udgives med knappen "Udgiv" under Journal og Åbne tråde.
