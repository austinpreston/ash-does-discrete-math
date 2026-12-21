
/* ======================== ENGINE (3D, Three.js) ======================== */
/* 5a: renderer, atmosphere (day/night + district weather), terrain, roads, collisions */
const $=id=>document.getElementById(id);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const C=h=>new THREE.Color(h).convertSRGBToLinear();           // sRGB hex -> linear colour
const cv=$('cv');let B3=null;
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(58,1,0.15,1100);
function resize(){const w=Math.max(2,$('app').clientWidth),h=Math.max(2,$('app').clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(B3)B3.fit(w,h);if(window.FXresize)FXresize(w,h);}
addEventListener('resize',resize);
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(rep[0],rep[1]);t.anisotropy=4;return t;}
const R_=mulberry32(777),rr=(a,b)=>a+R_()*(b-a),ri_=(a,b)=>Math.floor(rr(a,b+1));
// ---- noise ----
const _pm=Array.from({length:256},()=>R_());
const _h=(a,b)=>_pm[((a*73856093)^(b*19349663))&255];
function vnoise(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);return lerp(lerp(_h(xi,yi),_h(xi+1,yi),u),lerp(_h(xi,yi+1),_h(xi+1,yi+1),u),v);}
const fbm=(x,y)=>vnoise(x,y)*.5+vnoise(x*2.1,y*2.1)*.25+vnoise(x*4.3,y*4.3)*.125+vnoise(x*8.7,y*8.7)*.0625;

/* ---- world layout: hub in the middle, six districts on a ring road ---- */
const RING=145,DR=58,DANG=[-90,-30,30,90,150,210];
const HUB={id:'pallet',x:0,z:0,R:46,name:'Pallet Town'};
const DIST=REGS.map((r,i)=>{const a=DANG[i]*Math.PI/180;return{id:r.id,i,x:Math.cos(a)*RING,z:Math.sin(a)*RING,R:DR,a,name:r.name};});
const DISTALL=[HUB].concat(DIST);
const ROADS=[];
(function(){const sp=[];for(let z=18;z>=DIST[0].z+1;z-=4)sp.push([0,z]);ROADS.push(sp);
  const ring=[];for(let a=DANG[0];a<=DANG[5]+.01;a+=1.5){const r=a*Math.PI/180;ring.push([Math.cos(r)*RING,Math.sin(r)*RING]);}ROADS.push(ring);})();
function distToRoad(x,z){let best=1e9;for(const pl of ROADS)for(let i=0;i<pl.length-1;i++){const a=pl[i],b=pl[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz||1;const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/l2,0,1);const d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);if(d<best)best=d;}return best;}
const LAKE={x:DIST[4].x+Math.cos(DIST[4].a)*32,z:DIST[4].z+Math.sin(DIST[4].a)*32,r:23},WY=-1.1;
const dockLocal=(x,z)=>{const a=DIST[4].a,dx=x-DIST[4].x,dz=z-DIST[4].z;return{u:dx*Math.cos(a)+dz*Math.sin(a),w:-dx*Math.sin(a)+dz*Math.cos(a)};};
const onDock=(x,z)=>{const l=dockLocal(x,z);return l.u>7&&l.u<19&&Math.abs(l.w)<1.9;};
function rawH(x,z){
  const r=Math.hypot(x,z);let h=(fbm(x*.011,z*.011)-.5)*40;
  let m=smooth(14,52,distToRoad(x,z));
  for(const d of DISTALL)m=Math.min(m,smooth(d.R*.85,d.R+26,Math.hypot(x-d.x,z-d.z)));
  h*=m;h+=(fbm(x*.07,z*.07)-.5)*1.3*(.06+.94*m);
  const ob=smooth(185,240,r);h+=ob*ob*85*(.55+fbm(x*.03,z*.03));
  const dl=Math.hypot(x-LAKE.x,z-LAKE.z);h-=(1-smooth(LAKE.r-9,LAKE.r+6,dl))*5.2;
  return h;}
