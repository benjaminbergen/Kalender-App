// Hintergrund der Startseite: Liste aus bg/list.json, automatischer Wechsel oder feste Auswahl.
(function(){
  const bg=document.getElementById('homeBg'),dr=document.getElementById('drawer');
  if(!bg||!dr)return;
  const v=bg.querySelector('video');
  const K={sel:'kalender_bg',h:'kalender_bg_h',list:'kalender_bg_list'};
  const ls=k=>{try{return localStorage.getItem(k);}catch(e){return null;}};
  const lw=(k,x)=>{try{localStorage.setItem(k,x);}catch(e){}};
  let list=[];try{list=JSON.parse(ls(K.list)||'[]');}catch(e){}
  if(!list.length)list=[{id:'wasserfall',name:'Wasserfall',type:'video',src:'bg-live.mp4',poster:'bg-live.jpg'}];
  const css=document.createElement('style');
  css.textContent=`
.bgSec{margin-top:6px}
.bgRow{display:flex;gap:8px;overflow-x:auto;padding:6px 0 10px;scrollbar-width:none}
.bgRow::-webkit-scrollbar{display:none}
.bgTh{flex:none;width:64px;height:64px;border-radius:14px;background-size:cover;background-position:center;border:2px solid transparent;padding:0;position:relative}
.bgTh.on{border-color:var(--accent)}
.bgTh i{position:absolute;right:4px;bottom:3px;font-style:normal;font-size:11px;background:rgba(0,0,0,.55);color:#fff;border-radius:6px;padding:1px 4px}
.bgAuto{display:flex;align-items:center;gap:8px;font-size:14px;margin:6px 0}
.bgAuto button{border:1px solid var(--line);border-radius:999px;padding:6px 14px;font-size:13px}
.bgAuto button.on{background:var(--accent);color:var(--on);border-color:var(--accent)}
`;
  document.head.appendChild(css);
  const sec=document.createElement('div');sec.className='bgSec';
  sec.innerHTML='<div class="drSec">Hintergrund</div><div class="bgAuto"><button id="bgAuto"></button><span>alle</span><select id="bgH"><option value="1">1 Std.</option><option value="3">3 Std.</option><option value="6">6 Std.</option><option value="24">24 Std.</option></select></div><div class="bgRow" id="bgRow"></div>';
  const first=dr.querySelector('.drSec');
  if(first)first.parentNode.insertBefore(sec,first);else dr.appendChild(sec);
  const hSel=sec.querySelector('#bgH'),aBtn=sec.querySelector('#bgAuto'),row=sec.querySelector('#bgRow');
  hSel.value=ls(K.h)||'3';
  const isAuto=()=>(ls(K.sel)||'auto')==='auto';
  function current(){
    if(!list.length)return null;
    if(!isAuto()){const b=list.find(x=>x.id===ls(K.sel));if(b)return b;}
    const h=+(ls(K.h)||3);
    return list[Math.floor(Date.now()/(h*3600000))%list.length];
  }
  let shown=null;
  function apply(){
    const b=current();if(!b||b.id===shown)return;shown=b.id;
    bg.style.backgroundImage="url('"+(b.poster||b.src)+"')";
    if(b.type==='video'){
      v.style.display='';v.poster=b.poster||'';
      if(v.getAttribute('src')!==b.src){v.src=b.src;}
      const p=v.play();if(p&&p.catch)p.catch(()=>{});
    }else{
      try{v.pause();}catch(e){}v.removeAttribute('src');try{v.load();}catch(e){}v.style.display='none';
    }
    ui();
  }
  function ui(){
    aBtn.textContent=isAuto()?'Automatisch: an':'Automatisch: aus';aBtn.classList.toggle('on',isAuto());
    const cur=current();
    row.innerHTML='';
    list.forEach(b=>{
      const t=document.createElement('button');t.className='bgTh'+(!isAuto()&&cur&&cur.id===b.id?' on':'');
      t.style.backgroundImage="url('"+(b.poster||b.src)+"')";t.setAttribute('aria-label',b.name);
      if(b.type==='video'){const i=document.createElement('i');i.textContent='live';t.appendChild(i);}
      t.onclick=()=>{lw(K.sel,b.id);shown=null;apply();};
      row.appendChild(t);
    });
  }
  aBtn.onclick=()=>{lw(K.sel,isAuto()?(current()||list[0]).id:'auto');shown=null;apply();};
  hSel.onchange=()=>{lw(K.h,hSel.value);shown=null;apply();};
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')apply();});
  setInterval(apply,60000);
  apply();
  fetch('bg/list.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>{
    if(Array.isArray(j)&&j.length){list=j;lw(K.list,JSON.stringify(j));shown=null;apply();}
  }).catch(()=>{});
})();
