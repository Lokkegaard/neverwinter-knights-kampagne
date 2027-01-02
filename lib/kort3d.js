// 3D-spillepladen: kortet er gulvet, og modellen (vægge, dæk, kasser, træer) rejses oven på det.
// Modellen er lavet ud fra kortet og ligger i databasen sammen med det, aldrig i repoet.
// Mål i modellen: x og y i pixels på et referencebillede (m.w × m.h), højder i felter (1 felt = 5 ft.).
import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {figurType} from "./figurer.js?v=1730e185";
import {effekt3d} from "./effekter.js?v=1730e185";

const MOERK=0x3b2617, FARVE={pc:0xd9b25a, monster:0x9c2b22};

export function laesModel(tekst){
  try{ const m=typeof tekst==="string"?JSON.parse(tekst):tekst; return m&&m.w>0&&m.h>0&&Array.isArray(m.e)?m:null; }catch{ return null; }
}

// Figurbillederne hentes én gang pr. type. Holdfarven og markeringen tegnes ind i billedet under den
// malede sokkel, så de altid sidder lige på den (en sokkel i 3D ses fra en anden vinkel og ville sidde skævt).
const billeder=new Map(), teksturer=new Map();
const BRED=200, MIDT=32, LUFT=28;   // soklens bredde, dens midte over billedets bund og luft til kanten (pixels)
function billede(type){
  let b=billeder.get(type); if(b) return b;
  b=new Promise(ok=>{ const img=new Image(); img.onload=()=>{
    const c=document.createElement("canvas"); c.width=img.width; c.height=img.height;
    const g=c.getContext("2d",{willReadFrequently:true}); g.drawImage(img,0,0);
    // soklens midte: gennemsnittet af det, der er synligt helt nede i bunden
    const d=g.getImageData(0,c.height-10,c.width,10).data; let sum=0, n=0;
    for(let i=3;i<d.length;i+=4) if(d[i]>128){ sum+=(i>>2)%c.width; n++; }
    ok({img,cx:n?sum/n:c.width/2}); };
    img.src=new URL(`../img/figurer/${type}.webp`,import.meta.url).href; });
  billeder.set(type,b); return b;
}
function brikTekstur(type,farve,mark){
  const noegle=`${type}|${farve}|${mark}`; let t=teksturer.get(noegle); if(t) return t;
  t=billede(type).then(({img,cx})=>{
    const c=document.createElement("canvas"); c.width=img.width+2*LUFT; c.height=img.height+2*LUFT;
    const g=c.getContext("2d",{willReadFrequently:true}), x=LUFT+cx, y=LUFT+img.height-MIDT;
    const oval=(rx,ry,f)=>{ g.beginPath(); g.ellipse(x,y,rx,ry,0,0,7); g.fillStyle=f; g.fill(); };
    if(mark) oval(124,56,mark);
    oval(111,45,farve); g.drawImage(img,LUFT,LUFT);
    const tx=new THREE.CanvasTexture(c); tx.colorSpace=THREE.SRGBColorSpace;
    return {tx,w:c.width,h:c.height,top:img.height-MIDT,cx:x,alfa:g.getImageData(0,0,c.width,c.height).data};
  });
  teksturer.set(noegle,t); return t;
}
// Trykker man ved siden af figuren (det gennemsigtige), rammer man gulvet bagved
function synlig(hit){
  const b=hit.object.userData.billede; if(!b||hit.object.material.rotation) return true;
  const x=Math.min(b.w-1,Math.floor(hit.uv.x*b.w)), y=Math.min(b.h-1,Math.floor((1-hit.uv.y)*b.h));
  return b.alfa[(y*b.w+x)*4+3]>60;
}

