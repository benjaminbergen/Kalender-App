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
.spBox{border:1px solid var(--line);border-radius:16px;padding:14px}
.spRow{display:flex;gap:12px;align-items:center}
.spArt{width:64px;height:64px;border-radius:8px;background:var(--line);object-fit:cover;flex:none}
.spTx{min-width:0;flex:1}
.spT{font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.spA{font-size:13px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.spBar{height:3px;background:var(--line);border-radius:2px;margin:12px 0 6px;overflow:hidden}
.spBar>div{height:100%;background:#1db954;width:0}
.spCtl{display:flex;justify-content:center;align-items:center;gap:22px}
.spCtl button{font-size:22px;line-height:1;padding:8px 10px;border-radius:50%}
.spCtl .pp{width:46px;height:46px;border-radius:50%;background:#1db954;color:#fff;display:flex;align-items:center;justify-content:center;font-size:18px;padding:0}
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
        if(j&&j.item){cur={t:j.item.name,a:(j.item.artists||j.item.show&&[j.item.show]||[]).map(x=>x.name).join(', '),img:(j.item.album&&j.item.album.images||j.item.images||[]).slice(-1)[0],playing:!!j.is_playing,pos:j.progress_ms||0,dur:j.item.duration_ms||1,at:Date.now()};msg='';}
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
  function render(){
    box.innerHTML='';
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
      const row=mk('div','spRow');
      const img=document.createElement('img');img.className='spArt';img.alt='';if(cur.img)img.src=cur.img.url;row.appendChild(img);
      const tx=mk('div','spTx');tx.appendChild(mk('div','spT',cur.t));tx.appendChild(mk('div','spA',cur.a));row.appendChild(tx);
      box.appendChild(row);
      const bar=mk('div','spBar');const f=document.createElement('div');bar.appendChild(f);box.appendChild(bar);
      f.style.width=Math.min(100,(cur.pos+(cur.playing?Date.now()-cur.at:0))/cur.dur*100)+'%';
      const c=mk('div','spCtl');
      const pv=mk('button',null,'⏮');pv.setAttribute('aria-label','Zurück');pv.onclick=()=>ctl('/me/player/previous');
      const pp=mk('button','pp',cur.playing?'❚❚':'▶');pp.setAttribute('aria-label',cur.playing?'Pause':'Wiedergabe');pp.onclick=()=>{cur.playing=!cur.playing;ctl(cur.playing?'/me/player/play':'/me/player/pause','PUT');};
      const nx=mk('button',null,'⏭');nx.setAttribute('aria-label','Weiter');nx.onclick=()=>ctl('/me/player/next');
      c.appendChild(pv);c.appendChild(pp);c.appendChild(nx);box.appendChild(c);
    }
    if(msg)box.appendChild(mk('div','spMsg',msg)).style.marginTop=cur?'10px':'0';
    else if(!cur)box.appendChild(mk('div','spMsg','Lade …'));
    const lo=mk('button','spLink','Abmelden');lo.onclick=()=>logout(true);box.appendChild(lo);
  }

  function start(){
    render();
    clearInterval(timer);clearInterval(tick);
    if(tok){poll();timer=setInterval(poll,5000);
      tick=setInterval(()=>{if(cur&&cur.playing&&!hv.hidden){const f=box.querySelector('.spBar>div');if(f)f.style.width=Math.min(100,(cur.pos+Date.now()-cur.at)/cur.dur*100)+'%';}},1000);}
  }
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')poll();});
  window.addEventListener('hashchange',()=>{if(!location.hash)poll();});
  handleRedirect().then(start);
})();
