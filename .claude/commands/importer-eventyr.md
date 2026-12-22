---
description: Gør et PDF-eventyr (med kort) klar til import i fanen Eventyr
argument-hint: <sti til mappen med eventyr-PDF og kort>
---

Mappen er `$ARGUMENTS`. Gør eventyret klar, så Henrik kan importere det under Eventyr, Bibliotek på siden.

## Trin

1. Find PDF'en og kortfilerne i mappen. Læs hele PDF'en (brug `pages`, højst 20 sider ad gangen) og se på kortene.
2. Opret `eventyr/<slug>/` i projektet (mappen er i `.gitignore`, fordi eventyrerne er andres ophavsretsbeskyttede værker og ikke må ligge i det offentlige repo). Kopiér kortfilerne dertil.
3. Skriv `eventyr/<slug>/eventyr.json` efter skemaet nedenfor.
4. Valider JSON med `python3 -c "import json;json.load(open('eventyr/<slug>/eventyr.json'))"`.
5. Sig til Henrik, at han skal vælge `eventyr.json` og alle kortfilerne på én gang under Eventyr, Bibliotek, Importér eventyr. Importér ikke selv i den rigtige database, medmindre han beder om det.

## Regler for indholdet

- Al tekst på dansk med korrekte æ, ø, å og uden lange tankestreger. Oversæt oplæsningstekster og DM-tekst. Behold engelske spilbegreber (fx Wisdom (Perception), Thieves' Tools, bonus action) og monsternavne, som resten af siden gør.
- Oversæt, så det er let at bruge ved bordet: korte afsnit, det vigtigste først. Opfind ikke noget, som ikke står i eventyret. Skriv `(tjek bogen)`, hvis noget er uklart.
- Oplæsningstekster ("boxed text") kommer i `reads`, så DM kan vise dem for spillerne. DM-viden (hemmeligheder, taktik, fælder, DC'er) kommer i `dm` og `checks`, aldrig i `reads`.
- Én scene pr. dag, lokation eller nummereret område. Gruppér med `group` (fx "Dag 1", "Kroen", "Afslutning"). Start med en scene om baggrund og hooks, og slut med efterspil.
- Monstre: tag HP, AC og angreb fra eventyret. Står kun navnet, så brug SRD 5.1-værdierne (gennemsnits-HP). `bonus` er Dexterity-modifier til initiativ. `stat` er en kort linje med angreb og særtræk. `xp` er væsenets XP (SRD 5.2), så sværheden kan beregnes under Kamp.
- Kort, hvor numrene er tegnet på (som "Numbered"), får `"dm": true`, så de ikke kan vises for spillerne. Versionen uden numre er til spillerne.
- Fund står i `loot` i den scene, hvor de findes, med betingelsen i `note` (fx "Investigation DC 18").
- Billeder komprimeres automatisk ved import (under ca. 850 KB). Eventyret skal være under ca. 900 KB som tekst.

## Skema

```json
{
  "slug": "the-road-to-swordfall",
  "title": "The Road to Swordfall",
  "level": "Level 2, fire helte",
  "summary": "Én eller to sætninger om eventyret",
  "source": "Forfatter og udgiver",
  "maps": [
    {"key": "bro", "title": "Broen", "file": "River Crossing.jpg", "dm": false}
  ],
  "scenes": [
    {
      "id": "dag2-broen",
      "group": "Dag 2",
      "title": "Broen over floden",
      "reads": [{"label": "Ved ankomsten", "t": "Oplæsningstekst ..."}],
      "dm": "DM-tekst. Tomme linjer giver nye afsnit.",
      "checks": [{"dc": 10, "t": "Wisdom (Medicine): stabiliserer de tre ofre"}],
      "encounters": [
        {
          "name": "Goblins og hobgoblin",
          "tactics": "Hvordan de kæmper og flygter",
          "monsters": [
            {"name": "Goblin", "count": 5, "hp": 7, "ac": 15, "bonus": 2, "stat": "Scimitar +4 (1d6+2), shortbow +4. Nimble Escape."}
          ]
        }
      ],
      "loot": [{"item": "Guld", "qty": "10 gp pr. helt", "note": "Hvis familien reddes"}],
      "maps": ["bro"]
    }
  ]
}
```

Alle felter i en scene undtagen `id` og `title` er valgfrie. `id` skal være unikt og bestå af små bogstaver, tal og bindestreg.
