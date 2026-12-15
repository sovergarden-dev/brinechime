// Predictions and committed strikes share the same damage and survival calculation.
(function (B) {
  function previewDamage(state, plan) {
    const {unit, target, dest} = plan;
    const d = B.distance(dest,target.pos);
    if (!target.hp || unit.crew === target.crew || !unit.hp) return {reason:'INVALID TARGET'};
    if (d < unit.min) return {reason:'TOO CLOSE'};
    if (d > B.range(unit,dest)) return {reason:'OUT OF RANGE'};
    const echo = target.echo && (unit.id === 'Oru' || unit.id === 'Kito') ? 2 : 0;
    const garden = Number(B.tiles[target.pos] === 'garden'), guard = target.guard ? 2 : 0;
    const damage = Math.max(1, unit.hit + echo - garden - guard);
    const after = Math.max(0,target.hp - damage);
    const push = after ? B.shoveFoeIntoTide(state,plan) : {};
    const tidal = after > 0 && (push.push ?? target.pos) % 10 === B.tide[state.round-1];
    return {damage, after, echo, echoFrom:echo ? target.echoFrom : null, garden, guard, tidal, afterTide:tidal ? Math.max(0,after-3) : after,
      splash:B.splashTargets(state,unit,target).map(u=>u.id), ...push};
  }
  function applyStrike(state, plan) {
    const f = previewDamage(state,plan);
    if (f.reason) throw Error(f.reason);
    const {unit,target} = plan;
    target.hp = f.after;
    if (f.echo || !target.hp) { target.echo = false; target.echoFrom=null; }
    if (unit.id === 'Luma' && target.hp) { target.echo = true; target.echoFrom=unit.id; }
    for (const id of f.splash) B.byId(state,id).hp--;
    return f;
  }
  Object.assign(B,{previewDamage,applyStrike});
})(window.BRINECHIME ||= {});
