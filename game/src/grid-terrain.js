// Tiles use row-major indices; the tide schedule uses zero-based columns.
(function (B) {
  function terrainAt(col, row) {
    return tiles[row * 10 + col];
  }
  function tile(label) { return (Number(label.slice(1)) - 1) * 10 + label.charCodeAt(0) - 65; }
  function label(n) { return String.fromCharCode(65 + n % 10) + (1 + Math.floor(n / 10)); }
  function distance(a, b) { return Math.abs(a % 10 - b % 10) + Math.abs(Math.floor(a / 10) - Math.floor(b / 10)); }
  function neighbors(n) {
    return [n - 10, n + 1, n + 10, n - 1].filter(i => i >= 0 && i < 70 && distance(n, i) === 1);
  }
  function newState() {
    const units = lineup.map(([id, name, start, hp, move, min, max, hit], index) =>
      ({id, name, pos: tile(start), hp, full: hp, move, min, max, hit, crew: index < 3, acted: false, guard: false, echo: false}));
    return {units, round: 1, phase: 'CREW', result: '', reason: ''};
  }
  const tiles = Array(70).fill('floor');
  for (const [type, list] of Object.entries({deep:'A1 B1 I1 J1 J2 G3 G5 J6 A7 B7 I7 J7', shallow:'E1 B3 I3 B5 I5 E7', high:'C2 C6', garden:'H2 D3 D5 H6'}))
    for (const cell of list.split(' ')) tiles[tile(cell)] = type;
  const lineup = [
    ['Oru','ORU · SHELLBACK','B4',12,3,1,1,3], ['Kito','KITO · KITEFIN','B2',7,4,2,3,3],
    ['Luma','LUMA · CHANTER','B6',9,4,1,2,2], ...['E4','G2','G6','H4'].map((p,i)=>['T'+(i+1),'CLACK '+(i+1),p,6,2,1,1,3]),
    ['Knell','KNELL','I4',16,0,1,4,4]
  ];
  const tide = [5,6,7,8,7,6,5,4];
  const unitAt = (s,p) => s.units.find(u=>u.hp && u.pos === p);
  const byId = (s,id) => s.units.find(u=>u.id === id);
  const short = u => u.name.split(' · ')[0];
  Object.assign(B,{terrainAt,tile,label,distance,neighbors,newState,tiles,tide,unitAt,byId,short});
})(window.BRINECHIME ||= {});
