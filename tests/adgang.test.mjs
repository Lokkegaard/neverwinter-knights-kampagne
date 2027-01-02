// Hvem må se og rette hvad? Kør: ./test.sh (kræver Java til Firebase-emulatoren).
import {test,before,after} from "node:test";
import {initializeTestEnvironment,assertSucceeds as ja,assertFails as nej} from "@firebase/rules-unit-testing";
import {doc,getDoc,getDocs,setDoc,updateDoc,deleteDoc,collection,query,where} from "firebase/firestore";
import fs from "node:fs";

let env;
const DM_KUN=["encounters/current","adventures/eventyr","adventureImgs/eventyr__kort","dm/screen","dm/plan","dm/log","dm/session","dm/map","handouts/h1","handoutImgs/h1"];
const FAELLES=["journal/vist","lore/vist","aften/next","rolls/r1","brug/b1","live/current","live/map","live/show","tokens/t1","loot/faelles","loot/ufordelt","purse/faelles","notes/alle","notes/tildig","bog/valg"];
const ANDRES=["characters/rosilys","journal/skjult","threads/vist","threads/skjult","lore/skjult","loot/andens","loot/skjult","loot/solgt","purse/rosilys","notes/privat","chats/rosilys/messages/m1","diaries/rosi/entries/d1","users/rosi"];
const EGNE=["characters/dorin","loot/egen","purse/dorin","notes/egen","chats/dorin/messages/m1","diaries/pd/entries/d1","users/pd"];

before(async()=>{
  env=await initializeTestEnvironment({projectId:"demo-test",firestore:{rules:fs.readFileSync(new URL("../firestore.rules",import.meta.url),"utf8")}});
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async c=>{
    const d=c.firestore(), s=(p,v={})=>setDoc(doc(d,p),v);
    for(const [u,role,character] of [["dm","dm",""],["pd","player","dorin"],["rosi","player","rosilys"],["ny","pending",""]]) await s("users/"+u,{role,character,email:u});
    for(const p of [...DM_KUN,"characters/dorin","characters/rosilys","rolls/r1","brug/b1","aften/next","live/current","live/show","bog/valg"]) await s(p,{x:1});
    await s("live/map",{on:true}); await s("tokens/t1",{char:"dorin",x:1,y:1});
    for(const k of ["journal","threads","lore"]){ await s(k+"/vist",{published:true}); await s(k+"/skjult",{published:false}); }
    for(const [id,owner] of [["faelles","faelles"],["ufordelt","ufordelt"],["egen","dorin"],["andens","rosilys"],["skjult","ikke-hentet"],["solgt","solgt"]]) await s("loot/"+id,{owner,item:"Potion of healing",qty:"1"});
    for(const k of ["faelles","dorin","rosilys"]) await s("purse/"+k,{gp:1,sp:0,cp:0});
    for(const [id,author,visibility,sharedWith] of [["egen","dorin","private",[]],["alle","rosilys","all",[]],["tildig","rosilys","shared",["dorin"]],["privat","rosilys","private",[]]]) await s("notes/"+id,{author,visibility,sharedWith});
    await s("chats/dorin/messages/m1",{from:"dm"}); await s("chats/rosilys/messages/m1",{from:"dm"});
    await s("diaries/pd/entries/d1",{}); await s("diaries/rosi/entries/d1",{});
  });
});
after(()=>env.cleanup());

const db=u=>(u?env.authenticatedContext(u):env.unauthenticatedContext()).firestore();
const laes=(u,p)=>getDoc(doc(db(u),p));

