// Spell-animationer på kampkortet. En effekt er {type, fra, til, r}: punkter i felter [x,y], r = områdets radius i felter.
// effekt3d tegner i 3D-scenen; effektFlad tegner oven på det flade kort.

// farve, kernefarve og form
export const EFFEKT={
  ild:{f:"#ff6a1f",k:"#ffe08a",form:"kugle"}, kulde:{f:"#59c8ff",k:"#e8fbff",form:"kugle"}, kraft:{f:"#b06bff",k:"#f4e6ff",form:"kugle"},
  gift:{f:"#6fd33a",k:"#e6ffb0",form:"kugle"}, moerk:{f:"#5b1f7a",k:"#c89bff",form:"kugle"}, magi:{f:"#ffd23f",k:"#fff7d6",form:"kugle"},
  lyn:{f:"#7fb6ff",k:"#ffffff",form:"lyn"}, lys:{f:"#ffe27a",k:"#ffffff",form:"soejle"}, hel:{f:"#58e08a",k:"#eafff0",form:"gnister"},
  skjold:{f:"#62a8ff",k:"#dcecff",form:"kuppel"}, torden:{f:"#cfd8ff",k:"#ffffff",form:"ringe"}
};
const rolig=()=>window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function effekt3d(THREE,scene,tegn,{type,fra,til,r=0},hoejde){
  const e=EFFEKT[type]||EFFEKT.magi, ting=[], glimt=glod(THREE,e);
  const P=p=>new THREE.Vector3(p[0],hoejde(p[0],p[1])+.8,p[1]), maal=P(til), start=fra?P(fra):maal.clone().add(new THREE.Vector3(0,6,0));
  const stor=Math.max(1,r);
  const tilfoej=o=>{ o.userData.lag=true; o.renderOrder=4; scene.add(o); ting.push(o); return o; };
  const sprite=(s,farve)=>{ const o=new THREE.Sprite(new THREE.SpriteMaterial({map:glimt,color:farve||0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false})); o.scale.setScalar(s); return tilfoej(o); };
  const flade=(geo,farve,op)=>tilfoej(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:farve,transparent:true,opacity:op,side:THREE.DoubleSide,depthTest:false,depthWrite:false})));
  const ring=()=>{ const o=flade(new THREE.RingGeometry(.82,1,48),e.f,0); o.rotation.x=-Math.PI/2; o.position.set(maal.x,maal.y-.7,maal.z); return o; };
  const gnister=n=>Array.from({length:n},()=>{ const o=sprite(.25+Math.random()*.35); const a=Math.random()*7, b=Math.random(); o.userData.v=[Math.cos(a)*(.3+b),Math.random(),Math.sin(a)*(.3+b)]; o.visible=false; return o; });

  // Hver form er en liste af trin: [varighed i ms, funktion(t fra 0 til 1)]
  const trin=[];
  const brag=(radius,ms=650)=>{ const g=gnister(36), s=sprite(.1), o=ring();
    trin.push([ms,t=>{ const u=1-(1-t)**3; s.position.copy(maal); s.scale.setScalar(radius*2.6*u+.4); s.material.opacity=1-t;
      o.scale.setScalar(radius*u+.1); o.material.opacity=.9*(1-t*t);
      for(const p of g){ p.visible=true; const [x,y,z]=p.userData.v; p.position.set(maal.x+x*radius*u,maal.y+y*1.6*u-t*t*.9,maal.z+z*radius*u); p.material.opacity=1-t; } }]); };

  if(e.form==="kugle"){
    const k=sprite(.9), hale=Array.from({length:9},(_,i)=>sprite(.7-i*.06)), tid=fra?Math.max(350,Math.min(900,start.distanceTo(maal)*70)):400;
    const sted=t=>start.clone().lerp(maal,t).add(new THREE.Vector3(0,Math.sin(Math.PI*t)*(fra?1.2:0),0));
    trin.push([tid,t=>{ k.position.copy(sted(t)); hale.forEach((h,i)=>{ const u=Math.max(0,t-(i+1)*.035); h.position.copy(sted(u)); h.material.opacity=.7-i*.07; }); }]);
    trin.push([1,()=>{ k.visible=false; hale.forEach(h=>h.visible=false); }]);
    brag(stor);
  } else if(e.form==="lyn"){
    const linjer=[0,1,2].map(i=>tilfoej(new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:i?e.f:e.k,transparent:true,depthTest:false,blending:THREE.AdditiveBlending}))));
    const knaek=()=>{ for(const [i,l] of linjer.entries()){ const pts=[]; for(let j=0;j<=14;j++){ const p=start.clone().lerp(maal,j/14); if(j&&j<14) p.add(new THREE.Vector3((Math.random()-.5)*(.5+i*.3),(Math.random()-.5)*(.5+i*.3),(Math.random()-.5)*(.5+i*.3))); pts.push(p); } l.geometry.setFromPoints(pts); l.visible=true; } };
    let sidst=-1;
    trin.push([420,t=>{ const n=Math.floor(t*7); if(n!==sidst){ sidst=n; knaek(); } linjer.forEach(l=>l.material.opacity=n%3===2?.35:1); }]);
    trin.push([1,()=>linjer.forEach(l=>l.visible=false)]);
    brag(stor,500);
  } else if(e.form==="soejle"){
    const c=flade(new THREE.CylinderGeometry(.45*stor,.55*stor,9,24,1,true),e.f,0); c.position.set(maal.x,maal.y+3.6,maal.z); c.material.blending=THREE.AdditiveBlending;
    trin.push([450,t=>{ c.material.opacity=.55*t; c.scale.x=c.scale.z=1.6-.6*t; }]);
    brag(stor,700);
    trin.push([250,t=>{ c.material.opacity=.55*(1-t); }]);
    const gl=trin.at(-2); const gl_f=gl[1]; gl[1]=t=>{ gl_f(t); c.material.opacity=.55*(1-t*.6); };
  } else if(e.form==="gnister"){
    const g=gnister(30), o=ring();
    trin.push([1600,t=>{ o.scale.setScalar(.4+stor*.6*Math.min(1,t*3)); o.material.opacity=.8*(1-t);
      g.forEach((p,i)=>{ const u=(t*1.6-i/50); p.visible=u>0&&u<1; const a=i*.9+t*5; p.position.set(maal.x+Math.cos(a)*.55*stor,maal.y-.7+u*2.2,maal.z+Math.sin(a)*.55*stor); p.material.opacity=1-u; }); }]);
  } else if(e.form==="kuppel"){
    const k=flade(new THREE.SphereGeometry(.85*stor,32,16,0,Math.PI*2,0,Math.PI/2),e.f,0), traad=flade(new THREE.SphereGeometry(.87*stor,12,6,0,Math.PI*2,0,Math.PI/2),e.k,0); traad.material.wireframe=true;
    k.position.set(maal.x,maal.y-.7,maal.z); traad.position.copy(k.position);
    trin.push([1700,t=>{ const u=Math.min(1,t*4), ud=Math.min(1,(1-t)*3); k.scale.setScalar(u); traad.scale.setScalar(u); traad.rotation.y=t*3; k.material.opacity=.3*ud; traad.material.opacity=.7*ud; }]);
  } else {
    const ringe=[ring(),ring(),ring()];
    trin.push([1100,t=>ringe.forEach((o,i)=>{ const u=t*1.6-i*.3, vis=u>0&&u<1; o.visible=vis; if(vis){ o.scale.setScalar(stor*1.3*u+.2); o.material.opacity=1-u; } })]);
  }
  if(rolig()){ trin.length=0; const s=sprite(stor*2.2,e.f); s.position.copy(maal); trin.push([700,()=>{}]); }

  let i=0, t0=performance.now(), slut=false;
  const ryd=()=>{ slut=true; for(const o of ting){ scene.remove(o); o.geometry?.dispose?.(); o.material.dispose(); } glimt.dispose(); };
  (function billede(nu){
    if(slut) return;
    nu=nu||performance.now();
    while(i<trin.length&&nu-t0>=trin[i][0]){ trin[i][1](1); t0+=trin[i][0]; i++; }
    if(i>=trin.length){ ryd(); return tegn(); }
    trin[i][1](Math.max(0,(nu-t0)/trin[i][0])); tegn(); requestAnimationFrame(billede);
  })();
  return ryd;
}
function glod(THREE,e){
  const c=document.createElement("canvas"); c.width=c.height=64; const g=c.getContext("2d"), r=g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,e.k); r.addColorStop(.35,e.f); r.addColorStop(1,"rgba(0,0,0,0)"); g.fillStyle=r; g.fillRect(0,0,64,64);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}

