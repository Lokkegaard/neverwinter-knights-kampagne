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
test("trackerens tilstande tæller ned pr. runde og ikke dobbelt",()=>{
  const {trStep}=blok("tracker","trStep");
  const c={id:"a",seq:1,name:"Goblin",kind:"monster",hp:5,hpmax:5,init:10,cond:["Forgiftet","Liggende"],condr:[{n:"Forgiftet",r:2}]};
  const T={round:1,turnId:"a",cs:[c]};
  assert.deepEqual(trStep(T,1),[]); assert.equal(c.condr[0].r,1);
  trStep(T,-1); trStep(T,1); assert.equal(c.condr[0].r,1);
  assert.deepEqual(trStep(T,1),["Goblin: Forgiftet"]); assert.deepEqual(c.cond,["Liggende"]);
});
test("kortets tern findes og fyldes ud til hele felter",()=>{
  const {findGitter,gitterTilpas}=blok("gitter","findGitter,gitterTilpas"), w=600, h=400, L=new Float32Array(w*h).fill(180);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(x%40===10||y%40===10) L[y*w+x]=120;
  const t=gitterTilpas(findGitter(L,w,h),w,h);
  assert.ok(Math.abs(t.s-40)<.5); assert.equal(t.cols,16); assert.equal(t.rows,11); assert.ok(Math.abs(t.dx-30)<1.5);
  assert.equal(gitterTilpas(findGitter(new Float32Array(w*h).fill(180),w,h),w,h),null);
});
test("pung med platin og elektrum",()=>{
  const {brug,delPung}=blok("purse","brug,delPung"), m=(pp,gp,ep,sp,cp)=>({pp,gp,ep,sp,cp});
  assert.deepEqual(brug(m(1,0,0,0,0),m(0,3,0,0,0)),m(0,7,0,0,0));
  assert.deepEqual(brug({gp:2},m(0,0,1,0,0)),m(0,1,0,5,0));
  assert.equal(brug(m(0,1,0,0,0),m(1,0,0,0,0)),null);
  assert.deepEqual(delPung(m(1,0,1,0,0),3),{del:m(0,3,0,5,0),rest:m(0,0,0,0,0)});
});
test("skade tager midlertidig HP først, og helbredelse stopper ved max",()=>{
  const {hpAendring,acNu}=blok("hp","hpAendring,acNu"), d={hpcur:20,hpmax:25,hptemp:5};
  const a=hpAendring(d,8,true); assert.equal(a.hpcur,17); assert.equal(a.hptemp,0);
  assert.equal(hpAendring(a,100,true).hpcur,0); assert.equal(hpAendring(a,100,false).hpcur,25);
  assert.equal(acNu({ac:16,actemp:2}),18); assert.equal(acNu({ac:""}),"");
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

test("heltebyggeren laver et 5.5E-sheet",()=>{
  const udsnit=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b));
  const linje=n=>html.match(new RegExp("^const "+n+"=.*$","m"))[0];
  const kode=["ABS","amod","sg","lines","SKILLS","antalMestring","RUSTNING"].map(linje).join("\n")+"\n"+udsnit("// Klasseressourcer i sd.res","const erPagt")+udsnit("// <levelup-logic>","// </levelup-logic>")+udsnit("// <byg-logic>","// </byg-logic>");
  const M=new Function(kode+"\nreturn {brugPhb,medBogSpells,BYG,VAABEN,nytByg,bygSheet,bygMangler,altidSpells,parseCls,ARTER,BAGGRUND,SKILLS,OM_KLASSE,OM_SUB,OM_ART,OM_BG,OM_MESTRING,OM_FAERD};")();
  for(const k in M.BYG) assert.ok(M.OM_KLASSE[k]&&M.OM_SUB[k],"beskrivelse "+k);
  for(const k in M.ARTER) assert.ok(M.OM_ART[k],k); for(const k in M.BAGGRUND) assert.ok(M.OM_BG[k],k);
  for(const w in M.VAABEN) assert.ok(M.OM_MESTRING[M.VAABEN[w][3]],w); for(const [k] of M.SKILLS) assert.ok(M.OM_FAERD[k],k);
  const info=n=>["Light","Fire Bolt"].includes(n)?0:1;
  M.brugPhb({sub:{paladin:{"Oath of Test":{om:"x",f:{3:"Ny evne",7:"Senere"},altid:{3:"Testspell",5:"For højt"},res:[["Terning","cha","lang"]]}}},niv:{Testspell:1},bg:{},art:{},feat:{},feats:{Testfeat:{om:"gør noget",evne:["con"],min:4}},fx:{Testfeat:{hp:2,speed:10,res:[["Held","pb","lang"]]}},stil:{},spells:[{n:"Testbog",l:1}]});
  assert.deepEqual(M.medBogSpells([{n:"Testbog",l:1},{n:"Anden",l:0}],[{n:"Testbog",l:1},{n:"Ny",l:2}]).map(x=>x.n),["Testbog","Anden","Ny"]);
  const f={...M.nytByg(),cls:"paladin",level:4,sub:"Oath of Test",art:"human",bg:"soldier",ab:{str:15,dex:10,con:13,int:8,wis:12,cha:14}};
  const u=M.bygSheet({...f,asi:{4:{feat:"Testfeat",evne:"con"}}},info), o=M.bygSheet({...f,asi:{4:{feat:"Andet",evne:"con"}}},info);
  assert.equal(u.hpmax-o.hpmax,8); assert.equal(u.speed,"40 ft."); assert.match(u.feats,/Testfeat: gør noget/); assert.match(u.res,/Held \| 2/);
  const p=M.bygSheet({...M.nytByg(),cls:"paladin",level:4,sub:"Oath of Test",art:"human",bg:"soldier",ab:{str:15,dex:10,con:13,int:8,wis:12,cha:14}},info);
  assert.ok(p.altid.includes("Testspell")&&!p.spells.includes("For højt")); assert.match(p.feat,/Oath of Test, level 3: Ny evne/); assert.doesNotMatch(p.feat,/Senere/); assert.match(p.res,/Terning \| 2/);
  const v={...M.nytByg(),cls:"paladin",level:3,sub:"Oath of Devotion",stil:"Defense",art:"human",artSk:"perception",artFeat:"Alert",bg:"soldier",plus2:"str",plus1:"con",
    ab:{str:15,dex:10,con:13,int:8,wis:12,cha:14},sk:["insight","persuasion"],rustning:"Chain Mail",skjold:true,vaaben:["Longsword","Javelin"],mestring:["Longsword","Javelin"],spells:["Bless","Cure Wounds","Command","Heroism"],navn:"Dorrin"};
  for(const t of ["klasse","oprindelse","evner","faerdigheder"]) assert.equal(M.bygMangler(v,t),"",t);
  const sd=M.bygSheet(v,info);
  assert.equal(sd.cls,"Paladin 3"); assert.equal(sd.ac,19); assert.equal(sd.hpmax,28); assert.equal(sd.ab.str,17); assert.equal(sd.spdc,"12");
  assert.match(sd.atk,/Longsword \| \+5 \| 1d8\+3 slashing/); assert.equal(sd.mestring,"Longsword | Sap\nJavelin | Slow");
  assert.equal(sd.slots,"1 | 3 | 0"); assert.match(sd.res,/Lay on Hands \(HP\) \| 15/); assert.ok(sd.prep.includes("Divine Smite")&&sd.prep.includes("Shield of Faith"));
  assert.equal(sd.init,"+2"); assert.deepEqual(sd.sk.sort(),["athletics","insight","intimidation","perception","persuasion"]);
  // en subclass og spells fra bøgerne skrives selv, og der kræves det fulde antal
  const w={...v,cls:"wizard",subAnden:true,sub:"Diviner",subTekst:"Egen tekst",subRes:"Tegn",subResAntal:"2",art:"gnome",variant:"Forest Gnome",artSk:"",bg:"sage",mi:{},
    cantrips:["Light","Fire Bolt"],egne:{0:"Min Trick",1:"Min Spell",2:"Anden Spell"},subSp:{2:"Gratis Spell"},spells:["A","B","C","D","E","F","G","H"],forberedt:["Min Spell","A","B","C","D","E"],mestring:[],vaaben:[]};
  assert.match(M.bygMangler({...w,egne:{}},"magi"),/cantrips/); assert.match(M.bygMangler({...w,mi:{"Magic Initiate (Wizard)":["x","y","z"]},forberedt:[]},"magi"),/forberedte/);
  assert.equal(M.bygMangler({...w,mi:{"Magic Initiate (Wizard)":["x","y","z"]}},"magi"),"");
  const s2=M.bygSheet(w,n=>n.length===1?1:info(n)===0?0:/Spell$|Trick$/.test(n)?undefined:1); assert.match(s2.spells,/Min Trick/); assert.match(s2.spells,/2: .*Anden Spell/); assert.ok(s2.prep.includes("Min Spell")&&!s2.altid.includes("Min Spell"));
  assert.match(s2.res,/Tegn \| 2 \| 0 \| lang/); assert.match(s2.feat,/Egen tekst/);
  assert.match(M.bygMangler({...v,mestring:["Longsword"]},"udstyr"),/Weapon Mastery/);
  // bogens regler: en wizards gratis subclass-spells skal forberedes, og arter og feats giver gratis kast
  assert.ok(!s2.altid.includes("Gratis Spell")&&!s2.prep.includes("Gratis Spell")&&/Gratis Spell/.test(s2.spells));
  assert.match(s2.res,/Speak with Animals \(gratis\) \| 2 \|/);
  assert.match(M.bygSheet({...v,art:"elf",variant:"Wood Elf",artFeat:""},info).res,/Longstrider \(gratis\) \| 1 \|/);
  // alle klasser kan bygges på alle level uden fejl
  for(const cls in M.BYG) for(let level=1;level<=20;level++) assert.ok(M.bygSheet({...v,cls,level,sub:M.BYG[cls].sub},info).hpmax>0,cls+level);
  for(const b of Object.values(M.BYG)) for(const n of b.std) assert.ok(n>=8&&n<=15);
  assert.equal(Object.keys(M.VAABEN).length,35);
});

