// Spotify-Karte rechts auf der Startseite: zeigt, was läuft, und steuert Play/Pause/Weiter/Zurück.
// Anmeldung per PKCE (kein Geheimnis in der App); die Client-ID trägst du einmal selbst ein.
(function(){
  const hv=document.getElementById('homeView');
  if(!hv)return;
  const SCOPE='user-read-currently-playing user-read-playback-state user-modify-playback-state';
  const API='https://api.spotify.com/v1';
  const REDIR=location.origin+location.pathname;
  const ls=(k)=>{try{return localStorage.getItem(k)||'';}catch(e){return '';}};
  const lset=(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){}};
  let tok=null;try{tok=JSON.parse(ls('sp_tok')||'null');}catch(e){}
  let cur=null,msg='',timer=null,busy=false,tick=null;

  const css=document.createElement('style');
  css.textContent=`
.homeRight{padding-bottom:28px;position:relative;z-index:1}
@media (min-width:1000px){.homeRight{position:fixed;right:32px;top:96px;width:280px;padding:0}}
.spBox{position:relative;overflow:hidden;border:1px solid var(--line);border-radius:20px;padding:16px;isolation:isolate}
.spBg{position:absolute;inset:-30px;z-index:-1;background-size:cover;background-position:center;filter:blur(34px) saturate(1.6);opacity:.5;transform:scale(1.2)}
.spBox.has{border-color:transparent;box-shadow:0 10px 34px rgba(0,0,0,.28)}
.spBox.has::after{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(0,0,0,.05),rgba(0,0,0,.38))}
.spBox.has .spT,.spBox.has .spA,.spBox.has .spTm,.spBox.has .spCtl button{color:#fff}
.spBox.has .spA,.spBox.has .spTm,.spBox.has .spLink{color:rgba(255,255,255,.72)}
.spRow{display:flex;gap:14px;align-items:center}
.spArt{width:92px;height:92px;border-radius:12px;background:var(--line);object-fit:cover;flex:none;box-shadow:0 8px 22px rgba(0,0,0,.45)}
.spTx{min-width:0;flex:1}
.spT{font-size:17px;font-weight:700;letter-spacing:-.01em;line-height:1.2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.spA{font-size:14px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:4px}
.spBar{height:4px;background:rgba(127,127,127,.35);border-radius:3px;margin:16px 0 6px;overflow:hidden}
.spBar>div{height:100%;background:#fff;border-radius:3px;width:0}
.spBox:not(.has) .spBar>div{background:#1db954}
.spTm{display:flex;justify-content:space-between;font-size:11px;color:var(--muted);font-variant-numeric:tabular-nums}
.spCtl{display:flex;justify-content:center;align-items:center;gap:26px;margin-top:8px}
.spCtl button{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--fg);padding:0}
.spCtl button svg{width:24px;height:24px;fill:currentColor}
.spCtl .pp{width:58px;height:58px;background:#fff;color:#111;box-shadow:0 6px 18px rgba(0,0,0,.35)}
.spCtl .pp svg{width:28px;height:28px}
.spBox.has .spCtl .pp{color:#111}
.spEq{position:absolute;top:12px;right:14px;display:flex;gap:2px;align-items:flex-end;height:14px}
.spEq i{display:block;width:3px;background:#1db954;border-radius:1px;height:4px}
.spEq.on i{animation:spq .9s ease-in-out infinite}
.spEq.on i:nth-child(2){animation-delay:.25s}.spEq.on i:nth-child(3){animation-delay:.5s}
@keyframes spq{0%,100%{height:4px}50%{height:14px}}
.spMsg{font-size:13px;color:var(--muted);line-height:1.45}
.spBox input{width:100%;margin:8px 0;border:1px solid var(--line);border-radius:8px;padding:9px;font-size:14px;background:var(--bg);color:var(--fg)}
.spBtn{display:block;width:100%;border-radius:999px;padding:10px;background:#1db954;color:#fff;font-weight:600;font-size:14px;margin-top:6px}
.spLink{font-size:12px;color:var(--muted);text-decoration:underline;margin-top:10px;display:inline-block}
`;
  document.head.appendChild(css);
  const wrap=document.createElement('div');wrap.className='homeRight';
  wrap.innerHTML='<h2 class="todayH">Spotify</h2><div class="spBox" id="spBox"></div>';
  hv.appendChild(wrap);
  const box=wrap.querySelector('#spBox');

  // ---- PKCE ----
  const b64u=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  function rnd(n){const a=new Uint8Array(n);crypto.getRandomValues(a);return b64u(a).slice(0,n);}
  async function login(){
    const cid=ls('sp_cid');if(!cid)return;
    const ver=rnd(64),st=rnd(16);
    lset('sp_ver',ver);lset('sp_state',st);
    const ch=b64u(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ver)));
    const q=new URLSearchParams({client_id:cid,response_type:'code',redirect_uri:REDIR,scope:SCOPE,code_challenge_method:'S256',code_challenge:ch,state:st});
    location.href='https://accounts.spotify.com/authorize?'+q;
  }
  async function tokenReq(params){
    const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(params)});
    const j=await r.json();
    if(!r.ok||!j.access_token)throw new Error(j.error_description||j.error||'Anmeldung fehlgeschlagen');
    tok={access:j.access_token,refresh:j.refresh_token||(tok&&tok.refresh)||'',exp:Date.now()+(j.expires_in||3600)*1000-60000};
    lset('sp_tok',JSON.stringify(tok));
  }
  async function handleRedirect(){
    const p=new URLSearchParams(location.search);
    if(!p.has('code')&&!p.has('error'))return;
    const code=p.get('code'),st=p.get('state'),err=p.get('error');
    history.replaceState(null,'',location.pathname+location.hash);
    if(err){msg='Anmeldung abgebrochen.';return;}
    if(st!==ls('sp_state')){msg='Anmeldung ungültig (State). Bitte nochmal.';return;}
    try{
      await tokenReq({grant_type:'authorization_code',code:code,redirect_uri:REDIR,client_id:ls('sp_cid'),code_verifier:ls('sp_ver')});
      msg='';
    }catch(e){msg=String(e.message||e);}
    lset('sp_ver',null);lset('sp_state',null);
  }
  async function access(){
    if(!tok)return null;
    if(Date.now()<tok.exp)return tok.access;
    try{await tokenReq({grant_type:'refresh_token',refresh_token:tok.refresh,client_id:ls('sp_cid')});return tok.access;}
    catch(e){logout(true);return null;}
  }
  function logout(keepCid){tok=null;lset('sp_tok',null);cur=null;if(!keepCid)lset('sp_cid',null);render();}

  async function api(path,method,body){
    const a=await access();if(!a)return null;
    const r=await fetch(API+path,{method:method||'GET',headers:{'Authorization':'Bearer '+a,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
    return r;
  }
  async function poll(){
    if(busy||!tok||hv.hidden||document.visibilityState!=='visible')return;
    busy=true;
    try{
      const r=await api('/me/player','GET');
      if(!r)return;
      if(r.status===204){cur=null;msg='Gerade nichts aktiv. Starte Spotify auf einem Gerät.';}
      else if(r.ok){const j=await r.json();
        if(j&&j.item){cur={t:j.item.name,a:(j.item.artists||j.item.show&&[j.item.show]||[]).map(x=>x.name).join(', '),img:(()=>{const im=(j.item.album&&j.item.album.images)||j.item.images||[];return im[1]||im[0]||null;})(),playing:!!j.is_playing,pos:j.progress_ms||0,dur:j.item.duration_ms||1,at:Date.now()};msg='';}
        else{cur=null;msg='Gerade nichts aktiv. Starte Spotify auf einem Gerät.';}}
      else if(r.status===401){await access();}
      else if(r.status===429){msg='Spotify bremst gerade, kurz warten.';}
      else{
        let d='';try{const j=await r.json();d=(j&&j.error&&(j.error.message||j.error.reason||j.error))||'';}catch(e){}
        msg='Spotify meldet Fehler '+r.status+(d?': '+d:'')+'.';
        if(r.status===403)msg+=' Mögliche Gründe: dein Konto steht nicht unter „User Management“ der Spotify-App (genau die E-Mail deines Spotify-Kontos), oder die Client-ID gehört zu einer anderen App.';
      }
    }catch(e){msg='Spotify nicht erreichbar.';}
    busy=false;render();
  }
  async function ctl(path,method){
    try{
      const r=await api(path,method||'POST');
      if(r&&r.status===403)msg='Steuern geht nur mit Spotify Premium.';
      else if(r&&r.status===404)msg='Kein aktives Gerät. Öffne Spotify auf einem Gerät.';
      else msg='';
    }catch(e){msg='Spotify nicht erreichbar.';}
    setTimeout(poll,500);render();
  }

  // ---- Anzeige ----
  const fmtT=ms=>{const t=Math.max(0,Math.floor(ms/1000));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
  const curPos=()=>cur?Math.min(cur.dur,cur.pos+(cur.playing?Date.now()-cur.at:0)):0;
  function paint(){
    if(!cur)return;
    const f=box.querySelector('.spBar>div'),t=box.querySelector('.spTm span');
    if(f)f.style.width=(curPos()/cur.dur*100)+'%';
    if(t)t.textContent=fmtT(curPos());
  }
  function render(){
    box.innerHTML='';box.classList.remove('has');
    const cid=ls('sp_cid');
    if(!cid){
      box.appendChild(mk('div','spMsg','Verbinde Spotify: Lege auf developer.spotify.com/dashboard eine App an (Web API), trage als Redirect-URI genau diese Adresse ein und füge hier die Client-ID ein:'));
      const u=mk('div','spMsg',REDIR);u.style.cssText='margin:8px 0;word-break:break-all;color:var(--fg);user-select:all';box.appendChild(u);
      const i=document.createElement('input');i.placeholder='Client-ID';i.autocapitalize='none';i.autocorrect='off';i.spellcheck=false;box.appendChild(i);
      const b=mk('button','spBtn','Speichern');b.onclick=()=>{const v=i.value.trim();if(!/^[a-f0-9]{32}$/i.test(v)){msg='Die Client-ID hat 32 Zeichen (0-9, a-f).';render();return;}lset('sp_cid',v);msg='';render();};box.appendChild(b);
      if(msg)box.appendChild(mk('div','spMsg',msg));
      return;
    }
    if(!tok){
      box.appendChild(mk('div','spMsg','Melde dich bei Spotify an, damit die App zeigt, was läuft.'));
      const b=mk('button','spBtn','Mit Spotify anmelden');b.onclick=login;box.appendChild(b);
      if(msg)box.appendChild(mk('div','spMsg',msg)).style.marginTop='8px';
      const l=mk('button','spLink','Client-ID ändern');l.onclick=()=>{lset('sp_cid',null);render();};box.appendChild(l);
      return;
    }
    if(cur){
      if(cur.img){box.classList.add('has');const bg=mk('div','spBg');bg.style.backgroundImage='url("'+cur.img.url+'")';box.appendChild(bg);}
      const eq=mk('div','spEq'+(cur.playing?' on':''));eq.innerHTML='<i></i><i></i><i></i>';box.appendChild(eq);
      const row=mk('div','spRow');
      const img=document.createElement('img');img.className='spArt';img.alt='';if(cur.img)img.src=cur.img.url;row.appendChild(img);
      const tx=mk('div','spTx');tx.appendChild(mk('div','spT',cur.t));tx.appendChild(mk('div','spA',cur.a));row.appendChild(tx);
      box.appendChild(row);
      const bar=mk('div','spBar');const f=document.createElement('div');bar.appendChild(f);box.appendChild(bar);
      const tm=mk('div','spTm');tm.appendChild(mk('span','',''));tm.appendChild(mk('span','',fmtT(cur.dur)));box.appendChild(tm);
      paint();
      const IC={prev:'<path d="M6 5h2v14H6zM20 5v14L9 12z"/>',next:'<path d="M16 5h2v14h-2zM4 5v14l11-7z"/>',play:'<path d="M8 5v14l11-7z"/>',pause:'<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>'};
      const bt=(cls,ic,lab,fn)=>{const b=mk('button',cls);b.innerHTML='<svg viewBox="0 0 24 24">'+IC[ic]+'</svg>';b.setAttribute('aria-label',lab);b.onclick=fn;return b;};
      const c=mk('div','spCtl');
      c.appendChild(bt('','prev','Zurück',()=>ctl('/me/player/previous')));
      c.appendChild(bt('pp',cur.playing?'pause':'play',cur.playing?'Pause':'Wiedergabe',()=>{cur.playing=!cur.playing;cur.pos=curPos();cur.at=Date.now();ctl(cur.playing?'/me/player/play':'/me/player/pause','PUT');}));
      c.appendChild(bt('','next','Weiter',()=>ctl('/me/player/next')));
      box.appendChild(c);
    }
    if(msg)box.appendChild(mk('div','spMsg',msg)).style.marginTop=cur?'10px':'0';
    else if(!cur)box.appendChild(mk('div','spMsg','Lade …'));
    const lo=mk('button','spLink','Abmelden');lo.onclick=()=>logout(true);box.appendChild(lo);
  }

  function start(){
    render();
    clearInterval(timer);clearInterval(tick);
    if(tok){poll();timer=setInterval(poll,5000);
      tick=setInterval(()=>{if(cur&&cur.playing&&!hv.hidden)paint();},1000);}
  }
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')poll();});
  window.addEventListener('hashchange',()=>{if(!location.hash)poll();});
  handleRedirect().then(start);
  // ---- Farbverlauf der Cover-Farbe über die ganze Startseite ----
  const glow=document.createElement('div');glow.id='spGlow';
  glow.style.cssText='position:fixed;inset:-40px;z-index:0;pointer-events:none;background-size:cover;background-position:center;filter:blur(70px) saturate(1.5);opacity:0;transition:opacity .8s ease;';
  document.body.appendChild(glow);
  const glowCss=document.createElement('style');glowCss.textContent='#homeView{z-index:1}';document.head.appendChild(glowCss);
  let glowUrl='';
  function glowUpdate(){
    const on=!!(cur&&cur.playing&&cur.img&&!location.hash);
    const url=on?cur.img.url:'';
    if(url!==glowUrl){glowUrl=url;glow.style.backgroundImage=url?'url("'+url+'")':'none';}
    glow.style.opacity=on?'.45':'0';
  }
  setInterval(glowUpdate,1000);
  window.addEventListener('hashchange',glowUpdate);
})();
