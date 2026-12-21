
/* ============================= BATTLE =============================== */
let B=null,QC=null;
const BALLS={ball:{n:'Poké Ball',m:1,c:'#e03030'},great:{n:'Great Ball',m:1.5,c:'#3060e0'},ultra:{n:'Ultra Ball',m:2,c:'#e0c020'}};
const scaleLvl=l=>Math.max(3,Math.round((l+partyAvg())/2));
const activeMon=()=>S.party[B.ai],curFoe=()=>B.foes[B.fi];
const qLevelFor=(rid,min)=>Math.max(min||1,Math.min(3,starsOf(rid)+1));

/* ---------- question modal ---------- */
function askQ(ctx){
  return new Promise(res=>{
    const q=ctx.q||getQuestion(ctx);QC={q,ctx,res,done:false,hid:new Set(),sheetPaid:false,t:ctx.noTimer?0:(S.set.timer?45:0),iv:null};
    $('qmodal').classList.remove('hide');renderQ();
    if(QC.t){QC.iv=setInterval(()=>{if(!QC||QC.done){return;}QC.t--;const b=$('qtimer');if(b)b.style.width=(QC.t/45*100)+'%';if(QC.t<=0)answerQ(-1);},1000);}
  });
}
function renderQ(){
  const {q,ctx}=QC,pg=regProgress(q.region),lv=ctx.counts===false?'Practice':`Pass ${pg.pass} · ${pg.n}/${pg.t} cut`;
  $('qmodal').innerHTML=`<div class="qbox">
   <div class="row"><b>${esc(REG[q.region]?REG[q.region].topic:'Mixed')}</b><span class="chip">${lv}</span><span class="grow" style="flex:1"></span><span class="chip">🔥 streak ${S.streak}</span></div>
   ${QC.t?'<div id="qtimer" style="width:100%"></div>':''}
   <div class="qtext">${renderMath(q.text)}</div>
   <div id="qopts">${q.options.map((o,i)=>`<button class="qopt ${QC.hid.has(i)?'gone':''}" data-i="${i}" ${QC.hid.has(i)?'disabled':''}><b>${i+1}</b>${renderMath(o)}</button>`).join('')}</div>
   <div class="row" id="qtools"><button class="btn sm" id="qsheet">📜 Formula Sheet ${ctx.freeSheet||(B&&B.sheet)||QC.sheetPaid?'(free)':'(5🪙)'}</button><button class="btn sm" id="qhint">💡 Hint ${S.inv.hint>0?`(${S.inv.hint} left)`:'(10🪙)'}</button><span class="mut" style="font-size:.75em">Choose the single best, most precise answer. Fair dice/cards/coins/“uniformly random” ⇒ uniform probability space. Keys 1–5.</span></div>
   <div id="qexp"></div></div>`;
  document.querySelectorAll('.qopt').forEach(b=>b.onclick=()=>answerQ(+b.dataset.i));
  $('qsheet').onclick=openSheet;$('qhint').onclick=useHint;
}
function qKey(n){if(!QC)return;if(QC.done){if(n===-1||n>=0)finishQ();return;}if(n>=0&&n<QC.q.options.length&&!QC.hid.has(n))answerQ(n);}
function useHint(){
  if(QC.done)return;if(QC.hid.size>=(QC.q.options.length>=5?2:1))return;
  if(S.inv.hint>0)S.inv.hint--;else if(S.coins>=10)S.coins-=10;else{toast('Not enough coins for a hint (10🪙).');return;}
  const wrong=QC.q.options.map((_,i)=>i).filter(i=>i!==QC.q.answerIndex&&!QC.hid.has(i));shuffle(wrong).slice(0,QC.q.options.length>=5?2:1).forEach(i=>QC.hid.add(i));updateHUD();renderQ();
}
function openSheet(){
  const free=QC.ctx.freeSheet||(B&&B.sheet)||QC.sheetPaid;
  if(!free){if(S.coins<5){toast('Not enough coins (5🪙).');return;}S.coins-=5;QC.sheetPaid=true;updateHUD();renderQ();}
  const d=document.createElement('div');d.className='layer';d.style.cssText='z-index:60;background:#000c;display:flex;padding:10px';
  d.innerHTML=`<div class="pnl" style="margin:auto"><h3>📜 Formula Sheet <button class="btn sm">Close</button></h3><div class="bd">${renderMath(FORMULA)}</div></div>`;
  d.querySelector('button').onclick=()=>d.remove();$('app').appendChild(d);
}
async function answerQ(i){
  if(!QC||QC.done)return;QC.done=true;if(QC.iv)clearInterval(QC.iv);
  const {q,ctx}=QC,ok=i===q.answerIndex;QC.ok=ok;
  document.querySelectorAll('.qopt').forEach((b,k)=>{b.disabled=true;if(k===q.answerIndex)b.classList.add('ok');else if(k===i)b.classList.add('no');});
  recordAnswer(q,ok,ctx.counts!==false);
  if(ok){S.streak++;S.bestStreak=Math.max(S.bestStreak,S.streak);if(ctx.coins!==false)S.coins+=[0,5,10,20][q.level]||5;sfx('ok');}else{S.streak=0;sfx('no');}
  if(ctx.counts!==false&&q.seedId){const c=(S.q[q.seedId]||{}).c||0;if(ok){if(c===MASTERY_NEEDS)toast('✂ Cut from the cycle! ('+regProgress(q.region).n+'/'+regProgress(q.region).t+')');else if(c<MASTERY_NEEDS)toast('✔ '+c+'/'+MASTERY_NEEDS+' — answer it right once more to cut it');}else toast('↺ Stays in the cycle — it will come round again');}
  updateHUD();
  const ex=$('qexp');
  if(!ok||ctx.explainAll){ex.innerHTML=`<div class="expl"><b>${ok?'✔ Correct!':(i<0?'⏱ Time up!':'✘ Not quite.')}</b> The correct answer is: ${renderMath(q.options[q.answerIndex])}<br>${renderMath(q.explanation)}</div><div class="row"><button class="btn gold" id="qcont">Continue (Enter)</button></div>`;$('qcont').onclick=finishQ;}
  else{await sleep(450);finishQ();}
}
async function finishQ(){
  if(!QC)return;const {q,res}=QC,ok=!!QC.ok;
  QC=null;$('qmodal').classList.add('hide');$('qmodal').innerHTML='';
  await checkStars();res({correct:ok,q});
}

