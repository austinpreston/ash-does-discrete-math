/* 5d: player, camera, input, wild Pokémon AI, trainers, interaction, radar, main loop, HUD */
const MAP={rid:'pallet',name:'Pallet Town'};
const P={x:0,z:24,y:0,yaw:Math.PI,spd:0,immune:3,vx:0,vz:0,ash:null};
const CAM={yaw:0,pitch:.36,dist:8.5,tx:0,ty:0,tz:0,shake:0};
const held=new Set();let LOCK=false,frameN=0,playing=false,gT=0,rocketT=150,lastDistrict=null,syncT=0,promptT=0,curIt=null;
const busy=()=>LOCK||!$('dlg').classList.contains('hide')||!$('panel').classList.contains('hide')||!$('battle').classList.contains('hide')||!$('qmodal').classList.contains('hide')||!$('title').classList.contains('hide')||!!(B3&&B3.active);

/* ---------- build everything ---------- */
function buildWorld(){const t0=performance.now();buildHub();DIST.forEach(d=>{buildDistrict(d);});initWilds();syncWorld();}
P.ash=mkAsh();scene.add(P.ash.g);
let FOL=null,folKey=null;
function setFollower(){const m=(S.party||[]).find(x=>x.hp>0),key=m?m.sp+(m.shiny?'*':''):null;if(key===folKey)return;folKey=key;
  if(FOL){scene.remove(FOL.m.g);FOL=null;}
  if(m){const mk=mkPoke(m.sp,m.shiny);scene.add(mk.g);FOL={m:mk,x:P.x-2,z:P.z-2,yaw:P.yaw,spd:0};}}

/* ---------- teleport / regions (compat with the UI layer) ---------- */
function spawnFor(rid){if(rid==='pallet')return{x:0,z:24};const d=DIST.find(q=>q.id===rid);if(!d)return{x:0,z:24};return{x:Math.cos(d.a)*RING*.985,z:Math.sin(d.a)*RING*.985};}
function loadRegion(rid,x,z,msg){
  const sp=spawnFor(rid);if(!Number.isFinite(x)||!Number.isFinite(z)){x=sp.x;z=sp.z;}
  P.x=x;P.z=z;P.y=gh(x,z);P.immune=3;P.vx=P.vz=0;if(FOL){FOL.x=x-2;FOL.z=z-2;}
  CAM.tx=P.x;CAM.ty=P.y+1.7;CAM.tz=P.z;
  CAM.yaw=P.yaw+Math.PI;lastDistrict=null;enterCheck(true);S.x=P.x;S.y=P.z;updateHUD();saveGame();if(msg)say(msg);
}
function enterCheck(force){
  const d=districtAt(P.x,P.z),id=d?d.id:'';
  if(id===lastDistrict&&!force)return;lastDistrict=id;
  if(!id){MAP.rid=S.region||'pallet';return;}
  MAP.rid=id;S.region=id;S.visited[id]=1;MAP.name=d.name;
  if(id!=='pallet')for(const k of Object.keys(S.beaten))if(k.startsWith(id+':'))delete S.beaten[k];   // trainers rematch every visit
  const el=$('loc');el.innerHTML=`<b>${esc(d.name)}</b>${id!=='pallet'?`<small>${esc(REG[id].topic)}</small>`:'<small>Your journey begins here</small>'}`;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');
  $('where').textContent=d.name;music(id);syncWorld();
}

/* ---------- world state sync (npc visibility, items, gates) ---------- */
function npcOn(n){if(n.kind==='trainer')return !S.beaten[n.reg+':'+n.idx];if(n.kind==='boss')return !S.bossDone[n.reg];if(n.kind==='gary')return !!S.bossDone[n.reg]&&!S.garyDone[n.reg];return true;}
function syncWorld(){
  for(const n of WORLD.npcs){const on=npcOn(n);n.active=on;if(n.mark)n.mark.visible=on;if(n.kind==='gary')n.person.g.visible=on;}
  for(const it of WORLD.items)it.o.visible=!S.items[it.reg];
  for(const d of DIST){const lk=!distUnlocked(d.i);if(d.gate&&d.gate.barrier){d.gate.barrier.forEach(b=>b.visible=lk);}d.locked=lk;}
}
function toastOnce(t){const now=performance.now();if(now-(toastOnce.t||0)<2500)return;toastOnce.t=now;toast(t);}

