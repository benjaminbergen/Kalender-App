// Gmail-Kachel (nur lesen): die letzten Mails im Posteingang. Anmeldung über Google (kein Server, kein Geheimnis).
(function(){
  const CID='kalender_gcid';
  const SCOPE='https://www.googleapis.com/auth/gmail.readonly';
  let token=null,tokExp=0,msgs=[],busy=false;

  const css=document.createElement('style');
  css.textContent=`
#mlxView{padding-bottom:40px}
.mlxSetup{border:1px solid var(--line);border-radius:12px;padding:14px;margin:8px 0;font-size:14px;color:var(--muted);line-height:1.5}
.mlxSetup input{margin:8px 0;width:100%}
.mlxBtn{display:block;width:100%;border-radius:999px;padding:11px;background:var(--accent);color:var(--bg);font-weight:600;font-size:15px;margin:10px 0}
.mlxRow{display:block;padding:12px 0;border-bottom:1px solid var(--line);color:var(--fg);text-decoration:none}
.mlxFrom{font-size:13px;color:var(--muted);display:flex;justify-content:space-between;gap:8px}
.mlxSub{font-size:15px;margin-top:3px;line-height:1.35}
.mlxSnip{font-size:13px;color:var(--muted);margin-top:3px;line-height:1.4;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.mlxNew .mlxSub{font-weight:700}
.mlxDot{width:7px;height:7px;border-radius:50%;background:#1a73e8;flex:none;align-self:center}
.mlxFoot{font-size:12px;color:var(--muted);margin-top:14px;line-height:1.5}
`;
  document.head.appendChild(css);
  const v=document.createElement('div');
  v.id='mlxView';v.hidden=true;
  v.innerHTML=`
<header class="nav"><span style="width:44px"></span><h1>Mail</h1><button id="mlxRef" aria-label="Aktualisieren" style="width:44px;font-size:20px">↻</button></header>
<div class="bar"><button id="mlxHome" aria-label="Startseite" style="border:1px solid var(--line);border-radius:8px;font-size:14px;flex:none">⌂ Start</button><span id="mlxStat" style="font-size:12px;color:var(--muted);align-self:center"></span></div>
<div id="mlxBody"></div>
<div class="mlxFoot">Nur lesen: die App ändert nichts in deinem Postfach und speichert keine Mails. Ein Tipp öffnet die Mail in Gmail.</div>`;
  document.body.insertBefore(v,document.getElementById('scrim'));

  const cid=()=>localStorage.getItem(CID)||'';
  function status(t){$('mlxStat').textContent=t||'';}
  function loadGIS(){
    return new Promise((res,rej)=>{
      if(window.google&&google.accounts&&google.accounts.oauth2)return res();
      const s=document.createElement('script');
      s.src='https://accounts.google.com/gsi/client';s.async=true;
      s.onload=()=>res();s.onerror=()=>rej(new Error('gis'));
      document.head.appendChild(s);
    });
  }
  // prompt:'none' = still, ohne Fenster; sonst Anmeldefenster von Google.
  async function getToken(interactive){
    if(token&&Date.now()<tokExp-60000)return token;
    await loadGIS();
    return new Promise((res,rej)=>{
      const c=google.accounts.oauth2.initTokenClient({
        client_id:cid(),scope:SCOPE,
        callback:r=>{
          if(r.error){rej(new Error(r.error));return;}
          token=r.access_token;tokExp=Date.now()+(Number(r.expires_in)||3600)*1000;res(token);
        },
        error_callback:e=>rej(new Error(e.type||'popup')),
      });
      c.requestAccessToken({prompt:interactive?'':'none'});
    });
  }
  async function api(path){
    const r=await fetch('https://gmail.googleapis.com/gmail/v1/users/me/'+path,{headers:{'Authorization':'Bearer '+token}});
    if(r.status===401){token=null;throw new Error('auth');}
    if(!r.ok)throw new Error('http '+r.status);
    return r.json();
  }
  const hdr=(m,n)=>{const h=(m.payload&&m.payload.headers)||[];const x=h.find(y=>y.name.toLowerCase()===n.toLowerCase());return x?x.value:'';};
  async function load(){
    busy=true;status('Lade …');
    try{
      const l=await api('messages?q=in%3Ainbox&maxResults=15');
      const ids=l.messages||[];
      const full=await Promise.all(ids.map(m=>api('messages/'+m.id+'?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date').catch(()=>null)));
      msgs=full.filter(Boolean);
      status('Stand '+new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}));
    }catch(e){
      if(e.message==='auth'){status('Anmeldung abgelaufen.');}
      else status('Gmail gerade nicht erreichbar.');
    }
    busy=false;
    render();
  }
  function fromName(f){return f.replace(/<[^>]*>/g,'').replace(/"/g,'').trim()||f;}
  function render(){
    const b=$('mlxBody');b.innerHTML='';
    if(!cid()){
      const d=mk('div','mlxSetup','Einmalig einrichten: Lege in der Google Cloud Console eine OAuth-Client-ID vom Typ „Webanwendung“ an, mit der autorisierten JavaScript-Quelle https://benjaminbergen.github.io und fülle die Gmail-API aus. Dann die Client-ID hier eintragen.');
      const i=document.createElement('input');i.placeholder='Client-ID';i.autocomplete='off';i.autocapitalize='off';i.spellcheck=false;
      const s=mk('button','mlxBtn','Speichern');
      s.onclick=()=>{const x=i.value.trim();if(!x){toast('Bitte Client-ID eintragen.');return;}localStorage.setItem(CID,x);token=null;connect();};
      d.appendChild(i);d.appendChild(s);b.appendChild(d);return;
    }
    if(!token){
      const bt=mk('button','mlxBtn','Mit Google verbinden');
      bt.onclick=connect;b.appendChild(bt);
      if(!msgs.length)return;
    }
    if(!msgs.length){b.appendChild(mk('div','empty','Keine Mails im Posteingang.'));return;}
    msgs.forEach(m=>{
      const a=document.createElement('a');
      a.className='mlxRow'+(((m.labelIds||[]).includes('UNREAD'))?' mlxNew':'');
      a.href='https://mail.google.com/mail/u/0/#inbox/'+m.threadId;a.target='_blank';a.rel='noopener';
      const top=mk('div','mlxFrom');
      const left=mk('span',null,fromName(hdr(m,'From')));left.style.overflow='hidden';left.style.textOverflow='ellipsis';left.style.whiteSpace='nowrap';
      const dt=new Date(hdr(m,'Date'));
      top.appendChild(left);
      top.appendChild(mk('span',null,isNaN(dt)?'':dt.toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})));
      a.appendChild(top);
      a.appendChild(mk('div','mlxSub',hdr(m,'Subject')||'(ohne Betreff)'));
      if(m.snippet)a.appendChild(mk('div','mlxSnip',m.snippet));
      b.appendChild(a);
    });
  }
  async function connect(){
    try{await getToken(true);await load();}
    catch(e){status('Anmeldung abgebrochen.');render();}
  }
  async function silent(){
    try{await getToken(false);await load();}
    catch(e){render();}
  }

  $('mlxHome').onclick=()=>{location.hash='';};
  $('mlxRef').onclick=()=>{if(busy)return;if(token)load();else connect();};
  window.addEventListener('kalender-logout',()=>{msgs=[];token=null;if(!v.hidden)render();});

  MODULES.push({
    id:'mail',name:'Mail',view:'mlxView',
    svg:'<svg viewBox="0 0 24 24"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/></svg>',
    open:()=>{
      if(!cid()){status('');render();return;}
      if(token){load();return;}
      status('');render();silent();
    }
  });
  route();
})();