/* ---------- stars & ending ---------- */
async function checkStars(){
  for(const R of REGS){const st=computedStars(R.id);while((S.stars[R.id]||0)<st){const n=(S.stars[R.id]||0)+1;S.stars[R.id]=n;await celebrate(R,n);}}
  if(totalStars()>=18&&!S.master){S.master=true;S.badges.master=true;await ending();}
}
function confetti(n=60){for(let i=0;i<n;i++){const c=document.createElement('div');c.className='conf';c.style.left=Math.random()*100+'vw';c.style.background=`hsl(${Math.random()*360},90%,60%)`;c.style.animationDelay=Math.random()*.8+'s';document.body.appendChild(c);setTimeout(()=>c.remove(),3600);}}
async function celebrate(R,n){
  sfx('star');confetti();let rw='';
  if(n===1){S.inv.candy++;S.coins+=200;rw='a Rare Candy and 200 coins';}else if(n===2){S.inv.masterfrag++;rw='a Master Ball Fragment';}else{S.inv.ticket++;rw='a Legendary Encounter Ticket'+(LEGEND_AT[R.id]?` (a legend stirs in ${R.name}!)`:'');}
  updateHUD();saveGame();
  await say([{w:'★ STAR EARNED ★',t:`${'★'.repeat(n)}${'☆'.repeat(3-n)} ${n<3?`You have cut ${['','a third','two thirds'][n]} of the ${R.topic} questions out of the cycle in ${R.name}!`:`You answered every ${R.topic} question in ${R.name} correctly twice — the cycle is complete!${R.i<5?' The next district is now unlocked!':''}`}`},{w:'Professor Oak',t:`Wonderful, Ash! Your reward: ${rw}. Total: ★ ${totalStars()}/18.`}]);
}
async function ending(){
  sfx('star');confetti(160);
  const d=document.createElement('div');d.className='layer ending';d.style.zIndex=95;
  d.innerHTML=`<div class="big" style="font-size:2.2em;color:var(--gold)">🏆 ASH IS A DISCRETE MATH MASTER 🏆</div><div>18 / 18 stars — Counting, Pigeonhole, Recursion, Probability, Random Variables & the Probabilistic Method conquered.</div><div class="big">🧢 ⭐ 🐭</div><div>Badge earned: <b>Master Trainer</b>. ENDLESS MODE is now unlocked in Pallet Town (Endless Arena), and every region keeps spawning Master-difficulty battles forever.</div><button class="btn gold">Keep playing</button>`;
  $('app').appendChild(d);await new Promise(r=>d.querySelector('button').onclick=r);d.remove();
}

/* ---------- battle UI ---------- */
function bmsg(t,ms=900){$('bmsg').innerHTML=t;return sleep(ms);}
function bar(m){const p=m.hp/m.maxhp;return `<div class="bar ${p<.2?'cr':p<.5?'lo':''}"><i style="width:${Math.max(0,p*100)}%"></i></div>`;}
function updFoe(){const f=curFoe(),bs=B.cfg.boss;$('bfoe').className='pbox'+(bs?' bossbar':'');$('bfoe').innerHTML=`${bs?'👑 BOSS · ':''}${f.name}${f.shiny?' ✨':''} <span style="float:right">Lv${f.lvl}</span>${bar(f)}<small>${f.hp}/${f.maxhp}${B.foes.length>1?` · ${B.foes.length-B.fi} left`:''}</small>`;if(B3.active&&B3.foeId!==f.id){B3.foeId=f.id;B3.setFoe(f);}}
function updMe(){const m=activeMon();$('bme').innerHTML=`${m.name}${m.shiny?' ✨':''} <span style="float:right">Lv${m.lvl}</span>${bar(m)}<small>${m.hp}/${m.maxhp}</small><div class="bar xp"><i style="width:${m.xp/xpNeed(m.lvl)*100}%"></i></div>`;if(B3.active&&B3.meId!==m.id){B3.meId=m.id;B3.setMe(m);}}
const TFXR={};
function anim(el,cls,ms=500){
  if(B3&&B3.active){const side=el==='sfoe'?'foe':el==='sme'?'me':null;
    if(cls==='lunge'&&side)return B3.lunge(side);if(cls==='hitf'&&side)return B3.hit(side);if(cls==='faintA'&&side)return B3.faint(side);
    if(cls==='shake')return B3.shake();if(cls==='lvlA')return B3.levelUp();return sleep(ms);}
  const e=typeof el==='string'?$(el):el;if(!e)return sleep(ms);e.classList.remove(cls);void e.offsetWidth;e.classList.add(cls);return sleep(ms).then(()=>e.classList.remove(cls));}
