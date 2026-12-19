/* 5f: post-processing pipeline (HDR, MSAA, bloom, SSAO, ACES grade, vignette, grain). Desktop build. */
const FX={ready:false,on:true,ao:true,bloom:true,pr:1};
let composer,fxRender,fxBloom,fxSao,fxGrade;
const GradeShader={uniforms:{tDiffuse:{value:null},exposure:{value:1},time:{value:0},vig:{value:.32},grain:{value:.035},sat:{value:1.04},con:{value:1.06},ca:{value:.0018}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float exposure,time,vig,grain,sat,con,ca;varying vec2 vUv;
 vec3 aces(vec3 x){x*=exposure*.6;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}
 void main(){vec2 d=vUv-.5;float r2=dot(d,d);vec3 c;c.r=texture2D(tDiffuse,vUv+d*ca*r2*8.).r;c.g=texture2D(tDiffuse,vUv).g;c.b=texture2D(tDiffuse,vUv-d*ca*r2*8.).b;
  c=aces(c);float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);c=(c-.5)*con+.5;
  c*=1.-vig*smoothstep(.12,.62,r2*1.9);c+=(h(vUv*vec2(1920.,1080.))-.5)*grain;
  c=pow(max(c,0.),vec3(1./2.2));gl_FragColor=vec4(c,1.);}`};
function initFX(){
  try{
    const w=Math.max(2,$('app').clientWidth),h=Math.max(2,$('app').clientHeight);
    FX.pr=Math.min(window.devicePixelRatio||1,2);renderer.setPixelRatio(FX.pr);
    const rt=new THREE.WebGLMultisampleRenderTarget(w*FX.pr,h*FX.pr,{type:THREE.HalfFloatType,format:THREE.RGBAFormat});rt.samples=4;
    composer=new THREE.EffectComposer(renderer,rt);composer.setPixelRatio(FX.pr);composer.setSize(w,h);
    fxRender=new THREE.RenderPass(scene,camera);composer.addPass(fxRender);
    fxSao=new THREE.SAOPass(scene,camera,false,true);fxSao.params.saoBias=.5;fxSao.params.saoIntensity=.012;fxSao.params.saoScale=8;fxSao.params.saoKernelRadius=22;fxSao.params.saoMinResolution=0;fxSao.params.saoBlur=true;fxSao.params.saoBlurRadius=6;fxSao.params.saoBlurStdDev=4;fxSao.params.saoBlurDepthCutoff=.01;composer.addPass(fxSao);
    fxBloom=new THREE.UnrealBloomPass(new THREE.Vector2(w,h),.55,.7,.82);composer.addPass(fxBloom);
    fxGrade=new THREE.ShaderPass(GradeShader);composer.addPass(fxGrade);
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;sun.shadow.mapSize.set(4096,4096);sun.shadow.camera.left=-70;sun.shadow.camera.right=70;sun.shadow.camera.top=70;sun.shadow.camera.bottom=-70;
    FX.ready=true;applyFX();
  }catch(e){console.error('FX init failed, using basic renderer',e);FX.ready=false;}
}
function applyFX(){
  FX.on=!(S.set&&S.set.fx===false);FX.ao=!(S.set&&S.set.ao===false);
  renderer.toneMapping=(FX.ready&&FX.on)?THREE.NoToneMapping:THREE.ACESFilmicToneMapping;
  if(FX.ready){fxSao.enabled=FX.ao;fxBloom.enabled=true;}
}
function FXresize(w,h){if(!FX.ready)return;composer.setPixelRatio(FX.pr);composer.setSize(w,h);fxBloom.resolution.set(w,h);}
function renderFX(sc,cam,dt){
  if(!FX.ready||!FX.on){renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.render(sc,cam);return;}
  renderer.toneMapping=THREE.NoToneMapping;
  fxRender.scene=sc;fxRender.camera=cam;fxSao.scene=sc;fxSao.camera=cam;
  const battle=sc!==scene;fxSao.enabled=FX.ao&&!battle;fxBloom.strength=battle?.22:(.3+.5*ENV.night);fxBloom.threshold=battle?1.1:.9;
  fxGrade.uniforms.exposure.value=renderer.toneMappingExposure;fxGrade.uniforms.time.value=(performance.now()%10000)/1000;
  composer.render(dt);
}
