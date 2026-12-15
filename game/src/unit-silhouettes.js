// Each figure is centered on its local origin for reuse on the board, turn cards and field guide.
(function (B) {
  function drawUnitSilhouette(ctx, unit) {
    const c = ctx;
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 2.8;
    const ink='#061222', mint='#54eada', light='#cbfff1', teal='#208b8b', orange='#ff6359', pink='#ffae80', red='#932d48', gold='#ffc95b';
    function shape(d,fill,stroke=ink,width=2.8) {
      const p=new Path2D(d); c.fillStyle=fill; c.fill(p);
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
    }
    function line(d,tone,w=2){const p=new Path2D(d);c.strokeStyle=tone;c.lineWidth=w;c.stroke(p);}
    function oval(x,y,a,b,color){c.beginPath();c.ellipse(x,y,a,b,0,0,2*Math.PI);c.fillStyle=color;c.fill();}
    function eye(x,y){oval(x,y,4,4,ink);oval(x+0.5,y-1,1.4,1.4,'#fff1ce');}
    oval(1,18,33,9,'#102e39');
    if(unit.crew){oval(0,14,32,9,'#1a6468');line('M-29 15 Q0 28 30 14','#8be2cd',1.7);}
    else shape('M-35 13 L0 2 35 13 0 25 Z','#572d40','#ef856b',1.6);
    if(unit.id==='Oru'){
      shape('M-18 4 Q-30 7 -30 17 Q-21 21 -12 13 M7 7 Q3 21 11 22 Q19 19 20 8',teal);
      shape('M-22 -9 Q-35 -13 -31 -18 Q-20 -18 -13 -11 M9 -6 Q13 -20 23 -17 Q28 -13 21 -6',mint);
      shape('M12 -9 Q27 -20 33 -9 L35 -3 Q33 7 17 8 L10 3',mint);
      shape('M-31 -3 L-23 -18 -8 -24 9 -21 20 -12 20 1 8 14 -12 16 -25 10 Z',teal);
      shape('M-26 -5 L-18 -16 -5 -20 8 -17 15 -9 14 0 4 10 -12 11 -21 6 Z',mint);
      shape('M-16 -7 L-6 -15 6 -10 7 0 -4 7 -15 2 Z','#36978b',ink,1.8);
      line('M-16 -7 L-25 -6 M-6 -15 L-6 -20 M6 -10 L14 -12 M7 0 L14 3 M-4 7 L-4 12 M-15 2 L-21 7',teal);
      line('M-19 -15 L-7 -20 5 -18',light,2.3);eye(29,-7);
    }else if(unit.id==='Kito'){
      shape('M-10 3 Q-24 3 -28 13 Q-32 23 -38 18 Q-31 32 -21 16 Q-17 9 -4 10',mint);
      shape('M27 -6 Q10 -6 -5 -28 L-6 -35 Q-22 -19 -24 -4 L-12 2 Q-17 14 -10 30 Q3 18 16 12 L31 3 Z',teal);
      shape('M26 -5 Q7 -8 -5 -29 Q-17 -17 -19 -7 L-6 -1 Q-12 12 -8 23 Q6 8 25 5 Z',mint);
      shape('M-17 -9 L-7 -23 0 -10 12 -4 -6 -7 Z',light,null);
      line('M-7 18 Q1 7 16 3',light,2);eye(20,-3);
    }else if(unit.id==='Luma'){
      shape('M-17 5 Q-23 10 -33 6 Q-27 22 -4 21 L23 17 Q31 10 19 3 L15 -10 Q14 -17 3 -16 Q-7 -14 -8 -7 Z',mint);
      shape('M3 -11 Q-10 -31 -6 -35 Q2 -37 9 -14 M11 -13 Q13 -37 20 -36 Q26 -31 17 -10',light);
      shape('M-24 8 Q-25 -6 -17 -13 Q-7 -22 2 -12 Q8 -1 -1 9 Q-12 20 -24 8','#855a99');
      shape('M-18 4 L-15 -8 -6 -12 -2 -2 -8 8 Z','#ce9bff',ink,1.8);
      line('M-14 -5 L-8 -9 -7 -4','#ffe4ff',2.4);
      line('M-19 16 Q1 22 21 12',teal,3);eye(17,-6);
    }else if(unit.id==='Knell'){
      for(const d of ['M-13 0 Q-29 -8 -35 2 Q-42 15 -29 15 Q-34 9 -27 7 L-14 17','M-11 4 Q-23 16 -26 11 Q-26 29 -13 22 L0 12','M7 6 Q8 21 21 14 Q16 33 3 24 L-4 13','M14 -1 Q29 -4 31 10 Q33 15 38 9 Q36 30 24 19 L11 10'])shape(d,red);
      shape('M-21 0 Q-23 -19 -6 -24 Q12 -29 20 -12 Q32 10 16 16 Q3 11 -10 16 Q-18 15 -21 0','#40243b');
      shape('M-24 -8 Q-15 -14 -15 -24 Q-14 -35 -4 -36 L-5 -40 2 -41 4 -36 Q16 -35 17 -21 Q17 -13 23 -9 L21 -5 Q0 -10 -24 -4 Z',gold);
      line('M-12 -17 Q-11 -28 -6 -30','#fff0b1',3);line('M-18 -10 Q-1 -16 17 -10','#ac662e',3);
      shape('M-15 -1 L-4 1 -11 5 Z',orange,null);shape('M4 1 L14 -2 10 5 Z',orange,null);
      for(const x of [-29,-17,12,28])oval(x,15,2,2,pink);
    }else{
      for(const sign of [-1,1]){c.save();c.scale(sign,1);line('M12 3 L23 6 29 14 M13 7 L22 13 22 19 M7 10 L14 18 12 22',ink,5.5);line('M12 3 L23 6 29 14 M13 7 L22 13 22 19 M7 10 L14 18 12 22',orange,2.5);c.restore();}
      shape('M-12 0 Q-31 1 -34 -16 Q-37 -26 -25 -31 Q-30 -18 -22 -16 Q-18 -17 -16 -26 Q-9 -15 -18 -8 L-6 -4',orange);
      shape('M11 1 Q27 -1 32 -12 Q35 -21 29 -24 Q29 -17 24 -15 Q20 -15 21 -22 Q12 -17 17 -9 L5 -5',orange);
      shape('M-21 -4 L-14 -14 2 -17 15 -12 21 0 15 9 1 14 -14 10 Z',red);
      shape('M-18 -5 L-10 -12 2 -14 12 -10 17 -2 9 4 -7 6 Z',orange);
      line('M-13 -7 Q-4 -15 7 -10',pink,2.4);eye(-12,-8);eye(-1,-10);
    }
    c.restore();
  }
  B.drawUnitSilhouette=drawUnitSilhouette;
})(window.BRINECHIME ||= {});