const TN=191,TSIZE=580,TCELL=TSIZE/(TN-1),HEI=new Float32Array(TN*TN);
for(let j=0;j<TN;j++)for(let i=0;i<TN;i++)HEI[j*TN+i]=rawH(-TSIZE/2+i*TCELL,-TSIZE/2+j*TCELL);
function gh(x,z){const fx=clamp((x+TSIZE/2)/TCELL,0,TN-1.001),fz=clamp((z+TSIZE/2)/TCELL,0,TN-1.001),i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j;
  return lerp(lerp(HEI[j*TN+i],HEI[j*TN+i+1],u),lerp(HEI[(j+1)*TN+i],HEI[(j+1)*TN+i+1],u),v);}

/* ---- district atmosphere ---- */
const ATM={pallet:{fog:'#cfe6ff',fd:1,sun:1,amb:1,open:1,g:'#79c25a'},forest:{fog:'#86b08e',fd:1.6,sun:.78,amb:.95,open:.55,g:'#3a8532'},moon:{fog:'#2b2347',fd:1.9,sun:.3,amb:.62,open:.05,g:'#5e5878'},
 plant:{fog:'#b5b39a',fd:1.2,sun:.85,amb:.95,open:.7,g:'#7a7a6c'},saffron:{fog:'#e0acf0',fd:1.1,sun:.9,amb:1.05,open:.9,g:'#b9a4cc'},seafoam:{fog:'#d4f0ff',fd:1.25,sun:1,amb:1.15,open:.95,g:'#e2f5ff'},
 victory:{fog:'#8a3e24',fd:1.5,sun:.65,amb:.9,open:.5,g:'#8e5c3a'},wild:{fog:'#bfdcf2',fd:1,sun:1,amb:1,open:1,g:'#62a04a'}};
for(const k in ATM){ATM[k].fc=C(ATM[k].fog);ATM[k].gc=C(ATM[k].g);}

/* ---- terrain mesh ---- */
const detailTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#d8d8d8';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){const v=150+Math.random()*105|0;g.fillStyle=`rgba(${v},${v},${v},.35)`;const s=1+Math.random()*3;g.fillRect(Math.random()*w,Math.random()*h,s,s);}},[110,110]);
const terrainGeo=new THREE.PlaneGeometry(TSIZE,TSIZE,TN-1,TN-1);terrainGeo.rotateX(-Math.PI/2);
(function(){const pos=terrainGeo.attributes.position,col=new Float32Array(pos.count*3),tmp=new THREE.Color(),rock=C('#7d766e'),sand=C('#d8c690'),snow=C('#f2f8ff');
  for(let k=0;k<pos.count;k++){const x=pos.getX(k),z=pos.getZ(k),h=HEI[k];pos.setY(k,h);
    let tw=0;tmp.setRGB(0,0,0);for(const d of DISTALL){const w=smooth(d.R+22,d.R-8,Math.hypot(x-d.x,z-d.z));if(w>0){tmp.r+=ATM[d.id].gc.r*w;tmp.g+=ATM[d.id].gc.g*w;tmp.b+=ATM[d.id].gc.b*w;tw+=w;}}
    const wl=Math.max(0,1-tw);tmp.r+=ATM.wild.gc.r*wl;tmp.g+=ATM.wild.gc.g*wl;tmp.b+=ATM.wild.gc.b*wl;const s=Math.max(1,tw);tmp.multiplyScalar(1/s);
    const dl=Math.hypot(x-LAKE.x,z-LAKE.z);if(dl<LAKE.r+7)tmp.lerp(sand,.55*(1-smooth(LAKE.r-2,LAKE.r+7,dl)));
    const hr=smooth(10,34,h);tmp.lerp(rock,hr*.9);tmp.lerp(snow,smooth(38,60,h));
    const n=.88+.24*fbm(x*.15,z*.15);tmp.multiplyScalar(n);col[k*3]=tmp.r;col[k*3+1]=tmp.g;col[k*3+2]=tmp.b;}
  terrainGeo.setAttribute('color',new THREE.BufferAttribute(col,3));terrainGeo.attributes.position.needsUpdate=true;terrainGeo.computeVertexNormals();})();
