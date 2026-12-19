// Noten-Kachel: Oberstufen-Punkte (0–15) je Halbjahr und Fach, Klausuren und sonstige Leistungen getrennt gewichtet.
(function(){
  const K='kalender_noten',D='kalender_noten_del',HK='kalender_noten_hj';
  let S=[],G=[],del={s:[],g:[]},hj=1,cur=null,kind='k',syncing=false;
  try{const o=JSON.parse(localStorage.getItem(K)||'{}');S=o.s||[];G=o.g||[];}catch(e){}
  try{del=Object.assign({s:[],g:[]},JSON.parse(localStorage.getItem(D)||'{}'));}catch(e){}
  try{hj=Math.min(4,Math.max(1,parseInt(localStorage.getItem(HK))||1));}catch(e){}
  function persist(){try{localStorage.setItem(K,JSON.stringify({s:S,g:G}));localStorage.setItem(D,JSON.stringify(del));localStorage.setItem(HK,String(hj));}catch(e){}}
  const now=()=>new Date().toISOString();

  const css=document.createElement('style');
  css.textContent=`
#gradesView{padding-bottom:40px}
.gHj{display:flex;gap:6px;margin:6px 0 4px}
.gHj button{flex:1;border:1px solid var(--line);border-radius:10px;padding:9px 0;font-size:14px}
.gHj button.on{background:var(--accent);color:var(--on);border-color:var(--accent)}
.gTop{text-align:center;padding:18px 0 10px}
.gBig{width:104px;height:104px;border-radius:50%;margin:0 auto;display:flex;align-items:center;justify-content:center;color:#fff;font-size:34px;font-weight:600;box-shadow:0 6px 24px rgba(0,0,0,.18)}
.gBig.none{background:var(--line);color:var(--muted);box-shadow:none}
.gTtl{margin-top:12px;font-size:20px;font-weight:600;letter-spacing:.04em}
.gSub{font-size:13px;color:var(--muted);margin-top:2px}
.gRow{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:14px 0;border-bottom:1px solid var(--line);border-radius:0}
.gIc{flex:none;width:30px;text-align:center;font-size:22px}
.gMid{flex:1;min-width:0}
.gNm{font-size:17px;font-weight:500}
.gCh{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;min-height:22px}
.gCh .c{min-width:24px;height:24px;line-height:24px;text-align:center;font-size:14px;font-weight:600;border-radius:6px;padding:0 4px}
.gCh .c.k{color:#fff}
.gCh .c.m{background:transparent}
.gAv{flex:none;width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:600;font-size:16px}
.gAv.none{background:var(--line);color:var(--muted)}
#gAddS{margin:8px 0;padding:12px;border:1px solid var(--line);border-radius:12px}
#gAddS[hidden]{display:none}
#gAddS form{display:flex;gap:8px}
#gAddS input{flex:1;min-width:0}
#gAddS button[type=submit]{border:1px solid var(--line);border-radius:8px;padding:0 14px}
.gSug{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.gSug button{border:1px solid var(--line);border-radius:999px;padding:5px 11px;font-size:13px;color:var(--muted)}
#gDet{position:fixed;inset:0;background:var(--bg);z-index:12;overflow-y:auto}
#gDet[hidden]{display:none}
.gDi{max-width:560px;margin:0 auto;padding:calc(12px + env(safe-area-inset-top,0px)) 16px 60px}
.gDbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}
.gDbar button{font-size:15px}
#gName{border:none;background:transparent;color:var(--fg);font:inherit;font-size:26px;font-weight:600;padding:8px 0;outline:none;width:100%}
.gKind{display:flex;gap:8px;margin:14px 0 10px}
.gKind button{flex:1;border:1px solid var(--line);border-radius:10px;padding:10px 0;font-size:14px}
.gKind button.on{background:var(--accent);color:var(--on);border-color:var(--accent)}
.gPts{display:grid;grid-template-columns:repeat(8,1fr);gap:6px}
.gPts button{height:44px;border-radius:10px;color:#fff;font-weight:600;font-size:16px}
.gHint{font-size:12px;color:var(--muted);margin:8px 0 4px}
.gLi{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--line);font-size:15px}
.gLi .k{flex:1;color:var(--muted)}
.gLi .x{color:var(--muted);font-size:20px;padding:2px 8px}
.gSet{display:flex;justify-content:space-between;align-items:center;margin-top:18px;font-size:15px}
.gSet select{font:inherit;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:6px 8px}
#gDelS{margin-top:22px;color:#d6322c;font-size:15px}
`;
  document.head.appendChild(css);

  const v=document.createElement('div');
  v.id='gradesView';v.hidden=true;
  v.innerHTML=`
<header class="nav"><span style="width:44px"></span><h1>Noten</h1><button id="gPlus" aria-label="Fach hinzufügen" style="width:44px;font-size:26px">+</button></header>
<div class="bar"><button id="gHome" aria-label="Startseite" style="border:1px solid var(--line);border-radius:8px;font-size:14px;flex:none">⌂ Start</button></div>
<div id="gAddS" hidden><form id="gAddF"><input id="gAddI" placeholder="Fach, z. B. Mathe" autocomplete="off"><button type="submit">Hinzufügen</button></form><div class="gSug" id="gSug"></div></div>
<div class="gHj" id="gHj"></div>
<div class="gTop"><div class="gBig none" id="gBig">–</div><div class="gTtl" id="gTtl"></div><div class="gSub" id="gSub"></div></div>
<div id="gList"></div>
<div id="gDet" hidden><div class="gDi">
  <div class="gDbar"><button id="gBack">‹ Noten</button><span id="gDhj" style="color:var(--muted);font-size:14px"></span></div>
  <input id="gName" autocomplete="off">
  <div style="display:flex;align-items:center;gap:12px;margin-top:2px"><div class="gAv none" id="gDav">–</div><div class="gSub" id="gDsub"></div></div>
  <div class="gKind"><button id="gKk" class="on">Klausur / Kursarbeit</button><button id="gKm">Sonstige Leistungen</button></div>
  <div class="gPts" id="gPts"></div>
  <div class="gHint">Tippe auf die erreichten Punkte, um eine Note einzutragen.</div>
  <div id="gLi"></div>
  <div class="gSet"><span>Anteil Klausuren an der Fachnote</span><select id="gShare"></select></div>
  <button id="gDelS">Fach löschen</button>
</div></div>`;
  document.body.insertBefore(v,document.getElementById('scrim'));

  const ICONS=[['sport','🏋️'],['sozial','👥'],['erd','🌍'],['geo','🌍'],['reli','✝️'],['ethik','⚖️'],['math','📐'],['bio','🧬'],['chem','⚗️'],['phys','⚛️'],['info','💻'],['deutsch','📖'],['engl','🇬🇧'],['franz','🇫🇷'],['latein','🏛️'],['spanisch','🇪🇸'],['gesch','🏰'],['kunst','🎨'],['musik','🎵'],['politik','🗳️'],['wirtschaft','💶']];
  function icon(n){const l=n.toLowerCase();for(const [k,i] of ICONS)if(l.includes(k))return i;return '📘';}
  const f1=n=>n.toFixed(1).replace('.',',');
  const col=p=>'hsl('+Math.round(Math.max(0,Math.min(15,p))/15*118)+' 62% 40%)';
  const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
  function subjAvg(s){
    const gs=G.filter(g=>g.sid===s.id&&g.hj===hj);
    const k=mean(gs.filter(g=>g.kind==='k').map(g=>g.pts)),m=mean(gs.filter(g=>g.kind==='m').map(g=>g.pts));
    if(k==null&&m==null)return null;
    if(k==null)return m;if(m==null)return k;
    const w=s.share/100;return k*w+m*(1-w);
  }
  const gradeOf=p=>f1(Math.max(1,Math.min(6,(17-p)/3)));
  function sorted(){
    // Beste Fachnote zuerst, Fächer ohne Noten am Ende
    return S.slice().sort((a,b)=>{
      const x=subjAvg(a),y=subjAvg(b);
      if(x==null&&y==null)return (a.pos-b.pos)||a.name.localeCompare(b.name,'de');
      if(x==null)return 1;if(y==null)return -1;
      return (y-x)||a.name.localeCompare(b.name,'de');
    });
  }

  function render(){
    const hb=$('gHj');hb.innerHTML='';
    for(let i=1;i<=4;i++){const b=mk('button',i===hj?'on':'',i+'. HJ');b.onclick=()=>{hj=i;persist();render();if(cur)renderDet();};hb.appendChild(b);}
    const avgs=S.map(subjAvg).filter(x=>x!=null);
    const tot=mean(avgs),big=$('gBig');
    if(tot==null){big.className='gBig none';big.style.background='';big.textContent='–';$('gSub').textContent='Noch keine Noten';}
    else{big.className='gBig';big.style.background=col(tot);big.textContent=f1(tot);$('gSub').textContent='Entspricht etwa der Note '+gradeOf(tot);}
    $('gTtl').textContent=hj+'. Halbjahr';
    const box=$('gList');box.innerHTML='';
    if(!S.length){box.appendChild(mk('div','empty','Noch keine Fächer. Tippe oben auf +.'));return;}
    sorted().forEach(s=>{
      const row=mk('button','gRow');
      row.appendChild(mk('div','gIc',icon(s.name)));
      const mid=mk('div','gMid');mid.appendChild(mk('div','gNm',s.name));
      const ch=mk('div','gCh');
      G.filter(g=>g.sid===s.id&&g.hj===hj).sort((a,b)=>String(a.t).localeCompare(String(b.t))).forEach(g=>{
        const c=mk('span','c '+g.kind,String(g.pts));
        if(g.kind==='k')c.style.background=col(g.pts);else c.style.color=col(g.pts);
        ch.appendChild(c);
      });
      mid.appendChild(ch);row.appendChild(mid);
      const a=subjAvg(s),av=mk('div','gAv'+(a==null?' none':''),a==null?'–':f1(a));
      if(a!=null)av.style.background=col(a);
      row.appendChild(av);
      row.onclick=()=>openDet(s.id);
      box.appendChild(row);
    });
  }
  function openDet(id){cur=id;$('gDet').hidden=false;$('gDet').scrollTop=0;renderDet();}
  function renderDet(){
    const s=S.find(x=>x.id===cur);if(!s){$('gDet').hidden=true;cur=null;return;}
    if(document.activeElement!==$('gName'))$('gName').value=s.name;
    $('gDhj').textContent=hj+'. Halbjahr';
    const a=subjAvg(s),av=$('gDav');
    av.className='gAv'+(a==null?' none':'');av.style.background=a==null?'':col(a);av.textContent=a==null?'–':f1(a);
    $('gDsub').textContent=a==null?'Noch keine Noten':'Fachnote ≈ '+gradeOf(a);
    $('gKk').classList.toggle('on',kind==='k');$('gKm').classList.toggle('on',kind==='m');
    const li=$('gLi');li.innerHTML='';
    G.filter(g=>g.sid===s.id&&g.hj===hj).sort((a,b)=>String(a.t).localeCompare(String(b.t))).forEach(g=>{
      const r=mk('div','gLi');
      const c=mk('span','gCh');const chip=mk('span','c '+g.kind,String(g.pts));chip.style.cssText='min-width:30px;height:28px;line-height:28px;text-align:center;font-weight:600;border-radius:6px;display:inline-block;'+(g.kind==='k'?'background:'+col(g.pts)+';color:#fff':'color:'+col(g.pts));
      r.appendChild(chip);
      r.appendChild(mk('span','k',(g.kind==='k'?'Klausur / Kursarbeit':'Sonstige Leistungen')+' · '+new Date(g.t).toLocaleDateString('de-DE',{day:'numeric',month:'short'})));
      const x=mk('button','x','×');x.setAttribute('aria-label','Note löschen');x.onclick=()=>delGrade(g);
      r.appendChild(x);li.appendChild(r);
    });
    $('gShare').value=String(s.share);
  }
  // Punkte-Raster 0–15
  for(let p=0;p<=15;p++){const b=mk('button',null,String(p));b.style.background=col(p);b.onclick=()=>addGrade(p);$('gPts').appendChild(b);}
  [0,10,20,25,30,33,40,50,60,67,70,75,80,90,100].forEach(p=>{const o=document.createElement('option');o.value=String(p);o.textContent=p+' %';$('gShare').appendChild(o);});

  function addGrade(p){
    const s=S.find(x=>x.id===cur);if(!s)return;
    G.push({id:uid(),sid:s.id,hj:hj,kind:kind,pts:p,t:now(),dirty:true});
    persist();renderDet();render();syncSoon();
  }
  function delGrade(g){
    G=G.filter(x=>x!==g);
    del.g.push(g.id);
    persist();renderDet();render();syncSoon();
  }
  function addSubject(name){
    name=String(name||'').trim();if(!name)return;
    if(S.some(s=>s.name.toLowerCase()===name.toLowerCase())){toast('Fach gibt es schon.');return;}
    S.push({id:uid(),name:name,share:50,pos:S.length,created:now(),dirty:true});
    persist();render();renderSug();syncSoon();
  }
  function renderSug(){
    const box=$('gSug');box.innerHTML='';
    ['Deutsch','Mathe','Englisch','Biologie','Chemie','Physik','Geschichte','Erdkunde','Sozialkunde','Religion','Kunst','Sport','Informatik','Französisch']
      .filter(n=>!S.some(s=>s.name.toLowerCase()===n.toLowerCase()))
      .forEach(n=>{const b=mk('button',null,'+ '+n);b.onclick=()=>addSubject(n);box.appendChild(b);});
  }

  // ---- Sync ----
  let st=null;function syncSoon(){clearTimeout(st);st=setTimeout(sync,800);}
  const sRow=s=>({id:s.id,name:s.name,share:s.share,position:s.pos});
  const gRow=g=>({id:g.id,subject_id:g.sid,hj:g.hj,kind:g.kind,points:g.pts,created_at:g.t});
  async function sync(){
    if(!sess||syncing)return;
    syncing=true;
    try{
      for(const id of del.g.slice()){await rest('DELETE','?id=eq.'+id,null,{Prefer:'return=minimal'},'grades');del.g=del.g.filter(x=>x!==id);persist();}
      for(const id of del.s.slice()){await rest('DELETE','?id=eq.'+id,null,{Prefer:'return=minimal'},'subjects');del.s=del.s.filter(x=>x!==id);persist();}
      const ds=S.filter(x=>x.dirty);
      if(ds.length)await rest('POST','?on_conflict=id',ds.map(sRow),{Prefer:'resolution=merge-duplicates,return=minimal'},'subjects');
      ds.forEach(x=>x.dirty=false);
      const dg=G.filter(x=>x.dirty);
      if(dg.length)await rest('POST','?on_conflict=id',dg.map(gRow),{Prefer:'resolution=merge-duplicates,return=minimal'},'grades');
      dg.forEach(x=>x.dirty=false);
      const rs=await rest('GET','?select=*&order=position.asc,created_at.asc',null,null,'subjects')||[];
      const rg=await rest('GET','?select=*&order=created_at.asc',null,null,'grades')||[];
      if(!S.some(x=>x.dirty)&&!G.some(x=>x.dirty)){
        S=rs.map(r=>({id:r.id,name:r.name,share:r.share,pos:r.position,created:r.created_at,dirty:false}));
        G=rg.map(r=>({id:r.id,sid:r.subject_id,hj:r.hj,kind:r.kind,pts:r.points,t:r.created_at,dirty:false}));
      }
      persist();
      if(!v.hidden){render();if(cur)renderDet();renderSug();}
    }catch(e){}
    syncing=false;
  }

  // ---- Bedienung ----
  $('gHome').onclick=()=>{location.hash='';};
  $('gPlus').onclick=()=>{const p=$('gAddS');p.hidden=!p.hidden;if(!p.hidden){renderSug();$('gAddI').focus();}};
  $('gAddF').onsubmit=e=>{e.preventDefault();addSubject($('gAddI').value);$('gAddI').value='';};
  $('gBack').onclick=()=>{cur=null;$('gDet').hidden=true;render();};
  $('gKk').onclick=()=>{kind='k';renderDet();};
  $('gKm').onclick=()=>{kind='m';renderDet();};
  $('gName').oninput=()=>{const s=S.find(x=>x.id===cur);if(!s)return;s.name=$('gName').value;s.dirty=true;persist();syncSoon();};
  $('gShare').onchange=()=>{const s=S.find(x=>x.id===cur);if(!s)return;s.share=parseInt($('gShare').value)||50;s.dirty=true;persist();renderDet();render();syncSoon();};
  $('gDelS').onclick=()=>{
    const s=S.find(x=>x.id===cur);if(!s)return;
    if(!confirm('Fach „'+s.name+'“ mit allen Noten löschen?'))return;
    S=S.filter(x=>x!==s);G=G.filter(g=>g.sid!==s.id);del.s.push(s.id);persist();
    cur=null;$('gDet').hidden=true;render();syncSoon();
  };
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!v.hidden)sync();});
  window.addEventListener('kalender-logout',()=>{S=[];G=[];del={s:[],g:[]};cur=null;persist();if(!v.hidden)render();});

  MODULES.push({
    id:'noten',name:'Noten',view:'gradesView',
    svg:'<svg viewBox="0 0 24 24"><path d="M4 19V5M4 19h16"/><path d="M8 15v-4M12 15V8M16 15v-6"/></svg>',
    open:()=>{render();renderSug();sync();}
  });
  route();
})();