/* ---------- wild Pokémon ---------- */
const WILDL=[];
function initWilds(){for(const z of WORLD.zones){z.wilds=[];z.q=[];}}
function spawnWild(z){
  const R=REG[z.reg],rare=R.rare&&R.rare.length&&R_()<.18,spc=pick_(rare?R.rare:R.wild);
  const mk=mkPoke(spc,false);let x,zz,tries=0;do{const a=R_()*TAU,r=Math.sqrt(R_())*(z.r-1.2);x=z.x+Math.cos(a)*r;zz=z.z+Math.sin(a)*r;}while(!z.water&&tries++<8&&Math.hypot(x-P.x,zz-P.z)<6);
  const w={sp:spc,zone:z,m:mk,x,z:zz,yaw:R_()*TAU,tx:x,tz:zz,wait:R_()*2,mood:z.water?'bold':pick_(['shy','calm','calm','bold']),rare,t:R_()*10,spd:0,reg:z.reg};
  mk.g.position.set(x,z.water?WY+.05:gh(x,zz),zz);mk.g.rotation.y=w.yaw;scene.add(mk.g);z.wilds.push(w);return w;
}
function removeWild(w){scene.remove(w.m.g);const z=w.zone,i=z.wilds.indexOf(w);if(i>=0)z.wilds.splice(i,1);z.q.push(performance.now()+(10+R_()*14)*1000);}
function updateWilds(dt){
  const now=performance.now();
  for(const z of WORLD.zones){
    const dz=Math.hypot(P.x-z.x,P.z-z.z),near=dz<z.r+130;
    if(near){z.q=z.q.filter(t=>{if(t<=now&&z.wilds.length<4){spawnWild(z);return false;}return true;});while(z.wilds.length<(z.water?6:4)&&!z.q.length)spawnWild(z);}
    for(const w of z.wilds){
      w.m.g.visible=near;if(!near)continue;w.t+=dt;
      const dx=P.x-w.x,dy=P.z-w.z,d=Math.hypot(dx,dy);let sx=0,sz=0,spd=0;
      const R=z.water?z.r:z.r+2;
      if(w.mood==='shy'&&d<10){sx=-dx/d;sz=-dy/d;spd=4.6;}
      else if(w.mood==='bold'&&d<(z.water?24:9)&&P.immune<=0){sx=dx/d;sz=dy/d;spd=z.water?2.2:2.7;}
      else{if(w.wait>0){w.wait-=dt;}else{const ex=w.tx-w.x,ez=w.tz-w.z,ed=Math.hypot(ex,ez);if(ed<.6){w.wait=1+R_()*3.5;const a=R_()*TAU,r=Math.sqrt(R_())*(z.r-1.5);w.tx=z.x+Math.cos(a)*r;w.tz=z.z+Math.sin(a)*r;}else{sx=ex/ed;sz=ez/ed;spd=1.1;}}}
      if(spd){w.x+=sx*spd*dt;w.z+=sz*spd*dt;const ZD=Math.hypot(w.x-z.x,w.z-z.z);if(ZD>R){w.x=z.x+(w.x-z.x)/ZD*R;w.z=z.z+(w.z-z.z)/ZD*R;}
        if(!z.water)resolveCollide(w,.5);
        let da=Math.atan2(sx,sz)-w.yaw;da=Math.atan2(Math.sin(da),Math.cos(da));w.yaw+=da*Math.min(1,dt*7);}
      else if(d<13){let da=Math.atan2(dx,dy)-w.yaw;da=Math.atan2(Math.sin(da),Math.cos(da));w.yaw+=da*Math.min(1,dt*3);}
      w.spd=lerp(w.spd,spd,Math.min(1,dt*6));
      const gy=z.water?WY+.05+Math.sin(w.t*1.7)*.06:gh(w.x,w.z);w.m.g.position.set(w.x,gy+w.m.hover,w.z);w.m.g.rotation.y=w.yaw;w.m.update(w.t,w.spd);
      // encounter
      if(P.immune<=0&&!busy()&&d<(z.water?(onDock(P.x,P.z)?4:-1):2.3+w.m.radius*.6)){startWild(w);return;}
    }
  }
}
async function flashScreen(ms){const f=$('flash');f.style.transition='none';f.style.opacity=1;void f.offsetWidth;f.style.transition=`opacity ${ms||700}ms`;f.style.opacity=0;}
async function startWild(w){
  LOCK=true;sfx('hit');
  const pop=document.createElement('div');pop.className='encounter';pop.textContent='A wild Pokémon appeared!';$('app').appendChild(pop);
  await sleep(550);pop.remove();
  const res=await wildEncounter(w);
  if(w.zone.wilds.includes(w))removeWild(w);P.immune=4;LOCK=false;
  S.x=P.x;S.y=P.z;
}

