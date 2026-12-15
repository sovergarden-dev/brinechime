// The same selection and confirmation path drives human input and the gallery replays.
(function (B) {
  function handleMouseAndKeys(event) {
    if(event.type==='contextmenu'){event.preventDefault();if(!queue.length)back();return;}
    if(event.type==='pointermove')return;
    const key=event.type==='keydown'?event.key.toLowerCase():'';
    if(key && !['1','2','3','tab','enter',' ','escape','arrowleft','arrowright','arrowup','arrowdown','e','g','r','h','p','m'].includes(key))return;
    if(key)event.preventDefault();
    if(event.repeat || (event.type==='click' && event.detail>1 && lastCommit+330>performance.now()))return;
    if(key==='m'){clearConfirm();toggleSound();return;}
    if(queue.length){if(key===' ' || event.type==='click'){flush();lastCommit=performance.now();}return;}
    if(key==='p' && requested && window.__shotReady){download();return;}
    const rect=canvas.getBoundingClientRect(),x=(event.clientX-rect.left)*1280/rect.width,y=(event.clientY-rect.top)*800/rect.height;
    const hit=(left,top,w,h)=>event.type==='click' && x>=left && x<left+w && y>=top && y<top+h;
    if(help && hit(394,580,178,43)){toggleSound();return;}
    if(help){
      if(key==='h'||key==='escape'||hit(916,580,178,43))help=false;
      else if(key==='arrowright'||hit(701,580,178,43))guidePage=(guidePage+1)%B.guidePages.length;
      else if(key==='arrowleft'||hit(177,580,178,43))guidePage=(guidePage+B.guidePages.length-1)%B.guidePages.length;
      return;
    }
    if(key==='h'||hit(955,752,125,40)){clearConfirm();help=true;guidePage=0;return;}
    if(s.result){
      if(key==='r'||key==='enter'||hit(364,B.bannerTop(s)+166,232,46)||hit(1091,752,162,40))reset();
      return;
    }
    if(key==='r'||hit(1091,752,162,40)){if(confirmTwice('restart'))reset();return;}
    if(key==='e'||hit(1108,680,144,44)){if(confirmTwice('end'))commit('end');return;}
    if(key==='escape'){back();return;}
    clearConfirm();
    if(key==='g'||hit(956,680,144,44)){commit('guard');return;}
    if(['1','2','3'].includes(key)){select(s.units[+key-1]);return;}
    if(key==='tab'){
      const ready=s.units.filter(u=>u.crew && u.hp && !u.acted);
      select(ready[(ready.indexOf(current())+1)%ready.length]);return;
    }
    if(key.startsWith('arrow')){
      const delta={arrowleft:-1,arrowright:1,arrowup:-10,arrowdown:10}[key],n=cursor+delta;
      if(B.neighbors(cursor).includes(n))cursor=n;
      keyboard=true;return;
    }
    if(key==='enter' && aim){commit('strike');return;}
    if(key==='enter'||key===' '){pressTile(cursor);return;}
    if(hit(40,114,880,616)){
      keyboard=false;cursor=Math.floor((y-114)/88)*10+Math.floor((x-40)/88);pressTile(cursor);
    }else if(hit(443,29,168,51))select(s.units[Math.min(2,Math.floor((x-443)/57))]);
  }
  const canvas=document.querySelector('canvas'),c=canvas.getContext('2d'),params=new URLSearchParams(location.search);
  const requested=params.get('shot'),motion=matchMedia('(prefers-reduced-motion: reduce)'),quality=Number(params.get('export')||88)/100;
  let s,chosen,dest,aim,cursor,keyboard=false,help=false,confirm='',expires=0,flash=null,queue=[],until=0,lastCommit=-Infinity,error='',rehearsing=false;
  let endPreview=null,guidePage=0,audioContext=null,soundEnabled=false,lastVoiced=null;
  let comparison=null;
  const icon=document.createElement('link');icon.rel='icon';icon.href='data:,';document.head.append(icon);
  function current(){return B.byId(s,chosen);}
  function clearConfirm(){confirm='';expires=0;endPreview=null;}
  function confirmTwice(kind){
    const now=performance.now();
    if(confirm===kind && now<expires){clearConfirm();return true;}
    confirm=kind;expires=now+3000;
    endPreview=kind==='end'?B.previewEndTurn(s):null;
    return false;
  }
  function warn(text,pos=cursor){flash={text,pos,expires:performance.now()+1200};if(rehearsing)throw Error(text+' at '+B.label(pos));}
  function select(u){
    if(!u || !u.hp || u.acted){if(u)warn(u.acted?'ALREADY ACTED':'CREW LOST',u.pos);return;}
    chosen=u.id;dest=cursor=u.pos;aim=null;flash=null;clearConfirm();
  }
  function back(){
    if(help){help=false;return;}
    if(confirm){clearConfirm();return;}
    if(aim){aim=null;return;}
    dest=cursor=current()?.pos ?? cursor;flash=null;
  }
  function reset(){
    s=B.newState();queue=[];help=false;clearConfirm();flash=null;keyboard=false;select(s.units[0]);
  }
  function pressTile(p){
    const u=B.unitAt(s,p);
    if(u?.crew){select(u);if(!u.acted)chime('select');return;}
    if(u){
      const f=B.previewDamage(s,{unit:current(),target:u,dest});
      if(f.reason){warn(f.reason,p);return;}
      if(aim===u.id)commit('strike');else {
        aim=u.id;flash=null;
        comparison=B.compareStrikeAndGuard(s,{id:chosen,dest,target:aim});
      }
    }else if(B.reachableTiles(s,current()).cells.includes(p)){dest=p;aim=null;flash=null;chime('move');}
    else warn(B.tiles[p]==='deep'?'DEEP · BLOCKED':'TOO FAR',p);
  }
  function commit(action){
    if(!B.command(s,{id:chosen,dest,target:aim,action})){warn('INVALID ORDER');return;}
    lastCommit=performance.now();aim=null;clearConfirm();flash=null;keyboard=false;
    queue=rehearsing?[]:s.events.slice();until=0;
    const next=s.units.find(u=>u.crew && u.hp && !u.acted);
    if(next)select(next);
    if(queue.length)until=performance.now()+duration(queue[0]);
  }
  function duration(e){return motion.matches && e.kind!=='intent'?0:e.ms;}
  function flush(){queue=[];until=0;}
  function view(){
    const event=queue[0],state=event?.state||s;
    const unit=B.byId(state,event?.unit||chosen)||state.units[0],target=!event && aim?B.byId(state,aim):null;
    const to=event?unit.pos:dest;
    const progress=event && !motion.matches?Math.max(0,Math.min(1,1-(until-performance.now())/event.ms)):1;
    return {s:state,unit,dest:to,target,progress,forecast:target?B.previewDamage(state,{unit,target,dest:to}):null,
      walk:B.reachableTiles(state,unit),event,cursor,keyboard,confirm,flash,endPreview,
      comparison:target && !confirm ? comparison : null,ending:B.finalBeat(state)};
  }
  function summary(){
    const v=view();return {scene:requested,round:s.round,phase:s.phase,result:s.result,reason:s.reason,selected:chosen,
      dest:B.label(dest),target:aim,forecast:v.forecast,comparison:v.comparison,ending:v.ending,
      units:s.units.map(u=>({id:u.id,pos:B.label(u.pos),hp:u.hp,acted:u.acted,echo:u.echo,guard:u.guard}))};
  }
  function paint(){
    const scale=requested?1:Math.min(devicePixelRatio||1,2);
    if(canvas.width!==1280*scale || canvas.height!==800*scale){canvas.width=Math.round(1280*scale);canvas.height=Math.round(800*scale);}
    c.setTransform(canvas.width/1280,0,0,canvas.height/800,0,0);c.fillStyle='#0a1930';c.fillRect(0,0,1280,800);
    const v=view();B.boardBase(c);B.drawRangeOverlays(c,v);B.drawTurnOrderBar(c,v);B.drawPanels(c,v);
    if(v.s.result)B.drawResult(c,v.s);if(help)B.drawHelp(c,guidePage,soundEnabled);
    if(error){c.fillStyle='#802536';c.fillRect(30,330,1220,90);B.letters(c,error.slice(0,89),45,384,22);}
    const guideLabel=help?'Field guide, '+B.guidePages[guidePage].title+', sound '+(soundEnabled?'on':'off'):'';
    const projectionLabel=endPreview?endPreview.crew.map(row=>row.name+' '+row.before+' to '+row.after).join(', '):'';
    const label=[v.s.phase,'round '+v.s.round,v.s.result,B.short(v.unit),B.label(v.dest),v.target?B.short(v.target):'',confirm,projectionLabel,flash?.text,guideLabel,v.event?.kind,v.event?.text,B.footerMessage(v)].filter(Boolean).join(', ');
    if(canvas.getAttribute('aria-label')!==label)canvas.setAttribute('aria-label',label);
  }
  function tick(now){
    if(confirm && now>=expires)clearConfirm();
    if(flash && now>=flash.expires)flash=null;
    while(queue.length && now>=until){queue.shift();if(queue.length)until+=duration(queue[0]);}
    const voice=queue[0] || s.result || null;
    if(voice!==lastVoiced){
      lastVoiced=voice;
      if(voice)chime(typeof voice==='string'?voice:voice.kind);
    }
    paint();requestAnimationFrame(tick);
  }
  const motifs = {
    select:[[440,0,.07]],
    move:[[330,0,.055]],
    hit:[[155,0,.11],[104,.04,.12]],
    push:[[220,0,.08],[147,.05,.14]],
    guard:[[349,0,.12],[523,.03,.13]],
    tide:[[392,0,.25],[587,.055,.32]],
    VICTORY:[[392,0,.18],[494,.12,.18],[587,.24,.2],[784,.38,.35]],
    DEFEAT:[[311,0,.24],[262,.17,.23],[196,.36,.35]]
  };
  function toggleSound(){
    if(requested!==null)return;
    if(soundEnabled){soundEnabled=false;audioContext?.suspend().catch(()=>{});return;}
    try{
      audioContext ||= new AudioContext();
      soundEnabled=true;
      audioContext.resume().then(()=>{if(soundEnabled)chime('select');},()=>{soundEnabled=false;});
    }catch{soundEnabled=false;}
  }
  function chime(cue){
    const notes=motifs[cue];
    if(!soundEnabled || requested!==null || !notes || audioContext?.state!=='running')return;
    for(const [pitch,delay,length] of notes){
      const start=audioContext.currentTime+delay,stop=start+length;
      const bell=audioContext.createOscillator(), gain=audioContext.createGain();
      bell.type=cue==='hit'?'triangle':'sine';
      bell.frequency.setValueAtTime(pitch,start);
      gain.gain.setValueAtTime(.0001,start);
      gain.gain.exponentialRampToValueAtTime(.065,start+.008);
      gain.gain.exponentialRampToValueAtTime(.0001,stop);
      bell.connect(gain);gain.connect(audioContext.destination);
      bell.onended=()=>{bell.disconnect();gain.disconnect();};
      bell.start(start);bell.stop(stop);
    }
  }
  function data(name,value){const output=document.createElement('output');output.hidden=true;output.dataset.field=name;output.textContent=value;document.body.append(output);}
  function download(){
    const a=document.createElement('a');a.href=canvas.toDataURL('image/jpeg',quality);
    a.download=({push:'01-push',echo:'02-echo',victory:'03-victory',defeat:'defeat'})[requested]+'.jpg';a.click();
  }
  function scene(){
    let step='';
    const click=p=>{
      const [x,y]=B.center(p),r=canvas.getBoundingClientRect();
      canvas.dispatchEvent(new MouseEvent('click',{clientX:r.left+x*r.width/1280,clientY:r.top+y*r.height/800,bubbles:true}));
    };
    const key=k=>window.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
    function order(id,to,target,aimOnly=false){
      step=[id,to,target||'guard'].join(' ');
      click(B.byId(s,id).pos);
      if(chosen!==id)throw Error('Cannot select '+id);
      if(B.tile(to)!==current().pos)click(B.tile(to));
      if(dest!==B.tile(to))throw Error('Destination mismatch');
      if(target){click(B.byId(s,target).pos);if(aim!==target)throw Error('Target mismatch');if(!aimOnly)key('Enter');}
      else key('g');
      if(!aimOnly && !s.events?.some(e=>e.unit===id && e.kind===(target?'hit':'guard')))throw Error('Order did not resolve');
    }
    try{
      rehearsing=true;
      if(!['push','echo','victory','defeat'].includes(requested))throw Error('Unknown scene');
      if(requested==='defeat'){
        for(let n=1;n<=8;n++){step='end round '+n;key('e');key('e');}
      }else{
        order('Kito','C2','T2');order('Luma','E6','T3');order('Oru','D4','T1',requested==='push');
        if(requested!=='push'){
          order('Luma','E5','T4');order('Kito','D3','T4',requested==='echo');
          if(requested==='victory'){
            order('Oru','E3','T2');order('Luma','D5','T3');order('Oru','F4','T3');order('Kito','D3');
            order('Oru','H4','Knell');order('Kito','F4','Knell');order('Luma','F5');order('Luma','H5','Knell');order('Kito','F4','Knell');
          }
        }
      }
      const a=summary(),expected={push:[1,'CREW','', 'T1','D4',3],echo:[2,'CREW','','T4','D3',5],victory:[5,'CREW','VICTORY',null,'H4',null],defeat:[8,'FOES','DEFEAT',null,'B4',null]}[requested];
      if(JSON.stringify([a.round,a.phase,a.result,a.target,a.dest,a.forecast?.damage??null])!==JSON.stringify(expected))throw Error('Scene validation failed');
      const positions={push:'B4 C2 E6 E4 G2 G6 H4 I4',echo:'D4 C2 E5 F4 E2 F6 F4 I4',victory:'H4 F4 H5 F4 E2 F5 F4 I4'};
      const health={push:'12 7 9 6 3 4 6 16',echo:'12 7 6 0 3 4 4 16',victory:'8 3 2 0 0 0 0 0',defeat:'2 0 2 6 6 6 6 13'};
      if(a.units.map(u=>u.hp).join(' ')!==health[requested] || (positions[requested] && a.units.map(u=>u.pos).join(' ')!==positions[requested]))throw Error('Unit state mismatch');
      const flags=name=>a.units.filter(u=>u[name]).map(u=>u.id).join(' ');
      if(requested!=='defeat' && (flags('acted')!==({push:'Kito Luma',echo:'Luma',victory:'Kito Luma'})[requested] ||
          flags('echo')!==({push:'T3',echo:'T4',victory:''})[requested]))throw Error('Status mark mismatch');
      if(requested==='push' && (a.forecast.after!==3 || a.forecast.push!==B.tile('F4') || a.forecast.afterTide!==0))throw Error('Shove forecast mismatch');
      if(requested==='echo' && (a.forecast.echo!==2 || a.forecast.after!==0))throw Error('Echo forecast mismatch');
      if(requested==='defeat' && a.reason!=='ROUND LIMIT')throw Error('Defeat reason mismatch');
      paint();window.__shotReady=true;data('state',JSON.stringify({ok:true,...a}));
      if(params.has('export'))data('jpeg',canvas.toDataURL('image/jpeg',quality));
    }catch(e){error='Replay failed · '+step+' · '+e.message;window.__shotReady=false;paint();data('state',JSON.stringify({ok:false,error}));}
    finally{rehearsing=false;}
  }
  reset();
  canvas.addEventListener('click',handleMouseAndKeys);canvas.addEventListener('contextmenu',handleMouseAndKeys);
  window.addEventListener('keydown',handleMouseAndKeys);
  if(requested!==null)scene();else paint();
  requestAnimationFrame(tick);
})(window.BRINECHIME ||= {});
