// 3D-spillepladen: kortet er gulvet, og modellen (vægge, dæk, kasser, træer) rejses oven på det.
// Modellen er lavet ud fra kortet og ligger i databasen sammen med det, aldrig i repoet.
// Mål i modellen: x og y i pixels på et referencebillede (m.w × m.h), højder i felter (1 felt = 1,5 m).
import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";

const MOERK=0x3b2617, FARVE={pc:0xd9b25a, monster:0x9c2b22};

export function laesModel(tekst){
  try{ const m=typeof tekst==="string"?JSON.parse(tekst):tekst; return m&&m.w>0&&m.h>0&&Array.isArray(m.e)?m:null; }catch{ return null; }
}

export function lav3d(el,{img,cols,rows,model,ud,onValg,onFlyt,onFelt}){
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
  const tekstur=new THREE.TextureLoader().load(img,()=>tegn());
  tekstur.colorSpace=THREE.SRGBColorSpace; tekstur.anisotropy=renderer.capabilities.getMaxAnisotropy();
  const kortMat=new THREE.MeshLambertMaterial({map:tekstur,side:THREE.DoubleSide});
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

  // ---------- Brikker: en sokkel og et stående skilt, der altid vender mod kameraet ----------
  const brikker=new Map(), billeder=new Map();
  function skilt(t){
    const c=document.createElement("canvas"); c.width=c.height=192; const g=c.getContext("2d");
    const tx=new THREE.CanvasTexture(c); tx.colorSpace=THREE.SRGBColorSpace;
    const maal=billede=>{
      g.clearRect(0,0,192,192); g.save(); g.beginPath(); g.arc(96,96,88,0,7); g.clip();
      g.fillStyle=t.kind==="pc"?"#4a321b":"#6e1b14"; g.fillRect(0,0,192,192);
      if(billede){ const s=Math.max(192/billede.width,192/billede.height); g.drawImage(billede,(192-billede.width*s)/2,(192-billede.height*s)*.3,billede.width*s,billede.height*s); }
      else { g.fillStyle="#fbeecb"; g.font="84px MedievalSharp, serif"; g.textAlign="center"; g.textBaseline="middle"; g.fillText(t.tekst,96,102); }
      g.restore(); g.lineWidth=10; g.strokeStyle=t.kind==="pc"?"#e9c675":"#d8d0c0"; g.beginPath(); g.arc(96,96,87,0,7); g.stroke(); tx.needsUpdate=true; tegn();
    };
    maal(null);
    if(t.billede){ let i=billeder.get(t.billede); if(!i){ i=new Image(); i.src=t.billede; billeder.set(t.billede,i); }
      if(i.complete&&i.naturalWidth) maal(i); else i.addEventListener("load",()=>maal(i),{once:true}); }
    return tx;
  }
  function lavBrik(t){
    const g=new THREE.Group(), s=t.size||1;
    const sokkel=new THREE.Mesh(new THREE.CylinderGeometry(.4*s,.44*s,.14,32),new THREE.MeshLambertMaterial({color:t.dead?0x555050:FARVE[t.kind],transparent:true}));
    sokkel.position.y=.07; sokkel.castShadow=true;
    const figur=new THREE.Sprite(new THREE.SpriteMaterial({map:skilt(t),transparent:true}));
    figur.scale.set(.95*s,.95*s,1); figur.position.y=t.dead?.25:.14+.5*s;
    if(t.dead) figur.material.color.set(0x777777);
    for(const o of [sokkel.material,figur.material]) o.opacity=t.hid?.45:t.dead?.55:1;
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.52*s,.05,8,40),new THREE.MeshBasicMaterial({color:t.sel?0xffffff:0xffd23f}));
    ring.rotation.x=Math.PI/2; ring.position.y=.1; ring.visible=!!(t.sel||t.tur);
    g.add(sokkel,figur,ring); g.userData={id:t.id,t,noegle:noegle(t)}; scene.add(g); return g;
  }
  const noegle=t=>JSON.stringify([t.name,t.kind,t.size,t.dead,t.hid,t.tur,t.sel,t.billede,t.egen]);
  const fjern=o=>{ scene.remove(o); o.traverse(x=>{ x.geometry?.dispose(); x.material?.map?.dispose(); x.material?.dispose(); }); };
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
  const ramtBrik=()=>{ let bedst=null; for(const g of brikker.values()){ const h=straale.intersectObject(g,true)[0]; if(h&&(!bedst||h.distance<bedst.d)) bedst={g,d:h.distance}; } return bedst?.g; };
  let ned=null;
  // Fanges før kamerastyringen, så et træk i en brik ikke også drejer brættet
  el.addEventListener("pointerdown",e=>{
    if(e.button) return; sigt(e); ned={x:e.clientX,y:e.clientY,pid:e.pointerId};
    const g=ramtBrik(); if(!g) return;
    ned.brik=g.userData.id;
    if(g.userData.t.egen){ styr.enabled=false; traek={id:g.userData.id,g,flyttet:false}; plan.constant=-g.position.y; try{ el.setPointerCapture(e.pointerId); }catch{} }
  },true);
  el.addEventListener("pointermove",e=>{
    if(!traek||!ned||e.pointerId!==ned.pid) return;
    if(!traek.flyttet&&Math.hypot(e.clientX-ned.x,e.clientY-ned.y)<6) return;
    traek.flyttet=true; sigt(e); if(straale.ray.intersectPlane(plan,punkt)){ traek.g.position.x=punkt.x; traek.g.position.z=punkt.z; tegn(); }
  },true);
  const slut=e=>{
    if(!ned||e.pointerId!==ned.pid) return;
    const tr=traek, n=ned; traek=null; ned=null; styr.enabled=true;
    if(tr?.flyttet){ const s=tr.g.userData.t.size||1;
      if(e.type==="pointercancel") stil(tr.g,tr.g.userData.t.x,tr.g.userData.t.y), tegn();
      else onFlyt(tr.id,Math.round(tr.g.position.x-s/2),Math.round(tr.g.position.z-s/2));
      return; }
    if(e.type==="pointercancel"||Math.hypot(e.clientX-n.x,e.clientY-n.y)>=6) return;
    if(n.brik) return onValg(n.brik);
    sigt(e); const h=straale.intersectObjects(scene.children.filter(o=>o.isMesh&&!trae.includes(o)),false)[0];
    if(h) onFelt(Math.floor(h.point.x),Math.floor(h.point.z));
  };
  el.addEventListener("pointerup",slut,true); el.addEventListener("pointercancel",slut,true);

  return {
    el, opdater, visning,
    traekker:()=>!!traek,
    luk(){ obs.disconnect(); styr.dispose(); for(const g of brikker.values()) fjern(g); scene.traverse(x=>{ x.geometry?.dispose(); x.material?.dispose?.(); }); tekstur.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.innerHTML=""; }
  };
}
