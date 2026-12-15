// Score immediate actions against the board left by the preceding foe.
(function (B) {
  function chooseEnemyAction(state, foe) {
    const walk = B.reachableTiles(state,foe), options = [];
    function option(dest, score, target = null, forecast = null) {
      return {dest, score, target, forecast, cost:walk.cost[dest], path:walk.path(dest)};
    }
    function terrainScore(p) {
      return 2 * Number(B.tiles[p] === 'garden') - 4 * Number(p % 10 === B.tide[state.round]) - walk.cost[p];
    }
    for (const dest of walk.cells) for (const target of state.units.filter(u=>u.crew && u.hp)) {
      const f = B.previewDamage(state,{unit:foe,target,dest});
      if (f.reason) continue;
      const kills = Number(!f.after) + f.splash.filter(id=>B.byId(state,id).hp === 1).length;
      options.push(option(dest,100*kills + 12*(target.hp-f.after) + 5*f.splash.length - target.hp + terrainScore(dest),target.id,f));
    }
    if (!options.length && foe.move) {
      const field = B.approachField(state);
      for (const dest of walk.cells) if (Number.isFinite(field[dest])) options.push(option(dest,-10*field[dest]+terrainScore(dest)));
    }
    options.sort((a,b)=>b.score-a.score || a.cost-b.cost || a.dest-b.dest || state.units.findIndex(u=>u.id===a.target)-state.units.findIndex(u=>u.id===b.target));
    return {...(options[0] || option(foe.pos,0)), options};
  }
  B.chooseEnemyAction = chooseEnemyAction;
})(window.BRINECHIME ||= {});
