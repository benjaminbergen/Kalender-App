// Vers des Tages auf der Startseite, unter der Spotify-Karte. Text über die Supabase-Funktion "bibel" (Lutherbibel 1912).
(function(){
  const right=document.querySelector('#homeView .homeRight');
  if(!right)return;
  const KEY='kalender_votd';
  const css=document.createElement('style');
  css.textContent=`
.votd{margin-bottom:18px;border:1px solid var(--line);border-radius:14px;padding:14px}
.votd .vH{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.votd .vR{font-size:12px;color:var(--muted);margin-top:8px}
.votd .vT{font-size:15px;line-height:1.5;margin-top:6px}
`;
  document.head.appendChild(css);
  const box=document.createElement('div');box.className='votd';box.hidden=true;
  box.innerHTML='<div class="vH">Vers des Tages</div><div class="vT" id="votdT"></div><div class="vR" id="votdR"></div>';
  right.insertBefore(box,right.firstChild);

  const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
  function show(ref,text){
    document.getElementById('votdT').textContent='„'+text+'“';
    document.getElementById('votdR').textContent=ref;
    box.hidden=false;
  }
  async function load(){
    try{const c=JSON.parse(localStorage.getItem(KEY)||'null');if(c&&c.date===today()){show(c.ref,c.text);return;}}catch(e){}
    if(typeof sess==='undefined'||!sess)return;
    try{
      const tok=await freshToken();
      const r=await fetch(SB_URL+'/functions/v1/bibel?a=day',{headers:{'apikey':SB_KEY,'Authorization':'Bearer '+tok}});
      if(!r.ok)return;
      const j=await r.json();
      if(!j.text)return;
      try{localStorage.setItem(KEY,JSON.stringify({date:today(),ref:j.reference||'',text:j.text}));}catch(e){}
      show(j.reference||'',j.text);
    }catch(e){}
  }
  load();
  window.addEventListener('kalender-logout',()=>{box.hidden=true;});
})();