function fxAt(target,emoji){if(B3&&B3.active){B3.burst(target==='sfoe'?'foe':'me',TFXR[emoji]||'normal');return;}}
const TFX={fire:'🔥',water:'💧',grass:'🍃',electric:'⚡',psychic:'🌀',rock:'🪨',bug:'🐛',dragon:'🐲',ghost:'👻',flying:'💨',poison:'☠️',ground:'🟤',ice:'❄️',fighting:'👊',normal:'💥'};
for(const k in TFX)TFXR[TFX[k]]=k;
function showBanner(t){const b=$('banner');if(!b)return;b.innerHTML='💡 '+renderMath(t)+' <small class="mut">(click to dismiss)</small>';b.classList.remove('hide');b.onclick=()=>b.classList.add('hide');setTimeout(()=>b&&b.classList.add('hide'),9000);}
function choose(btns,cols){return new Promise(res=>{const c=$('bcmd');c.innerHTML=btns.map((b,i)=>`<button class="${b.cls||'btn'}" style="${b.style||''}" data-i="${i}" data-t="${b.t||''}" ${b.dis?'disabled':''}>${b.html}</button>`).join('');c.style.gridTemplateColumns=cols?`repeat(${cols},1fr)`:'1fr 1fr';
  c.querySelectorAll('button').forEach(el=>el.onclick=()=>{c.innerHTML='';res(btns[+el.dataset.i].v);});});}