test("runder tæller ned, og tilstande udløber",()=>{
  const {nyRunde}=blok("tid","nyRunde");
  const a=nyRunde({cond:["Forgiftet","Liggende"],condr:[{n:"Forgiftet",r:1}],tid:[{n:"Bless",r:2}]});
  assert.deepEqual(a.sd.cond,["Liggende"]); assert.deepEqual(a.sd.tid,[{n:"Bless",r:1}]); assert.deepEqual(a.udlobet,["Forgiftet"]);
  const b=nyRunde(a.sd); assert.deepEqual(b.udlobet,["Bless"]); assert.deepEqual(nyRunde(b.sd).sd.tid,[]);
});

test("runder følger trackeren uden at tælle dobbelt",()=>{
  const {foelgKamp}=blok("tid","foelgKamp");
  const d={tid:[{n:"Bless",r:10}]}, kamp=round=>({active:true,round});
  assert.equal(foelgKamp(d,null),null); assert.equal(foelgKamp(d,kamp(1)),null);
  const a=foelgKamp(d,kamp(3)).sd; assert.equal(a.tid[0].r,8); assert.equal(a.runde,3);
  assert.equal(foelgKamp(a,kamp(3)),null); assert.equal(foelgKamp(a,kamp(2)),null);
  const slut=foelgKamp(a,{active:false}).sd; assert.equal(slut.runde,1); assert.equal(slut.tid[0].r,8);
});
test("level 3 til 4 for Paladin og Wizard følger 5.5E",()=>{
  const faelles=html.slice(html.indexOf("const ABS=["),html.indexOf("const langHvile="));
  const a=html.indexOf("// <levelup-logic>"), b=html.indexOf("// </levelup-logic>");
  const {levelUp}=new Function(faelles+html.slice(a,b)+"\nreturn {levelUp};")();
  const pal=levelUp({cls:"Paladin 3",ab:{str:16,con:14,cha:14},prof:2,hpmax:28,hpcur:28,slots:"1 | 3 | 1"},{cls:"paladin",from:3,die:6,asi:{str:2}});
  assert.equal(pal.cls,"Paladin 4"); assert.equal(pal.hpmax,36); assert.equal(pal.ab.str,18); assert.equal(pal.prof,2);
  assert.equal(pal.slots,"1 | 3 | 1"); assert.match(pal.res,/Lay on Hands \(HP\) \| 20 /); assert.match(pal.res,/Channel Divinity \| 2 /);
  const wiz=levelUp({cls:"Wizard 3",ab:{con:14,int:16},prof:2,hpmax:20,hpcur:20,slots:"1 | 4 | 0\n2 | 2 | 0",spdc:"13",spatk:"+5"},{cls:"wizard",from:3,die:4,asi:{int:2}});
  assert.equal(wiz.slots,"1 | 4 | 0\n2 | 3 | 0"); assert.equal(wiz.spdc,"14"); assert.equal(wiz.spatk,"+6"); assert.equal(wiz.hpmax,26);
});
test("gendan: kun heltesheets læses fra en backupfil",()=>{
  const {backupSheets}=blok("gendan","backupSheets");
  const fil=JSON.stringify({data:{characters:[{id:"dorin",sd:{name:"D"},bio:"x"},{id:"ekstra_ab1",sd:{name:"E"}},{id:"andet",sd:{}},{id:"saelos"}]}});
  assert.deepEqual(backupSheets(fil),[{id:"dorin",sd:{name:"D"}},{id:"ekstra_ab1",sd:{name:"E"}}]);
  assert.deepEqual(backupSheets("ikke json"),[]); assert.deepEqual(backupSheets("{}"),[]);
});
test("målebånd: afstand, fart og tekst",()=>{
  const {maalAfstand:a,maalFart:f,maalTekst:t}=blok("maal","maalAfstand,maalFart,maalTekst");
  assert.equal(a({x:0,y:0},{x:3,y:4}),4); assert.equal(a({x:0,y:0,size:2},{x:4,y:0}),3); assert.equal(a({x:4,y:0},{x:0,y:0,size:2}),3); assert.equal(a({x:1,y:1},{x:1,y:1}),0);
  assert.equal(f("30 ft."),6); assert.equal(f("9 m"),6); assert.equal(f("7,5 m"),5); assert.equal(f(undefined),6); assert.equal(f("35"),7);
  assert.equal(t(1),"5 ft. (1 felt)"); assert.equal(t(6),"30 ft. (6 felter)");
});
test("spells på kampkortet får animation, rækkevidde og område",()=>{
  const {spellEffekt:e}=blok("effekt","spellEffekt"), alle=json("spells.json"), s=n=>e(alle.find(x=>x.n===n));
  assert.deepEqual(s("Fireball"),{type:"ild",raek:30,r:4,form:"sphere",len:4,selv:false,tern:"8d6",save:"Dexterity"}); assert.equal(s("Cure Wounds").type,"hel"); assert.equal(s("Cure Wounds").raek,1);
  assert.equal(s("Magic Missile").type,"kraft"); assert.equal(s("Shield").type,"skjold"); assert.equal(s("Lightning Bolt").type,"lyn"); assert.equal(s("Fire Bolt").raek,24);
  assert.deepEqual(s("Lightning Bolt"),{type:"lyn",raek:0,r:0,form:"line",len:20,selv:true,tern:"8d6",save:"Dexterity"}); assert.equal(s("Cure Wounds").tern,"2d8"); assert.equal(s("Bless").tern,""); assert.equal(s("Fire Bolt").tern,"1d10"); assert.equal(s("Burning Hands").selv,true);
  assert.ok(alle.every(x=>!String(x.r).includes("System Reference")));
});
test("spell-tekster: spalterne i SRD er ikke blandet sammen",()=>{
  const t=n=>json("spells.json").find(x=>x.n===n).x;
  assert.ok(t("Fireball").endsWith("above 3.")); assert.ok(t("Find Steed").includes("Otherworldly Steed")); assert.ok(t("Find the Path").endsWith("most direct."));
});
test("spells: de felter, der rammes",()=>{
  const {spellFelter:f,spellRamte:r}=blok("effekt","spellFelter,spellRamte"), k={x:5,y:5};
  assert.deepEqual(f({r:0},k,{x:8,y:5},20,20),[[8,5]]);
  assert.equal(f({form:"sphere",r:1},null,{x:5,y:5},20,20).length,5);
  const linje=f({selv:true,form:"line",len:4},k,{x:9,y:5},20,20); assert.deepEqual(linje,[[6,5],[7,5],[8,5],[9,5]]);
  const kegle=f({selv:true,form:"cone",len:3},k,{x:9,y:5},20,20); assert.ok(kegle.length>3&&kegle.every(([x,y])=>x>5&&x<=8&&Math.abs(y-5)<=2));
  assert.equal(f({selv:true,form:"cube",len:3},k,{x:5,y:9},20,20).length,9);
  assert.equal(f({form:"cube",len:2},null,{x:5,y:5},20,20).length,4);
  assert.deepEqual(f({selv:true,form:"cone",len:3},null,{x:9,y:5},20,20),[]);
  assert.deepEqual(r(linje,{a:{x:7,y:5,name:"a"},b:{x:7,y:6,name:"b"},c:{x:8,y:4,size:2,name:"c"}}).map(t=>t.name),["a","c"]);
});
test("skade fra en spell på flere: fuld, halv og ingen",()=>{
  const {trDel}=blok("tracker","trDel");
  assert.equal(trDel(28,"fuld"),28); assert.equal(trDel(27,"halv"),13); assert.equal(trDel(28,"ingen"),0);
});
test("spell slots og varighed fra kampkortet",()=>{
  const {slotLedige:l,slotBrug:b,spellRunder:r}=blok("slot","slotLedige,slotBrug,spellRunder");
  const t="1 | 3 | 3\n2 | 2 | 0\n3 | 1";
  assert.deepEqual(l(t,1),[2,3]); assert.deepEqual(l(t,3),[3]); assert.equal(b(t,1),null); assert.equal(b(t,2),"1 | 3 | 3\n2 | 2 | 1\n3 | 1"); assert.equal(b("3 | 1",3),"3 | 1 | 1");
  assert.equal(r("Concentration, up to 1 minute"),10); assert.equal(r("Concentration, up to 10 minutes"),100); assert.equal(r("Concentration, up to 1 hour"),0); assert.equal(r("Instantaneous"),0); assert.equal(r("1 round"),1);
});
test("kampens skade: log, fortryd og spillernes slag",()=>{
  const {newT,trAdd,trSkadeLog:l,trFortryd:f,trSkadeSlag:sl}=blok("tracker","newT,trAdd,trSkadeLog,trFortryd,trSkadeSlag");
  const T=trAdd(newT(),{name:"Goblin",hp:7,hpmax:7}), g=T.cs[0]; trAdd(T,{name:"Dorrin",kind:"pc",char:"dorin",hp:20,hpmax:20});
  l(T,g,10,"Dorrin","r1"); assert.equal(g.hp,0); assert.deepEqual(T.sum,{Dorrin:7}); assert.equal(T.log[0].n,7);
  assert.equal(f(T,"r1"),g); assert.equal(g.hp,7); assert.equal(T.log.length,0); assert.equal(T.sum.Dorrin,0); assert.equal(f(T,"r1"),null);
  const nu=1e6, r=(id,o)=>({id,who:"dorin",total:5,created:nu,maal:g.id,...o});
  T.brugt=["brugt"];
  assert.deepEqual(sl(T,[r("ok"),r("brugt"),r("gl",{created:1}),r("ven",{maal:T.cs[1].id}),r("intet",{maal:undefined}),r("dm",{who:"DM"}),r("nul",{total:0})],nu,["dorin"]).map(x=>x.id),["ok"]);
});
test("spillerens tal til DM's liste og modifier ved helbredelse",()=>{
  const {trRamtSlag:f}=blok("tracker","trRamtSlag");
  const ramt={navn:"Fireball",t:1e6}, r=(o)=>({who:"rosilys",label:"Fireball: 8d6",total:28,created:1e6+5,...o});
  assert.equal(f(ramt,[r()],["rosilys"]),28);
  assert.equal(f(ramt,[r({label:"Bless: 1d4"}),r({created:1}),r({who:"DM"}),r({maal:"x"})],["rosilys"]),0);
  const {spellEffekt:e,spellMod:m}=blok("effekt","spellEffekt,spellMod"), liste=json("spells.json"), find=n=>(liste.find?liste:Object.values(liste)[0]).find(x=>x.n===n);
  assert.equal(e(find("Cure Wounds")).mod,true); assert.equal(e(find("Fireball")).mod,undefined);
  assert.equal(m({spatk:"+5",cls:"Paladin 4"}),3); assert.equal(m({}),0);
});
test("spell-terninger følger slot og level",()=>{
  const {spellTern:f,spellEffekt:e}=blok("effekt","spellTern,spellEffekt"), liste=json("spells.json"), L=Array.isArray(liste)?liste:Object.values(liste)[0];
  const slaa=(navn,slot,level)=>{ const x=L.find(o=>o.n===navn); return f(x.x,e(x).tern,slot,x.l,level); };
  assert.equal(slaa("Fireball",3,5),"8d6"); assert.equal(slaa("Fireball",5,9),"10d6"); assert.equal(slaa("Burning Hands",2,4),"4d6");
  assert.equal(f(L.find(o=>o.n==="Cure Wounds").x,"2d8+3",2,1,4),"4d8+3");
  assert.equal(slaa("Chill Touch",0,4),"1d10"); assert.equal(slaa("Chill Touch",0,5),"2d10"); assert.equal(slaa("Chill Touch",0,11),"3d10");
});

