import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root = new URL('../',import.meta.url);
const read = path => readFileSync(new URL(path,root),'utf8');
const modules = ['combat-preview','abilities','enemy-ai','turn-order','grid-terrain','pathfinding','unit-silhouettes','board-overlays','hud-panels','input-controls'];
const ctx = vm.createContext({window:{}});
for (const file of modules.slice(0,6)) vm.runInContext(read('game/src/'+file+'.js'),ctx,{filename:file});
const B = ctx.window.BRINECHIME, cell = B.tile;
const plain = value => JSON.parse(JSON.stringify(value));
const eq = (a,b,msg) => assert.deepEqual(plain(a),plain(b),msg);
const unit = (s,id) => B.byId(s,id);
const hp = s => Array.from(s.units,u=>u.hp);
function act(s,id,to,target,path) {
  const u = unit(s,id), dest = cell(to), victim = unit(s,target);
  const walk = B.reachableTiles(s,u);
  if (path) eq(walk.path(dest).map(B.label),path.split(' '),id+' route to '+to);
  const f = victim && B.previewDamage(s,{unit:u,dest,target:victim});
  assert.ok(B.command(s,{id,dest,target,action:target?'strike':'guard'}),[s.round,id,to,target].join(' '));
  if (victim) {
    const hit = s.events.find(e=>e.kind==='hit');
    eq(hit.forecast,f,id+' forecast');
    eq(unit(hit.state,target).hp,f.after,id+' HP after strike');
  }
}
function basics(){
  const s=B.newState(), u=unit(s,'Oru'), k=unit(s,'Kito'), l=unit(s,'Luma'), t=unit(s,'T1'), boss=unit(s,'Knell');
  eq([B.tiles.length,B.tiles.filter(t=>t!=='deep').length,B.tiles.filter(t=>t==='floor').length,new Set(s.units.map(u=>u.pos)).size],[70,58,46,8]);
  const walk=B.reachableTiles(s,u);
  eq([walk.cost[cell('B3')],walk.cost[cell('D4')],walk.path(cell('D4')).map(B.label)],[2,2,['B4','C4','D4']]);
  k.pos=cell('C4');assert.ok(!B.reachableTiles(s,u).cells.includes(cell('D4')));
  k.move=99;assert.ok(!B.reachableTiles(s,k).cells.includes(cell('G3')));
  function peek(a,where,b){return B.previewDamage(s,{unit:a,dest:cell(where),target:b});}
  eq(peek(k,'C2',unit(s,'T2')).damage,3);eq(peek(k,'B2',unit(s,'T2')).reason,'OUT OF RANGE');
  eq(peek(k,'D4',t).reason,'TOO CLOSE');eq(B.range(l,cell('C6')),3);
  t.pos=cell('D3');t.guard=true;eq(peek(k,'A3',t).damage,1);
  t.echo=true;eq(peek(k,'A3',t).damage,2);
  t.guard=false;t.hp=6;
  B.applyStrike(s,{unit:l,dest:cell('D2'),target:t});assert.ok(t.echo);
  B.applyStrike(s,{unit:k,dest:cell('D1'),target:t});assert.ok(!t.echo);
  t.echo=true;t.guard=true;t.pos=cell('F4');t.hp=5;B.applyTide(s);eq([t.echo,t.hp],[false,2]);
  t.hp=6;t.guard=false;t.pos=cell('E4');eq(peek(u,'D4',t).push,cell('F4'));
  for(const [from,to] of [['C1','D1'],['E3','F3'],['F2','G2']]){
    t.pos=cell(to);
    if(to==='D1'){t.pos=cell('D1');eq(peek(u,'D2',t).shove,'BLOCKED');}
    else if(to==='G2'){unit(s,'T4').pos=cell('H2');eq(peek(u,from,t).shove,'BLOCKED');}
    else eq(peek(u,from,t).shove,'BLOCKED');
  }
  eq(peek(u,'H4',boss).shove,'ANCHORED');t.hp=1;t.pos=cell('E4');assert.equal(peek(u,'D4',t).push,undefined);
  u.pos=cell('F4');k.pos=cell('F5');l.pos=cell('G5');k.guard=true;
  const f=B.applyStrike(s,{unit:boss,dest:boss.pos,target:u});eq(f.splash,['Kito']);eq([k.hp,l.hp],[6,9]);
  const defense=B.newState(),defender=unit(defense,'Oru'),attacker=unit(defense,'T1');
  const forecast=()=>B.previewDamage(defense,{unit:attacker,target:defender,dest:defender.pos+1}).damage;
  defender.guard=true;eq(forecast(),1);defender.guard=false;defender.pos=cell('D3');eq(forecast(),2);
  for(const direction of [-10,1,10,-1]){
    const arena=B.newState(),victim=unit(arena,'Oru'),near=unit(arena,'Kito'),diagonal=unit(arena,'Luma'),knell=unit(arena,'Knell');
    victim.pos=cell('F4');near.pos=victim.pos+direction;near.guard=true;diagonal.pos=cell('E5');
    B.applyStrike(arena,{unit:knell,target:victim,dest:knell.pos});eq(hp(arena).slice(0,3),[8,6,9]);
  }
  const tie=B.newState();for(const x of tie.units){x.pos=cell('F4');x.hp=1;x.acted=true;}tie.events=[];
  B.advanceTurnOrder(tie);eq(tie.result,'DEFEAT');
}
function standard(){
  const s=B.newState();
  const rounds=[
    [['Kito','C2','T2','B2 C2'],['Luma','E6','T3','B6 C6 D6 E6'],['Oru','D4','T1','B4 C4 D4']],
    [['Luma','E5','T4','E6 E5'],['Kito','D3','T4','C2 D2 D3'],['Oru','E3','T2','D4 E4 E3']],
    [['Luma','D5','T3','E5 D5'],['Oru','F4','T3','E3 F3 F4'],['Kito','D3',null,'D3']],
    [['Oru','H4','Knell','F4 G4 H4'],['Kito','F4','Knell','D3 E3 F3 F4'],['Luma','F5',null,'D5 E5 F5']],
    [['Luma','H5','Knell','F5 F6 G6 H6 H5'],['Kito','F4','Knell','F4']]
  ];
  const endHP=[[12,7,6,0,3,4,6,16],[12,7,3,0,0,4,0,16],[8,7,3,0,0,0,0,16],[8,3,2,0,0,0,0,7],[8,3,2,0,0,0,0,0]];
  const pos=['D4 C2 E6 F4 E2 F6 F4 I4','E3 D3 E5 F4 E2 F5 F4 I4','F4 D3 D5 F4 E2 F5 F4 I4','H4 F4 F5 F4 E2 F5 F4 I4','H4 F4 H5 F4 E2 F5 F4 I4'];
  const afterHit=[[3,4,3],[4,0,0],[2,0,null],[13,10,null],[5,0]];
  const crewHP=[
    [[12,7,9,6,3,6,6,16],[12,7,9,6,3,4,6,16],[12,7,9,3,3,4,6,16]],
    [[12,7,6,0,3,4,4,16],[12,7,6,0,3,4,0,16],[12,7,6,0,0,4,0,16]],
    [[12,7,3,0,0,2,0,16],[12,7,3,0,0,0,0,16],[12,7,3,0,0,0,0,16]],
    [[8,7,3,0,0,0,0,13],[8,7,3,0,0,0,0,10],[8,7,3,0,0,0,0,10]],
    [[8,3,2,0,0,0,0,5],[8,3,2,0,0,0,0,0]]
  ];
  rounds.forEach((commands,i)=>{
    commands.forEach((args,j)=>{
      const [id,to,target]=args,positions=s.units.map(u=>u.pos);
      positions[s.units.indexOf(unit(s,id))]=cell(to);
      if(i===0 && id==='Oru')positions[s.units.indexOf(unit(s,'T1'))]=cell('F4');
      act(s,...args);
      const snapshot=s.events.filter(e=>e.state.phase==='CREW').at(-1).state;
      eq(snapshot.units.map(u=>u.pos),positions,'crew positions '+id+' '+to);
      eq(hp(snapshot),crewHP[i][j],'crew HP '+id+' '+to);
      if(target)eq(s.events.find(e=>e.kind==='hit').forecast.after,afterHit[i][j]);
    });
    eq(hp(s),endHP[i],'standard HP '+(i+1));eq(s.units.map(u=>B.label(u.pos)),pos[i].split(' '));
    const intents=s.events.filter(e=>e.kind==='intent');
    const wave=s.events.find(e=>e.kind==='tide');
    if(i<4){
      const tidalHealth=crewHP[i].at(-1).slice();
      if(i===0)tidalHealth[3]=0;
      if(i===3)tidalHealth[7]=7;
      eq(hp(wave.state),tidalHealth);assert.ok(wave.state.units.every(u=>!u.echo));
      eq(wave.state.units.map(u=>u.pos),s.events.filter(e=>e.state.phase==='CREW').at(-1).state.units.map(u=>u.pos));
    }else assert.ok(!wave);
    if(i===0){
      eq(intents.slice(0,3).map(e=>[e.unit,B.label(e.path.at(-1)),e.score]),[['T2','E2',-12],['T3','F6',26],['T4','F4',-12]]);
      eq(intents.map(e=>e.path.map(B.label).join(' ')),['G2 F2 E2','G6 F6','H4 G4 F4','I4']);
    }
    if(i===1)eq(intents[0].options.filter(o=>o.score===29).map(o=>[B.label(o.dest),o.cost]),[['F5',1],['E6',1]]);
    if(i===2)eq(intents[0].score,32);
    if(i===3)eq(intents[0].options.map(o=>[o.target,o.score]),[['Kito',46],['Oru',40],['Luma',26]]);
  });
  eq([s.result,s.phase,s.round,unit(s,'Oru').acted],['VICTORY','CREW',5,false]);
}
function recovery(){
  const s=B.newState();
  const rounds=[
    [['Kito','C2','T2'],['Luma','E6','T3'],['Oru','D4']],
    [['Luma','C6','T1'],['Kito','C5','T1'],['Oru','E6','T3','D4 E4 E5 E6']],
    [['Oru','F4','T2'],['Luma','F6','T4'],['Kito','D3','T4']],
    [['Oru','H4','Knell'],['Kito','F4','Knell'],['Luma','G7']],
    [['Luma','I6','Knell'],['Oru','I3','Knell']]
  ];
  rounds.forEach((commands,i)=>{
    commands.forEach((args,j)=>{act(s,...args);if(i===1 && j===0)assert.ok(unit(s,'T1').echo);});
    eq(hp(s).slice(0,3),[[12,7,3],[9,7,3],[5,7,3],[1,7,3],[1,7,3]][i]);
    if(i===1){const push=s.events.find(e=>e.kind==='push');eq(B.label(unit(push.state,'T3').pos),'G6');eq(unit(s.events.find(e=>e.kind==='tide').state,'T3').hp,0);}
    if(i===3)eq(unit(s,'Knell').hp,7);
  });eq([s.result,s.round],['VICTORY',5]);
}
function guardOnly(){
  const s=B.newState();
  for(let r=1;r<=8;r++){
    assert.ok(B.command(s,{action:'end'}));
    if(r===1){eq(hp(s).slice(0,3),[11,7,9]);eq(s.units.slice(3,7).map(u=>B.label(u.pos)),['C4','E2','E6','H2']);}
    if(r===6)eq(unit(s,'Kito').hp,0);
  }
  eq(hp(s),[2,0,2,6,6,6,6,13]);eq([s.round,s.result,s.reason],[8,'DEFEAT','ROUND LIMIT']);
}
function endTurnForecast(){
  const s=B.newState();
  act(s,'Kito','C2','T2','B2 C2');
  for(let i=0;i<8 && !s.result;i++){
    const before=JSON.stringify(s);
    const projected=B.previewEndTurn(s);
    assert.equal(JSON.stringify(s),before,'inspecting a possible end turn must preserve the committed battle and replay');
    const crewBefore=s.units.filter(u=>u.crew && u.hp);
    eq(projected.crew.map(row=>row.before),crewBefore.map(u=>u.hp));
    assert.ok(B.command(s,{action:'end'}));
    eq(projected.crew.map(row=>row.after),crewBefore.map(u=>u.hp));
    eq([projected.round,projected.result,projected.reason],[s.round,s.result,s.reason]);
    const intents=s.events.filter(e=>e.kind==='intent');
    eq(projected.orders.map(order=>[order.actor,order.path,order.target]),intents.map(e=>[e.unit,e.path,e.target]));
  }
  assert.ok(s.result);assert.equal(B.previewEndTurn(s),null);
  const last=B.newState();
  for(const foe of last.units.filter(u=>!u.crew))foe.hp=0;
  const crab=unit(last,'T1');
  crab.hp=2;crab.pos=cell('F2');
  const tideWin=B.previewEndTurn(last);
  eq(tideWin.tideHits,[{pos:cell('F2'),loss:2}]);eq(tideWin.orders,[]);
  eq(tideWin.result,'VICTORY');eq(crab.hp,2);
}
function lastOrderComparison(){
  const s=B.newState(),order={id:'Oru',dest:cell('D4'),target:'T1'};
  eq(B.compareStrikeAndGuard(s,order),null,'other crew still have choices');
  act(s,'Kito','C2','T2');act(s,'Luma','E6','T3');
  const untouched=JSON.stringify(s);
  eq(B.compareStrikeAndGuard(s,order),{ally:{name:'LUMA',strike:6,guard:3},action:'SHOVE',strikeEnd:'',guardEnd:''});
  assert.equal(JSON.stringify(s),untouched);
  for(const action of ['strike','guard']){
    const branch=B.snapshot(s);assert.ok(B.command(branch,{...order,action}));
    const attackers=branch.events.filter(e=>e.kind==='hit' && e.target==='Luma').map(e=>e.unit);
    eq(attackers,action==='strike'?['T3']:['T1','T3']);
    eq(unit(branch,'Oru').pos,order.dest);
  }
  B.command(s,{...order,action:'strike'});act(s,'Luma','E5','T4');
  const plan={unit:unit(s,'Kito'),dest:cell('D3'),target:unit(s,'T4')};
  const marked=B.previewDamage(s,plan);
  eq([marked.echoFrom,marked.damage,marked.after],['Luma',5,0]);
  plan.target.echo=false;
  const base=B.previewDamage(s,plan);
  eq([base.echoFrom,base.damage,base.after],[null,3,1]);
}
function terminalBranches(){
  const s=B.newState(),order={id:'Kito',dest:cell('B2'),target:'T1'};
  for(const u of s.units){if(!u.crew)u.hp=0;else u.acted=u.id!=='Kito';}
  const crab=unit(s,'T1');crab.hp=3;crab.pos=cell('E2');
  s.round=8;
  const onTide=B.compareStrikeAndGuard(s,order);
  eq([onTide.strikeEnd,onTide.guardEnd],['VICTORY · CREW','VICTORY · TIDE']);
  const wave=B.snapshot(s);B.command(wave,{...order,action:'guard'});
  eq(B.finalBeat(wave),{kind:'tide',phase:'TIDE',column:4});
  crab.pos=cell('D2');
  const last=B.compareStrikeAndGuard(s,order);
  eq([last.strikeEnd,last.guardEnd],['VICTORY · CREW','DEFEAT · ROUND LIMIT']);
  const limit=B.snapshot(s);B.command(limit,{...order,action:'guard'});
  eq(B.finalBeat(limit),{kind:'limit',phase:'FOES'});
  B.command(s,{...order,action:'strike'});
  eq(B.finalBeat(s),{kind:'hit',phase:'CREW',attacker:'Kito',target:'T1',before:3,after:0,echo:0,damage:3});
  assert.ok(s.events.every(e=>e.state.phase==='CREW'));
  eq(B.finalBeat(B.newState()),null);
}
for(const test of [basics,standard,recovery,guardOnly,endTurnForecast,lastOrderComparison,terminalBranches]){test();console.log('PASS',test.name);}
function packageCheck(){
  const scripts=modules.map(m=>'src/'+m+'.js');
  const expected=['.gitattributes','.gitignore','LICENSE','README.md','main.ts','serve.ts','shots.json','vendor/makefun-game.ts','game/index.html',...scripts.map(s=>'game/'+s),'tests/rules.test.mjs','tools/capture-shots.mjs','tools/judge-sheet.html'];
  const shots=JSON.parse(read('shots.json'));
  eq(shots,['push','echo','victory'].map((s,i)=>({name:'0'+(i+1)+'-'+s+'.jpg',query:'?shot='+s})));
  expected.push(...shots.map(s=>'screenshots/'+s.name));
  if(existsSync(new URL('.makefun/owner.json',root)))expected.push('.makefun/owner.json');
  function tree(dir){
    return readdirSync(new URL(dir,root),{withFileTypes:true}).filter(e=>!(dir===''&&e.name==='.git')).flatMap(e=>{
      const name=dir+e.name;assert.ok(!lstatSync(new URL(name,root)).isSymbolicLink(),name);
      return e.isDirectory()?tree(name+'/'):[name];
    });
  }
  eq(tree('').sort(),expected.sort(),'repository tree');
  const html=read('game/index.html');
  eq([...html.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map(m=>m[1]),scripts);
  eq([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]),['board']);
  assert.ok(html.indexOf('<canvas')<html.indexOf('<script') && !/<link\b/i.test(html));
  const lead=['previewDamage(state, plan)','shoveFoeIntoTide(state, plan)','chooseEnemyAction(state, foe)','advanceTurnOrder(state)','terrainAt(col, row)','reachableTiles(state, unit)','drawUnitSilhouette(ctx, unit)','drawRangeOverlays(ctx, view)','drawTurnOrderBar(ctx, view)','handleMouseAndKeys(event)'];
  for(const [i,file] of scripts.entries()){
    const body=read('game/'+file),line=body.split('\n').find(l=>/^\s*function\s/.test(l));
    assert.ok(line.trim()==='function '+lead[i]+' {' && line.length<=48,line);
    assert.ok(!/\bfetch\s*\(|\bXMLHttpRequest\b|serviceWorker|['"]https?:\/\//.test(body),file);
  }
  for(const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g))assert.ok(scripts.includes(m[1]),m[1]);
  const vendor=readFileSync(new URL('vendor/makefun-game.ts',root));
  eq(createHash('sha256').update(vendor).digest('hex'),'dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129');
  for(const shot of shots){
    const img=readFileSync(new URL('screenshots/'+shot.name,root)),p=img.indexOf(Buffer.from([255,192]));
    assert.ok(img.length<=262144 && img.readUInt16BE(0)===0xffd8 && img.readUInt16BE(img.length-2)===0xffd9 && p>0);
    eq([img.readUInt16BE(p+7),img.readUInt16BE(p+5)],[1280,800]);
  }
  console.log('PASS package');
}
if(process.argv.includes('--package'))packageCheck();
