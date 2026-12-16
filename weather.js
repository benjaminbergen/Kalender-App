// Wetter-Widget links neben der Begrüßung (Daten: Open-Meteo, kein Schlüssel nötig).
(function(){
  const KEY='kalender_wx',LKEY='kalender_wx_loc';
  let loc={name:'Bad Bergzabern',lat:49.1003,lon:8.0033},data=null,open=false,busy=false;
  try{const l=JSON.parse(localStorage.getItem(LKEY)||'null');if(l&&l.lat)loc=l;}catch(e){}
  try{data=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){}
  const hello=document.getElementById('homeView');
  if(!hello)return;
  const css=document.createElement('style');
  css.textContent=`
#wx{position:absolute;right:0;top:calc(10px + env(safe-area-inset-top,0px));text-align:right;z-index:7}
.homeSearch{right:88px !important}
#wxBtn{display:block;text-align:right;padding:2px 4px;border-radius:10px;line-height:1.15}
#wxT{font-size:20px;font-weight:600;letter-spacing:-.02em;white-space:nowrap}
#wxH{font-size:11px;color:var(--muted);white-space:nowrap;margin-top:1px}
#wxPop{position:absolute;right:0;top:48px;width:min(320px,calc(100vw - 32px));background:var(--bg);border:1px solid var(--line);border-radius:14px;padding:14px;box-shadow:0 8px 30px rgba(0,0,0,.14);text-align:left}
#wxPop[hidden]{display:none}
.wxD{display:flex;align-items:center;gap:10px;padding:7px 0;font-size:15px}
.wxD .a{width:52px}.wxD .i{width:26px;text-align:center;font-size:18px}.wxD .p{flex:1;font-size:12px;color:var(--muted)}.wxD .m{white-space:nowrap}
.wxPlace{display:flex;gap:6px;margin-top:8px}
.wxPlace input{flex:1;min-width:0;font-size:14px}
.wxPlace button{border:1px solid var(--line);border-radius:8px;padding:0 10px;font-size:13px}
.wxCap{font-size:11px;color:var(--muted);margin-bottom:4px}
`;
  document.head.appendChild(css);
  const box=document.createElement('div');box.id='wx';
  box.innerHTML='<button id="wxBtn" aria-label="Wetter"><div id="wxT">–</div><div id="wxH"></div></button><div id="wxPop" hidden></div>';
  hello.appendChild(box);

  function ico(c,day){
    if(c===0)return day===0?'🌙':'☀️';
    if(c<=2)return day===0?'☁️':'🌤️';
    if(c===3)return '☁️';
    if(c<=48)return '🌫️';
    if(c<=57)return '🌦️';
    if(c<=67)return '🌧️';
    if(c<=77)return '🌨️';
    if(c<=82)return '🌦️';
    if(c<=86)return '🌨️';
    return '⛈️';
  }
  const deg=n=>Math.round(n)+'°';
  function draw(){
    if(!data){$('wxT').textContent='–';$('wxH').textContent='';return;}
    $('wxT').textContent=ico(data.cur.code,data.cur.day)+' '+deg(data.cur.t);
    $('wxH').textContent=deg(data.days[0].max)+' / '+deg(data.days[0].min);
    const pop=$('wxPop');pop.innerHTML='';
    pop.appendChild(mk('div','wxCap',loc.name));
    data.days.forEach((d,i)=>{
      const r=mk('div','wxD');
      const dt=new Date(d.date+'T12:00:00');
      r.appendChild(mk('span','a',i===0?'Heute':dt.toLocaleDateString('de-DE',{weekday:'short'})));
      r.appendChild(mk('span','i',ico(d.code,1)));
      r.appendChild(mk('span','p',d.rain!=null?'Regen '+d.rain+' %':''));
      r.appendChild(mk('span','m',deg(d.max)+' / '+deg(d.min)));
      pop.appendChild(r);
    });
    const f=mk('form','wxPlace');
    f.innerHTML='<input placeholder="Ort ändern" autocomplete="off"><button type="submit">OK</button>';
    f.onsubmit=async e=>{
      e.preventDefault();
      const q=f.firstChild.value.trim();if(!q)return;
      try{
        const r=await fetch('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(q)+'&count=1&language=de');
        const j=await r.json();const p=j.results&&j.results[0];
        if(!p){toast('Ort nicht gefunden.');return;}
        loc={name:p.name,lat:p.latitude,lon:p.longitude};
        try{localStorage.setItem(LKEY,JSON.stringify(loc));}catch(e){}
        data=null;load();
      }catch(err){toast('Ort konnte nicht gesucht werden.');}
    };
    pop.appendChild(f);
  }
  async function load(){
    if(busy)return;busy=true;
    try{
      const u='https://api.open-meteo.com/v1/forecast?latitude='+loc.lat+'&longitude='+loc.lon+'&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=5';
      const r=await fetch(u);if(!r.ok)throw 0;
      const j=await r.json();
      data={at:Date.now(),loc:loc.name,cur:{t:j.current.temperature_2m,code:j.current.weather_code,day:j.current.is_day},
        days:j.daily.time.map((d,i)=>({date:d,code:j.daily.weather_code[i],max:j.daily.temperature_2m_max[i],min:j.daily.temperature_2m_min[i],rain:j.daily.precipitation_probability_max?j.daily.precipitation_probability_max[i]:null}))};
      try{localStorage.setItem(KEY,JSON.stringify(data));}catch(e){}
    }catch(e){}
    busy=false;draw();
  }
  $('wxBtn').onclick=e=>{e.stopPropagation();open=!open;$('wxPop').hidden=!open;};
  document.addEventListener('click',e=>{if(open&&!$('wx').contains(e.target)){open=false;$('wxPop').hidden=true;}});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')load();});
  setInterval(load,30*60*1000);
  window.addEventListener('hashchange',()=>{if(!location.hash)load();});
  draw();
  if(data&&data.loc!==loc.name)data=null;
  draw();load();
})();