async function startBattle(cfg){
  if(!S.party.some(m=>m.hp>0)){await say('All your Pokémon have fainted! Visit a Pokémon Center first.');return{won:false,blocked:true};}
  const el=$('battle');el.className='layer b3d';document.body.classList.add('inb');await flashScreen(800);B3.start(cfg);B3.fit($("app").clientWidth,$("app").clientHeight);B3.foeId=B3.meId=null;
  el.innerHTML=`<div class="field" id="bfield"><div class="pbox" id="bfoe"></div><div class="pbox" id="bme"></div><div id="banner" class="hide"></div></div><div id="bmsg"></div><div id="bcmd"></div>`;
  S.sheetPass=false;
  B={cfg,foes:cfg.foes.map(f=>{const m=mkMon(f.sp,f.lvl,{shiny:f.shiny});if(cfg.hpMul){m.maxhp=Math.round(m.maxhp*cfg.hpMul);m.hp=m.maxhp;}return m;}),fi:0,ai:S.party.findIndex(m=>m.hp>0),used:new Set(),over:false,res:{won:false,caught:false,fled:false,lost:false},sheet:false,wave:cfg.wave||0,correct:0};
  B.used.add(activeMon().id);dexSeen(curFoe().sp);
  updFoe();updMe();
  if(cfg.intro)await bmsg(cfg.intro,1200);else await bmsg(cfg.kind==='wild'||cfg.kind==='legend'?`A wild ${curFoe().name} appeared!`:`${cfg.trainer||'The trainer'} sends out ${curFoe().name}!`,1000);
  await bmsg(`Go, ${activeMon().name}!`,500);
  while(!B.over){const act=await mainMenu();if(act)await handleAct(act);}
  return endBattle();
}
async function mainMenu(){
  for(;;){
    const m=activeMon(),mv=movesFor(m),f=curFoe(),canBall=B.cfg.canCatch&&f.hp/f.maxhp<.5;
    $('bmsg').innerHTML=`What will <b>${m.name}</b> do? <small class="mut">Answer a question to use a move!</small>`;
    const btns=mv.map((n,i)=>n?{html:`${n}<small>${MOVES[n][0]} · Pow ${MOVES[n][1]}</small>`,cls:'mv',style:`background:${TCOL[MOVES[n][0]]}`,t:MOVES[n][0][0].toUpperCase(),v:{t:'move',n}}:{html:`— <small>Learn at Lv${MOVE_LV[i]}</small>`,cls:'mv',style:'background:#555;opacity:.5',dis:1,v:null});
    btns.push({html:'🎒 Items',v:{t:'items'}},{html:'🔄 Switch',v:{t:'switch'}});
    if(canBall)btns.push({html:'🔴 Throw Poké Ball',cls:'btn gold',v:{t:'ball'}});
    if(B.cfg.kind==='wild')btns.push({html:'🏃 Run',v:{t:'run'}});
    const a=await choose(btns,2);
    if(a.t==='items'){const r=await itemMenu();if(r)return r;continue;}
    if(a.t==='switch'){const r=await switchMenu(false);if(r)return r;continue;}
    if(a.t==='ball'){const r=await ballMenu();if(r)return r;continue;}
    return a;
  }
}
async function itemMenu(){
  const b=[];const add=(k,l)=>{if(S.inv[k]>0)b.push({html:`${ITEME[k]} ${l} ×${S.inv[k]}`,v:k});};
  add('potion','Potion (+20 HP)');add('super','Super Potion (+50 HP)');add('revive','Revive');add('sheetpass','Formula Sheet Pass (this battle)');
  b.push({html:'← Back',v:null});const k=await choose(b,1);if(!k)return null;
  if(k==='sheetpass'){S.inv.sheetpass--;B.sheet=true;await bmsg('Formula Sheet is free for this battle! 📜',700);return null;}
  if(k==='revive'){const idx=await pickParty(m=>m.hp<=0,'Revive who?');if(idx==null)return null;S.inv.revive--;S.party[idx].hp=Math.floor(S.party[idx].maxhp/2);await bmsg(`${S.party[idx].name} was revived!`);return{t:'used'};}
  const idx=await pickParty(m=>m.hp>0&&m.hp<m.maxhp,'Heal who?');if(idx==null)return null;
  S.inv[k]--;const m=S.party[idx],h=k==='potion'?20:50;m.hp=Math.min(m.maxhp,m.hp+h);if(idx===B.ai)updMe();await bmsg(`${m.name} recovered HP!`);return{t:'used'};
}
function pickParty(filter,title){return choose(S.party.map((m,i)=>({html:`${m.name} Lv${m.lvl}<small>${m.hp}/${m.maxhp} HP</small>`,cls:'mv',style:'background:#ddd',dis:!filter(m),v:i})).concat([{html:'← Back',v:null}]),2);}
async function switchMenu(forced){
  const idx=await choose(S.party.map((m,i)=>({html:`${m.name} Lv${m.lvl}<small>${m.hp}/${m.maxhp} HP${i===B.ai?' (active)':''}</small>`,cls:'mv',style:`background:${TCOL[SP[m.sp].t]}`,dis:m.hp<=0||i===B.ai,v:i})).concat(forced?[]:[{html:'← Back',v:null}]),2);
  if(idx==null)return null;return{t:'switch',i:idx};
}
async function ballMenu(){
  const b=Object.keys(BALLS).filter(k=>S.inv[k]>0).map(k=>({html:`${ITEME[k]} ${BALLS[k].n} ×${S.inv[k]}`,v:k}));
  if(!b.length){await bmsg('You have no Poké Balls! Buy some at the Poké Mart.');return null;}
  b.push({html:'← Back',v:null});const k=await choose(b,1);return k?{t:'catch',ball:k}:null;
}
function qctx(extra){const c=B.cfg;
  if(c.qmode==='endless')return{region:pick(REGS).id,gen:true,d:1+Math.floor(B.wave/6),counts:false,...extra};
  return{region:c.region,level:c.qLevel,counts:c.counts!==false,...extra};}
