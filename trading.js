// Trading-Kachel: Watchlist mit Kursen (Kurse kommen über die Supabase-Funktion "quotes").
(function(){
  const WKEY='kalender_watch',QKEY='kalender_quotes';
  let list=[],quotes={},busy=false,timer=null;
  try{list=JSON.parse(localStorage.getItem(WKEY)||'[]')}catch(e){}
  try{quotes=JSON.parse(localStorage.getItem(QKEY)||'{}')}catch(e){}
  const TBL='watchlist';
  function persist(){try{localStorage.setItem(WKEY,JSON.stringify(list));localStorage.setItem(QKEY,JSON.stringify(quotes))}catch(e){}}

  const css=document.createElement('style');
  css.textContent=`
#tradeView{padding-bottom:40px}
.tAdd{display:flex;gap:8px;margin:4px 0 8px}
.tAdd input{flex:1;min-width:0}
.tAdd button{border:1px solid var(--line);border-radius:8px;padding:0 14px;font-size:15px}
.tSug{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}
.tSug button{border:1px solid var(--line);border-radius:999px;padding:5px 11px;font-size:13px;color:var(--muted)}
.tRow{display:flex;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid var(--line)}
.tL{flex:1;min-width:0}
.tSym{font-size:16px;font-weight:600}
.tNm{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tSp{flex:none;width:64px;height:28px}
.tR{flex:none;text-align:right;min-width:92px}
.tP{font-size:16px;font-weight:500}
.tC{font-size:13px;margin-top:2px}
.tUp{color:#1a9d4b}.tDn{color:#d6322c}.tFl{color:var(--muted)}
.tX{flex:none;color:var(--muted);font-size:20px;padding:4px 6px;line-height:1}
.tRow{cursor:pointer}
#tvBox{position:fixed;inset:0;z-index:60;background:var(--bg);display:flex;flex-direction:column;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}
#tvBox[hidden]{display:none}
.tvHead{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--line)}
.tvHead b{flex:1;font-size:17px}
.tvHead button{border:1px solid var(--line);border-radius:8px;padding:6px 14px;font-size:15px}
#tvWrap{flex:1;min-height:0}
#tvWrap .tradingview-widget-container,#tvWrap .tradingview-widget-container__widget{height:100%;width:100%}
.tFoot{font-size:12px;color:var(--muted);margin-top:14px;line-height:1.5}
`;
  document.head.appendChild(css);
  const v=document.createElement('div');
  v.id='tradeView';v.hidden=true;
  v.innerHTML=`
<header class="nav"><span style="width:44px"></span><h1>Trading</h1><button id="tRef" aria-label="Aktualisieren" style="width:44px;font-size:20px">↻</button></header>
<div class="bar"><button id="tHome" aria-label="Startseite" style="border:1px solid var(--line);border-radius:8px;font-size:14px;flex:none">⌂ Start</button><span id="tStat" style="font-size:12px;color:var(--muted);align-self:center"></span></div>
<form class="tAdd" id="tForm"><input id="tIn" placeholder="Kürzel, z. B. AAPL" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false"><button type="submit">Hinzufügen</button></form>
<div class="tSug" id="tSug"></div>
<div id="tList"></div>
<div class="tFoot">Kurse von Yahoo Finance, ohne Gewähr und teils um einige Minuten verzögert. Keine Anlageberatung. Auf einen Wert tippen öffnet den TradingView-Chart. Kürzel: deutsche Aktien enden auf .DE (SAP.DE), Krypto auf -USD (BTC-USD), Indizes beginnen mit ^ (^GDAXI = DAX).</div>`;
  document.body.insertBefore(v,document.getElementById('scrim'));

  const tv=document.createElement('div');
  tv.id='tvBox';tv.hidden=true;
  tv.innerHTML='<div class="tvHead"><b id="tvT"></b><button id="tvX" aria-label="Schließen">Schließen</button></div><div id="tvWrap"></div>';
  document.body.appendChild(tv);
  const TVMAP={'^GDAXI':'XETR:DAX','^GSPC':'SP:SPX','^IXIC':'NASDAQ:IXIC','^DJI':'DJ:DJI','^STOXX50E':'TVC:SX5E','^FTSE':'TVC:UKX'};
  function tvSym(y){
    if(TVMAP[y])return TVMAP[y];
    let m=y.match(/^(.+)-USD$/);if(m)return 'COINBASE:'+m[1]+'USD';
    m=y.match(/^(.+)\.DE$/);if(m)return 'XETR:'+m[1];
    m=y.match(/^(.+)\.PA$/);if(m)return 'EURONEXT:'+m[1];
    m=y.match(/^(.+)\.L$/);if(m)return 'LSE:'+m[1];
    m=y.match(/^(.+)\.SW$/);if(m)return 'SIX:'+m[1];
    m=y.match(/^(.+)\.AS$/);if(m)return 'EURONEXT:'+m[1];
    m=y.match(/^(.+)\.MI$/);if(m)return 'MIL:'+m[1];
    m=y.match(/^(.+)=X$/);if(m)return 'FX_IDC:'+m[1];
    return y;
  }
  function isDark(){const t=document.documentElement.getAttribute('data-theme');return t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches);}
  window.__tv={sym:tvSym,dark:isDark};
  function openChart(it){
    $('tvT').textContent=it.symbol+(it.name?' · '+it.name:'');
    const w=$('tvWrap');w.innerHTML='';
    const c=document.createElement('div');c.className='tradingview-widget-container';
    const inner=document.createElement('div');inner.className='tradingview-widget-container__widget';
    c.appendChild(inner);
    const sc=document.createElement('script');
    sc.src='https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    sc.async=true;
    sc.text=JSON.stringify({autosize:true,symbol:tvSym(it.symbol),interval:'D',timezone:'Europe/Berlin',theme:isDark()?'dark':'light',style:'1',locale:'de_DE',allow_symbol_change:true,hide_side_toolbar:true,save_image:false,calendar:false,support_host:'https://www.tradingview.com'});
    c.appendChild(sc);w.appendChild(c);
    tv.hidden=false;
  }
  function closeChart(){tv.hidden=true;$('tvWrap').innerHTML='';}
  $('tvX').onclick=closeChart;

  const SUG=[['AAPL','Apple'],['NVDA','Nvidia'],['TSLA','Tesla'],['SAP.DE','SAP'],['^GDAXI','DAX'],['^GSPC','S&P 500'],['BTC-USD','Bitcoin'],['VWCE.DE','FTSE All-World ETF']];
  function fmt(n,cur){
    if(typeof n!=='number')return '–';
    const d=Math.abs(n)>=1000?2:(Math.abs(n)<1?4:2);
    const s=n.toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d});
    const sy={USD:'$',EUR:'€',GBP:'£',CHF:'CHF '}[cur];
    return sy?(sy==='CHF '?sy+s:s+' '+sy):s+(cur?' '+cur:'');
  }
  function spark(arr,up){
    if(!arr||arr.length<2)return '';
    const mn=Math.min(...arr),mx=Math.max(...arr),r=(mx-mn)||1;
    const pts=arr.map((y,i)=>(i/(arr.length-1)*64).toFixed(1)+','+(26-(y-mn)/r*24).toFixed(1)).join(' ');
    return '<svg class="tSp" viewBox="0 0 64 28" preserveAspectRatio="none"><polyline fill="none" stroke="'+(up?'#1a9d4b':'#d6322c')+'" stroke-width="1.6" stroke-linejoin="round" points="'+pts+'"/></svg>';
  }
  function render(){
    const box=$('tList');box.innerHTML='';
    $('tSug').innerHTML='';
    SUG.filter(s=>!list.some(l=>l.symbol===s[0])).slice(0,6).forEach(s=>{
      const b=mk('button',null,'+ '+s[1]);b.onclick=()=>add(s[0],s[1]);$('tSug').appendChild(b);
    });
    if(!list.length){box.appendChild(mk('div','empty','Noch nichts auf der Watchlist. Gib oben ein Kürzel ein.'));return;}
    list.forEach(it=>{
      const q=quotes[it.symbol];
      const row=mk('div','tRow');
      row.onclick=()=>openChart(it);
      const l=mk('div','tL');
      l.appendChild(mk('div','tSym',it.symbol));
      l.appendChild(mk('div','tNm',(q&&q.name)||it.name||''));
      row.appendChild(l);
      if(q&&!q.error){
        const up=(q.change||0)>=0;
        const sp=document.createElement('span');sp.innerHTML=spark(q.spark,up);
        if(sp.firstChild)row.appendChild(sp.firstChild);
        const r=mk('div','tR');
        r.appendChild(mk('div','tP',fmt(q.price,q.currency)));
        const c=mk('div','tC '+(q.change==null?'tFl':up?'tUp':'tDn'),q.pct==null?'–':(up?'+':'−')+Math.abs(q.pct).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})+' %');
        r.appendChild(c);
        row.appendChild(r);
      }else{
        const r=mk('div','tR');
        r.appendChild(mk('div','tC tFl',q&&q.error?q.error:'lädt …'));
        row.appendChild(r);
      }
      const x=mk('button','tX','×');x.setAttribute('aria-label',it.symbol+' entfernen');
      x.onclick=e=>{e.stopPropagation();remove(it);};
      row.appendChild(x);
      box.appendChild(row);
    });
  }
  async function refresh(){
    if(busy||!list.length){return;}
    if(!sess){$('tStat').textContent='Zum Laden der Kurse bitte anmelden (Menü).';return;}
    busy=true;$('tStat').textContent='Lade …';
    try{
      const tok=await freshToken();
      const r=await fetch(SB_URL+'/functions/v1/quotes',{method:'POST',headers:{'apikey':SB_KEY,'Authorization':'Bearer '+tok,'Content-Type':'application/json'},body:JSON.stringify({symbols:list.map(x=>x.symbol)})});
      if(!r.ok)throw new Error('http '+r.status);
      const j=await r.json();
      (j.quotes||[]).forEach(q=>{
        const key=list.find(x=>x.symbol.toUpperCase()===String(q.symbol).toUpperCase());
        if(key){quotes[key.symbol]=q;if(!q.error&&q.name&&!key.name)key.name=q.name;}
      });
      persist();
      $('tStat').textContent='Aktualisiert '+new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});
    }catch(e){$('tStat').textContent='Kurse gerade nicht erreichbar.';}
    busy=false;
    if(!v.hidden)render();
  }
  async function loadServer(){
    if(!sess)return;
    try{
      const rem=await rest('GET','?select=*&order=position.asc,created_at.asc',null,null,TBL)||[];
      if(!rem.length&&list.length){
        await rest('POST','',list.map((x,i)=>({id:x.id,symbol:x.symbol,name:x.name||'',position:i})),{Prefer:'return=minimal'},TBL);
      }else if(rem.length){
        list=rem.map(r=>({id:r.id,symbol:r.symbol,name:r.name||''}));
        persist();
      }
      if(!v.hidden)render();
    }catch(e){}
  }
  async function add(sym,name){
    sym=String(sym||'').trim().toUpperCase();
    if(!sym)return;
    if(!/^[A-Z0-9.\-=^]{1,15}$/.test(sym)){toast('Ungültiges Kürzel.');return;}
    if(list.some(x=>x.symbol===sym)){toast('Schon auf der Liste.');return;}
    const it={id:uid(),symbol:sym,name:name||''};
    list.push(it);persist();render();
    if(sess){try{await rest('POST','',{id:it.id,symbol:it.symbol,name:it.name,position:list.length-1},{Prefer:'return=minimal'},TBL);}catch(e){}}
    refresh();
  }
  async function remove(it){
    list=list.filter(x=>x!==it);delete quotes[it.symbol];persist();render();
    if(sess){try{await rest('DELETE','?id=eq.'+it.id,null,{Prefer:'return=minimal'},TBL);}catch(e){}}
  }

  $('tHome').onclick=()=>{location.hash='';};
  $('tRef').onclick=refresh;
  $('tForm').onsubmit=e=>{e.preventDefault();const i=$('tIn');add(i.value);i.value='';};
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!v.hidden)refresh();});
  window.addEventListener('hashchange',()=>{if(!tv.hidden)closeChart();});
  window.addEventListener('kalender-logout',()=>{closeChart();list=[];quotes={};persist();if(!v.hidden)render();});

  MODULES.push({
    id:'trading',name:'Trading',view:'tradeView',
    svg:'<svg viewBox="0 0 24 24"><path d="M3.5 17l5-5.5 4 3.5 7-8"/><path d="M15 7h4.5v4.5"/></svg>',
    open:()=>{
      render();loadServer().then(refresh);
      clearInterval(timer);
      timer=setInterval(()=>{if(v.hidden){clearInterval(timer);return;}if(document.visibilityState==='visible')refresh();},60000);
    }
  });
  route();
})();
