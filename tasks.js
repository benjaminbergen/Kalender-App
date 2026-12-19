// Aufgaben-Kachel: To-do-Liste mit Fälligkeit.
(function(){
  const K='kalender_tasks',D='kalender_tasks_del';
  let T=[],del=[],openId=null,showDone=false,syncing=false;
  try{T=JSON.parse(localStorage.getItem(K)||'[]')}catch(e){}
  try{del=JSON.parse(localStorage.getItem(D)||'[]')}catch(e){}
  function persist(){try{localStorage.setItem(K,JSON.stringify(T));localStorage.setItem(D,JSON.stringify(del));}catch(e){}}
  const now=()=>new Date().toISOString();
  const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const todayIso=()=>iso(new Date());
  const plus=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d);};

  const css=document.createElement('style');
  css.textContent=`
#tasksView{padding-bottom:60px}
.aAdd{display:flex;gap:8px;margin:6px 0 6px}
.aAdd input[type=text]{flex:1;min-width:0}
.aAdd button{border:1px solid var(--line);border-radius:8px;padding:0 14px;font-size:15px}
.aDue{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px}
.aDue button{border:1px solid var(--line);border-radius:999px;padding:5px 11px;font-size:13px;color:var(--muted)}
.aDue button.on{background:var(--accent);color:var(--on);border-color:var(--accent)}
.aDue input{font:inherit;font-size:13px;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:4px 6px}
.aSec{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:18px 0 4px}
.aRow{background:var(--surface);border:1px solid var(--line);border-radius:16px;margin-bottom:8px;padding:0 12px}
.aMain{display:flex;align-items:center;gap:12px;padding:12px 0}
.aChk{flex:none;width:26px;height:26px;border-radius:50%;border:2px solid var(--muted);display:flex;align-items:center;justify-content:center;font-size:15px;color:transparent;padding:0}
.aRow.done .aChk{background:var(--accent);border-color:var(--accent);color:var(--on)}
.aTx{flex:1;min-width:0;text-align:left}
.aT{font-size:16px}
.aRow.done .aT{text-decoration:line-through;color:var(--muted)}
.aD{font-size:12px;color:var(--muted);margin-top:2px}
.aD.over{color:#d6322c}.aD.today{color:var(--accent)}
.aEd{display:flex;flex-wrap:wrap;gap:8px;padding:0 0 12px 38px;align-items:center}
.aEd input[type=text]{flex:1;min-width:140px}
.aEd input[type=date]{font:inherit;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:6px}
.aEd button{color:#d6322c;font-size:14px;padding:6px 8px}
`;
  document.head.appendChild(css);
  const v=document.createElement('div');
  v.id='tasksView';v.hidden=true;
  v.innerHTML=`
<header class="nav"><span style="width:44px"></span><h1>Aufgaben</h1><span style="width:44px"></span></header>
<div class="bar"><button id="aHome" aria-label="Startseite" style="border:1px solid var(--line);border-radius:8px;font-size:14px;flex:none">⌂ Start</button></div>
<form class="aAdd" id="aForm"><input type="text" id="aIn" placeholder="Neue Aufgabe" autocomplete="off"><button type="submit">Hinzufügen</button></form>
<div class="aDue" id="aDue"><button type="button" data-d="">Ohne Datum</button><button type="button" data-d="0">Heute</button><button type="button" data-d="1">Morgen</button><input type="date" id="aDate" aria-label="Fällig am"></div>
<div id="aList"></div>`;
  document.body.insertBefore(v,document.getElementById('scrim'));

  let newDue='';
  function setNewDue(d){
    newDue=d||'';
    document.querySelectorAll('#aDue button').forEach(b=>{
      const val=b.dataset.d===''?'':plus(+b.dataset.d);
      b.classList.toggle('on',val===newDue);
    });
    $('aDate').value=newDue;
  }
  function dueLabel(t){
    if(!t.due)return {txt:'',cls:''};
    const td=todayIso(),d=new Date(t.due+'T12:00:00');
    const w=d.toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'short'});
    if(t.due<td&&!t.done)return {txt:'Überfällig · '+w,cls:'over'};
    if(t.due===td)return {txt:'Heute',cls:'today'};
    if(t.due===plus(1))return {txt:'Morgen',cls:''};
    return {txt:w,cls:''};
  }
  function rowEl(t){
    const r=mk('div','aRow'+(t.done?' done':''));
    const m=mk('div','aMain');
    const c=mk('button','aChk','✓');c.setAttribute('aria-label','Erledigt');
    c.onclick=()=>toggle(t);
    const tx=mk('button','aTx');
    tx.appendChild(mk('div','aT',t.title));
    const dl=dueLabel(t);if(dl.txt)tx.appendChild(mk('div','aD '+dl.cls,dl.txt));
    tx.onclick=()=>{openId=openId===t.id?null:t.id;render();};
    m.appendChild(c);m.appendChild(tx);r.appendChild(m);
    if(openId===t.id){
      const e=mk('div','aEd');
      const i=document.createElement('input');i.type='text';i.value=t.title;
      i.oninput=()=>{t.title=i.value;t.dirty=true;persist();syncSoon();};
      i.onchange=()=>{if(!t.title.trim()){t.title='Aufgabe';}render();};
      const d=document.createElement('input');d.type='date';d.value=t.due||'';
      d.onchange=()=>{t.due=d.value||null;t.dirty=true;persist();syncSoon();render();};
      const x=mk('button',null,'Löschen');x.onclick=()=>{T=T.filter(y=>y!==t);del.push(t.id);openId=null;persist();render();syncSoon();};
      e.appendChild(i);e.appendChild(d);e.appendChild(x);r.appendChild(e);
    }
    return r;
  }
  function render(){
    const box=$('aList');box.innerHTML='';
    const open=T.filter(t=>!t.done).sort((a,b)=>{
      if(a.due&&b.due)return a.due.localeCompare(b.due)||String(a.created).localeCompare(String(b.created));
      if(a.due)return -1;if(b.due)return 1;
      return String(a.created).localeCompare(String(b.created));
    });
    if(!open.length)box.appendChild(mk('div','empty','Keine offenen Aufgaben.'));
    open.forEach(t=>box.appendChild(rowEl(t)));
    const done=T.filter(t=>t.done).sort((a,b)=>String(b.doneAt).localeCompare(String(a.doneAt)));
    if(done.length){
      const h=mk('button','aSec',(showDone?'▾ ':'▸ ')+'Erledigt ('+done.length+')');
      h.style.cssText='display:block;background:none;text-align:left';
      h.onclick=()=>{showDone=!showDone;render();};
      box.appendChild(h);
      if(showDone){done.slice(0,30).forEach(t=>box.appendChild(rowEl(t)));
        const cl=mk('button',null,'Erledigte löschen');cl.style.cssText='color:#d6322c;font-size:14px;padding:10px 0';
        cl.onclick=()=>{if(!confirm('Alle erledigten Aufgaben löschen?'))return;done.forEach(t=>del.push(t.id));T=T.filter(t=>!t.done);persist();render();syncSoon();};
        box.appendChild(cl);}
    }
  }
  function toggle(t){t.done=!t.done;t.doneAt=t.done?now():null;t.dirty=true;persist();render();syncSoon();}

  let st=null;function syncSoon(){clearTimeout(st);st=setTimeout(sync,700);}
  const toRow=t=>({id:t.id,title:t.title,due:t.due||null,done:!!t.done,done_at:t.doneAt||null,created_at:t.created});
  async function sync(){
    if(!sess||syncing)return;
    syncing=true;
    try{
      for(const id of del.slice()){await rest('DELETE','?id=eq.'+id,null,{Prefer:'return=minimal'},'tasks');del=del.filter(x=>x!==id);persist();}
      const dirty=T.filter(t=>t.dirty);
      if(dirty.length)await rest('POST','?on_conflict=id',dirty.map(toRow),{Prefer:'resolution=merge-duplicates,return=minimal'},'tasks');
      dirty.forEach(t=>t.dirty=false);
      const rem=await rest('GET','?select=*&order=created_at.asc',null,null,'tasks')||[];
      if(!T.some(t=>t.dirty)&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('.aEd'))){
        T=rem.map(r=>({id:r.id,title:r.title,due:r.due||null,done:!!r.done,doneAt:r.done_at||null,created:r.created_at,dirty:false}));
      }
      persist();if(!v.hidden)render();
    }catch(e){}
    syncing=false;
  }

  $('aHome').onclick=()=>{location.hash='';};
  document.querySelectorAll('#aDue button').forEach(b=>b.onclick=()=>setNewDue(b.dataset.d===''?'':plus(+b.dataset.d)));
  $('aDate').onchange=()=>setNewDue($('aDate').value);
  $('aForm').onsubmit=e=>{
    e.preventDefault();
    const title=$('aIn').value.trim();if(!title)return;
    T.push({id:uid(),title:title,due:newDue||null,done:false,doneAt:null,created:now(),dirty:true});
    $('aIn').value='';persist();render();syncSoon();
  };
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!v.hidden)sync();});
  window.addEventListener('kalender-logout',()=>{T=[];del=[];persist();if(!v.hidden)render();});

  MODULES.push({
    id:'aufgaben',name:'Aufgaben',view:'tasksView',
    svg:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.3l2.5 2.5 4.5-5"/></svg>',
    open:()=>{setNewDue(newDue);render();sync();}
  });
  route();
})();
