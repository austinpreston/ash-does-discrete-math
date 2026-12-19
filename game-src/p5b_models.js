
/* 5b: procedural characters and Pokémon (animated, shadow-casting) */
const MATC={};
function mat(c,o){const k=c+(o?JSON.stringify(o):'');return MATC[k]||(MATC[k]=new THREE.MeshStandardMaterial(Object.assign({color:C(c),roughness:.75,metalness:0},o||{})));}
const SPH=new THREE.SphereGeometry(1,32,24),BOXG=new THREE.BoxGeometry(1,1,1),CONE=new THREE.ConeGeometry(1,1,24);
/* rim light + inverted-hull outline for characters */
const OUTM=new THREE.ShaderMaterial({side:THREE.BackSide,fog:false,uniforms:{th:{value:.022},col:{value:new THREE.Color('#0c1018')}},
 vertexShader:'uniform float th;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);mv.xyz+=n*th;gl_Position=projectionMatrix*mv;}',
 fragmentShader:'uniform vec3 col;void main(){gl_FragColor=vec4(col,1.);}'});
function rimify(m){if(!m||!m.isMeshStandardMaterial||m.userData.rim)return;m.userData.rim=1;
  m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float rim=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),3.);totalEmissiveRadiance+=rim*vec3(.5,.6,.85)*.2;}');};
  m.customProgramCacheKey=()=>'rim';}
function stylize(root,outline){const add=[];root.traverse(o=>{if(!o.isMesh||o.userData.noOutline)return;const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(rimify);
  if(outline&&!ms.some(m=>m.transparent)&&o.geometry.attributes.normal)add.push(o);});
  for(const o of add){const h=new THREE.Mesh(o.geometry,OUTM);h.userData.noOutline=true;h.castShadow=false;h.receiveShadow=false;o.add(h);}}
function put(geo,m,x,y,z,parent,sx,sy,sz){const e=new THREE.Mesh(geo,m);e.position.set(x,y,z);if(sx!==undefined)e.scale.set(sx,sy===undefined?sx:sy,sz===undefined?sx:sz);e.castShadow=true;if(parent)parent.add(e);return e;}
const ell=(m,sx,sy,sz,x,y,z,p)=>put(SPH,m,x,y,z,p,sx,sy,sz);
const bx=(m,w,h,d,x,y,z,p)=>put(BOXG,m,x,y,z,p,w,h,d);

