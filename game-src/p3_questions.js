
/* =========================== QUESTIONS ============================== */
// RNG is swappable so the Daily Challenge can use a per-day seed.
let RNG=Math.random;
const rnd=()=>RNG();
const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const pick=a=>a[Math.floor(rnd()*a.length)];
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function withSeed(str,fn){const old=RNG;RNG=mulberry32(hashStr(str));try{return fn();}finally{RNG=old;}}
const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
const fact=n=>{let r=1;for(let i=2;i<=n;i++)r*=i;return r;};
const nCk=(n,k)=>{if(k<0||k>n)return 0;k=Math.min(k,n-k);let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return Math.round(r);};
const nPk=(n,k)=>{let r=1;for(let i=0;i<k;i++)r*=(n-i);return r;};
const fib=n=>{let a=0,b=1;for(let i=0;i<n;i++)[a,b]=[b,a+b];return a;};
const fmt=n=>Number.isInteger(n)?n.toLocaleString('en-US'):String(n);
const mf=n=>fmt(n).replace(/,/g,'{,}');            // number formatted for inside $...$
const fmt2=x=>(Math.round(x*100)/100).toFixed(2);
const num=x=>String(Math.round(x*1e6)/1e6);
function fr(a,b){if(b<0){a=-a;b=-b;}const g=gcd(a,b)||1;a/=g;b/=g;return b===1?String(a):`$\\frac{${a}}{${b}}$`;}
const fp=(a,b)=>(b<=0||a<0||a>b)?null:fr(a,b);       // probability fraction or null when impossible
const H=n=>{let s=0;for(let i=1;i<=n;i++)s+=1/i;return s;};
const frac=(a,b)=>[a/(gcd(a,b)||1),b/(gcd(a,b)||1)];

// ---------- QUESTION BANK: 300 questions from bank.js (replaces the old seeds + generators) ----------
// Bank topics map to regions. The bank has no difficulty field, so within each topic the questions are
// split into thirds by length/complexity score: shortest third = Level 1, middle = Level 2, longest = Level 3.
const TOPIC_REGION={'Counting':'forest','Pigeonhole & Ramsey':'moon','Recursion':'plant','Probability':'saffron','Random Variables':'seafoam','Probabilistic Method':'victory'};
const MASTERY_NEEDS=2;   // correct answers needed before a question is cut out of the cycle
const SEEDS=(()=>{const by={};BANK.forEach((q,i)=>{const o={id:'Q'+String(i+1).padStart(3,'0'),region:TOPIC_REGION[q.topic],type:q.topic,text:q.text,opts:q.choices.slice(),ans:q.choices[q.correctIndex],why:q.explanation,
  score:q.text.length+q.explanation.length*.5};(by[o.region]=by[o.region]||[]).push(o);});
  // level (1-3) only scales coin / damage bonuses: longest third of each topic = 3 (no gating any more)
  const out=[];for(const r in by){const a=by[r].slice().sort((x,y)=>x.score-y.score);a.forEach((o,k)=>{o.level=1+Math.min(2,Math.floor(k*3/a.length));});out.push(...by[r]);}return out;})();
// ADD YOUR QUESTIONS HERE: each item {id,region,level(1-3),type,text,options:[2-5],answerIndex,explanation}
// You can also paste JSON in Settings -> Import Questions.
const CUSTOM_QUESTIONS=[
  // {id:'X1-1',region:'forest',level:1,type:'custom',text:'...',options:['a','b','c','d'],answerIndex:0,explanation:'...'},
];
function customSeed(q){return {id:q.id,region:q.region,level:q.level,type:q.type||'custom',text:q.text,opts:q.options.slice(),ans:q.options[q.answerIndex],why:q.explanation||'',custom:true};}
let CUSTOM=CUSTOM_QUESTIONS.slice();
function allSeeds(){return SEEDS.concat(CUSTOM.map(customSeed));}
const seedById=id=>allSeeds().find(s=>s.id===id);
const seedsOf=(rid,lv)=>allSeeds().filter(s=>s.region===rid&&(!lv||s.level===lv));
// "All/None of the above"-style options stay at the bottom; everything else is shuffled every time.
const PINNED=/(all|none) of the above|^(both|neither)\b/i;
function seedQuestion(seed){const free=seed.opts.filter(o=>!PINNED.test(o)),pin=seed.opts.filter(o=>PINNED.test(o)),opts=shuffle(free).concat(pin);
  return{id:seed.id,seedId:seed.id,region:seed.region,level:seed.level,type:seed.type,text:seed.text,options:opts,answerIndex:opts.indexOf(seed.ans),explanation:seed.why,variant:false};}
const variantQuestion=s=>seedQuestion(s);   // no procedural generators any more: the bank is the question source
const ngD=()=>0;

