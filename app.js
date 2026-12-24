'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mod=(a,n)=>((a%n)+n)%n,store={get:k=>{try{return sessionStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{sessionStorage.setItem(k,v)}catch{}}};

// exact width without the scrollbar, so the boards end on the same margin as the header
const root=document.documentElement,fit=()=>root.style.setProperty('--z',root.clientWidth/1920);fit();addEventListener('resize',fit);
// opened by double click from a folder: point folders at their index file
if(location.protocol==='file:')$$('a[href$="/"]').forEach(a=>{if(!/^https?:/.test(a.getAttribute('href')))a.setAttribute('href',a.getAttribute('href')+'index.html')});

/* menu */
const mn=$('#mn');$('.mb').onclick=()=>mn.showModal();

/* ---------- orbit: drifts by itself, turns with the wheel, a drag, the arrows or the keys ---------- */
const DRIFT=.075,FLIP=1050; // cards per second, milliseconds per cover
let pageWheel=0;addEventListener('wheel',e=>{if(!e.defaultPrevented)pageWheel=performance.now()},{passive:true});
function orbit(el){
  const ring=$('.ring',el),src=$$('.card3',ring),N=src.length,key='orbit:'+el.dataset.key,tk=$('.tk',el),num=$('.ct-n',el),note=$('.note'),ms=$('.ms',el);
  // a short list is repeated until the circle closes
  const all=[...src];while(all.length<10)src.forEach(c=>{const k=c.cloneNode(true);k.setAttribute('aria-hidden','true');ring.append(k);all.push(k)});
  const M=all.length;tk.innerHTML='<s></s>'.repeat(N);if(N>16)tk.classList.add('many');
  const at=Math.max(0,src.findIndex(c=>c.dataset.id===store.get(key)));
  let pos=at-(calm?0:1.1),goal=at,free=false,speed=0,rest=0,cw=0,r=0,step=0,raf=0,last=0,drag=null,moved=false,vel=0,mid=-1,seen=true,intro=true;
  const size=()=>{cw=ms.offsetWidth;r=Math.max(cw*1.807,innerWidth*.5);step=2*Math.asin(cw*1.055/(2*r));ring.style.perspective=r*2.65+'px';draw()};
  const shown=new Set;
  function draw(){
    for(let i=0;i<M;i++){let o=mod(i-pos,M);if(o>M/2)o-=M;const a=o*step,c=all[i];
      if(Math.abs(a)>1.42){if(shown.delete(i))c.style.display='none';continue}
      if(!shown.has(i)){shown.add(i);c.style.display='block'}
      c.style.transform=`translate3d(${(Math.sin(a)*r).toFixed(2)}px,0,${(r*(1-Math.cos(a))).toFixed(2)}px) rotateY(${(-a*57.29578).toFixed(3)}deg)`;c.style.zIndex=Math.round(20-Math.abs(o)*2)}
    const m=mod(Math.round(intro?at:pos),M);if(m!==mid)centre(m)}
  function centre(m){mid=m;const i=m%N;all.forEach((c,j)=>{c.tabIndex=j===m?0:-1});[...tk.children].forEach((s,j)=>s.classList.toggle('on',j===i));num.textContent=`${i+1} / ${N}`;store.set(key,src[i].dataset.id);
    const t=src[i].dataset.note;if(note&&t&&note.textContent!==t){note.classList.add('sw');clearTimeout(note.t);note.t=setTimeout(()=>{note.textContent=src[mod(mid,N)].dataset.note;note.classList.remove('sw')},200)}}

  // every card in sight changes its cover on the same beat. Two layers per card; only the next picture is ever fetched
  const st=all.map(c=>({f:JSON.parse(c.dataset.f),i:0,a:null,b:null,ok:false}));
  const lay=(l,f)=>{const logo=Array.isArray(f),im=l.firstElementChild;l.classList.toggle('lg-sl',logo);l.style.background=logo?f[1]:'';im.loading='eager';im.src=logo?f[0]:f};
  const prep=(s,c)=>{if(s.f.length<2)return;if(!s.a){s.a=$('.sl',c);s.b=s.a.cloneNode(true);s.b.classList.remove('on');s.a.after(s.b)}
    const n=s.b;s.ok=false;n.style.transition='none';n.classList.remove('on');n.style.zIndex=2;s.a.style.zIndex=1;lay(n,s.f[(s.i+1)%s.f.length]);n.firstElementChild.decode().then(()=>{s.ok=true},()=>{s.i=(s.i+1)%s.f.length})};
  const flip=()=>{if(!seen||document.hidden)return;for(const i of shown){const s=st[i],c=all[i];if(!s.b){prep(s,c);continue}if(!s.ok)continue;s.ok=false;s.b.style.transition='';s.b.classList.add('on');s.i=(s.i+1)%s.f.length;[s.a,s.b]=[s.b,s.a];setTimeout(()=>prep(s,c),420)}};
  if(!calm)addEventListener('load',()=>{flip();setInterval(flip,FLIP)});

  function tick(t){raf=0;const dt=Math.min(.05,(t-last)/1000||.016);last=t;
    if(!drag){if(free){const hold=ring.matches(':has(:focus-visible)');speed+=((hold?0:DRIFT)-speed)*(1-Math.exp(-dt*1.6));pos+=speed*dt;goal=pos}
      else{pos+=(goal-pos)*(1-Math.exp(-dt*7));if(Math.abs(goal-pos)<.0015){pos=goal;if(t>rest){free=true;speed=0}}}}
    if(drag||Math.abs(goal-pos)<.4)intro=false;draw();if(seen&&!(calm&&!drag&&pos===goal))raf=requestAnimationFrame(tick)}
  const run=()=>{if(calm&&!drag){pos=goal;intro=false;draw();return}if(!raf&&seen){last=performance.now();raf=requestAnimationFrame(tick)}};
  const aim=(g,wait)=>{goal=g;free=false;rest=performance.now()+wait;run()};
  const go=n=>aim(Math.round(goal)+n,3500);
  const to=i=>{const g=Math.round(goal);let d=mod(i-g,N);if(d>N/2)d-=N;aim(g+d,3500)};
  $$('[data-go]',el).forEach(b=>b.onclick=()=>go(+b.dataset.go));
  tk.onclick=e=>{const b=tk.getBoundingClientRect();to(Math.min(N-1,Math.max(0,Math.floor((e.clientX-b.left)/b.width*N))))};
  // wheel over the cards turns them; a scroll that began elsewhere is never caught
  ring.addEventListener('wheel',e=>{if(e.ctrlKey)return;const now=performance.now();if(now-pageWheel<260)return;e.preventDefault();const d=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?33:e.deltaMode===2?500:1);aim(goal+Math.max(-1.2,Math.min(1.2,d*.0042)),250)},{passive:false});
  ring.addEventListener('pointerdown',e=>{if(e.button||drag)return;drag={id:e.pointerId,x:e.clientX,p:pos,lx:e.clientX,lt:e.timeStamp};vel=0;moved=false;run()});
  addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x;if(!moved&&Math.abs(dx)>5){moved=true;el.classList.add('drag');try{ring.setPointerCapture(e.pointerId)}catch{}}
    if(moved){pos=drag.p-dx/(cw*1.055);const dt=Math.max(1,e.timeStamp-drag.lt);vel=.7*vel+.3*(-(e.clientX-drag.lx)/(cw*1.055))/dt;drag.lx=e.clientX;drag.lt=e.timeStamp;run()}});
  const up=e=>{if(!drag||e.pointerId!==drag.id)return;const idle=e.timeStamp-drag.lt>80;drag=null;el.classList.remove('drag');aim(moved&&!idle?pos+vel*260:pos,300);if(moved)setTimeout(()=>moved=false,0)};
  addEventListener('pointerup',up);addEventListener('pointercancel',up);
  ring.addEventListener('dragstart',e=>e.preventDefault());
  ring.addEventListener('click',e=>{const c=e.target.closest('.card3');if(!c)return;if(moved){e.preventDefault();return}const i=all.indexOf(c)%N;store.set(key,src[i].dataset.id);
    if(c.dataset.zoom){e.preventDefault();box.open(src.map(x=>({href:x.href,cap:x.dataset.zoom})),i);return}
    const on=$$('.sl.on',c).pop();if(on)on.style.viewTransitionName='cover'});
  addEventListener('keydown',e=>{if(!seen||$('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const f=ring.contains(document.activeElement);go(e.key==='ArrowRight'?1:-1);if(f){all[mod(goal,M)].style.display='block';all[mod(goal,M)].focus({preventScroll:true})}}});
  new IntersectionObserver(([x])=>{seen=x.isIntersecting;run()}).observe(ring);addEventListener('resize',size);
  addEventListener('pageshow',e=>{if(e.persisted){$$('.sl',el).forEach(s=>s.style.viewTransitionName='');run()}});
  size();run()}

/* the faint moving wall behind a discipline: fetched after the page itself is ready */
addEventListener('load',()=>setTimeout(()=>$$('.bd i').forEach(i=>{const m=new Image;m.src=i.dataset.bg;m.decode().then(()=>{i.style.backgroundImage=`url("${m.src}")`;i.classList.add('on')},()=>{})}),250));

/* always in reach: send me the brief */
{const c=$('.cta'),d=$('#br');c.onclick=e=>{e.preventDefault();d.showModal()};d.onclick=e=>{if(e.target===d)d.close()};
const b=$('[data-copy]',d);b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent='Copied'}catch{getSelection().selectAllChildren($('p b',d))}setTimeout(()=>b.textContent='Copy',1400)};
const T=$$('.stage-h,.stage-d,.about,.brands,.how,.idx,.nx-d,.end,.hero,.boards,.guide,.tw,.nx,.ft'),lum=x=>{const m=getComputedStyle(x).color.match(/[\d.]+/g);return m[0]*.3+m[1]*.6+m[2]*.1>140};
let q=0;const tone=()=>{q=0;const s=T.find(x=>{const b=x.getBoundingClientRect();return b.top<=38&&b.bottom>38});if(s)c.classList.toggle('dk',!lum(s))};addEventListener('scroll',()=>{if(!q)q=requestAnimationFrame(tone)},{passive:true});tone()}

/* words rise into place once, when they are first seen */
{const H=$$('.about h2,.brands h2,.how .hw h2,.end h2,.guide h2,.idx h2,.dh h1');let n;const split=x=>[...x.childNodes].forEach(t=>{if(t.nodeType===3)t.replaceWith(...t.data.split(/(\s+)/).map(w=>{if(!w.trim())return w;const a=document.createElement('span'),b=document.createElement('span');a.className='w';b.textContent=w;b.style.setProperty('--i',n++);a.append(b);return a}));else if(t.nodeType===1&&t.tagName!=='BR')split(t)});
H.forEach(h=>{n=0;split(h);h.classList.add('ws')});const F=$$('.about p,.about dl div,.how .hw p');F.forEach(f=>f.classList.add('fu'));
const o=new IntersectionObserver(es=>{es.filter(x=>x.isIntersecting).forEach((x,i)=>{x.target.style.setProperty('--d',i*90+'ms');x.target.classList.add('in');o.unobserve(x.target)})},{rootMargin:'9999px 0px -12% 0px'});[...H,...F].forEach(x=>o.observe(x))}

/* home: the photo and the question sit at two depths */
{const h=$('.stage-h');if(h&&!calm&&matchMedia('(hover:hover) and (pointer:fine)').matches){const w=$('.who img'),t=$('h1',h);let x=0,y=0,X=0,Y=0,f=0;const k=()=>{x+=(X-x)*.07;y+=(Y-y)*.07;w.style.translate=`${(-x*16).toFixed(2)}px ${(-y*8).toFixed(2)}px`;t.style.translate=`${(x*9).toFixed(2)}px ${(y*5).toFixed(2)}px`;f=Math.abs(X-x)+Math.abs(Y-y)>.002?requestAnimationFrame(k):0};
h.addEventListener('pointermove',e=>{X=e.clientX/innerWidth*2-1;Y=e.clientY/innerHeight*2-1;if(!f)f=requestAnimationFrame(k)})}}

/* ---------- lightbox ---------- */
const box=(()=>{let d,list=[],i=0,back;
  const make=()=>{d=document.createElement('dialog');d.className='lb';d.setAttribute('aria-label','Image');d.innerHTML='<figure></figure><nav><button class="pill" data-m="-1">Prev</button><span aria-live="polite"></span><button class="pill" data-m="1">Next</button><button class="pill" data-x>Close</button></nav>';document.body.append(d);
    $('figure',d).onclick=()=>d.close();$('[data-x]',d).onclick=()=>d.close();$$('[data-m]',d).forEach(b=>b.onclick=()=>show(i+ +b.dataset.m));d.onclose=()=>back?.focus({preventScroll:true});
    d.onkeydown=e=>{if(e.key==='ArrowRight')show(i+1);if(e.key==='ArrowLeft')show(i-1)};let x0;d.addEventListener('touchstart',e=>x0=e.touches[0].clientX,{passive:true});d.addEventListener('touchend',e=>{const x=e.changedTouches[0].clientX-x0;if(Math.abs(x)>50){e.preventDefault();show(i-Math.sign(x))}})};
  const show=n=>{i=mod(n,list.length);const it=list[i],f=$('figure',d);f.replaceChildren();if(it.svg){const w=document.createElement('div');w.append(it.svg.cloneNode(true));f.append(w)}else{const m=new Image;m.src=it.href;m.alt=it.cap||'';f.append(m);const nx=list[(i+1)%list.length];if(nx.href)new Image().src=nx.href}
    $('nav span',d).textContent=list.length>1?(it.cap||`${i+1} / ${list.length}`):'';$$('[data-m]',d).forEach(b=>b.hidden=list.length<2)};
  return {open(l,n){if(!d)make();back=document.activeElement;list=l;show(n);d.showModal()}}})();
const zs=$$('a[data-z]');zs.forEach((a,i)=>a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();box.open(zs.map(z=>({href:z.href})),i)}));
$$('.st .abs').forEach(c=>{const s=$$('svg.die',c);if(s.length)c.addEventListener('click',e=>{const t=e.target.closest('svg.die')||s[0];box.open(s.map(v=>({svg:v})),s.indexOf(t))})});