/* ---------- trainers: sight cone ---------- */
let spotting=false;
async function spotTrainer(n){
  spotting=true;LOCK=true;sfx('hit');
  const sp=n.mark;if(sp){sp.scale.set(1.6,1.6,1);}
  const t0=performance.now();
  await new Promise(res=>{const st=()=>{const dx=P.x-n.x,dz=P.z-n.z,d=Math.hypot(dx,dz);n.person.g.rotation.y=Math.atan2(dx,dz);
    if(d>3.2){const k=Math.min(d-3.2,12*.016);n.x+=dx/d*k;n.z+=dz/d*k;resolveCollide(n,.5);n.person.g.position.set(n.x,gh(n.x,n.z),n.z);n.person.update(5,(performance.now()-t0)/1000,.016);}
    if(d<=3.4||performance.now()-t0>2500)res();else requestAnimationFrame(st);};st();});
  if(sp)sp.scale.set(.9,.9,1);
  await trainerFight(n,true);LOCK=false;spotting=false;
}
function checkTrainers(){
  if(spotting||busy()||P.immune>0)return;
  for(const n of WORLD.trainers){if(!n.active)continue;const dx=P.x-n.x,dz=P.z-n.z,d=Math.hypot(dx,dz);if(d>15)continue;
    let da=Math.atan2(dx,dz)-n.yaw;da=Math.atan2(Math.sin(da),Math.cos(da));if(Math.abs(da)<.55){spotTrainer(n);return;}}
}

/* ---------- interactions ---------- */
function findInteract(){let best=null,bd=1e9;for(const it of WORLD.interacts){if(!it.active())continue;const d=Math.hypot(P.x-it.x,P.z-it.z);if(d<it.r&&d<bd){bd=d;best=it;}}return best;}
async function interact(){if(busy())return;const it=curIt||findInteract();if(!it)return;LOCK=true;try{await it.run();}catch(e){console.error(e);}finally{LOCK=false;}}
function checkItems(){for(const it of WORLD.items){if(S.items[it.reg])continue;if(Math.hypot(P.x-it.x,P.z-it.z)<2){pickupItem(it.reg);return;}}}

