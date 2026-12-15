// Tile geometry is expressed in board pixels so planning, replay and captured positions share one projection.
(function (B) {
  function drawRangeOverlays(ctx, view) {
    const c=ctx,{s,unit,dest,target,walk,forecast:f,event}=view;
    c.save();
    const tide=B.tide[s.round-1], next=B.tide[s.round];
    if(next!==undefined){c.strokeStyle='#caab68';c.lineWidth=1;c.strokeRect(41+next*88,115,86,614);}
    const crest=40+tide*88;
    c.fillStyle='#ffb94022';c.fillRect(crest,114,88,616);
    c.save();c.beginPath();c.rect(crest,114,88,616);c.clip();c.strokeStyle='#ffd27455';c.lineWidth=2;
    for(let y=50;y<815;y+=39){c.beginPath();c.moveTo(crest,y);c.lineTo(crest+88,y-65);c.stroke();}c.restore();
    c.strokeStyle='#ffc95b';c.lineWidth=2;c.strokeRect(crest+1,115,86,614);c.strokeRect(crest+5,119,78,606);
    const active=s.phase==='CREW' && !s.result && !event && !view.endPreview;
    if(active && unit){
      for(const p of walk.cells){const [x,y]=center(p);c.fillStyle='rgba(84,234,218,.18)';c.fillRect(x-42,y-42,84,84);c.strokeStyle='#85e5cf75';c.lineWidth=1;c.strokeRect(x-41,y-41,82,82);}
      outline(c,p=>B.distance(p,dest)>=unit.min && B.distance(p,dest)<=B.range(unit,dest),'#d5f6d5',[],4,2.5);
    }
    const boss=B.byId(s,'Knell');
    if(active && boss.hp){outline(c,p=>B.tiles[p]!=='deep' && B.distance(boss.pos,p)>=1 && B.distance(boss.pos,p)<=4,'#ff7774',[4,5],1,2);tag(c,'KNELL REACH',751,705,20,'#ffae9c');}
    if(!s.result){
      tag(c,'TIDE −3',crest+44,138,24,'#ffc95b');
      c.save();c.translate(crest+44,159);c.scale(.53,.53);B.drawBell(c);c.restore();
    }
    if(active && unit){
      trail(c,walk.path(dest),'#fff1ce');
      if(dest!==unit.pos){
        const [x,y]=center(dest);c.save();c.translate(x,y-4);c.globalAlpha=.51;B.drawUnitSilhouette(c,unit);c.restore();
        corners(c,x,y,'#fff1ce');
        tag(c,B.label(dest),x,y+36,22,'#e7ffef');
      }
      for(const foe of s.units.filter(u=>!u.crew && u.hp)){
        if(!B.previewDamage(s,{unit,target:foe,dest}).reason){const [x,y]=center(foe.pos);corners(c,x,y,foe===target?'#ffc95b':'#ffa294');}
      }
    }
    if(view.endPreview)drawEnemyRoutes(c,view.endPreview);
    if(active && target && f)aimLine(c,dest,target.pos,f.echo?'#e8c3ff':'#ffe7a4');
    if(event?.kind==='intent'){
      trail(c,event.path,'#ffb1a0');
      if(event.target){const p=B.byId(s,event.target).pos;const [x,y]=center(p);corners(c,x,y,'#ff796e');
        aimLine(c,event.path.at(-1),p,'#ff9b86');
        if(event.unit==='Knell')for(const n of B.neighbors(p)){const [nx,ny]=center(n);c.fillStyle='#ff63594d';c.fillRect(nx-40,ny-40,80,80);}
      }
    }
    if(event?.kind==='tide'){
      const y=114+616*view.progress;c.save();c.beginPath();c.rect(crest,114,88,616);c.clip();
      const glow=c.createLinearGradient(0,y-90,0,y+15);glow.addColorStop(0,'#ffcd5800');glow.addColorStop(.85,'#ffcd5877');glow.addColorStop(1,'#fff1ce00');
      c.fillStyle=glow;c.fillRect(crest,y-90,88,105);c.restore();
    }
    for(const u of s.units.filter(u=>u.hp)){
      c.save();
      if(event?.unit===u.id && event.from!==undefined){
        const [ax,ay]=center(event.from),[bx,by]=center(u.pos);
        const rest=1-view.progress;c.translate((ax-bx)*rest,(ay-by)*rest);
      }
      drawToken(c,u,active && unit===u);c.restore();
    }
    if(event?.kind==='hit'){
      drawStrikeImpact(c,view);
    }
    if(active && target && f){
      const [x,y]=center(target.pos);
      if(f.push!==undefined){
        const [tx,ty]=center(f.push),angle=Math.atan2(ty-y,tx-x);
        c.save();c.translate(x,y);c.rotate(angle);c.fillStyle='#ffc95b';c.strokeStyle='#563b29';c.lineWidth=2;
        const arrow=new Path2D('M26 -6 H57 V-15 L80 0 57 15 V6 H26 Z');c.fill(arrow);c.stroke(arrow);c.restore();
        tag(c,B.label(f.push),tx,ty+32,25,'#ffc95b');
      }
      drawAimLabels(c,view);
    }
    if(view.keyboard && active){const [x,y]=center(view.cursor);corners(c,x,y,'#fff1ce',38);}
    if(view.flash){const [x,y]=center(view.flash.pos);tag(c,view.flash.text,Math.max(138,Math.min(820,x)),y-25,20,'#ffe0d0');}
    c.restore();
  }
  function center(p){return [84+p%10*88,158+Math.floor(p/10)*88];}
  function drawAimLabels(c,view){
    const {s,target,forecast,walk,dest}=view;
    const blocked=s.units.filter(u=>u.hp).map(u=>{
      const [x,y]=center(u.pos);
      return {left:x-42,right:x+42,top:y-39,bottom:y+40};
    });
    for(const p of walk.path(dest)){
      const [x,y]=center(p);
      blocked.push({left:x-40,right:x+40,top:y-35,bottom:y+40});
    }
    const crest=40+B.tide[s.round-1]*88;
    blocked.push({left:crest-8,right:crest+94,top:114,bottom:174});
    if(forecast.push!==undefined){
      const [x,y]=center(forecast.push);
      blocked.push({left:x-44,right:x+44,top:y-24,bottom:y+40});
    }
    function callout(text,p,size,color){
      const [cx,cy]=center(p);
      c.font='800 '+size+'px "Segoe UI",Arial,sans-serif';
      const half=c.measureText(text).width/2+8,height=size+7;
      let best=null;
      for(const dy of [-72,72,-143,143,0])for(const dx of [0,88,-88,176,-176,264,-264]){
        const x=Math.max(42+half,Math.min(918-half,cx+dx));
        const y=Math.max(116,Math.min(728-height,cy+dy-height/2));
        const box={left:x-half,right:x+half,top:y,bottom:y+height};
        let overlap=0;
        for(const b of blocked){
          const w=Math.min(box.right,b.right)-Math.max(box.left,b.left);
          const h=Math.min(box.bottom,b.bottom)-Math.max(box.top,b.top);
          if(w>0 && h>0)overlap+=w*h;
        }
        const score=overlap*100+Math.hypot(x-cx,y+height/2-cy);
        if(!best || score<best.score)best={x,y,box,score};
      }
      const anchorX=Math.max(best.box.left,Math.min(best.box.right,cx));
      const anchorY=Math.max(best.box.top,Math.min(best.box.bottom,cy));
      const angle=Math.atan2(anchorY-cy,anchorX-cx);
      c.strokeStyle=color;c.lineWidth=2;c.beginPath();
      c.moveTo(cx+Math.cos(angle)*36,cy+Math.sin(angle)*36);
      c.lineTo(anchorX,anchorY);c.stroke();
      tag(c,text,best.x,best.y+size,size,color);blocked.push(best.box);
    }
    if(!forecast.after)callout('LETHAL',target.pos,46,'#ffd4be');
    if(forecast.echoFrom){
      const source=B.byId(s,forecast.echoFrom);
      callout('ECHO +'+forecast.echo,source.pos,44,'#e1bdff');
    }else if(forecast.after)callout('−'+forecast.damage,target.pos,34,'#ffbc99');
  }
  function aimLine(c,from,to,color){
    const [ax,ay]=center(from),[bx,by]=center(to);
    const length=Math.hypot(bx-ax,by-ay);
    if(length<1)return;
    c.save();c.translate(ax,ay);c.rotate(Math.atan2(by-ay,bx-ax));
    c.strokeStyle=color;c.lineWidth=2.5;c.setLineDash([5,7]);
    c.beginPath();c.moveTo(31,0);c.lineTo(length-30,0);c.stroke();
    c.setLineDash([]);c.lineWidth=3;
    c.beginPath();c.moveTo(length-41,-6);c.lineTo(length-31,0);c.lineTo(length-41,6);c.stroke();
    c.restore();
  }
  function drawEnemyRoutes(c,preview){
    const accent='#ffad96';
    for(const order of preview.orders){
      if(order.path.length>1){
        c.save();c.lineWidth=3;c.strokeStyle=accent;c.setLineDash([8,5]);
        c.beginPath();
        order.path.forEach((p,i)=>{
          const [x,y]=center(p);
          if(i===0)c.moveTo(x,y+18);else c.lineTo(x,y+18);
        });
        c.stroke();c.restore();
        const [x,y]=center(order.path.at(-1));
        corners(c,x,y,accent,32);
      }
      if(order.targetPos!==null)aimLine(c,order.path.at(-1),order.targetPos,accent);
    }
    for(const hit of preview.tideHits){
      const [x,y]=center(hit.pos);
      corners(c,x,y,'#ffc95b',40);
    }
  }
  function drawStrikeImpact(c,view){
    const {event,s,progress}=view;
    const attacker=B.byId(s,event.unit),victim=B.byId(s,event.target);
    const [ax,ay]=center(attacker.pos),[x,y]=center(victim.pos);
    const echo=event.forecast.echo || attacker.id==='Luma';
    const ink=echo?'#ebc8ff':attacker.crew?'#fff0b0':'#ffb49a';
    const angle=Math.atan2(y-ay,x-ax),distance=Math.hypot(x-ax,y-ay);
    c.save();
    c.beginPath();c.rect(40,114,880,616);c.clip();
    c.save();c.translate(ax,ay-4);c.rotate(angle);
    const reach=Math.max(24,distance-20);
    const travel=Math.min(1,progress*2.5);
    const head=24+(reach-24)*travel;
    c.globalAlpha=Math.max(.15,1-progress);
    c.strokeStyle=ink;c.lineWidth=attacker.id==='Oru'?7:3;
    c.beginPath();c.moveTo(Math.max(24,head-38),0);c.lineTo(head,0);c.stroke();
    if(attacker.id==='Kito'){
      c.fillStyle='#c4fff1';
      c.beginPath();c.moveTo(head+8,0);c.lineTo(head-12,-5);c.lineTo(head-8,0);c.lineTo(head-12,5);c.fill();
    }
    c.restore();
    const impact=Math.max(0,(progress-.28)/.72);
    const radius=16+impact*25;
    c.strokeStyle=ink;c.lineWidth=3;
    c.beginPath();c.arc(x,y-4,radius,0,Math.PI*2);c.stroke();
    if(echo){
      c.lineWidth=2;c.beginPath();c.arc(x,y-4,radius+6,angle+.4,angle+4.5);c.stroke();
    }
    for(let i=0;i<6;i++){
      const a=angle+i*Math.PI/3,dx=Math.cos(a),dy=Math.sin(a);
      const tip=radius+4+10*(1-impact);
      c.beginPath();c.moveTo(x+dx*(radius+3),y-4+dy*(radius+3));
      c.lineTo(x+dx*tip,y-4+dy*tip);c.stroke();
    }
    const floatY=Math.max(148,y-18-28*progress);
    tag(c,'−'+event.forecast.damage,x,floatY,30,ink);
    for(const id of event.forecast.splash){
      const ally=B.byId(s,id),[sx,sy]=center(ally.pos);
      c.strokeStyle='#ff8f7c';c.lineWidth=2;
      c.beginPath();c.arc(sx,sy,14+24*impact,0,Math.PI*2);c.stroke();
      tag(c,'−1',sx,Math.max(147,sy-21-progress*18),22,'#ffb7a4');
    }
    c.restore();
  }
  function letters(c,t,x,y,size,color='#fff1ce',align='left',weight=700,serif=false) {
    c.font=weight+' '+size+'px '+(serif?'Georgia,serif':'"Segoe UI","Helvetica Neue",Arial,sans-serif');
    c.textAlign=align;c.textBaseline='alphabetic';c.fillStyle=color;c.fillText(t,x,y);
  }
  function tag(c,t,x,y,size,color){
    c.save();c.font='800 '+size+'px "Segoe UI",Arial,sans-serif';const w=c.measureText(t).width+12;
    c.fillStyle='#0e2439';c.beginPath();c.roundRect(x-w/2,y-size+1,w,size+5,4);c.fill();
    letters(c,t,x,y,size,color,'center',800);c.restore();
  }
  function corners(c,x,y,color,r=40){
    c.save();c.translate(x,y);c.strokeStyle=color;c.lineWidth=3;
    for(let i=0;i<4;i++){c.beginPath();c.moveTo(-r,-r+13);c.lineTo(-r,-r);c.lineTo(-r+13,-r);c.stroke();c.rotate(Math.PI/2);}c.restore();
  }
  function trail(c,path,color){
    if(path.length<2)return;
    c.strokeStyle=color;c.lineWidth=4;c.beginPath();path.forEach((p,i)=>c[i?'lineTo':'moveTo'](...center(p)));c.stroke();
    for(const p of path){c.beginPath();c.arc(...center(p),5,0,Math.PI*2);c.fillStyle=color;c.fill();}
  }
  function outline(c,includes,color,dashes,inset,width){
    c.save();c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dashes);c.beginPath();
    for(let p=0;p<70;p++)if(includes(p)){
      const [x,y]=center(p),r=44-inset;
      for(const [d,a,b] of [[-10,[-r,-r],[r,-r]],[1,[r,-r],[r,r]],[10,[r,r],[-r,r]],[-1,[-r,r],[-r,-r]]])
        if(!B.neighbors(p).includes(p+d)||!includes(p+d)){c.moveTo(x+a[0],y+a[1]);c.lineTo(x+b[0],y+b[1]);}
    }c.stroke();c.restore();
  }
  function terrainIcon(c,type,x,y,scale=1){
    c.save();c.translate(x,y);c.scale(scale,scale);c.lineWidth=2;
    function shape(d,fill,stroke){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p);}if(stroke){c.strokeStyle=stroke;c.stroke(p);}}
    if(type==='high'){
      shape('M-24 0 L-8 -14 22 -11 24 4 9 15 -23 12 Z','#27555c','#a2b995');
      shape('M-22 -6 L-8 -18 20 -15 20 -6 6 5 -22 2 Z','#648e79','#b6c7a0');
      shape('M-15 -8 L-6 -15 12 -13 4 -6 Z','#95a78a');
    }else if(type==='garden'){
      for(let i=-1;i<=1;i++){c.save();c.translate(i*11,Math.abs(i)*5);c.rotate(i*.52);
        shape('M0 11 Q-22 -6 -13 -15 Q-9 -21 -5 -18 Q0 -24 4 -19 Q13 -20 14 -12 Q20 -6 0 11Z','#b5ae89','#4c7066');
        shape('M0 9 L-10 -12 M0 9 L-3 -16 M0 9 L5 -16 M0 9 L11 -10',null,'#6b8673');c.restore();}
    }else if(type==='deep'){
      for(let i=0;i<4;i++){
        c.beginPath();c.ellipse(-4,0,8+i*9,3+i*4,-.18,.25,4.8+i*.21);
        c.strokeStyle=i%2?'#2b4e65':'#37566a';c.lineWidth=1.6;c.stroke();
      }
    }else{
      for(let j=-1;j<=1;j++){const y0=j*9;shape('M-27 '+y0+' q9 -7 18 0 t18 0 t18 0',null,type==='deep'?'#33516a':'#99dfd6');}
    }
    c.restore();
  }
  function boardBase(c){
    c.fillStyle='#081a2a';c.fillRect(34,108,892,628);
    for(let p=0;p<70;p++){
      const [x,y]=center(p),type=B.tiles[p], parity=(p%10+Math.floor(p/10))%2;
      c.fillStyle=type==='deep'?'#0d253b':type==='shallow'?'#237e91':parity?'#286063':'#347572';
      c.fillRect(x-43,y-43,86,86);
      c.fillStyle=type==='deep'?'#0b2034':'#17494f';c.fillRect(x-43,y+37,86,6);
      c.fillStyle=type==='deep'?'#19384d':'#79aaa080';c.fillRect(x-42,y-42,84,2);
      if(type!=='deep'){
        c.save();c.translate(x,y);
        const corner=new Path2D('M-42 -39 L-36 -42 H-22 L-35 -37 Z M40 27 L40 36 31 36 Z');
        c.fillStyle='#d8d9a52b';c.fill(corner);
        c.fillStyle='#092d3944';c.fillRect(-42,37,85,2);
        c.strokeStyle='#b3d5bb19';c.lineWidth=1.2;c.beginPath();
        const bend=(p*7)%13;
        c.moveTo(-36,16+bend);c.bezierCurveTo(-15,10+bend,0,29+bend,22,16+bend);
        c.moveTo(-33,22+bend);c.bezierCurveTo(-14,17+bend,-4,29+bend,9,23+bend);c.stroke();
        c.restore();
      }
      if(type!=='floor')terrainIcon(c,type,x,y+2,type==='deep'?1.03:.94);
      else {c.strokeStyle='#a9cfaf29';c.lineWidth=1.3;c.beginPath();c.moveTo(x-35,y-28);c.lineTo(x-35,y-34);c.lineTo(x-21,y-34);c.moveTo(x+17,y+30);c.lineTo(x+32,y+30);c.stroke();}
    }
    for(let i=0;i<10;i++)letters(c,String.fromCharCode(65+i),84+i*88,110,20,'#c1d6ce','center');
    for(let i=0;i<7;i++)letters(c,String(i+1),20,166+i*88,20,'#c1d6ce','center');
  }
  function drawToken(c,u,selected){
    const [x,y]=center(u.pos);
    if(selected)corners(c,x,y,'#ffd16b');
    c.save();c.translate(x,y-4);B.drawUnitSilhouette(c,u);c.restore();
    if(u.id.startsWith('T')){c.fillStyle='#612b39';c.beginPath();c.arc(x+29,y-21,12,0,Math.PI*2);c.fill();letters(c,u.id.slice(1),x+29,y-14,20,'#fff1ce','center');}
    if(u.echo){c.strokeStyle='#ce9bff';c.lineWidth=3;for(const r of [32,37]){c.beginPath();c.arc(x,y-2,r,Math.PI*.85,Math.PI*1.65);c.stroke();}tag(c,'+2',x-23,y-22,20,'#e9c8ff');}
    if(u.guard){c.save();c.translate(x-23,y-18);const p=new Path2D('M-9 -8 L0 -12 9 -8 7 3 0 9 -7 3 Z');c.fillStyle='#193354';c.fill(p);c.strokeStyle='#b8f4ed';c.stroke(p);c.restore();}
    c.fillStyle='#071925';c.fillRect(x-29,y+24,42,9);
    c.fillStyle=u.crew?'#8bf7dd':'#ff8c71';c.fillRect(x-27,y+26,38*u.hp/u.full,5);
    c.fillStyle='#102331';for(let i=1;i<u.full;i++)c.fillRect(x-27+i*38/u.full,y+26,1,5);
    tag(c,String(u.hp),x+24,y+37,22,'#fff1ce');
  }
  Object.assign(B,{drawRangeOverlays,boardBase,center,letters,terrainIcon,tag});
})(window.BRINECHIME ||= {});
