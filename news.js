// Nachrichten-Kachel: Aktien-Nachrichten (finanzen.at) und allgemeine Schlagzeilen (tagesschau.de), über die Supabase-Funktion "news".
(function(){
  const CKEY='kalender_news';
  let cache={general:[],market:[],at:0};
  try{const c=JSON.parse(localStorage.getItem(CKEY)||'{}');cache={general:c.general||c.items||[],market:c.market||[],at:c.at||0};}catch(e){}
  let busy=false;
  function persist(){try{localStorage.setItem(CKEY,JSON.stringify(cache))}catch(e){}}

  const css=document.createElement('style');
  css.textContent=`
#newsView{padding-bottom:40px}
.nwH{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:18px 0 2px}
.nwRow{display:block;padding:12px 0;border-bottom:1px solid var(--line);color:var(--fg);text-decoration:none}
.nwT{font-size:16px;font-weight:500;line-height:1.35}
.nwD{font-size:14px;color:var(--muted);margin-top:4px;line-height:1.4}
.nwM{font-size:12px;color:var(--muted);margin-top:4px}
.nwFoot{font-size:12px;color:var(--muted);margin-top:14px;line-height:1.5}
`;
  document.head.appendChild(css);
  const v=document.createElement('div');
  v.id='newsView';v.hidden=true;
  v.innerHTML=`
<header class="nav"><span style="width:44px"></span><h1>Nachrichten</h1><button id="nwRef" aria-label="Aktualisieren" style="width:44px;font-size:20px">↻</button></header>
<div class="bar"><button id="nwHome" aria-label="Startseite" style="border:1px solid var(--line);border-radius:8px;font-size:14px;flex:none">⌂ Start</button><span id="nwStat" style="font-size:12px;color:var(--muted);align-self:center"></span></div>
<div id="nwList"></div>
<div class="nwFoot">Aktien-Nachrichten von finanzen.at, Nachrichten von tagesschau.de. Ein Tipp öffnet den Artikel.</div>`;
  document.body.insertBefore(v,document.getElementById('scrim'));

  function ago(ts){
    const d=new Date(ts);if(isNaN(d))return '';
    return d.toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  }
  function section(box,title,items,empty){
    box.appendChild(mk('div','nwH',title));
    if(!items.length){box.appendChild(mk('div','empty',empty));return;}
    items.forEach(it=>{
      const a=document.createElement('a');
      a.className='nwRow';a.href=it.link;a.target='_blank';a.rel='noopener';
      a.appendChild(mk('div','nwT',it.title));
      if(it.desc)a.appendChild(mk('div','nwD',it.desc));
      a.appendChild(mk('div','nwM',ago(it.pub)));
      box.appendChild(a);
    });
  }
  function render(){
    const box=$('nwList');box.innerHTML='';
    if(!cache.market.length&&!cache.general.length){box.appendChild(mk('div','empty','Noch keine Nachrichten. Tippe auf ↻.'));return;}
    section(box,'Aktien & Börse',cache.market.slice(0,6),'Keine Aktien-Nachrichten.');
    section(box,'Nachrichten',cache.general.slice(0,6),'Keine Nachrichten.');
  }
  async function refresh(){
    if(busy)return;
    if(!sess){$('nwStat').textContent='Zum Laden bitte anmelden (Menü).';return;}
    busy=true;$('nwStat').textContent='Lade …';
    try{
      const tok=await freshToken();
      const r=await fetch(SB_URL+'/functions/v1/news',{headers:{'apikey':SB_KEY,'Authorization':'Bearer '+tok}});
      if(!r.ok)throw new Error('http '+r.status);
      const j=await r.json();
      const g=Array.isArray(j.general)?j.general:(j.items||[]);
      const m=Array.isArray(j.market)?j.market:[];
      if(!g.length&&!m.length)throw new Error('leer');
      cache={general:g,market:m,at:Date.now()};persist();
      $('nwStat').textContent='Stand '+new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});
    }catch(e){
      $('nwStat').textContent=(cache.market.length||cache.general.length)?'Nicht erreichbar, zeige letzten Stand.':'Nachrichten gerade nicht erreichbar.';
    }
    busy=false;
    if(!v.hidden)render();
  }

  $('nwHome').onclick=()=>{location.hash='';};
  $('nwRef').onclick=refresh;
  window.addEventListener('kalender-logout',()=>{cache={general:[],market:[],at:0};persist();if(!v.hidden)render();});

  MODULES.push({
    id:'news',name:'Nachrichten',view:'newsView',
    svg:'<svg viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M7 9h10M7 12.5h10M7 16h6"/></svg>',
    open:()=>{render();refresh();}
  });
  route();
})();