// ---------- mastery + selector ----------
const mastered=id=>((S.q[id]&&S.q[id].c)||0)>=MASTERY_NEEDS;
function computedStars(rid){const ids=seedsOf(rid);if(!ids.length)return 0;const n=ids.filter(x=>mastered(x.id)).length;return n>=ids.length?3:n>=ids.length*2/3?2:n>=ids.length/3?1:0;}
const regProgress=rid=>{const ids=seedsOf(rid);return{n:ids.filter(x=>mastered(x.id)).length,t:ids.length,pass:(S.pass&&S.pass[rid])||1};};
const starsOf=rid=>Math.max(S.stars[rid]||0,computedStars(rid));
const totalStars=()=>REGS.reduce((a,r)=>a+starsOf(r.id),0);
function typeWeight(s){const t=S.stats[s.type]||{a:0,c:0};return 1+2*(1-(t.c+1)/(t.a+2));}
function wpick(arr,wf){let tot=0;const ws=arr.map(x=>{const w=wf(x);tot+=w;return w;});let r=rnd()*tot;for(let i=0;i<arr.length;i++){r-=ws[i];if(r<=0)return arr[i];}return arr[arr.length-1];}
/* getQuestion(ctx): ctx={region, gen?}.  CYCLE MODE: the region's questions are dealt in a shuffled pass.
   A question is cut out of the cycle once it has been answered correctly MASTERY_NEEDS (2) times; wrong answers stay in and come
   round again on the next pass. When every question has been cut out the cycle is finished (★★★) and the next district unlocks. */
function getQuestion(ctx){
  const rid=ctx.region,pool=seedsOf(rid);
  if(ctx.gen)return seedQuestion(pool[Math.floor(rnd()*pool.length)]);            // practice / fishing etc.: any question
  S.cyc=S.cyc||{};S.pass=S.pass||{};
  let cyc=(S.cyc[rid]||[]).filter(id=>{const s=seedById(id);return s&&!mastered(id);});
  if(!cyc.length){
    const un=pool.filter(s=>!mastered(s.id));
    if(!un.length)return seedQuestion(pool[Math.floor(rnd()*pool.length)]);        // cycle finished: free practice
    cyc=shuffle(un.map(s=>s.id));S.pass[rid]=(S.pass[rid]||0)+1;
    // don't open a new pass with the question that just closed the last one
    if(cyc.length>1&&cyc[0]===S.lastQ)cyc.push(cyc.shift());
  }
  const id=cyc.shift();S.cyc[rid]=cyc;S.lastQ=id;return seedQuestion(seedById(id));
}
function recordAnswer(q,ok,counts){
  S.stats[q.type]=S.stats[q.type]||{a:0,c:0};S.stats[q.type].a++;if(ok)S.stats[q.type].c++;
  const tp=(S.topic[q.region]=S.topic[q.region]||{a:0,c:0});tp.a++;if(ok)tp.c++;S.totalQ++;if(ok)S.totalOK++;
  if(!counts)return;
  const r=(S.q[q.seedId]=S.q[q.seedId]||{a:0,c:0,last:0});r.a++;r.last=Date.now();
  if(ok){r.c++;}
}
// math rendering (KaTeX if loaded, plain-text fallback otherwise). Text may contain $..$, $$..$$ and a few safe HTML tags.
function plainMath(s){return s.replace(/\\binom\{([^}]*)\}\{([^}]*)\}/g,'C($1,$2)').replace(/\\d?frac\{([^}]*)\}\{([^}]*)\}/g,'($1)/($2)').replace(/\\cdot/g,'·').replace(/\\ge\b/g,'≥').replace(/\\le\b/g,'≤').replace(/\\neq?\b/g,'≠').replace(/\\infty/g,'∞').replace(/\\sum/g,'Σ').replace(/\\prod/g,'Π').replace(/\\times/g,'×').replace(/\\approx/g,'≈').replace(/\\lceil/g,'⌈').replace(/\\rceil/g,'⌉').replace(/\\lfloor/g,'⌊').replace(/\\rfloor/g,'⌋').replace(/\\(?:text|mathrm|mathtt|mathbb|mathcal|operatorname|textbf)\{([^}]*)\}/g,'$1').replace(/\\[,;! ]|\\quad|\\enspace/g,' ').replace(/\\l?dots|\\cdots/g,'…').replace(/\\cap/g,'∩').replace(/\\cup/g,'∪').replace(/\\in\b/g,'∈').replace(/\\to\b/g,'→').replace(/\\pi/g,'π').replace(/\\omega/g,'ω').replace(/\\varphi/g,'φ').replace(/\\varepsilon/g,'ε').replace(/\\sqrt\{([^}]*)\}/g,'√($1)').replace(/\\left|\\right|\\bigl|\\bigr|\\displaystyle/g,'').replace(/\\([A-Za-z]+)/g,'$1').replace(/\{,\}/g,',').replace(/[{}]/g,'');}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
const KMACROS={'\\E':'\\mathbb{E}','\\N':'\\mathbb{N}','\\R':'\\mathbb{R}'};
function safeText(s){return esc(s).replace(/&lt;(\/?)(em|strong|br|pre|code)\s*\/?&gt;/g,(m,c,t)=>'<'+c+t+'>');}
function renderMath(s){
  s=String(s);const re=/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;let out='',last=0,m;
  while((m=re.exec(s))){out+=safeText(s.slice(last,m.index));last=re.lastIndex;const tex=m[1]!==undefined?m[1]:m[2],disp=m[1]!==undefined;
    if(window.katex){try{out+=katex.renderToString(tex,{throwOnError:false,displayMode:disp,macros:KMACROS});continue;}catch(e){}}
    out+='<i>'+esc(plainMath(tex))+'</i>';}
  return out+safeText(s.slice(last));
}
/* Dev check: every bank question must have a unique, present correct answer. */
function selfTest(){let bad=0;for(const s of allSeeds()){const q=seedQuestion(s);if(new Set(q.options).size!==q.options.length||q.answerIndex<0||q.options[q.answerIndex]!==s.ans){bad++;console.warn('bad question',s.id);}}return bad;}