const terrain=new THREE.Mesh(terrainGeo,new THREE.MeshStandardMaterial({vertexColors:true,map:detailTex,roughness:.96,metalness:0}));
terrain.receiveShadow=true;scene.add(terrain);
// water (lake in Seafoam)
const waterTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#2a8fd0';g.fillRect(0,0,w,h);for(let i=0;i<260;i++){g.strokeStyle=`rgba(255,255,255,${.05+Math.random()*.18})`;g.lineWidth=1+Math.random()*2;const x=Math.random()*w,y=Math.random()*h;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+14,y-6,x+30,y);g.stroke();}},[9,9]);
const water=new THREE.Mesh(new THREE.CircleGeometry(LAKE.r+6,64),new THREE.MeshStandardMaterial({map:waterTex,transparent:true,opacity:.86,roughness:.12,metalness:.25}));
water.rotation.x=-Math.PI/2;water.position.set(LAKE.x,WY,LAKE.z);scene.add(water);
// roads
const roadTex=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#3a3d45';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){const v=40+Math.random()*40|0;g.fillStyle=`rgb(${v},${v},${v+6})`;g.fillRect(Math.random()*w,Math.random()*h,2,2);}g.fillStyle='#e8e8e8';g.fillRect(7,0,3,h);g.fillRect(w-10,0,3,h);g.fillStyle='#f0c020';g.fillRect(w/2-2,0,4,h*.55);},[1,1]);
function ribbon(pts,w,mat,yoff){const pos=[],uv=[],idx=[];let s=0;
  for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;const nx=-tz,nz=tx,x=pts[i][0],z=pts[i][1];
    if(i>0)s+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
    for(const sd of[-1,1]){const px=x+nx*w/2*sd,pz=z+nz*w/2*sd;pos.push(px,gh(px,pz)+yoff,pz);uv.push(sd<0?0:1,s/8);}
    if(i<pts.length-1){const k=i*2;idx.push(k,k+2,k+1,k+1,k+2,k+3);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.receiveShadow=true;return m;}
const roadMat=new THREE.MeshStandardMaterial({map:roadTex,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
ROADS.forEach(p=>scene.add(ribbon(p,7.5,roadMat,.1)));

/* ---- collisions (spatial hash) ---- */
const CELL=14,GRID=new Map();
const gk=(i,j)=>i*4096+j;
function gridAdd(o,x0,z0,x1,z1){for(let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++)for(let j=Math.floor(z0/CELL);j<=Math.floor(z1/CELL);j++){const k=gk(i+2048,j+2048);let a=GRID.get(k);if(!a){a=[];GRID.set(k,a);}a.push(o);}}
function addCircle(x,z,r){gridAdd({t:0,x,z,r},x-r,z-r,x+r,z+r);}
function addBox(x0,z0,x1,z1){gridAdd({t:1,x0,z0,x1,z1},x0,z0,x1,z1);}
function resolveCollide(p,rad){
  const ci=Math.floor(p.x/CELL),cj=Math.floor(p.z/CELL);
  for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){const a=GRID.get(gk(i+2048,j+2048));if(!a)continue;
    for(const o of a){
      if(o.t===0){const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz),m=rad+o.r;if(d<m&&d>1e-4){p.x=o.x+dx/d*m;p.z=o.z+dz/d*m;}}
      else{const cx_=clamp(p.x,o.x0,o.x1),cz_=clamp(p.z,o.z0,o.z1);let dx=p.x-cx_,dz=p.z-cz_,d=Math.hypot(dx,dz);
        if(d<rad){if(d>1e-4){p.x=cx_+dx/d*rad;p.z=cz_+dz/d*rad;}else{const l=p.x-o.x0,r=o.x1-p.x,t=p.z-o.z0,b=o.z1-p.z,mn=Math.min(l,r,t,b);if(mn===l)p.x=o.x0-rad;else if(mn===r)p.x=o.x1+rad;else if(mn===t)p.z=o.z0-rad;else p.z=o.z1+rad;}}}}}
  // lake (walkable only on the dock) and world edge
  const lx=p.x-LAKE.x,lz=p.z-LAKE.z,ld=Math.hypot(lx,lz);if(ld<LAKE.r+rad&&!onDock(p.x,p.z)&&ld>1e-4){p.x=LAKE.x+lx/ld*(LAKE.r+rad);p.z=LAKE.z+lz/ld*(LAKE.r+rad);}
  const r=Math.hypot(p.x,p.z);if(r>198){p.x*=198/r;p.z*=198/r;}
}
const offRoad=(x,z,m=11)=>distToRoad(x,z)>m;
function districtAt(x,z){let best=null,bd=1e9;for(const d of DISTALL){const dd=Math.hypot(x-d.x,z-d.z);if(dd<d.R&&dd<bd){bd=dd;best=d;}}return best;}
const distUnlocked=i=>i===0||starsOf(REGS[i-1].id)>=3;

/* ---- sky, starPts, clouds, lights ---- */
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3(0,1,0)},sunCol:{value:new THREE.Color()},sunAmt:{value:1}},
 vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 top,hor,sunCol,sunDir;uniform float sunAmt;varying vec3 vP;void main(){float h=clamp(vP.y,0.,1.);vec3 c=mix(hor,top,pow(h,.55));float s=max(dot(normalize(vP),normalize(sunDir)),0.);c+=sunCol*(pow(s,900.)*6.+pow(s,28.)*.45)*sunAmt;gl_FragColor=vec4(c,1.);}'});
