// Figurer til 3D-spillepladen. Alle er bygget af simple former i koden (ingen hentede modeller).
// En figur står på y=0, kigger mod +z (mod kameraet) og passer i ét felt; store væsener skaleres af brikken.
import * as THREE from "three";

// Navn → figurtype. Rækkefølgen betyder noget (fx "goblin boss" før "goblin").
const NAVNE=[
  [/goblin boss/,"goblinboss"],[/hobgoblin/,"hobgoblin"],[/bugbear/,"bugbear"],[/goblin/,"goblin"],
  [/dire wolf/,"direwolf"],[/wolf|ulv/,"ulv"],[/swarm|sværm/,"svaerm"],[/rat/,"rotte"],
  [/priest/,"fiskepraest"],[/sahuagin/,"sahuagin"],[/merrow/,"merrow"],[/giant shark/,"storhaj"],[/shark|haj/,"haj"],
  [/fanatic/,"fanatiker"],[/cultist|kultist/,"kultist"],[/ghost|spøgelse/,"spoegelse"],[/frozen|frossen/,"frossen"],[/snowman|snemand/,"snemand"],
  [/otyugh/,"otyugh"],[/pudding|ooze/,"budding"],[/chuul|krabbe/,"chuul"],
  [/noble/,"adelig"],[/scout/,"spejder"],[/commoner/,"borger"]
];
export function figurType(navn="",kind,char=""){
  if(kind==="pc") return char==="dorin"||char==="rosilys"?char:"helt";
  const n=navn.toLowerCase();
  return NAVNE.find(([r])=>r.test(n))?.[1]||"udyr";
}