/* colours: click to copy */
$$('.pal div').forEach(p=>{const s=$('span',p);if(!s)return;const hex=s.textContent;p.tabIndex=0;p.setAttribute('role','button');p.setAttribute('aria-label',`Copy ${hex}`);const f=async()=>{try{await navigator.clipboard.writeText(hex);s.textContent='Copied'}catch{return}clearTimeout(p.t);p.t=setTimeout(()=>s.textContent=hex,1100)};p.onclick=f;p.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f()}}});

/* ---------- guideline ---------- */
function book(el){
  const n=+el.dataset.n,base=el.dataset.guide,bk=$('.bk',el),rng=$('input',el),out=$('output',el),pages=new Map,lab=bk.getAttribute('aria-label');let p=0,goal=0,raf=0,last=0,drag=null;$('.pg',bk).remove();
  const url=i=>`${base}${String(i+1).padStart(2,'0')}.webp`;
  const get=i=>{let g=pages.get(i);if(!g){g=document.createElement('div');g.className='pg';const m=new Image;m.src=url(i);m.alt=`${lab}, page ${i+1}`;m.draggable=false;g.append(m);pages.set(i,g);bk.append(g)}return g};
  function draw(){const a=Math.floor(p),from=Math.max(0,a),to=Math.min(n-1,a+3);
    for(const [i,g] of pages)if(i<from||i>to){g.remove();pages.delete(i)}
    for(let i=from;i<=to;i++){const g=get(i),d=i-p;g.style.zIndex=n-i;if(d<0){g.style.transform=`rotateY(${(d*90).toFixed(2)}deg)`;g.style.setProperty('--sh',(-d*.55).toFixed(3))}else{g.style.transform=`translate3d(${(d*9).toFixed(2)}px,${(d*5).toFixed(2)}px,${(-d*16).toFixed(2)}px)`;g.style.setProperty('--sh',Math.min(.3,d*.1).toFixed(3))}}
    out.textContent=`${Math.round(p)+1} / ${n}`}
  function tick(t){const dt=Math.min(.05,(t-last)/1000||.016);last=t;if(!drag){p+=(goal-p)*(1-Math.exp(-dt*8));if(Math.abs(goal-p)<.002)p=goal}draw();if(document.activeElement!==rng||!rng.matches(':active'))rng.value=p+1;raf=drag||p!==goal?requestAnimationFrame(tick):0}
  const run=()=>{if(calm){p=drag?p:goal;draw();rng.value=p+1;return}if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}},go=d=>{goal=Math.max(0,Math.min(n-1,Math.round(goal)+d));run()};
  $$('[data-t]',el).forEach(b=>b.onclick=()=>go(+b.dataset.t));rng.oninput=()=>{goal=rng.value-1;run()};rng.onchange=()=>{goal=Math.round(rng.value-1);run()};
  bk.onpointerdown=e=>{if(e.button)return;drag={x:e.clientX,p,t:e.timeStamp,m:0,id:e.pointerId}};
  bk.onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x;if(!drag.m&&Math.abs(dx)<6)return;if(!drag.m){drag.m=1;bk.setPointerCapture(e.pointerId);bk.classList.add('drag')}p=Math.max(-.12*(calm?0:1),Math.min(n-1,drag.p-dx/(bk.offsetWidth*.7)));if(p<0)p=0;run()};
  const up=e=>{if(!drag)return;const g=drag,dx=e.clientX-g.x,v=dx/Math.max(1,e.timeStamp-g.t);drag=null;bk.classList.remove('drag');if(!g.m){if(e.type==='pointerup')go(e.clientX>bk.getBoundingClientRect().left+bk.offsetWidth*.35?1:-1);return}goal=Math.max(0,Math.min(n-1,Math.abs(v)>.25&&Math.abs(p-g.p)<1?Math.round(g.p)-Math.sign(dx):Math.round(p)));run()};
  bk.onpointerup=up;bk.onpointercancel=up;bk.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();go(e.key==='ArrowRight'?1:-1)}};
  const fs=$('.gf',el);if(!el.requestFullscreen)fs.hidden=true;fs.onclick=()=>document.fullscreenElement?document.exitFullscreen():el.requestFullscreen();document.addEventListener('fullscreenchange',()=>fs.textContent=document.fullscreenElement?'Exit':'Full screen');
  draw()}