// Det flade kort: en glødende kugle fra afsenderen til målet og et brag i områdets størrelse
export function effektFlad(bane,cols,rows,{type,fra,til,r=0}){
  const e=EFFEKT[type]||EFFEKT.magi, b=bane.getBoundingClientRect(), felt=b.width/cols;
  const lag=document.createElement("div"); lag.setAttribute("aria-hidden","true");
  lag.style.cssText=`position:fixed;left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px;pointer-events:none;z-index:50;overflow:hidden`;
  document.body.appendChild(lag);
  const plet=(p,d)=>{ const o=document.createElement("div");
    o.style.cssText=`position:absolute;left:${p[0]/cols*100}%;top:${p[1]/rows*100}%;width:${d}px;height:${d}px;margin:${-d/2}px 0 0 ${-d/2}px;border-radius:50%;background:radial-gradient(circle,${e.k} 0,${e.f} 40%,transparent 70%)`;
    lag.appendChild(o); return o; };
  const d=Math.max(1,r)*2*felt*1.3, brag=()=>plet(til,d).animate([{transform:"scale(.1)",opacity:1},{transform:"scale(1)",opacity:0}],{duration:900,easing:"ease-out",fill:"forwards"}).finished;
  const flyv=fra&&!rolig()&&["kugle","lyn"].includes(e.form);
  const forloeb=flyv
    ? plet(fra,felt*1.4).animate([{left:fra[0]/cols*100+"%",top:fra[1]/rows*100+"%"},{left:til[0]/cols*100+"%",top:til[1]/rows*100+"%"}],{duration:e.form==="lyn"?180:600,fill:"forwards"}).finished.then(()=>{ lag.innerHTML=""; return brag(); })
    : brag();
  forloeb.finally(()=>lag.remove());
}
