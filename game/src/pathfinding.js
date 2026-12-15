// Entering shallows spends two movement points but only one step in the pursuit field.
(function (B) {
  function reachableTiles(state, unit) {
    const cost = Array(70).fill(Infinity), parent = Array(70).fill(-1), done = new Set();
    cost[unit.pos] = 0;
    while (true) {
      let p = -1;
      for (let i = 0; i < 70; i++) if (!done.has(i) && cost[i] <= unit.move && (p < 0 || cost[i] < cost[p])) p = i;
      if (p < 0) break;
      done.add(p);
      for (const next of B.neighbors(p)) {
        if (B.tiles[next] === 'deep' || B.unitAt(state,next)) continue;
        const total = cost[p] + (B.tiles[next] === 'shallow' ? 2 : 1);
        if (total <= unit.move && total < cost[next]) { cost[next] = total; parent[next] = p; }
      }
    }
    function path(p) {
      if (!done.has(p)) return [];
      const steps = [p];
      while (parent[p] >= 0) steps.unshift(p = parent[p]);
      return steps;
    }
    return {cost, cells:[...done], path};
  }
  function range(unit, p) { return unit.max + (unit.max >= 2 && B.tiles[p] === 'high' ? 1 : 0); }
  function approachField(state) {
    const field = Array(70).fill(Infinity), queue = [];
    for (const ally of state.units.filter(u=>u.crew && u.hp)) for (const p of B.neighbors(ally.pos)) {
      if (B.tiles[p] !== 'deep' && !B.unitAt(state,p) && field[p] !== 0) { field[p] = 0; queue.push(p); }
    }
    for (let i = 0; i < queue.length; i++) for (const p of B.neighbors(queue[i])) {
      if (B.tiles[p] !== 'deep' && field[p] === Infinity) { field[p] = field[queue[i]] + 1; queue.push(p); }
    }
    return field;
  }
  Object.assign(B,{reachableTiles,range,approachField});
})(window.BRINECHIME ||= {});
