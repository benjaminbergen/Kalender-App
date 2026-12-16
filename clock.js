// Analoge Armbanduhr (eigenes Design: Elfenbein-Ziffernblatt, Goldgehäuse) unter der Begrüßung.
(function(){
  const box=document.querySelector('#homeView .hiBox');
  if(!box)return;
  const wrap=document.createElement('div');
  wrap.style.cssText='margin:26px auto 0;width:min(62vw,230px);aspect-ratio:1';
  const NAVY='#1b2a49',GOLD='#b88a3c';
  let ticks='',rays='';
  for(let i=0;i<72;i++){
    const a=i*5*Math.PI/180;
    rays+='<line x1="100" y1="100" x2="'+(100+Math.sin(a)*88).toFixed(1)+'" y2="'+(100-Math.cos(a)*88).toFixed(1)+'" stroke="'+(i%2?'#fff':'#b9a878')+'" stroke-opacity=".13" stroke-width="1.6"/>';
  }
  for(let i=0;i<60;i++){
    const big=i%5===0,a=i*6*Math.PI/180,r1=85,r2=big?77:81.5;
    if(big&&(i%15===0))continue;
    ticks+='<line x1="'+(100+Math.sin(a)*r1).toFixed(2)+'" y1="'+(100-Math.cos(a)*r1).toFixed(2)+'" x2="'+(100+Math.sin(a)*r2).toFixed(2)+'" y2="'+(100-Math.cos(a)*r2).toFixed(2)+'" stroke="'+NAVY+'" stroke-width="'+(big?2.2:.7)+'" stroke-linecap="round"/>';
  }
  const num=(t,x,y)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="19" font-family="Georgia,\'Times New Roman\',serif" fill="'+NAVY+'">'+t+'</text>';
  const dial=ticks+num('12',100,40)+num('6',100,171)+num('9',31,107)+
    '<text x="100" y="72" text-anchor="middle" font-size="7.5" letter-spacing="2.2" font-family="Georgia,serif" fill="'+NAVY+'">BENJAMIN</text>'+
    '<rect x="133" y="91.5" width="23" height="17" rx="2.5" fill="#fffdf6" stroke="'+GOLD+'" stroke-width="1"/>'+
    '<text id="clDay" x="144.5" y="104" text-anchor="middle" font-size="12" font-family="Georgia,serif" fill="'+NAVY+'">1</text>';
  wrap.innerHTML=
  '<svg viewBox="0 0 200 200" width="100%" height="100%" role="img" aria-label="Uhr">'+
  '<defs><linearGradient id="clB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e7b8"/><stop offset=".5" stop-color="#b88a3c"/><stop offset="1" stop-color="#f1dd9d"/></linearGradient>'+
  '<radialGradient id="clD" cx=".5" cy=".45" r=".65"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#e8dcc0"/></radialGradient>'+
  '<filter id="clSh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="1" dy="1.6" stdDeviation="1.2" flood-opacity=".3"/></filter></defs>'+
  '<circle cx="100" cy="100" r="98" fill="url(#clB)"/><circle cx="100" cy="100" r="92" fill="#8a6528"/>'+
  '<circle cx="100" cy="100" r="90.5" fill="url(#clD)"/>'+rays+dial+
  '<g filter="url(#clSh)"><g id="clH"><path d="M100 114 L94.8 100 L100 56 L105.2 100 Z" fill="'+NAVY+'" stroke="'+GOLD+'" stroke-width="1" stroke-linejoin="round"/></g>'+
  '<g id="clM"><path d="M100 118 L96.6 100 L100 22 L103.4 100 Z" fill="'+NAVY+'" stroke="'+GOLD+'" stroke-width="1" stroke-linejoin="round"/></g>'+
  '<g id="clS"><line x1="100" y1="120" x2="100" y2="20" stroke="#2b5fb4" stroke-width="1.1" stroke-linecap="round"/><circle cx="100" cy="112" r="3" fill="#2b5fb4"/><circle cx="100" cy="100" r="3.6" fill="#2b5fb4"/></g></g>'+
  '<circle cx="100" cy="100" r="1.5" fill="#f6e7b8"/></svg>';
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
