// Suchleiste oben auf der Startseite: durchsucht Termine, Notizen, Aufgaben, Fächer und Watchlist.
(function(){
  const hv=document.getElementById('homeView');
  if(!hv)return;
  const css=document.createElement('style');
  css.textContent=`
.homeSearch{position:absolute;top:calc(12px + env(safe-area-inset-top,0px));left:58px;right:0;z-index:6}
.srBar{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:999px;padding:0 14px;height:42px;background:rgba(255,255,255,.13);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);border-color:rgba(255,255,255,.25)}
.srBar svg{width:19px;height:19px;flex:none;fill:none;stroke:rgba(255,255,255,.75);stroke-width:1.9;stroke-linecap:round}
.srBar input{flex:1;min-width:0;border:none;background:transparent;color:var(--fg);font:inherit;font-size:16px;outline:none;padding:0}
#srRes{margin-top:8px;max-height:min(62vh,520px);overflow-y:auto;background:rgba(18,14,10,.72);-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px);border:1px solid rgba(255,255,255,.2);border-radius:14px;padding:6px 14px 10px;box-shadow:0 10px 34px rgba(0,0,0,.16)}
#srRes[hidden]{display:none}
.srH{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:12px 0 2px}
.srI{display:block;width:100%;text-align:left;padding:9px 0;border-bottom:1px solid var(--line);border-radius:0}
.srI:last-child{border-bottom:none}
.srT{font-size:15px}.srS{font-size:12px;color:var(--muted);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.srE{color:var(--muted);font-size:14px;padding:12px 0}
`;
  document.head.appendChild(css);
  const w=document.createElement('div');w.className='homeSearch';
  w.innerHTML='<div class="srBar"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/></svg><input id="srIn" type="search" placeholder="Suchen" autocomplete="off" autocorrect="off" autocapitalize="none" enterkeyhint="search" aria-label="Suchen"></div><div id="srRes" hidden></div>';
  hv.appendChild(w);
  const inp=w.querySelector('#srIn'),res=w.querySelector('#srRes');
  const ls=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d;}catch(e){return d;}};
  const has=(q,...xs)=>xs.some(x=>x&&String(x).toLowerCase().includes(q));
  const dstr=d=>d.toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'short',year:'numeric'});

  function go(hash,fn){location.hash=hash;if(fn)setTimeout(fn,80);close();}
  function close(){res.hidden=true;inp.value='';inp.blur();}
  function group(title,rows){
    if(!rows.length)return;
    res.appendChild(mk('div','srH',title));
    rows.slice(0,5).forEach(r=>{
      const b=mk('button','srI');
      b.appendChild(mk('div','srT',r.t));
      if(r.s)b.appendChild(mk('div','srS',r.s));
      b.onclick=r.go;res.appendChild(b);
    });
  }
  function search(){
    const q=inp.value.trim().toLowerCase();
    res.innerHTML='';
    if(!q){res.hidden=true;return;}
    res.hidden=false;
    // Termine
    const ev=[];
    try{
      items.forEach(it=>{
        if(!has(q,it.t,it.loc))return;
        const d=toDate(it.s);
        ev.push({d:d,t:it.t,s:dstr(d)+(it.time?' · '+it.time+(it.timeEnd?'–'+it.timeEnd:''):'')+(it.loc?' · '+it.loc:''),go:()=>{
          if(d.getFullYear()===2026&&d.getMonth()===11){mi=0;sel=d;}
          else if(d.getFullYear()===2027){mi=d.getMonth()+1;sel=d;}
          go('#kalender');
        }});
      });
      Object.keys(BASE).forEach(k=>{
        BASE[k].forEach(x=>{
          if(!has(q,x.t))return;
          const p=k.split('-').map(Number),d=new Date(p[0],p[1]-1,p[2]);
          ev.push({d:d,t:x.t,s:dstr(d)+(x.h?' · Feiertag':''),go:()=>{
            if(d.getFullYear()===2026&&d.getMonth()===11){mi=0;sel=d;}else if(d.getFullYear()===2027){mi=d.getMonth()+1;sel=d;}
            go('#kalender');}});
        });
      });
    }catch(e){}
    ev.sort((a,b)=>a.d-b.d);
    // künftige zuerst
    const now=new Date();now.setHours(0,0,0,0);
    const fut=ev.filter(x=>x.d>=now),past=ev.filter(x=>x.d<now).reverse();
    group('Termine',fut.concat(past));
    // Notizen
    const nl=(window.__notes&&window.__notes.list())||ls('kalender_notes',[]);
    group('Notizen',nl.filter(n=>has(q,n.title,n.body)).map(n=>({t:n.title||(n.body||'').split('\n')[0]||'Ohne Titel',s:(n.body||'').replace(/\s+/g,' ').slice(0,80),
      go:()=>go('#notizen',()=>{if(window.__notes&&window.__notes.open)window.__notes.open(n.id);})})));
    // Aufgaben
    group('Aufgaben',ls('kalender_tasks',[]).filter(t=>has(q,t.title)).map(t=>({t:t.title,s:(t.done?'Erledigt':'Offen')+(t.due?' · fällig '+dstr(new Date(t.due+'T12:00:00')):''),go:()=>go('#aufgaben')})));
    // Fächer
    group('Noten',(ls('kalender_noten',{}).s||[]).filter(s=>has(q,s.name)).map(s=>({t:s.name,s:'Fach',go:()=>go('#noten')})));
    // Watchlist
    group('Trading',ls('kalender_watch',[]).filter(x=>has(q,x.symbol,x.name)).map(x=>({t:x.symbol,s:x.name||'',go:()=>go('#trading')})));
    if(!res.children.length)res.appendChild(mk('div','srE','Nichts gefunden.'));
  }
  inp.addEventListener('input',search);
  inp.addEventListener('focus',()=>{if(inp.value.trim())search();});
  inp.addEventListener('keydown',e=>{if(e.key==='Escape'){close();}});
  document.addEventListener('click',e=>{if(!res.hidden&&!w.contains(e.target))res.hidden=true;});
})();
