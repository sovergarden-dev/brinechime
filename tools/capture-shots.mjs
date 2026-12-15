import {spawnSync} from 'node:child_process';
import {existsSync,readFileSync,writeFileSync,mkdirSync,mkdtempSync,renameSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../',import.meta.url));
const work=resolve(process.env.BRINECHIME_PREVIEW || join(root,'../preview'));
mkdirSync(work,{recursive:true});
const stage=mkdtempSync(join(work,'capture-')),profile=join(stage,'profile');
const chrome=process.env.CHROME_PATH || [process.env.ProgramFiles && join(process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe'),'/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p && existsSync(p));
if(!chrome)throw Error('Set CHROME_PATH to the Chrome executable.');
const shots=JSON.parse(readFileSync(join(root,'shots.json'),'utf8'));
const expected=[
  {round:1,selected:'Oru',dest:'D4',target:'T1',hp:'12 7 9 6 3 4 6 16',pos:'B4 C2 E6 E4 G2 G6 H4 I4',echo:'T3',acted:'Kito Luma',damage:3},
  {round:2,selected:'Kito',dest:'D3',target:'T4',hp:'12 7 6 0 3 4 4 16',pos:'D4 C2 E5 F4 E2 F6 F4 I4',echo:'T4',acted:'Luma',damage:5},
  {round:5,selected:'Oru',dest:'H4',target:null,hp:'8 3 2 0 0 0 0 0',pos:'H4 F4 H5 F4 E2 F5 F4 I4',echo:'',acted:'Kito Luma',damage:undefined}
];
function capture(shot,i,quality){
  const url=pathToFileURL(join(root,'game/index.html'));url.search=shot.query;url.searchParams.set('export',quality);
  const r=spawnSync(chrome,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--dump-dom','--virtual-time-budget=3000','--window-size=1280,800','--force-device-scale-factor=1','--user-data-dir='+profile,url.href],{encoding:'utf8',timeout:30000,maxBuffer:8*1024*1024});
  if(r.status!==0)throw Error(r.error?.message || r.stderr);
  const field=name=>r.stdout.match(new RegExp('data-field="'+name+'">([^<]+)'))?.[1];
  const s=JSON.parse(field('state')||'{}'),e=expected[i];assert.ok(s.ok,s.error||'Missing scene');
  assert.equal(s.scene,url.searchParams.get('shot'));assert.equal(s.phase,'CREW');assert.equal(s.result,i===2?'VICTORY':'');
  for(const key of ['round','selected','dest','target'])assert.equal(s[key],e[key],key);
  for(const key of ['hp','pos'])assert.equal(s.units.map(u=>u[key]).join(' '),e[key],key);
  for(const flag of ['echo','acted'])assert.equal(s.units.filter(u=>u[flag]).map(u=>u.id).join(' '),e[flag],flag);
  assert.equal(s.forecast?.damage,e.damage);
  if(i===0){
    assert.equal(s.forecast.push,35);assert.equal(s.forecast.afterTide,0);
    assert.deepEqual(s.comparison,{ally:{name:'LUMA',strike:6,guard:3},action:'SHOVE',strikeEnd:'',guardEnd:''});
  }
  if(i===1){
    assert.equal(s.forecast.echo,2);assert.equal(s.forecast.echoFrom,'Luma');assert.equal(s.forecast.after,0);
    assert.equal(s.comparison,null);
  }
  if(i===2)assert.deepEqual(s.ending,{kind:'hit',phase:'CREW',attacker:'Kito',target:'Knell',before:5,after:0,echo:2,damage:5});
  const uri=field('jpeg');assert.ok(uri?.startsWith('data:image/jpeg;base64,'));
  const b=Buffer.from(uri.split(',')[1],'base64');assert.equal(b.readUInt16BE(0),0xffd8);assert.equal(b.readUInt16BE(b.length-2),0xffd9);
  const off=b.indexOf(Buffer.from([255,192]));assert.ok(off>0);assert.equal(b.readUInt16BE(off+5),800);assert.equal(b.readUInt16BE(off+7),1280);
  return b;
}
let installed=false;
try{
  for(const quality of [88,84,80,76]){
    const batch=shots.map((shot,i)=>capture(shot,i,quality));
    if(batch.some(b=>b.length>245760))continue;
    const incoming=join(stage,'screenshots'),gallery=join(root,'screenshots'),old=join(stage,'previous');
    mkdirSync(incoming);batch.forEach((b,i)=>writeFileSync(join(incoming,shots[i].name),b));
    const decoder=join(stage,'decode.html');
    const pictures=shots.map(s=>'<img src="screenshots/'+s.name+'">').join('');
    writeFileSync(decoder,'<!doctype html><body>'+pictures+'<script>window.onload=()=>{document.body.dataset.decoded=Array.from(document.images).every(i=>i.naturalWidth===1280 && i.naturalHeight===800);};</script>');
    const decoded=spawnSync(chrome,['--headless=new','--disable-gpu','--disable-background-networking','--dump-dom','--virtual-time-budget=3000','--user-data-dir='+profile,pathToFileURL(decoder).href],{encoding:'utf8',timeout:30000,maxBuffer:1024*1024});
    assert.ok(decoded.status===0 && decoded.stdout.includes('<body data-decoded="true">'),'Chrome failed to decode staged gallery');
    const had=existsSync(gallery);if(had)renameSync(gallery,old);
    try{renameSync(incoming,gallery);}catch(e){if(had)renameSync(old,gallery);throw e;}
    console.log(JSON.stringify({quality,width:1280,height:800,bytes:batch.map(b=>b.length)}));installed=true;break;
  }
  if(!installed)throw Error('JPEG budget exceeded. Simplify board detail and recapture.');
}finally{if(installed)rmSync(stage,{recursive:true,force:true,maxRetries:3});}
