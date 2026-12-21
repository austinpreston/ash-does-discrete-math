/* 5g: ambient particles per district (pollen, fireflies, snow, embers...) */
const AMB={n:520,box:42,pts:null,pos:null,vel:null,ph:null,cfg:{pallet:{c:'#ffc8e0',s:.32,vy:-.35,dx:.6,night:0,o:.7},forest:{c:'#d8ff70',s:.3,vy:.05,dx:.5,night:1,o:.95},moon:{c:'#8fd8ff',s:.28,vy:.15,dx:.3,night:0,o:.85},plant:{c:'#ffe650',s:.2,vy:.5,dx:1.1,night:0,o:.8},saffron:{c:'#d890ff',s:.3,vy:.1,dx:.35,night:0,o:.8},seafoam:{c:'#ffffff',s:.26,vy:-1.4,dx:.7,night:0,o:.95},victory:{c:'#ff8a30',s:.26,vy:1.3,dx:.8,night:0,o:.95}}};
(function(){const n=AMB.n,g=new THREE.BufferGeometry();AMB.pos=new Float32Array(n*3);AMB.ph=new Float32Array(n);for(let i=0;i<n;i++){AMB.pos[i*3]=(Math.random()-.5)*AMB.box;AMB.pos[i*3+1]=Math.random()*18;AMB.pos[i*3+2]=(Math.random()-.5)*AMB.box;AMB.ph[i]=Math.random()*TAU;}
  g.setAttribute('position',new THREE.BufferAttribute(AMB.pos,3));
  AMB.pts=new THREE.Points(g,new THREE.PointsMaterial({map:glowSpr,size:.3,sizeAttenuation:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,color:0xffffff,opacity:.8}));AMB.pts.frustumCulled=false;scene.add(AMB.pts);AMB.col=new THREE.Color('#ffffff');})();
function updateAmbient(dt){
  const id=(typeof MAP!=='undefined'&&MAP.rid)||'pallet',c=AMB.cfg[id]||AMB.cfg.pallet,m=AMB.pts.material;
  AMB.col.lerp(new THREE.Color(c.c),Math.min(1,dt*2));m.color.copy(AMB.col);m.size=lerp(m.size,c.s,Math.min(1,dt*2));
  const vis=c.night?clamp(ENV.night*1.4,0,1):(id==='saffron'||id==='moon'||id==='victory'||id==='plant')?1:.7;
  m.opacity=lerp(m.opacity,c.o*vis,Math.min(1,dt*2));AMB.pts.visible=m.opacity>.02;if(!AMB.pts.visible)return;
  const p=AMB.pos,B=AMB.box,h=B/2,t=gT;
  for(let i=0;i<AMB.n;i++){const k=i*3,ph=AMB.ph[i];
    p[k]+=(Math.sin(t*.6+ph)*c.dx)*dt;p[k+2]+=(Math.cos(t*.5+ph*1.3)*c.dx)*dt;p[k+1]+=c.vy*dt+Math.sin(t*1.1+ph)*.15*dt;
    // wrap around the player
    const rx=p[k]-P.x,rz=p[k+2]-P.z,ry=p[k+1]-P.y;
    if(rx>h)p[k]-=B;else if(rx<-h)p[k]+=B;if(rz>h)p[k+2]-=B;else if(rz<-h)p[k+2]+=B;
    if(ry>16)p[k+1]-=17;else if(ry<-1)p[k+1]+=17;}
  AMB.pts.geometry.attributes.position.needsUpdate=true;
}