test("en spiller ser fælles og egne ting",async()=>{ for(const p of [...FAELLES,...EGNE]) await ja(laes("pd",p)); });
test("en spiller ser ikke DM's eller andres ting",async()=>{ for(const p of [...DM_KUN,...ANDRES]) await nej(laes("pd",p)); });
test("en ny konto og en udlogget ser intet",async()=>{ for(const p of [...DM_KUN,...FAELLES,...ANDRES,...EGNE.filter(p=>p!=="users/pd")]){ await nej(laes("ny",p)); await nej(laes(null,p)); } });
test("en skjult ekstra helt ses kun af ejeren og DM",async()=>{
  const p="characters/ekstra_rosi";
  await env.withSecurityRulesDisabled(async c=>{ await setDoc(doc(c.firestore(),p),{x:1}); });
  await nej(laes("rosi",p));                       // ikke uden DM's lov
  await ja(setDoc(doc(db("dm"),"users/rosi"),{ekstra:true},{merge:true}));
  await ja(laes("rosi",p)); await ja(setDoc(doc(db("rosi"),p),{x:2})); await ja(laes("dm",p));
  await nej(laes("pd",p)); await nej(laes("ny",p)); await nej(laes(null,p)); await nej(setDoc(doc(db("pd"),p),{x:3}));
  await nej(setDoc(doc(db("pd"),"characters/ekstra_pd"),{x:1}));
  await nej(setDoc(doc(db("pd"),"users/pd"),{ekstra:true},{merge:true}));   // spilleren kan ikke give sig selv lov
});
test("DM ser ikke spillernes private noter",async()=>{ await nej(laes("dm","diaries/pd/entries/d1")); });
test("hele samlinger kan ikke hentes udenom filtrene",async()=>{
  for(const c of ["users","characters","journal","threads","lore","loot","purse","notes",...DM_KUN.map(p=>p.split("/")[0])]) await nej(getDocs(collection(db("pd"),c)));
  await nej(getDocs(query(collection(db("pd"),"loot"),where("owner","in",["faelles","ikke-hentet"]))));
  await ja(getDocs(query(collection(db("pd"),"loot"),where("owner","in",["faelles","ufordelt"]))));
});
test("en spiller kan ikke rette DM's eller andres ting",async()=>{
  for(const p of [...DM_KUN,...ANDRES,"journal/vist","lore/vist","aften/next","live/current","live/show","live/map","users/pd","loot/egen","loot/faelles"]) await nej(setDoc(doc(db("pd"),p),{x:2},{merge:true}));
});
test("en spiller kan ikke udgive sig for en anden",async()=>{
  const d=db("pd");
  await nej(updateDoc(doc(d,"notes/egen"),{author:"rosilys"}));
  await ja(updateDoc(doc(d,"notes/egen"),{visibility:"all"}));
  await nej(setDoc(doc(d,"notes/falsk"),{author:"rosilys",visibility:"all",sharedWith:[]}));
  await nej(setDoc(doc(d,"rolls/falsk"),{who:"rosilys",label:"x",total:1,text:"",nat:0,created:1}));
  await nej(setDoc(doc(d,"aften/rosilys"),{svar:"ja",dato:"2027-01-02"}));
  await nej(setDoc(doc(d,"chats/dorin/messages/falsk"),{from:"dm",body:"x",created:1,read:false}));
  await nej(deleteDoc(doc(d,"notes/alle")));
  await ja(setDoc(doc(d,"purse/dorin"),{pp:1,gp:2,ep:3,sp:0,cp:0}));
  await ja(setDoc(doc(d,"purse/dorin"),{gp:2,sp:0,cp:0}));
  await nej(setDoc(doc(d,"purse/dorin"),{pp:-1,gp:2,ep:0,sp:0,cp:0}));
  await nej(setDoc(doc(d,"purse/rosilys"),{pp:1,gp:2,ep:3,sp:0,cp:0}));
});
test("spell-effekter: kun egen, kun kendte felter, ingen udefra",async()=>{
  const e={type:"ild",til:[1,2],r:4,t:1};
  await ja(setDoc(doc(db("pd"),"effekter/pd"),e)); await ja(setDoc(doc(db("pd"),"effekter/pd"),{...e,fra:[0,0]}));
  await ja(getDocs(collection(db("rosi"),"effekter")));
  await ja(setDoc(doc(db("pd"),"effekter/pd"),{...e,konc:"dorin"})); await nej(setDoc(doc(db("pd"),"effekter/pd"),{...e,konc:"ukendt"}));
  await ja(setDoc(doc(db("pd"),"effekter/pd"),{...e,spell:"Fireball",tern:"8d6",save:"Dexterity",ramt:["a","b"]}));
  await nej(setDoc(doc(db("pd"),"effekter/pd"),{...e,spell:"x".repeat(61)})); await nej(setDoc(doc(db("pd"),"effekter/pd"),{...e,ramt:Array(21).fill("a")}));
  await nej(setDoc(doc(db("pd"),"effekter/rosi"),e)); await nej(setDoc(doc(db("pd"),"effekter/pd"),{...e,navn:"x"}));
  await ja(setDoc(doc(db("pd"),"effekter/pd"),{...e,acsp:{n:"Shield of Faith",helt:"rosilys"}}));
  await nej(setDoc(doc(db("pd"),"effekter/pd"),{...e,acsp:{n:"Gud",helt:"rosilys"}})); await nej(setDoc(doc(db("pd"),"effekter/pd"),{...e,acsp:{n:"Shield",helt:"x"}}));
  await nej(getDocs(collection(db("ny"),"effekter"))); await nej(setDoc(doc(db("ny"),"effekter/ny"),e)); await nej(laes(null,"effekter/pd"));
});
test("skadesslag med mål: kun egen helt, og målet er en kort tekst",async()=>{
  const r={who:"rosilys",label:"Dagger: skade",total:5,text:"1d4",nat:0,created:1};
  await ja(setDoc(doc(db("rosi"),"rolls/s1"),{...r,maal:"abc"}));
  await nej(setDoc(doc(db("rosi"),"rolls/s2"),{...r,maal:"x".repeat(41)})); await nej(setDoc(doc(db("rosi"),"rolls/s3"),{...r,who:"dorin",maal:"abc"}));
});

test("kun DM kan rette bogens valg",async()=>{ await nej(setDoc(doc(db("pd"),"bog/valg"),{x:2})); await ja(setDoc(doc(db("dm"),"bog/valg"),{x:2})); });
