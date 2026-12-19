// Notizen-Bereich. Nutzt die Funktionen der Haupt-App (rest, sess, toast, mk, $, uid, MODULES).
(function(){
  const NKEY='kalender_notes',DKEY='kalender_notes_del';
  let notes=[],pendingDel=[],cur=null,saveT=null,syncing=false,warned=0;
  try{notes=JSON.parse(localStorage.getItem(NKEY)||'[]')}catch(e){}
  try{pendingDel=JSON.parse(localStorage.getItem(DKEY)||'[]')}catch(e){}
  function persist(){try{localStorage.setItem(NKEY,JSON.stringify(notes));localStorage.setItem(DKEY,JSON.stringify(pendingDel))}catch(e){}}
  const TBL='notes';
  const now=()=>new Date().toISOString();
  function hasDraw(n){return !!(n&&n.drawing&&n.drawing.s&&n.drawing.s.length);}
  function toRow(n){return {id:n.id,title:n.title||'',body:n.body||'',pinned:!!n.pinned,drawing:hasDraw(n)?n.drawing:null,created_at:n.created||now(),updated_at:n.updated||now()};}
  function fromRow(r){return {id:r.id,title:r.title||'',body:r.body||'',pinned:!!r.pinned,drawing:r.drawing||null,created:r.created_at,updated:r.updated_at,dirty:false};}

  // ---- Oberfläche ----
  const css=document.createElement('style');
  css.textContent=`
#notesView{padding-bottom:100px}
.note{display:block;width:100%;text-align:left;padding:14px 0;border-bottom:1px solid var(--line);border-radius:0}
.note .nt{font-size:16px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.note .np{font-size:14px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.note .nm{font-size:12px;color:var(--muted);margin-top:4px}
#nEd{position:fixed;inset:0;background:var(--bg);z-index:12;overflow-y:auto}
#nEd[hidden]{display:none}
.nEdIn{max-width:560px;margin:0 auto;padding:calc(12px + env(safe-area-inset-top,0px)) 16px 60px;display:flex;flex-direction:column;min-height:100%}
.nEdBar{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
.nEdBar button{font-size:15px}
#nTitle{border:none;background:transparent;color:var(--fg);font:inherit;font-size:26px;font-weight:600;padding:12px 0 8px;outline:none;width:100%}
#nBody{border:none;background:transparent;color:var(--fg);font:inherit;font-size:17px;line-height:1.5;resize:none;outline:none;width:100%;min-height:0;padding:4px 0}
#nDraw{margin-top:10px;border-top:1px solid var(--line);padding-top:10px}
#nDraw[hidden]{display:none}
.dTools{display:flex;gap:6px;overflow-x:auto;padding-bottom:8px;align-items:center;-webkit-overflow-scrolling:touch}
.dTools button{flex:none;border:1px solid var(--line);border-radius:8px;padding:6px 10px;font-size:13px;white-space:nowrap}
.dTools button.on{background:var(--accent);color:var(--on);border-color:var(--accent)}
.dTools .dot{width:28px;height:28px;padding:0;border-radius:50%;border:2px solid var(--line)}
.dTools .dot.on{border-color:var(--fg);outline:2px solid var(--bg);outline-offset:-5px}
#nCvWrap{position:relative;border:1px solid var(--line);border-radius:10px;overflow:hidden}
#nCv{display:block;touch-action:pan-y}
#nCv.fin{touch-action:none}
#nInfo{font-size:12px;color:var(--muted);margin-top:12px}
`;
  document.head.appendChild(css);
  const v=document.createElement('div');
  v.id='notesView';v.hidden=true;
  v.innerHTML=`
<header class="nav"><span style="width:44px"></span><h1>Notizen</h1><span style="width:44px"></span></header>
<div class="bar"><button id="nHome" aria-label="Startseite" style="border:1px solid var(--line);border-radius:8px;font-size:14px;flex:none">⌂ Start</button><input id="nQ" type="search" placeholder="Suchen" autocomplete="off"></div>
<div id="nList"></div>
<button class="fab" id="nAdd" aria-label="Neue Notiz">+</button>
<div id="nEd" hidden><div class="nEdIn">
  <div class="nEdBar"><button id="nBack">‹ Notizen</button><span><button id="nDrawBtn">✎ Zeichnen</button><button id="nPin">Anheften</button><button id="nDel">Löschen</button></span></div>
  <input id="nTitle" placeholder="Titel" autocomplete="off">
  <textarea id="nBody" placeholder="Notiz"></textarea>
  <div id="nDraw" hidden>
    <div class="dTools" id="dTools">
      <button id="dPen" class="on">Stift</button><button id="dEr">Radierer</button>
      <button class="dot on" data-c="k" aria-label="Schwarz/Weiß" style="background:var(--fg)"></button>
      <button class="dot" data-c="#1d6fe8" aria-label="Blau" style="background:#1d6fe8"></button>
      <button class="dot" data-c="#d6322c" aria-label="Rot" style="background:#d6322c"></button>
      <button class="dot" data-c="#1a9d4b" aria-label="Grün" style="background:#1a9d4b"></button>
      <button id="dW">Dicke: M</button><button id="dUndo">↶ Zurück</button><button id="dClr">Leeren</button>
      <button id="dFin">Finger: aus</button><button id="dMore">+ Platz</button>
    </div>
    <div id="nCvWrap"><canvas id="nCv"></canvas></div>
  </div>
  <div id="nInfo"></div>
</div></div>`;
  document.body.insertBefore(v,document.getElementById('scrim'));

  function fmtDate(iso){
    const d=new Date(iso),n=new Date();
    if(isNaN(d))return '';
    if(d.toDateString()===n.toDateString())return 'Heute, '+d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});
    return d.toLocaleDateString('de-DE',{day:'numeric',month:'short',year:d.getFullYear()===n.getFullYear()?undefined:'numeric'});
  }
  function preview(n){
    const lines=(n.body||'').split('\n').map(x=>x.trim()).filter(Boolean);
    return lines[0]||(hasDraw(n)?'✎ Zeichnung':'');
  }
  function renderList(){
    const q=$('nQ').value.trim().toLowerCase();
    const list=$('nList');list.innerHTML='';
    const arr=notes.filter(n=>!q||(n.title+' '+n.body).toLowerCase().includes(q))
      .sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0)||String(b.updated).localeCompare(String(a.updated)));
    if(!arr.length){list.appendChild(mk('div','empty',q?'Nichts gefunden':'Noch keine Notizen. Tippe auf +.'));return;}
    arr.forEach(n=>{
      const b=mk('button','note');
      b.appendChild(mk('div','nt',n.title||preview(n)||'Ohne Titel'));
      if(n.title&&preview(n))b.appendChild(mk('div','np',preview(n)));
      b.appendChild(mk('div','nm',(n.pinned?'Angeheftet · ':'')+fmtDate(n.updated)));
      b.onclick=()=>openEditor(n);
      list.appendChild(b);
    });
  }
  function grow(){const t=$('nBody');t.style.height='auto';const dv=!$('nDraw').hidden;t.style.height=Math.max(t.scrollHeight,dv?96:Math.round(window.innerHeight*0.55))+'px';}
  function openEditor(n){
    cur=n;
    $('nTitle').value=n.title;$('nBody').value=n.body;
    $('nPin').textContent=n.pinned?'Lösen':'Anheften';
    $('nInfo').textContent=n.updated?('Zuletzt geändert: '+fmtDate(n.updated)):'';
    $('nEd').hidden=false;
    grow();
    dr=n.drawing&&n.drawing.s?n.drawing:null;
    showDraw(hasDraw(n));
    if(!n.title&&!n.body)$('nTitle').focus();
  }
  async function closeEditor(){
    clearTimeout(saveT);
    const n=cur;cur=null;
    $('nEd').hidden=true;
    if(n&&!n.title.trim()&&!n.body.trim()&&!hasDraw(n)){removeNote(n,true);}
    else if(n&&n.dirty)await push(n);
    renderList();
  }
  function edited(){
    if(!cur)return;
    cur.title=$('nTitle').value;cur.body=$('nBody').value;
    cur.updated=now();cur.dirty=true;
    persist();grow();
    clearTimeout(saveT);saveT=setTimeout(()=>{if(cur)push(cur);},700);
  }
  async function push(n){
    persist();
    if(!sess)return;
    try{
      await rest('POST','?on_conflict=id',toRow(n),{Prefer:'resolution=merge-duplicates,return=minimal'},TBL);
      n.dirty=false;persist();
    }catch(e){
      if(e.message!=='nologin'&&Date.now()-warned>15000){warned=Date.now();toast('Notiz noch nicht synchronisiert.');}
    }
  }
  async function removeNote(n,silent){
    notes=notes.filter(x=>x!==n);
    persist();
    if(sess){
      try{await rest('DELETE','?id=eq.'+n.id,null,{Prefer:'return=minimal'},TBL);}
      catch(e){if(e.message!=='nologin'){pendingDel.push(n.id);persist();}}
    }else if(n.created&&!silent){pendingDel.push(n.id);persist();}
  }
  async function sync(){
    if(!sess||syncing||!$('nEd').hidden)return;
    syncing=true;
    try{
      for(const id of pendingDel.slice()){
        await rest('DELETE','?id=eq.'+id,null,{Prefer:'return=minimal'},TBL);
        pendingDel=pendingDel.filter(x=>x!==id);persist();
      }
      const dirty=notes.filter(n=>n.dirty);
      if(dirty.length)await rest('POST','?on_conflict=id',dirty.map(toRow),{Prefer:'resolution=merge-duplicates,return=minimal'},TBL);
      const rem=await rest('GET','?select=*&order=updated_at.desc',null,null,TBL)||[];
      if($('nEd').hidden){notes=rem.map(fromRow);persist();if(!v.hidden)renderList();}
    }catch(e){}
    syncing=false;
  }

  // ---- Zeichnen / Schreiben mit Stift ----
  let dr=null,tool='pen',col='k',wi=1,fingerOn=false,cur1=null;
  const cv=$('nCv'),ctx=cv.getContext('2d');
  const WS=[['S',4],['M',8],['L',16]];
  const fg=()=>getComputedStyle(document.body).color||'#111';
  function showDraw(on){
    $('nDraw').hidden=!on;
    $('nDrawBtn').classList.toggle('on',on);
    grow();
    if(on){if(!dr){dr={v:1,hr:1,s:[]};}requestAnimationFrame(sizeCv);}
  }
  function sizeCv(){
    if(!dr)return;
    const w=cv.parentElement.clientWidth||300,dpr=window.devicePixelRatio||1;
    cv.style.width=w+'px';cv.style.height=Math.round(dr.hr*w)+'px';
    cv.width=Math.round(w*dpr);cv.height=Math.round(dr.hr*w*dpr);
    redraw();
  }
  function seg(st,i){
    const W=cv.width,u=W/1000,p=st.p;
    const a=p[i-1]||p[i],b=p[i];
    ctx.globalCompositeOperation=st.e?'destination-out':'source-over';
    ctx.strokeStyle=st.e?'#000':(st.c==='k'?fg():st.c);
    ctx.lineCap='round';ctx.lineJoin='round';
    const pr=st.e?0.5:(0.45+b[2]*1.1);
    ctx.lineWidth=Math.max(0.8,st.w*u*pr*(st.e?8:1));
    ctx.beginPath();ctx.moveTo(a[0]*W,a[1]*W);ctx.lineTo(b[0]*W,b[1]*W);ctx.stroke();
  }
  function redraw(){
    ctx.clearRect(0,0,cv.width,cv.height);
    if(!dr)return;
    dr.s.forEach(st=>{
      if(st.p.length===1){const q=st.p[0];st.p=[q,[q[0]+0.0001,q[1],q[2]]];}
      for(let i=1;i<st.p.length;i++)seg(st,i);
    });
    ctx.globalCompositeOperation='source-over';
  }
  function pt(e){
    const r=cv.getBoundingClientRect();
    const pr=(e.pointerType==='pen'&&e.pressure>0)?e.pressure:0.5;
    return [+((e.clientX-r.left)/r.width).toFixed(4),+((e.clientY-r.top)/r.width).toFixed(4),+pr.toFixed(2)];
  }
  function canDraw(e){return e.pointerType!=='touch'||fingerOn;}
  cv.addEventListener('pointerdown',e=>{
    if(!cur||!canDraw(e))return;
    e.preventDefault();
    try{cv.setPointerCapture(e.pointerId);}catch(x){}
    cur1={id:e.pointerId,st:{c:col,w:WS[wi][1],e:tool==='er',p:[pt(e)]}};
    dr.s.push(cur1.st);
    seg(cur1.st,0);
  });
  cv.addEventListener('pointermove',e=>{
    if(!cur1||e.pointerId!==cur1.id)return;
    e.preventDefault();
    const evs=(e.getCoalescedEvents&&e.getCoalescedEvents())||[e];
    (evs.length?evs:[e]).forEach(ev=>{
      const q=pt(ev),l=cur1.st.p[cur1.st.p.length-1];
      if(Math.abs(q[0]-l[0])+Math.abs(q[1]-l[1])<0.0015)return;
      cur1.st.p.push(q);seg(cur1.st,cur1.st.p.length-1);
    });
  });
  function endStroke(e){
    if(!cur1||e.pointerId!==cur1.id)return;
    cur1=null;
    if(cur){cur.drawing=dr;cur.updated=now();cur.dirty=true;persist();clearTimeout(saveT);saveT=setTimeout(()=>{if(cur)push(cur);},700);}
  }
  cv.addEventListener('pointerup',endStroke);
  cv.addEventListener('pointercancel',endStroke);
  function setTool(t){
    tool=t;$('dPen').classList.toggle('on',t==='pen');$('dEr').classList.toggle('on',t==='er');
  }
  function commitDraw(){if(!cur)return;cur.drawing=dr;cur.updated=now();cur.dirty=true;persist();clearTimeout(saveT);saveT=setTimeout(()=>{if(cur)push(cur);},700);}
  $('dPen').onclick=()=>setTool('pen');
  $('dEr').onclick=()=>setTool('er');
  document.querySelectorAll('#dTools .dot').forEach(b=>b.onclick=()=>{
    col=b.dataset.c;setTool('pen');
    document.querySelectorAll('#dTools .dot').forEach(x=>x.classList.toggle('on',x===b));
  });
  $('dW').onclick=()=>{wi=(wi+1)%WS.length;$('dW').textContent='Dicke: '+WS[wi][0];};
  $('dUndo').onclick=()=>{if(dr&&dr.s.length){dr.s.pop();redraw();commitDraw();}};
  $('dClr').onclick=()=>{if(dr&&dr.s.length&&confirm('Zeichnung leeren?')){dr.s=[];redraw();commitDraw();}};
  $('dFin').onclick=()=>{fingerOn=!fingerOn;$('dFin').textContent='Finger: '+(fingerOn?'an':'aus');$('dFin').classList.toggle('on',fingerOn);cv.classList.toggle('fin',fingerOn);};
  $('dMore').onclick=()=>{if(dr){dr.hr=+(dr.hr+0.5).toFixed(2);sizeCv();commitDraw();}};
  $('nDrawBtn').onclick=()=>{
    if(!cur)return;
    if(!$('nDraw').hidden&&!hasDraw(cur)){showDraw(false);return;}
    if(!$('nDraw').hidden){$('nDraw').scrollIntoView({behavior:'smooth',block:'start'});return;}
    showDraw(true);setTimeout(()=>$('nDraw').scrollIntoView({behavior:'smooth',block:'start'}),50);
  };
  window.addEventListener('resize',()=>{if(!$('nDraw').hidden)sizeCv();});

  // ---- Bedienung ----
  $('nHome').onclick=()=>{location.hash='';};
  $('nQ').oninput=renderList;
  $('nAdd').onclick=()=>{
    const n={id:uid(),title:'',body:'',pinned:false,created:now(),updated:now(),dirty:true};
    notes.push(n);openEditor(n);
  };
  $('nBack').onclick=closeEditor;
  $('nTitle').oninput=edited;
  $('nBody').oninput=edited;
  $('nPin').onclick=()=>{
    if(!cur)return;
    cur.pinned=!cur.pinned;cur.updated=now();cur.dirty=true;
    $('nPin').textContent=cur.pinned?'Lösen':'Anheften';
    persist();push(cur);
  };
  $('nDel').onclick=async()=>{
    if(!cur)return;
    if(!confirm('Diese Notiz löschen?'))return;
    const n=cur;cur=null;clearTimeout(saveT);
    $('nEd').hidden=true;
    await removeNote(n,false);
    renderList();
  };
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!v.hidden)sync();});
  setInterval(()=>{if(document.visibilityState==='visible'&&!v.hidden)sync();},90000);
  window.addEventListener('kalender-logout',()=>{notes=[];pendingDel=[];cur=null;persist();if(!v.hidden)renderList();});

  // ---- In die App einhängen ----
  MODULES.push({
    id:'notizen',name:'Notizen',view:'notesView',
    svg:'<svg viewBox="0 0 24 24"><path d="M6 3.5h9l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19V5A1.5 1.5 0 0 1 6.5 3.5z"/><path d="M14.5 3.5V8H19M8.5 12h7M8.5 16h5"/></svg>',
    open:()=>{renderList();sync();}
  });
  window.__notes={list:()=>notes,sync:sync,open:id=>{const x=notes.find(y=>y.id===id);if(x)openEditor(x);}};
  route();
})();
