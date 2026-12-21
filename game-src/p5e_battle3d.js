/* 5e: 3D battle arena. Hooks used by p6: B3.start/stop/setFoe/setMe/lunge/hit/faint/burst/shake/levelUp/ball* */
const B3S=new THREE.Scene(),B3C=new THREE.PerspectiveCamera(46,1,.1,600);
const B3G={ground:{forest:'#3f7a2e',moon:'#5a5470',plant:'#7c7a50',saffron:'#6a4a88',seafoam:'#bfe0ee',victory:'#7a5a38',pallet:'#5fa83a'}};
const glowSpr=canvasTex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});
const ME_POS=new THREE.Vector3(-2.1,0,2.5),FOE_POS=new THREE.Vector3(2.9,0,-2.7),ASH_POS=new THREE.Vector3(-5.4,0,6.4);
B3=(function(){
  const hemi=new THREE.HemisphereLight(0xdfeaff,0x405030,.8),dir=new THREE.DirectionalLight(0xffeedd,2.2);dir.castShadow=true;dir.shadow.mapSize.set(1024,1024);Object.assign(dir.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:80});dir.shadow.bias=-.0005;dir.shadow.normalBias=.3;dir.position.set(12,22,10);
  const flashL=new THREE.PointLight(0xffffff,0,26,2);
  B3S.add(hemi,dir,dir.target,flashL);
  const S3={active:false,scene:B3S,cam:B3C,root:null,me:null,foe:null,ash:null,parts:[],t:0,shk:0,orbit:0,camMode:0,camT:0,decor:null,ring1:null,ring2:null,reg:'forest',ball:null,tweens:[]};
  const tw=(dur,fn)=>new Promise(res=>{S3.tweens.push({t:0,dur,fn,res});});
  const easeOut=t=>1-Math.pow(1-t,3);
  S3.tw=tw;
  function clearRoot(){if(S3.root){B3S.remove(S3.root);S3.root.traverse(o=>{if(o.geometry&&o.userData.own)o.geometry.dispose();});}S3.root=new THREE.Group();B3S.add(S3.root);S3.parts=[];S3.tweens=[];S3.me=S3.foe=S3.ash=S3.ball=null;}
  function ringTex(col){return canvasTex(128,128,(g,w,h)=>{g.strokeStyle=col;g.lineWidth=7;g.beginPath();g.arc(64,64,52,0,TAU);g.stroke();g.lineWidth=2;g.beginPath();g.arc(64,64,38,0,TAU);g.stroke();});}
  S3.start=function(cfg){
    S3.active=true;clearRoot();const reg=cfg.region||'forest';S3.reg=reg;const R=S3.root;
    const fc=scene.fog.color,night=ENV.night;
    B3S.background=fc.clone();B3S.fog=new THREE.FogExp2(fc.clone(),.012);
    hemi.intensity=.35+.55*ENV.dayF;dir.intensity=.5+1.9*ENV.dayF;dir.color.copy(night>.5?C('#8fa8ff'):C('#fff1d6'));
    const gcol=B3G.ground[reg]||'#5fa83a';
    const g=new THREE.Mesh(new THREE.CircleGeometry(60,48),new THREE.MeshStandardMaterial({color:C(gcol),roughness:.95}));g.rotation.x=-Math.PI/2;g.receiveShadow=true;R.add(g);
    const arena=new THREE.Mesh(new THREE.CylinderGeometry(11,11.6,.4,40),new THREE.MeshStandardMaterial({color:C(reg==='seafoam'?'#dff4ff':reg==='saffron'?'#3a2a5a':'#b8b0a0'),roughness:.8}));arena.position.y=-.18;arena.receiveShadow=true;R.add(arena);
    if(reg==='seafoam'){const w=new THREE.Mesh(new THREE.CircleGeometry(60,40),new THREE.MeshStandardMaterial({map:waterTex,color:C('#4a90d8'),roughness:.1,metalness:.3,transparent:true,opacity:.9}));w.rotation.x=-Math.PI/2;w.position.y=-.35;R.add(w);g.visible=false;}
    for(const [p,col] of [[ME_POS,'#4aa3ff'],[FOE_POS,'#ff6a6a']]){const r=new THREE.Mesh(new THREE.CircleGeometry(2.6,32),new THREE.MeshBasicMaterial({map:ringTex(col),transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending}));r.rotation.x=-Math.PI/2;r.position.set(p.x,.04,p.z);R.add(r);S3.parts.push({spin:r});}
    // scenery ring
    const rs=mulberry32(hashStr('b3'+reg));const M=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:C(c),roughness:.85},o||{}));
    for(let i=0;i<46;i++){const a=i/46*TAU+rs()*.1,r=15+rs()*20,x=Math.cos(a)*r,z=Math.sin(a)*r,s=1+rs()*1.6;let m;
      if(reg==='forest'||reg==='pallet'){m=new THREE.Group();const t=new THREE.Mesh(new THREE.CylinderGeometry(.3,.45,3,6),M('#5a3c22'));t.position.y=1.5;m.add(t);for(let k=0;k<3;k++){const c=new THREE.Mesh(new THREE.ConeGeometry(2.2-k*.5,2.4,8),M(['#2a6a2c','#2f7a30','#348a36'][k]));c.position.y=3+k*1.3;m.add(c);}}
      else if(reg==='moon'||reg==='victory'){m=new THREE.Mesh(rs()<.5?new THREE.IcosahedronGeometry(1.6,0):new THREE.OctahedronGeometry(1.6,0),rs()<.4&&reg==='moon'?M('#7ae0ff',{emissive:C('#3ab0ff'),emissiveIntensity:.8,roughness:.3}):M(reg==='moon'?'#4a4658':'#6a4a3a',{flatShading:true}));m.scale.set(1,1+rs()*2.2,1);m.position.y=1.2;}
      else if(reg==='plant'){m=new THREE.Mesh(new THREE.BoxGeometry(2.4,4+rs()*5,2.4),M('#55555e',{metalness:.5,roughness:.5}));m.position.y=2.5;}
      else if(reg==='saffron'){const h=6+rs()*22;m=new THREE.Mesh(new THREE.BoxGeometry(5,h,5),M(rs()<.5?'#c8a8e0':'#a8d0e8',{emissive:C('#ff6af0'),emissiveIntensity:.12*(1+night*2)}));m.position.y=h/2;}
      else{m=new THREE.Mesh(new THREE.OctahedronGeometry(1.4,0),M('#e8f6ff',{roughness:.15,flatShading:true}));m.scale.set(1.2,1.6+rs()*2,1.2);m.position.y=1.2;}
      m.position.x=x;m.position.z=z;m.scale.multiplyScalar(s*(reg==='saffron'?1:.9));if(reg==='saffron')m.scale.set(1,1,1);m.rotation.y=rs()*TAU;m.traverse(o=>{if(o.isMesh)o.castShadow=true;});R.add(m);}
    if(reg==='victory'||reg==='plant'){const lv=new THREE.PointLight(reg==='victory'?0xff6a20:0xffe040,.8,40,2);lv.position.set(0,4,-12);R.add(lv);}
    // Ash
    S3.ash=mkAsh();S3.ash.g.position.copy(ASH_POS);S3.ash.g.rotation.y=Math.atan2(FOE_POS.x-ASH_POS.x,FOE_POS.z-ASH_POS.z);R.add(S3.ash.g);
    S3.t=0;S3.orbit=0;S3.camMode=0;S3.shk=0;resize();
  };
  S3.stop=function(){S3.active=false;if(S3.root){B3S.remove(S3.root);S3.root=null;}S3.parts=[];S3.tweens=[];S3.me=S3.foe=S3.ash=S3.ball=null;};
  function place(side,mk){const wrap=new THREE.Group(),pos=side==='me'?ME_POS:FOE_POS,tgt=side==='me'?FOE_POS:ME_POS;wrap.position.copy(pos);wrap.rotation.y=Math.atan2(tgt.x-pos.x,tgt.z-pos.z);wrap.add(mk.g);mk.g.position.y=mk.hover;
    const e={side,mk,wrap,base:pos.clone(),dead:false,t:Math.random()*9,sx:1};S3.root.add(wrap);return e;}
  function puff(pos,col,n,sp){for(let i=0;i<n;i++)spawnP(pos,col,sp||3,.9);}
  function spawnP(pos,col,speed,life,grav){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:glowSpr,color:new THREE.Color(col),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));m.position.copy(pos);m.scale.setScalar(.35+Math.random()*.5);const a=Math.random()*TAU,b=Math.random()*Math.PI-.4;
    m.userData={v:new THREE.Vector3(Math.cos(a)*Math.cos(b),Math.sin(b)*.8+.4,Math.sin(a)*Math.cos(b)).multiplyScalar(speed*(.4+Math.random()*.8)),life,max:life,g:grav===undefined?-3:grav};S3.root.add(m);S3.parts.push({sp:m});}
  S3.setFoe=function(mon,anim){if(!S3.active)return;if(S3.foe)S3.root.remove(S3.foe.wrap);const mk=mkPoke(mon.sp,mon.shiny);const e=place('foe',mk);S3.foe=e;
    if(anim!==false){e.wrap.scale.setScalar(.01);const p=FOE_POS.clone();p.y=1;puff(p,'#ffffff',22,4);tw(.6,t=>{const k=easeOut(t);e.wrap.scale.setScalar(Math.max(.01,k));});}};
  S3.setMe=function(mon,anim){if(!S3.active)return;if(S3.me)S3.root.remove(S3.me.wrap);const mk=mkPoke(mon.sp,mon.shiny);const e=place('me',mk);S3.me=e;
    if(anim!==false){e.wrap.scale.setScalar(.01);const p=ME_POS.clone();p.y=1;puff(p,'#ffe080',26,4.5);tw(.6,t=>{const k=easeOut(t);e.wrap.scale.setScalar(Math.max(.01,k));});}};
  const ent=s=>s==='me'?S3.me:S3.foe;
  S3.lunge=function(side){const a=ent(side),b=ent(side==='me'?'foe':'me');if(!a||!b)return sleep(300);S3.camMode=1;S3.camT=0;S3.camSide=side;
    const d=b.base.clone().sub(a.base).setY(0).normalize();return tw(.38,t=>{const k=Math.sin(t*Math.PI);a.wrap.position.copy(a.base).addScaledVector(d,k*2.2);a.wrap.position.y=k*.35;});};
  function debris(to,geo,col,n,spd,above,emis){const ms=[];for(let i=0;i<n;i++){const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:C(col),roughness:.6,emissive:emis?C(col):0x000000,emissiveIntensity:emis?.6:0}));m.scale.setScalar(.1+Math.random()*.2);m.position.copy(to).add(new THREE.Vector3((Math.random()-.5)*(above?1.6:.4),(above?3+Math.random()*4:0),(Math.random()-.5)*(above?1.6:.4)));m.castShadow=true;S3.root.add(m);
      ms.push({m,v:new THREE.Vector3((Math.random()-.5)*spd,above?-5:2+Math.random()*spd,(Math.random()-.5)*spd),w:new THREE.Vector3(Math.random()*8,Math.random()*8,Math.random()*8)});}
    let last=0;tw(1.2,t=>{const dt=(t-last)*1.2;last=t;for(const o of ms){o.v.y-=14*dt;o.m.position.addScaledVector(o.v,dt);if(o.m.position.y<.15){o.m.position.y=.15;o.v.multiplyScalar(.3);o.v.y=Math.abs(o.v.y)*.3;}o.m.rotation.x+=o.w.x*dt;o.m.rotation.y+=o.w.y*dt;if(t>.75)o.m.scale.multiplyScalar(1-dt*2);}if(t>=1)for(const o of ms)S3.root.remove(o.m);});}
  function ringFx(to,col,delay,size,y){setTimeout(()=>{if(!S3.root)return;const rg=new THREE.Mesh(new THREE.RingGeometry(.35,.55,40),new THREE.MeshBasicMaterial({color:new THREE.Color(col),transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));rg.position.copy(to);rg.position.y=y===undefined?.1:y;rg.rotation.x=-Math.PI/2;S3.root.add(rg);tw(.55,t=>{rg.scale.setScalar(1+t*size);rg.material.opacity=1-t;if(t>=1)S3.root.remove(rg);});},delay);}
  function bolt(to,col){const grp=new THREE.Group();for(let k=0;k<4;k++){const pts=[];let x=to.x+(Math.random()-.5)*.6,z=to.z+(Math.random()-.5)*.6;for(let i=0;i<=10;i++){const y=14-i*(14-to.y)/10;pts.push(new THREE.Vector3(x,y,z));x+=(Math.random()-.5)*(i<9?1.3:.1);z+=(Math.random()-.5)*(i<9?1.3:.1);}
      grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:k?new THREE.Color(col):0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})));}
    S3.root.add(grp);return tw(.28,t=>{grp.visible=Math.floor(t*14)%2===0||t<.2;grp.children.forEach(l=>l.material.opacity=1-t*.6);if(t>=1)S3.root.remove(grp);});}
  const ROCKG=new THREE.DodecahedronGeometry(1,0),SHARD=new THREE.OctahedronGeometry(1,0),LEAF=new THREE.PlaneGeometry(1.4,.8),BUB=new THREE.SphereGeometry(1,10,8);
  function impact(type,to,col,sc,eff){
    const n=k=>Math.max(4,Math.round(k*sc));
    switch(type){
      case'fire':puff(to,col,n(30),5*sc);for(let i=0;i<n(36);i++)spawnP(to,['#ff9a30','#ffd060','#ff4a10'][i%3],3.5*sc,1.1,3.5);ringFx(to,'#ff7a20',0,8*sc);break;
      case'water':for(let i=0;i<n(46);i++)spawnP(to,['#6ab8ff','#bfe4ff','#3a80e0'][i%3],6*sc,1,-9);ringFx(to,'#9ad0ff',0,10*sc);ringFx(to,'#ffffff',120,7*sc);break;
      case'grass':debris(to,LEAF,'#5ac840',n(18),6*sc,false,true);puff(to,'#9aff70',n(18),4*sc);ringFx(to,'#7aff50',0,7*sc);break;
      case'electric':for(let i=0;i<n(40);i++)spawnP(to,i%2?'#fff27a':'#ffffff',8*sc,.5,-2);ringFx(to,'#ffe840',0,9*sc);ringFx(to,'#ffffff',80,5*sc);break;
      case'ice':debris(to,SHARD,'#bff0ff',n(22),7*sc,false,true);puff(to,'#e8f8ff',n(20),4*sc);ringFx(to,'#bff0ff',0,9*sc);break;
      case'rock':debris(to,ROCKG,'#8a7860',n(14),3,true);puff(to,'#b0a090',n(18),3*sc);ringFx(to,'#c0b090',250,8*sc);break;
      case'ground':debris(to,ROCKG,'#9a7040',n(12),5,false);for(let i=0;i<n(30);i++)spawnP(to.clone().setY(.2),'#b89060',5*sc,1.1,-1);ringFx(to,'#c09050',0,13*sc);ringFx(to,'#a07038',140,9*sc);break;
      case'poison':debris(to,BUB,'#c050e0',n(16),2.5*sc,false,true);puff(to,'#d878ff',n(20),3*sc);ringFx(to,'#b040d0',0,7*sc);break;
      case'psychic':for(let k=0;k<3;k++)ringFx(to,'#ff7ad8',k*110,7*sc,1.1);puff(to,'#ffb0ec',n(26),3*sc);break;
      case'ghost':for(let k=0;k<3;k++)ringFx(to,'#7a40c0',k*130,8*sc,.4);for(let i=0;i<n(34);i++)spawnP(to,i%2?'#5a20a0':'#c090ff',3*sc,1.4,1.5);break;
      case'fighting':for(let i=0;i<n(44);i++)spawnP(to,'#ffffff',10*sc,.35,0);puff(to,'#ff8040',n(14),6*sc);ringFx(to,'#ff6030',0,11*sc);break;
      case'flying':for(let i=0;i<n(36);i++)spawnP(to,'#e8f0ff',7*sc,.7,0);ringFx(to,'#d0e0ff',0,12*sc,1);ringFx(to,'#ffffff',90,9*sc,.7);break;
      case'bug':puff(to,'#b8e030',n(28),4*sc);debris(to,BUB,'#90c020',n(10),3*sc,false,true);ringFx(to,'#a0d020',0,6*sc);break;
      case'dragon':puff(to,'#7a50ff',n(36),6*sc);ringFx(to,'#9a70ff',0,12*sc);ringFx(to,'#ff7a30',100,9*sc);break;
      default:puff(to,col,n(30),5*sc);for(let i=0;i<n(24);i++)spawnP(to,'#ffffff',9*sc,.35,0);ringFx(to,col,0,9*sc);}
  }
  S3.burst=function(side,type){const eff=S3.nextEff===undefined?1:S3.nextEff;S3.nextEff=undefined;const col=TCOL[type]||'#ffffff',b=ent(side),a=ent(side==='me'?'foe':'me');if(!a||!b)return;
    const sc=eff>1?1.45:eff===0?.35:eff<1?.65:1;const from=a.base.clone();from.y=1.2;const to=b.base.clone();to.y=1.1;
    const fin=()=>{impact(type,to,col,sc,eff);if(eff>1)puff(to,'#ffffff',16,9);flashL.color.set(eff>1?'#ffffff':col);flashL.position.copy(to).setY(2.5);flashL.intensity=eff>1?80:eff===0?6:40;S3.shk=Math.max(S3.shk,eff>1?1.1:eff===0?0:eff<1?.15:.45);};
    if(type==='electric'){tw(.18,()=>{}).then(()=>{bolt(to,col);fin();});return;}
    const proj=new THREE.Sprite(new THREE.SpriteMaterial({map:glowSpr,color:new THREE.Color(col),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));proj.scale.setScalar(1.8*Math.max(.6,sc));S3.root.add(proj);
    const rise=type==='fire'?2:type==='water'||type==='ice'?-4:0,spread=type==='psychic'||type==='ghost'?.8:0;
    tw(type==='ground'||type==='rock'?.12:.32,t=>{proj.position.lerpVectors(from,to,t);proj.position.y+=Math.sin(t*Math.PI)*.8;if(spread)proj.position.x+=Math.sin(t*20)*.25*spread;if(Math.random()<.9)spawnP(proj.position,col,1.4,.45,rise);if(t>=1)S3.root.remove(proj);}).then(fin);};
  S3.hit=function(side){const e=ent(side);if(!e)return sleep(400);
    return sleep(300).then(()=>{const d=e.base.clone().sub((side==='me'?FOE_POS:ME_POS)).setY(0).normalize();let f=0;return tw(.55,t=>{const kb=Math.sin(Math.min(1,t*2)*Math.PI)*.9;e.wrap.position.copy(e.base).addScaledVector(d,kb);const on=Math.floor(t*10)%2===0&&t<.8;if(on!==!!f){f=on?1:0;e.mk.flash(on);}if(t>=1)e.mk.flash(false);});});};
  S3.faint=function(side){const e=ent(side);if(!e)return sleep(600);e.dead=true;return tw(.9,t=>{e.wrap.position.y=-t*1.4;e.wrap.scale.set(1-t*.2,Math.max(.01,1-t),1-t*.2);e.wrap.rotation.z=t*.9;if(t>.3&&Math.random()<.5)spawnP(e.base.clone().setY(.8),'#9a9ab0',1.5,.6,1);});};
  S3.shake=function(){S3.shk=Math.max(S3.shk,.8);return sleep(400);};
  S3.levelUp=function(){const e=S3.me;if(!e)return sleep(800);const p=e.base.clone();for(let i=0;i<50;i++){const q=p.clone();q.x+=(Math.random()-.5)*2;q.y=.2;q.z+=(Math.random()-.5)*2;spawnP(q,'#ffe45a',2,1.4,2.5);}return tw(.9,t=>{e.wrap.position.y=Math.sin(t*Math.PI)*.6;});};
  /* --- catching --- */
  S3.ballThrow=async function(col){const e=S3.foe;if(!e)return;const from=ASH_POS.clone().setY(1.6),to=FOE_POS.clone().setY(1.3);
    const g=new THREE.Group(),top=new THREE.Mesh(new THREE.SphereGeometry(.32,16,10,0,TAU,0,Math.PI/2),new THREE.MeshStandardMaterial({color:C(col||'#e03030'),roughness:.3})),bot=new THREE.Mesh(new THREE.SphereGeometry(.32,16,10,0,TAU,Math.PI/2,Math.PI/2),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.3})),bt=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),new THREE.MeshBasicMaterial({color:0xffffff}));bt.position.z=.31;g.add(top,bot,bt);S3.root.add(g);S3.ball=g;
    S3.camMode=2;S3.camT=0;
    await tw(.7,t=>{g.position.lerpVectors(from,to,t);g.position.y+=Math.sin(t*Math.PI)*3;g.rotation.x=t*10;});
    puff(to,'#ffffff',24,5);e.mk.flash(true);
    await tw(.5,t=>{const k=1-t;e.wrap.scale.setScalar(Math.max(.01,k));g.position.lerp(FOE_POS.clone().setY(.35),t*.3);});
    e.mk.flash(false);g.position.set(FOE_POS.x,.35,FOE_POS.z);
    await tw(.4,t=>{g.position.y=.35+Math.abs(Math.cos(t*Math.PI*1.5))*(1-t)*.9;});};
  S3.ballShake=function(){const g=S3.ball;if(!g)return sleep(550);return tw(.55,t=>{g.rotation.z=Math.sin(t*Math.PI*2)*.5;});};
  S3.ballCaught=async function(){const g=S3.ball;if(!g)return;for(let i=0;i<60;i++){const q=g.position.clone();q.y+=.3;spawnP(q,['#ffe45a','#ffffff','#8fe8ff'][i%3],4,1.2,1);}flashL.color.set('#ffe080');flashL.position.copy(g.position).setY(2);flashL.intensity=30;await tw(.9,t=>{g.scale.setScalar(1+Math.sin(t*Math.PI)*.4);});};
  S3.ballBreak=async function(){S3.camMode=0;const g=S3.ball,e=S3.foe;if(g){puff(g.position.clone().setY(.6),'#ffffff',26,5);S3.root.remove(g);S3.ball=null;}if(e){e.wrap.scale.setScalar(.01);await tw(.5,t=>e.wrap.scale.setScalar(Math.max(.01,easeOut(t))));}};
  S3.clearBall=function(){if(S3.ball){S3.root.remove(S3.ball);S3.ball=null;}};
  S3.fit=function(w,h){B3C.aspect=w/h;const mob=w<700;B3C.setViewOffset(w,h,0,Math.round(h*(mob?.2:.17)),w,h);B3C.updateProjectionMatrix();};
  S3.camMode2=function(m){S3.camMode=m;S3.camT=0;};
  /* --- per frame --- */
  S3.update=function(dt){
    S3.t+=dt;S3.camT+=dt;
    for(let i=S3.tweens.length-1;i>=0;i--){const w=S3.tweens[i];w.t+=dt;const k=Math.min(1,w.t/w.dur);w.fn(k);if(k>=1){S3.tweens.splice(i,1);w.res();}}
    for(const e of[S3.me,S3.foe]){if(!e||e.dead&&e.wrap.scale.y<.05)continue;e.t+=dt;if(!e.dead)e.mk.update(S3.t+e.t,0);e.mk.g.position.y=e.mk.hover+Math.sin(S3.t*2+e.t)*.03;}
    if(S3.ash)S3.ash.update(0,S3.t,dt);
    for(let i=S3.parts.length-1;i>=0;i--){const p=S3.parts[i];if(p.spin){p.spin.rotation.z+=dt*.6;continue;}const m=p.sp,u=m.userData;u.life-=dt;if(u.life<=0){S3.root.remove(m);m.material.dispose();S3.parts.splice(i,1);continue;}u.v.y+=u.g*dt;m.position.addScaledVector(u.v,dt);m.material.opacity=u.life/u.max;m.scale.multiplyScalar(1-dt*.8);}
    flashL.intensity=Math.max(0,flashL.intensity-dt*160);
    S3.shk=Math.max(0,S3.shk-dt*1.6);
    // camera: slow orbit, with cinematic push-ins
    S3.orbit+=dt*.25;const base=new THREE.Vector3(-8.2+Math.sin(S3.orbit)*2.2,3.4+Math.sin(S3.orbit*.7)*.4,9.2+Math.cos(S3.orbit*.8)*1),look=new THREE.Vector3(.4,1.05,-.1);
    let pos=base,lk=look;
    if(S3.camMode===1&&S3.camT<1.1){const k=Math.sin(Math.min(1,S3.camT/1.1)*Math.PI),side=S3.camSide;const a=side==='me'?ME_POS:FOE_POS,b=side==='me'?FOE_POS:ME_POS;const dir=b.clone().sub(a).setY(0).normalize(),perp=new THREE.Vector3(-dir.z,0,dir.x);
      const cp=a.clone().addScaledVector(dir,-4).addScaledVector(perp,4.2).setY(2.6);pos=base.clone().lerp(cp,k*.85);lk=look.clone().lerp(b.clone().setY(1.1),k*.7);}
    else if(S3.camMode===2){const k=Math.min(1,S3.camT/.8);pos=base.clone().lerp(new THREE.Vector3(-3,3,7.5),k*.8);lk=look.clone().lerp(FOE_POS.clone().setY(.8),k*.9);}
    B3C.position.copy(pos);if(S3.shk>0){B3C.position.x+=(Math.random()-.5)*S3.shk;B3C.position.y+=(Math.random()-.5)*S3.shk;}B3C.lookAt(lk);
  };
  return S3;
})();
