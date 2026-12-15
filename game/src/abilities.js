// Pushes use occupancy after movement; tide and splash bypass direct-hit defenses.
(function (B) {
  function shoveFoeIntoTide(state, plan) {
    const {unit, target, dest} = plan;
    if (unit.id !== 'Oru') return {};
    if (target.id === 'Knell') return {shove:'ANCHORED'};
    const push = target.pos + target.pos - dest;
    if (!B.neighbors(target.pos).includes(push) || B.tiles[push] === 'deep' || B.unitAt(state,push)) return {shove:'BLOCKED'};
    return {shove:'PUSH', push};
  }
  function splashTargets(state, unit, target) {
    return unit.id === 'Knell' ? state.units.filter(u=>u.crew && u.hp && B.distance(u.pos,target.pos) === 1) : [];
  }
  function applyTide(state) {
    for (const u of state.units) {
      u.echo = false;
      u.echoFrom = null;
      if (u.pos % 10 === B.tide[state.round-1]) u.hp = Math.max(0,u.hp-3);
    }
  }
  Object.assign(B,{shoveFoeIntoTide,splashTargets,applyTide});
})(window.BRINECHIME ||= {});
