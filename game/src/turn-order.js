// Replay frames own snapshots because a whole enemy phase resolves before its first frame is shown.
(function (B) {
  function advanceTurnOrder(state) {
    if (finish(state) || state.units.some(u=>u.crew && u.hp && !u.acted)) return;
    state.phase = 'TIDE';
    B.applyTide(state);
    frame(state,'tide',420,{text:'TIDE '+String.fromCharCode(65+B.tide[state.round-1])+' · −3 HP'});
    if (finish(state)) return;
    state.phase = 'FOES';
    for (const foe of state.units.filter(u=>!u.crew && u.hp)) {
      const action = B.chooseEnemyAction(state,foe);
      const target = B.byId(state,action.target);
      const text = B.short(foe)+' → '+(target ? B.short(target)+' −'+action.forecast.damage : action.dest===foe.pos?'HOLD':B.label(action.dest));
      frame(state,'intent',foe.id === 'Knell' ? 900 : 600,{unit:foe.id,target:action.target,path:action.path,score:action.score,options:action.options,text});
      move(state,foe,action.path);
      if (target) strike(state,foe,target);
      if (finish(state)) return;
    }
    if (state.round === 8) { state.result = 'DEFEAT'; state.reason = 'ROUND LIMIT'; return; }
    state.round++; state.phase = 'CREW';
    for (const u of state.units) {u.acted = false; u.guard = false;}
  }
  function finish(state) {
    if (!state.units.some(u=>u.crew && u.hp)) { state.result = 'DEFEAT'; state.reason = 'CREW LOST'; }
    else if (!state.units.some(u=>!u.crew && u.hp)) state.result = 'VICTORY';
    return Boolean(state.result);
  }
  function snapshot(s) {
    return {round:s.round,phase:s.phase,result:s.result,reason:s.reason,units:s.units.map(u=>({...u}))};
  }
  function frame(s,kind,ms,details) { s.events.push({kind,ms,state:snapshot(s),...details}); }
  function move(s,u,path) {
    for (const pos of path.slice(1)) {
      const from=u.pos;u.pos=pos;frame(s,'move',85,{unit:u.id,from,path,text:B.short(u)+' · '+B.label(pos)});
    }
  }
  function strike(s,unit,target) {
    const f = B.applyStrike(s,{unit,target,dest:unit.pos});
    frame(s,'hit',160,{unit:unit.id,target:target.id,forecast:f,text:B.short(unit)+' → '+B.short(target)+' −'+f.damage});
    if (f.push !== undefined) {
      const from=target.pos;target.pos=f.push;frame(s,'push',140,{unit:target.id,from,text:'SHOVE → '+B.label(f.push)});
    }
  }
  function command(s,{id,dest,target:targetId,action}) {
    if (s.result || s.phase !== 'CREW') return false;
    const unit = B.byId(s,id), target = B.byId(s,targetId);
    if (action !== 'end') {
      if (!unit?.crew || !unit.hp || unit.acted || !['guard','strike'].includes(action)) return false;
      const path = B.reachableTiles(s,unit).path(dest);
      if (!path.length || (action === 'strike' && (!target || B.previewDamage(s,{unit,target,dest}).reason))) return false;
      s.events = []; move(s,unit,path); unit.acted = true;
      if (action === 'strike') strike(s,unit,target);
      else { unit.guard = true; frame(s,'guard',160,{unit:id,text:B.short(unit)+' · GUARD'}); }
    } else {
      s.events = [];
      for (const u of s.units.filter(u=>u.crew && u.hp && !u.acted)) { u.guard = true; u.acted = true; }
    }
    advanceTurnOrder(s);
    return true;
  }
  function previewEndTurn(state) {
    if (state.result || state.phase !== 'CREW') return null;
    const projected = snapshot(state);
    if (!command(projected, {action:'end'})) return null;
    const tideFrame = projected.events.find(event => event.kind === 'tide');
    const tideHits = [];
    for (const before of state.units) {
      const after = B.byId(tideFrame.state, before.id);
      if (before.hp > after.hp) tideHits.push({pos:before.pos, loss:before.hp-after.hp});
    }
    const orders = projected.events.filter(event => event.kind === 'intent').map(event => ({
      actor:event.unit,
      path:event.path,
      target:event.target,
      targetPos:event.target ? B.byId(event.state,event.target).pos : null
    }));
    const crew = state.units.filter(unit => unit.crew && unit.hp).map(unit => ({
      name:B.short(unit),
      before:unit.hp,
      after:B.byId(projected,unit.id).hp
    }));
    return {crew,orders,tideHits,result:projected.result,reason:projected.reason,round:projected.round};
  }
  Object.assign(B,{advanceTurnOrder,command,snapshot,finish,previewEndTurn});
})(window.BRINECHIME ||= {});