/* ---------- humans ---------- */
function mkPerson(o){
  o=o||{};const g=new THREE.Group(),sk=mat(o.skin||'#f2c9a0',{roughness:.55}),jm=mat(o.jacket||'#2a62d0',{roughness:.6}),pm=mat(o.pants||'#4b5a88'),shm=mat(o.shoes||'#2a2a30');
  const body=new THREE.Group();g.add(body);
  function limb(w,h,d,m,x,y,parent,hand){const p=new THREE.Group();p.position.set(x,y,0);bx(m,w,h,d,0,-h/2,0,p);if(hand){ell(hand,.085,.085,.085,0,-h-.01,0,p);}parent.add(p);return p;}
  const lLeg=limb(.2,.84,.22,pm,-.13,.88,g),rLeg=limb(.2,.84,.22,pm,.13,.88,g);bx(shm,.23,.11,.34,0,-.81,.05,lLeg);bx(shm,.23,.11,.34,0,-.81,.05,rLeg);
  bx(jm,.54,.6,.31,0,1.18,0,body);if(o.shirt!==null)bx(mat(o.shirt||'#f4f4f4'),.24,.5,.02,0,1.2,.16,body);
  const lArm=limb(.14,.6,.17,jm,-.34,1.45,body,sk),rArm=limb(.14,.6,.17,jm,.34,1.45,body,sk);
  const head=new THREE.Group();head.position.y=1.63;body.add(head);
  ell(sk,.19,.2,.19,0,0,0,head);ell(mat('#111'),.026,.03,.02,-.07,.02,.17,head);ell(mat('#111'),.026,.03,.02,.07,.02,.17,head);
  if(o.hair!==null)ell(mat(o.hair||'#2a2018'),.205,.19,.2,0,.05,-.035,head);
  if(o.hat==='cap'||o.hat===undefined&&!o.nohat){const cm=mat(o.cap||'#e03030',{roughness:.5});const dome=put(new THREE.SphereGeometry(1,16,10,0,TAU,0,Math.PI/2),cm,0,.07,0,head,.215,.2,.215);bx(mat(o.brim||'#f6f6f6'),.26,.025,.2,0,.075,.2,head);bx(mat('#f6f6f6'),.1,.07,.02,0,.15,.205,head);}
  if(o.hat==='crown')bx(mat('#f2c230',{metalness:.6,roughness:.3}),.28,.08,.28,0,.25,0,head);
  if(o.hat==='spiky'){for(let i=-2;i<=2;i++)put(CONE,mat(o.hair||'#6a4a2a'),i*.07,.26,-.02,head,.06,.16,.06);}
  if(o.pack!==null&&o.pack!=='none')bx(mat(o.pack||'#e8a020'),.38,.44,.17,0,1.2,-.24,body);
  if(o.cape)bx(mat(o.cape),.5,.9,.04,0,1.0,-.2,body);
  if(o.emblem){const t=canvasTex(64,64,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='#e22';c.font='bold 52px sans-serif';c.textAlign='center';c.fillText('R',32,52);});put(new THREE.PlaneGeometry(.22,.22),new THREE.MeshBasicMaterial({map:t}),0,1.2,.17,body);}
  g.scale.setScalar(o.scale||1);
  let ph=Math.random()*6;
  stylize(g,!!o.outline);
  return{g,body,head,lLeg,rLeg,lArm,rArm,update(speed,t,dt){const k=Math.min(1,speed/1.6),sw=Math.sin(t*(7+speed*.9)+ph)*.95*k,idle=Math.sin(t*1.6+ph)*.02;
    lLeg.rotation.x=sw;rLeg.rotation.x=-sw;lArm.rotation.x=-sw*.85;rArm.rotation.x=sw*.85;lArm.rotation.z=.05+idle;rArm.rotation.z=-.05-idle;
    body.position.y=Math.abs(Math.sin(t*(7+speed*.9)+ph))*.055*k+idle;body.rotation.x=.12*Math.min(1,speed/6);head.rotation.y=Math.sin(t*.8+ph)*.15*(1-k);}};
}
function mkAsh(){return mkPerson({hat:'cap',cap:'#e03030',jacket:'#2c66d8',shirt:'#f4f4f4',pants:'#4b5a88',hair:'#2a2018',pack:'#e8a020',outline:true});}
function npcLook3(n){
  if(n.kind==='oak')return{jacket:'#f4f4f4',shirt:'#8a6a4a',pants:'#7a6a4a',hair:'#c8c8c8',hat:'none',pack:null,scale:1.02};
  if(n.kind==='gary')return{jacket:'#6a2a9a',shirt:'#222',pants:'#222',hair:'#6a4a2a',hat:'spiky',pack:null,scale:1.04};
  if(n.kind==='boss'){const rk=REG[n.reg].boss.rocket;return rk?{jacket:'#f8f8f8',shirt:'#f8f8f8',pants:'#f8f8f8',hair:'#d02030',hat:'none',pack:null,emblem:1,scale:1.12}:{jacket:'#c8a060',shirt:'#5a3a1a',pants:'#5a4a2a',hair:'#2a1a0a',hat:'crown',pack:null,cape:'#a02020',scale:1.18};}
  if(n.kind==='joy')return{jacket:'#f6b6c8',shirt:'#fff',pants:'#f6b6c8',hair:'#e87898',hat:'none',pack:null};
  if(n.kind==='clerk')return{jacket:'#3a6ad0',shirt:'#fff',pants:'#2a3a6a',hair:'#2a2018',hat:'cap',cap:'#3a6ad0',pack:null};
  const h=hashStr(n.n||'x'),cs=['#c0392b','#2980b9','#27ae60','#8e44ad','#d35400','#16a085'];
  return{jacket:cs[h%6],shirt:'#eee',pants:'#445',hair:['#432','#222','#a63','#dc8'][h>>4&3],hat:(h>>3)&1?'cap':'none',cap:cs[(h>>5)%6],pack:null};
}