test("hemmelig klasse: slagets navn røber ikke klassen", () => {
  const {delNavn}=blok("sheet","delNavn");
  assert.equal(delNavn({hemmelig:true},"Divine Smite: 2d8"),"Slag");
  assert.equal(delNavn({hemmelig:true},"Initiativ"),"Initiativ");
  assert.equal(delNavn({},"Divine Smite: 2d8"),"Divine Smite: 2d8");
});

test("Jack of All Trades: halv bonus på færdigheder uden proficiency", ()=>{
  const {faerdMod:f}=blok("faerd","faerdMod"), d={cls:"Bard 3",prof:2,ab:{dex:14,cha:16},sk:["performance"],ex:[]};
  assert.equal(f(d,"stealth","dex"),3); assert.equal(f(d,"performance","cha"),5);
  assert.equal(f({...d,cls:"Bard 1"},"stealth","dex"),2); assert.equal(f({...d,cls:"Wizard 3"},"stealth","dex"),2);
  assert.equal(f({...d,prof:3,cls:"bard 5"},"stealth","dex"),3);
});

test("Potions skrevet i udstyret kan drikkes", ()=>{
  const {egnePotions:e,drikEgen:d}=blok("potion","egnePotions,drikEgen");
  const t="Rope, Potion of Healing: 2, 1 potion of healing\nRations x 10";
  assert.deepEqual(e(t).map(x=>[x.antal,x.terning]),[[2,"2d4+2"],[1,"2d4+2"]]);
  assert.equal(d(t,1),"Rope, Potion of Healing: 1, 1 potion of healing\nRations x 10");
  assert.equal(d(t,2),"Rope, Potion of Healing: 2,Rations x 10");
  assert.equal(d("Rope, Potion of healing",1),"Rope");
  assert.equal(e("2x Potion of Greater Healing")[0].terning,"4d4+4");
});