async function handleAct(a){
  if(a.t==='run'){sfx('pick');await bmsg('Got away safely!',700);B.over=true;B.res.fled=true;return;}
  if(a.t==='used'){await foeTurn();return;}
  if(a.t==='switch'){B.ai=a.i;B.used.add(activeMon().id);updMe();await bmsg(`Go, ${activeMon().name}!`,500);await foeTurn();return;}
  if(a.t==='catch')return doCatch(a.ball);
  if(a.t==='move')return doMove(a.n);
}
async function doMove(name){
  const me=activeMon(),foe=curFoe(),[mt,mp]=MOVES[name];
  const r=await askQ(qctx());
  if(r.correct){
    B.correct++;
    const eff=effMul(mt,SP[foe.sp].t),stab=SP[me.sp].t===mt?1.25:1,l3=r.q.level===3?1.5:1,stk=1+Math.min(5,Math.max(0,S.streak-1))*.1;
    const dmg=eff===0?0:Math.max(1,Math.round(mp*(.5+me.lvl*.06)*eff*stab*l3*stk*(.9+rnd()*.2)*(B.cfg.dmgMul||1)));
    showBanner(r.q.explanation);
    await bmsg(`${me.name} used ${name}!`,350);anim('sme','lunge',300);B3.nextEff=eff;fxAt('sfoe',TFX[mt]);sfx(eff>1?'blast':'hit');if(eff>0)await anim('sfoe','hitf',500);else await sleep(600);effText(eff,'foe');
    foe.hp=Math.max(0,foe.hp-dmg);updFoe();
    if(dmg>=foe.maxhp*.35)anim('bfield','shake',400);
    await bmsg(`${eff===0?"It doesn't affect "+foe.name+'...':(eff>1?"It's super effective! ":eff<1?"It's not very effective... ":'')+dmg+' damage!'}${stk>1&&eff>0?` 🔥 streak bonus +${Math.round((stk-1)*100)}%`:''}`,900);
    if(foe.hp<=0)return foeDown();
  }else{await bmsg(`${me.name} hesitated!`,900);}
  await foeTurn();
}
async function foeTurn(){
  if(B.over)return;const foe=curFoe(),me=activeMon(),n=pick(movesFor(foe).filter(Boolean)),[mt,mp]=MOVES[n];
  const eff=effMul(mt,SP[me.sp].t),fstab=SP[foe.sp].t===mt?1.25:1;
  await bmsg(`${foe.name} used ${n}!`,350);anim('sfoe','lunge',300);B3.nextEff=eff;fxAt('sme',TFX[mt]);sfx(eff>1?'blast':'hit');if(eff>0)await anim('sme','hitf',500);else await sleep(600);effText(eff,'me');
  const dmg=eff===0?0:Math.max(1,Math.round(mp*(.3+foe.lvl*.03)*eff*fstab*(B.cfg.boss?1.15:1)*(.9+rnd()*.2)*(B.cfg.dmgMul||1)));
  me.hp=Math.max(0,me.hp-dmg);updMe();if(dmg>=me.maxhp*.3)anim('bfield','shake',400);
  await bmsg(eff===0?`It doesn't affect ${me.name}...`:`${eff>1?"It's super effective! ":eff<1?"It's not very effective... ":''}${me.name} took ${dmg} damage!`,800);
  if(me.hp<=0){
    await anim('sme','faintA',700);await bmsg(`${me.name} fainted!`,900);
    if(S.party.some(m=>m.hp>0)){let a;do{a=await switchMenu(true);}while(!a);B.ai=a.i;B.used.add(activeMon().id);updMe();await bmsg(`Go, ${activeMon().name}!`,500);}
    else{B.over=true;B.res.lost=true;}
  }
}
async function foeDown(){
  const f=curFoe();await anim('sfoe','faintA',700);await bmsg(`${f.name} fainted!`,800);
  const trainer=B.cfg.kind!=='wild'&&B.cfg.kind!=='legend',base=Math.round((20+f.lvl*8)*(trainer?1.4:1)*(B.cfg.boss?1.5:1)),part=[...B.used].map(id=>S.party.find(m=>m.id===id)).filter(m=>m&&m.hp>0);
  for(const m of part){const ev=gainXP(m,base);await bmsg(`${m.name} gained ${base} XP!`,600);
    for(const e of ev){if(e.startsWith('Lv')){sfx('lvl');updMe();await anim('sme','lvlA',900);await bmsg(`${m.name} grew to ${e}!`,800);}else await bmsg(`${m.name} can now use ${e.slice(5)}!`,900);}}
  updMe();
  if(B.fi+1<B.foes.length){B.fi++;dexSeen(curFoe().sp);updFoe();await bmsg(`${B.cfg.trainer||'The enemy'} sends out ${curFoe().name}!`,900);}
  else{B.over=true;B.res.won=true;}
}
function gainXP(m,amt){const ev=[];m.xp+=amt;while(m.xp>=xpNeed(m.lvl)){m.xp-=xpNeed(m.lvl);m.lvl++;const old=m.maxhp;m.maxhp=maxHp(m);m.hp=Math.min(m.maxhp,m.hp+(m.maxhp-old));ev.push('Lv'+m.lvl);const mi=MOVE_LV.indexOf(m.lvl);if(mi>0)ev.push('move:'+movesFor(m)[mi]);}return ev;}
async function doCatch(ballKey){
  const f=curFoe(),R=REG[B.cfg.region]||{},rare=(R.rare||[]).includes(f.sp)||B.cfg.kind==='legend';
  S.inv[ballKey]--;
  const r=await askQ(qctx({level:rare?3:2,counts:true}));
  if(!r.correct){await bmsg(`The ball missed! ${f.name} broke free!`,900);return foeTurn();}
  showBanner(r.q.explanation);
  const chance=Math.max(.12,Math.min(.97,BALLS[ballKey].m*(1-.7*f.hp/f.maxhp)*(rare?.6:.95)*(B.cfg.kind==='legend'?.55:1))),ok=rnd()<chance,shakes=ok?3:ri(1,2);
  bmsg('You threw a ball!',500);await B3.ballThrow(BALLS[ballKey]&&BALLS[ballKey].c);
  for(let i=0;i<shakes;i++){await B3.ballShake();await sleep(180);}
  if(ok){sfx('catch');await B3.ballCaught();dexCatch(f.sp);f.hp=Math.max(1,f.hp);const toBox=S.party.length>=6;addMon(f);B.over=true;B.res.caught=true;B.res.mon=f;
    await bmsg(`Gotcha! ${f.name} was caught!${toBox?' (sent to the PC Box)':''}`,1200);checkBadge(B.cfg.region);}
  else{await B3.ballBreak();updFoe();await bmsg(`Oh no! ${f.name} broke free!`,900);await foeTurn();}
}
function checkBadge(rid){const R=REG[rid];if(!R||S.badges[rid])return;if(R.wild.concat(R.rare).every(s=>S.dex[s]&&S.dex[s].caught)){S.badges[rid]=true;confetti(40);toast(`🏅 Region completion badge: ${R.name}!`);}}
async function endBattle(){
  const res=B.res,cfg=B.cfg;
  if(res.won&&cfg.reward){S.coins+=cfg.reward;await bmsg(`Ash earned ${cfg.reward} coins!`,900);}
  else if(res.won&&cfg.kind==='wild'){const c=5+B.foes[0].lvl;S.coins+=c;}
  if(res.lost&&!cfg.noBlackout){await bmsg('Ash is out of usable Pokémon... Ash blacked out!',1500);S.coins=Math.floor(S.coins/2);S.party.forEach(m=>m.hp=m.maxhp);}
  $('battle').classList.add('hide');$('battle').innerHTML='';B3.stop();document.body.classList.remove('inb');B=null;
  for(const m of S.party)if(m.hp>0&&evoReady(m))await evolveMon(m);
  updateHUD();saveGame();
  if(res.lost&&!cfg.noBlackout){const lc=S.lastCenter;loadRegion(lc.region,lc.x,lc.y);await say('Nurse Joy: Welcome back! Your Pokémon are fully healed. Keep practicing!');}
  return res;
}
const evoReady=m=>EVO[m.sp]&&EVO[m.sp].lvl&&m.lvl>=EVO[m.sp].lvl;
async function evolveMon(m,forceTo){
  const to=forceTo||EVO[m.sp].to,old=SP[m.sp].n;sfx('lvl');
  await say(`What? ${m.name} is evolving!`);
  const d=document.createElement('div');d.className='layer ending';d.style.zIndex=65;d.innerHTML=`<div class="big">${sp(m.sp,m.shiny,140)}</div><div>✨ ✨ ✨</div>`;$('app').appendChild(d);await sleep(1200);
  const keep=m.name!==old;m.sp=to;if(!keep)m.name=SP[to].n;const ohp=m.maxhp;m.maxhp=maxHp(m);m.hp+=m.maxhp-ohp;dexCatch(to);
  d.innerHTML=`<div class="big">${sp(m.sp,m.shiny,160)}</div><div class="big">${old} evolved into ${SP[to].n}!</div>`;sfx('star');confetti(40);await sleep(1800);d.remove();
}