export function lav3d(el,{img,cols,rows,model,ud,onValg,onFlyt,onTraek,onFelt}){
  const scene=new THREE.Scene(), renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const dom=renderer.domElement; dom.style.cssText="display:block;width:100%;height:100%;touch-action:none";
  dom.setAttribute("role","img"); dom.setAttribute("aria-label","Kampkort i 3D");
  el.appendChild(dom);

  const kamera=new THREE.PerspectiveCamera(38,1,.5,500);
  scene.add(new THREE.HemisphereLight(0xfff6e4,0x5a4636,1.9));
  const sol=new THREE.DirectionalLight(0xfff0d0,1.3); const R=Math.max(cols,rows);
  sol.position.set(cols*.2,R,-rows*.1); sol.target.position.set(cols/2,0,rows/2); sol.castShadow=true;
  sol.shadow.mapSize.set(2048,2048); Object.assign(sol.shadow.camera,{left:-R,right:R,top:R,bottom:-R,near:1,far:R*3});
  scene.add(sol,sol.target);

  const tegn=()=>renderer.render(scene,kamera);
  const tekstur=new THREE.TextureLoader().load(img,()=>{ if(medTern){ medTern=false; tern(true); } tegn(); });
  tekstur.colorSpace=THREE.SRGBColorSpace; tekstur.anisotropy=renderer.capabilities.getMaxAnisotropy();
  const kortMat=new THREE.MeshLambertMaterial({map:tekstur,side:THREE.DoubleSide});
  // Tern tegnes ind i kortets eget billede, så de også ligger oven på dæk og borde
  let medTern=false, ternTekstur=null;
  function tern(paa){
    if(paa===medTern) return; medTern=paa;
    if(!tekstur.image?.width) return;
    if(paa&&!ternTekstur){
      const i=tekstur.image, c=document.createElement("canvas"); c.width=i.width; c.height=i.height; const g=c.getContext("2d"); g.drawImage(i,0,0);
      g.strokeStyle="rgba(29,16,7,.5)"; g.lineWidth=Math.max(1,c.width/cols/40); g.beginPath();
      for(let x=1;x<cols;x++){ const v=x*c.width/cols; g.moveTo(v,0); g.lineTo(v,c.height); }
      for(let y=1;y<rows;y++){ const v=y*c.height/rows; g.moveTo(0,v); g.lineTo(c.width,v); }
      g.stroke(); ternTekstur=new THREE.CanvasTexture(c); ternTekstur.colorSpace=THREE.SRGBColorSpace; ternTekstur.anisotropy=tekstur.anisotropy;
    }
    kortMat.map=paa?ternTekstur:tekstur; kortMat.needsUpdate=true; tegn();
  }
  const gulv=new THREE.Mesh(new THREE.PlaneGeometry(cols,rows),kortMat);
  gulv.rotation.x=-Math.PI/2; gulv.position.set(cols/2,0,rows/2); gulv.receiveShadow=true; scene.add(gulv);

  // Fra referencepixel til verden. ud=[ax,bx,ay,by] retter for den kant, kampkortet kan være fyldt ud med.
  const [ax,bx,ay,by]=ud||[0,1,0,1], m=model;
  const P=([x,y])=>[(ax+bx*x/m.w)*cols,(ay+by*y/m.h)*rows];
  const L=v=>v/(m?m.w:1)*bx*cols;   // længde i referencepixels til felter
  const uv=(wx,wz)=>[wx/cols,1-wz/rows];
  const mat=f=>new THREE.MeshLambertMaterial({color:f??MOERK});
  const skygge=o=>{ o.castShadow=true; o.receiveShadow=true; scene.add(o); return o; };
  const trae=[], gulve=[];

  // Prisme ud fra et omrids: siderne får en farve, oversiden får kortets egen tegning
  function prisme(pts,h,bund,farve){
    const v2=pts.map(p=>new THREE.Vector2(...p)), tri=THREE.ShapeUtils.triangulateShape(v2,[]);
    const top=new THREE.BufferGeometry(), pos=[], uvs=[];
    for(const t of tri){
      const [a,b,c]=t.map(i=>pts[i]), op=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1])>0;   // forsiden skal vende opad, ellers bliver den mørk
      for(const [x,z] of op?[a,b,c]:[a,c,b]){ pos.push(x,h,z); uvs.push(...uv(x,z)); }
    }
    top.setAttribute("position",new THREE.Float32BufferAttribute(pos,3)); top.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));
    const n=new Float32Array(pos.length); for(let i=1;i<n.length;i+=3) n[i]=1; top.setAttribute("normal",new THREE.BufferAttribute(n,3));
    skygge(new THREE.Mesh(top,kortMat));
    const s=[];
    pts.forEach(([x1,z1],i)=>{ const [x2,z2]=pts[(i+1)%pts.length]; s.push(x1,bund,z1,x2,bund,z2,x2,h,z2, x1,bund,z1,x2,h,z2,x1,h,z1); });
    const side=new THREE.BufferGeometry(); side.setAttribute("position",new THREE.Float32BufferAttribute(s,3)); side.computeVertexNormals();
    const sm=mat(farve); sm.side=THREE.DoubleSide; skygge(new THREE.Mesh(side,sm));
  }
  function vaeg(pts,h,t,bund,farve){
    for(let i=1;i<pts.length;i++){ const [x1,z1]=pts[i-1], [x2,z2]=pts[i], len=Math.hypot(x2-x1,z2-z1);
      const o=skygge(new THREE.Mesh(new THREE.BoxGeometry(len+t,h,t),mat(farve)));
      o.position.set((x1+x2)/2,bund+h/2,(z1+z2)/2); o.rotation.y=-Math.atan2(z2-z1,x2-x1); }
  }
  for(const e of m?.e||[]){
    const h=e.h??.6, bund=e.b??0;
    if(e.r){ const [x,y,w,hh]=e.r; e.p=[[x,y],[x+w,y],[x+w,y+hh],[x,y+hh]]; }
    if(e.p){ const pts=e.p.map(P); prisme(pts,bund+h,bund,e.f); if(e.g) gulve.push({pts,y:bund+h}); }
    else if(e.l) vaeg(e.l.map(P),h,L(e.t||m.w/150),bund,e.f);
    else if(e.c){ const [cx,cz]=P(e.c), r=L(e.c[2]), o=skygge(new THREE.Mesh(new THREE.CylinderGeometry(r,r*.9,h,20),mat(e.f??0x6b4426)));
      o.position.set(cx,bund+h/2,cz);
      const omrids=Array.from({length:20},(_,i)=>[cx+r*Math.cos(i/20*2*Math.PI),cz+r*Math.sin(i/20*2*Math.PI)]); prisme(omrids,bund+h+.01,bund+h,e.f); }
    else if(e.trae){ const [cx,cz]=P(e.trae), r=L(e.trae[2]);
      const s=skygge(new THREE.Mesh(new THREE.CylinderGeometry(r*.12,r*.18,1.2,8),mat(0x5b3b22))); s.position.set(cx,.6,cz);
      const blad=new THREE.MeshLambertMaterial({color:e.f??0x4f8a5b,transparent:true,opacity:.9,flatShading:true});
      for(const [dx,dy,dz,k] of [[0,.35,0,.72],[-.45,0,.2,.5],[.42,.05,-.25,.55],[.15,-.05,.45,.45],[-.2,.1,-.45,.45]]){
        const b=skygge(new THREE.Mesh(new THREE.IcosahedronGeometry(r*k,1),blad)); b.position.set(cx+dx*r,1.2+r*(.35+dy*.6),cz+dz*r); trae.push(b); } }
    else if(e.sten){ const [cx,cz]=P(e.sten), r=L(e.sten[2]), o=skygge(new THREE.Mesh(new THREE.DodecahedronGeometry(r,0),mat(e.f??0x6f6a63))); o.position.set(cx,bund+r*.4,cz); o.scale.y=.7; }
  }
  const inde=(x,z,pts)=>{ let i=false; for(let a=0,b=pts.length-1;a<pts.length;b=a++){ const [xa,za]=pts[a],[xb,zb]=pts[b]; if((za>z)!==(zb>z) && x<(xb-xa)*(z-za)/(zb-za)+xa) i=!i; } return i; };
  const hoejde=(x,z)=>gulve.reduce((y,g)=>inde(x,z,g.pts)?Math.max(y,g.y):y,0);

  // ---------- Brikker: en malet figur med holdfarve om soklen; monstre med numre får et lille mærke over hovedet ----------
  const brikker=new Map();
  function maerke(tekst,pc){
    const c=document.createElement("canvas"); c.width=c.height=96; const g=c.getContext("2d");
    g.fillStyle=pc?"#4a321b":"#6e1b14"; g.beginPath(); g.arc(48,48,44,0,7); g.fill(); g.lineWidth=6; g.strokeStyle=pc?"#e9c675":"#d8d0c0"; g.stroke();
    g.fillStyle="#fbeecb"; g.font=(tekst.length>2?38:52)+"px MedievalSharp, serif"; g.textAlign="center"; g.textBaseline="middle"; g.fillText(tekst,48,52);
    const tx=new THREE.CanvasTexture(c); tx.colorSpace=THREE.SRGBColorSpace;
    return new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true}));
  }
  function lavBrik(t){
    const g=new THREE.Group(), s=t.size||1, type=figurType(t.name,t.kind,t.char);
    // Den malede figur vender altid mod kameraet og står med sin sokkel midt på brikken
    const figur=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,alphaTest:.05,color:t.dead?0x6f6a66:0xffffff}));
    figur.userData={faelles:true}; figur.renderOrder=2; figur.position.y=t.dead?.4*s:.18*s; figur.visible=false;
    g.add(figur);
    const tekst=t.kind==="pc"?(type==="helt"?t.tekst:""):(t.name.match(/\d+$/)?.[0]||(type==="udyr"?t.tekst:""));
    const nr=tekst&&!t.dead?maerke(tekst,t.kind==="pc"):null;
    if(nr){ nr.scale.set(.42,.42,1); nr.visible=false; g.add(nr); }
    const farve="#"+(t.dead?0x555050:FARVE[t.kind]).toString(16).padStart(6,"0");
    brikTekstur(type,farve,t.sel?"#ffffff":t.tur?"#ffd23f":"").then(b=>{
      const k=.8*s/BRED;
      figur.userData.billede=b; figur.material.map=b.tx; figur.material.needsUpdate=true; figur.scale.set(b.w*k,b.h*k,1);
      if(t.dead){ figur.material.rotation=Math.PI/2; figur.center.set(.5,.5); } else figur.center.set(b.cx/b.w,(LUFT+MIDT)/b.h);
      // Mærket hænges op i samme punkt som figuren, så det står over hovedet fra alle vinkler
      if(nr){ nr.position.y=figur.position.y; nr.center.set(.5,.5-(b.top*k+.18)/.42); nr.visible=true; }
      figur.visible=true; tegn();
    });
    if(t.hid||t.dead) g.traverse(o=>{ if(o.material){ o.material.transparent=true; o.material.opacity*=t.hid?.45:.65; o.material.alphaTest=.02; o.castShadow=false; } });
    g.userData={id:t.id,t,noegle:noegle(t)}; scene.add(g); return g;
  }
  const noegle=t=>JSON.stringify([t.name,t.kind,t.char,t.size,t.dead,t.hid,t.tur,t.sel,t.egen]);
  const fjern=o=>{ scene.remove(o); o.traverse(x=>{ x.geometry?.dispose(); if(!x.userData.faelles) x.material?.map?.dispose(); x.material?.dispose(); }); };
  const stil=(g,x,y)=>{ const s=g.userData.t.size||1, wx=x+s/2, wz=y+s/2; g.position.set(wx,hoejde(wx,wz),wz); };
  let traek=null;
  function opdater(liste){
    const set=new Set(liste.map(t=>t.id));
    for(const [id,g] of brikker) if(!set.has(id)){ fjern(g); brikker.delete(id); }
    for(const t of liste){ let g=brikker.get(t.id);
      if(g&&g.userData.noegle!==noegle(t)){ fjern(g); g=null; }
      if(!g){ g=lavBrik(t); brikker.set(t.id,g); }
      g.userData.t=t; if(traek?.id!==t.id) stil(g,t.x,t.y); }
    tegn();
  }

  // ---------- Rækkevidde og målebånd: tegnet på et gennemsigtigt lag, der altid kan ses ----------
  const PX=Math.max(8,Math.min(48,Math.floor(2048/Math.max(cols,rows))));
  const lagC=document.createElement("canvas"); lagC.width=cols*PX; lagC.height=rows*PX;
  const lagT=new THREE.CanvasTexture(lagC); lagT.colorSpace=THREE.SRGBColorSpace;
  const lag=new THREE.Mesh(new THREE.PlaneGeometry(cols,rows),new THREE.MeshBasicMaterial({map:lagT,transparent:true,depthTest:false,depthWrite:false}));
  lag.rotation.x=-Math.PI/2; lag.position.set(cols/2,.05,rows/2); lag.renderOrder=1; lag.userData.lag=true; lag.visible=false; scene.add(lag);
  let skilt=null, sidst="";
  function visMaal({omraade:o,linje:l,felter:f}){
    const noegle=JSON.stringify([o,l,f]); if(noegle===sidst) return; sidst=noegle;
    const g=lagC.getContext("2d"); g.clearRect(0,0,lagC.width,lagC.height); g.setLineDash([]);
    if(o){ g.fillStyle="rgba(255,210,63,.2)"; g.strokeStyle="#ffd23f"; g.lineWidth=PX*.1; const a=[(o.x-o.n)*PX,(o.y-o.n)*PX,(o.s+2*o.n)*PX,(o.s+2*o.n)*PX]; g.fillRect(...a); g.strokeRect(...a); }
    if(f){ g.fillStyle="rgba(255,72,32,.45)"; g.strokeStyle="#ff6a3d"; g.lineWidth=PX*.06; for(const [x,y] of f){ g.fillRect(x*PX,y*PX,PX,PX); g.strokeRect(x*PX,y*PX,PX,PX); } }
    if(skilt){ scene.remove(skilt); skilt.material.map.dispose(); skilt.material.dispose(); skilt=null; }
    if(l){ const p=t=>[t.x+(t.size||1)/2,t.y+(t.size||1)/2], [x1,y1]=p(l.a), [x2,y2]=p(l.b);
      g.strokeStyle=g.fillStyle="#fff"; g.lineWidth=PX*.14; g.shadowColor="#1d1007"; g.shadowBlur=PX*.2;
      g.setLineDash([PX*.4,PX*.2]); g.beginPath(); g.moveTo(x1*PX,y1*PX); g.lineTo(x2*PX,y2*PX); g.stroke();
      for(const [x,y] of [[x1,y1],[x2,y2]]){ g.beginPath(); g.arc(x*PX,y*PX,PX*.18,0,7); g.fill(); }
      g.shadowBlur=0;
      const c=document.createElement("canvas"); c.width=384; c.height=72; const q=c.getContext("2d");
      q.fillStyle="rgba(29,16,7,.9)"; q.beginPath(); q.roundRect(2,2,380,68,30); q.fill(); q.strokeStyle="#e9c675"; q.lineWidth=4; q.stroke();
      q.fillStyle="#fbeecb"; q.font="38px MedievalSharp, serif"; q.textAlign="center"; q.textBaseline="middle"; q.fillText(l.tekst,192,39);
      const tx=new THREE.CanvasTexture(c); tx.colorSpace=THREE.SRGBColorSpace;
      skilt=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthTest:false,sizeAttenuation:false}));
      skilt.scale.set(.2,.0375,1); skilt.position.set((x1+x2)/2,.9,(y1+y2)/2); skilt.renderOrder=3; scene.add(skilt);
    }
    lag.visible=!!(o||l||f); lagT.needsUpdate=true; tegn();
  }

  const igang=new Set();
  const kast=e=>{ const ryd=effekt3d(THREE,scene,tegn,e,hoejde); igang.add(ryd); };

  // ---------- Kamera ----------
  const styr=new OrbitControls(kamera,dom);
  styr.maxPolarAngle=1.35; styr.minDistance=4; styr.maxDistance=R*2.4; styr.screenSpacePanning=false;
  function visning(ovenfra){
    styr.target.set(cols/2,0,rows/2);
    const halv=Math.tan(kamera.fov*Math.PI/360), d=Math.max(rows/2/halv,cols/2/(halv*kamera.aspect))*(ovenfra?1.05:.98);
    const v=ovenfra?.001:.72; kamera.position.set(cols/2,Math.cos(v)*d,rows/2+Math.sin(v)*d); styr.update(); tegn();
  }
  styr.addEventListener("change",tegn);
  let set_=false;
  const maal=()=>{ const w=el.clientWidth, h=el.clientHeight; if(!w||!h) return; renderer.setSize(w,h,false); kamera.aspect=w/h; kamera.updateProjectionMatrix(); if(!set_){ set_=true; visning(false); } else tegn(); };
  const obs=new ResizeObserver(maal); obs.observe(el); maal();

  // ---------- Træk og tryk ----------
  const straale=new THREE.Raycaster(), mus=new THREE.Vector2(), plan=new THREE.Plane(new THREE.Vector3(0,1,0),0), punkt=new THREE.Vector3();
  const sigt=e=>{ const r=dom.getBoundingClientRect(); mus.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1); straale.setFromCamera(mus,kamera); };
  const ramtBrik=()=>{ let bedst=null; for(const g of brikker.values()){ const h=straale.intersectObject(g,true).find(synlig); if(h&&(!bedst||h.distance<bedst.d)) bedst={g,d:h.distance}; } return bedst?.g; };
  let ned=null;
  // Fanges før kamerastyringen, så et træk i en brik ikke også drejer brættet
  el.addEventListener("pointerdown",e=>{
    if(e.button) return; sigt(e); ned={x:e.clientX,y:e.clientY,pid:e.pointerId};
    const g=ramtBrik(); if(!g) return;
    ned.brik=g.userData.id;
    if(g.userData.t.egen){ styr.enabled=false; traek={id:g.userData.id,g,flyttet:false,felt:""}; plan.constant=-g.position.y; try{ el.setPointerCapture(e.pointerId); }catch{} }
  },true);
  el.addEventListener("pointermove",e=>{
    if(!traek||!ned||e.pointerId!==ned.pid) return;
    if(!traek.flyttet&&Math.hypot(e.clientX-ned.x,e.clientY-ned.y)<6) return;
    traek.flyttet=true; sigt(e); if(straale.ray.intersectPlane(plan,punkt)){ traek.g.position.x=punkt.x; traek.g.position.z=punkt.z;
      const s=traek.g.userData.t.size||1, fx=Math.max(0,Math.min(cols-s,Math.round(punkt.x-s/2))), fy=Math.max(0,Math.min(rows-s,Math.round(punkt.z-s/2)));
      if(traek.felt!==fx+","+fy){ traek.felt=fx+","+fy; onTraek?.(traek.id,fx,fy); }
      tegn(); }
  },true);
  const slut=e=>{
    if(!ned||e.pointerId!==ned.pid) return;
    const tr=traek, n=ned; traek=null; ned=null; styr.enabled=true;
    if(tr?.flyttet){ const s=tr.g.userData.t.size||1; onTraek?.(tr.id,null);
      if(e.type==="pointercancel") stil(tr.g,tr.g.userData.t.x,tr.g.userData.t.y), tegn();
      else onFlyt(tr.id,Math.round(tr.g.position.x-s/2),Math.round(tr.g.position.z-s/2));
      return; }
    if(e.type==="pointercancel"||Math.hypot(e.clientX-n.x,e.clientY-n.y)>=6) return;
    if(n.brik) return onValg(n.brik);
    sigt(e); const h=straale.intersectObjects(scene.children.filter(o=>o.isMesh&&!o.userData.lag&&!trae.includes(o)),false)[0];
    if(h) onFelt(Math.floor(h.point.x),Math.floor(h.point.z));
  };
  el.addEventListener("pointerup",slut,true); el.addEventListener("pointercancel",slut,true);

  return {
    el, opdater, visning, effekt:kast, tern, maal:visMaal,
    traekker:()=>!!traek,
    luk(){ for(const ryd of igang) ryd(); obs.disconnect(); styr.dispose(); for(const g of brikker.values()) fjern(g); scene.traverse(x=>{ x.geometry?.dispose(); x.material?.dispose?.(); }); tekstur.dispose(); ternTekstur?.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.innerHTML=""; }
  };
}