$$('.orbit').forEach(orbit);
$$('.guide').forEach(g=>{const o=new IntersectionObserver(([x])=>{if(x.isIntersecting){o.disconnect();book(g)}},{rootMargin:'600px'});o.observe(g)});

/* pieces settle in as their board arrives, left to right */
{const io=new IntersectionObserver(es=>{es.filter(x=>x.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top||a.boundingClientRect.left-b.boundingClientRect.left).forEach((x,i)=>{x.target.style.setProperty('--d',Math.min(i,6)*50+'ms');x.target.classList.add('in');io.unobserve(x.target)})},{rootMargin:'99999px 0px -6% 0px'});
$$('.boards .st>*').forEach(x=>{if(x.getBoundingClientRect().top>innerHeight*.9)x.classList.add('rv'),io.observe(x)});const h=$('.how');if(h)new IntersectionObserver(([x],o)=>{if(x.isIntersecting){h.classList.add('in');o.disconnect()}},{threshold:.25}).observe(h)}

/* project: remember the place in the orbit, keep the way out in reach */
const main=$('main[data-d]');if(main){store.set('orbit:'+main.dataset.d,main.dataset.id);store.set('orbit:home',main.dataset.d);
  const dock=$('.dock'),hero=$('.hero'),nx=$('.nx');let a=true,b=false;const set=()=>dock.classList.toggle('on',!a&&!b);
  new IntersectionObserver(([x])=>{a=x.intersectionRatio>.35;set()},{threshold:[0,.35,.7]}).observe(hero);new IntersectionObserver(([x])=>{b=x.isIntersecting;set()},{threshold:.15}).observe(nx);
  nx.addEventListener('click',()=>{const h=$('.hero .cover');if(h)h.style.viewTransitionName='none';$('.nc',nx).style.viewTransitionName='cover'})}
