// Panels read the same forecast and playback snapshot that the board displays.
(function (B) {
  function drawTurnOrderBar(ctx, view) {
    const c=ctx,{s,unit}=view;
    c.fillStyle='#112b43';c.fillRect(0,0,1280,87);rule(c,0,86,1280,'#927d55');
    B.letters(c,'BRINECHIME',24,52,34,'#fff1ce','left',800,true);
    B.letters(c,'TURN ORDER',286,54,22,'#bad3ce');
    const start=443;
    c.save();c.translate(start,0);c.scale(.86,1);B.letters(c,'CREW · ANY ORDER',0,22,20,'#99e4d5');c.restore();
    B.letters(c,'TIDE',start+172,22,20,'#ffd079');
    B.letters(c,'FOES',start+232,22,20,'#ffa395');
    const lineup=[...s.units.slice(0,3),null,...s.units.slice(3)];
    lineup.forEach((u,i)=>{
      const x=start+i*57;
      c.fillStyle=u?(u.crew?'#194751':'#442e40'):'#514334';c.fillRect(x,29,54,51);
      const selected=u && u===unit && !s.result;
      c.strokeStyle=selected?'#ffc95b':u?.crew?'#386467':'#705058';c.lineWidth=selected?3:1;c.strokeRect(x+1,30,52,49);
      c.save();c.translate(x+27,55);
      if(u){c.globalAlpha=u.hp?1:.32;c.scale(.59,.59);B.drawUnitSilhouette(c,u);}else bell(c);
      c.restore();
      if(u?.id.startsWith('T')){
        c.fillStyle='#4a2736';c.fillRect(x+32,54,20,23);
        B.letters(c,u.id.slice(1),x+42,74,20,u.hp?'#ffddc4':'#a68c8a','center');
      }
      if(u && !u.hp){c.strokeStyle='#c1afad';c.lineWidth=3;c.beginPath();c.moveTo(x+6,73);c.lineTo(x+48,35);c.stroke();}
      else if(u?.acted){c.fillStyle='#173c3c';c.fillRect(x+31,28,23,23);B.letters(c,'✓',x+43,48,22,'#caffd2','center');}
    });
    B.letters(c,'ROUND '+s.round+'/8',1248,45,34,'#fff1ce','right',800);
    B.letters(c,s.phase==='TIDE'?'TIDE':s.phase+' PHASE',1247,73,22,'#abc9c6','right');
  }
  function bell(c){
    const p=new Path2D('M-16 9 Q-10 1 -10 -7 Q-9 -18 0 -18 Q11 -17 11 -6 Q11 2 17 9 Z');
    c.fillStyle='#ffc95b';c.fill(p);c.strokeStyle='#312c2f';c.lineWidth=2;c.stroke(p);
    c.fillRect(-3,-21,6,5);c.beginPath();c.arc(0,11,4,0,Math.PI);c.fill();
  }
  function rule(c,x,y,w,color='#335064'){c.fillStyle=color;c.fillRect(x,y,w,1);}
  function button(c,x,y,w,h,name,hot=false,size=20){
    c.fillStyle=hot?'#ffd076':'#203e50';c.beginPath();c.roundRect(x,y,w,h,5);c.fill();c.strokeStyle=hot?'#fff1ce':'#668584';c.lineWidth=1;c.stroke();
    B.letters(c,name,x+w/2,y+h/2+size*.35,size,hot?'#102c3c':'#fff1ce','center',750);
  }
  function drawPanels(c,v){
    const {s,unit:u,dest,target,forecast:f}=v, live=s.units.filter(q=>!q.crew && q.hp);
    const text=(t,y,size=22,color='#fff1ce',weight=700)=>{
      c.font=weight+' '+size+'px "Segoe UI",Arial,sans-serif';
      const width=c.measureText(t).width;c.save();c.translate(964,0);
      if(width>280)c.scale(280/width,1);
      B.letters(c,t,0,y,size,color,'left',weight);c.restore();
    };
    c.fillStyle='#112b43';c.fillRect(952,104,304,626);c.fillStyle='#6cb6af';c.fillRect(952,104,4,58);
    if(v.ending){
      drawFinalPanel(c,v,text);
      drawFooter(c,v);
      return;
    }
    text('DEFEAT ALL FOES',131,24);text(live.length+' LEFT · BY ROUND 8',157,22,'#aed7cf');
    for(const y of [164,279,486,546,674])rule(c,964,y,280);
    if(u){
      text(u.name,192,24,'#9bf0df');text('HP '+u.hp+'/'+u.full,219);
      c.fillStyle='#071b2b';c.fillRect(1080,205,158,12);c.fillStyle='#54eada';c.fillRect(1080,205,158*u.hp/u.full,12);
      const max=B.range(u,dest);text('MOVE '+u.move+' · RNG '+u.min+(max!==u.min?'–'+max:'')+' · HIT '+u.hit,246);
      text({Oru:'SHOVE · Push 1 tile',Kito:'LONG SHOT · Min 2',Luma:'ECHO · Next ally +2'}[u.id]||'ENEMY INTENT',272,20,'#c1d5cd');
    }
    c.fillStyle='#0b2135';c.fillRect(955,282,298,201);
    text(v.endPreview?'END TURN PREVIEW':'FORECAST',306,20,'#baced1');
    if(v.endPreview){
      const outcome=v.endPreview;
      text('After tide and foes',338,24,'#ffdf99');
      outcome.crew.forEach((row,i)=>{
        const health=row.before+' → '+row.after+' HP';
        text(row.name+'   '+health,370+i*28,22,row.after<row.before?'#ffb6a7':'#a4edd8');
      });
      text(outcome.reason || outcome.result || 'CREW · ROUND '+outcome.round,461,20,'#cbdbd7');
    }else if(target && f){
      text(B.short(u)+' → '+B.short(target),331,22);
      text(target.hp+' → '+f.after+(f.tidal?' → '+f.afterTide:''),376,44,'#ffd584',800);
      const hit=f.echo?'HIT '+u.hit+' + ECHO 2 = '+f.damage:'HIT −'+f.damage;
      text(hit+(f.shove==='PUSH'?' · SHOVE TO '+B.label(f.push):''),404,22);
      let line=f.shove && f.shove!=='PUSH'?f.shove:f.garden?'GARDEN −1':'DIRECT HIT';
      if(f.tidal)line='TIDE −3'+(s.units.some(q=>q.crew && q.hp && !q.acted && q!==u)?' · IF STILL HERE':'');
      if(!f.after)line='LETHAL';
      text(line,430,22,f.echo?'#ddb9ff':'#ffd584');
      const outside=live.filter(q=>B.previewDamage(s,{unit:u,target:q,dest}).reason);
      if(v.comparison && (v.comparison.strikeEnd || v.comparison.guardEnd)){
        const projected=v.comparison;
        text(projected.action+' · '+(projected.strikeEnd || 'NEXT ROUND'),455,20,'#ffd584');
        text('GUARD · '+(projected.guardEnd || 'NEXT ROUND'),477,20);
      }else if(outside.length){
        text('OUT OF RANGE',455,20,'#aabfc5');
        text(outside.map(q=>B.short(q)).join(' · ').replace(/ · CLACK /g,', '),477,20);
      }
    }else if(v.event?.kind==='intent'){
      const order=v.event,defender=B.byId(s,order.target);
      text(defender?'INCOMING STRIKE':'ENEMY POSITION',339,24,'#ffa897');
      const landing=order.path.at(-1);
      text(B.short(u)+' → '+B.label(landing),376,26);
      if(defender){
        const impact=B.previewDamage(s,{unit:u,target:defender,dest:landing});
        text(B.short(defender)+'   '+defender.hp+' → '+impact.after+' HP',413,24,'#ffd584');
        if(impact.splash.length)text('SPLASH · '+impact.splash.map(id=>B.short(B.byId(s,id))).join(' + '),448,20);
        else if(!impact.after)text('LETHAL STRIKE',448,20,'#ffb6a7');
        else if(impact.guard || impact.garden)text('DEFENSE −'+(impact.guard+impact.garden),448,20,'#a4edd8');
      }else{
        text(order.path.length===1?'Holding position':'Closing on your crew',413,22,'#b8d4d2');
      }
    }else if(v.event){text(v.event.kind.toUpperCase(),346,28,'#ffd584');text(v.event.text,387,22);}
    else if(s.result){text(s.result,353,32,'#ffd584');text('Battle complete',393);}
    else if(u){
      text(B.label(dest)+' · '+B.tiles[dest].toUpperCase(),350,28,'#ffd584');
      text('MOVE COST '+v.walk.cost[dest]+' / '+u.move,385,22);
      const options=live.filter(q=>!B.previewDamage(s,{unit:u,target:q,dest}).reason).length;
      text(options+' IN RANGE',417,22,'#ffb6a7');text('Select a foe to aim',451,20,'#c1d5cd');text('or guard this tile.',475,20,'#c1d5cd');
    }
    const col=i=>i===undefined?'—':String.fromCharCode(65+i);
    text('TIDE '+col(B.tide[s.round-1])+' · NEXT '+col(B.tide[s.round]),513,24,'#ffc95b');text('−3 HP · BOTH SIDES',539);
    text('TERRAIN',568,20,'#aed0cb');
    [['high','HIGH · KITO/LUMA +1'],['garden','GARDEN · −1 HIT'],['shallow','SHALLOWS · COST 2'],['deep','DEEP · BLOCKED']].forEach(([type,name],i)=>{
      B.terrainIcon(c,type,982,584+i*25,.5);B.letters(c,name,1007,592+i*25,22);
    });
    button(c,956,680,144,44,'GUARD (G)');button(c,1108,680,144,44,'END TURN (E)',v.confirm==='end');
    drawFooter(c,v);
  }
  function comparisonText(compare){
    const {ally,action,strikeEnd,guardEnd}=compare;
    if(!ally)return action+' · '+(strikeEnd || 'NEXT ROUND')+' / GUARD · '+(guardEnd || 'NEXT ROUND');
    const horizon=strikeEnd || guardEnd?'':' AFTER FOES';
    return ally.name+horizon+' · '+action+' '+ally.strike+' HP / GUARD '+ally.guard+' HP';
  }
  function footerMessage(v){
    if(v.comparison)return comparisonText(v.comparison);
    if(!v.endPreview && !v.confirm && v.forecast?.echoFrom){
      const {unit:u,forecast:f}=v,source=B.byId(v.s,f.echoFrom);
      let formula=u.hit+' + '+f.echo;
      if(f.garden+f.guard)formula+=' − '+(f.garden+f.guard);
      return B.short(source)+' → '+B.short(u)+' · '+formula+' = '+f.damage;
    }
    const end=v.ending;
    if(!end)return '';
    if(end.kind==='hit')return strikePair(v.s,end)+' · '+(end.echo?'ECHO +'+end.echo+' · ':'')+end.before+' → '+end.after+' HP';
    if(end.kind==='tide')return 'TIDE '+String.fromCharCode(65+end.column)+' · BOTH SIDES';
    return 'FOES SURVIVED ROUND '+v.s.round;
  }
  function strikePair(state,hit){
    return B.short(B.byId(state,hit.attacker))+' → '+B.short(B.byId(state,hit.target));
  }
  function medallion(c,unit,x,y,color,scale){
    c.save();c.translate(x,y);c.scale(scale,scale);
    c.fillStyle='#102438';c.strokeStyle=color;c.lineWidth=3;
    c.beginPath();c.arc(0,0,34,0,Math.PI*2);c.fill();c.stroke();
    c.scale(.83,.83);B.drawUnitSilhouette(c,unit);c.restore();
  }
  function drawFooter(c,v){
    const {s,unit:u,target}=v, message=footerMessage(v);
    c.fillStyle='#112b43';c.fillRect(0,744,1280,56);rule(c,0,744,1280,'#54666b');
    const hint=v.confirm==='end'?'End this crew phase? Press E again within 3 seconds.':v.confirm==='restart'?'Restart the battle? Press R again within 3 seconds.':v.event?.text || (target?'Strike '+B.short(target)+'? Click it again or press Enter.':s.result?'Battle complete. Play again to return to round one.':u?.id==='Oru' && s.round===1?'Tip: move ORU to D4 and shove the crab into the gold tide column.':'Choose a crew member, move, then strike or guard.');
    if(message){
      const combo=v.forecast?.echoFrom && !v.comparison && !v.confirm;
      let x=20;
      if(combo){
        medallion(c,B.byId(s,v.forecast.echoFrom),32,771,'#ce9bff',.68);
        medallion(c,u,86,771,'#ce9bff',.68);
        x=122;
      }
      const color=combo?'#e1bdff':v.comparison?'#ffda8c':'#fff1ce';
      const limit=v.ending?920:770;
      c.save();c.translate(x,0);c.font='800 44px "Segoe UI",Arial,sans-serif';
      const width=c.measureText(message).width;
      const size=Math.min(44,Math.floor(44*(limit-x)/Math.max(1,width)));
      B.letters(c,message,0,773+size*.34,size,color,'left',800);
      c.restore();
      if(!v.ending){
        B.letters(c,'CLICK TARGET',942,768,20,'#c1d5cd','right');
        B.letters(c,'OR ENTER ↵',942,791,20,'#fff1ce','right');
      }
    }else B.letters(c,hint,25,780,22,v.confirm?'#ffd584':'#fff1ce');
    button(c,955,752,125,40,'HELP (H)');button(c,1091,752,162,40,'RESTART (R)',v.confirm==='restart');
  }
  function drawFinalPanel(c,v,text){
    const {s,ending:e}=v;
    text(e.kind==='hit'?'FINAL STRIKE':e.kind==='tide'?'FINAL TIDE':'ROUND LIMIT',146,28,'#ffd584');
    rule(c,965,166,278);
    if(e.kind==='hit'){
      const attacker=B.byId(s,e.attacker),target=B.byId(s,e.target);
      medallion(c,attacker,1028,244,'#e8ce96',1.34);
      medallion(c,target,1181,244,'#cc9890',1.34);
      B.letters(c,'→',1104,256,37,'#ffdc94','center');
      text(strikePair(s,e),350,39);
      text(e.before+' → '+e.after,439,74,'#ffdb97');
      text(B.short(target)+' HP',472,23,'#a9ccca');
      text(e.echo?'ECHO +'+e.echo:'HIT −'+e.damage,558,45,e.echo?'#deb4ff':'#ffb39d');
      text(s.result==='VICTORY' && e.phase==='CREW'?'BEFORE THE TIDE':s.reason || e.phase+' PHASE',660,28);
    }else if(e.kind==='tide'){
      c.save();c.translate(1104,287);c.scale(3.5,3.5);bell(c);c.restore();
      text('COLUMN '+String.fromCharCode(65+e.column),441,43,'#ffdb97');
      text('−3 HP',512,56);
      text(s.reason || 'LAST FOE SWEPT AWAY',635,24,'#a9ccca');
    }else{
      for(const [i,foe] of s.units.filter(q=>!q.crew && q.hp).entries()){
        const y=223+i*87;
        medallion(c,foe,997,y,'#e49a8d',.76);
        B.letters(c,B.short(foe),1036,y+9,24);
        B.letters(c,foe.hp+' HP',1240,y+9,22,'#ffbba4','right');
      }
      text('FOES STILL STANDING',694,22,'#aed0cb');
    }
  }
  function bannerTop(s){
    const live=s.units.filter(u=>u.hp);
    function count(y){return live.filter(u=>{const cy=B.center(u.pos)[1];return cy+36>=y && cy-38<=y+226;}).length;}
    return [130,358,494].reduce((best,y)=>count(y)<count(best)?y:best,130);
  }
  function drawResult(c,s){
    const y=bannerTop(s),crew=s.units.filter(u=>u.crew && u.hp).length,foes=s.units.filter(u=>!u.crew && u.hp).length;
    c.fillStyle='#172b50';c.fillRect(40,y,880,226);
    for(const dy of [4,220])rule(c,46,y+dy,868,'#c3a06c');
    c.save();c.lineWidth=1.8;c.strokeStyle='#9d8a62';
    for(const side of [0,1]){c.save();c.translate(side?908:52,y+16);c.scale(side?-1:1,1);
      c.stroke(new Path2D('M0 38 V0 H104 M6 26 V6 H69 M12 14 L17 9 22 14 17 19 Z'));c.restore();}
    c.restore();
    B.letters(c,s.result,480,y+94,96,'#ffe9b8','center',800,true);
    B.letters(c,'ROUND '+s.round+'/8 · CREW '+crew+'/3 · FOES '+foes+'/5',480,y+150,44,'#fff1ce','center',800);
    if(s.reason)B.letters(c,s.reason,194,y+198,23,'#ffaf9c','center');
    button(c,364,y+166,232,46,'PLAY AGAIN (R)',true,24);
  }
  const guidePages=[
    {title:'Plot a move',unit:'Kito',figure:'HIGH GROUND',caption:'C2 → G2 · RANGE 4',lines:[
      'Select crew with 1–3, Tab or a click.',
      'Choose a tile. Arrows and Space also select.',
      'Click a foe to aim. Check HP, then click again',
      'or press Enter to strike. Esc steps back.',
      'Kito needs range 2. High ground gives Kito',
      'and Luma one extra tile of maximum range.'
    ]},
    {title:'Set up a combo',unit:'Oru',figure:'TIDE SHOVE',caption:'HIT 3 + TIDE 3',lines:[
      'Oru pushes a surviving crab one tile.',
      'Aim across it toward the gold tide column.',
      'Deep water and occupied tiles block a shove.',
      'Knell stays anchored even when struck.',
      'Luma marks survivors. Oru or Kito can spend',
      'that Echo for +2 damage before the tide.'
    ]},
    {title:'Weather the tide',unit:'Knell',figure:'SPLASH',caption:'ADJACENT CREW · −1',lines:[
      'The crew acts, then tide, then foes.',
      'Tide hits both sides for 3. G guards against',
      'direct hits for 2. Gardens absorb 1 more.',
      'Knell splashes crew next to its target for 1.',
      'E previews the round. E again confirms.',
      'Defeat every foe by the end of round eight.'
    ]},
    {title:'Read the water',figure:'TERRAIN',caption:'MOVEMENT & COVER',lines:[
      'Walk on connected tiles within your budget.',
      'Shallows cost 2 to enter. Deep water blocks.',
      'Every other tile costs 1. Units block passage.',
      'The ivory trail shows the actual route.',
      'The thin gold column marks the next tide.',
      'Space or a click skips the battle playback.'
    ]}
  ];
  function guideFigure(c,page){
    const left=172,top=263,step=58;
    c.fillStyle='#0b2031';c.fillRect(left,top,314,234);
    B.letters(c,page.figure,left+17,top+33,22,'#ffd584');
    const laneY=top+97;
    for(let i=0;i<5;i++){
      const x=left+12+i*step;
      c.fillStyle=i%2?'#397876':'#2b6267';c.fillRect(x,laneY-29,step-2,56);
      c.fillStyle='#75a69a';c.fillRect(x,laneY-29,step-2,2);
      if(page.unit==='Kito' && i===0)B.terrainIcon(c,'high',x+27,laneY+8,.74);
      if(page.unit==='Oru' && i===3){
        c.fillStyle='#ffc95b55';c.fillRect(x,laneY-29,step-2,56);
        c.strokeStyle='#ffc95b';c.strokeRect(x+2,laneY-27,step-6,52);
      }
      if(!page.unit && i<4)B.terrainIcon(c,['high','garden','shallow','deep'][i],x+27,laneY,.67);
    }
    function token(id,index){
      c.save();c.translate(left+40+step*index,laneY);c.scale(.64,.64);
      B.drawUnitSilhouette(c,{id,crew:['Kito','Luma','Oru'].includes(id)});c.restore();
    }
    if(page.unit==='Kito'){token('Kito',0);token('T2',4);}
    if(page.unit==='Oru'){token('Oru',1);token('T1',2);B.letters(c,'→',left+213,laneY+10,32,'#ffc95b','center');}
    if(page.unit==='Knell'){token('Kito',0);token('Luma',1);token('Knell',4);}
    B.letters(c,page.caption,left+157,top+185,20,'#d4e8dc','center');
  }
  function drawHelp(c,index,sound){
    const page=guidePages[index];
    c.fillStyle='#061222cf';c.fillRect(0,0,1280,800);
    c.fillStyle='#142e46';c.fillRect(133,148,1014,494);
    rule(c,133,148,1014,'#d4b476');
    B.letters(c,'Field guide',176,210,44,'#ffe2a5','left',800,true);
    B.letters(c,(index+1)+' / '+guidePages.length,1093,207,22,'#a7ceca','right');
    guideFigure(c,page);
    B.letters(c,page.title,515,280,32,'#aaf0dc');
    page.lines.forEach((line,i)=>B.letters(c,line,515,323+i*35,22,'#fff1ce','left',600));
    rule(c,177,552,917);
    button(c,177,580,178,43,'← PREVIOUS');
    button(c,394,580,178,43,sound?'SOUND ON (M)':'SOUND OFF (M)',sound);
    button(c,701,580,178,43,'NEXT →');
    button(c,916,580,178,43,'CLOSE (H)',true);
  }
  Object.assign(B,{drawTurnOrderBar,drawPanels,drawHelp,drawResult,bannerTop,drawBell:bell,guidePages,footerMessage});
})(window.BRINECHIME ||= {});