/* ---------- input ---------- */
const MV={arrowup:'f',w:'f',arrowdown:'b',s:'b',arrowleft:'l',a:'l',arrowright:'r',d:'r'};
addEventListener('keydown',e=>{
  auInit();const k=e.key,kl=k.toLowerCase();
  if(!$('title').classList.contains('hide'))return;
  if(MV[kl]){e.preventDefault();held.add(MV[kl]);return;}
  if(kl==='shift'){held.add('run');return;}
  if(kl==='q'){held.add('cl');return;}if(kl==='e'){held.add('cr');return;}
  if(!$('qmodal').classList.contains('hide')){if('12345'.includes(k)&&k.length===1)qKey(+k-1);else if(k==='Enter'||k===' ')qKey(-1);return;}
  if(!$('dlg').classList.contains('hide')){if(kl==='z'||kl==='f'||k==='Enter'||k===' '){e.preventDefault();dlgNext();}return;}
  if(k==='Escape'){if(!$('panel').classList.contains('hide')){closePanel();return;}if(!busy())openMenu();return;}
  if(!$('panel').classList.contains('hide')||!$('battle').classList.contains('hide'))return;
  if(LOCK)return;
  if(kl==='z'||kl==='f'||k==='Enter'||k===' '){e.preventDefault();interact();}
  else if(kl==='m')openRegionMap();else if(kl==='p')openParty();
});
addEventListener('keyup',e=>{const kl=e.key.toLowerCase();if(MV[kl])held.delete(MV[kl]);if(kl==='shift')held.delete('run');if(kl==='q')held.delete('cl');if(kl==='e')held.delete('cr');});
addEventListener('blur',()=>held.clear());
document.querySelectorAll('#touch button').forEach(b=>{const k=b.dataset.k,m={up:'f',down:'b',left:'l',right:'r',run:'run',camL:'cl',camR:'cr'}[k];
  const dn=e=>{e.preventDefault();auInit();if(m)held.add(m);else if(k==='act'){if(!$('dlg').classList.contains('hide'))dlgNext();else interact();}else if(k==='menu'&&!busy())openMenu();};
  const up=e=>{e.preventDefault();if(m)held.delete(m);};
  b.addEventListener('pointerdown',dn);b.addEventListener('pointerup',up);b.addEventListener('pointerleave',up);b.addEventListener('pointercancel',up);});
let drag=null;
cv.addEventListener('pointerdown',e=>{auInit();drag={x:e.clientX,y:e.clientY};cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);});
cv.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;CAM.yaw-=dx*.006;CAM.pitch=clamp(CAM.pitch+dy*.004,.08,1.2);});
addEventListener('pointerup',()=>{drag=null;});
cv.addEventListener('wheel',e=>{CAM.dist=clamp(CAM.dist+Math.sign(e.deltaY)*.8,4,18);e.preventDefault();},{passive:false});

