// Regnestykkerne i index.html (blokkene mellem // <navn-logic> og // </navn-logic>). Kør: node --test tests/logik.test.mjs
import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
const blok=(navn,ud)=>{ const a=html.indexOf(`// <${navn}-logic>`), b=html.indexOf(`// </${navn}-logic>`); assert.ok(a>0&&b>a,"mangler blokken "+navn); return new Function(html.slice(a,b)+`\nreturn {${ud}};`)(); };
const json=f=>JSON.parse(fs.readFileSync(new URL("../data/"+f,import.meta.url),"utf8"));

test("scriptet i siden har gyldig syntaks",async()=>{
  const kode=html.split('<script type="module">')[1].split("</script>")[0].replace(/^\s*import[^\n]*$/gm,"");
  const AsyncFunction=(async()=>{}).constructor; assert.doesNotThrow(()=>new AsyncFunction(kode));
});
test("tilstande giver fordel, ulempe og automatisk fejl",()=>{
  const {tilstandEffekt:e}=blok("dice","tilstandEffekt");
  assert.equal(e(["Forgiftet"],"angreb","").mode,"dis"); assert.equal(e(["Forgiftet"],"save:con","").mode,"");
  assert.equal(e(["Forgiftet"],"angreb","adv").mode,""); assert.deepEqual(e(["Lammet"],"save:dex","").fejl,["Lammet"]);
});
test("initiativslag til trackeren",()=>{
  const {trInitSlag}=blok("tracker","trInitSlag"), r=(who,total,created)=>({who,total,created,label:"Initiativ"}), nu=1e7;
  assert.deepEqual(trInitSlag({},[r("dorin",5,nu-10),r("dorin",17,nu-5),r("DM",3,nu)],nu,["dorin"]).map(x=>x.total),[17]);
  assert.deepEqual(trInitSlag({initBrugt:{dorin:nu}},[r("dorin",17,nu-5)],nu,["dorin"]),[]);
});
test("sværhed efter XP-budget",()=>{
  const {trSvaerhed}=blok("tracker","trSvaerhed"), m=xp=>({kind:"monster",name:"x",xp});
  assert.equal(trSvaerhed([m(400)],[3,3,3]).ord,"Lav"); assert.equal(trSvaerhed([m(600)],[3,3,3]).ord,"Moderat"); assert.equal(trSvaerhed([m(1100)],[3,3,3]).ord,"Høj");
});
test("potions",()=>{
  const {potionTerning,restAntal}=blok("potion","potionTerning,restAntal");
  assert.equal(potionTerning("Potions of Greater Healing"),"4d4+4"); assert.equal(restAntal({id:"a",qty:"6"},[{loot:"a"}]),5);
});
test("opslag i de frie regler",()=>{
  const {findOpslag}=blok("opslag","findOpslag"), R=json("regler.json"), L=[...json("spells.json"),...R.ting,...R.regler], n=q=>findOpslag(L,q)?.n;
  assert.equal(n("Tasha's Hideous Laughter"),"Hideous Laughter"); assert.equal(n("Relmars +1 Longsword"),"Weapon, +1, +2, or +3");
  assert.equal(n("Potion of healing"),"Potions of Healing"); assert.equal(n("Prone"),"Prone [Condition]"); assert.equal(n("Kæmpe perle"),undefined);
});
test("Ret sheet gemmer kun ændrede felter",()=>{
  const {aendredeFelter}=blok("sheet","aendredeFelter"), foer={name:"D",hpcur:21,ab:{str:16},sv:["wis"]};
  assert.deepEqual(aendredeFelter(foer,{...foer}),{});
  assert.deepEqual(aendredeFelter(foer,{...foer,name:"Dorrin",ab:{str:18}}),{name:"Dorrin",ab:{str:18}});
});
test("3D-terningerne får de samme tal som slaget",()=>{
  const {terningNotation,rollExpr,rollAdv,d20Slag}=blok("dice","terningNotation,rollExpr,rollAdv,d20Slag");
  assert.equal(terningNotation(d20Slag(5,"",0,()=>.8).text),"1d20@17");
  assert.equal(terningNotation("d20 4 | 17 (fordel) + 5"),"2d20@4,17");
  assert.equal(terningNotation(rollAdv("d20","adv",()=>.8).text),"1d20@17");
  assert.equal(terningNotation(rollExpr("2d6+1d8+3",()=>0).text),"2d6+1d8@1,1,1");
  assert.equal(terningNotation("1d100 [55]"),"");
  assert.equal(terningNotation("fejler automatisk (Lammet)"),"");
});
test("Fysiske terninger: siden lægger bonus til og ruller dem ikke igen",()=>{
  const {manuelSlag,terningNotation,d20Slag}=blok("dice","manuelSlag,udtrykLed,terningNotation,d20Slag");
  assert.deepEqual(manuelSlag("2d6+3",[7]),{total:10,nat:null,text:"2d6 = 7 + 3 · fysisk"});
  assert.equal(manuelSlag("1d20",[20]).nat,20);
  for(let v=1;v<=20;v++) assert.equal(d20Slag(0,"",0,()=>(v-.5)/20).nat,v);
  assert.equal(terningNotation("d20 17 + 5 · fysisk"),"");
});