export function lavFigur(type){
  const g=new THREE.Group(), mats=new Map();
  const mat=(f,o={})=>{ const k=f+JSON.stringify(o); if(!mats.has(k)){ const {glans,...r}=o;
    mats.set(k,glans?new THREE.MeshPhongMaterial({color:f,shininess:70,specular:0x999999,flatShading:true,...r}):new THREE.MeshLambertMaterial({color:f,flatShading:true,...r})); } return mats.get(k); };
  const del=(geo,f,[x,y,z],{rot,skala,o,i=g}={})=>{ const m=new THREE.Mesh(geo,mat(f,o)); m.position.set(x,y,z);
    if(rot) m.rotation.set(...rot); if(skala) m.scale.set(...skala); m.castShadow=true; i.add(m); return m; };
  const kugle=(r,f,p,o)=>del(new THREE.IcosahedronGeometry(r,1),f,p,o);
  const kasse=(w,h,d,f,p,o)=>del(new THREE.BoxGeometry(w,h,d),f,p,o);
  const cyl=(r1,r2,h,f,p,o)=>del(new THREE.CylinderGeometry(r1,r2,h,10),f,p,o);
  const kegle=(r,h,f,p,o)=>del(new THREE.ConeGeometry(r,h,8),f,p,o);
  // Stang mellem to punkter: arme, ben, stave og haler
  const led=(a,b,r,f,r2=r,o={})=>{ const va=new THREE.Vector3(...a), vb=new THREE.Vector3(...b), d=vb.clone().sub(va);
    const m=del(new THREE.CylinderGeometry(r2,r,d.length(),8),f,va.clone().add(vb).multiplyScalar(.5).toArray(),o);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()); return m; };
  const oejne=(y,z,dx,f=0x14100c,r=.022)=>{ for(const s of [-1,1]) kugle(r,f,[s*dx,y,z],{o:{emissive:f===0x14100c?0:f}}); };
  const oerer=(y,r,l,f,vinkel=1.25)=>{ for(const s of [-1,1]) kegle(.035,l,f,[s*(r+l*.35),y+.02,0],{rot:[0,0,-s*vinkel],skala:[1,1,.5]}); };

  // ---------- Våben og udstyr (x,y,z er hånden) ----------
  const svaerd=([x,y,z],l=.55,f=0xc9d0d6)=>{ kasse(.035,l,.015,f,[x,y+l/2+.06,z],{o:{glans:true}}); kasse(.16,.03,.045,0x8a6a2f,[x,y+.05,z]); cyl(.022,.022,.12,0x4a2c1a,[x,y-.02,z]); };
  const skjold=([x,y,z],f,kant=0xd9b25a)=>{ cyl(.17,.17,.04,f,[x,y,z],{rot:[Math.PI/2,0,0],skala:[1,1,1.25]}); cyl(.05,.05,.06,kant,[x,y,z+.01],{rot:[Math.PI/2,0,0],o:{glans:true}}); };
  const stav=([x,y,z],h,top,f=0x5b3b22)=>{ led([x,0,z],[x,h,z],.022,f); if(top!==undefined) kugle(.06,top,[x,h+.05,z],{o:{emissive:top,emissiveIntensity:.6}}); };
  const koelle=([x,y,z])=>{ led([x,y-.1,z],[x+.06,y+.35,z+.02],.03,0x5b3b22,.08); for(const [dx,dy,dz] of [[.09,.3,.06],[0,.28,-.05],[.1,.2,0]]) kegle(.025,.07,0x9a948c,[x+dx,y+dy,z+dz]); };
  const fork=([x,y,z],h=1.3)=>{ led([x,0,z],[x,h,z],.02,0x6b4426); kasse(.2,.03,.03,0x9aa7ad,[x,h,z]); for(const dx of [-.09,0,.09]) kegle(.025,.18,0xc9d0d6,[x+dx,h+.1,z],{o:{glans:true}}); };

  // ---------- Tobenet grundfigur ----------
  // h højde, b bredde, hud, krop (overkrop), ben, arme
  function menneske({h=1.2,b=1,hud=0xd9a27c,krop=0x6b4a32,ben=0x3a2a1c,aerme=krop,o={},kappe,skoert,haette,hoved=true}){
    const bh=h*.36, ky=bh+h*.2, hy=h*.84, r=h*.11;
    if(skoert!==undefined) cyl(.11*b,.27*b,bh+h*.06,skoert,[0,(bh+h*.06)/2,0]);
    else for(const s of [-1,1]){ led([s*.09*b,bh,0],[s*.11*b,.04,0],.065*b,ben); kasse(.11*b,.07,.19,0x2a1c10,[s*.11*b,.035,.03]); }
    cyl(.19*b,.14*b,h*.34,krop,[0,ky,0],{skala:[1,1,.72],o});
    cyl(.145*b,.145*b,h*.045,0x2a1c10,[0,bh+h*.035,0],{skala:[1,1,.75]});
    const skulder=ky+h*.12, hv=[-.3*b,bh+h*.08,.08], hh=[.3*b,bh+h*.08,.08];
    for(const [s,hd] of [[-1,hv],[1,hh]]){ kugle(.085*b,krop,[s*.2*b,skulder,0],{o}); led([s*.21*b,skulder,0],hd,.05*b,aerme,.04*b,{o}); kugle(.052*b,hud,hd); }
    if(hoved){ kugle(r,hud,[0,hy,0]); oejne(hy+.012,r*.93,r*.38); kegle(.022,.05,hud,[0,hy-.025,r*.98],{rot:[Math.PI/2,0,0]}); }
    if(haette!==undefined){ kugle(r*1.22,haette,[0,hy+.02,-.045]); kegle(r*.85,r*1.4,haette,[0,hy+r*.75,-.08],{rot:[-.6,0,0]}); }
    if(kappe!==undefined){ cyl(.15*b,.3*b,h*.62,kappe,[0,h*.43,-.15*b],{rot:[.09,0,0],skala:[1,1,.3]}); cyl(.2*b,.23*b,h*.09,kappe,[0,skulder+.02,-.01],{skala:[1,1,.8]}); }
    return {h,b,hy,r,ky,skulder,hv,hh};
  }

  const T={
    dorin(){ const staal=0xb8c0c8, gl={glans:true};
      const p=menneske({h:1.28,b:1.12,krop:staal,ben:0x7d858d,aerme:0x8d959d,o:gl,kappe:0x3f6b35,hoved:false});
      kugle(p.r*1.12,staal,[0,p.hy,0],{o:gl}); kasse(.19,.11,.06,0x9aa2aa,[0,p.hy-.02,p.r*.98],{o:gl}); for(const x of [-.055,-.018,.018,.055]) kasse(.012,.075,.01,0x14100c,[x,p.hy-.025,p.r*.98+.033]);
      kasse(.2,.022,.02,0x14100c,[0,p.hy+.05,p.r*1.02]); kasse(.025,.06,.25,staal,[0,p.hy+p.r*1.1,0],{o:gl}); oerer(p.hy,p.r*.95,.17,0xd9a27c);
      for(const s of [-1,1]) kugle(.12,staal,[s*.23,p.skulder+.02,0],{skala:[1,.75,1],o:gl});
      kugle(.032,0xc9772e,[.07,p.skulder+.01,.15]); svaerd([p.hh[0],p.hh[1],p.hh[2]+.02],.62); skjold([p.hv[0]-.02,p.hv[1]+.08,p.hv[2]+.07],0x2f5a32);
    },
    rosilys(){ const groen=0x6f9440;
      const p=menneske({h:1.02,b:.88,krop:0x7a5230,aerme:0xeadfc4,skoert:0x8fae55,kappe:groen});
      kugle(p.r*1.1,0x2e1c12,[0,p.hy+.03,-.035]); kugle(p.r*.55,0x2e1c12,[0,p.hy+p.r*1.1,-.06]); for(const s of [-1,1]) kugle(.04,0x2e1c12,[s*p.r*.9,p.hy,.01]); oerer(p.hy,p.r,.19,0xe3a57c,1.15);
      stav([p.hh[0]+.03,p.hh[1],p.hh[2]],1.12,undefined); kegle(.05,.11,0x8a5a36,[p.hh[0]+.03,1.16,p.hh[2]]);
      del(new THREE.IcosahedronGeometry(.085,0),0xffd96b,[p.hv[0]-.03,p.hv[1]+.34,p.hv[2]+.08],{o:{emissive:0xe0a82e,emissiveIntensity:.8}});
      del(new THREE.TorusGeometry(.125,.008,6,24),0xffe9a8,[p.hv[0]-.03,p.hv[1]+.34,p.hv[2]+.08],{o:{emissive:0xe0a82e}});
    },
    helt(){ const p=menneske({krop:0x45586a,kappe:0x2f3d52,haette:0x2f3d52}); svaerd(p.hh,.45); },
    goblin(){ const hud=0x7aa23c, p=menneske({h:.82,b:.85,hud,krop:0x6b4a32,aerme:hud,ben:hud}); oerer(p.hy,p.r,.21,hud,1.45); oejne(p.hy+.012,p.r*.97,p.r*.4,0xffb000,.02); svaerd(p.hh,.25); skjold([p.hv[0],p.hv[1]+.04,p.hv[2]+.06],0x6b4426,0x6e6a66); },
    goblinboss(){ const hud=0x8ab044, p=menneske({h:1.02,b:1.05,hud,krop:0x5a2a22,aerme:hud,kappe:0x8a1f1a}); oerer(p.hy,p.r,.22,hud,1.45); oejne(p.hy+.012,p.r*.97,p.r*.4,0xffb000,.022);
      for(let i=0;i<5;i++){ const a=i/5*Math.PI*2; kegle(.028,.08,0xd9b25a,[Math.sin(a)*p.r*.7,p.hy+p.r+.02,Math.cos(a)*p.r*.7],{o:{glans:true}}); } svaerd(p.hh,.45); },
    hobgoblin(){ const hud=0xc0603a, p=menneske({h:1.25,b:1.08,hud,krop:0x6e2a22,aerme:0x54504c}); oerer(p.hy,p.r,.15,hud);
      kugle(p.r*1.08,0x54504c,[0,p.hy+.045,-.01],{skala:[1,.72,1],o:{glans:true}}); kegle(.03,.13,0x8a1f1a,[0,p.hy+p.r+.08,0]); for(const s of [-1,1]) kugle(.11,0x54504c,[s*.22,p.skulder+.02,0],{o:{glans:true}}); svaerd(p.hh,.55); skjold([p.hv[0],p.hv[1]+.08,p.hv[2]+.07],0x7a2f28,0x9a948c); },
    bugbear(){ const pels=0x7a5030, p=menneske({h:1.38,b:1.45,hud:pels,krop:pels,ben:pels}); kasse(.34,.2,.22,0x4a321b,[0,.5,0]); oerer(p.hy+.06,p.r,.14,pels,.9);
      kugle(p.r*.65,0xa9805a,[0,p.hy-.045,p.r*.7]); kugle(.03,0x14100c,[0,p.hy-.02,p.r*1.32]); oejne(p.hy+.045,p.r*.95,p.r*.4,0xffb000); koelle(p.hh); },
    ulv(f=0x8a8780,buk=0xc9c4b8,oeje=0xffc83a){ kugle(.2,f,[0,.42,-.08],{skala:[.95,.95,1.75]}); kugle(.18,f,[0,.47,.18],{skala:[1,1.1,1]}); kugle(.12,buk,[0,.37,.14],{skala:[.9,.8,1.6]});
      for(const [x,z] of [[-.12,.24],[.12,.24],[-.12,-.32],[.12,-.32]]){ led([x,.38,z],[x,.03,z+.02],.05,f,.065); kugle(.05,f,[x,.035,z+.05],{skala:[1,.6,1.3]}); }
      led([0,.52,.25],[0,.68,.38],.09,f,.11); kugle(.13,f,[0,.72,.4]); led([0,.7,.47],[0,.66,.64],.075,buk,.045); kugle(.035,0x14100c,[0,.67,.65]);
      for(const s of [-1,1]) kegle(.045,.13,f,[s*.075,.87,.36],{rot:[0,0,-s*.2]}); oejne(.755,.51,.055,oeje); led([0,.47,-.4],[0,.34,-.68],.07,f,.015); },
    direwolf(){ T.ulv(0x45423f,0x6e6862,0xff5a2a); g.scale.setScalar(1.08); for(let i=0;i<5;i++) kegle(.04,.11,0x2a2826,[0,.67-i*.025,.16-i*.12],{rot:[-.5,0,0]}); },
    rotte(x=0,z=0,v=0,k=1){ const i=new THREE.Group(); i.position.set(x,0,z); i.rotation.y=v; i.scale.setScalar(k); g.add(i); const f=0x6b5a4c, q={i};
      kugle(.15,f,[0,.16,-.03],{...q,skala:[.9,.85,1.5]}); kugle(.09,f,[0,.2,.22],q); kegle(.06,.16,f,[0,.18,.33],{...q,rot:[Math.PI/2,0,0]}); kugle(.022,0xd97a7a,[0,.18,.42],q);
      for(const s of [-1,1]){ kugle(.045,0xc98f8a,[s*.065,.28,.19],{...q,skala:[1,1,.4]}); kugle(.017,0xff3b2a,[s*.042,.23,.29],{...q,o:{emissive:0x99150a}}); for(const zz of [-.13,.1]) led([s*.09,.11,zz],[s*.13,.01,zz+.03],.025,0xc98f8a,.025,q); }
      led([0,.14,-.23],[.1,.04,-.42],.022,0xc98f8a,.016,q); led([.1,.04,-.42],[.02,.02,-.58],.016,0xc98f8a,.006,q); },
    svaerm(){ for(const [x,z,v,k] of [[0,.1,0,.75],[-.27,-.1,.8,.62],[.27,-.05,-.9,.66],[-.18,.27,-.4,.55],[.2,.28,.5,.58],[.05,-.28,2.6,.6]]) T.rotte(x,z,v,k); },
    sahuagin(dragt){ const hud=0x3f8a80, p=menneske({h:1.22,b:1.05,hud,krop:dragt??0x2f6b66,aerme:hud,ben:hud,skoert:dragt});
      for(let i=0;i<4;i++) kegle(.05,.19,0x8fc9a8,[0,p.hy+p.r*(1.05-i*.45),-p.r*(.35+i*.3)],{rot:[-.4-i*.4,0,0],skala:[.25,1,1]});
      for(const s of [-1,1]){ kegle(.08,.2,0x8fc9a8,[s*(p.r+.05),p.hy,-.02],{rot:[0,0,-s*1.5],skala:[1,1,.2]}); kegle(.06,.18,0x8fc9a8,[s*.33,p.hv[1]+.16,.03],{rot:[0,0,-s*1.2],skala:[1,1,.2]}); }
      kugle(p.r*.75,hud,[0,p.hy-.03,p.r*.55],{skala:[1.2,.8,1]}); oejne(p.hy+.04,p.r*.95,p.r*.45,0xffd23f,.026); for(const x of [-.045,-.015,.015,.045]) kegle(.012,.035,0xf4f0e0,[x,p.hy-.075,p.r*1.12],{rot:[Math.PI,0,0]});
      if(dragt===undefined) fork([p.hh[0]+.02,p.hh[1],p.hh[2]]); return p; },
    fiskepraest(){ const p=T.sahuagin(0x31406b); stav([p.hh[0]+.03,p.hh[1],p.hh[2]],1.4,0x5ce0d0,0xd9d2c0); del(new THREE.TorusGeometry(.08,.015,6,20),0xd9b25a,[0,p.skulder-.06,.16],{o:{glans:true}}); },
    merrow(){ const hud=0x5f8a6a, hale=0x2f5a4a; led([0,.55,0],[0,.14,-.12],.17,hale,.13); led([0,.14,-.12],[.05,.08,-.48],.13,hale,.06); for(const s of [-1,1]) kegle(.09,.28,0x7fb08a,[.05+s*.12,.07,-.56],{rot:[-Math.PI/2,0,s*.7],skala:[1,1,.25]});
      cyl(.22,.15,.45,hud,[0,.77,0],{skala:[1,1,.75]}); kugle(.14,hud,[0,1.14,.03]); oejne(1.16,.165,.05,0xfff07a,.025); kasse(.13,.035,.03,0x2a1c10,[0,1.08,.16]); for(const s of [-1,1]){ kegle(.04,.17,0xd9d2c0,[s*.1,1.27,0],{rot:[0,0,-s*.6]}); led([s*.2,.93,0],[s*.36,.62,.1],.065,hud,.05); kugle(.065,hud,[s*.36,.6,.11]); }
      fork([.38,.6,.11],1.35); },
    haj(f=0x6a8494,buk=0xe8ecee){ const i=new THREE.Group(); i.position.y=.3; g.add(i); const q={i};
      kugle(.2,f,[0,0,0],{...q,skala:[.85,.9,2.1]}); kugle(.17,buk,[0,-.06,.04],{...q,skala:[.85,.7,2.2]}); kegle(.14,.28,f,[0,0,.5],{...q,rot:[Math.PI/2,0,0],skala:[1,1,.8]});
      kegle(.13,.3,f,[0,.26,-.02],{...q,rot:[-.45,0,0],skala:[.2,1,1]}); for(const s of [-1,1]){ kegle(.1,.3,f,[s*.24,-.08,.05],{...q,rot:[-.4,0,-s*1.9],skala:[1,1,.2]}); kugle(.025,0x0b0908,[s*.14,.04,.38],q); }
      led([0,0,-.34],[0,0,-.58],.1,f,.04,q); kegle(.09,.32,f,[0,.14,-.67],{...q,rot:[-.7,0,0],skala:[.2,1,1]}); kegle(.07,.22,f,[0,-.09,-.64],{...q,rot:[-2.35,0,0],skala:[.2,1,1]});
      kasse(.17,.035,.1,0x5a1a18,[0,-.07,.46],q); for(const x of [-.06,-.02,.02,.06]) kegle(.014,.035,0xffffff,[x,-.05,.52],{...q,rot:[Math.PI,0,0]});
      kugle(.3,0x8fd0e0,[0,-.27,0],{...q,skala:[1.1,.08,1.8],o:{transparent:true,opacity:.45}}); },
    storhaj(){ T.haj(0x46586a,0xc9d2d8); },
    kultist(trim){ const p=menneske({krop:0x2e2430,aerme:0x2e2430,skoert:0x2e2430,haette:0x2e2430}); cyl(.15,.15,.05,trim??0x6e1b14,[0,p.ky-p.h*.14,0],{skala:[1,1,.75]});
      if(trim===undefined) svaerd(p.hh,.2); return p; },
    fanatiker(){ const p=T.kultist(0xc0392b); kasse(.07,.34,.02,0xc0392b,[0,p.ky-.04,.15]); stav([p.hh[0]+.03,p.hh[1],p.hh[2]],1.35,0xff5a3a); del(new THREE.TorusGeometry(.19,.02,6,20),0xc0392b,[0,p.skulder+.02,0],{rot:[Math.PI/2,0,0]}); },
    spoegelse(){ const o={transparent:true,opacity:.55,emissive:0x3f7a78}, f=0xcfeeee; cyl(.13,.3,.75,f,[0,.55,0],{o}); for(let i=0;i<7;i++){ const a=i/7*Math.PI*2; kegle(.07,.24,f,[Math.sin(a)*.22,.1+(i%2)*.04,Math.cos(a)*.22],{rot:[Math.PI,0,0],o}); }
      kugle(.17,f,[0,1.05,0],{o}); for(const s of [-1,1]){ kugle(.035,0x14100c,[s*.06,1.08,.155]); led([s*.14,.82,0],[s*.38,.72,.22],.055,f,.02,{o}); } kugle(.035,0x14100c,[0,.98,.16],{skala:[1,1.5,.6]}); },
    frossen(){ const is=0xa8d8ee, p=menneske({hud:is,krop:0x6a93ad,aerme:0x6a93ad,ben:0x55788f}); oejne(p.hy+.012,p.r*.97,p.r*.38,0xe8fbff,.026);
      const o={transparent:true,opacity:.8,emissive:0x2a5a70}; for(const [x,y,z,a] of [[-.2,.98,0,.7],[.22,.95,-.03,-.6],[0,1.18,-.1,0],[-.06,.7,-.18,.3],[.12,.45,-.14,-.3]]) kegle(.05,.2,0xd8f4ff,[x,y,z],{rot:[-.3,0,a],o}); },
    snemand(){ const sne=0xf4f7fa; kugle(.32,sne,[0,.28,0]); kugle(.23,sne,[0,.72,0]); kugle(.16,sne,[0,1.05,0]); oejne(1.09,.15,.055,0x14100c,.026); kegle(.033,.17,0xe67e22,[0,1.04,.23],{rot:[Math.PI/2,0,0]});
      for(const y of [.82,.72,.62]) kugle(.022,0x14100c,[0,y,.23-Math.abs(y-.72)*.25]); cyl(.19,.19,.02,0x1c1a22,[0,1.18,0]); cyl(.12,.12,.16,0x1c1a22,[0,1.27,0]); cyl(.165,.165,.05,0xb03a2e,[0,.91,0]);
      for(const s of [-1,1]){ led([s*.2,.76,0],[s*.45,.95,.05],.022,0x5b3b22,.015); led([s*.4,.92,.04],[s*.47,.83,.06],.012,0x5b3b22); } },
    otyugh(){ const f=0x8a7a4a; kugle(.31,f,[0,.38,0],{skala:[1.05,.85,1]}); for(const [x,z] of [[-.22,.18],[.22,.18],[0,-.28]]) led([x*.8,.28,z*.8],[x*1.25,0,z*1.25],.11,f,.13);
      kugle(.2,0x3a0f14,[0,.32,.23],{skala:[1.15,.6,.6]}); for(let i=0;i<8;i++){ const x=-.17+i*.049; kegle(.022,.08,0xf4f0e0,[x,.41-(i%2)*.17,.34],{rot:[i%2?0:Math.PI,0,0]}); }
      led([0,.6,0],[.02,.98,.08],.04,f,.025); kugle(.07,f,[.02,1.02,.08]); kugle(.04,0xffd23f,[.02,1.03,.14],{o:{emissive:0x8a6a00}});
      for(const s of [-1,1]){ led([s*.25,.45,0],[s*.48,.62,.12],.055,f,.04); led([s*.48,.62,.12],[s*.42,.3,.42],.04,f,.03); kugle(.075,0x6a5a34,[s*.42,.3,.43],{skala:[1,.5,1.3]}); }
      for(const [x,y,z] of [[.2,.52,.14],[-.24,.42,.1],[-.1,.62,-.1],[.14,.55,-.2]]) kugle(.05,0x6a5a34,[x,y,z]); },
    budding(){ const o={glans:true,emissive:0x0a0810}, f=0x17131c; kugle(.34,f,[0,.18,0],{skala:[1.1,.75,1.05],o}); for(const [x,y,z,r] of [[.24,.1,.2,.16],[-.28,.08,.12,.18],[-.12,.08,-.3,.17],[.27,.06,-.2,.13],[.02,.4,.02,.17],[-.14,.34,.12,.11]]) kugle(r,f,[x,y,z],{o});
      for(const [x,z] of [[.4,.32],[-.42,-.1],[.05,.45]]) kugle(.09,f,[x,.02,z],{skala:[1.3,.35,1.1],o}); },
    chuul(){ const f=0x4a7a5a, l=0x33553f; kugle(.22,f,[0,.33,-.05],{skala:[1.05,.75,1.35]}); led([0,.3,-.3],[0,.14,-.52],.13,f,.07); kegle(.14,.2,l,[0,.1,-.58],{rot:[-Math.PI/2,0,0],skala:[1.4,1,.3]});
      for(const s of [-1,1]){ for(const z of [.04,-.14,-.3]){ led([s*.17,.32,z],[s*.35,.4,z-.03],.03,l); led([s*.35,.4,z-.03],[s*.45,0,z-.06],.028,l,.015); }
        led([s*.15,.35,.15],[s*.36,.4,.3],.055,l); led([s*.36,.4,.3],[s*.3,.36,.46],.05,l); kugle(.1,f,[s*.29,.37,.51],{skala:[.9,.7,1.3]}); kegle(.035,.2,f,[s*.29-.045,.37,.67],{rot:[Math.PI/2,0,.2]}); kegle(.03,.17,f,[s*.29+.05,.37,.65],{rot:[Math.PI/2,0,-.2]});
        kugle(.035,0xff9a3a,[s*.07,.47,.22],{o:{emissive:0x7a3a00}}); }
      for(const x of [-.07,-.025,.025,.07]) led([x,.29,.2],[x*1.5,.14,.34],.022,0xc98f6a,.008); },
    adelig(){ const p=menneske({krop:0x5a2a6b,aerme:0x5a2a6b,ben:0x2e2430,kappe:0x8a1f1a}); kugle(p.r*1.06,0x6b4426,[0,p.hy+.035,-.035]); cyl(.155,.155,.03,0xd9b25a,[0,p.skulder-.02,0],{skala:[1,1,.75],o:{glans:true}}); },
    spejder(){ const p=menneske({krop:0x55663a,aerme:0x6b4a32,kappe:0x44532e,haette:0x44532e}); const b=del(new THREE.TorusGeometry(.3,.016,6,20,Math.PI),0x5b3b22,[p.hv[0],p.hv[1]+.1,p.hv[2]],{rot:[0,Math.PI/2,-Math.PI/2]}); led([p.hv[0],p.hv[1]-.2,p.hv[2]],[p.hv[0],p.hv[1]+.4,p.hv[2]],.004,0xd9d2c0); },
    borger(){ const p=menneske({krop:0x8a7a5a,aerme:0xc9b896,skoert:0x6b5a40}); kugle(p.r*1.08,0x7a4a26,[0,p.hy+.035,-.035]); },
    udyr(){ const hud=0x8a3a30, p=menneske({h:1.2,b:1.2,hud,krop:0x4a2420,aerme:hud,ben:0x2e1a16}); for(const s of [-1,1]) kegle(.045,.18,0xd9d2c0,[s*.1,p.hy+p.r,.01],{rot:[0,0,-s*.55]}); oejne(p.hy+.015,p.r*.97,p.r*.4,0xffd23f,.025); koelle(p.hh); }
  };
  (T[type]||T.udyr)();
  return g;
}