/* ---------- overworld battle entry points ---------- */
function mkFoes(list,add=0){return list.map(([s,l])=>({sp:s,lvl:scaleLvl(l)+add}));}
async function wildEncounter(w){
  const R=REG[w.reg];if(!R)return;LOCK=true;
  const rare=!!w.rare,lvl=scaleLvl(ri(R.lv[0],R.lv[1]))+(rare?2:0);
  const res=await startBattle({kind:'wild',region:R.id,foes:[{sp:w.sp,lvl}],canCatch:true,hpMul:.8});
  LOCK=false;return res;
}
async function trainerFight(n,spotted){
  LOCK=true;const R=REG[n.reg];
  await say([{w:n.n,t:n.line||'Let\'s battle!'}]);
  const res=await startBattle({kind:'trainer',region:R.id,trainer:n.n,foes:mkFoes(n.team),reward:25+n.team.reduce((a,t)=>a+t[1],0),intro:`${n.n} wants to battle!`});
  if(res.won){S.beaten[R.id+':'+n.idx]=1;await say(`Ash defeated ${n.n}!`);}
  LOCK=false;saveGame();
}
async function bossFight(id){
  LOCK=true;const R=REG[id||MAP.rid],b=R.boss;
  await say([{w:b.n,t:b.intro}]);
  const res=await startBattle({kind:'boss',boss:true,region:R.id,trainer:b.n,foes:mkFoes(b.team,2),hpMul:1.3,qLevel:qLevelFor(R.id),reward:150+R.i*50,intro:`${b.n} wants to battle!`});
  if(res.won){S.bossDone[R.id]=1;await say([{w:b.n,t:b.win}]);if(b.rocket)await blastOff();await say(`Ash defeated ${b.n}! ${R.id==='victory'?'The Champion awaits...':'Gary Oak is waiting ahead!'}`);}
  LOCK=false;saveGame();
}
async function garyFight(id){
  LOCK=true;const R=REG[id||MAP.rid],g=R.gary,nm=g.n||'Gary Oak';
  await say([{w:nm,t:R.id==='victory'?"I'm the Champion now, Ash! Let's see if you really know your discrete math!":pick(["Hey Ash! Still lagging behind? Let's see what you've learned!","Smell ya later... after I win! Ready, Ash?","I've been counting every outcome. You can't beat me!"])}]);
  const res=await startBattle({kind:'trainer',boss:true,region:R.id,trainer:nm,foes:mkFoes(g.team,2),hpMul:1.2,qLevel:qLevelFor(R.id),reward:200+R.i*60,intro:`${nm} wants to battle!`});
  if(res.won){S.garyDone[R.id]=1;await say([{w:nm,t:"Hmph. Not bad, Ash. I'll beat you next time!"}]);}
  LOCK=false;saveGame();
}
async function blastOff(){
  sfx('blast');const d=document.createElement('div');d.className='layer ending';d.style.zIndex=65;
  d.innerHTML=`<div class="big blast" style="font-size:3em">🚀 R</div><div class="big">🐱 Meowth: That's right!</div><div class="big">Team Rocket's blasting off again! ✨</div>`;$('app').appendChild(d);await sleep(2200);d.remove();
}
async function rocketEncounter(){
  if(MAP.rid==='pallet')return;LOCK=true;const R=REG[MAP.rid];
  await say([{w:'Jessie',t:'Prepare for trouble!'},{w:'James',t:'And make it double!'},{w:'Meowth',t:"Meowth, that's right! Hand over your Pokémon!"}]);
  const team=shuffle([['ekans',R.lv[0]+2],['koffing',R.lv[0]+2],['meowth',R.lv[1]+1],['rattata',R.lv[1]]]).slice(0,2);
  const res=await startBattle({kind:'trainer',region:R.id,trainer:'Team Rocket',foes:mkFoes(team,2),qLevel:qLevelFor(R.id,2),reward:60+R.i*20,intro:'Team Rocket wants to battle!',hpMul:1.1});
  if(res.won)await blastOff();
  LOCK=false;
}

