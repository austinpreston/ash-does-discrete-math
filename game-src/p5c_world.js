
/* 5c: world construction: buildings, districts, gyms, vegetation, wild zones, NPCs */
const WORLD={interacts:[],trainers:[],wilds:[],items:[],zones:[],npcs:[],gates:[],pools:[],spin:[],respawn:[]};
const KEEP=[],keep=(x,z,r)=>KEEP.push({x,z,r});
const freeAt=(x,z,m=0)=>offRoad(x,z,9)&&!KEEP.some(k=>Math.hypot(x-k.x,z-k.z)<k.r+m)&&Math.hypot(x-LAKE.x,z-LAKE.z)>LAKE.r+4;
const dummy=new THREE.Object3D(),GT={value:0};
const addI=o=>{WORLD.interacts.push(o);return o;};
// ---------- textures / materials ----------
const WTC={};
function wallMat(c,v){const k=c+(v||0);if(WTC[k])return WTC[k];const rs=mulberry32(hashStr(k));
  const mk=lit=>canvasTex(128,128,(g,w,h)=>{if(lit){g.fillStyle='#000';g.fillRect(0,0,w,h);}else{g.fillStyle=c;g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.10)';for(let y=0;y<h;y+=16)g.fillRect(0,y,w,2);g.fillStyle='rgba(0,0,0,.22)';g.fillRect(0,h-10,w,10);}
    const wx=34,wy=30,ww=60,wh=58;if(lit){g.fillStyle=rs()<.85?'#ffd98a':'#000';g.fillRect(wx,wy,ww,wh);}else{g.fillStyle='#1c2838';g.fillRect(wx-4,wy-4,ww+8,wh+8);g.fillStyle='#6a8aaa';g.fillRect(wx,wy,ww,wh);g.fillStyle='rgba(255,255,255,.28)';g.fillRect(wx,wy,ww*.4,wh);g.fillStyle='#1c2838';g.fillRect(wx+ww/2-1,wy,2,wh);}});
  const m=new THREE.MeshStandardMaterial({map:mk(false),emissiveMap:mk(true),emissive:new THREE.Color(1,.85,.55),emissiveIntensity:0,roughness:.8});glowMat(m,1);return WTC[k]=m;}
function boxUV(w,h,d,tw,th){tw=tw||4;th=th||3.2;const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv;
  for(let k=0;k<uv.count;k++){const f=Math.floor(k/4);let sx,sy;if(f<2){sx=d/tw;sy=h/th;}else if(f>3){sx=w/tw;sy=h/th;}else{sx=w/tw;sy=d/tw;}sx=Math.max(1,Math.round(sx));sy=Math.max(1,Math.round(sy));uv.setXY(k,uv.getX(k)*sx,uv.getY(k)*sy);}return g;}
