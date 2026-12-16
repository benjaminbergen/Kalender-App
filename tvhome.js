// TradingView-Chart auf der Startseite, unter der Spotify-Karte.
(function(){
  const right=document.querySelector('#homeView .homeRight');
  if(!right||!window.__tv)return;
  const css=document.createElement('style');
  css.textContent='.tvHome{margin-top:18px}.tvHome .tvHBox{height:300px;border-radius:14px;overflow:hidden;border:1px solid var(--line)}.tvHome .tradingview-widget-container,.tvHome .tradingview-widget-container__widget{height:100%;width:100%}';
  document.head.appendChild(css);
  const w=document.createElement('div');w.className='tvHome';
  w.innerHTML='<h2 class="todayH">Chart</h2><div class="tvHBox" id="tvHBox"></div>';
  right.appendChild(w);
  let cur='';
  function first(){
    try{const l=JSON.parse(localStorage.getItem('kalender_watch')||'[]');if(l[0]&&l[0].symbol)return l[0].symbol;}catch(e){}
    return '^GSPC';
  }
  function draw(){
    const s=window.__tv.sym(first())+'|'+window.__tv.dark();
    if(s===cur)return;cur=s;
    const b=document.getElementById('tvHBox');b.innerHTML='';
    const c=document.createElement('div');c.className='tradingview-widget-container';
    const i=document.createElement('div');i.className='tradingview-widget-container__widget';c.appendChild(i);
    const sc=document.createElement('script');
    sc.src='https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';sc.async=true;
    sc.text=JSON.stringify({autosize:true,symbol:window.__tv.sym(first()),interval:'D',timezone:'Europe/Berlin',theme:window.__tv.dark()?'dark':'light',style:'1',locale:'de_DE',allow_symbol_change:true,hide_side_toolbar:true,hide_top_toolbar:false,save_image:false,calendar:false,support_host:'https://www.tradingview.com'});
    c.appendChild(sc);b.appendChild(c);
  }
  draw();
  window.addEventListener('hashchange',()=>{if(!location.hash||location.hash==='#')draw();});
})();