const sky=new THREE.Mesh(new THREE.SphereGeometry(900,32,16),skyMat);sky.renderOrder=-10;scene.add(sky);
const starGeo=new THREE.BufferGeometry(),sp_=[];for(let i=0;i<1800;i++){const a=Math.random()*TAU,b=Math.acos(Math.random()*.97),r=850;sp_.push(r*Math.sin(b)*Math.cos(a),r*Math.cos(b),r*Math.sin(b)*Math.sin(a));}
starGeo.setAttribute('position',new THREE.Float32BufferAttribute(sp_,3));
const starPts=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffffff,size:2.4,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));scene.add(starPts);
const cloudTex=canvasTex(128,64,(g,w,h)=>{for(let i=0;i<26;i++){const x=20+Math.random()*(w-40),y=h/2+(Math.random()-.5)*14,r=10+Math.random()*16,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);}});
const clouds=[];for(let i=0;i<26;i++){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,transparent:true,opacity:.8,depthWrite:false,fog:false}));const a=Math.random()*TAU,r=60+Math.random()*420;m.position.set(Math.cos(a)*r,130+Math.random()*60,Math.sin(a)*r);m.scale.set(150+Math.random()*120,70+Math.random()*30,1);scene.add(m);clouds.push(m);}
const hemi=new THREE.HemisphereLight(0xcfe6ff,0x556b3a,.7);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1d6,2.2);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:400});sun.shadow.bias=-.0004;sun.shadow.normalBias=.6;scene.add(sun,sun.target);
scene.fog=new THREE.FogExp2(0xbfdcf2,.0035);
const GLOW=[];                                     // materials whose emissive scales with night
function glowMat(m,base){m.userData.gbase=base;GLOW.push(m);return m;}
const ENV={T:10.3,night:0,dayF:1,wxName:'pallet',sunDir:new THREE.Vector3(0,1,0)};
const _c1=new THREE.Color(),_c2=new THREE.Color(),_c3=new THREE.Color();
function atmosphere(dt,px,pz){
  ENV.T=(ENV.T+dt/45)%24;                                     // one game hour = 45 s
  const ang=(ENV.T-6)/12*Math.PI,elev=Math.sin(ang);
  const dayF=smooth(-.08,.28,elev),sunset=clamp(1-Math.abs(elev)/.32,0,1);ENV.dayF=dayF;ENV.night=1-dayF;
  // district weights
  let fr=0,fg=0,fb=0,fd=0,sm=0,am=0,op=0,tw=0;
  for(const d of DISTALL){const w=smooth(d.R+32,d.R-6,Math.hypot(px-d.x,pz-d.z));if(w<=0)continue;const a=ATM[d.id];fr+=a.fc.r*w;fg+=a.fc.g*w;fb+=a.fc.b*w;fd+=a.fd*w;sm+=a.sun*w;am+=a.amb*w;op+=a.open*w;tw+=w;}
  const wl=Math.max(0,1-tw),a=ATM.wild;fr+=a.fc.r*wl;fg+=a.fc.g*wl;fb+=a.fc.b*wl;fd+=a.fd*wl;sm+=a.sun*wl;am+=a.amb*wl;op+=a.open*wl;const n=tw+wl;fr/=n;fg/=n;fb/=n;fd/=n;sm/=n;am/=n;op/=n;
  const hor=_c1.setRGB(fr,fg,fb),night=C('#0a1030'),dusk=C('#ff8a4a');
  const horizon=new THREE.Color().copy(night).multiply(_c2.setRGB(fr*3+.2,fg*3+.2,fb*3+.2)).lerp(hor,dayF).lerp(dusk,sunset*.55*(1-op*.2));
  const topDay=new THREE.Color().copy(hor).lerp(C('#2f6fe0'),.75*op),topNight=C('#03061a'),top=new THREE.Color().copy(topNight).lerp(topDay,dayF).lerp(C('#6a3f86'),sunset*.3);
  skyMat.uniforms.top.value.copy(top);skyMat.uniforms.hor.value.copy(horizon);
  const sd=ENV.sunDir.set(Math.cos(ang)*.85,Math.max(elev,-.4)+(elev<0?0:0),.45).normalize();if(elev<0)sd.set(Math.cos(ang)*.85,elev,.45).normalize();
  skyMat.uniforms.sunDir.value.copy(sd);skyMat.uniforms.sunCol.value.copy(C('#ffd9a0'));skyMat.uniforms.sunAmt.value=smooth(-.1,.05,elev)*op;
  scene.fog.color.copy(horizon);scene.fog.density=.0036*fd*(1+(1-dayF)*.35);
  // light: sun by day, moon by night
  const moon=new THREE.Vector3(-sd.x,Math.abs(sd.y)*.9+.25,-sd.z).normalize(),dir=new THREE.Vector3().copy(sd).lerp(moon,1-dayF).normalize();
  if(dir.y<.12)dir.y=.12;dir.normalize();
  sun.position.set(px+dir.x*110,Math.max(gh(px,pz),0)+dir.y*110,pz+dir.z*110);sun.target.position.set(px,gh(px,pz),pz);sun.target.updateMatrixWorld();
  sun.color.copy(C('#fff1d6')).lerp(C('#ff9a50'),sunset*.8).lerp(C('#8fa8ff'),1-dayF);
  sun.intensity=lerp(.45,2.4,dayF)*sm*(0.35+0.65*Math.max(.15,Math.sin(Math.max(ang,0.05))>0?1:1));
  hemi.color.copy(horizon).lerp(C('#9ec4ff'),.35*dayF);hemi.groundColor.copy(C('#4a5a38')).multiplyScalar(.5+.5*dayF);hemi.intensity=(.2+.62*dayF)*am;
  renderer.toneMappingExposure=1.02+.12*(1-dayF);
  starPts.material.opacity=clamp((ENV.night-.45)*1.8,0,1)*op;starPts.position.set(px,0,pz);sky.position.set(px,0,pz);
  for(const m of GLOW)m.emissiveIntensity=m.userData.gbase*(.05+1.3*ENV.night);
  const cl=lerp(.12,1,dayF);for(const c of clouds){c.material.opacity=.75*op*clamp(cl+.15,0,1);c.material.color.setScalar(.3+.7*clamp(dayF+sunset*.4,0,1));c.position.x+=dt*1.2;if(c.position.x-px>520)c.position.x-=1040;}
  ENV.wxName=tw>0.2?'':'';
}
