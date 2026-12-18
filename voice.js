// Sprachsteuerung: Mikrofon-Knopf auf der Startseite, feste Befehle, Antwort wird vorgelesen.
(function(){
  const hv=document.getElementById('homeView');if(!hv)return;
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  const css=document.createElement('style');
  css.textContent=`
#micBtn{position:fixed;right:20px;bottom:calc(20px + env(safe-area-inset-bottom,0px));width:60px;height:60px;border-radius:50%;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.35);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);display:flex;align-items:center;justify-content:center;z-index:6;color:#fff}
#micBtn svg{width:26px;height:26px;fill:none;stroke:#fff;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#micBtn.on{background:#ef4444;border-color:#ef4444;animation:micP 1.2s ease-in-out infinite}
@keyframes micP{0%,100%{transform:scale(1)}50%{transform:scale(1.1)}}
body:not(:has(#homeView:not([hidden]))) #micBtn{display:none}
#micOut{position:fixed;left:16px;right:96px;bottom:calc(20px + env(safe-area-inset-bottom,0px));max-height:45vh;overflow:auto;background:rgba(0,0,0,.6);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.2);border-radius:16px;padding:12px 14px;color:#fff;font-size:15px;line-height:1.45;z-index:6}
#micOut[hidden]{display:none}
#micOut .q{font-size:12px;color:rgba(255,255,255,.65);margin-bottom:4px}
@media (min-width:1000px){#micOut{left:auto;width:420px}}
`;
  document.head.appendChild(css);
  const btn=document.createElement('button');btn.id='micBtn';btn.setAttribute('aria-label','Sprechen');
  btn.innerHTML='<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
  document.body.appendChild(btn);
  const out=document.createElement('div');out.id='micOut';out.hidden=true;document.body.appendChild(out);
  let rec=null,hideT=null;
  const tag=s=>String(s).toLowerCase().replace(/[.,!?]/g,' ').replace(/\s+/g,' ').trim();
  const dstr=d=>d.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'});
  function say(text){
    try{
      speechSynthesis.cancel();
      const u=new SpeechSynthesisUtterance(text);u.lang='de-DE';
      const v=speechSynthesis.getVoices().find(x=>x.lang&&x.lang.startsWith('de'));if(v)u.voice=v;
      speechSynthesis.speak(u);
    }catch(e){}
  }
  function show(q,a){
    out.innerHTML='';
    const x=document.createElement('div');x.className='q';x.textContent=q?'„'+q+'“':'';out.appendChild(x);
    const y=document.createElement('div');y.textContent=a;out.appendChild(y);
    out.hidden=false;clearTimeout(hideT);hideT=setTimeout(()=>{out.hidden=true;},25000);
    say(a);
  }
  function evText(l){return l.filter(x=>!x.h).map(x=>(x.tr||x.time?(x.tr||x.time)+' Uhr ':'')+x.t+(x.loc?' in '+x.loc:'')).join('. ');}
  function today(){
    const l=dayList(new Date());
    const hol=l.filter(x=>x.h).map(x=>x.t);
    const e=evText(l);
    if(!e)return 'Heute steht nichts an.'+(hol.length?' '+hol.join(', ')+'.':'');
    return 'Heute: '+e+'.'+(hol.length?' '+hol.join(', ')+'.':'');
  }
  function tomorrow(){
    const d=new Date();d.setDate(d.getDate()+1);const e=evText(dayList(d));
    return e?'Morgen: '+e+'.':'Morgen steht nichts an.';
  }
  function next(n){
    const t0=new Date(),res=[];
    for(let i=1;i<=730&&res.length<n;i++){
      const d=new Date(t0.getFullYear(),t0.getMonth(),t0.getDate()+i);
      dayList(d).filter(x=>!x.h).forEach(x=>{if(res.length<n)res.push((i===1?'Morgen':i===2?'Übermorgen':dstr(d))+(x.tr||x.time?' um '+(x.tr||x.time)+' Uhr':'')+': '+x.t);});
    }
    return res.length?'Die nächsten Termine. '+res.join('. ')+'.':'Es stehen keine weiteren Termine an.';
  }
  const WX=c=>c===0?'klar':c<=2?'meist sonnig':c===3?'bewölkt':c<=48?'neblig':c<=57?'Nieselregen':c<=67?'Regen':c<=77?'Schnee':c<=82?'Regenschauer':c<=86?'Schneeschauer':'Gewitter';
  function weather(){
    let w=null;try{w=JSON.parse(localStorage.getItem('kalender_wx')||'null');}catch(e){}
    if(!w||!w.cur)return 'Ich habe noch keine Wetterdaten. Öffne einmal die Startseite mit Internet.';
    const d=w.days&&w.days[0];
    return 'In '+w.loc+' sind es gerade '+Math.round(w.cur.t)+' Grad, '+WX(w.cur.code)+'.'+(d?' Heute zwischen '+Math.round(d.min)+' und '+Math.round(d.max)+' Grad'+(d.rain!=null?', Regenwahrscheinlichkeit '+d.rain+' Prozent':'')+'.':'');
  }
  function verse(){
    let c=null;try{c=JSON.parse(localStorage.getItem('kalender_votd')||'null');}catch(e){}
    return c&&c.text?'Vers des Tages, '+c.ref+': '+c.text:'Der Vers des Tages ist noch nicht geladen.';
  }
  function tasks(){
    let T=[];try{T=JSON.parse(localStorage.getItem('kalender_tasks')||'[]');}catch(e){}
    const o=T.filter(t=>!t.done);
    if(!o.length)return 'Du hast keine offenen Aufgaben.';
    return 'Du hast '+o.length+' offene Aufgabe'+(o.length>1?'n':'')+'. '+o.slice(0,6).map(t=>t.title).join('. ')+'.';
  }
  function addTask(title){
    const f=document.getElementById('aForm'),i=document.getElementById('aIn');
    if(!f||!i)return 'Die Aufgaben sind noch nicht bereit.';
    title=title.charAt(0).toUpperCase()+title.slice(1);
    i.value=title;f.dispatchEvent(new Event('submit',{cancelable:true,bubbles:true}));
    return 'Aufgabe angelegt: '+title+'.';
  }
  function handle(raw){
    const q=tag(raw);
    let m=q.match(/^(?:neue aufgabe|aufgabe hinzufügen|aufgabe|füge aufgabe hinzu|erinnere mich an|merk dir)\s+(.+)$/);
    if(m)return addTask(m[1]);
    if(/aufgaben|to do|todo/.test(q))return tasks();
    if(/übermorgen/.test(q)){const d=new Date();d.setDate(d.getDate()+2);const e=evText(dayList(d));return e?'Übermorgen: '+e+'.':'Übermorgen steht nichts an.';}
    if(/morgen/.test(q)&&!/guten morgen/.test(q))return tomorrow();
    if(/nächste|nächsten|als nächstes|termine|kalender/.test(q)&&!/heute/.test(q))return next(3);
    if(/heute|steht an|was habe ich|was ist los/.test(q))return today();
    if(/wetter|temperatur|regnet|regen|draußen/.test(q))return weather();
    if(/vers|bibel|bibelvers/.test(q))return verse();
    if(/uhrzeit|wie spät|uhr ist/.test(q)){const d=new Date();return 'Es ist '+d.getHours()+' Uhr '+String(d.getMinutes()).padStart(2,'0')+'.';}
    if(/datum|welcher tag|welchen tag/.test(q))return 'Heute ist '+new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+'.';
    if(/hilfe|was kannst du/.test(q))return 'Du kannst fragen: Was steht heute an? Was steht morgen an? Nächste Termine. Wie ist das Wetter? Vers des Tages. Meine Aufgaben. Oder: Neue Aufgabe, und dann den Text.';
    return 'Das habe ich nicht verstanden. Sag zum Beispiel: Was steht heute an, nächste Termine, Wetter, Vers des Tages oder neue Aufgabe.';
  }
  function stop(){btn.classList.remove('on');try{rec&&rec.stop();}catch(e){}rec=null;}
  btn.onclick=e=>{
    e.stopPropagation();
    if(btn.classList.contains('on')){stop();return;}
    if(!SR){show('','Spracherkennung gibt es in diesem Browser nicht. Du kannst trotzdem tippen: „Hilfe“ geht hier nicht, aber Safari auf dem iPad sollte es können.');return;}
    try{speechSynthesis.cancel();}catch(e2){}
    rec=new SR();rec.lang='de-DE';rec.interimResults=false;rec.maxAlternatives=1;rec.continuous=false;
    let got=false;
    rec.onresult=ev=>{got=true;const t=ev.results[0][0].transcript;show(t,handle(t));};
    rec.onerror=ev=>{got=true;const er=ev.error;show('',er==='not-allowed'||er==='service-not-allowed'?'Das Mikrofon ist nicht erlaubt. Erlaube es in den iPad-Einstellungen für Safari und die Spracherkennung (Diktierfunktion muss an sein).':er==='no-speech'?'Ich habe nichts gehört.':'Fehler bei der Spracherkennung: '+er);stop();};
    rec.onend=()=>{btn.classList.remove('on');if(!got)show('','Ich habe nichts verstanden. Versuch es nochmal.');};
    try{rec.start();btn.classList.add('on');out.hidden=true;}catch(err){show('','Das Mikrofon konnte nicht starten.');}
  };
  window.__voice={handle};
})();
