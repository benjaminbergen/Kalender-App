// Startseite: Boxen als Glas-Karten in einem Raster, per langem Drücken verschiebbar.
(function(){
  const hv=document.getElementById('homeView');if(!hv)return;
  const side=hv.querySelector('.homeSide'),right=hv.querySelector('.homeRight');
  if(!side)return;
  const KEY='kalender_home_order';
  const css=document.createElement('style');
  css.textContent=`
body:has(#homeView:not([hidden])){max-width:880px}
#homeView .hello{position:relative!important;inset:auto!important;flex:none!important;min-height:0!important;padding:84px 0 26px!important}
#homeView .homeSide{display:none!important}
#homeGrid{display:grid;grid-template-columns:1fr;gap:14px;align-items:start;padding:0 0 130px;position:relative;z-index:1}
@media (min-width:720px){#homeGrid{grid-template-columns:1fr 1fr}}
.wg{position:relative;background:rgba(255,255,255,.11);-webkit-backdrop-filter:blur(20px) saturate(1.4);backdrop-filter:blur(20px) saturate(1.4);border:1px solid rgba(255,255,255,.2);border-radius:24px;padding:16px 18px;-webkit-touch-callout:none;box-shadow:0 10px 30px rgba(0,0,0,.18)}
.wg.plain{background:none;border:none;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;padding:0}
.wg .todayH{margin-top:0!important}
.wg .votd{background:none!important;border:none!important;padding:0!important;margin:0!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border-radius:0!important}
#homeGrid .homeRight{position:static!important;width:auto!important;padding:0!important}
#homeGrid #wx{margin-top:0}
body.editHome .wg{touch-action:none;-webkit-user-select:none;user-select:none;animation:wig .5s ease-in-out infinite alternate}
body.editHome .wg:nth-child(even){animation-delay:.12s}
body.editHome .wg.drag{animation:none;z-index:50;box-shadow:0 20px 50px rgba(0,0,0,.45);transition:none;opacity:.95}
body.editHome .wg.plain{outline:2px dashed rgba(255,255,255,.35);outline-offset:4px;border-radius:24px}
@keyframes wig{from{transform:rotate(-.5deg)}to{transform:rotate(.5deg)}}
#editBar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(22px + env(safe-area-inset-bottom,0px));z-index:8;display:none;gap:10px;padding:8px;border-radius:999px;background:rgba(20,16,12,.6);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,.2)}
body.editHome #editBar{display:flex}
#editBar button{color:#fff;font-size:15px;padding:10px 18px;border-radius:999px}
#editBar .ok{background:var(--accent);color:var(--on);font-weight:600}
body.editHome #micBtn{display:none}
#homeView .wg input{background:rgba(255,255,255,.12)!important;color:#fff!important;border-color:rgba(255,255,255,.25)!important}
#homeView .wg input::placeholder{color:rgba(255,255,255,.55)}
.srBar input::placeholder{color:rgba(255,255,255,.65)}
#homeView .srBar input{color:#fff}
`;
  document.head.appendChild(css);

  const grid=document.createElement('div');grid.id='homeGrid';
  const mkW=(id,els,plain)=>{const w=document.createElement('div');w.className='wg'+(plain?' plain':'');w.dataset.id=id;els.forEach(e=>e&&w.appendChild(e));return w;};
  const hs=side.querySelectorAll('.todayH');
  const today=mkW('today',[hs[0],document.getElementById('homeToday')]);
  const nxt=mkW('next',[hs[1],document.getElementById('homeNext')]);
  if(hs[1])hs[1].style.marginTop='0';
  const wx=document.getElementById('wx');
  const votd=hv.querySelector('.votd');
  const W={today,next:nxt};
  if(wx)W.wx=mkW('wx',[wx]);
  if(votd)W.votd=mkW('votd',[votd]);
  if(right)W.spotify=mkW('spotify',[right],true);
  let order=['today','next','wx','votd','spotify'];
  try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(Array.isArray(o)){order=o.filter(k=>W[k]).concat(Object.keys(W).filter(k=>!o.includes(k)));}}catch(e){}
  const apply=ord=>ord.forEach(k=>W[k]&&grid.appendChild(W[k]));
  apply(order);
  const hello=hv.querySelector('.hello');
  hello.insertAdjacentElement('afterend',grid);

  // Bearbeiten-Leiste
  const bar=document.createElement('div');bar.id='editBar';
  bar.innerHTML='<button class="reset">Zurücksetzen</button><button class="ok">Fertig</button>';
  document.body.appendChild(bar);
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify([...grid.children].map(c=>c.dataset.id)));}catch(e){}};
  const edit=on=>{document.body.classList.toggle('editHome',on);if(!on){save();}};
  bar.querySelector('.ok').onclick=()=>edit(false);
  bar.querySelector('.reset').onclick=()=>{apply(['today','next','wx','votd','spotify']);save();};
  // Klicks im Bearbeiten-Modus auf Boxen abfangen
  document.addEventListener('click',e=>{if(document.body.classList.contains('editHome')&&e.target.closest&&e.target.closest('.wg')){e.preventDefault();e.stopPropagation();}},true);
  window.addEventListener('hashchange',()=>{if(location.hash.replace('#',''))edit(false);});

  // Langes Drücken + Ziehen
  let press=null,drag=null;
  grid.addEventListener('pointerdown',e=>{
    const w=e.target.closest('.wg');if(!w||e.button>0)return;
    if(document.body.classList.contains('editHome')){startDrag(w,e);return;}
    const x=e.clientX,y=e.clientY;
    press={w,x,y,t:setTimeout(()=>{press=null;edit(true);try{navigator.vibrate&&navigator.vibrate(15);}catch(er){}},550)};
  });
  const cancelPress=()=>{if(press){clearTimeout(press.t);press=null;}};
  grid.addEventListener('pointermove',e=>{
    if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>9)cancelPress();
    if(drag)moveDrag(e);
  });
  ['pointerup','pointercancel'].forEach(t=>window.addEventListener(t,e=>{cancelPress();if(drag)endDrag();}));
  grid.addEventListener('contextmenu',e=>{if(e.target.closest('.wg'))e.preventDefault();});
  function startDrag(w,e){
    const r=w.getBoundingClientRect();
    drag={w,gx:e.clientX-r.left,gy:e.clientY-r.top,px:e.clientX,py:e.clientY};
    w.classList.add('drag');try{w.setPointerCapture(e.pointerId);}catch(er){}
    place();
  }
  function place(){
    const w=drag.w;w.style.transform='none';
    const r=w.getBoundingClientRect();
    w.style.transform='translate('+(drag.px-drag.gx-r.left)+'px,'+(drag.py-drag.gy-r.top)+'px)';
  }
  function moveDrag(e){
    drag.px=e.clientX;drag.py=e.clientY;
    const w=drag.w;
    // Box unter dem Finger suchen
    w.style.pointerEvents='none';
    const el=document.elementFromPoint(e.clientX,e.clientY);
    w.style.pointerEvents='';
    const t=el&&el.closest&&el.closest('.wg');
    if(t&&t!==w&&t.parentNode===grid){
      const kids=[...grid.children];
      if(kids.indexOf(w)<kids.indexOf(t))t.after(w);else t.before(w);
    }
    place();
  }
  function endDrag(){const w=drag.w;w.classList.remove('drag');w.style.transform='';drag=null;save();}
})();
