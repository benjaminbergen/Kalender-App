// Analoge Armbanduhr (Taucheruhr-Look, eigenes Design ohne Marke) unter der Begrüßung.
(function(){
  const box=document.querySelector('#homeView .hiBox');
  if(!box)return;
  const wrap=document.createElement('div');
  wrap.style.cssText='margin:26px auto 0;width:min(62vw,230px);aspect-ratio:1';
  let ticks='';
  for(let i=0;i<60;i++){
    const big=i%5===0,a=i*6*Math.PI/180,r1=86,r2=big?80:83;
    ticks+='<line x1="'+(100+Math.sin(a)*r1).toFixed(2)+'" y1="'+(100-Math.cos(a)*r1).toFixed(2)+'" x2="'+(100+Math.sin(a)*r2).toFixed(2)+'" y2="'+(100-Math.cos(a)*r2).toFixed(2)+'" stroke="#d9d9d9" stroke-width="'+(big?1.4:.6)+'"/>';
  }
  let marks='';
  for(let h=1;h<=12;h++){
    if(h===12||h===3)continue;
    const a=h*30*Math.PI/180,x=100+Math.sin(a)*68,y=100-Math.cos(a)*68;
    marks+='<circle cx="'+x.toFixed(2)+'" cy="'+y.toFixed(2)+'" r="5.2" fill="#f4f1e6" stroke="#9aa0a6" stroke-width=".8"/>';
  }
  // 12 Uhr: Doppeldreieck, 3 Uhr: Datumsfenster
  marks+='<path d="M92 36 L100 50 L108 36 Z" fill="#f4f1e6" stroke="#9aa0a6" stroke-width=".8"/><path d="M95 30 L100 38 L105 30 Z" fill="#f4f1e6"/>';
  wrap.innerHTML=
  '<svg viewBox="0 0 200 200" width="100%" height="100%" role="img" aria-label="Uhr">'+
  '<defs><linearGradient id="clB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2f2f2"/><stop offset=".45" stop-color="#9ca0a6"/><stop offset="1" stop-color="#e6e6e6"/></linearGradient>'+
  '<radialGradient id="clD" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#1d2733"/><stop offset="1" stop-color="#0a0d12"/></radialGradient></defs>'+
  '<circle cx="100" cy="100" r="97" fill="url(#clB)"/><circle cx="100" cy="100" r="91" fill="#2a2d33"/>'+
  '<circle cx="100" cy="100" r="89" fill="url(#clD)"/>'+ticks+marks+
  '<rect x="134" y="92" width="22" height="16" rx="2" fill="#f5f5f5" stroke="#9aa0a6" stroke-width=".8"/><text id="clDay" x="145" y="104" text-anchor="middle" font-size="11" font-family="system-ui,sans-serif" font-weight="600" fill="#111">1</text>'+
  '<g id="clH"><path d="M100 118 L96 100 L100 58 L104 100 Z" fill="#f4f1e6" stroke="#9aa0a6" stroke-width=".8" stroke-linejoin="round"/></g>'+
  '<g id="clM"><path d="M100 120 L97.5 100 L100 26 L102.5 100 Z" fill="#f4f1e6" stroke="#9aa0a6" stroke-width=".8" stroke-linejoin="round"/></g>'+
  '<g id="clS"><line x1="100" y1="118" x2="100" y2="22" stroke="#d6322c" stroke-width="1.2" stroke-linecap="round"/><circle cx="100" cy="100" r="3.6" fill="#d6322c"/></g>'+
  '<circle cx="100" cy="100" r="1.6" fill="#111"/></svg>';
  box.appendChild(wrap);
  const H=wrap.querySelector('#clH'),M=wrap.querySelector('#clM'),S=wrap.querySelector('#clS'),Dy=wrap.querySelector('#clDay');
  let last=0,lastDay=-1;
  function frame(t){
    requestAnimationFrame(frame);
    if(t-last<33)return;
    const hv=document.getElementById('homeView');
    if(!hv||hv.hidden||document.visibilityState!=='visible')return;
    last=t;
    const n=new Date(),ms=n.getMilliseconds(),s=n.getSeconds()+ms/1000,m=n.getMinutes()+s/60,h=(n.getHours()%12)+m/60;
    S.setAttribute('transform','rotate('+(s*6).toFixed(2)+' 100 100)');
    M.setAttribute('transform','rotate('+(m*6).toFixed(2)+' 100 100)');
    H.setAttribute('transform','rotate('+(h*30).toFixed(2)+' 100 100)');
    if(n.getDate()!==lastDay){lastDay=n.getDate();Dy.textContent=String(lastDay);}
  }
  requestAnimationFrame(frame);
})();