/* ---------- Pokémon ---------- */
const PLAN={caterpie:'worm',metapod:'cocoon',butterfree:'flyer',weedle:'worm',kakuna:'cocoon',beedrill:'flyer',pidgey:'bird',pidgeotto:'bird',zapdos:'bird',articuno:'bird',moltres:'bird',pikachu:'rodent',raichu:'rodent',rattata:'rodent',meowth:'rodent',geodude:'rock',graveler:'rock',onix:'snake',zubat:'flyer',golbat:'flyer',paras:'rodent',clefairy:'biped',kabuto:'rodent',ekans:'snake',arbok:'snake',koffing:'floater',weezing:'floater',voltorb:'ball',magnemite:'floater',magneton:'floater',electabuzz:'biped',abra:'biped',kadabra:'biped',alakazam:'biped',gastly:'ghost',haunter:'ghost',gengar:'ghost',mrmime:'biped',drowzee:'biped',staryu:'star',starmie:'star',psyduck:'biped',seel:'seal',dewgong:'seal',slowpoke:'rodent',magikarp:'fish',gyarados:'snake',lapras:'seal',dratini:'snake',dragonair:'snake',dragonite:'biped',machoke:'biped',mewtwo:'biped',rhydon:'biped',arcanine:'rodent',exeggutor:'biped',blastoise:'biped'};
function mkPoke(key,shiny){
  const s=SP[key],plan=PLAN[key]||'rodent',g=new THREE.Group(),mats=[];
  const col=new THREE.Color(s.c);if(shiny)col.offsetHSL(.38,0,0);
  const M=(c,o)=>{const m=new THREE.MeshStandardMaterial(Object.assign({color:(c instanceof THREE.Color?c.clone():new THREE.Color(c)).convertSRGBToLinear(),roughness:.62,metalness:0},o||{}));mats.push(m);return m;};
  const base=M(col),pale=M(col.clone().lerp(new THREE.Color('#ffffff'),.55)),dark=M(col.clone().multiplyScalar(.55)),eye=M('#101018',{roughness:.2}),white=M('#ffffff');
  const I=(...a)=>{const r=ell(...a);return r;};
  const sc=clamp(.55+s.hp/95,.6,2.3);let hover=0,upd=()=>{},legs=[];
  const eyes=(p,x,y,z,r)=>{ell(white,r*1.25,r*1.25,r*.6,-x,y,z,p);ell(white,r*1.25,r*1.25,r*.6,x,y,z,p);ell(eye,r*.8,r*.9,r*.5,-x,y,z+r*.4,p);ell(eye,r*.8,r*.9,r*.5,x,y,z+r*.4,p);};
  const leg=(parent,x,y,z,w,h)=>{const p=new THREE.Group();p.position.set(x,y,z);bx(dark,w,h,w,0,-h/2,0,p);parent.add(p);legs.push(p);return p;};
  if(plan==='rodent'||plan==='seal'){
    const seal=plan==='seal';const bd=new THREE.Group();g.add(bd);const L=seal?.75:.5;
    ell(base,.42,seal?.38:.36,L,0,.55,0,bd);ell(pale,.3,.22,L*.7,0,.46,.08,bd);
    const hd=new THREE.Group();hd.position.set(0,.82,seal?.62:.42);bd.add(hd);ell(base,.3,.28,.28,0,0,0,hd);eyes(hd,.12,.05,.23,.055);ell(dark,.045,.035,.03,0,-.04,.29,hd);
    if(!seal){for(const sd of[-1,1]){const e=put(CONE,s.t==='electric'?dark:base,.16*sd,.3,-.02,hd,.09,.4,.07);e.rotation.z=-.25*sd;}
      for(const sd of[-1,1]){if(s.t==='electric')ell(M('#e84040'),.06,.06,.03,.18*sd,-.06,.18,hd);}
      for(const sd of[-1,1]){leg(bd,.2*sd,.38,.3,.13,.38);leg(bd,.2*sd,.38,-.3,.13,.38);}
      const tail=put(BOXG,s.t==='electric'?base:dark,0,.7,-.55,bd,.1,.5,.2);tail.rotation.x=-.5;upd=(t,sp)=>{legs.forEach((l,i)=>l.rotation.x=Math.sin(t*9+i*1.6)*.8*Math.min(1,sp/1.3));bd.position.y=Math.abs(Math.sin(t*9))*.07*Math.min(1,sp/1.3);tail.rotation.z=Math.sin(t*5)*.3;hd.rotation.y=Math.sin(t*.9)*.2;};}
    else{for(const sd of[-1,1]){const f=put(BOXG,dark,.4*sd,.35,.25,bd,.28,.06,.45);f.rotation.z=.4*sd;}ell(dark,.12,.1,.2,0,.55,-.85,bd);upd=(t,sp)=>{bd.position.y=Math.sin(t*2)*.04;hd.rotation.y=Math.sin(t*.9)*.25;bd.rotation.z=Math.sin(t*5)*.05*Math.min(1,sp);};}
  }else if(plan==='biped'){
    const bd=new THREE.Group();g.add(bd);ell(base,.36,.48,.3,0,.95,0,bd);ell(pale,.26,.34,.2,0,.92,.12,bd);
    const hd=new THREE.Group();hd.position.set(0,1.55,0);bd.add(hd);ell(base,.3,.3,.28,0,0,0,hd);eyes(hd,.11,.04,.22,.06);ell(dark,.06,.03,.03,0,-.1,.27,hd);
    for(const sd of[-1,1]){const e=put(CONE,base,.2*sd,.34,0,hd,.08,.34,.06);e.rotation.z=-.3*sd;}
    for(const sd of[-1,1])leg(bd,.14*sd,.55,0,.17,.55);
    const arms=[];for(const sd of[-1,1]){const a=new THREE.Group();a.position.set(.4*sd,1.2,0);bx(dark,.11,.5,.11,0,-.25,0,a);bd.add(a);arms.push(a);}
    if(s.t==='psychic'||key==='mewtwo')ell(dark,.12,.1,.3,0,.7,-.4,bd);
    upd=(t,sp)=>{const k=Math.min(1,sp/1.3);legs.forEach((l,i)=>l.rotation.x=Math.sin(t*8+i*Math.PI)*.8*k);arms.forEach((a,i)=>a.rotation.x=-Math.sin(t*8+i*Math.PI)*.6*k);bd.position.y=Math.abs(Math.sin(t*8))*.05*k+Math.sin(t*1.7)*.015;hd.rotation.y=Math.sin(t*.9)*.2;};
  }else if(plan==='bird'){
    hover=1.6;const bd=new THREE.Group();g.add(bd);ell(base,.3,.28,.5,0,.5,0,bd);ell(pale,.22,.18,.35,0,.4,.12,bd);const hd=new THREE.Group();hd.position.set(0,.78,.42);bd.add(hd);ell(base,.2,.2,.2,0,0,0,hd);eyes(hd,.08,.04,.15,.045);put(CONE,M('#f0a020'),0,-.02,.28,hd,.07,.28,.07).rotation.x=Math.PI/2;
    const crest=put(CONE,dark,0,.2,-.05,hd,.06,.3,.06);crest.rotation.x=-.5;const tail=bx(dark,.18,.04,.55,0,.5,-.6,bd);tail.rotation.x=.3;
    const wings=[];for(const sd of[-1,1]){const w=new THREE.Group();w.position.set(.25*sd,.6,0);bx(base,.8,.04,.55,.4*sd,0,0,w);bx(dark,.5,.04,.4,.95*sd,0,-.05,w);bd.add(w);wings.push(w);}
    upd=(t,sp)=>{const f=Math.sin(t*(8+sp))*.7;wings[0].rotation.z=f;wings[1].rotation.z=-f;bd.position.y=Math.sin(t*2.2)*.08;bd.rotation.x=-.12*Math.min(1,sp/3);};
  }else if(plan==='flyer'){
    hover=1.4;const bd=new THREE.Group();g.add(bd);ell(base,.17,.2,.32,0,.4,0,bd);const hd=ell(base,.17,.17,.17,0,.5,.3,bd);eyes(hd,.45,.2,.8,.3);
    const wm=M(col.clone().lerp(new THREE.Color('#ffffff'),.4),{transparent:true,opacity:.75,side:THREE.DoubleSide,roughness:.3});const wings=[];
    for(const sd of[-1,1]){const w=new THREE.Group();w.position.set(.12*sd,.5,0);const p=put(new THREE.PlaneGeometry(.8,.55),wm,.4*sd,0,0,w);p.rotation.x=-Math.PI/2;bd.add(w);wings.push(w);}
    upd=(t,sp)=>{const f=Math.sin(t*22)*.6;wings[0].rotation.z=f;wings[1].rotation.z=-f;bd.position.y=Math.sin(t*3)*.1;};
  }else if(plan==='snake'){
    const segs=[];const n=8;for(let i=0;i<n;i++){const r=.32-.02*i;const m=ell(i===0?base:(i%2?base:pale),r,r,r,0,r+.05,-i*.38,g);segs.push(m);}
    const hd=segs[0];eyes(hd,.5,.35,.75,.16);
    upd=(t,sp)=>{segs.forEach((m,i)=>{m.position.x=Math.sin(t*3-i*.7)*.22*(i/3+.3);m.position.y=(.32-.02*i)+.05+Math.sin(t*2-i)*.03;});};
  }else if(plan==='floater'){
    hover=1.1;const bd=new THREE.Group();g.add(bd);ell(base,.42,.42,.42,0,.5,0,bd);eyes(bd,.15,.1,.38,.1);ell(dark,.14,.06,.05,0,.28,.4,bd);const orb=[];
    if(s.t==='poison'){for(let i=0;i<3;i++)orb.push(ell(pale,.18,.18,.18,0,.5,0,bd));}else{for(const sd of[-1,1])orb.push(bx(M('#c8c8d0',{metalness:.6}),.18,.1,.1,.5*sd,.5,0,bd));}
    upd=(t,sp)=>{bd.position.y=Math.sin(t*2)*.12;bd.rotation.y=Math.sin(t*.7)*.3;orb.forEach((o,i)=>{if(s.t==='poison'){const a=t*1.5+i*2.1;o.position.set(Math.cos(a)*.6,.5+Math.sin(a*1.3)*.2,Math.sin(a)*.6);}});};
  }else if(plan==='ghost'){
    hover=1.1;const gm=M(col,{emissive:col.clone().multiplyScalar(.4).convertSRGBToLinear(),emissiveIntensity:.5,transparent:true,opacity:.92});const bd=new THREE.Group();g.add(bd);ell(gm,.5,.5,.5,0,.6,0,bd);
    for(let i=0;i<6;i++){const a=i/6*TAU;put(CONE,gm,Math.cos(a)*.35,.2,Math.sin(a)*.35,bd,.12,.4,.12).rotation.x=Math.PI;}
    const em=M('#ffffff',{emissive:0xffffff,emissiveIntensity:1});ell(em,.1,.14,.05,-.17,.7,.45,bd);ell(em,.1,.14,.05,.17,.7,.45,bd);ell(M('#e02040'),.2,.05,.04,0,.45,.48,bd);
    upd=(t,sp)=>{bd.position.y=Math.sin(t*1.8)*.15;bd.rotation.y=Math.sin(t*.9)*.4;};
  }else if(plan==='ball'){
    const bd=new THREE.Group();g.add(bd);const top=put(new THREE.SphereGeometry(1,18,10,0,TAU,0,Math.PI/2),base,0,.45,0,bd,.45,.45,.45),bot=put(new THREE.SphereGeometry(1,18,10,0,TAU,0,Math.PI/2),white,0,.45,0,bd,.45,.45,.45);bot.rotation.x=Math.PI;eyes(bd,.13,.5,.38,.09);
    upd=(t,sp)=>{bd.rotation.x+=0.02+sp*.05;bd.position.y=Math.abs(Math.sin(t*3))*.05;};
  }else if(plan==='rock'){
    const bd=new THREE.Group();g.add(bd);const rk=put(new THREE.IcosahedronGeometry(1,1),M(col,{flatShading:true,roughness:.95}),0,.5,0,bd,.5,.45,.5);eyes(bd,.15,.58,.42,.08);
    const arms=[];for(const sd of[-1,1]){const a=ell(M(col,{flatShading:true,roughness:.95}),.18,.34,.18,.6*sd,.5,0,bd);arms.push(a);}
    upd=(t,sp)=>{bd.position.y=Math.abs(Math.sin(t*6))*.05*Math.min(1,sp/1.3);arms.forEach((a,i)=>a.rotation.z=Math.sin(t*3+i*3)*.2);};
  }else if(plan==='star'){
    hover=.8;const bd=new THREE.Group();g.add(bd);const pts=[];for(let i=0;i<5;i++){const a=i/5*TAU;const c=put(CONE,base,Math.cos(a)*.35,.5,Math.sin(a)*.35,bd,.17,.7,.17);c.rotation.z=-Math.cos(a)*Math.PI/2;c.rotation.x=Math.sin(a)*Math.PI/2;pts.push(c);}
    ell(M('#e03040',{emissive:0x401018,emissiveIntensity:.5}),.17,.17,.17,0,.5,0,bd);bd.rotation.x=Math.PI/2.4;bd.position.y=.3;upd=(t,sp)=>{bd.rotation.y+=.04;bd.position.y=.3+Math.sin(t*2)*.1;};
  }else if(plan==='fish'){
    const bd=new THREE.Group();g.add(bd);ell(base,.28,.4,.7,0,.4,0,bd);eyes(bd,.2,.5,.55,.08);const tail=put(CONE,pale,0,.4,-.8,bd,.3,.5,.1);tail.rotation.x=-Math.PI/2;put(CONE,dark,0,.8,-.1,bd,.05,.35,.4);
    upd=(t,sp)=>{bd.rotation.y=Math.sin(t*8)*.25;bd.position.y=Math.abs(Math.sin(t*5))*.2;bd.rotation.z=Math.sin(t*5)*.4;};
  }else if(plan==='worm'){
    const segs=[];for(let i=0;i<4;i++)segs.push(ell(i?base:pale,.22-.01*i,.22,.22,0,.25,-i*.34,g));const hd=segs[0];eyes(hd,.5,.3,.8,.35);put(CONE,M('#e04040'),0,.95,.3,hd,.2,.9,.2).rotation.x=-.3;
    upd=(t,sp)=>{segs.forEach((m,i)=>{m.position.y=.25+Math.abs(Math.sin(t*5-i*.8))*.08*Math.min(1,sp/1.2+.3);});};
  }else{ // cocoon
    const bd=new THREE.Group();g.add(bd);ell(base,.3,.55,.3,0,.6,0,bd);ell(dark,.1,.04,.03,-.1,.8,.27,bd);ell(dark,.1,.04,.03,.1,.8,.27,bd);upd=(t)=>{bd.rotation.z=Math.sin(t*2)*.05;};
  }
  g.scale.setScalar(sc);
  stylize(g,true);
  return{g,mats,key,scale:sc,hover:hover*sc,plan,update:upd,flash(on){mats.forEach(m=>{if(m.emissive){if(!m.userData.e0){m.userData.e0=m.emissive.clone();m.userData.ei0=m.emissiveIntensity;}m.emissive.copy(on?new THREE.Color(1,1,1):m.userData.e0);m.emissiveIntensity=on?.9:m.userData.ei0;}});},radius:.55*sc};
}
