// Hvilken malet figur en brik får. Billederne ligger i img/figurer/{type}.webp (malet med Gemini,
// fritlagt, soklen er 200 px bred i alle, så størrelserne passer sammen).
const NAVNE=[
  [/bozek/,"bozek"],
  [/goblin boss/,"goblinboss"],[/hobgoblin/,"hobgoblin"],[/bugbear/,"bugbear"],[/goblin/,"goblin"],
  [/dire wolf/,"direwolf"],[/wolf|ulv/,"ulv"],[/swarm|sværm/,"svaerm"],[/rat/,"rotte"],
  [/priest/,"fiskepraest"],[/sahuagin/,"sahuagin"],[/merrow/,"merrow"],[/giant shark/,"storhaj"],[/shark|haj/,"haj"],
  [/fanatic/,"fanatiker"],[/cultist|kultist/,"kultist"],[/ghost|spøgelse/,"spoegelse"],[/frozen|frossen/,"frossen"],[/snowman|snemand/,"snemand"],
  [/otyugh/,"otyugh"],[/pudding|ooze/,"budding"],[/chuul|krabbe/,"chuul"],
  [/noble/,"adelig"],[/scout/,"spejder"],[/commoner/,"borger"]
];
export function figurType(navn="",kind,char=""){
  if(kind==="pc"&&char) return char==="dorin"||char==="rosilys"?char:"helt";
  const n=navn.toLowerCase();
  return NAVNE.find(([r])=>r.test(n))?.[1]||"udyr";
}
