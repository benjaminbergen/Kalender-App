// Notizen-Bereich. Nutzt die Funktionen der Haupt-App (rest, sess, toast, mk, $, uid, MODULES).
(function(){
  const NKEY='kalender_notes',DKEY='kalender_notes_del';
  let notes=[],pendingDel=[],cur=null,saveT=null,syncing=false,warned=0;
  try{notes=JSON.parse(localStorage.getItem(NKEY)||'[]')}catch(e){}
  try{pendingDel=JSON.parse(localStorage.getItem(DKEY)||'[]')}catch(e){}
  function persist(){try{localStorage.setItem(NKEY,JSON.stringify(notes));localStorage.setItem(DKEY,JSON.stringify(pendingDel))}catch(e){}}
  const TBL='notes';
  const now=()=>new Date().toISOString();
  function toRow(n){return {id:n.id,title:n.title||'',body:n.body||'',pinned:!!n.pinned,created_at:n.created||now(),updated_at:n.updated||now()};}
  function fromRow(r){return {id:r.id,title:r.title||'',body:r.body||'',pinned:!!r.pinned,created:r.created_at,updated:r.updated_at,dirty:false};}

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
#nBody{border:none;background:transparent;color:var(--fg);font:inherit;font-size:17px;line-height:1.5;resize:none;outline:none;width:100%;min-height:55vh;padding:4px 0}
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
  <div class="nEdBar"><button id="nBack">‹ Notizen</button><span><button id="nPin">Anheften</button><button id="nDel">Löschen</button></span></div>
  <input id="nTitle" placeholder="Titel" autocomplete="off">
  <textarea id="nBody" placeholder="Notiz"></textarea>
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
    return lines[0]||'';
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
  function grow(){const t=$('nBody');t.style.height='auto';t.style.height=Math.max(t.scrollHeight,Math.round(window.innerHeight*0.55))+'px';}
  function openEditor(n){
    cur=n;
    $('nTitle').value=n.title;$('nBody').value=n.body;
    $('nPin').textContent=n.pinned?'Lösen':'Anheften';
    $('nInfo').textContent=n.updated?('Zuletzt geändert: '+fmtDate(n.updated)):'';
    $('nEd').hidden=false;
    grow();
    if(!n.title&&!n.body)$('nTitle').focus();
  }
  async function closeEditor(){
    clearTimeout(saveT);
    const n=cur;cur=null;
    $('nEd').hidden=true;
    if(n&&!n.title.trim()&&!n.body.trim()){removeNote(n,true);}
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
  window.__notes={list:()=>notes,sync:sync};
  route();
})();
