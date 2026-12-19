// Bibel-Kachel: Lutherbibel 1912 (gemeinfrei), Kapitel lesen, letzte Stelle merken. Text über die Supabase-Funktion "bibel".
(function(){
  const POS='kalender_bibel_pos';
  // [Name, Kapitelzahl]; Index+1 ist die Buchnummer, die die Funktion erwartet.
  const BOOKS=[['1. Mose',50],['2. Mose',40],['3. Mose',27],['4. Mose',36],['5. Mose',34],['Josua',24],['Richter',21],['Rut',4],['1. Samuel',31],['2. Samuel',24],['1. Könige',22],['2. Könige',25],['1. Chronik',29],['2. Chronik',36],['Esra',10],['Nehemia',13],['Ester',10],['Hiob',42],['Psalm',150],['Sprüche',31],['Prediger',12],['Hoheslied',8],['Jesaja',66],['Jeremia',52],['Klagelieder',5],['Hesekiel',48],['Daniel',12],['Hosea',14],['Joel',3],['Amos',9],['Obadja',1],['Jona',4],['Micha',7],['Nahum',3],['Habakuk',3],['Zefanja',3],['Haggai',2],['Sacharja',14],['Maleachi',3],['Matthäus',28],['Markus',16],['Lukas',24],['Johannes',21],['Apostelgeschichte',28],['Römer',16],['1. Korinther',16],['2. Korinther',13],['Galater',6],['Epheser',6],['Philipper',4],['Kolosser',4],['1. Thessalonicher',5],['2. Thessalonicher',3],['1. Timotheus',6],['2. Timotheus',4],['Titus',3],['Philemon',1],['Hebräer',13],['Jakobus',5],['1. Petrus',5],['2. Petrus',3],['1. Johannes',5],['2. Johannes',1],['3. Johannes',1],['Judas',1],['Offenbarung',22]];
  const COL={y:'rgba(255,210,80,.38)',g:'rgba(123,216,143,.38)',b:'rgba(106,183,255,.38)',p:'rgba(255,143,177,.38)'};
  let marks={},selV=0;
  let mode='books',bi=0,ch=1,verses=[],nums=[],hl=0,lastQ='';
  const pos=()=>{try{return JSON.parse(localStorage.getItem(POS)||'null')}catch(e){return null}};

  const css=document.createElement('style');
  css.textContent=`
#bibelView{padding-bottom:50px}
.bbH{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:18px 0 4px}
.bbRow{display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid var(--line);font-size:16px;width:100%;text-align:left}
.bbRow span{color:var(--muted);font-size:13px}
.bbGrid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:10px}
.bbGrid button{border:1px solid var(--line);border-radius:8px;padding:10px 0;font-size:15px}
.bbDay{border:1px solid var(--line);border-radius:14px;padding:14px;margin:10px 0}
.bbDay .r{font-size:12px;color:var(--muted);margin-bottom:6px}
.bbDay .t{font-size:16px;line-height:1.5}
.bbCont{display:block;width:100%;border-radius:999px;padding:11px;background:var(--accent);color:var(--on);font-weight:600;font-size:15px;margin:10px 0}
.bbVs{font-size:17px;line-height:1.7;margin-top:10px}
.bbVs sup{font-size:11px;color:var(--muted);margin-right:3px}
.bbNav{display:flex;gap:8px;margin-top:18px}
.bbNav button{flex:1;border:1px solid var(--line);border-radius:8px;padding:10px;font-size:15px}
.bbSearch{width:100%;border:1px solid var(--line);border-radius:999px;padding:11px 16px;font-size:16px;background:transparent;color:var(--fg);margin:6px 0}
.bbHitRow{display:block;width:100%;text-align:left;padding:12px 0;border-bottom:1px solid var(--line)}
.bbHitRow .r{font-size:12px;color:var(--muted);margin-bottom:3px}
.bbHitRow .t{font-size:15px;line-height:1.45}
.bbHitRow mark{background:rgba(255,210,80,.35);color:inherit;border-radius:3px}
.bbVs span.bbV{cursor:pointer;border-radius:4px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.bbVs span.sel{outline:2px solid var(--fg);outline-offset:1px}
.bbMy{margin-top:14px}
.bbBar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:40;display:flex;gap:12px;align-items:center;padding:10px 16px;border-radius:999px;background:var(--bg);border:1px solid var(--line);box-shadow:0 8px 28px rgba(0,0,0,.35)}
.bbBar[hidden]{display:none}
.bbBar button{width:34px;height:34px;border-radius:50%;border:2px solid rgba(127,127,127,.5);font-size:16px;line-height:1}
.bbBar button.y{background:#ffd250}.bbBar button.g{background:#7bd88f}.bbBar button.b{background:#6ab7ff}.bbBar button.p{background:#ff8fb1}
.bbBar button.x{background:transparent}
.bbChips{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.bbChips button{border:1px solid var(--line);border-radius:999px;padding:8px 14px;font-size:14px}
.bbFoot{font-size:12px;color:var(--muted);margin-top:16px;line-height:1.5}
`;
  document.head.appendChild(css);
  const v=document.createElement('div');
  v.id='bibelView';v.hidden=true;
  v.innerHTML=`
<header class="nav"><button id="bbBack" aria-label="Zurück" style="width:44px;font-size:22px">‹</button><h1 id="bbTitle">Bibel</h1><span style="width:44px"></span></header>
<div class="bar"><button id="bbHome" aria-label="Startseite" style="border:1px solid var(--line);border-radius:8px;font-size:14px;flex:none">⌂ Start</button><span id="bbStat" style="font-size:12px;color:var(--muted);align-self:center"></span></div>
<div id="bbBody"></div>
<div class="bbBar" id="bbBar" hidden><button class="y" data-c="y" aria-label="Gelb"></button><button class="g" data-c="g" aria-label="Grün"></button><button class="b" data-c="b" aria-label="Blau"></button><button class="p" data-c="p" aria-label="Rosa"></button><button class="x" data-c="" aria-label="Markierung entfernen">✕</button></div>
<div class="bbFoot">Lutherbibel 1912 (gemeinfrei).</div>`;
  document.body.insertBefore(v,document.getElementById('scrim'));

  function stat(t){$('bbStat').textContent=t||'';}
  async function api(q){
    const tok=await freshToken();
    const r=await fetch(SB_URL+'/functions/v1/bibel?'+q,{headers:{'apikey':SB_KEY,'Authorization':'Bearer '+tok}});
    if(!r.ok)throw new Error('http '+r.status);
    return r.json();
  }
  async function db(q){
    const tok=await freshToken();
    const r=await fetch(SB_URL+'/rest/v1/bible_verses?'+q,{headers:{'apikey':SB_KEY,'Authorization':'Bearer '+tok}});
    if(!r.ok)throw new Error('http '+r.status);
    return r.json();
  }
  async function dbw(method,q,body){
    const tok=await freshToken();
    const r=await fetch(SB_URL+'/rest/v1/'+q,{method,headers:{'apikey':SB_KEY,'Authorization':'Bearer '+tok,'Content-Type':'application/json','Prefer':'return=minimal'},body:body?JSON.stringify(body):undefined});
    if(!r.ok)throw new Error('http '+r.status);
  }
  async function dbm(q){
    const tok=await freshToken();
    const r=await fetch(SB_URL+'/rest/v1/'+q,{headers:{'apikey':SB_KEY,'Authorization':'Bearer '+tok}});
    if(!r.ok)throw new Error('http '+r.status);
    return r.json();
  }
  // Themen: von Hand zusammengestellte Stellen [Buch, Kapitel, von Vers, bis Vers] (Buchnummern wie in BOOKS, 1-66).
  const TOPICS=[
    {n:'Dreiengelsbotschaft',k:['drei engel','engelsbotschaft','drei engelsbotschaft','3 engel','offenbarung 14'],r:[[66,14,6,12],[66,18,1,5]]},
    {n:'Engel',k:['engel'],r:[[19,91,11,12],[58,1,13,14],[42,2,8,14],[40,18,10,10],[66,14,6,7]]},
    {n:'Dreieinigkeit',k:['dreifaltigkeit','gottheit','drei einigkeit','vater sohn heiliger geist'],r:[[40,28,19,19],[47,13,13,13],[40,3,16,17],[43,14,16,17],[49,4,4,6],[60,1,2,2]]},
    {n:'Schöpfung',k:['schoepfung','anfang','erschaffen'],r:[[1,1,1,5],[1,2,1,3],[19,33,6,9],[43,1,1,3]]},
    {n:'Sabbat',k:['ruhetag','feiertag'],r:[[1,2,2,3],[2,20,8,11],[41,2,27,28],[58,4,9,10]]},
    {n:'Zehn Gebote',k:['gebote','10 gebote'],r:[[2,20,1,17]]},
    {n:'Wiederkunft Jesu',k:['zweites kommen','wiederkunft','jesus kommt','kommen christi'],r:[[44,1,9,11],[52,4,16,17],[43,14,1,3],[66,1,7,7],[56,2,13,13],[40,24,30,31]]},
    {n:'Auferstehung',k:['auferstehen','tod'],r:[[46,15,20,22],[43,11,25,26],[40,28,5,6],[52,4,13,14]]},
    {n:'Gnade',k:['rechtfertigung','erloesung','erlösung'],r:[[49,2,8,9],[45,3,23,24],[45,5,1,1],[56,2,11,11]]},
    {n:'Vergebung',k:['verzeihen','sünde','suende','schuld'],r:[[62,1,9,9],[19,103,8,12],[49,4,32,32],[40,6,14,15]]},
    {n:'Gebet',k:['beten'],r:[[40,6,9,13],[50,4,6,7],[52,5,17,17],[59,5,16,16]]},
    {n:'Liebe',k:['naechstenliebe','nächstenliebe'],r:[[46,13,1,13],[43,3,16,16],[62,4,7,8],[62,4,16,16],[45,8,38,39]]},
    {n:'Hoffnung',k:['zuversicht'],r:[[45,15,13,13],[24,29,11,11],[58,6,19,19],[45,8,24,25]]},
    {n:'Glaube',k:['glauben','vertrauen'],r:[[58,11,1,1],[45,10,17,17],[49,2,8,8],[59,2,17,17]]},
    {n:'Frieden',k:['ruhe'],r:[[43,14,27,27],[50,4,7,7],[43,16,33,33]]},
    {n:'Trost',k:['angst','sorgen','furcht'],r:[[19,23,1,6],[23,41,10,10],[40,11,28,30],[19,46,2,3]]},
    {n:'Taufe',k:['taufen'],r:[[40,28,19,19],[45,6,3,4],[41,16,16,16],[44,2,38,38]]},
    {n:'Heiliger Geist',k:['geist'],r:[[43,14,26,26],[44,2,1,4],[48,5,22,23]]}
  ];
  const norm=t=>t.toLowerCase().replace(/[^a-zäöüß0-9]/g,'');
  function topicHits(q){
    const n=norm(q);if(n.length<3)return [];
    return TOPICS.filter(t=>[t.n,...t.k].some(x=>{const m=norm(x);return m.includes(n)||(n.length>=5&&n.includes(m)&&m.length>=5);}));
  }
  async function openTopic(t){
    mode='topic';$('bbTitle').textContent=t.n;stat('Lade …');bar(false);
    const box=$('bbBody');box.innerHTML='';
    try{
      if(!sess){stat('Zum Lesen bitte anmelden (Menü).');return;}
      const or=t.r.map(x=>'and(book.eq.'+x[0]+',chapter.eq.'+x[1]+',verse.gte.'+x[2]+',verse.lte.'+x[3]+')').join(',');
      const rows=await db('select=book,chapter,verse,text&or=('+or+')&order=book.asc,chapter.asc,verse.asc');
      stat('');
      t.r.forEach(x=>{
        const vs=rows.filter(y=>y.book===x[0]&&y.chapter===x[1]&&y.verse>=x[2]&&y.verse<=x[3]);
        if(!vs.length)return;
        const card=document.createElement('button');card.className='bbHitRow';
        card.appendChild(mk('div','r',BOOKS[x[0]-1][0]+' '+x[1]+','+(x[2]===x[3]?x[2]:x[2]+'–'+x[3])));
        const tx=mk('div','t');
        vs.forEach(v=>{const sp=document.createElement('span');sp.innerHTML='<sup style="font-size:11px;color:var(--muted);margin-right:3px">'+v.verse+'</sup>';sp.appendChild(document.createTextNode(v.text+' '));tx.appendChild(sp);});
        card.appendChild(tx);card.onclick=()=>openChapter(x[0],x[1],x[2]);box.appendChild(card);
      });
      if(!box.children.length)box.appendChild(mk('div','empty','Keine Stellen gefunden.'));
      window.scrollTo(0,0);
    }catch(e){stat('Text gerade nicht erreichbar.');}
  }
  const san=w=>w.replace(/[*%_\\,()]/g,'');
  function words(q){return q.split(/\s+/).map(san).filter(w=>w.length>=2).slice(0,4);}
  function hilite(el,text,ws){
    const re=new RegExp('('+ws.map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gi');
    text.split(re).forEach((p,i)=>{if(i%2){const m=document.createElement('mark');m.textContent=p;el.appendChild(m);}else el.appendChild(document.createTextNode(p));});
  }
  async function doSearch(q,out){
    const ws=words(q);
    out.innerHTML='';
    if(!ws.length){return;}
    const top=mk('div'),res=mk('div');out.appendChild(top);out.appendChild(res);
    const th=topicHits(q);
    if(th.length){top.appendChild(mk('div','bbH','Themen'));const ch=mk('div','bbChips');th.forEach(t=>{const c=mk('button',null,t.n);c.onclick=()=>openTopic(t);ch.appendChild(c);});top.appendChild(ch);}
    if(!sess){res.appendChild(mk('div','empty','Zum Suchen bitte anmelden (Menü).'));return;}
    res.appendChild(mk('div','empty','Suche …'));
    try{
      const f=ws.map(w=>'text=ilike.'+encodeURIComponent('*'+w+'*')).join('&');
      const rows=await db('select=book,chapter,verse,text&'+f+'&order=book.asc,chapter.asc,verse.asc&limit=60');
      if(q!==lastQ)return;
      res.innerHTML='';
      if(!rows.length){res.appendChild(mk('div','empty',th.length?'Keine Verse mit diesen Wörtern. Nimm das Thema oben.':'Nichts gefunden.'));return;}
      res.appendChild(mk('div','bbH',rows.length>=60?'Erste 60 Treffer':rows.length+(rows.length===1?' Treffer':' Treffer')));
      rows.forEach(x=>{
        const b=document.createElement('button');b.className='bbHitRow';
        b.appendChild(mk('div','r',BOOKS[x.book-1][0]+' '+x.chapter+','+x.verse));
        const t=mk('div','t');hilite(t,x.text,ws);b.appendChild(t);
        b.onclick=()=>openChapter(x.book,x.chapter,x.verse);
        res.appendChild(b);
      });
    }catch(e){if(q===lastQ){res.innerHTML='';res.appendChild(mk('div','empty','Suche gerade nicht erreichbar.'));}}
  }
  function renderBooks(){
    mode='books';$('bbTitle').textContent='Bibel';stat('');
    const b=$('bbBody');b.innerHTML='';
    const inp=document.createElement('input');inp.type='search';inp.className='bbSearch';inp.placeholder='Bibel durchsuchen (z. B. Hoffnung)';
    inp.autocomplete='off';inp.autocapitalize='off';inp.spellcheck=false;inp.enterKeyHint='search';
    const res=mk('div');const rest=mk('div');
    let tm=null;
    inp.oninput=()=>{clearTimeout(tm);const q=inp.value.trim();lastQ=q;
      if(words(q).length===0){res.innerHTML='';rest.hidden=false;return;}
      rest.hidden=true;tm=setTimeout(()=>doSearch(q,res),350);};
    b.appendChild(inp);b.appendChild(res);b.appendChild(rest);
    const p=pos();
    if(p&&p.b){
      const btn=mk('button','bbCont','Weiterlesen: '+BOOKS[p.b-1][0]+' '+p.c);
      btn.onclick=()=>openChapter(p.b,p.c);rest.appendChild(btn);
    }
    const my=mk('div','bbMy');my.hidden=true;rest.appendChild(my);
    loadMarks(my);
    const dayBox=mk('div','bbDay');dayBox.hidden=true;rest.appendChild(dayBox);
    loadDay(dayBox);
    rest.appendChild(mk('div','bbH','Themen'));
    const chips=mk('div','bbChips');
    TOPICS.forEach(t=>{const c=mk('button',null,t.n);c.onclick=()=>openTopic(t);chips.appendChild(c);});
    rest.appendChild(chips);
    rest.appendChild(mk('div','bbH','Altes Testament'));
    BOOKS.forEach((bk,i)=>{
      if(i===39)rest.appendChild(mk('div','bbH','Neues Testament'));
      const btn=document.createElement('button');btn.className='bbRow';
      btn.appendChild(document.createTextNode(bk[0]));
      btn.appendChild(mk('span',null,bk[1]+' Kap.'));
      btn.onclick=()=>renderChapters(i+1);
      rest.appendChild(btn);
    });
  }
  async function loadMarks(box){
    if(!sess)return;
    try{
      const ms=await dbm('bible_marks?select=book,chapter,verse,color&order=created_at.desc&limit=30');
      if(!ms.length)return;
      const or=ms.map(m=>'and(book.eq.'+m.book+',chapter.eq.'+m.chapter+',verse.eq.'+m.verse+')').join(',');
      const tx=await dbm('bible_verses?select=book,chapter,verse,text&or=('+or+')');
      const key=x=>x.book+'_'+x.chapter+'_'+x.verse;
      const map={};tx.forEach(x=>{map[key(x)]=x.text;});
      box.innerHTML='';box.appendChild(mk('div','bbH','Meine Markierungen'));
      ms.forEach(m=>{
        if(!map[key(m)])return;
        const b=document.createElement('button');b.className='bbHitRow';
        b.appendChild(mk('div','r',BOOKS[m.book-1][0]+' '+m.chapter+','+m.verse));
        const t=mk('div','t',map[key(m)]);t.style.background=COL[m.color];t.style.borderRadius='6px';t.style.padding='4px 6px';
        b.appendChild(t);b.onclick=()=>openChapter(m.book,m.chapter,m.verse);box.appendChild(b);
      });
      box.hidden=!box.querySelector('.bbHitRow');
    }catch(e){}
  }
  async function loadDay(box){
    try{
      const j=await api('a=day');
      const text=j.text||(j.verse&&j.verse.text)||'';
      if(!text)return;
      const ref=j.reference||(j.book?(j.book+' '+(j.chapter||'')+(j.verse?':'+j.verse:'')).trim():'');
      box.innerHTML='';
      box.appendChild(mk('div','r','Tagesvers'+(ref?' · '+ref:'')));
      box.appendChild(mk('div','t',text));
      box.hidden=false;
    }catch(e){}
  }
  function renderChapters(b){
    mode='chapters';bi=b;$('bbTitle').textContent=BOOKS[b-1][0];stat('');
    const box=$('bbBody');box.innerHTML='';
    const g=mk('div','bbGrid');
    for(let c=1;c<=BOOKS[b-1][1];c++){
      const btn=mk('button',null,String(c));btn.onclick=()=>openChapter(b,c);g.appendChild(btn);
    }
    box.appendChild(g);
  }
  function bar(on){$('bbBar').hidden=!on;if(!on){selV=0;document.querySelectorAll('.bbV.sel').forEach(e=>e.classList.remove('sel'));}}
  function pick(n,el){
    if(selV===n){bar(false);return;}
    bar(false);selV=n;el.classList.add('sel');$('bbBar').hidden=false;
  }
  $('bbBar').onclick=async e=>{
    const btn=e.target.closest('button');if(!btn||!selV)return;
    const n=selV,col=btn.dataset.c,b=bi,c=ch;
    const el=document.querySelector('.bbV[data-v="'+n+'"]');
    const old=marks[n];
    try{
      await dbw('DELETE','bible_marks?book=eq.'+b+'&chapter=eq.'+c+'&verse=eq.'+n);
      if(col){await dbw('POST','bible_marks',{book:b,chapter:c,verse:n,color:col});marks[n]=col;if(el)el.style.background=COL[col];}
      else{delete marks[n];if(el)el.style.background='';}
      bar(false);
    }catch(err){
      if(old)marks[n]=old;stat('Markierung konnte nicht gespeichert werden.');setTimeout(()=>stat(''),2500);
    }
  };
  async function openChapter(b,c,vh){
    mode='text';bi=b;ch=c;hl=vh||0;
    $('bbTitle').textContent=BOOKS[b-1][0]+' '+c;stat('Lade …');
    const box=$('bbBody');box.innerHTML='';
    try{
      if(!sess){stat('Zum Lesen bitte anmelden (Menü).');return;}
      const rows=await db('select=verse,text&book=eq.'+b+'&chapter=eq.'+c+'&order=verse.asc');
      verses=rows.map(x=>x.text);nums=rows.map(x=>x.verse);
      marks={};selV=0;bar(false);
      try{(await dbm('bible_marks?select=verse,color&book=eq.'+b+'&chapter=eq.'+c)).forEach(m=>{marks[m.verse]=m.color;});}catch(e){}
      if(!verses.length)throw new Error('leer');
      try{localStorage.setItem(POS,JSON.stringify({b,c}));}catch(e){}
      stat('');
      const t=mk('div','bbVs');
      verses.forEach((vt,i)=>{
        const s=document.createElement('span');s.className='bbV';s.dataset.v=nums[i];
        if(hl===nums[i])s.id='bbHit';
        if(marks[nums[i]])s.style.background=COL[marks[nums[i]]];
        s.onclick=()=>pick(nums[i],s);
        s.innerHTML='<sup>'+nums[i]+'</sup>';
        s.appendChild(document.createTextNode(String(vt).replace(/^\s*\d+\s*/,'')+' '));
        t.appendChild(s);
      });
      box.appendChild(t);
      const nav=mk('div','bbNav');
      const prev=mk('button',null,'‹ Zurück');prev.disabled=c<=1&&b<=1;
      prev.onclick=()=>c>1?openChapter(b,c-1):(b>1&&openChapter(b-1,BOOKS[b-2][1]));
      const next=mk('button',null,'Weiter ›');next.disabled=c>=BOOKS[b-1][1]&&b>=66;
      next.onclick=()=>c<BOOKS[b-1][1]?openChapter(b,c+1):openChapter(b+1,1);
      nav.appendChild(prev);nav.appendChild(next);box.appendChild(nav);
      const hit=$('bbHit');if(hit)hit.scrollIntoView({block:'center'});else window.scrollTo(0,0);
    }catch(e){
      stat('Text gerade nicht erreichbar.');
    }
  }

  $('bbHome').onclick=()=>{location.hash='';};
  $('bbBack').onclick=()=>{
    bar(false);
    if(mode==='topic')renderBooks();
    else if(mode==='text')renderChapters(bi);
    else if(mode==='chapters')renderBooks();
    else location.hash='';
  };
  window.addEventListener('kalender-logout',()=>{bar(false);if(!v.hidden&&mode==='text')renderBooks();});
  window.addEventListener('hashchange',()=>bar(false));

  MODULES.push({
    id:'bibel',name:'Bibel',view:'bibelView',
    svg:'<svg viewBox="0 0 24 24"><path d="M12 5v15M7 8.5c2.5-1 5-1 5 1M17 8.5c-2.5-1-5-1-5 1"/><path d="M4.5 5.5h4a3 3 0 0 1 3 3v12a2.5 2.5 0 0 0-2.5-2.5h-4.5zM19.5 5.5h-4a3 3 0 0 0-3 3v12a2.5 2.5 0 0 1 2.5-2.5h4.5z"/></svg>',
    open:()=>{renderBooks();}
  });
  route();
})();