/* ---------- world interactions ---------- */
async function centerHeal(){
  LOCK=true;S.party.forEach(m=>m.hp=m.maxhp);S.lastCenter={region:MAP.rid,x:P.x,y:P.z};updateHUD();sfx('lvl');
  const R=REG[MAP.rid];
  await say([...(MAP.rid==='forest'?[{w:'The Combination Tree',t:'Inside the hollow giant tree, roots branch in every possible way. Choosing k branches from n is C(n,k) — but only one path leads out!'}]:[]),{w:'Nurse Joy',t:"Welcome to the Pokémon Center! We've healed your Pokémon to full health. We hope to see you again!"}]);
  saveGame();LOCK=false;
}
const LM_TEXT={forest:'',moon:"The Fossil Chamber: Fossils sit in 12 glowing alcoves. 13 visitors arrive — some alcove holds two! That's the Pigeonhole Principle. Solve the puzzle on the wall for bonus coins:",plant:"The Recursive Hall: each door opens onto a smaller copy of the same room. To exit, reach the base case! Answer the door's riddle:",saffron:"Silph Co. teleport pad: answer the probability puzzle correctly to warp somewhere new — answer wrong and the pad sends you back to the entrance!",victory:"The Elite Hall: statues of past champions line the walls. Each plaque carries a puzzle: if the average is high, some champion was at least that high. Solve for coins:"};
async function landmarkAction(id){
  if(id==='seafoam')return fishing();
  LOCK=true;const R=REG[id];await say([{w:R.landmark,t:LM_TEXT[id]}]);
  const r=await askQ({region:id,gen:true,level:rnd()<.5?1:Math.min(2,starsOf(id)+1),counts:false,explainAll:true,freeSheet:true,coins:false});
  const cd=Date.now()-(S.lm[id]||0)>90000;
  if(r.correct){if(cd){S.coins+=25;S.lm[id]=Date.now();await say('Correct! +25 coins.');}else await say('Correct!');
    if(id==='saffron'){const d=DIST[3];let x=P.x,z=P.z;for(let k=0;k<40;k++){const a=R_()*TAU,rr_=14+R_()*38;x=d.x+Math.cos(a)*rr_;z=d.z+Math.sin(a)*rr_;if(freeAt(x,z,4))break;}sfx('blast');await flashScreen(600);P.x=x;P.z=z;P.immune=3;await say('✨ ZAP! The pad teleports Ash across Silph Co.!');}}
  else if(id==='saffron'){const sp=spawnFor('saffron');await flashScreen(600);P.x=sp.x;P.z=sp.z;await say('✨ The pad zaps Ash back to the district entrance!');}
  updateHUD();saveGame();LOCK=false;
}
async function fishing(){
  LOCK=true;const p=.2;await say([{w:'The Fishing Dock',t:`Ash casts a line. Each tick the fish bites with probability p = ${p}. The wait is Geometric(p)!`}]);
  const d=document.createElement('div');d.className='layer ending';d.style.zIndex=45;d.innerHTML=`<div class="big">🎣</div><div class="big" id="fdots">Waiting…</div>`;$('app').appendChild(d);
  let n=0;for(;;){await sleep(320);n++;$('fdots').textContent='Waiting'+'.'.repeat(n%6+1)+`  (tick ${n})`;if(rnd()<p)break;if(n>60)break;}
  S.fish.n++;S.fish.t+=n;d.remove();sfx('pick');
  await say([{w:'🎣 A bite!',t:`Your wait: ${n} ticks. Expected wait: E = 1/p = ${1/p} ticks. Your average over ${S.fish.n} casts: ${(S.fish.t/S.fish.n).toFixed(2)} ticks — it drifts toward 5 as you fish more (Law of Large Numbers)!`}]);
  if(rnd()<.7){const R=REG.seafoam;await startBattle({kind:'wild',region:'seafoam',foes:[{sp:pick(['magikarp','magikarp','psyduck','seel','staryu','slowpoke']),lvl:scaleLvl(ri(R.lv[0],R.lv[1]))}],canCatch:true,hpMul:.8});}
  else{const c=ri(15,40);S.coins+=c;await say(`Ash reeled in a pile of shiny coins: +${c}!`);}
  updateHUD();saveGame();LOCK=false;
}
async function pickupItem(rid){
  LOCK=true;S.items[rid]=1;syncWorld();const k=pick(['potion','potion','ball','great','super','candy','revive','ball']);S.inv[k]++;sfx('pick');
  await say(`Ash found a hidden ${ITEMN[k]}! ${ITEME[k]}`);saveGame();LOCK=false;
}
async function legendSpot(id,isCave){
  LOCK=true;const rid=id;
  if(isCave){
    if(totalStars()<18){await say('The entrance to Cerulean Cave glows faintly. A powerful presence waits inside... (Requires ★ 18/18)');LOCK=false;return;}
    if(S.legend.mewtwo){await say('The cave is empty now.');LOCK=false;return;}
    await say('Cerulean Cave. A psychic pressure fills the air... MEWTWO!');await gauntletAndBattle('mewtwo',rid,true);LOCK=false;return;}
  const sp_=LEGEND_AT[rid];
  if(!sp_){LOCK=false;return;}
  if(S.legend[sp_]){await say('The legendary bird has flown away...');LOCK=false;return;}
  if(starsOf(rid)<3||S.inv.ticket<1){await say(`A legendary presence flickers nearby... (Needs ★★★ in ${REG[rid].name} and a Legendary Encounter Ticket)`);LOCK=false;return;}
  await say(`A legendary Pokémon appears: ${SP[sp_].n.toUpperCase()}! Prove yourself: answer 5 Level 3 questions in a row without a mistake!`);
  await gauntletAndBattle(sp_,rid,false);LOCK=false;
}
async function gauntletAndBattle(sp_,rid,allRegions){
  for(let i=0;i<5;i++){const reg=allRegions?pick(REGS).id:rid,s=pick(seedsOf(reg,3));
    const r=await askQ({q:rnd()<.5?seedQuestion(s):variantQuestion(s,1),counts:false,explainAll:true,freeSheet:true,coins:false});
    if(!r.correct){await say(`The gauntlet is lost at question ${i+1}/5. ${SP[sp_].n} vanishes. Study and come back!`);return;}
    await say(`Correct! (${i+1}/5)`);}
  await say(`${SP[sp_].n} accepts your challenge!`);
  const res=await startBattle({kind:'legend',region:rid,foes:[{sp:sp_,lvl:Math.max(40,partyAvg()+8)}],canCatch:true,hpMul:2,qLevel:3,dmgMul:.9,noBlackout:false,intro:`${SP[sp_].n} appeared!`});
  if(res.caught||res.won){S.legend[sp_]=true;if(S.inv.ticket>0&&sp_!=='mewtwo')S.inv.ticket--;await say(res.caught?`${SP[sp_].n} joined Ash's team!`:`${SP[sp_].n} fainted and fled...`);}
  saveGame();
}
async function oakTalk(){LOCK=true;await say([{w:'Professor Oak',t:pick(["Master each region's math to earn ★ stars! Each region is a cycle: answer a question right twice and it leaves the cycle. Empty the cycle to unlock the next map!","Pigeonhole, recursion, probability... they all build on counting. Use the Formula Sheet if you're stuck!","Wrong answers aren't failures — they come back with a full explanation until you master them.","Team Rocket roams every region. Their questions are tougher, but they pay well!"])}]);LOCK=false;}
async function door(kind){
  LOCK=true;
  if(kind==='lab')await openLab();
  else if(kind==='house'){S.party.forEach(m=>m.hp=m.maxhp);S.lastCenter={region:'pallet',x:11,y:4};updateHUD();saveGame();await say([{w:"Ash's Mom",t:"Welcome home, Ash! Rest up — your Pokémon are healed and your progress is saved."}]);}
  else if(kind==='mart')await openShop();
  else if(kind==='sign')await openRegionMap(false);
  else if(kind==='arena'){if(S.master)await openEndless();else await say([{w:'Endless Arena',t:"Sealed until you collect all ★ 18/18 stars. Gym rematches are open now!"}]);}
  else if(kind==='rematch')await openRematch();
  else if(kind==='rematch')await openRematch();
  LOCK=false;
}

function effText(eff,side){if(eff===1||!B3.active)return;const t=document.createElement('div');t.className='efftxt '+(eff>1?'se':eff===0?'no':'nve');t.textContent=eff>1?'SUPER EFFECTIVE!':eff===0?'NO EFFECT':'Not very effective';t.style.left=(side==='foe'?'62%':'30%');$('app').appendChild(t);setTimeout(()=>t.remove(),1600);}
