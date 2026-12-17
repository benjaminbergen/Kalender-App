// Bibel-Kachel: Lutherbibel 1912 (gemeinfrei), Kapitel lesen, letzte Stelle merken. Text über die Supabase-Funktion "bibel".
(function(){
  const POS='kalender_bibel_pos';
  // [Name, Kapitelzahl]; Index+1 ist die Buchnummer, die die Funktion erwartet.
  const BOOKS=[['1. Mose',50],['2. Mose',40],['3. Mose',27],['4. Mose',36],['5. Mose',34],['Josua',24],['Richter',21],['Rut',4],['1. Samuel',31],['2. Samuel',24],['1. Könige',22],['2. Könige',25],['1. Chronik',29],['2. Chronik',36],['Esra',10],['Nehemia',13],['Ester',10],['Hiob',42],['Psalm',150],['Sprüche',31],['Prediger',12],['Hoheslied',8],['Jesaja',66],['Jeremia',52],['Klagelieder',5],['Hesekiel',48],['Daniel',12],['Hosea',14],['Joel',3],['Amos',9],['Obadja',1],['Jona',4],['Micha',7],['Nahum',3],['Habakuk',3],['Zefanja',3],['Haggai',2],['Sacharja',14],['Maleachi',3],['Matthäus',28],['Markus',16],['Lukas',24],['Johannes',21],['Apostelgeschichte',28],['Römer',16],['1. Korinther',16],['2. Korinther',13],['Galater',6],['Epheser',6],['Philipper',4],['Kolosser',4],['1. Thessalonicher',5],['2. Thessalonicher',3],['1. Timotheus',6],['2. Timotheus',4],['Titus',3],['Philemon',1],['Hebräer',13],['Jakobus',5],['1. Petrus',5],['2. Petrus',3],['1. Johannes',5],['2. Johannes',1],['3. Johannes',1],['Judas',1],['Offenbarung',22]];
  let mode='books',bi=0,ch=1,verses=[];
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
.bbCont{display:block;width:100%;border-radius:999px;padding:11px;background:var(--accent);color:var(--bg);font-weight:600;font-size:15px;margin:10px 0}
.bbVs{font-size:17px;line-height:1.7;margin-top:10px}
.bbVs sup{font-size:11px;color:var(--muted);margin-right:3px}
.bbNav{display:flex;gap:8px;margin-top:18px}
.bbNav button{flex:1;border:1px solid var(--line);border-radius:8px;padding:10px;font-size:15px}
.bbFoot{font-size:12px;color:var(--muted);margin-top:16px;line-height:1.5}
`;
  document.head.appendChild(css);
  const v=document.createElement('div');
  v.id='bibelView';v.hidden=true;
  v.innerHTML=`
<header class="nav"><button id="bbBack" aria-label="Zurück" style="width:44px;font-size:22px">‹</button><h1 id="bbTitle">Bibel</h1><span style="width:44px"></span></header>
<div class="bar"><button id="bbHome" aria-label="Startseite" style="border:1px solid var(--line);border-radius:8px;font-size:14px;flex:none">⌂ Start</button><span id="bbStat" style="font-size:12px;color:var(--muted);align-self:center"></span></div>
<div id="bbBody"></div>
<div class="bbFoot">Lutherbibel 1912 (gemeinfrei), Text über thebibleapi.netlify.app.</div>`;
  document.body.insertBefore(v,document.getElementById('scrim'));

  function stat(t){$('bbStat').textContent=t||'';}
  async function api(q){
    const tok=await freshToken();
    const r=await fetch(SB_URL+'/functions/v1/bibel?'+q,{headers:{'apikey':SB_KEY,'Authorization':'Bearer '+tok}});
    if(!r.ok)throw new Error('http '+r.status);
    return r.json();
  }
  function renderBooks(){
    mode='books';$('bbTitle').textContent='Bibel';stat('');
    const b=$('bbBody');b.innerHTML='';
    const p=pos();
    if(p&&p.b){
      const btn=mk('button','bbCont','Weiterlesen: '+BOOKS[p.b-1][0]+' '+p.c);
      btn.onclick=()=>openChapter(p.b,p.c);b.appendChild(btn);
    }
    const dayBox=mk('div','bbDay');dayBox.hidden=true;b.appendChild(dayBox);
    loadDay(dayBox);
    b.appendChild(mk('div','bbH','Altes Testament'));
    BOOKS.forEach((bk,i)=>{
      if(i===39)b.appendChild(mk('div','bbH','Neues Testament'));
      const btn=document.createElement('button');btn.className='bbRow';
      btn.appendChild(document.createTextNode(bk[0]));
      btn.appendChild(mk('span',null,bk[1]+' Kap.'));
      btn.onclick=()=>renderChapters(i+1);
      b.appendChild(btn);
    });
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
  async function openChapter(b,c){
    mode='text';bi=b;ch=c;
    $('bbTitle').textContent=BOOKS[b-1][0]+' '+c;stat('Lade …');
    const box=$('bbBody');box.innerHTML='';
    try{
      if(!sess){stat('Zum Lesen bitte anmelden (Menü).');return;}
      const j=await api('a=chapter&b='+b+'&c='+c);
      verses=Array.isArray(j.verses)?j.verses:[];
      if(!verses.length)throw new Error('leer');
      try{localStorage.setItem(POS,JSON.stringify({b,c}));}catch(e){}
      stat('');
      const t=mk('div','bbVs');
      verses.forEach((vt,i)=>{
        const s=document.createElement('span');
        s.innerHTML='<sup>'+(i+1)+'</sup>';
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
      window.scrollTo(0,0);
    }catch(e){
      stat('Text gerade nicht erreichbar.');
    }
  }

  $('bbHome').onclick=()=>{location.hash='';};
  $('bbBack').onclick=()=>{
    if(mode==='text')renderChapters(bi);
    else if(mode==='chapters')renderBooks();
    else location.hash='';
  };
  window.addEventListener('kalender-logout',()=>{if(!v.hidden&&mode==='text')renderBooks();});

  MODULES.push({
    id:'bibel',name:'Bibel',view:'bibelView',
    svg:'<svg viewBox="0 0 24 24"><path d="M12 5v15M7 8.5c2.5-1 5-1 5 1M17 8.5c-2.5-1-5-1-5 1"/><path d="M4.5 5.5h4a3 3 0 0 1 3 3v12a2.5 2.5 0 0 0-2.5-2.5h-4.5zM19.5 5.5h-4a3 3 0 0 0-3 3v12a2.5 2.5 0 0 1 2.5-2.5h4.5z"/></svg>',
    open:()=>{renderBooks();}
  });
  route();
})();