function signMesh(text,w,h,bg,fg,font){const t=canvasTex(512,Math.round(512*h/w),(g,cw,ch)=>{g.fillStyle=bg;g.fillRect(0,0,cw,ch);g.strokeStyle=fg;g.lineWidth=8;g.strokeRect(6,6,cw-12,ch-12);g.fillStyle=fg;g.font=`bold ${font||Math.round(ch*.42)}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(text,cw/2,ch/2+3,cw-30);});
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;const m=new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:new THREE.Color(1,1,1),emissiveIntensity:.2,roughness:.5});glowMat(m,.9);const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);return p;}
const gcol=['#d8d8d8'];
// ---------- generic building ----------
function building(o){
  const {x,z,w,d,h}=o,y0=gh(x,z),grp=new THREE.Group();grp.position.set(x,y0,z);scene.add(grp);
  const body=new THREE.Mesh(boxUV(w,h,d),wallMat(o.wall,o.v||0));body.position.y=h/2;body.castShadow=body.receiveShadow=true;grp.add(body);
  const fd=bx(mat('#8d8d92',{roughness:.9}),w+.8,.7,d+.8,0,.15,0,grp);fd.receiveShadow=true;
  const rm=mat(o.roof||'#aa3333',{roughness:.65});const rh=o.rh||h*.4;
  if(o.roofType==='pyramid'){const gg=new THREE.ConeGeometry(1,1,4);gg.rotateY(Math.PI/4);const r=put(gg,rm,0,h+rh/2,0,grp,(w/2+.5)*1.4142,rh,(d/2+.5)*1.4142);}
  else if(o.roofType==='dome'){put(new THREE.SphereGeometry(1,24,12,0,TAU,0,Math.PI/2),rm,0,h,0,grp,w/2+.3,rh*1.4,d/2+.3);}
  else{bx(rm,w+.8,.6,d+.8,0,h+.3,0,grp);bx(mat('#555'),w-1,.5,d-1,0,h+.8,0,grp);}
  const doorH=2.5;bx(mat(o.doorCol||'#3a2a20'),2.0,doorH,.25,0,doorH/2+.4,d/2+.05,grp);bx(mat('#f4e8c0',{emissive:new THREE.Color(1,.9,.6),emissiveIntensity:.3}),2.4,.18,.5,0,doorH+.6,d/2+.2,grp);
  if(o.label){const s=signMesh(o.label,Math.min(w-1.5,8),1.5,o.signBg||'#222a40',o.signFg||'#ffe68a');s.position.set(0,Math.min(h-1.2,doorH+2.2),d/2+.06);grp.add(s);}
  addBox(x-w/2-.15,z-d/2-.15,x+w/2+.15,z+d/2+.15);keep(x,z,Math.max(w,d)/2+5);
  return{x,z,d,w,h,y:y0,door:{x,z:z+d/2+2.2},grp};
}
function plaza(x,z,w,d,c){const y=gh(x,z),m=bx(mat(c||'#b9b4aa',{roughness:.9}),w,.9,d,x,y-.1,z);m.castShadow=false;m.receiveShadow=true;scene.add(m);return m;}
// ---------- instanced vegetation & props ----------
function pick_(a){return a[Math.floor(R_()*a.length)];}
function scatter(kind,pts,opts){
  opts=opts||{};const n=pts.length;if(!n)return;
  const P={pine:[[new THREE.CylinderGeometry(.16,.26,2.4,6),['#5a3c22'],1.2,0],[new THREE.ConeGeometry(1.7,3.4,8),['#1f5a2a','#2a6a30','#1a4a28','#2c7034'],3.2,1],[new THREE.ConeGeometry(1.2,2.8,8),['#2a6a30','#348038'],4.9,1]],
   round:[[new THREE.CylinderGeometry(.2,.32,2.8,6),['#6a4528'],1.4,0],[new THREE.IcosahedronGeometry(1.9,1),['#3a8a36','#4a9a3a','#2f7a30','#5aa040'],3.9,1],[new THREE.IcosahedronGeometry(1.3,1),['#4a9a3a','#5aaa42'],5.2,1]],
   dead:[[new THREE.CylinderGeometry(.1,.3,4,5),['#4a4048','#3a3340'],2,0],[new THREE.ConeGeometry(.5,1.6,5),['#555062'],4.6,0]],
   crystal:[[new THREE.OctahedronGeometry(1,0),['#5ac8ff','#9a7aff','#ff7ad8','#7affd8'],1.4,2]],
   ice:[[new THREE.ConeGeometry(.9,3.6,6),['#bfe8ff','#a8dcff','#d8f4ff'],1.8,3]],
   spire:[[new THREE.ConeGeometry(1.5,6,6),['#4a4256','#3a3448','#5a5268'],3,4]],
   rock:[[new THREE.IcosahedronGeometry(1,0),['#7a736c','#6a645e','#8a837a'],.5,4]],
   peak:[[new THREE.ConeGeometry(7,22,7),['#5a2418','#4a1c14','#6a2c1c'],11,4]],
   shroom:[[new THREE.CylinderGeometry(.08,.1,.4,6),['#f0e8d0'],.2,0],[new THREE.SphereGeometry(.3,8,6,0,TAU,0,Math.PI/2),['#d83030','#e86030','#c02828'],.4,0]],
   tower:[[new THREE.CylinderGeometry(.6,.9,9,6),['#8a8a94'],4.5,4],[new THREE.CylinderGeometry(.2,.2,3,5),['#3a3a44'],10.5,4]]}[kind];
  const mk=(spec)=>{const m=spec[3];let mt;if(m===0)mt=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85});else if(m===1)mt=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8,flatShading:kind==='round'});
    else if(m===2){mt=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.15,emissive:0xffffff,emissiveIntensity:.8});glowMat(mt,1.1);}else if(m===3)mt=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.08,transparent:true,opacity:.82,emissive:0x5aa8ff,emissiveIntensity:.12});else mt=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,flatShading:true});return mt;};
  for(const part of P){const im=new THREE.InstancedMesh(part[0],mk(part),n);im.castShadow=true;im.receiveShadow=true;
    for(let i=0;i<n;i++){const p=pts[i],s=p.s||1,y=gh(p.x,p.z);dummy.position.set(p.x,y+part[2]*s*(kind==='rock'?.5:1)-(kind==='peak'?4:0),p.z);dummy.rotation.set(kind==='rock'?R_()*3:0,R_()*TAU,kind==='rock'?R_()*3:0);
      const sy=kind==='crystal'?s*(1+R_()*1.8):(kind==='rock'?s*(.6+R_()*.4):s);dummy.scale.set(s*(kind==='rock'?1.3:1),sy,s*(kind==='rock'?1.3:1));dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);
      const c=C(pick_(part[1]));if(opts.tint)c.multiply(opts.tint);c.multiplyScalar(.85+R_()*.3);im.setColorAt(i,c);}
    im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;scene.add(im);}
  if(opts.r!==0)for(const p of pts)addCircle(p.x,p.z,(opts.r||.6)*(p.s||1));
}
function randPts(n,cx,cz,rad,s0,s1,test,minR){const a=[];let tries=0;while(a.length<n&&tries++<n*40){const ang=R_()*TAU,r=Math.sqrt(R_())*rad;if(minR&&r<minR)continue;const x=cx+Math.cos(ang)*r,z=cz+Math.sin(ang)*r;if(test&&!test(x,z))continue;a.push({x,z,s:s0+R_()*(s1-s0)});}return a;}
// ---------- grass (sways in the wind) ----------
const grassMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,side:THREE.DoubleSide});
grassMat.onBeforeCompile=sh=>{sh.uniforms.uT=GT;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3].x*.6+instanceMatrix[3].z*.6;transformed.x+=sin(uT*2.1+ph)*.2*position.y;transformed.z+=cos(uT*1.7+ph)*.14*position.y;\n#endif');};
const bladeGeo=new THREE.ConeGeometry(.11,1.15,3);bladeGeo.translate(0,.575,0);
function grassPatch(x,z,r,colors){const n=Math.floor(r*r*2.6),im=new THREE.InstancedMesh(bladeGeo,grassMat,n);im.receiveShadow=true;
  for(let i=0;i<n;i++){const a=R_()*TAU,d=Math.sqrt(R_())*r,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d;dummy.position.set(px,gh(px,pz),pz);dummy.rotation.set((R_()-.5)*.3,R_()*TAU,(R_()-.5)*.3);dummy.scale.set(1,.8+R_()*.9,1);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);im.setColorAt(i,C(pick_(colors)).multiplyScalar(.8+R_()*.4));}
  scene.add(im);}
// ---------- lamps ----------
const poolTex=canvasTex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,220,150,.9)');gr.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});
const poolMat=new THREE.MeshBasicMaterial({map:poolTex,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:true});
function lamps(pts){const n=pts.length,pole=new THREE.InstancedMesh(new THREE.CylinderGeometry(.07,.1,5.2,6),mat('#2a2a30'),n),bulb=new THREE.InstancedMesh(new THREE.SphereGeometry(.26,10,8),glowMat(new THREE.MeshStandardMaterial({color:0xffeecc,emissive:0xffd890,emissiveIntensity:0}),2.4),n),pl=new THREE.InstancedMesh(new THREE.CircleGeometry(6.5,20),poolMat,n);
  pole.castShadow=true;for(let i=0;i<n;i++){const p=pts[i],y=gh(p.x,p.z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.position.set(p.x,y+2.6,p.z);dummy.updateMatrix();pole.setMatrixAt(i,dummy.matrix);dummy.position.set(p.x,y+5.3,p.z);dummy.updateMatrix();bulb.setMatrixAt(i,dummy.matrix);
    dummy.position.set(p.x,y+.14,p.z);dummy.rotation.set(-Math.PI/2,0,0);dummy.updateMatrix();pl.setMatrixAt(i,dummy.matrix);}
  scene.add(pole,bulb,pl);}
// ---------- NPCs ----------
function placeNPC(n,x,z,yaw){const p=mkPerson(npcLook3(n));p.g.position.set(x,gh(x,z),z);p.g.rotation.y=yaw||0;scene.add(p.g);const o=Object.assign(n,{x,z,yaw:yaw||0,person:p,active:true,seen:0});WORLD.npcs.push(o);return o;}
function marker(npc,color){const t=canvasTex(64,64,(g,w,h)=>{g.fillStyle=color;g.beginPath();g.arc(32,32,26,0,TAU);g.fill();g.fillStyle='#fff';g.font='bold 44px sans-serif';g.textAlign='center';g.fillText('!',32,48);});const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true}));s.scale.set(.9,.9,1);s.position.set(0,2.6,0);s.renderOrder=20;npc.person.g.add(s);npc.mark=s;return s;}
function interactAt(x,z,r,label,run,active){return addI({x,z,r,label,run,active:active||(()=>true)});}
function glowOrb(x,z,color,h){const y=gh(x,z)+(h||1.1),g=new THREE.Group();g.position.set(x,y,z);const m=glowMat(new THREE.MeshStandardMaterial({color:C(color),emissive:C(color),emissiveIntensity:2,roughness:.2}),2.2);const o=new THREE.Mesh(new THREE.OctahedronGeometry(.36,0),m);g.add(o);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.12,.5,9,12,1,true),new THREE.MeshBasicMaterial({color:C(color),transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));beam.position.y=4.2;g.add(beam);scene.add(g);WORLD.spin.push({o:g,mesh:o});return g;}
function arch(x,z,yaw,text,locked){const g=new THREE.Group();g.position.set(x,gh(x,z),z);g.rotation.y=yaw;
  for(const sd of[-1,1])bx(mat('#3a3f52',{roughness:.6}),1.2,8,1.2,5.6*sd,4,0,g);bx(mat('#2a2f42'),12.4,1.6,1.4,0,8.2,0,g);const s=signMesh(text,10,1.1,'#10142a','#8fe8ff');s.position.set(0,8.2,.72);g.add(s);const s2=s.clone();s2.rotation.y=Math.PI;s2.position.z=-.72;g.add(s2);scene.add(g);
  if(locked){const bm=new THREE.MeshBasicMaterial({color:0xff3050,transparent:true,opacity:.35,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}),b=new THREE.Mesh(new THREE.PlaneGeometry(10.6,7),bm);b.position.set(0,3.7,0);g.add(b);const ls=signMesh('LOCKED',4,1,'#400010','#ff7088');ls.position.set(0,3.7,.05);g.add(ls);return{g,barrier:[b,ls]};}return{g};}

/* ---------- hub: Pallet Town ---------- */
function buildHub(){
  const cx=0,cz=0;plaza(0,0,26,26,'#c8c2b4');keep(0,0,18);
  // fountain
  const fy=gh(0,0);const basin=put(new THREE.CylinderGeometry(4,4.4,.9,28),mat('#9aa0aa'),0,fy+.3,0,scene);basin.receiveShadow=true;const wat=new THREE.Mesh(new THREE.CircleGeometry(3.6,28),new THREE.MeshStandardMaterial({map:waterTex,roughness:.1,metalness:.2,transparent:true,opacity:.9}));wat.rotation.x=-Math.PI/2;wat.position.set(0,fy+.76,0);scene.add(wat);
  put(new THREE.CylinderGeometry(.35,.5,2.4,10),mat('#9aa0aa'),0,fy+1.5,0,scene);const sph=put(SPH,mat('#6ac8ff',{roughness:.1,transparent:true,opacity:.8}),0,fy+2.9,0,scene,.55,.55,.55);WORLD.spin.push({o:sph,bob:1});addCircle(0,0,4.6);
  const lab=building({x:-26,z:-24,w:18,d:12,h:8,wall:'#e8e4da',roof:'#c0392b',roofType:'flat',label:"OAK'S LAB",signBg:'#7a1c1c',signFg:'#fff'});
  bx(mat('#7a8aa0',{metalness:.5,roughness:.3}),6,3,6,-26,lab.y+9.8,-24,scene);put(new THREE.CylinderGeometry(.06,.06,4,6),mat('#444'),-26,lab.y+13,-24,scene);
  interactAt(lab.door.x,lab.door.z,3,"Enter Oak's Lab",()=>door('lab'));
  const house=building({x:22,z:-26,w:12,d:10,wall:'#dfe8f6',roof:'#3a6ad0',roofType:'pyramid',label:"ASH'S HOUSE",rh:4.5,v:1});interactAt(house.door.x,house.door.z,3,"Enter Ash's House (heal & save)",()=>door('house'));
  const mart=building({x:30,z:12,w:12,d:10,wall:'#e8f0ff',roof:'#2a7ad0',roofType:'flat',label:'POKÉ MART',signBg:'#1a4aa8',signFg:'#fff',v:2});interactAt(mart.door.x,mart.door.z,3,'Enter Poké Mart',()=>door('mart'));
  const arena=building({x:-30,z:16,w:16,d:14,h:7,wall:'#6a3a8a',roof:'#8a4ab0',roofType:'dome',rh:5,label:'ENDLESS ARENA',signBg:'#2a1040',signFg:'#ff9aff',v:1});interactAt(arena.door.x,arena.door.z,3,S.master?'Enter the Endless Arena':'Endless Arena (sealed until ★18/18)',()=>door('arena'));
  // boards
  const sign=bx(mat('#6a4a2a'),.3,3,.3,-6,fy+1.5,14,scene);bx(mat('#d8b878'),.01,.01,.01,-6,fy+3.2,14,scene);{const sg=signMesh('REGION MAP',4.4,1.9,'#d8b878','#3a2410');sg.position.set(-6,fy+3.2,14.12);scene.add(sg);}interactAt(-6,15.6,3,'Region map / travel',()=>door('sign'));
  const rb=bx(mat('#6a4a2a'),.3,3,.3,6,fy+1.5,14,scene);{const sg=signMesh('REMATCH BOARD',4.4,1.9,'#c04a4a','#fff');sg.position.set(6,fy+3.2,14.12);scene.add(sg);}interactAt(6,15.6,3,'Rematch board',()=>door('rematch'));
  const oak=placeNPC({kind:'oak',n:'Professor Oak'},-18,-10,.5);interactAt(-18,-10,3,'Talk to Professor Oak',()=>oakTalk());
  // trees, flowers, lamps
  const test=(x,z)=>freeAt(x,z,2)&&Math.hypot(x,z)>20;
  scatter('round',randPts(70,0,0,HUB.R+20,.9,1.5,test),{r:.7});scatter('pine',randPts(40,0,0,HUB.R+25,.9,1.4,(x,z)=>test(x,z)&&Math.hypot(x,z)>40),{r:.7});
  const fl=[];for(let i=0;i<260;i++){const a=R_()*TAU,r=14+R_()*22,x=Math.cos(a)*r,z=Math.sin(a)*r;if(freeAt(x,z,1))fl.push({x,z,s:.5+R_()*.5});}
  const fm=new THREE.InstancedMesh(new THREE.SphereGeometry(.16,6,5),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6}),fl.length);fl.forEach((p,i)=>{dummy.position.set(p.x,gh(p.x,p.z)+.25,p.z);dummy.rotation.set(0,0,0);dummy.scale.setScalar(p.s);dummy.updateMatrix();fm.setMatrixAt(i,dummy.matrix);fm.setColorAt(i,C(pick_(['#ff6a8a','#ffe04a','#ffffff','#9ab8ff','#ff9a4a'])));});scene.add(fm);
  lamps([{x:-9,z:-10},{x:9,z:-10},{x:-9,z:10},{x:9,z:10},{x:0,z:-40},{x:0,z:-70},{x:-14,z:-24},{x:14,z:-30},{x:-18,z:12},{x:20,z:8}].filter(p=>true));
}

/* ---------- districts ---------- */
const GYMCOL={forest:'#7a6a42',moon:'#5a5878',plant:'#8a8a50',saffron:'#a06ac0',seafoam:'#4a8ac8',victory:'#a87a20'};
const GYMTYPE={forest:'#9a8a60',moon:'#b8a038',plant:'#f8d030',saffron:'#f85888',seafoam:'#6890f0',victory:'#7038f8'};
function buildDistrict(d){
  const R=REGS[d.i],id=d.id,ca=Math.cos(d.a),sa=Math.sin(d.a);
  const o=(u,v)=>({x:d.x+ca*u-sa*v,z:d.z+sa*u+ca*v});
  const pos=(u,v,m)=>{for(let k=0;k<60;k++){const j=k/6,p=o(u+(k?rr(-j,j)*3:0),v+(k?rr(-j,j)*3:0));if(freeAt(p.x,p.z,m||0))return p;}return o(u,v);};
  const lock=!distUnlocked(d.i);
  // ----- gym -----
  const gp=pos(30,-4,14),gym=building({x:gp.x,z:gp.z,w:18,d:13,h:10,wall:GYMCOL[id],roof:'#1c1c24',roofType:'flat',label:R.boss.n.toUpperCase()+(R.boss.rocket?' — ROCKET GYM':"'S GYM"),signBg:'#0c0c1c',signFg:GYMTYPE[id],v:d.i%3});
  for(const sx of[-6,-3,3,6])put(new THREE.CylinderGeometry(.55,.65,9.4,12),mat('#e8e4dc'),gp.x+sx,gym.y+4.7,gp.z+6.9,scene);
  bx(mat('#cfc9bc'),22,.5,3.5,gp.x,gym.y+.4,gp.z+8,scene);bx(mat('#cfc9bc'),24,.4,4,gp.x,gym.y+.12,gp.z+9.5,scene);
  for(const sd of[-1,1]){const fl=bx(mat(GYMTYPE[id],{emissive:C(GYMTYPE[id]),emissiveIntensity:.2}),.15,6,2.4,gp.x+sd*9.2,gym.y+6.5,gp.z+4,scene);}
  plaza(gp.x,gp.z+13,26,16,'#c4bfb2');keep(gp.x,gp.z+10,20);
  const gd=gym.door;
  const boss=placeNPC({kind:'boss',reg:id,n:R.boss.n},gd.x-3.5,gd.z+3.5,0);marker(boss,'#f2b020');
  const gary=placeNPC({kind:'gary',reg:id,n:R.gary.n||'Gary Oak'},gd.x+4,gd.z+3.2,-.3);marker(gary,'#8a40d0');
  interactAt(boss.x,boss.z,3,'Challenge '+R.boss.n+' (Gym Leader)',()=>bossFight(id),()=>!S.bossDone[id]);
  interactAt(gd.x,gd.z+.6,3,'Enter the Gym',()=>S.bossDone[id]?say(`The gym is quiet — ${R.boss.n} was defeated. A badge shines on the wall.`):bossFight(id));
  interactAt(gary.x,gary.z,3,'Battle Gary Oak',()=>garyFight(id),()=>S.bossDone[id]&&!S.garyDone[id]);
  d.boss=boss;d.gary=gary;
  // ----- Pokémon Center (forest: inside the giant Combination Tree) -----
  let cdoor;
  if(id==='forest'){const p=pos(-24,-22,14);const y=gh(p.x,p.z);put(new THREE.CylinderGeometry(3.6,5,18,14),mat('#5a3c22',{roughness:.95}),p.x,y+9,p.z,scene);for(let i=0;i<6;i++){const a=i/6*TAU;put(new THREE.IcosahedronGeometry(7.5,1),mat(['#2f7a30','#3a8a36','#2a6a2c'][i%3]),p.x+Math.cos(a)*4.5,y+19+Math.sin(i*2)*2,p.z+Math.sin(a)*4.5);}put(new THREE.IcosahedronGeometry(8,1),mat('#3a8a36'),p.x,y+23,p.z);
    const dr=bx(mat('#10080a'),3.4,4.8,.4,p.x,y+2.4,p.z+4.4,scene);bx(mat('#ff4a4a',{emissive:C('#ff4040'),emissiveIntensity:.8}),1.4,.5,.2,p.x,y+5.6,p.z+4.55,scene);addCircle(p.x,p.z,5.2);keep(p.x,p.z,12);cdoor={x:p.x,z:p.z+7};
    const sg=signMesh('THE COMBINATION TREE',7,1.2,'#1a3a1a','#bfffa0');sg.position.set(p.x,y+7.6,p.z+4.6);scene.add(sg);}
  else{const p=pos(-26,-24,14),c=building({x:p.x,z:p.z,w:13,d:9,h:5,wall:'#f6f2ea',roof:'#e03a3a',roofType:'pyramid',rh:3.2,label:'POKÉMON CENTER',signBg:'#e03a3a',signFg:'#fff',v:1});put(SPH,mat('#f8f8f8'),p.x,c.y+10.2,p.z,scene,.9,.9,.9);cdoor=c.door;}
  interactAt(cdoor.x,cdoor.z,3.2,'Pokémon Center — heal your team',()=>centerHeal(id));
  const joy=placeNPC({kind:'joy',n:'Nurse Joy'},cdoor.x+2.6,cdoor.z-.6,-.4);
  // ----- landmark -----
  const lp=pos(-20,30,14);let ld={x:lp.x,z:lp.z+8};const ly=gh(lp.x,lp.z);
  if(id==='forest'){plaza(lp.x,lp.z,10,10,'#8a7a5a');for(let i=0;i<5;i++)put(new THREE.CylinderGeometry(.5,.6,6,8),mat('#6a4a2a'),lp.x-8+i*4,ly+3,lp.z-6);ld={x:lp.x,z:lp.z+1};}
  if(id==='moon'){for(const sd of[-1,1])put(new THREE.IcosahedronGeometry(3.4,0),mat('#4a4658',{flatShading:true}),lp.x+4.5*sd,ly+3,lp.z,scene,1,1.5,1);put(new THREE.IcosahedronGeometry(3.4,0),mat('#4a4658',{flatShading:true}),lp.x,ly+8,lp.z,scene,2.1,.8,1.2);const gl=glowMat(new THREE.MeshStandardMaterial({color:C('#5ac8ff'),emissive:C('#5ac8ff'),emissiveIntensity:1.5,transparent:true,opacity:.7}),2);put(new THREE.PlaneGeometry(6,5),gl,lp.x,ly+3.2,lp.z-.4,scene);addBox(lp.x-8.5,lp.z-2,lp.x-2,lp.z+2);addBox(lp.x+2,lp.z-2,lp.x+8.5,lp.z+2);ld={x:lp.x,z:lp.z+4};}
  if(id==='plant'){for(let k=0;k<6;k++){const s=Math.pow(.72,k),m=glowMat(new THREE.MeshStandardMaterial({color:C('#ffd84a'),emissive:C('#ffd020'),emissiveIntensity:1,roughness:.4}),1.2);const z=lp.z-k*1.3;const w=8*s,h=9*s;for(const e of[[-w/2,h/2,.3,h],[w/2,h/2,.3,h]])bx(m,.5*s+.1,e[3],.6,lp.x+e[0],ly+e[1],z);bx(m,w,.5*s+.1,.6,lp.x,ly+h,z);}addBox(lp.x-5,lp.z-9,lp.x-4,lp.z+1);addBox(lp.x+4,lp.z-9,lp.x+5,lp.z+1);ld={x:lp.x,z:lp.z+2.6};}
  if(id==='saffron'){const tw=building({x:lp.x,z:lp.z,w:14,d:14,h:46,wall:'#d8c0f0',roof:'#6a3a8a',roofType:'flat',label:'SILPH CO.',signBg:'#2a1050',signFg:'#ffd0ff',v:2});const pm=glowMat(new THREE.MeshStandardMaterial({color:C('#ff7ae8'),emissive:C('#ff4ad8'),emissiveIntensity:1.5}),2);for(let k=0;k<3;k++){const r=put(new THREE.TorusGeometry(1.6+k*.5,.1,8,32),pm,lp.x,ly+.3+k*.01,lp.z+13);r.rotation.x=Math.PI/2;}ld={x:lp.x,z:lp.z+13};WORLD.spin.push({o:put(new THREE.CylinderGeometry(1.5,1.5,.15,24),mat('#2a1040'),lp.x,ly+.2,lp.z+13,scene),pulse:1});}
  if(id==='seafoam'){const l=dockLocal(0,0);const a=d.a;const du=13,dd=o(du,0);const g=new THREE.Group();g.position.set(dd.x,WY+.6,dd.z);g.rotation.y=-a;for(let k=0;k<14;k++)bx(mat('#8a6a3a',{roughness:.9}),1.1,.2,3.6,-6+k*.9+.0,0,0,g);
    g.children.forEach(c=>{c.rotation.y=0});g.rotation.y=-a+Math.PI/2*0;scene.add(g);g.children.forEach(c=>{const t=c.rotation;});
    // planks laid along the dock direction (u axis)
    scene.remove(g);const dk=new THREE.Group();dk.position.set(dd.x,0,dd.z);dk.rotation.y=-a;for(let k=0;k<14;k++){const p=bx(mat('#8a6a3a',{roughness:.9}),.9,.25,3.9,(k-6.5)*.9,gh(dd.x,dd.z)<WY?WY+.65:WY+.65,0,dk);}for(const sz of[-1.8,1.8])for(let k=0;k<5;k++)bx(mat('#5a4020'),.2,1.2,.2,(k-2)*2.7,WY+.2,sz,dk);scene.add(dk);
    const hut=o(8,6);bx(mat('#a07a48'),4,3,4,hut.x,gh(hut.x,hut.z)+1.5,hut.z,scene);put(new THREE.ConeGeometry(3.4,2,4),mat('#2a5a8a'),hut.x,gh(hut.x,hut.z)+4,hut.z,scene,1,1,1).rotation.y=Math.PI/4;addBox(hut.x-2,hut.z-2,hut.x+2,hut.z+2);
    const end=o(18,0);ld={x:end.x,z:end.z};}
  if(id==='victory'){plaza(lp.x,lp.z,22,16,'#cfc0a0');for(let k=0;k<8;k++){const sx=lp.x-10+k*2.9,st=new THREE.Group();st.position.set(sx,ly+1.2,lp.z-4+(k%2)*8);const sm=mkPerson({jacket:'#a8a8b0',shirt:'#a8a8b0',pants:'#a0a0a8',skin:'#b0b0b8',hair:'#98989e',pack:null,hat:k%3?'none':'crown',scale:1.7});sm.g.position.copy(st.position);sm.g.position.y=ly+1;sm.g.rotation.y=(k%2)?0:Math.PI;scene.add(sm.g);bx(mat('#8a8a90'),1.8,1.2,1.8,sx,ly+.6,lp.z-4+(k%2)*8,scene);}for(const sx of[-11,11]){put(new THREE.CylinderGeometry(.8,.9,9,10),mat('#e0d8c8'),lp.x+sx,ly+4.5,lp.z);}bx(mat('#e0d8c8'),24,1,2,lp.x,ly+9.5,lp.z);addCircle(lp.x-11,lp.z,1);addCircle(lp.x+11,lp.z,1);ld={x:lp.x,z:lp.z+7};}
  keep(lp.x,lp.z,12);
  interactAt(ld.x,ld.z,3.4,id==='seafoam'?'Fish at the dock (Geometric wait!)':R.landmark+' — puzzle',()=>landmarkAction(id));
  // ----- hidden item + legend / cave -----
  const ip=pos(8,-38,4);glowOrb(ip.x,ip.z,'#ffe04a',.9);WORLD.items.push({x:ip.x,z:ip.z,reg:id,o:WORLD.spin[WORLD.spin.length-1].o});
  if(LEGEND_AT[id]){const lg=pos(40,34,8);const g=glowOrb(lg.x,lg.z,id==='plant'?'#ffe84a':id==='seafoam'?'#9ae8ff':'#ff7a2a',1.4);keep(lg.x,lg.z,8);interactAt(lg.x,lg.z,3.5,'A legendary presence...',()=>legendSpot(id,false));}
  if(id==='victory'){const cp=pos(44,-34,8),cy=gh(cp.x,cp.z);for(let i=0;i<5;i++)put(new THREE.IcosahedronGeometry(3.5,0),mat('#3a3040',{flatShading:true}),cp.x+(i-2)*3.2,cy+3,cp.z-i%2*2,scene,1,1.4,1);const pm=glowMat(new THREE.MeshStandardMaterial({color:C('#c8a0ff'),emissive:C('#a070ff'),emissiveIntensity:1.8,transparent:true,opacity:.85}),2);put(new THREE.CircleGeometry(2.4,24),pm,cp.x,cy+2.6,cp.z+1.5,scene,1,1.4,1);keep(cp.x,cp.z,8);interactAt(cp.x,cp.z+4,3.5,'Cerulean Cave',()=>legendSpot(id,true));}
  // ----- trainers beside the road -----
  const spots=[[7,-44],[-7,-26],[7,-10],[-7,16],[7,36]];
  R.trainers.forEach((t,i)=>{const sp=spots[i],p=pos(sp[0],sp[1],3);const yaw=Math.atan2(d.x-p.x+sa*sp[1]*0,0)||0;
    // face the road
    let best=null,bd=1e9;for(const pl of ROADS)for(const q of pl){const dd=Math.hypot(q[0]-p.x,q[1]-p.z);if(dd<bd){bd=dd;best=q;}}
    const face=Math.atan2(best[0]-p.x,best[1]-p.z);
    const n=placeNPC({kind:'trainer',reg:id,idx:i,n:t.n,team:t.team,line:t.line},p.x,p.z,face);marker(n,'#e03a3a');interactAt(p.x,p.z,3,'Challenge '+t.n,()=>trainerFight(n,false),()=>!S.beaten[id+':'+i]);keep(p.x,p.z,3);WORLD.trainers.push(n);});
  // ----- vegetation & decor -----
  const near=(x,z)=>Math.hypot(x-d.x,z-d.z)<d.R+55,tst=(x,z)=>freeAt(x,z,1.5);
  const cnt=n=>Math.round(n*(window.__lowq?.5:1));
  if(id==='forest'){scatter('pine',randPts(cnt(260),d.x,d.z,d.R+48,1,1.9,tst),{});scatter('round',randPts(cnt(200),d.x,d.z,d.R+48,1,1.7,tst),{});scatter('shroom',randPts(120,d.x,d.z,d.R,.8,1.6,tst),{r:0});scatter('rock',randPts(40,d.x,d.z,d.R+20,.6,1.5,tst),{r:.9});}
  if(id==='moon'){scatter('spire',randPts(cnt(90),d.x,d.z,d.R+55,.8,2.2,tst),{r:1.3});scatter('crystal',randPts(cnt(120),d.x,d.z,d.R+40,.5,1.5,tst),{r:.6});scatter('rock',randPts(110,d.x,d.z,d.R+30,.8,2.4,tst),{r:1.1});scatter('dead',randPts(40,d.x,d.z,d.R,.8,1.3,tst),{});}
  if(id==='plant'){scatter('tower',randPts(cnt(60),d.x,d.z,d.R+25,1,1.4,tst),{r:1});scatter('rock',randPts(60,d.x,d.z,d.R+40,.8,2,tst),{r:1.1});scatter('pine',randPts(80,d.x,d.z,d.R+55,1,1.6,(x,z)=>tst(x,z)&&Math.hypot(x-d.x,z-d.z)>d.R),{});
    for(let k=0;k<26;k++){const p=pos(rr(-50,50),rr(-50,50),3);if(!freeAt(p.x,p.z,2))continue;const gy=gh(p.x,p.z);const gm=glowMat(new THREE.MeshStandardMaterial({color:C('#ffd84a'),emissive:C('#ffc020'),emissiveIntensity:1}),1.5);bx(mat('#5a5a62',{metalness:.5,roughness:.5}),3.5,3,3,p.x,gy+1.5,p.z,scene);bx(gm,3.2,.3,.1,p.x,gy+2.4,p.z+1.55,scene);addBox(p.x-1.8,p.z-1.8,p.x+1.8,p.z+1.8);keep(p.x,p.z,3);}}
  if(id==='saffron'){for(let k=0;k<70;k++){const p=pos(rr(-70,70),rr(-70,70),4);if(!freeAt(p.x,p.z,3)||Math.hypot(p.x-d.x,p.z-d.z)<22)continue;const w=rr(9,16),h=rr(16,44),dd=rr(9,14);building({x:p.x,z:p.z,w,d:dd,h,wall:pick_(['#c8a8e0','#b8c8f0','#e8b0d8','#a8d0e8','#d0c0f0']),roof:'#4a2a6a',roofType:'flat',label:R_()<.5?pick_(['NEON','CASINO','GAME','SILPH','LOTTO','DICE']):null,signBg:'#10082a',signFg:pick_(['#ff6af0','#6af0ff','#ffe86a']),v:ri_(0,2)});}
    scatter('round',randPts(50,d.x,d.z,d.R+30,.8,1.2,(x,z)=>tst(x,z)&&Math.hypot(x-d.x,z-d.z)>d.R*.8),{});}
  if(id==='seafoam'){scatter('ice',randPts(cnt(150),d.x,d.z,d.R+50,1,2.4,tst),{r:.8});scatter('rock',randPts(70,d.x,d.z,d.R+30,.8,1.8,(x,z)=>tst(x,z)),{r:1});scatter('pine',randPts(50,d.x,d.z,d.R+50,1,1.6,(x,z)=>tst(x,z)&&Math.hypot(x-d.x,z-d.z)>d.R),{tint:C('#e8f4ff')});
    for(let k=0;k<7;k++){const a=R_()*TAU,r=R_()*(LAKE.r-6),x=LAKE.x+Math.cos(a)*r,z=LAKE.z+Math.sin(a)*r;const ib=put(new THREE.IcosahedronGeometry(1,0),mat('#e8f6ff',{roughness:.2,flatShading:true}),x,WY+.4,z,scene,rr(1.5,3.4),rr(1,2.2),rr(1.5,3.4));WORLD.spin.push({o:ib,bob:1,bobBase:WY+.2});}}
  if(id==='victory'){scatter('peak',randPts(cnt(40),d.x,d.z,d.R+60,.7,1.5,(x,z)=>tst(x,z)&&Math.hypot(x-d.x,z-d.z)>d.R-5),{r:4});scatter('rock',randPts(110,d.x,d.z,d.R+30,.8,2.6,tst),{r:1.1});scatter('spire',randPts(50,d.x,d.z,d.R+30,.8,1.8,tst),{r:1,tint:C('#c06a4a')});
    const lv=glowMat(new THREE.MeshStandardMaterial({color:C('#ff6a10'),emissive:C('#ff5000'),emissiveIntensity:1.6,roughness:.4}),1.8);for(let k=0;k<7;k++){const p=pos(rr(-40,40),rr(-50,50),6);if(!freeAt(p.x,p.z,6))continue;const lp_=new THREE.Mesh(new THREE.CircleGeometry(rr(3,6),20),lv);lp_.rotation.x=-Math.PI/2;lp_.position.set(p.x,gh(p.x,p.z)+.06,p.z);scene.add(lp_);addCircle(p.x,p.z,3.3);keep(p.x,p.z,4);}}
  // ----- wild grass zones & roaming Pokémon -----
  const gcols={forest:['#2f8a2a','#3a9a30','#287a26'],moon:['#4a7a8a','#3a6a7a','#5a8a9a'],plant:['#7a9a3a','#8aaa40','#6a8a30'],saffron:['#9a6ac0','#aa7ad0','#8a5ab0'],seafoam:['#8ad0e0','#9ae0f0','#7ac0d0'],victory:['#a87a30','#b88a38','#987028']}[id];
  let ztry=0;for(let k=0;k<6;k++){const p=pos(rr(-55,55),rr(-55,55),ztry>35?3:11);if(!freeAt(p.x,p.z,ztry>35?3:11)){k--;if(++ztry>120)break;continue;}const z={x:p.x,z:p.z,r:9,reg:id,water:false};grassPatch(p.x,p.z,9,gcols);WORLD.zones.push(z);keep(p.x,p.z,8);}   // 6 grass patches per district
  if(id==='seafoam')WORLD.zones.push({x:LAKE.x,z:LAKE.z,r:LAKE.r-3,reg:id,water:true});
  // ----- entrance arch + lock barrier -----
  const ent=d.i===0?{x:0,z:d.z+d.R+4,t:[0,1]}:(()=>{const b=d.a-(d.R+4)/RING;return{x:Math.cos(b)*RING,z:Math.sin(b)*RING,t:[-Math.sin(b),Math.cos(b)]};})();
  const yaw=Math.atan2(ent.t[0],ent.t[1]),ar=arch(ent.x,ent.z,yaw,R.name.toUpperCase(),lock);d.gate=ar;d.locked=lock;
}