/* ---------- per-frame ---------- */
const SPD_WALK=9,SPD_RUN=19;
function updatePlayer(dt){
  const can=!busy();let ix=0,iz=0;
  if(can){if(held.has('f'))iz+=1;if(held.has('b'))iz-=1;if(held.has('r'))ix+=1;if(held.has('l'))ix-=1;}
  if(held.has('cl'))CAM.yaw-=dt*1.8;if(held.has('cr'))CAM.yaw+=dt*1.8;
  const cy=CAM.yaw,fx=-Math.sin(cy),fz=-Math.cos(cy),rx=Math.cos(cy),rz=-Math.sin(cy);
  let wx=fx*iz+rx*ix,wz=fz*iz+rz*ix;const wl=Math.hypot(wx,wz);
  const target=wl>0?(held.has('run')?SPD_RUN:SPD_WALK)*(offRoad(P.x,P.z,5)?1:1.12):0;
  if(wl>0){wx/=wl;wz/=wl;}
  P.vx=lerp(P.vx,wx*target,Math.min(1,dt*12));P.vz=lerp(P.vz,wz*target,Math.min(1,dt*12));
  P.x+=P.vx*dt;P.z+=P.vz*dt;resolveCollide(P,.55);
  // locked districts push the player back
  for(const d of DIST){if(!d.locked)continue;const dx=P.x-d.x,dz=P.z-d.z,dd=Math.hypot(dx,dz),lim=d.R+2;if(dd<lim){P.x=d.x+dx/dd*lim;P.z=d.z+dz/dd*lim;P.vx*=.2;P.vz*=.2;toastOnce('🔒 '+d.name+' is locked — finish the question cycle (★★★) in '+REGS[d.i-1].name+' first!');}}
  P.spd=Math.hypot(P.vx,P.vz);
  if(P.spd>.4){let da=Math.atan2(P.vx,P.vz)-P.yaw;da=Math.atan2(Math.sin(da),Math.cos(da));P.yaw+=da*Math.min(1,dt*12);}
  let gy=gh(P.x,P.z);if(onDock(P.x,P.z))gy=Math.max(gy,WY+.62);P.y=lerp(P.y,gy,Math.min(1,dt*18));
  P.ash.g.position.set(P.x,P.y,P.z);P.ash.g.rotation.y=P.yaw;P.ash.update(Math.min(P.spd,10),gT,dt);
  P.immune=Math.max(0,P.immune-dt);S.x=P.x;S.y=P.z;
}
function updateFollower(dt){
  if(!FOL)return;const f=FOL,dx=P.x-f.x,dz=P.z-f.z,d=Math.hypot(dx,dz);let spd=0;
  if(d>2.6){spd=Math.min(P.spd*1.3+2,d*4);f.x+=dx/d*spd*dt;f.z+=dz/d*spd*dt;}
  if(d>40){f.x=P.x-2;f.z=P.z-2;}
  const q={x:f.x,z:f.z};resolveCollide(q,.4);f.x=q.x;f.z=q.z;
  if(d>1.2){let da=Math.atan2(dx,dz)-f.yaw;da=Math.atan2(Math.sin(da),Math.cos(da));f.yaw+=da*Math.min(1,dt*8);}
  f.spd=lerp(f.spd,spd,Math.min(1,dt*8));
  f.m.g.position.set(f.x,gh(f.x,f.z)+f.m.hover,f.z);f.m.g.rotation.y=f.yaw;f.m.update(gT,f.spd);
}
function updateCamera(dt,title){
  if(title){const a=gT*.07;CAM.tx=0;CAM.ty=14;CAM.tz=0;camera.position.set(Math.cos(a)*62,26,Math.sin(a)*62-6);camera.lookAt(0,9,-4);return;}
  const tx=P.x,ty=P.y+1.7,tz=P.z;CAM.tx=lerp(CAM.tx,tx,Math.min(1,dt*14));CAM.ty=lerp(CAM.ty,ty,Math.min(1,dt*10));CAM.tz=lerp(CAM.tz,tz,Math.min(1,dt*14));
  const cp=Math.cos(CAM.pitch),d=CAM.dist+P.spd*.06;let cx=CAM.tx+Math.sin(CAM.yaw)*cp*d,cz=CAM.tz+Math.cos(CAM.yaw)*cp*d,cyy=CAM.ty+Math.sin(CAM.pitch)*d;
  const gmin=gh(cx,cz)+1.1;if(cyy<gmin)cyy=gmin;
  camera.position.set(cx,cyy,cz);camera.lookAt(CAM.tx,CAM.ty+.2,CAM.tz);
  const sh=CAM.shake;if(sh>0){camera.position.x+=(Math.random()-.5)*sh;camera.position.y+=(Math.random()-.5)*sh;CAM.shake=Math.max(0,sh-dt*3);}
}
function animateWorld(dt){
  for(const s of WORLD.spin){if(s.mesh)s.mesh.rotation.y+=dt*1.6;if(s.bob){if(s.bobBase===undefined)s.bobBase=s.o.position.y;s.o.position.y=s.bobBase+Math.sin(gT*1.5+s.o.position.x)*.18;s.o.rotation.y+=dt*.4;}
    if(s.pulse){const k=1+Math.sin(gT*3)*.06;s.o.scale.set(k,1,k);}}
  poolMat.opacity=.6*ENV.night;GT.value=gT;updateAmbient(dt);
  for(const n of WORLD.npcs){const dx=P.x-n.x,dz=P.z-n.z,d=Math.hypot(dx,dz);if(d>70){continue;}
    if(n.kind!=='trainer'&&n.kind!=='boss'&&d<9){let da=Math.atan2(dx,dz)-n.person.g.rotation.y;da=Math.atan2(Math.sin(da),Math.cos(da));n.person.g.rotation.y+=da*Math.min(1,dt*3);}
    n.person.update(0,gT+n.x,dt);if(n.mark&&n.mark.visible)n.mark.position.y=2.6+Math.sin(gT*3+n.x)*.12;}
  for(const d of DIST)if(d.gate&&d.gate.barrier&&d.locked){d.gate.barrier[0].material.opacity=.28+Math.sin(gT*3)*.1;}
}
const mini=$('mini'),mx=mini.getContext('2d');
function drawRadar(){
  const W=mini.width,H=mini.height,c=W/2,sc=W/2/95,cy=CAM.yaw,cs=Math.cos(cy),sn=Math.sin(cy);
  const T=(x,z)=>{const dx=x-P.x,dz=z-P.z;return[c+(dx*cs-dz*sn)*sc,c-(-dx*sn-dz*cs)*sc];};
  mx.clearRect(0,0,W,H);mx.save();mx.beginPath();mx.arc(c,c,c-1,0,TAU);mx.clip();mx.fillStyle='#0b1220';mx.fillRect(0,0,W,H);
  for(const d of DISTALL){const[px,py]=T(d.x,d.z);mx.fillStyle=(GYMTYPE[d.id]||'#7a9ad0')+'44';mx.beginPath();mx.arc(px,py,d.R*sc,0,TAU);mx.fill();}
  mx.strokeStyle='#c8b888';mx.lineWidth=2;for(const pl of ROADS){mx.beginPath();let st=false;for(let i=0;i<pl.length;i+=2){const[px,py]=T(pl[i][0],pl[i][1]);if(!st){mx.moveTo(px,py);st=true;}else mx.lineTo(px,py);}mx.stroke();}
  mx.fillStyle='#4a90e0';{const[px,py]=T(LAKE.x,LAKE.z);mx.beginPath();mx.arc(px,py,LAKE.r*sc,0,TAU);mx.fill();}
  const dot=(x,z,col,r)=>{const[px,py]=T(x,z);if(px<-4||py<-4||px>W+4||py>H+4)return;mx.fillStyle=col;mx.beginPath();mx.arc(px,py,r,0,TAU);mx.fill();};
  for(const it of WORLD.items)if(!S.items[it.reg])dot(it.x,it.z,'#ffe04a',2.5);
  for(const n of WORLD.npcs){if(!n.active)continue;if(n.kind==='boss')dot(n.x,n.z,'#ffb020',4);else if(n.kind==='gary')dot(n.x,n.z,'#b060ff',3.5);else if(n.kind==='trainer')dot(n.x,n.z,'#ff4a4a',2.5);else if(n.kind==='joy')dot(n.x,n.z,'#ff8ab8',3);}
  for(const z of WORLD.zones)for(const w of z.wilds)dot(w.x,w.z,w.rare?'#ffd0ff':'#ffffff',2);
  for(const d of DIST)if(d.locked){const[px,py]=T(d.x,d.z);mx.fillStyle='#ff5070';mx.font='bold 14px sans-serif';mx.textAlign='center';mx.fillText('🔒',px,py+5);}
  mx.restore();mx.strokeStyle='#fff8';mx.lineWidth=2;mx.beginPath();mx.arc(c,c,c-1,0,TAU);mx.stroke();
  mx.save();mx.translate(c,c);mx.rotate(P.yaw-cy+Math.PI);mx.fillStyle='#fff';mx.strokeStyle='#e22';mx.lineWidth=1.5;mx.beginPath();mx.moveTo(0,-7);mx.lineTo(5,5);mx.lineTo(0,2);mx.lineTo(-5,5);mx.closePath();mx.fill();mx.stroke();mx.restore();
  mx.fillStyle='#fff';mx.font='bold 10px sans-serif';mx.textAlign='center';mx.fillText('N',...T(P.x-Math.sin(0)*0,P.z-95).map((v,i)=>i?Math.max(11,Math.min(W-3,v)):Math.max(8,Math.min(W-8,v))));
}
function clockStr(){const h=Math.floor(ENV.T),m=Math.floor((ENV.T-h)*60);return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');}
let last=performance.now(),started=false;
function loop(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;frameN++;gT+=dt;
  try{
    const title=!$('title').classList.contains('hide');
    if(B3&&B3.active){B3.update(dt);renderFX(B3.scene,B3.cam,dt);}
    else{
      if(!title){updatePlayer(dt);updateFollower(dt);if(!busy()){updateWilds(dt);checkTrainers();checkItems();}
        syncT-=dt;if(syncT<=0){syncT=.6;enterCheck();syncWorld();setFollower();}
        promptT-=dt;if(promptT<=0){promptT=.1;curIt=busy()?null:findInteract();const p=$('prompt');if(curIt){p.innerHTML=`<b>F</b> ${esc(curIt.label)}`;p.classList.remove('hide');}else p.classList.add('hide');}
        rocketT-=dt;if(rocketT<=0){rocketT=120+Math.random()*140;if(!busy()&&MAP.rid!=='pallet'&&districtAt(P.x,P.z)&&P.immune<=0)(async()=>{LOCK=true;await flashScreen(500);await rocketEncounter();LOCK=false;P.immune=5;})();}
        if(frameN%3===0){drawRadar();$('clock').textContent=(ENV.night>.5?'🌙 ':'☀️ ')+clockStr();}}
      else $('prompt').classList.add('hide');
      animateWorld(dt);atmosphere(dt,title?0:P.x,title?20:P.z);updateCamera(dt,title);
      P.ash.g.visible=!title;if(FOL)FOL.m.g.visible=!title;
      renderFX(scene,camera,dt);
    }
  }catch(e){if(!loop.err){loop.err=1;console.error('loop',e);}}
  requestAnimationFrame(loop);
}

/* ---- HUD ---- */
function updateHUD(){
  const ts=totalStars();
  $('hud').innerHTML=`<span class="chip">🪙 ${fmt(S.coins)}</span><span class="chip">★ ${ts}/18</span><span class="chip">🏅 ${Object.keys(S.bossDone||{}).length}/6</span><span class="chip">Trainer Lv ${trainerLevel()}</span><span class="chip" id="clock"></span><span class="grow"></span>
  <button class="btn sm" onclick="openParty()">Party</button><button class="btn sm" onclick="openBag()">Bag</button><button class="btn sm" onclick="openDex()">Pokédex</button><button class="btn sm" onclick="openCard()">Card</button><button class="btn sm" onclick="openRegionMap()">Map</button><button class="btn sm" onclick="openMenu()">Menu</button><button class="btn sm" onclick="toggleMute()">${S.set.mute?'🔇':'🔊'}</button>`;
  $('starboard').innerHTML='<b>★ '+ts+'/18</b><br>'+REGS.map(r=>{const s=starsOf(r.id);return r.key.padEnd(2,' ').replace(/ /g,'&nbsp;')+' '+[1,2,3].map(i=>`<span class="star ${s>=i?'on':''}">★</span>`).join('');}).join('<br>');
  document.body.classList.toggle('cb',!!S.set.cb);document.body.classList.remove('t1','t2','t3');document.body.classList.add('t'+S.set.text);
}
function toggleMute(){S.set.mute=!S.set.mute;auInit();cmSync();updateHUD();saveGame();}