test("skade uden modifier fjerner kun det faste plus", ()=>{
  const {skadeUdtryk:u}=blok("dice","skadeUdtryk");
  assert.equal(u("1d6 + 3 piercing",false,true),"1d6");
  assert.equal(u("1d6+3 +1d8 radiant",true,true),"2d6+2d8");
  assert.equal(u("1d4 - 1",false,true),"1d4-1");
  assert.equal(u("1d6+3",false,false),"1d6+3");
});

test("Great Weapon Fighting: 1 og 2 tæller som 3", ()=>{
  const {gwfRet:g}=blok("dice","gwfRet");
  assert.deepEqual(g({total:10,text:"2d6 [1, 4] + 5"}),{total:12,text:"2d6 [1, 4] + 5 · GWF +2"});
  assert.equal(g({total:9,text:"2d6 [3, 4] + 2"}).total,9);
});

test("det i hænderne bestemmer skaden", ()=>{
  globalThis.lines=t=>String(t||"").split("\n").map(x=>x.trim()).filter(Boolean);
  const {haandAngreb:h}=blok("udstyr","haandAngreb"), atk="Longsword | +5 | 1d8+3 slashing\nShortsword | +5 | 1d6+3\nScimitar | +5 | 1d6+3";
  assert.equal(h({atk,haand:{h:"Longsword",a:"to"}})[0].skade,"1d10+3 slashing");
  assert.equal(h({atk,haand:{h:"Longsword",a:"skjold"},feats:"Dueling: x"})[0].skade,"1d8+5 slashing");
  assert.equal(h({atk,haand:{h:"Shortsword",a:"Scimitar"},feats:"Dueling"})[1].uden,true);
  assert.equal(h({atk,haand:{h:"Shortsword",a:"Scimitar"},feats:"Dueling"})[0].skade,"1d6+3");
  assert.equal(h({atk})[0].skade,"1d8+3 slashing");
});

test("AC følger den valgte rustning", ()=>{
  const {acNu:a}=blok("hp","acNu"), ab={dex:16};
  assert.equal(a({ac:15,ab}),15);
  assert.equal(a({ac:15,ab,rustning:"Chain Mail",feats:"Defense: x",haand:{a:"skjold"}}),19);
  assert.equal(a({ac:15,ab,rustning:"Breastplate",actemp:2}),18);
  assert.equal(a({ac:15,ab,rustning:"ingen"}),13);
});

test("AC-spells regnes med", ()=>{
  const {acNu:a}=blok("hp","acNu"), ab={dex:14};
  assert.equal(a({ac:12,ab,acsp:["Mage Armor"]}),15);
  assert.equal(a({ac:12,ab,acsp:["Mage Armor","Shield"]}),20);
  assert.equal(a({ac:16,ab,rustning:"Chain Mail",acsp:["Mage Armor","Shield of Faith"]}),18);
});
