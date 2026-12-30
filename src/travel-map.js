// Original offline illustrations. Each painter works in a 160 × 160 cutout,
// or on a 960 × 640 spread matching the proportions of the four hinges.
const ink = '#243947', blue = '#30657a', tide = '#448f98', aqua = '#8acac3';
const pine = '#206458', jade = '#43936c', leaf = '#9cbb61';
const red = '#cf4731', brick = '#953737', clay = '#c16a42', ochre = '#df9140';
const gold = '#ffbf4e', sand = '#f6d596', cream = '#fff3d4', white = '#fffdfa';

class Brush {
  constructor(ctx) {
    this.ctx = ctx;
    ctx.lineCap = ctx.lineJoin = 'round';
  }

  // Pairs draw straight edges. A bracketed run includes the control points
  // of a quadratic or cubic segment and ends at the next corner.
  trace(x, y, ...edges) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 0; i < edges.length; i++) {
      const edge = edges[i];
      if (typeof edge === 'number') ctx.lineTo(edge, edges[++i]);
      else if (edge.length === 4) ctx.quadraticCurveTo(...edge);
      else ctx.bezierCurveTo(...edge);
    }
  }

  shape(color, ...points) {
    this.trace(...points);
    this.ctx.fillStyle = color;
    this.ctx.fill();
  }

  line(color, width, ...points) {
    this.trace(...points);
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = width;
    this.ctx.stroke();
  }

  rect(color, x, y, width, height) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, width, height);
  }

  oval(color, x, y, rx, ry = rx, tilt = 0) {
    this.ctx.beginPath();
    this.ctx.ellipse(x, y, rx, ry, tilt, 0, 2 * Math.PI);
    this.ctx.fillStyle = color;
    this.ctx.fill();
  }

  ring(color, width, x, y, rx, ry = rx) {
    this.ctx.beginPath();
    this.ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = width;
    this.ctx.stroke();
  }

  at(x, y, scale, draw, angle = 0) {
    this.ctx.save();
    this.ctx.translate(x, y);
    this.ctx.rotate(angle);
    this.ctx.scale(scale, scale);
    draw(this);
    this.ctx.restore();
  }
}

function arches(p, x, y, count, step, width, height, color = ink, trim = cream) {
  for (let i = 0; i < count; i++) {
    const left = x + step * i;
    p.shape(color, left,y+height, left,y+width/2, [left,y-width*.2,left+width,y-width*.2,left+width,y+width/2], left+width,y+height);
    p.rect(trim, left+width*.42,y+2, width*.14,height-2);
    p.rect(trim, left,y+width*.6, width,1);
  }
}

function windows(p, x, y, cols, rows, step, height, color = blue) {
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < cols; i++) {
      const left = x + step*i, top = y + row*(height+5);
      p.rect(color,left,top,step*.56,height);
      if(height>8){
        p.rect('rgba(254,195,111,.64)',left+.7,top+1,step*.19,height*.73);
        p.rect('rgba(255,229,167,.72)',left,top+height*.53,step*.56,.8);
      }
      p.rect(sand,left,top+height,step*.63,1);
    }
  }
}

// Overhanging tile roof. The two ridges and the underside are separate paper layers.
function eaves(p, x, y, width, rise, color = ink, trim = gold) {
  const left = x - width/2, right = x + width/2, top = y-rise;
  p.shape(brick, left,y-5, [x,y+3,right,y-5], right-10,y+5, left+10,y+5);
  p.shape(color, left,y-7, [left+13,y-2,x-width*.19,top], x+width*.19,top,
    [right-13,y-2,right,y-7], right-5,y, [x,y+5,left+5,y]);
  p.line('rgba(0,16,31,.39)',2.7,left+7,y-3,[x,y+2,right-7,y-3]);
  for(let i=-6;i<=6;i++)p.oval(trim,x+width*.063*i,y+3-i*i*.075,1.2,.9);
  for (let i = -5; i <= 5; i++) {
    p.line('rgba(255,251,213,.24)',.9, x+i*width*.032,top+2, x+i*width*.074,y-1);
  }
  p.line(trim,1.8, left,y-6, [left+7,y+1,x,y+2], [right-7,y+1,right,y-6]);
  p.line(trim,2.2, x-width*.21,top-2, x-width*.18,top, x+width*.18,top, x+width*.21,top-2);
}

function lantern(p, x, y, r = 5) {
  p.rect(gold,x-1,y,2,2*r);
  p.oval(brick,x,y,r*1.15,r*1.23);
  p.oval(red,x-1,y-1,r*.91,r);
  p.oval('#ff8952',x-2,y-1,r*.32,r*.79);
  p.rect(gold,x-r*.62,y-r*1.21,r*1.24,2);
  p.rect(gold,x-r*.62,y+r,r*1.24,2);
}

function crown(p,x,y,r,dark=pine,mid=jade,light=leaf) {
  p.oval(dark,x,y,r,r*.76);
  p.oval(mid,x-r*.26,y-r*.36,r*.89,r*.67);
  for(let i=0;i<7;i++){
    const a=i*2.4,d=.66*r;
    p.oval(i%3?mid:dark,x+d*Math.cos(a),y-r*.28+d*.85*Math.sin(a),r*.46,r*.43,a);
  }
  for(let i=0;i<9;i++){
    const a=i*2.41;
    p.oval(i%4?light:mid,x-r*.38+r*.4*Math.cos(a),y-r*.66+r*.35*Math.sin(a),r*.22,r*.14,-.39);
  }
  if(r>10)p.line('rgba(255,238,171,.48)',1,x+r*.05,y+r*.34,x-r*.12,y-r*.12,x+r*.21,y-r*.4);
}

function fir(p, x, y, h, dark = pine, light = jade) {
  p.rect(ink,x-1,y-h*.6,2,h*.6);
  for (let i = 0; i < 3; i++) {
    const radius = h*(.28-.04*i), tip = y-h*(.61+.195*i);
    p.shape(dark, x,tip, x+radius,tip+h*.48, x-radius,tip+h*.48);
    p.shape(light, x,tip, x-1,tip+h*.4, x-radius,tip+h*.48);
  }
}

function water(p,y,color=tide) {
  p.shape(color,6,y,154,y,142,152,117,156,38,156,16,151);
  p.ctx.save();p.ctx.clip();
  const wash=p.ctx.createLinearGradient(8,y,35,156);
  wash.addColorStop(0,'rgba(22,57,84,.44)');wash.addColorStop(.58,'rgba(53,176,185,.18)');
  wash.addColorStop(1,'rgba(132,230,190,.43)');p.rect(wash,5,y,150,156-y);
  const rng=randomInk(y*213);
  for(let i=0;i<36;i++){
    const x=9+rng()*134,top=y+rng()*(155-y);
    reflection(p,x,top,1.3+rng()*8,.26+rng()*.68);
  }
  p.ctx.restore();
}

function gull(p, x, y, size, color = ink) {
  p.line(color,1.9, x-size,y-3, [x-3,y-4,x,y+2], [x+2,y-4,x+size,y-5]);
}

function sail(p, x, y, size, color = red) {
  p.at(x,y,size,b => {
    b.shape(ink,-14,0, 15,-1, 10,4, -9,4);
    b.line(ink,1.4, 0,0, 0,-30);
    b.shape(color,-2,-29, -3,-3, -15,-3);
    b.shape(cream,2,-25, 12,-5, 2,-4);
    b.line(cream,1, -9,0, 8,0);
  });
}

// Tianjin — river machinery, kites and red brick.
function tianjinEye(p) {
  p.oval('#c1e0dc',80,71,59);
  p.oval('#ffba66',104,50,26);
  for (let i = 0; i < 24; i++) {
    const angle = i*Math.PI/12;
    const x = 80+60*Math.cos(angle), y = 71+60*Math.sin(angle);
    p.line(cream,1.6, 80,71, x,y);
    p.line(blue,.9, 80+12*Math.cos(angle-.5),71+12*Math.sin(angle-.5), x,y);
    p.oval(ink,x,y,4.7,4.3);
    p.rect(i%3 ? red : gold, x-3.7,y-3,7.4,3.6);
  }
  p.ring(white,4,80,71,55);
  p.ring(blue,1.5,80,71,52);
  p.ring(cream,2,80,71,13);
  for (const side of [-1,1]) {
    p.line(ink,9, 80,71, 80+side*34,136);
    p.line(white,5, 79,70, 79+side*34,136);
    p.shape(red,80+side*32,129, 80+side*62,124, 80+side*57,136, 80+side*29,136);
  }
  p.oval(red,80,71,8);
  p.oval(gold,80,71,4);
  water(p,139);
  p.rect(ink,7,135,146,6);
  p.rect(sand,8,133,144,3);
  for (const x of [36,116]) p.rect(blue,x,141,10,7);
}

function drumTower(p) {
  p.oval('#ffcb71',53,61,36);
  gull(p,121,34,10);
  crown(p,29,125,20);
  crown(p,128,122,22);
  p.shape('#76635a',16,153, 24,107, 136,107, 145,153);
  for (let y = 114; y < 151; y += 7) {
    p.rect('#a18a70',24,y,112,1);
    for (let x = 29+y%2*9; x < 135; x += 19) p.rect('#a18a70',x,y,1,7);
  }
  arches(p,64,116,1,0,32,37,ink,ink);
  p.line(sand,2,60,151,60,132,[60,107,100,107,100,132],100,151);
  p.rect(cream,19,105,122,6);
  for (let i = 0; i < 3; i++) {
    const y = 44+24*i, width = 58+i*16;
    p.rect(brick,80-width/2,y,width,15);
    windows(p,84-width/2,y+4,5,1,(width-4)/5,8,ink);
    for (let x = 80-width/2; x <= 80+width/2; x += width/4) p.rect(red,x-2,y,4,16);
    eaves(p,80,y-2,width+36,i ? 14 : 23,blue);
  }
  p.rect(ink,72,92,16,14);
  p.oval(gold,80,99,4);
  lantern(p,38,100);
  lantern(p,122,100);
  p.rect(clay,12,152,136,3);
}

function cultureStreet(p) {
  // A swallow kite drifting above the carved paifang.
  p.line(brick,1.3,34,99,[66,54,46,31]);
  p.shape(ink,16,15, 44,24, 56,9, 57,25, 77,40, 51,36, 32,52, 34,33);
  p.shape(red,21,19, 46,27, 35,31);
  p.shape(aqua,56,18, 55,31, 49,28);
  p.oval(gold,45,30,5);
  p.line(red,2,34,40,[13,48,19,62]);
  for (const x of [7,116]) {
    p.rect(clay,x+4,110,29,42);
    p.rect(ink,x+9,115,19,35);
    eaves(p,x+18,110,36,17,blue);
    lantern(p,x+15,124,6);
  }
  p.shape(sand,11,154, 65,114, 94,114, 148,154);
  for (const x of [27,54,106,133]) {
    p.rect(brick,x-4,82,8,69);
    p.rect(red,x-4,83,4,64);
    p.rect(blue,x-8,144,16,10);
    p.rect(gold,x-6,105,12,4);
  }
  for (const x of [37,123]) eaves(p,x,84,57,16,pine);
  p.rect(blue,47,64,66,32);
  p.rect(cream,53,73,54,17);
  p.rect(pine,56,75,48,13);
  for (let x = 62; x < 104; x += 12) p.shape(gold,x,77,x+4,81,x,85,x-4,81);
  eaves(p,80,66,88,21,pine);
  lantern(p,41,100);
  lantern(p,119,100);
  p.rect(ink,11,152,138,3);
}

function jiefang(p) {
  p.oval(gold,101,65,46);
  for (let i = 0; i < 6; i++) {
    const x = 16+i*21, y = 65+(i*17)%28;
    p.rect(i%2 ? clay : brick,x,y,21,50);
    windows(p,x+3,y+4,3,2,6,7,cream);
    p.shape(ink,x-2,y, x+9,y-12, x+23,y);
  }
  p.rect(cream,68,42,24,66);
  p.oval(pine,80,43,12);
  p.line(pine,2,80,40,80,15);
  p.oval(ink,80,60,9);
  p.oval(cream,80,60,7);
  p.line(brick,1.5,80,55,80,60,85,62);
  water(p,118);
  for (const x of [14,111]) {
    p.rect('#896b56',x,108,34,27);
    p.rect(sand,x,111,30,8);
  }
  for (const side of [-1,1]) {
    const x = 80+side*41;
    p.line(ink,6, 80+side*72,110, x,81, 80+side*3,94, 80,110, x,110, x,81);
    p.line(tide,3, 80+side*72,108, x,79, 80+side*3,92, 80,108);
    for (let i = 0; i < 3; i++) p.line(blue,3, x-side*12*i,108, x-side*12*(i+1),83+i*4, x-side*12*(i+1),108);
  }
  p.rect(ink,5,108,150,7);
  p.rect(cream,5,108,150,2);
  p.shape(brick,50,141,111,139,102,147,58,147);
  p.rect(cream,61,129,33,12);
  windows(p,63,131,4,1,8,6);
}

function cathedral(p) {
  p.oval('#f7c476',79,63,47);
  for (const x of [79,37,121]) {
    const base = x===79 ? 44 : 64;
    p.rect('#d78d5d',x-16,base,32,86);
    p.oval(pine,x,base,16,20);
    p.oval(jade,x-4,base-3,8,16,-.16);
    p.line(ink,2,x,base-17,x,base-34);
    p.line(ink,2,x-5,base-29,x+5,base-29);
    p.rect(cream,x-18,base,36,5);
    arches(p,x-11,base+8,2,12,9,17,ink,sand);
    p.rect(cream,x-18,base+25,36,3);
    for (let y = base+32; y < 149; y += 9) p.rect(cream,x-16,y,32,3);
    arches(p,x-7,base+43,1,0,14,31,blue,cream);
  }
  p.shape(brick,50,149,50,89,80,62,110,89,110,149);
  p.line(cream,5,46,91,80,61,114,91);
  p.oval(ink,80,91,13);
  p.ring(cream,2,80,91,13);
  for (let i = 0; i < 8; i++) p.oval(gold,80+7*Math.cos(i*.785),91+7*Math.sin(i*.785),2.5);
  arches(p,66,110,1,0,28,40,ink,ochre);
  p.rect(sand,16,149,128,6);
  for (const x of [16,144]) crown(p,x,140,11);
}

function tvTower(p) {
  p.oval('#ef9460',87,85,49);
  p.line(cream,3,27,88,58,88);
  p.line(cream,2,99,66,129,66);
  gull(p,37,55,9);
  for (let x = 17; x < 149; x += 13) crown(p,x,119,9);
  water(p,122);
  p.shape(ink,52,138, 70,115, 77,52, 84,52, 90,115, 108,138);
  p.shape(cream,57,136, 74,109, 77,55, 80,55, 79,137);
  p.rect(ink,78,8,4,45);
  for (let y = 12; y < 42; y += 8) p.rect(red,78,y,4,4);
  p.shape(blue,52,49, 70,42, 90,42, 108,49, 95,61, 65,61);
  p.line(ink,6,58,54,102,54);
  p.line(white,3,52,49,108,49);
  p.line(gold,2,62,58,98,58);
  p.oval(blue,80,137,32,5);
  p.oval(cream,80,135,30,3);
  sail(p,125,142,.84);
}

// Harbin — brick, copper, silver birch and translucent ice.
function onionDome(p, x, y, r) {
  p.at(x,y,r/20,b => {
    b.line(ochre,2,0,-50,0,-33);
    b.line(ochre,2,-4,-45,4,-45);
    b.shape(pine,-15,0, [-34,-20,-6,-26,0,-39], [6,-26,34,-20,15,0]);
    b.shape('#4b9991',-13,-2, [-24,-23,-9,-21,0,-37], [-8,-18,-4,-14,-5,-2]);
    b.line(gold,1.5,0,-37,[14,-18,9,-1]);
    b.line(aqua,1.5,0,-37,[-14,-18,-9,-1]);
    b.rect(white,-18,-2,36,4);
  });
}

function sophia(p) {
  p.oval('#94c1ce',74,86,57);
  p.rect(clay,51,67,58,61);
  arches(p,57,69,4,12,8,21,ink,sand);
  onionDome(p,80,66,23);
  for (const x of [35,125]) {
    p.rect(brick,x-13,93,26,53);
    onionDome(p,x,93,12);
    arches(p,x-9,100,2,10,8,24,blue,sand);
    p.rect(sand,x-13,129,26,2);
  }
  p.shape('#ad4b36',45,147,45,111, [80,54,115,111],115,147);
  p.line(white,5,42,110,[80,52,118,110]);
  p.line(sand,2,51,110,[80,68,109,110]);
  p.oval(blue,80,99,9);
  p.ring(ochre,2,80,99,10);
  p.line(gold,2,80,92,80,106);
  p.line(gold,2,74,99,86,99);
  arches(p,65,112,1,0,30,35,ink,clay);
  fir(p,19,146,51,blue,white);
  fir(p,137,146,38,blue,white);
  p.oval('#8ab3c6',80,149,70,6);
  p.oval(white,77,146,68,5);
}

function centralStreet(p) {
  p.oval('#547297',85,75,54);
  p.oval(cream,100,47,15);
  p.shape('#aec8da',9,151,61,104,100,104,149,151,116,156,40,156);
  for (let i = 0; i < 6; i++) {
    const y = 113+i*7;
    for (let x = 67-i*5; x < 99+i*6; x += 13) p.oval('#6d90aa',x+i%2*3,y,5,1.8);
  }
  for (const [x,y,width,color] of [[50,70,24,clay],[87,77,26,sand],[105,56,39,'#d98750'],[15,46,42,ochre]]) {
    p.rect(color,x,y,width,122-y);
    p.rect(cream,x-3,y,width+6,4);
    p.rect(brick,x-2,93,width+4,6);
    windows(p,x+4,y+8,3,y<60 ? 2 : 1,(width-4)/3,11,ink);
    arches(p,x+3,100,3,width*.31,width*.23,22,gold,brick);
    p.rect(white,x-3,91,width+6,3);
  }
  p.oval(pine,36,35,14,17);
  p.shape(white,21,34,[38,2,51,34],[48,22,21,34]);
  p.rect(blue,19,35,34,11);
  p.line(white,2,19,35,54,35);
  for (const x of [28,130]) {
    p.rect(ink,x-2,81,4,62);
    p.rect(ink,x-6,138,12,6);
    p.line(ink,3,x-9,79,x-9,85,x+9,85,x+9,79);
    for (const dx of [-9,0,9]) {
      p.oval(gold,x+dx,dx ? 76 : 70,5,7);
      p.oval(white,x+dx-1,dx ? 74 : 68,2,4);
    }
  }
  for (let i = 0; i < 16; i++) p.oval(white,54+(i*11)%44,37+i*13%38,1.3);
}

function binzhou(p) {
  p.oval('#d4ebef',74,80,59);
  p.oval('#fd967a',60,63,29);
  for (let x = 17; x <= 143; x += 12) fir(p,x,121,24+(x*11)%44,blue,'#9fc7cf');
  water(p,119,'#6091b8');
  for (const x of [11,57,103,149]) {
    p.shape('#876964',x-4,111,x+4,111,x+6,139,x-6,139);
    p.line(white,3,x-6,120,x+6,120);
    p.oval(white,x,139,9,2);
  }
  for (const x of [11,57,103]) {
    p.line(ink,4,x,109,x,95,[x+23,65,x+46,95],x+46,109);
    p.line(white,2,x,93,[x+23,63,x+46,93]);
    for (let i = 0; i < 4; i++) {
      const left = x+i*11.5;
      p.line(ink,2,left,109,left+5.75,i===0||i===3 ? 89 : 82,left+11.5,109);
    }
  }
  p.rect(ink,5,107,150,8);
  p.rect(cream,5,106,150,2);
  p.line(red,2,8,111,152,111);
  p.shape(white,64,140,81,134,96,137,106,144,82,149);
  gull(p,102,47,10);
  gull(p,118,33,6);
}

function sunIsland(p) {
  p.oval(gold,65,77,54);
  p.oval('#ffda86',65,77,44);
  for (const x of [24,42,107,127]) fir(p,x,135,52+x*7%38,blue,white);
  for (const x of [39,51,99]) {
    p.line(ink,5,x+1,115,x-2,37);
    p.line(white,4,x,114,x-3,37);
    for (let i = 0; i < 7; i++) p.line(ink,1.8,x-1,47+i*9,x+(i%2 ? 2 : -4),46+i*9);
    p.line(white,2,x-13,35,x-2,57,x+8,28);
  }
  p.line(ink,1.8,13,34,[77,66,144,23]);
  for (const [x,y] of [[73,46],[126,33]]) {
    p.rect(ink,x-1,y,2,13);
    p.rect(red,x-11,y+10,22,21);
    p.rect(ink,x-10,y+13,20,10);
    p.rect(aqua,x-7,y+14,5,7);
    p.rect(aqua,x+2,y+14,5,7);
    p.rect(cream,x-11,y+8,22,3);
  }
  p.oval('#94b9cf',80,146,72,9);
  p.shape('#90766a',25,141,37,108,65,93,106,94,132,124,125,146,49,152);
  p.shape('#baa28a',25,141,37,108,66,95,95,99,78,109,61,137);
  p.shape(white,34,111,43,99,76,88,107,93,120,106,98,101,83,105,67,100);
  p.oval(ochre,85,122,13);
  p.line(brick,3,60,124,75,129,94,129,111,123);
  p.oval(white,49,145,37,5);
  p.oval(white,118,147,28,4);
}

function operaHouse(p) {
  p.oval('#6da3bf',93,79,59);
  p.oval('#ffcb92',121,50,14);
  gull(p,66,42,10,white);
  gull(p,87,35,7,white);
  for (let x = 16; x < 95; x += 13) fir(p,x,112,31+x%27,ink,'#8db2bd');
  water(p,126,blue);
  p.shape('#9db4cd',6,126,[63,116,56,49,115,64],[149,72,139,93,155,126]);
  p.shape(blue,35,124,[87,107,100,60,124,86],[141,106,124,116,145,125]);
  for (let x = 60; x < 130; x += 7) p.line(aqua,1,x,125,x+18,85);
  p.shape(white,6,126,[35,94,54,42,108,59],[144,65,144,102,153,114],
    [112,32,100,129,42,129]);
  p.shape('#cae1e9',6,126,[51,102,73,57,122,69],[80,58,86,136,6,126]);
  p.shape(white,37,130,[80,112,108,97,123,108],[140,116,140,125,155,128]);
  p.shape(ink,10,129,152,129,140,134,28,134);
  p.line(white,2,37,142,104,142);
  p.line(aqua,2,56,148,129,148);
}

function iceWorld(p) {
  p.oval('#425283',81,83,62);
  for (let i = 0; i < 26; i++) p.oval(cream,37+(i*17)%91,42+(i*41)%53,1+i%2*.5);
  for (const [x,h,color] of [[18,53,tide],[139,65,blue],[44,86,'#498aff'],[116,90,'#986cdb'],[80,124,'#4870b6']]) {
    const y = 145-h;
    p.shape(color,x-11,145,x-11,y+26,x,y,x+11,y+26,x+11,145);
    p.shape('#8eddf6',x-11,143,x-11,y+26,x,y,x-2,143);
    p.shape(white,x-11,y+26,x,y,x+11,y+26,x,y+17);
    for (let top = y+29; top < 143; top += 12) p.rect('#cff9ff',x-13,top,26,3);
    p.rect(cream,x+2,y+32,3,h-38);
  }
  p.rect('#9ce6f4',11,118,138,30);
  for (let x = 12; x < 145; x += 14) p.rect(white,x,113,9,8);
  arches(p,18,123,7,18,14,24,'#7c52a5','#edb9e5');
  p.oval('#6398db',80,149,72,7);
  p.line(cream,4,11,147,149,147);
  for (let i = 0; i < 6; i++) {
    p.at(80,22,1,b => b.line(white,2,0,0,0,-14,-3,-10,0,-13,3,-10),i*Math.PI/3);
  }
}

// Kashgar — mud brick, turquoise shutters, woven diamonds and glazed tiles.
function tiles(p, x, y, count, step, ground = blue) {
  p.rect(ground,x,y,count*step,step);
  for (let i = 0; i < count; i++) {
    const mid = x+(i+.5)*step;
    p.shape(i%2 ? gold : cream,mid,y,mid+step*.48,y+step*.5,mid,y+step,mid-step*.48,y+step*.5);
    p.oval(ground,mid,y+step/2,step*.17);
  }
}

function pointedDoor(p, x, y, width, height, color) {
  const r = width/2;
  p.shape(color,x-r,y+height,x-r,y+r,[x-r,y+width*.21,x,y],
    [x+r,y+width*.21,x+r,y+r],x+r,y+height);
}

function minaret(p, x, bottom, scale, color, roof) {
  p.at(x,bottom,scale,b => {
    b.shape(color,-11,0,-7,-80,7,-80,11,0);
    b.shape('rgba(96,42,40,.26)',2,0,3,-80,7,-80,11,0);
    for (const y of [-77,-62,-20]) b.rect(roof,-9,y,18,3);
    b.rect(cream,-10,-85,20,6);
    b.rect(roof,-7,-96,14,12);
    arches(b,-5,-95,2,6,4,9,ink,cream);
    b.oval(roof,0,-97,8,5);
    b.line(ochre,2,0,-110,0,-99);
    b.oval(gold,0,-107,3);
  });
}

function idKah(p) {
  p.oval('#a7d8d6',82,76,55);
  p.oval(cream,64,51,16);
  for (let x = 14; x < 145; x += 18) p.oval(jade,x,91,8,26);
  p.rect(ochre,9,100,142,48);
  for (let x = 13; x < 147; x += 18) pointedDoor(p,x+5,107,13,34,brick);
  p.rect('#f2bb44',45,56,70,92);
  p.rect(cream,50,61,60,81);
  p.rect('#ecb53b',53,64,54,78);
  pointedDoor(p,80,66,48,82,clay);
  pointedDoor(p,80,73,39,75,ink);
  p.rect(pine,65,110,30,38);
  p.line(gold,1.6,80,111,80,148);
  tiles(p,63,100,6,6);
  for (const x of [33,127]) minaret(p,x,148,1.16,'#f6bd4d',ochre);
  for (const x of [45,115]) minaret(p,x,147,.9,sand,clay);
  p.rect(ochre,7,147,146,7);
  p.rect(cream,12,148,136,2);
}

function teaHouse(p) {
  p.shape('#c57244',18,145,18,51,98,24,142,48,142,144);
  p.shape('#ecad63',17,145,17,53,97,29,98,147);
  p.shape(ink,9,52,100,20,150,44,145,51,97,31,12,60);
  p.shape(blue,17,62,96,36,142,55,142,94,93,83,17,102);
  for (let i = 0; i < 6; i++) {
    const x = 23+i*20, y = i < 4 ? 61-i*6 : 46+(i-4)*9;
    pointedDoor(p,x+8,y,15,28,ink);
    p.rect(aqua,x,y+5,3,31);
    p.line(sand,1,x+6,y+10,x+11,y+24);
  }
  p.shape(tide,10,89,96,70,149,82,149,103,96,92,10,110);
  for (let x = 15; x < 149; x += 7) {
    const y = 73+Math.abs(x-96)*.22;
    p.line(cream,1.8,x,y,x,y+14);
  }
  p.line(ink,3,9,110,96,92,149,103);
  arches(p,29,111,3,22,16,33,brick,ochre);
  p.rect(red,43,83,28,40);
  tiles(p,45,87,3,8);
  p.shape(cream,57,97,67,105,57,115,47,105);
  p.oval(blue,57,105,4);
  p.oval(clay,80,148,73,7);
  // Hammered brass teapot in the foreground.
  p.ring(brick,5,133,117,11,14);
  p.shape(gold,103,116,80,108,95,129,104,134);
  p.oval(ochre,112,129,21,18);
  p.oval(gold,107,125,16,14);
  p.rect(brick,96,110,31,5);
  p.oval(gold,111,107,6,4);
  p.line(cream,2,109,101,[99,93,119,87,110,79]);
  tiles(p,95,131,5,7,brick);
  p.rect(ink,15,149,128,4);
}

function eastGate(p) {
  p.oval(gold,59,69,43);
  gull(p,124,43,11);
  gull(p,106,28,6);
  p.rect(clay,11,84,138,66);
  for (let x = 12; x < 149; x += 9) p.rect(ochre,x,77,5,11);
  for (const x of [28,132]) {
    p.shape(ochre,x-19,149,x-13,63,x+13,63,x+19,149);
    p.shape(clay,x+4,148,x+6,63,x+13,63,x+19,148);
    p.rect(sand,x-15,62,30,6);
    for (let i = -1; i <= 1; i++) p.rect(ochre,x-3+i*10,54,6,9);
    for (let i = 0; i < 3; i++) p.rect(brick,x-2,77+i*17,4,8);
  }
  p.rect('#edac67',45,51,70,98);
  for (let x = 46; x < 116; x += 10) p.rect('#edac67',x,42,7,9);
  tiles(p,44,55,9,8,brick);
  pointedDoor(p,80,69,61,80,clay);
  pointedDoor(p,80,74,54,75,sand);
  pointedDoor(p,80,79,48,70,ink);
  p.shape('#af6947',56,110,69,115,69,149,56,149);
  p.shape('#af6947',104,110,91,115,91,149,104,149);
  for (let y = 118; y < 147; y += 7) {
    p.oval(gold,62,y,1.5);
    p.oval(gold,98,y,1.5);
    p.line(sand,1.2,18,y,33,y);
  }
  p.shape(sand,68,144,92,144,121,155,36,155);
  p.rect(clay,10,149,140,3);
}

function gaotai(p) {
  p.oval('#f3bc65',80,59,43);
  p.shape('#97442e',9,148,22,105,46,93,122,82,153,145,145,154,16,154);
  for (const [x,y,w,color] of [[47,35,36,clay],[80,52,39,ochre],[21,72,47,'#de965e'],[65,82,30,'#eca863'],[95,94,44,clay],[36,110,44,'#cd7443']]) {
    p.rect(color,x,y,w,40);
    p.rect('#853f2c',x-2,y,w+4,4);
    p.rect(sand,x-2,y-2,w+4,2);
    p.shape('#a55939',x+w,y,x+w+8,y+6,x+w+8,y+40,x+w,y+40);
    arches(p,x+4,y+9,2,(w-5)/2,w*.34,16,ink,aqua);
    p.rect(blue,x+1,y+23,w-2,10);
    for (let i = 4; i < w; i += 5) p.rect(aqua,x+i,y+24,1.6,8);
  }
  for (let i = 0; i < 6; i++) {
    p.rect(sand,68+i*4,150-i*4,18,3);
    p.rect(brick,69+i*4,153-i*4,18,1.5);
  }
  for (const x of [13,139]) p.oval(pine,x,117,7,27);
  crown(p,120,139,17,jade,leaf,gold);
  p.line(brick,3,50,35,50,17);
  p.oval('#d67936',43,143,8,9);
  p.rect(sand,37,133,12,3);
}

function eastLake(p) {
  p.oval('#e89962',81,75,54);
  p.oval(gold,81,72,41);
  p.shape('#967065',13,97,31,79,42,84,83,45,96,64,115,52,143,93);
  p.shape(cream,51,76,83,45,96,64,115,52,132,79,113,62,98,73,78,60,74,69);
  for (let x = 23; x < 145; x += 19) {
    p.rect('#c46e44',x,87+x%9,17,29);
    p.rect(sand,x-1,87+x%9,19,4);
    windows(p,x+3,94+x%9,2,1,7,9,ink);
  }
  water(p,111);
  p.line(sand,6,12,114,146,114);
  for (const x of [17,29,132,142]) {
    p.line(clay,3,x,124,x,75);
    p.oval(pine,x,84,7,29);
    p.oval(leaf,x-2,81,5,24);
  }
  p.shape(brick,46,133,108,134,97,143,57,143);
  p.rect(cream,54,127,47,7);
  p.shape(ochre,51,127,64,117,91,117,104,127);
  p.line(cream,2,51,145,96,145);
  gull(p,44,46,9);
}

function mausoleum(p) {
  p.oval('#54ada6',79,85,46,51);
  p.oval('#208378',88,85,36,51);
  for (const x of [52,66,92,106]) p.line(aqua,1.7,79,34,[x,42,x,83]);
  p.line(ochre,3,79,16,79,35);
  p.oval(gold,79,24,5);
  p.rect(pine,18,84,124,66);
  tiles(p,20,83,15,8);
  for (const x of [32,108]) {
    pointedDoor(p,x,99,18,45,cream);
    pointedDoor(p,x,104,13,40,blue);
    minaret(p,x+10,149,.85,tide,pine);
  }
  p.rect('#148880',53,73,54,76);
  tiles(p,50,70,7,8);
  for (const x of [54,99]) {
    for (let y = 81; y < 144; y += 9) p.oval(gold,x+3,y,2);
  }
  pointedDoor(p,80,81,38,68,cream);
  pointedDoor(p,80,86,33,63,'#21586b');
  pointedDoor(p,80,97,23,52,ink);
  tiles(p,68,112,4,6);
  p.rect(ochre,71,120,18,29);
  p.rect(brick,80,120,9,29);
  minaret(p,18,148,1.07,tide,blue);
  minaret(p,142,148,1.07,tide,blue);
  p.rect(sand,12,148,136,6);
  for (const x of [24,130]) crown(p,x,144,10);
}

// Zibo — silk merchants, copper, market fires and autumn hills.
function zhoucun(p) {
  p.oval('#f8ca77',80,74,47);
  p.shape('#91736b',6,151,60,105,96,105,153,151,150,154,12,154);
  for (let i = 0; i < 6; i++) {
    const y = 116+i*7;
    p.line(sand,1.6,56-i*6,y,103+i*6,y);
    p.line(sand,1.4,70-i*3,y,68-i*3,y+6);
  }
  for (const [x,y,w,color] of [[50,68,32,brick],[82,69,33,'#816355'],[117,50,56,clay],[36,38,57,'#ac6647']]) {
    p.rect(color,x-w*.39,y,w*.78,128-y);
    p.rect(ink,x-w*.28,y+37,w*.56,128-y-37);
    windows(p,x-w*.27,y+10,3,1,w*.21,19,ink);
    p.rect(ochre,x-w*.36,y+33,w*.72,3);
    eaves(p,x,y,w,16);
  }
  p.line(brick,1.6,12,36,[80,68,148,51]);
  for (const x of [24,46,68,90,112,134]) lantern(p,x,47+(x<70 ? x*.24 : 17),5);
  for (const x of [26,127]) {
    p.rect(ink,x-8,78,17,47);
    p.rect(sand,x-7,79,15,45);
    p.rect(brick,x-5,81,11,41);
    for (let i = 0; i < 3; i++) p.shape(gold,x,85+i*12,x+4,89+i*12,x,93+i*12,x-4,89+i*12);
  }
  for (const [x,color] of [[20,red],[32,ochre],[44,blue]]) {
    p.rect(color,x-5,118,11,26);
    p.oval(cream,x,118,5,2);
    p.rect(sand,x-5,137,11,2);
  }
}

function haidai(p) {
  p.oval('#ffaa54',85,75,53);
  p.oval('#fce899',109,50,16);
  water(p,133,blue);
  p.rect('#a74428',26,118,108,19);
  p.rect(ink,22,132,116,6);
  arches(p,36,120,7,13,9,13,gold,brick);
  for (let i = 0; i < 5; i++) {
    const width = 37+i*12, y = 37+i*18;
    p.rect(brick,80-width/2,y,width,16);
    windows(p,83-width/2,y+5,6,1,(width-3)/6,8,gold);
    p.rect(clay,77-width/2,y+13,width+6,4);
    eaves(p,80,y,width+35,i ? 10 : 21,ink,ochre);
  }
  for (const x of [27,132]) eaves(p,x,123,42,13,ink);
  p.line(gold,1.6,80,9,80,17);
  for (let i = 0; i < 5; i++) p.line(i%2 ? ochre : sand,1.6,40+i*6,139+3*i,119-i*6,139+3*i);
  crown(p,17,129,11);
  crown(p,143,129,11);
}

function badaju(p) {
  p.oval('#b5442d',81,82,62);
  p.rect(brick,22,46,116,97);
  p.rect(ink,31,51,98,76);
  for (let i = 0; i < 9; i++) {
    const x = 12+i*15, color = i%2 ? cream : red;
    p.shape(color,25+i*12,27,37+i*12,27,x+15,51,x,51);
    p.oval(color,x+7.5,51,7.5,7);
  }
  p.rect(ochre,24,24,110,4);
  lantern(p,30,75,9);
  lantern(p,130,75,9);
  p.rect('#673b35',14,110,132,34);
  tiles(p,17,129,14,9,clay);
  // A fan of skewers over the tabletop brazier.
  for (let i = -2; i <= 2; i++) {
    p.at(80,119,1,b => {
      b.line(sand,2,i*6,0,i*6,-60);
      for (let y = -47; y < -14; y += 11) {
        b.rect('#9f3828',i*6-4,y,10,9);
        b.rect(i%2 ? '#dd6341' : ochre,i*6-5,y-1,9,8);
        b.line(gold,1,i*6-4,y+2,i*6+2,y+1);
      }
    },i*.23);
  }
  p.shape(ink,35,107,125,107,112,142,47,142);
  p.rect('#566174',30,106,100,7);
  p.line(cream,1,34,108,122,108);
  for (let x = 52; x < 115; x += 14) p.oval(red,x,127,4);
  p.rect('#97502c',24,142,112,12);
  p.rect(ochre,18,141,123,4);
  p.oval(cream,40,139,20,5);
  p.oval(sand,39,136,19,5);
  p.line(leaf,4,99,139,138,114);
  p.line(jade,4,104,142,145,131);
}

function qiMuseum(p) {
  p.oval('#f7c65b',62,68,43);
  p.rect(blue,19,82,123,54);
  for (let i = 0; i < 7; i++) {
    const x = 10+i*18, y = 67-i*3;
    p.shape('#925742',x,y,x+21,y-4,x+12,122,x-1,126);
    p.shape('#d38b59',x,y,x+18,y-9,x+15,104,x+2,113);
    p.line(sand,1.8,x,y,x+17,y-9);
  }
  p.rect(ink,12,117,136,16);
  windows(p,17,118,13,1,10,11,blue);
  p.rect('#a55336',7,134,146,19);
  p.rect(sand,6,133,148,4);
  // Bronze ox-shaped ritual vessel.
  for (const x of [62,73,104,115]) p.rect(ink,x,113,6,30);
  p.oval(ink,90,109,38,20);
  p.oval(pine,88,106,38,18);
  p.oval(blue,91,88,17,5);
  p.ring(ochre,2,91,88,17,5);
  p.line(pine,4,119,101,[134,88,131,117]);
  p.shape(pine,38,106,47,80,69,84,68,111,55,112,49,119,34,115);
  p.line(ink,4,50,91,[35,75,38,67]);
  p.line(ink,4,54,89,[67,80,65,67]);
  p.oval(sand,49,98,2.5);
  p.oval(ink,39,111,2.5);
  for (const x of [73,91,109]) {
    p.ring(ochre,1.5,x,107,7);
    p.oval(aqua,x,107,3);
  }
}

function puResidence(p) {
  p.oval('#d2c088',61,73,51);
  p.line(ink,6,48,136,39,73,56,34);
  p.line(ink,4,42,76,24,45);
  for (const [x,y,r] of [[30,41,18],[58,28,19],[88,43,20]]) crown(p,x,y,r,pine,jade,leaf);
  p.rect('#af9381',17,88,124,52);
  p.rect('#ecdbb4',32,74,95,56);
  for (const x of [39,95]) {
    p.rect(brick,x,94,26,28);
    for (let i = 0; i < 4; i++) p.rect(ink,x+i*6+2,96,4,20);
    p.line(ochre,1,x,106,x+26,106);
  }
  p.rect(ink,68,88,23,44);
  p.rect(clay,77,88,4,44);
  eaves(p,80,83,142,23,ink,'#ac9571');
  p.rect(ink,64,80,32,11);
  p.line(gold,1.4,70,85,91,85);
  // Manuscript, inkstone and a tilted brush.
  p.rect('#6c3428',12,130,137,21);
  p.shape(sand,26,126,55,124,75,128,96,123,124,125,116,147,76,153,27,147);
  p.shape(cream,27,125,52,122,75,126,74,149,29,144);
  for (let i = 0; i < 6; i++) p.line(clay,1.4,37+i*6,127,38+i*6,139+i%3*2);
  p.line(ochre,5,100,135,134,75);
  p.shape(ink,102,128,105,134,93,142);
  p.oval(ink,130,142,15,6);
  p.ring(blue,2,130,141,12,3);
}

function greatWall(p) {
  p.oval('#efa354',52,71,43);
  p.shape('#688476',6,125,32,62,53,74,93,32,125,85,145,80,153,148);
  p.shape(pine,7,145,29,104,84,67,130,99,148,133,147,154,16,154);
  for (let x = 16; x < 146; x += 14) crown(p,x,101+x%35,10,brick,red,ochre);
  p.shape('#765849',31,153,73,109,52,92,109,58,121,64,76,92,107,113,79,155);
  p.line(sand,6,48,152,86,109,62,92,109,60);
  p.line('#c9a27b',6,73,152,103,111,75,92,118,64);
  for (let i = 0; i < 8; i++) {
    p.line(cream,2,49+i*5,150-i*5.5,69+i*4,150-i*5.5);
    p.rect('#bb8b65',34+i*5,146-i*5.6,5,7);
  }
  for (const [x,y,r] of [[111,53,14],[66,84,20]]) {
    p.rect('#966e51',x-r,y-r,2*r,1.6*r);
    p.rect('#d9ac7c',x-r,y-r,r*1.53,1.6*r);
    for (let i = 0; i < 4; i++) p.rect(sand,x-r+i*r*.51,y-r-6,r*.3,7);
    arches(p,x-r*.69,y-r*.53,2,r*.61,r*.36,r*.65,ink,ink);
  }
  crown(p,118,138,18,brick,red,gold);
  crown(p,23,133,15,brick,ochre,gold);
}

// Liuzhou — cave mouths, limestone spires, pink bauhinia and green water.
function karst(p, x, y, width, height, dark = pine, light = jade) {
  const top = y-height, r = width/2;
  p.shape(dark,x-r,y,[x-r*.5,y-height*.3,x-r*.8,top,x,top],
    [x+r*.85,top+3,x+r*.4,y-9,x+r,y]);
  p.shape(light,x-r,y,[x-r*.5,y-height*.3,x-r*.8,top,x,top],
    x-r*.19,y-height*.58,x-r*.12,y-height*.65,x-r*.21,y);
  p.line('rgba(248,242,183,.38)',1.7,x-r*.42,y-height*.14,x-r*.23,y-height*.69);
}

function stoneGarden(p) {
  p.oval('#ffc360',89,68,49);
  for (let i = 0; i < 3; i++) karst(p,41+i*40,131,53,65+i%2*25,jade,leaf);
  p.oval(pine,79,141,72,14);
  p.oval(leaf,72,139,63,9);
  p.shape('#344f56',36,132,55,107,45,90,58,62,53,46,68,21,93,14,111,36,
    99,60,119,76,114,94,92,109,110,132,78,142);
  p.shape('#778786',36,132,58,108,47,91,61,66,55,46,69,23,90,16,73,43,
    81,62,64,87,75,106,65,131);
  p.shape('#c7bc95',46,123,59,107,53,92,65,100,69,113);
  p.shape('#93a397',92,99,102,76,89,61,107,72,111,85);
  for (const [x,y,r] of [[83,42,8],[66,81,9],[92,80,5],[82,116,7]]) {
    p.oval(ink,x,y,r,r*1.42,.36);
    p.oval(y<60 ? gold : leaf,x+1,y+3,r*.73,r,.36);
  }
  p.rect(ink,41,136,72,6);
  crown(p,28,122,16);
  crown(p,126,132,14,'#9e435f','#ea86a6','#ffd5ca');
}

function liuhouPark(p) {
  p.oval('#bbe0cf',80,84,58);
  p.oval('#fff2bb',96,47,18);
  water(p,119);
  p.rect(cream,67,82,65,36);
  windows(p,72,89,5,1,12,23,brick);
  eaves(p,99,82,86,22,blue,cream);
  // Willow canopy above a round opening in the garden wall.
  p.rect('#fbebcc',12,95,100,33);
  p.oval(pine,68,102,25);
  p.oval(aqua,68,103,20);
  p.shape(jade,49,111,64,96,82,112,88,107,87,124,51,124);
  p.line(ink,5,10,96,41,96,[67,46,95,96],114,96);
  p.line('#664236',8,25,133,34,82,27,58,56,37,93,31);
  p.line('#664236',5,29,65,19,39,36,24);
  for (const [x,y] of [[29,36],[49,45],[67,31],[90,27]]) {
    crown(p,x,y,17);
    for (let i = -2; i <= 2; i++) {
      const left = x+i*6;
      p.line(i%2 ? pine : leaf,2.4,left,y+3,[left-8,y+19,left+2,y+36+i*6]);
    }
  }
  p.oval(pine,34,136,25,5);
  for (const x of [46,78,120]) {
    p.oval(jade,x,144-x%11,13,4);
    p.oval('#f091a8',x,140-x%11,5,4);
  }
}

function yaobu(p) {
  p.oval('#425377',84,78,60);
  p.oval(cream,48,51,17);
  karst(p,126,117,52,72,ink,blue);
  for (let i = 0; i < 5; i++) {
    const y = 42+i*16;
    p.rect(brick,76-i*3,y,23+i*6,14);
    windows(p,78-i*3,y+4,4+i,1,6,9,gold);
    eaves(p,88,y,50+i*7,i ? 10 : 23,ink,gold);
  }
  water(p,124,blue);
  for (let i = 0; i < 5; i++) {
    const x = 22+i*29, y = 97+i%3*6;
    p.rect(clay,x-13,y,26,125-y);
    windows(p,x-10,y+5,3,1,8,10,sand);
    eaves(p,x,y,34,13,ink,ochre);
    lantern(p,x-9,y+9,3);
    p.line(gold,2,x-8,131,x+6,131);
    p.line(ochre,1.4,x-4,135,x+9,135);
  }
  p.rect('#663732',7,123,146,6);
  p.shape(ink,20,141,83,140,73,149,32,149);
  p.rect(sand,36,134,31,8);
  p.line(red,3,32,134,69,134);
}

function liuzhouTemple(p) {
  karst(p,42,112,69,76);
  karst(p,105,111,84,94,jade,leaf);
  for (const x of [17,139]) fir(p,x,143,69);
  p.rect(brick,28,80,104,48);
  p.rect(ink,43,90,74,37);
  for (let i = 0; i < 7; i++) {
    p.rect(red,32+i*15,78,6,52);
    p.rect(gold,32+i*15,91,6,4);
    p.rect(sand,31+i*15,123,8,6);
  }
  eaves(p,80,64,114,27,ochre,cream);
  p.rect(brick,38,67,84,10);
  eaves(p,80,84,144,15,ochre,gold);
  p.rect(blue,65,77,30,14);
  p.line(gold,1.4,69,83,90,83);
  p.rect('#eacfb1',16,127,128,13);
  p.shape('#b28974',46,153,62,127,98,127,114,153);
  for (let i = 0; i < 5; i++) p.rect(cream,62-i*4,129+i*5,36+i*8,3);
  for (const x of [29,129]) crown(p,x,140,14,'#a94053','#e87587','#ffbfbe');
}

function yufeng(p) {
  p.oval('#f5c782',70,84,56);
  karst(p,114,138,78,81,tide,aqua);
  p.shape('#30594b',10,143,30,119,39,67,57,40,83,18,97,22,99,51,112,65,106,99,129,139);
  p.shape('#759270',16,136,30,119,41,65,60,41,83,18,73,64,62,54,58,114);
  p.shape('#abc17e',39,100,44,65,78,24,63,51);
  p.oval(ink,76,89,15,22,.2);
  p.oval('#ffc977',78,92,10,17,.19);
  for (const [x,y,r] of [[40,75,11],[83,29,12],[99,54,12],[30,110,12],[106,114,14],[63,129,19]]) crown(p,x,y,r);
  p.line(ink,1.8,83,43,148,91);
  p.line(ink,1.8,120,69,120,80);
  p.rect(red,112,80,16,15);
  p.rect(blue,113,82,14,8);
  p.rect(cream,115,82,3,7);
  water(p,136);
  p.shape('#f9a45a',38,141,[53,132,70,142],79,136,76,147,68,144,[50,152,38,141]);
  p.oval(ink,45,141,1.5);
}

function longtan(p) {
  p.oval('#9ed4ca',72,78,58);
  karst(p,29,117,48,64,blue,tide);
  karst(p,63,119,66,95,jade,leaf);
  karst(p,112,117,75,74,pine,jade);
  water(p,117);
  for (let x = 14; x < 151; x += 22) {
    p.shape('#66524d',x-3,114,x+3,114,x+6,134,x-6,134);
    p.line('#cfaa7a',2,x-3,119,x-4,131);
    p.line(aqua,2,x-5,137,x+6,137);
  }
  p.rect(ink,10,101,140,16);
  p.rect('#86422e',6,112,148,7);
  p.rect(sand,7,110,146,2);
  for (let x = 10; x < 151; x += 7) p.rect(ochre,x,96,2,16);
  eaves(p,80,96,148,9,ink,sand);
  for (const x of [36,80,124]) {
    const count = x===80 ? 4 : 3;
    for (let i = 0; i < count; i++) {
      p.rect(ochre,x-9,78-i*10,18,10);
      eaves(p,x,91-i*10,50-i*6,9,ink,sand);
    }
    p.line(ink,2,x,85-10*count,x,91-10*count);
  }
  p.shape(brick,51,144,116,142,104,149,64,149);
  p.line(sand,1.5,81,146,62,131);
}

// Shantou — the old port, traditional swallowtail ridges and the mouth of the bay.
function zhongshanPark(p) {
  p.oval('#88c6c9',80,79,54);
  for (let x = 24; x < 149; x += 24) crown(p,x,103-x%17,15);
  water(p,115);
  p.line(cream,4,10,120,72,119,63,128,144,128);
  p.shape('#dcb48a',22,153,73,117,90,117,139,153);
  for (const x of [20,46,55,105,114,140]) {
    p.rect(brick,x-4,66,9,80);
    p.rect(red,x-4,64,5,80);
    p.rect('#887d6d',x-6,132,13,16);
    p.rect(cream,x-7,130,15,4);
  }
  p.rect(pine,15,73,130,15);
  tiles(p,16,75,16,8,blue);
  p.rect(brick,31,53,98,17);
  eaves(p,80,69,146,14,pine,cream);
  eaves(p,80,49,120,25,jade,cream);
  p.rect(ink,51,54,58,21);
  p.rect(gold,55,58,50,2);
  for (let i = 0; i < 4; i++) p.oval(gold,62+i*12,66,3,4);
  p.line(ink,3,10,151,149,151);
  for (const x of [22,128]) crown(p,x,143,12,clay,ochre,gold);
}

function littlePark(p) {
  p.oval('#f59a6c',84,79,53);
  for (const [x,y,floors] of [[13,58,4],[44,78,3],[82,70,3],[108,34,5]]) {
    p.rect(sand,x,y,35,137-y);
    p.rect(cream,x-3,y,41,5);
    p.rect('#fae9c5',x+3,y-6,29,7);
    windows(p,x+4,y+9,3,floors,10,9);
    arches(p,x+3,116,3,10,8,21,ink,sand);
    for (let i = 0; i < floors; i++) p.rect(white,x,y+18+i*14,35,2);
  }
  p.oval('#a46749',80,141,72,12);
  p.oval(cream,80,139,57,9);
  for (const x of [46,61,100,115]) {
    p.rect(brick,x-4,87,8,49);
    p.rect(red,x-3,87,4,49);
    p.rect(gold,x-5,129,10,3);
  }
  p.rect(brick,50,66,60,14);
  p.line(ochre,3,80,18,80,47);
  p.oval(gold,80,22,4);
  p.shape(pine,32,63,[70,57,80,28],[90,57,128,63],118,69,43,69);
  p.line(gold,2,32,62,[80,73,128,62]);
  p.line(jade,2,80,33,60,65);
  p.line(jade,2,80,33,100,65);
  eaves(p,80,89,113,16,pine,gold);
  p.rect(ink,65,84,30,12);
  p.line(gold,1.4,69,90,91,90);
  p.rect(brick,38,134,84,6);
  p.rect(cream,32,140,96,4);
}

function stoneFort(p) {
  p.oval('#83bdcb',79,76,54);
  p.oval(cream,101,52,19);
  gull(p,51,51,9);
  for (let x = 26; x < 140; x += 18) crown(p,x,83,15);
  water(p,125,blue);
  p.shape('#887768',11,77,149,77,149,122,[80,151,11,122]);
  p.oval('#d3b599',80,79,69,24);
  p.oval('#87655c',80,78,53,14);
  p.oval(leaf,80,81,46,10);
  for (let i = 0; i < 4; i++) {
    const y = 82+i*10;
    p.line('#b7a389',1.5,12,y,[80,y+43,148,y]);
  }
  for (let i = -3; i <= 3; i++) {
    const x = 80+i*20, y = 107-1.8*i*i;
    p.rect(ink,x-6,y,12,10);
    p.line(cream,1.4,x-7,y,x+7,y);
    p.line(ink,6,x,y+4,x+i*4,y-5);
  }
  p.line(ink,8,40,78,13,60);
  p.line(ink,8,119,78,147,60);
  for (const x of [41,119]) p.oval(brick,x,77,9,7);
  p.shape(clay,73,123,87,123,104,154,56,154);
  arches(p,68,114,1,0,24,22,ink,ink);
  for (let i = 0; i < 4; i++) p.rect(ochre,68-i*3,135+i*5,24+i*6,2);
}

function bayBridge(p) {
  p.oval('#f48361',95,77,54);
  p.oval('#ffcd71',95,77,42);
  gull(p,62,43,11);
  gull(p,77,31,7);
  p.shape(blue,9,104,33,77,56,102,74,89,106,104,135,87,151,108,151,132,9,132);
  water(p,114);
  for (const x of [37,123]) {
    p.rect(ink,x-5,43,10,89);
    p.rect(cream,x-5,42,6,84);
    p.rect(red,x-5,41,10,4);
    p.rect(ink,x-11,126,22,7);
    p.rect(cream,x-10,125,16,4);
  }
  p.line(cream,2.5,7,99,37,46,[80,123,123,46],153,99);
  for (let i = -6; i <= 6; i++) p.line(white,1.4,80+i*6,85-i*i*.76,80+i*6,105);
  p.rect(ink,5,101,150,8);
  p.rect(cream,5,100,150,3);
  sail(p,81,145,.96,red);
}

function queshi(p) {
  p.oval('#ffb967',90,76,53);
  p.shape(pine,9,147,25,87,54,74,78,45,105,53,146,115,153,143);
  for (const [x,y,r] of [[29,110,14],[56,88,18],[102,73,14],[128,105,20],[77,118,18]]) crown(p,x,y,r);
  for (const [x,y,rx,ry] of [[78,71,21,20],[97,91,19,14],[45,111,19,15],[66,121,24,23],[118,125,32,15]]) {
    p.oval('#765b50',x,y,rx,ry,-.24);
    p.oval('#d6a67a',x-3,y-4,rx*.88,ry*.78,-.32);
    p.oval('#f8d59b',x-7,y-9,rx*.48,ry*.31,-.4);
  }
  p.rect(brick,70,31,20,23);
  p.rect(sand,74,36,12,16);
  eaves(p,80,36,40,14,pine);
  p.line(ink,2,80,22,80,14);
  p.line(ink,1.5,75,61,16,91);
  p.line(ink,2,39,80,39,87);
  p.rect(red,31,86,16,13);
  p.rect(cream,33,87,12,6);
  water(p,143);
}

function dahao(p) {
  p.oval('#9bc8bf',70,81,54);
  for (const x of [42,80,119]) {
    const top = x===80 ? 45 : 72;
    p.rect(cream,x-21,top,42,51);
    p.shape(red,x-25,top+8,x-24,top-16,[x,top+6,x+24,top-16],x+25,top+8);
    p.line(brick,3,x-26,top-17,[x,top+4,x+26,top-17]);
    p.line(ochre,2,x-25,top+7,x+25,top+7);
    windows(p,x-15,top+12,3,1,12,22,brick);
  }
  p.shape('#9b8068',8,105,72,89,152,105,152,144,72,155,8,142);
  p.shape('#735d53',72,89,152,105,152,144,72,155);
  for (let i = 0; i < 5; i++) {
    const y = 111+i*7;
    p.line('#c6ab8d',1.5,9,y,72,100+i*11,151,y);
  }
  p.line(cream,3,9,104,72,89,151,104);
  for (let x = 12; x < 150; x += 11) p.rect('#ae9076',x,83+Math.abs(x-72)*.2,7,9);
  arches(p,83,110,1,0,33,39,ink,ink);
  p.rect(sand,91,101,17,6);
  lantern(p,78,117,4);
  lantern(p,121,117,4);
  crown(p,23,135,15);
}

// Dali — the snow line, indigo cloth and the two shores of Erhai.
function cangshan(p) {
  p.oval('#6cadd5',88,78,59);
  p.oval(cream,60,52,20);
  p.shape('#6479a1',8,114,39,48,53,65,84,24,97,51,112,38,148,99,145,148,14,148);
  p.shape('#314e77',18,126,42,52,41,87,84,24,76,75,115,43,106,84,141,94,147,131);
  p.shape(white,17,97,39,48,53,65,84,24,97,51,112,38,138,81,111,55,104,68,
    92,60,83,45,65,74,57,70,50,82,39,60);
  p.shape('#82aac3',50,111,84,46,71,95,107,63,80,117);
  p.shape(pine,6,141,21,98,60,113,99,116,135,86,154,139,133,153,33,153);
  p.oval(aqua,77,132,55,14);
  p.oval(blue,84,131,40,9);
  p.line(white,2,51,133,71,133);
  p.line(aqua,1.5,74,136,104,136);
  for (const x of [15,24,39,117,133,142]) fir(p,x,127+x%21,20+x%34,ink,jade);
  for (let i = 0; i < 11; i++) p.oval(i%2 ? '#ec86a3' : red,29+i*10,149+i%3*2,4,3);
}

function pagoda(p, x, y, count, size) {
  p.at(x,y,size,b => {
    b.rect('#88736b',-17,-7,34,7);
    for (let i = 0; i < count; i++) {
      const width = 12-i*5/count, top = -7-i*7;
      b.rect(cream,-width,top-7,2*width,7);
      b.rect('#caa478',2,top-7,width-2,7);
      b.rect(ink,-3,top-6,3,5);
      b.rect('#815345',-width-2,top-8,2*width+4,2);
      b.rect(white,-width-3,top-9,2*width+6,1.6);
    }
    const tip = -9-count*7;
    b.shape(ochre,-7,tip,0,tip-12,7,tip);
    b.oval(gold,0,tip-11,2.6);
  });
}

function threePagodas(p) {
  p.oval('#699cc2',80,81,59);
  p.shape(blue,7,115,29,66,49,82,95,41,122,67,135,61,153,116);
  p.shape(white,72,62,95,41,122,67,98,55,95,58,90,53);
  for (let x = 17; x < 145; x += 14) crown(p,x,116,12);
  water(p,129,blue);
  pagoda(p,80,138,16,.985);
  for (const x of [36,124]) {
    pagoda(p,x,135,10,.82);
    p.line(sand,2,x-8,141,x+7,141);
    p.line(cream,1,x-5,145,x+5,145);
  }
  p.line(cream,2,65,141,94,141);
  p.line(sand,2,72,146,87,146);
}

function xizhou(p) {
  p.oval('#ffd168',74,78,56);
  p.shape(blue,11,89,58,39,91,69,115,56,150,93);
  for (const x of [34,124]) {
    p.rect(white,x-22,72,44,66);
    windows(p,x-17,78,3,2,13,15,ink);
    p.rect('#5a5550',x-21,97,42,4);
    eaves(p,x,67,57,15,ink,cream);
  }
  // Bai screen wall, medallion and a length of tie-dyed fabric.
  p.rect('#e3d6bb',48,60,65,79);
  p.rect(white,53,72,54,57);
  eaves(p,80,63,79,20,ink,cream);
  p.line(blue,2,55,126,55,75,105,75,105,126,55,126);
  p.ring(blue,2,80,99,17);
  p.shape(tide,65,105,79,89,85,99,91,94,96,106,81,115);
  p.oval(red,88,89,3);
  p.rect('#22487c',19,92,25,45);
  for (let i = 0; i < 4; i++) tiles(p,21,94+i*10,2,10,'#22487c');
  p.shape(ochre,8,136,151,131,140,154,20,154);
  for (let i = 0; i < 16; i++) {
    const x = 16+i*8;
    p.line(pine,1.6,x,148,x-3,126+i%3*5);
    p.oval(gold,x-3,127+i%3*5,3,6,-.5);
  }
}

function butterfly(p, x, y, scale, angle, color) {
  p.at(x,y,scale,b => {
    for (const side of [-1,1]) {
      b.oval(ink,side*9,-5,12,7,-side*.76);
      b.oval(ink,side*7,6,7,6);
      b.oval(color,side*9,-5,9,5,-side*.76);
      b.oval(color,side*7,6,5,4);
      b.oval(cream,side*12,-8,2);
      b.line(ink,1,0,-4,side*4,-11);
    }
    b.oval(ink,0,1,2,8);
  },angle);
}

function butterflySpring(p) {
  p.oval('#9bcabc',80,84,58);
  p.oval(pine,80,131,73,24);
  p.oval('#81d2b3',83,130,63,17);
  p.oval('#2784a0',81,130,47,12);
  p.oval(blue,79,132,31,6);
  p.ring(cream,1.6,87,128,24,4);
  p.shape('#674539',12,132,24,89,18,40,39,47,44,70,85,48,129,43,
    83,62,49,83,36,112,59,135,38,129,28,138);
  p.line(ochre,2,21,127,34,79,61,68);
  for (const [x,y,r] of [[29,49,19],[51,34,22],[85,33,27],[120,44,19]]) crown(p,x,y,r);
  for (let i = 0; i < 7; i++) {
    p.line(leaf,1.2,52+i*12,41,[45+i*12,58,52+i*12,71+i%3*11]);
  }
  butterfly(p,83,77,1.24,-.3,'#50ccec');
  butterfly(p,121,63,.77,.56,red);
  butterfly(p,57,98,.67,-.8,gold);
  butterfly(p,113,111,.55,.25,cream);
  for (const x of [22,122,136]) crown(p,x,138,11,'#993b5c','#ee7096','#ffc2b1');
}

function shuanglang(p) {
  p.oval('#ffc483',80,74,50);
  p.oval(cream,91,53,19);
  p.shape('#79afbd',9,104,45,53,68,75,88,64,130,103,150,129,9,129);
  p.shape(blue,7,103,33,87,62,99,104,72,139,83,150,118,7,118);
  water(p,107);
  for (const [x,y] of [[31,88],[57,76],[83,91],[105,69],[127,81]]) {
    p.rect(cream,x-12,y,26,124-y);
    p.shape('#ddbb93',x+5,y,x+14,y,x+14,124,x+5,124);
    p.shape(ink,x-19,y+3,x-7,y-11,x+11,y-9,x+18,y+2);
    windows(p,x-9,y+6,3,2,7,8,blue);
  }
  p.rect(ink,14,122,136,5);
  for (let x = 24; x < 149; x += 24) p.rect(blue,x,125,3,10);
  p.shape(brick,32,137,[55,142,86,135],77,145,43,145);
  p.line(cream,1.4,34,138,84,136);
  p.line(ink,2,49,132,73,150);
  crown(p,135,105,14);
  gull(p,61,42,7);
}

function erhaiPark(p) {
  p.oval('#4e72a2',82,78,57);
  p.oval('#ffdd97',99,62,29);
  p.shape(blue,6,119,37,85,58,97,72,80,95,100,129,72,154,111,154,125,6,125);
  water(p,110,blue);
  for (let i = 0; i < 7; i++) p.line(i%2 ? sand : gold,2,84+i*1.3,112+i*5,116-i*1.7,112+i*5);
  for (let x = 17; x < 60; x += 9) fir(p,x,120+x%8,45+x%27,ink,pine);
  p.shape(pine,8,118,48,113,79,132,19,135);
  p.rect(ochre,22,129,64,5);
  for (const x of [26,50,79]) p.rect(ink,x,134,3,9);
  sail(p,118,141,1.39,cream);
  gull(p,56,57,14,white);
  gull(p,89,45,9,white);
  gull(p,123,32,7,white);
}

// Haikou — coastal breeze, arcade houses and coconut palms.
function palm(p, x, y, scale, tilt = 0) {
  p.at(x,y,scale,b => {
    b.line('#885535',6,0,0,[-9,-30,0,-58]);
    b.line('#d69454',2,-2,-2,[-10,-28,-1,-56]);
    for (let i = 0; i < 6; i++) b.line(brick,1.5,-7,-9-i*7,-2,-8-i*7);
    for (const side of [-1,1]) {
      b.shape(pine,0,-58,[side*20,-63,side*26,-32],[side*11,-47,0,-58]);
      b.shape(jade,0,-58,[side*22,-74,side*35,-51],[side*19,-57,0,-58]);
      b.shape(leaf,0,-58,[side*4,-80,side*24,-79],[side*12,-71,0,-58]);
      b.line(pine,1.1,0,-58,[side*13,-68,side*32,-53]);
      b.oval(ochre,side*4,-55,4,5);
    }
  },tilt);
}

function baishamen(p) {
  p.oval('#43839d',81,81,55);
  p.shape('#ffdf94',77,25,15,47,23,65);
  p.shape('#ffeabc',84,26,136,15,143,33);
  water(p,117,blue);
  p.shape(white,65,119,70,36,91,36,95,119);
  p.shape('#82adc1',79,117,81,36,91,36,95,117);
  for (let i = 0; i < 7; i++) p.rect(ink,74,46+i*9,3,5);
  p.oval(white,80,27,12);
  p.oval(gold,80,27,8);
  p.rect(ink,63,35,34,4);
  p.line(white,2,80,10,80,20);
  for (let i = 0; i < 3; i++) {
    const y = 105+i*10;
    p.shape(white,45,y,79,y-6,115,y,115,y+10,45,y+10);
    p.shape('#98b6c7',79,y-6,115,y,115,y+10,79,y+6);
    p.line(ink,3,50,y+5,79,y,110,y+5);
  }
  p.oval('#647175',82,139,58,7);
  palm(p,38,135,.8,.12);
  sail(p,131,142,.83);
}

function qilou(p) {
  p.oval('#8bcee0',81,73,60);
  p.shape(clay,7,137,73,104,152,139,139,154,22,154);
  for (const [x,y,w,color] of [[57,58,42,'#ffc694'],[95,36,54,'#b0d0b2'],[10,44,52,'#f9d79f']]) {
    p.rect(color,x,y,w,136-y);
    p.oval(color,x+w/2,y,w*.34,14);
    p.oval(blue,x+w/2,y-4,6);
    p.ring(cream,1.8,x+w/2,y-4,7);
    for (const left of [x,x+w-5]) {
      p.rect(cream,left,y-8,5,143-y);
      p.oval(white,left+2.5,y-10,3.5);
    }
    p.rect(cream,x-2,y+3,w+4,4);
    arches(p,x+6,y+10,3,(w-10)/3,(w-15)/3,19,blue,aqua);
    p.rect(cream,x-2,y+29,w+4,4);
    if (y<55) windows(p,x+7,y+37,3,1,(w-12)/3,13,pine);
    p.rect(cream,x-2,97,w+4,4);
    arches(p,x+6,104,2,(w-11)/2,(w-16)/2,32,ink,ink);
    lantern(p,x+6,114,4);
  }
  p.rect(red,103,75,11,38);
  for (let i = 0; i < 4; i++) p.oval(cream,108,81+i*8,2);
  p.shape(tide,14,95,55,95,64,105,6,105);
  p.line(cream,1.8,9,105,63,105);
  for (const x of [58,82]) p.ring(ink,2,x,143,9);
  p.line(red,2,58,143,69,143,78,130,82,143);
  p.line(ink,2,69,143,62,129,59,129,65,129);
  p.line(red,2,58,143,65,134,76,134);
}

function fiveLords(p) {
  p.oval('#eeae70',76,75,52);
  for (const x of [36,119]) crown(p,x,70,23);
  p.rect(brick,32,67,93,64);
  p.rect(ink,39,75,81,51);
  for (let x = 35; x < 126; x += 17) {
    p.rect(red,x,71,5,60);
    p.rect(gold,x,78,5,3);
    p.rect(cream,x-1,124,7,6);
  }
  p.rect(ochre,28,94,102,6);
  p.rect(brick,29,89,102,5);
  for (let x = 33; x < 131; x += 6) p.rect(clay,x,85,2,12);
  eaves(p,80,69,138,32,ink,ochre);
  p.line(brick,3,44,27,57,35,103,35,116,27);
  p.rect(ink,63,61,34,15);
  p.line(gold,1.6,68,68,93,68);
  p.rect('#a97255',23,127,117,8);
  water(p,134);
  palm(p,32,132,.84,-.04);
  palm(p,135,137,.77,-.08);
  for (const x of [32,56,72,117]) {
    p.oval(pine,x,140+x%9,11,4);
    p.oval('#ff8699',x+2,136+x%9,6,4);
    p.oval('#ffccc2',x,134+x%9,2,5);
  }
}

function wormhole(p) {
  p.oval('#f6bb74',91,73,50);
  p.oval(cream,117,55,13);
  water(p,118,blue);
  palm(p,33,120,.79);
  p.shape('#a6c9cd',13,129,[56,118,52,52,104,62],[143,68,151,97,151,128]);
  p.shape(ink,23,128,[63,112,64,65,114,83],[138,92,136,111,143,128]);
  for (let x = 43; x < 139; x += 8) {
    p.rect('#7bafbc',x,90,2,38);
    p.rect(ochre,x,109+x%5,5,10);
  }
  p.shape(white,11,128,[49,124,30,52,91,56],[137,57,143,80,153,124],
    [126,104,126,78,102,81],[64,88,108,131,11,128]);
  p.shape('#cde2d8',17,127,[46,124,71,94,75,90],[58,128,40,128,17,127]);
  p.oval('#6e999f',67,82,15,10,-.65);
  p.oval('#244d63',69,85,13,8,-.65);
  p.oval('#557c86',103,68,8,4,.3);
  p.shape(white,63,130,[102,125,113,93,132,104],[149,114,151,116,153,131]);
  p.oval(blue,127,118,9,6,-.3);
  p.line(ink,4,9,132,149,132);
  p.line(cream,2,24,138,132,138);
  gull(p,65,37,10);
}

function evergreen(p) {
  p.oval('#7acacc',82,78,57);
  p.oval('#ffe9a1',102,47,16);
  for (let x = 12; x < 147; x += 13) {
    const y = 88-x%27;
    p.rect(x%2 ? '#4886a0' : blue,x,y,13,120-y);
    windows(p,x+2,y+5,2,4,5,4,aqua);
  }
  for (let x = 21; x < 150; x += 14) crown(p,x,111,11);
  p.oval(jade,80,132,73,22);
  p.oval(leaf,75,127,65,14);
  p.shape(cream,30,146,[74,117,102,133,99,116],[133,132,68,129,61,154]);
  palm(p,39,133,1.19,.16);
  palm(p,118,137,1,-.14);
  palm(p,132,130,.65,-.05);
  // A red kite over the lawn.
  p.line(cream,1.8,83,115,[103,81,76,47]);
  p.shape(red,60,37,77,21,90,34,76,57);
  p.shape(gold,60,37,76,35,76,57);
  p.line(cream,1,60,37,90,34);
  p.line(cream,1,77,21,76,57);
  p.line(red,2.4,76,55,[68,57,79,68,70,73]);
}

function holidayBeach(p) {
  p.oval('#73cee1',85,78,57);
  p.oval('#ffbe49',98,60,26);
  p.line(white,3,99,73,135,73);
  p.line(white,2,109,69,127,69);
  water(p,91);
  sail(p,109,106,.94,cream);
  p.shape(sand,9,118,[75,103,89,142,154,121],143,148,99,156,35,155,12,144);
  p.line(white,3,10,118,[75,103,89,142,154,121]);
  palm(p,31,134,1.32,.37);
  palm(p,17,127,.83,.27);
  p.line(ink,3,90,145,102,104);
  p.shape(red,69,101,[105,65,137,120]);
  p.shape(cream,84,105,[104,68,119,115]);
  p.shape(red,95,108,[103,78,108,112]);
  p.line(brick,2,69,102,137,120);
  p.line(ink,3,108,150,109,142,133,137,130,145);
  p.line(red,4,103,144,128,139,137,125);
  p.oval(cream,60,140,10);
  p.shape(red,60,130,66,138,60,150,55,140);
  gull(p,124,29,9);
}

// The spreads are drawn in the same north-up 3:2 crop as mapBounds. Large
// features are intentionally exaggerated to stay legible in the wide shot.
// All brush variation is repeatable so a replay and a seek are identical.
function randomInk(seed) {
  let n = Math.abs(Math.round(seed)) % 2147483646 + 1;
  return () => (n = n * 16807 % 2147483647) / 2147483647;
}

function treePrint(p,x,y,r,autumn=false) {
  const a = autumn ? '#b9753f' : '#568776', b = autumn ? '#df9853' : '#83aa74';
  p.oval('rgba(69,65,45,.18)',x+r*.4,y,r*1.22,r*.5,-.21);
  p.line('#996940',r*.24,x,y,x-r*.18,y-r*1.12);
  p.oval(a,x,y-r*1.15,r,r*1.17,-.3);
  p.oval(b,x-r*.29,y-r*1.5,r*.83,r*.87,-.45);
  p.oval(autumn?'#f5c871':'#cbd47e',x-r*.46,y-r*1.84,r*.51,r*.46);
}

// Neighbourhoods: leave courtyards, lanes, gardens and uneven eaves visible
// in the close shots. A few shops turn their awnings towards the street.
function quarter(p, x, y, cols, rows, angle, color, size=1) {
  const rng = randomInk(53*x+71*y);
  const snow = p.city==='harbin', clayTown = p.city==='kashgar', arcade = p.city==='haikou'||p.city==='shantou';
  p.at(x,y,size,b=>{
    for(let row=0; row<rows; row++) {
      let left = -cols*18+(clayTown?rng()*17:0);
      const top = (row-rows/2)*27;
      for(let col=0; col<cols; col++) {
        const w = 24+rng()*12, h=18+rng()*5, v=top+rng()*1.8;
        if(rng()<.08){
          b.oval('#ccd196',left+w*.52,v+h*.53,w*.57,h*.57,.13);
          for(let i=0;i<3;i++)treePrint(b,left+5+rng()*(w-8),v+8+rng()*14,2.3+rng()*3,clayTown);
        }else{
          b.rect('rgba(128,77,42,.19)',left+1.7,v+1.7,w,h);
          b.rect(color,left,v,w,h);
          if(rng()<.31){
            b.rect('#fff0cc',left+4,v+4,w-8,h-8);
            b.rect('rgba(112,65,44,.2)',left+4,v+4,w-8,2.5);
            if(rng()<.6)treePrint(b,left+w*.55,v+h*.72,3.1,clayTown);
            else b.rect(color,left+w*.34,v+h*.52,w*.36,h*.44);
          }else{
            const n = clayTown?2:arcade?4:3;
            for(let i=0;i<n;i++){
              const tx=left+i*w/n+.6,tw=w/n-1.1,th=h*(.44+rng()*.42);
              b.rect(snow?'#f4f7ee':rng()<.25?'#f6d59c':'rgba(255,248,217,.68)',tx,v+.8,tw,th);
              b.rect('rgba(138,77,43,.23)',tx,v+th*.52,tw,th*.51);
              if(!clayTown)b.rect(cream,tx,v+th*.5,tw,.9);
              if(arcade)b.rect(i%2?'#faf0d2':'#c97e53',tx,v+h-4,tw,2.7);
            }
          }
          if(rng()<.25)treePrint(b,left+1,v+h+1,2.8+rng(),p.city==='zibo');
        }
        left+=w+4+rng()*3;
      }
    }
  },angle);
}

function road(p, ...points) {
  p.line('rgba(255,237,196,.87)',12,...points);
  p.line('#c18559',8.6,...points);
  p.line('#ffe3a4',6.5,...points);
  p.line('#fff8da',3.2,...points);
  const rng=randomInk(points[0]+1003);
  for(let i=2;i<points.length;i+=2){
    const x=points[i-2],y=points[i-1],dx=points[i]-x,dy=points[i+1]-y,len=Math.hypot(dx,dy);
    for(let d=11;d<len;d+=12+rng()*12){
      if(rng()>.43)continue;
      const off=rng()<.5?-10:10;
      treePrint(p,x+(dx*d-dy*off)/len,y+(dy*d+dx*off)/len,2+rng()*2.4,p.city==='zibo');
    }
  }
}

function waterWash(p) {
  const wash = p.ctx.createLinearGradient(98,-18,716,615);
  wash.addColorStop(0,'rgba(17,75,112,.61)');
  wash.addColorStop(.29,'rgba(49,154,166,.51)');
  wash.addColorStop(.46,'rgba(180,240,201,.28)');
  wash.addColorStop(.63,'rgba(22,118,145,.56)');
  wash.addColorStop(1,'rgba(24,73,113,.58)');
  return wash;
}

function reflection(p,x,y,span,intensity=1){
  p.ctx.save();
  p.ctx.globalAlpha*=intensity;
  p.shape('rgba(27,98,123,.44)',x-span*.6,y+1.5,[x,y+1,x+span*1.14,y-.1],[x,y+3.3,x-span*.6,y+1.5]);
  p.shape('#fffad7',x-span,y,[x,y-2.4,x+span,y-.6],[x,y+1.3,x-span,y]);
  if(span>5)p.oval('#eaffec',x-span*.82,y+3.1,span*.34,.7,-.06);
  p.ctx.restore();
}

// Draw ribbons of varying width around the centreline. Offsets are measured
// along its normals, including at bends where the channel doubles back.
function river(p, width, color, ...points) {
  let [x,y]=points;
  const bank=[],rng=randomInk(x*42+y+width);
  for(let i=2;i<points.length;i++){
    const [a,b,c,d,u,v]=points[i];
    const count=Math.ceil((Math.hypot(a-x,b-y)+Math.hypot(c-a,d-b)+Math.hypot(u-c,v-d))/6);
    for(let j=0;j<=count;j++){
      if(i>2&&!j)continue;
      const t=j/count,k=1-t,phase=bank.length;
      const px=k*k*k*x+3*k*k*t*a+3*k*t*t*c+t*t*t*u;
      const py=k*k*k*y+3*k*k*t*b+3*k*t*t*d+t*t*t*v;
      const dx=k*k*(a-x)+2*k*t*(c-a)+t*t*(u-c),dy=k*k*(b-y)+2*k*t*(d-b)+t*t*(v-d);
      const len=Math.hypot(dx,dy)||1;
      bank.push([px,py,-dy/len,dx/len,width*(.55+.059*Math.sin(phase*.21)+.053*Math.sin(phase*.47))]);
    }
    x=u;y=v;
  }
  function side(factor,extra){
    const out=[];
    for(const [x,y,nx,ny,r] of bank)out.push(x+nx*(factor*r+extra),y+ny*(factor*r+extra));
    return out;
  }
  for(const n of [-1,1]){
    p.line('#81ac85',10,...side(n,n*2.4));
    p.line('#fbdfac',7,...side(n,n*1.4));
    p.line('#ffefc6',3,...side(n,n*2.7));
  }
  const outline=side(-1,0);
  for(let j=bank.length-1;j>=0;j--){
    const [x,y,nx,ny,r]=bank[j];outline.push(x+nx*r,y+ny*r);
  }
  p.shape(color,...outline);
  p.ctx.save();p.ctx.clip();
  p.rect(waterWash(p),0,0,960,640);
  p.line('rgba(24,93,118,.27)',width*.28,...side(-.28,0));
  p.line('rgba(171,237,203,.36)',width*.19,...side(.55,0));
  p.line('rgba(15,78,99,.42)',4.8,...side(-1,0));
  p.line('#eff9db',3.2,...side(1,0));
  for(const [px,py,nx,ny,r] of bank){
    const offset=(rng()-.5)*r*1.65;
    if(rng()<.68)reflection(p,px+nx*offset,py+ny*offset,(.21+rng()*.49)*Math.min(r,15),.25+rng()*.62);
  }
  p.ctx.restore();
  for(let i=0;i<bank.length;i+=2){
    const [px,py,nx,ny,r]=bank[i],side=i%6?-1:1;
    if(rng()<.57&&p.city!=='harbin')treePrint(p,px+nx*(r+7)*side,py+ny*(r+7)*side,2.1+rng()*2.9,p.city==='kashgar');
  }
}

function bay(p,color,...coast) {
  const rng=randomInk(coast[0]*59+coast[1]);
  p.line('#7aab88',21,...coast);
  p.line('#ffdf9e',14,...coast);
  p.line(cream,7,...coast);
  p.shape(color,...coast);
  p.ctx.save();p.ctx.clip();
  p.rect(waterWash(p),0,0,960,640);
  for(const [width,col] of [[74,'rgba(28,103,128,.19)'],[51,'rgba(109,216,191,.27)'],[31,'rgba(157,233,202,.45)'],[14,'rgba(185,241,210,.5)'],[4,'#e3ffe5']])p.line(col,width,...coast);
  for(let i=0;i<145;i++){
    const x=rng()*1024-68,y=rng()*640,w=rng()*85+12;
    p.shape(i%2?'rgba(225,250,206,.12)':'rgba(15,75,121,.1)',x,y,[x+w*.7,y+rng()*14,x+w,y-3],[x+w*.42,y+13,x,y]);
  }
  // Short, broken parallel reflections in bands. They follow the light, not
  // the coastline, even in a horseshoe-shaped gulf.
  for(let i=0;i<193;i++){
    const x=rng()*960,y=rng()*640;
    const bright=Math.cos((x+y*.41)*.037);
    for(let j=0;j<5;j++){
      reflection(p,x+rng()*25,y+j*4.6,2+rng()*(10+bright*3),.19+rng()*(.43+.23*bright));
    }
  }
  p.ctx.restore();
}

function park(p,x,y,width,height,color='#aec58c') {
  const rng=randomInk(x*y+1);
  p.at(x,y,1,b=>{
    b.shape(color,-width,-height*.06,[-width*.91,-height*1.2,-width*.13,-height*.91],
      [width*.86,-height*1.23,width,-height*.14],[width*1.12,height*.94,width*.02,height],
      [-width*.87,height*.84,-width,-height*.06]);
    b.line('#f6e7b3',3,-width,0,[-width*.2,-height,width*.2,height,width,0]);
    b.line('rgba(244,247,187,.8)',1.8,0,-height,[width*.73,height*.05,-width*.34,height*.12,0,height]);
    for(let j=0;j<Math.min(72,14+width*height/132);j++){
      const r=Math.sqrt(rng()),a=rng()*Math.PI*2;
      const left=Math.cos(a)*width*r,top=Math.sin(a)*height*r;
      if(p.city==='harbin')fir(b,left,top,8+rng()*17,'#6a92a0',white);
      else treePrint(b,left,top,2.3+rng()*4.6,p.city==='zibo');
    }
  });
}

function ridge(p,x,y,width,height,snowy=false) {
  const rng=randomInk(x*123+y);
  p.at(x,y,1,b=>{
    for(let j=0;j<4;j++){
      const w=width*(1-j*.13),h=height*(.82-j*.13);
      b.line('rgba(67,110,96,.25)',1.3,-w,0,[-w*.74,-h*.56,-w*.54,-h*.35],
        [-w*.12,-h,w*.38,-h*.4],[w*.84,-h*.53,w,0]);
    }
    const count=3+Math.floor(3*rng());
    for(let j=0;j<count;j++){
      const l=width*((j+.5)/count-.5)*1.36,top=height*(.24+rng()*.5);
      const w=width*(.13+rng()*.23),a=l+(rng()-.5)*w;
      b.shape(snowy?'#659496':'#739e80',l-w,0,l-w*.58,-top*.26,a,-top,l+w*.4,-top*.53,l+w,0);
      b.shape(snowy?'#a3bfb0':'#afc084',l-w,0,l-w*.58,-top*.26,a,-top,l-.07*w,-top*.36,l+.19*w,-top*.44,l-.12*w,0);
      if(snowy)b.shape('#fff9e1',l-w*.52,-top*.4,a,-top,l+w*.4,-top*.53,l+w*.16,-top*.62,l,-top*.5,a-w*.13,-top*.68);
      for(let k=0;k<3;k++)b.line('rgba(37,92,86,.3)',1,l+k*w*.15,-top*.32,l+w*(.2+k*.17),-2);
    }
    for(let j=0;j<9;j++)treePrint(b,(rng()-.5)*width*1.37,rng()*9,1.8+rng()*3.7,p.city==='zibo'&&rng()<.7);
  });
}

function crossing(p,x,y,length,angle) {
  p.at(x,y,1,b=>{
    b.rect('rgba(37,71,74,.32)',-length/2+3,-2,length,11);
    b.rect('#885745',-length/2,-5,length,10);
    b.rect(cream,-length/2,-3.5,length,7);
    b.rect('#d69860',-length/2,-.8,length,1.6);
    for(let i=-length/2+1;i<=length/2;i+=10){
      for(const n of [-1,1])b.rect('#955744',i,4*n-1.6,2.6,3.2);
    }
  },angle);
}

function haiRiver(p) {
  p.rect('#f3dfbf',0,0,960,640);
  quarter(p,201,225,13,19,-.06,'#e7be99');
  quarter(p,652,128,12,12,-.53,'#e9c6a8');
  quarter(p,735,480,14,17,.43,'#ebb896');
  quarter(p,214,553,11,8,.1,'#e1c4a1');
  road(p,330,-8,342,348,409,655);
  road(p,-10,201,387,185,538,151,860,-14);
  road(p,425,653,548,294,739,93,948,33);
  road(p,-8,352,456,338,919,578);
  park(p,316,570,77,57);
  park(p,697,433,43,31);
  river(p,14,'#8ebdbd',-22,44,[205,43,244,123,444,106]);
  river(p,23,'#7cb5bd',419,-18,[394,40,465,144,481,154],
    [528,179,451,194,504,209],[571,226,524,277,626,306],[753,337,734,543,992,525]);
  for (const [x,y,angle] of [[438,83,-.42],[488,156,-.44],[491,193,.27],[555,250,-.68],[657,318,-1.23],[788,468,-.76]]) {
    crossing(p,x,y,49,angle);
  }
  bay(p,'#9acac9',256,533,[307,501,337,538,371,525],[450,491,448,586,382,581],
    [353,579,343,616,315,605],[261,595,299,556,256,533]);
  p.oval('#abc587',320,553,22,13,.3);
}

function songhua(p) {
  p.rect('#e5ebdf',0,0,960,640);
  quarter(p,213,76,12,10,-.3,'#cbdbd0');
  quarter(p,773,524,16,14,-.24,'#d4c2b2');
  quarter(p,260,602,12,6,.24,'#cdbeb2');
  road(p,354,675,485,553,667,472,988,415);
  road(p,633,652,703,479,723,403,840,225);
  road(p,490,668,305,432,160,-15);
  park(p,346,224,170,96,'#c8e1d6');
  park(p,635,132,175,92,'#cbded9');
  park(p,504,303,92,57,'#e1e8d7');
  river(p,32,'#9cc8d9',-20,389,[204,451,244,238,432,224],[620,230,677,80,960,92]);
  river(p,78,'#94bfd6',-40,460,[138,434,175,615,326,508],[506,370,626,447,743,357],[824,305,939,360,991,233]);
  crossing(p,371,475,142,.81);
  crossing(p,736,364,122,1.96);
  for (let i = 0; i < 30; i++) {
    const x = 94+(i*101)%811, y = 83+(i*43)%236;
    fir(p,x,y,18+i%4*4,'#8fb2b5',white);
  }
  for (const [x,y] of [[154,491],[314,505],[532,409],[692,378],[866,320]]) {
    p.shape(white,x-16,y,x-7,y-8,x+7,y-5,x+20,y,x,y+6);
  }
}

function tuman(p) {
  p.rect('#efd1a1',0,0,960,640);
  for (let i = 0; i < 6; i++) {
    p.line('#deaf78',2,0,40+i*27,[132,177+i*20,260,3+i*28,467,15+i*11]);
  }
  quarter(p,215,411,13,12,.23,'#dfae74',.82);
  quarter(p,505,151,9,8,-.27,'#e8b77d');
  quarter(p,718,390,15,20,-.19,'#e1ba89');
  for (const [x,y] of [[233,420],[366,412],[306,331],[631,267],[758,86]]) {
    quarter(p,x,y,6,5,.61,'#ce855c',.56);
  }
  road(p,91,639,193,473,223,398,196,343,420,246,773,81,983,71);
  road(p,0,511,362,488,463,481,841,429,960,472);
  road(p,87,329,227,395,315,391,369,434,426,413,604,254);
  park(p,744,77,79,51);
  park(p,483,554,112,55);
  river(p,18,'#7db9a7',-6,295,[166,352,219,224,355,276],[489,317,461,419,532,475],
    [612,542,804,483,978,601]);
  bay(p,'#8fc4bc',429,508,[461,504,498,522,535,476],[590,536,510,611,460,575],
    [403,548,425,542,429,508]);
  crossing(p,469,371,47,-.34);
  crossing(p,342,273,43,1.55);
  for (let i = 0; i < 16; i++) p.oval('#7eaa72',675+i*10,135-i*1.6,3.5,9);
  for (const [x,y] of [[43,46],[850,562]]) tiles(p,x,y,4,16,'#9b7052');
}

function qiHills(p) {
  p.rect('#efdcab',0,0,960,640);
  quarter(p,188,124,9,7,-.08,'#deb184');
  quarter(p,477,95,12,10,-.01,'#e0b983');
  quarter(p,766,110,7,8,-.14,'#d6a976');
  p.shape('#e1d6a2',0,339,[240,340,162,190,418,295],[708,396,820,174,960,227],960,640,0,640);
  p.shape('#cdd19b',0,462,[136,376,289,586,439,406],[561,251,824,541,960,307],960,640,0,640);
  for (let i = 0; i < 23; i++) {
    const x = (137*i)%935, y = 306+(i*103)%340;
    ridge(p,x,y,56+i%5*9,63+i%7*9);
  }
  river(p,15,'#91b9aa',227,670,[170,510,354,507,330,350],[304,259,268,149,362,-20]);
  river(p,19,'#8fbbad',904,661,[875,361,672,398,771,189],[844,40,786,81,849,-16]);
  road(p,-9,178,187,137,358,122,439,149,780,108,984,147);
  road(p,184,669,252,509,391,364,457,122,474,-20);
  quarter(p,351,373,5,4,-.3,'#dcad81');
  quarter(p,241,548,4,4,.39,'#d3a072');
  park(p,354,80,60,38);
  bay(p,'#81c3b9',317,94,[320,71,342,72,357,61],[411,39,427,97,377,102],[346,112,314,107,317,94]);
  p.oval('#b5bd83',363,85,15,10);
  park(p,759,163,47,37);
  bay(p,'#94cdb5',727,168,[738,145,815,132,797,159],[790,174,740,190,727,168]);
  for (let i = 0; i < 24; i++) crown(p,40+(i*103)%901,317+(i*41)%277,10,'#a46242','#d8854f','#eabb60');
}

function liuRiver(p) {
  p.rect('#e2e6bc',0,0,960,640);
  quarter(p,343,225,12,16,-.23,'#d7c898');
  quarter(p,655,231,10,11,.04,'#dbc499');
  quarter(p,252,454,13,7,.14,'#dab691');
  const rng=randomInk(2913);
  for(let j=0;j<9;j++){
    const x=[92,110,96,816,812,786,734,694,569][j],y=[121,361,594,121,327,517,599,458,592][j];
    for(let k=0;k<9;k++){
      const u=x+rng()*149-74,v=y-52+rng()*109;
      karst(p,u,v,25+rng()*49,32+rng()*61,k%3?'#75a58d':'#92b490',k%2?'#b3c795':'#adc188');
      for(let n=0;n<5;n++)treePrint(p,u+rng()*52-26,v+rng()*12,2.2+rng()*4);
    }
  }
  road(p,246,646,373,407,386,269,327,-17);
  road(p,24,227,379,242,661,192,844,125);
  road(p,0,361,357,381,646,348,953,550);
  river(p,28,'#65b7aa',-24,62,[176,99,216,142,250,229],[287,345,416,323,440,287],
    [482,214,382,77,448,-17]);
  river(p,26,'#65b7aa',690,-22,[681,129,729,254,854,278],[948,304,841,515,992,512]);
  for (const [x,y,a] of [[285,284,-.86],[392,309,1.51],[451,231,-.2],[439,150,-.09],[740,202,-.63]]) {
    crossing(p,x,y,57,a);
  }
  for (const [x,y] of [[404,248],[585,81],[381,380],[397,552]]) park(p,x,y,34,26);
  for (const x of [308,343,444,487]) karst(p,x,571,61,63,'#60967f','#82b096');
  bay(p,'#73c6b4',342,561,[355,544,381,550,394,536],[423,520,454,557,435,579],[409,594,353,587,342,561]);
  for (let i = 0; i < 14; i++) crown(p,292+i*13,359-i*2,6,'#d68695','#ec9fa1','#fbc9bb');
}

function shantouBay(p) {
  p.rect('#f0d8ab',0,0,960,640);
  quarter(p,615,125,23,11,-.12,'#e7b995');
  quarter(p,194,74,11,9,.14,'#dda882');
  quarter(p,505,454,16,10,-.35,'#d4b78e');
  for (const x of [21,98,267,377,522]) road(p,277,122,x,-12);
  road(p,254,118,467,137,770,80,970,104);
  road(p,254,309,454,366,543,544,704,590);
  road(p,582,-15,669,166,712,347,617,575);
  park(p,330,75,37,24);
  p.oval('#96c8be',316,75,17,13);
  bay(p,'#74b6bc',-24,40,[101,45,135,146,248,154],[389,155,472,207,568,168],
    [696,116,738,252,832,166],975,87,975,666,718,661,
    [812,478,918,488,810,387],[732,311,673,292,575,312],
    [422,339,413,194,302,233],[152,285,43,158,-24,148]);
  p.oval('#98ac71',716,222,33,15,.61);
  crossing(p,686,241,184,1.33);
  crossing(p,216,199,113,1.19);
  river(p,17,'#76b2b0',-14,353,[253,378,173,469,346,484],[471,491,565,607,779,548]);
  for (const [x,y] of [[324,296],[425,314],[697,410],[764,475],[90,554]]) ridge(p,x,y,92,84);
  sail(p,546,250,1.2,clay);
  sail(p,842,307,.94,cream);
}

function erhai(p) {
  p.rect('#e9dfb6',0,0,960,640);
  p.shape('#c3d1a5',0,0,326,0,[276,158,393,248,343,314],[278,404,441,469,396,640],0,640);
  p.shape('#a3bfa1',0,0,164,0,[277,206,113,276,225,429],[288,508,217,575,287,640],0,640);
  p.shape('#ced4a8',564,0,960,0,960,640,703,640,[833,329,619,319,564,0]);
  // Two continuous mountain chains: white crags on the west, wooded
  // slopes on the east. Tributary valleys cut across the contours.
  const rng=randomInk(624);
  for(let j=0;j<13;j++){
    const y=j*54+17,x=156+Math.sin(j*1.64)*53+j*7;
    ridge(p,x-67+rng()*59,y,114+rng()*45,91+rng()*61,true);
    ridge(p,x+28+rng()*42,y+18+rng()*28,63+rng()*47,62+rng()*39,true);
    ridge(p,734+rng()*172,y+rng()*38,91+rng()*76,77+rng()*43);
    for(let k=0;k<15;k++){
      const left=714+rng()*235,top=y+rng()*62;
      if(k%3===0)fir(p,left,top,11+rng()*14,'#4f867a','#95af78');
      else treePrint(p,left,top,2.9+rng()*4);
    }
  }
  river(p,17,'#82baba',598,539,[445,619,297,506,178,651]);
  road(p,342,-17,398,99,424,193,421,300,469,439,535,553,607,664);
  road(p,534,-10,605,155,692,304,662,423,592,536);
  quarter(p,444,420,5,5,.26,'#c9bd98',.68);
  quarter(p,421,168,4,3,-.2,'#d6b286',.63);
  quarter(p,561,581,7,4,.09,'#c6aa8d');
  for(let i=0;i<7;i++){
    const x=187+i*24,y=133+i*56;
    p.line('#64aca6',3,x,y,[x+51,y+23,x+97,y-38,488+i*15,y-21]);
    p.line('#d1e9c4',1.1,x,y,[x+51,y+23,x+97,y-38,488+i*15,y-21]);
  }
  bay(p,'#71b6c4',435,75,[452,50,513,61,506,107],[535,154,557,106,588,187],
    [634,264,591,297,673,402],[694,445,646,557,575,539],
    [537,531,503,474,506,408],[515,350,470,342,475,286],
    [475,193,423,182,435,75]);
  p.oval('#89aa87',503,111,13,19,-.25);
  p.oval('#b0c283',590,344,7,9);
  park(p,364,78,34,29);
  p.oval('#569d99',369,84,11,6);
  sail(p,521,246,1.14,white);
  sail(p,567,416,.97,ochre);
  gull(p,564,267,10,cream);
}

function haikouBay(p) {
  p.rect('#f9deb3',0,0,960,640);
  quarter(p,456,493,22,13,.07,'#e9bc93');
  quarter(p,782,294,11,17,-.14,'#e4af85');
  road(p,83,649,180,465,433,414,624,428,741,368,970,361);
  road(p,852,657,796,453,735,292,784,33);
  road(p,598,546,590,310,623,104);
  park(p,553,341,69,30);
  park(p,831,505,40,26);
  bay(p,'#6fc2c4',-24,252,[127,280,194,394,325,339],[481,293,492,360,550,300],
    [573,279,569,251,626,255],[555,191,575,112,652,99],[788,70,867,166,984,145],984,-16,-24,-16);
  river(p,17,'#76c1bb',596,247,[700,304,724,254,820,239],[915,220,877,166,973,135]);
  river(p,29,'#76c1bb',962,211,[889,261,904,344,893,480],[883,583,875,607,931,681]);
  crossing(p,603,246,75,1.63);
  crossing(p,762,261,38,1.55);
  for (const [x,y] of [[94,331],[145,362],[230,383],[463,367],[531,344],[688,161],[865,565]]) palm(p,x,y,.55,.31);
  sail(p,259,239,1.5,cream);
  sail(p,427,139,.99,red);
  gull(p,309,164,13,cream);
}

const artwork = {
  tianjin: {sheet:haiRiver, cards:[tianjinEye, drumTower, cultureStreet, jiefang, cathedral, tvTower]},
  harbin: {sheet:songhua, cards:[sophia, centralStreet, binzhou, sunIsland, operaHouse, iceWorld]},
  kashgar: {sheet:tuman, cards:[idKah, teaHouse, eastGate, gaotai, eastLake, mausoleum]},
  zibo: {sheet:qiHills, cards:[zhoucun, haidai, badaju, qiMuseum, puResidence, greatWall]},
  liuzhou: {sheet:liuRiver, cards:[stoneGarden, liuhouPark, yaobu, liuzhouTemple, yufeng, longtan]},
  shantou: {sheet:shantouBay, cards:[zhongshanPark, littlePark, stoneFort, bayBridge, queshi, dahao]},
  dali: {sheet:erhai, cards:[cangshan, threePagodas, xizhou, butterflySpring, shuanglang, erhaiPark]},
  haikou: {sheet:haikouBay, cards:[baishamen, qilou, fiveLords, wormhole, evergreen, holidayBeach]}
};

// The ten raster sheets already contain the correct streets and banks. Sample
// a small colour separation once while loading. Preserve the original line
// work beneath translucent inks and only place glints inside water.
function colourSurvey(p,ctx) {
  const plate=document.createElement('canvas');
  plate.width=480;plate.height=320;
  const pen=plate.getContext('2d');
  pen.drawImage(ctx.canvas,0,0,480,320);
  const image=pen.getImageData(0,0,480,320),data=image.data;
  const waterMask=new Uint8Array(480*320),greenMask=new Uint8Array(480*320);
  const rng=randomInk(1289);
  for(let j=0;j<waterMask.length;j++){
    const k=j*4,r=data[k],g=data[k+1],b=data[k+2];
    const marine=Math.min(1,Math.max(0,(b-r-8)/31));
    const foliage=Math.min(1,Math.max(0,(g-b-6)/24));
    const depth=Math.max(0,Math.min(1,(248-r)*.012));
    const noise=rng()*9;
    waterMask[j]=marine>.65?1:0;greenMask[j]=foliage>.38?1:0;
    data[k]=253-depth*70-marine*177-foliage*67;
    data[k+1]=229-depth*79-marine*35-foliage*17+noise;
    data[k+2]=182-depth*72+marine*27-foliage*34+noise;
    data[k+3]=99+marine*128+foliage*78;
  }
  pen.putImageData(image,0,0);
  ctx.drawImage(plate,0,0,960,640);
  plate.width=plate.height=1;
  for(let j=0;j<15900;j++){
    const x=5+Math.floor(rng()*470),y=5+Math.floor(rng()*310),i=x+y*480;
    if(waterMask[i]){
      if(waterMask[i-4]&&waterMask[i+4]&&j%4===0)reflection(p,x*2,y*2,1+rng()*7,rng()*.69+.22);
      if(!waterMask[i+480]||!waterMask[i+1])p.oval('#f6f2bd',x*2,y*2,2.8,1.3);
    }else if(greenMask[i]&&rng()<.27)treePrint(p,x*2,y*2,1.5+rng()*3.1,p.city==='changsha');
    else if(j%19===0&&!greenMask[i]&&!waterMask[i-2]&&!waterMask[i+2]){
      p.rect('rgba(186,126,71,.21)',x*2,y*2,4+rng()*6,2+rng()*4);
    }
  }
}

function houseRow(p,x,y,angle,style,count) {
  const rng=randomInk(x*53+y);
  p.at(x,y,1,b=>{
    for(let i=0;i<count;i++){
      const a=i*14,h=7+rng()*7;
      b.rect('rgba(100,59,37,.2)',a+2,-h+3,13,h);
      b.rect(style==='south'?'#fff2cc':'#e6a464',a,-h,13,h);
      b.rect('#966646',a+4,-5,3,5);
      b.rect('rgba(108,65,49,.25)',a+10,-h,3,h);
      b.shape(style==='brick'?'#c27453':'#59747a',a-2,-h,a+1,-h-4,a+10,-h-4,a+15,-h);
      b.line(cream,1,a-1,-h,a+12,-h);
      if(rng()<.53)treePrint(p,a+13,3,3+rng()*3);
    }
  },angle);
}

function oldTown(p) {
  const groves=(x,y,n,dx,dy,autumn=false)=>{
    const rng=randomInk(x+y);
    for(let i=0;i<n;i++)treePrint(p,x+dx*i,y+dy*i+rng()*8,2+rng()*4,autumn);
  };
  const ridgeChain=(x,y,n,dx,dy)=>{
    const rng=randomInk(x+y);
    for(let i=0;i<n;i++)ridge(p,x+dx*i,y+dy*i+24*rng(),40+36*rng(),47+36*rng());
  };
  switch(p.city){
    case 'xian':
      ridgeChain(637,372,5,64,-21);ridgeChain(450,577,5,52,17);
      p.line('#937752',5,201,384,280,385,280,451,202,448,201,384);
      p.line('#f8cf88',2,201,384,280,385,280,451,202,448,201,384);
      houseRow(p,176,366,.05,'brick',7);houseRow(p,291,491,.05,'south',4);
      groves(369,85,23,0,8);groves(469,368,17,4,4,true);break;
    case 'beijing':
      houseRow(p,579,312,.02,'north',7);houseRow(p,694,447,.05,'north',6);
      groves(629,316,23,0,9,true);groves(658,320,25,0,8,true);
      ridgeChain(8,143,4,43,-23);sail(p,242,137,.85,red);
      p.line('#ba794d',3,631,459,669,459,669,386,630,386,631,459);break;
    case 'shanghai':
      houseRow(p,407,176,-.45,'brick',7);houseRow(p,442,289,-.4,'brick',6);
      groves(434,198,17,7,-3);groves(573,165,14,4,6,true);
      for(const [x,y] of [[613,48],[649,264],[481,423],[414,565]])sail(p,x,y,.88,brick);break;
    case 'guangzhou':
      ridgeChain(439,169,5,59,-16);groves(347,356,18,8,-3);
      houseRow(p,139,508,.38,'south',7);houseRow(p,660,497,-.2,'south',6);
      sail(p,793,541,1,clay);sail(p,162,536,.86,cream);break;
    case 'chongqing':
      ridgeChain(3,316,3,27,0);ridgeChain(584,605,6,57,-21);
      houseRow(p,638,400,-.29,'brick',8);houseRow(p,368,368,.3,'brick',6);
      p.line(ink,1.4,775,368,841,471);p.line(ink,1,780,368,846,471);
      for(const [x,y] of [[789,392],[817,432]]){
        p.rect(brick,x-9,y+3,18,12);p.rect(cream,x-7,y+4,14,5);p.rect(ink,x-1,y-3,2,6);
      }
      sail(p,594,467,.8,cream);break;
    case 'chengdu':
      houseRow(p,269,411,-.22,'south',6);houseRow(p,356,373,.19,'north',6);
      groves(313,432,19,7,2,true);groves(655,111,16,7,-3);
      for(let i=0;i<9;i++)park(p,61+i*98,125+(i*149)%446,20+i%3*9,16+i%4*5);
      break;
    case 'changsha':
      ridgeChain(60,413,5,50,-15);groves(422,291,17,0,12,true);
      houseRow(p,495,350,.14,'south',5);houseRow(p,570,490,-.25,'brick',6);
      sail(p,451,274,1.2,red);sail(p,376,571,.95,cream);break;
    case 'wuhan':
      houseRow(p,269,305,-1.1,'brick',8);groves(814,336,17,-5,4);
      groves(220,509,14,6,-4,true);ridgeChain(735,557,4,45,-7);
      for(const [x,y] of [[300,199],[182,392],[92,582],[901,207],[849,326]])sail(p,x,y,1.1,clay);
      crossing(p,170,414,151,.48);break;
    case 'hangzhou':
      ridgeChain(202,405,6,47,-8);ridgeChain(193,524,4,61,-19);
      groves(544,198,14,2,9);groves(591,356,11,8,-2);
      houseRow(p,713,267,-.08,'south',7);sail(p,623,271,.85,brick);sail(p,825,459,1,cream);break;
    case 'zhangjiajie': {
      const rng=randomInk(809);
      for(let j=0;j<6;j++){
        ridgeChain(57+rng()*123,89+j*113+rng()*29,5,131+rng()*72,14-rng()*46);
        for(let k=0;k<19;k++){
          const x=rng()*907+21,y=142+j*94-rng()*96;
          karst(p,x,y,13+rng()*23,24+rng()*52,'#739b8c','#afc391');
          fir(p,x-11,y,12+rng()*11,'#52796a','#8ead78');
        }
      }
      river(p,8,'#82c0bf',72,614,[230,573,351,481,409,463],[619,450,581,321,792,289]);
      break;
    }
  }
}

function localColour(p){
  // Peripheral motifs follow the relief and waterfront of each spread.
  const rng=randomInk(770);
  switch(p.city){
    case 'tianjin':
      houseRow(p,510,303,.31,'brick',8);houseRow(p,336,128,-.1,'brick',5);
      houseRow(p,546,385,-.47,'brick',6);
      for(const [x,y] of [[635,375],[331,218],[733,139]]){
        p.line('#b78453',1.3,x-7,y+33,[x-22,y+16,x,y+9]);
        p.shape('#c95d41',x-12,y,x,y-7,x+12,y,x,y+13);
        p.shape('#fcce62',x-12,y,x,y-7,x,y+13);
      }
      break;
    case 'harbin':
      for(let i=0;i<78;i++){
        const x=50+rng()*845,y=462+(x-385)*-.27+rng()*18;
        if((x<325||x>550)&&y>370)fir(p,x,y,10+rng()*23,'#548298','#f6ffff');
      }
      houseRow(p,593,562,-.31,'brick',8);houseRow(p,393,133,-.1,'brick',4);break;
    case 'kashgar':
      for(let i=0;i<4;i++){
        const y=40+30*i;
        p.shape('rgba(185,100,45,.15)',-10,y,[93,y-41,144,y+18,265,y-6],[91,y+38,-10,y+16]);
        p.line('#f8dea2',2,-10,y,[93,y-41,144,y+18,265,y-6]);
      }
      for(let i=0;i<27;i++){
        const x=125+i*7,y=470-i*1.5;
        p.oval('#7b984f',x,y,3,7+rng()*6,.13);p.oval('#bfbd56',x-1,y-3,2,6,.15);
      }
      for(let i=0;i<10;i++)tiles(p,554+i*10,559-i*2,1,9,i%2?brick:blue);
      break;
    case 'zibo':
      for(let i=0;i<24;i++){
        const x=222+i*14,y=550-5.7*i+13*Math.sin(i*.77);
        p.line('#86674f',5,x-14,556-5.7*i+13*Math.sin((i-1)*.77),x,y);
        if(i%5===1){p.rect('#a67e53',x-6,y-10,12,12);p.rect(cream,x-7,y-10,14,2);}
      }
      houseRow(p,161,173,-.2,'north',8);break;
    case 'liuzhou':
      for(let i=0;i<21;i++){
        const x=317+i*8,y=338-10*Math.cos(i*.28);
        crown(p,x,y,3+rng()*3,'#bb6581','#f69ab3','#ffe6c7');
      }
      for(let j=0;j<8;j++)karst(p,295+j*26,596+15*Math.sin(j*5),29+rng()*20,34+rng()*47,'#639984','#a5bf84');
      break;
    case 'shantou':
      for(let i=0;i<6;i++)houseRow(p,213+i*27,118-i%3*25,-.23,'south',2);
      for(let i=0;i<4;i++){
        const x=415+i*23,y=182+i*2;
        p.line('#916f50',4,x,y-6,x-3,y+15);
        p.line(cream,1,x-1,y-6,x-4,y+15);
      }
      sail(p,477,240,.76,cream);break;
    case 'dali':
      // Narrow golden fields below the snow line.
      for(let i=0;i<29;i++){
        const x=332+i*2.6+13*Math.sin(i*.5),y=122+i*13;
        p.shape(i%3===1?'#c5bd6d':'#d5cd8c',x-30,y,x+6,y-9,x+20,y,x-27,y+7);
        p.line('#f5df9b',1.5,x-30,y,x+6,y-9);
        if(i%3===1)treePrint(p,x-13,y,4);
      }
      houseRow(p,412,350,-.11,'south',5);houseRow(p,487,136,.35,'south',4);break;
    case 'haikou':
      for(let i=0;i<42;i++){
        const x=69+rng()*444,y=373+21*Math.sin(x*.018);
        palm(p,x,y,.17+rng()*.24,rng()*.45-.15);
      }
      houseRow(p,673,339,-.33,'south',8);sail(p,160,164,.97,brick);break;
  }
}

export function paintTravelMap(ctx,cityId) {
  ctx.save();
  ctx.scale(ctx.canvas.width/960,ctx.canvas.height/640);
  const p=new Brush(ctx);
  p.city=cityId;
  if(artwork[cityId]){
    artwork[cityId].sheet(p);
    localColour(p);
  }else{
    colourSurvey(p,ctx);
    oldTown(p);
  }
  // Hairline frame, moiré-free compass and corner printer's ornaments.
  for(const inset of [10,15]) {
    p.line('rgba(125,76,38,.63)',inset===10?2:1,inset,inset,960-inset,inset,
      960-inset,640-inset,inset,640-inset,inset,inset);
  }
  for(const x of [25,935])for(const y of [25,615]){
    p.shape('#b16c43',x-9,y,x,y-9,x+9,y,x,y+9);
    p.oval(cream,x,y,3);
  }
  p.oval('rgba(75,43,33,.23)',890,75,34);
  p.oval(cream,887,71,34);p.ring(clay,1.6,887,71,30);
  for(let i=0;i<16;i++)p.at(887,71,1,b=>b.line('#b08252',i%4?1.4:2.2,0,-28,0,i%4?-24:-18),i*Math.PI/8);
  p.shape('#d3a257',864,71,887,65,910,71,887,77);
  p.shape(blue,887,36,896,72,887,101,878,72);
  p.shape(red,887,36,896,72,887,68,878,72);
  p.oval(gold,887,72,4);
  ctx.restore();
}

// Outside of the last fold. Its type and illustration are printed on the
// sheet itself, so the cover leaves the frame with the moving hinge.
export function paintCover(ctx,config,atlas,style) {
  const w=384,h=1024;
  ctx.save();ctx.scale(ctx.canvas.width/w,ctx.canvas.height/h);
  const p=new Brush(ctx),rng=randomInk(831);
  const [deep,mid,accent]=style;
  const sky=ctx.createLinearGradient(0,0,0,830);
  sky.addColorStop(0,deep);sky.addColorStop(.44,mid);sky.addColorStop(.81,'#ffd992');sky.addColorStop(1,'#fff0d1');
  p.rect('#ffe9bc',0,0,w,h);p.rect(sky,11,11,w-22,h-22);
  ctx.save();ctx.beginPath();ctx.rect(11,11,w-22,h-22);ctx.clip();
  p.oval('#ffdf9c',242,443,103);
  for(let j=0;j<7;j++){
    const y=385+j*42,x=(j%2?356:3)+rng()*63;
    p.oval('rgba(255,239,188,.84)',x,y,104,6);
    p.oval('rgba(255,239,188,.68)',x+27,y+14,135,3);
  }
  for(const [y,c,a] of [[637,mid,.45],[693,deep,.52],[744,deep,.87]]){
    ctx.globalAlpha=a;
    p.shape(c,0,y-103,53,y-51,118,y-83,201,y-4,292,y-61,345,y-47,384,y-143,384,1024,0,1024);
    ctx.globalAlpha=1;
  }
  p.rect(deep,0,744,384,280);
  for(let i=0;i<83;i++){
    const x=rng()*384,y=743+rng()*90;
    p.oval(i%3?'rgba(235,250,217,.43)':mid,x,y,6+rng()*60,1+rng()*2.8);
  }
  // A different skyline is screened behind each frontispiece.
  const city=config.title;
  if(city==='HARBIN'){
    for(let j=0;j<49;j++)p.oval(cream,32+rng()*320,286+rng()*287,1.3+rng()*2);
    for(const [x,y] of [[104,387],[274,333],[300,487]]){
      for(let j=0;j<6;j++)p.at(x,y,1,b=>b.line(white,2,0,0,0,-21,-6,-14,0,-19,6,-14),j*1.047);
    }
    for(let j=0;j<11;j++)fir(p,36+j*34,723,83+rng()*169,'#244f70','#d3e6e5');
  }else if(city==='KASHGAR'){
    p.shape('#ebac52',0,641,[138,573,214,665,384,511],384,783,0,783);
    p.shape('#d47b47',0,578,[122,571,180,717,384,601],384,783,0,783);
    p.shape('#ab5031',0,765,[107,593,155,777,384,679],384,806,0,806);
    for(const x of [44,340])for(let j=0;j<12;j++)tiles(p,x-10,312+33*j,1,20,j%2?deep:'#cd7141');
  }else if(city==='LIUZHOU'||city==='ZHANGJIAJIE'){
    for(let j=0;j<11;j++){
      const x=12+j*36;
      karst(p,x,747,92+rng()*62,122+rng()*229,deep,j%2?mid:'#94b88a');
    }
    if(city==='LIUZHOU')for(let j=0;j<12;j++)crown(p,j%2?35+rng()*22:329+rng()*30,678+rng()*55,16+rng()*19,'#9d3a5a','#df7395','#fcc6bd');
  }else if(city==='DALI'){
    for(let j=0;j<5;j++){
      const x=15+j*86,y=345+102*rng();
      p.shape(j%2?deep:blue,x-105,664,x,y,x+107,664);
      p.shape('#e8f6e9',x-51,(y+664)/2,x,y,x+39,y+(664-y)*.37,x+3,y+39,x-12,y+77,x-20,y+64);
    }
    butterfly(p,78,345,1.22,-.25,cream);butterfly(p,136,316,.69,.6,gold);
  }else if(city==='HAIKOU'||city==='GUANGZHOU'||city==='SHANTOU'){
    if(city==='SHANTOU'){
      sail(p,87,579,3.7,red);sail(p,303,565,2.93,brick);
    }else{
      palm(p,51,704,2.84,.06);palm(p,331,714,3.28,-.04);
    }
    gull(p,132,322,17,cream);gull(p,216,366,16,cream);
  }else if(city==='ZIBO'||city==='BEIJING'||city==='XI’AN'||city==='CHENGDU'){
    for(const n of [-1,1]){
      p.line(gold,2,192+148*n,318,192+148*n,419);
      lantern(p,192+n*148,427,23);
      p.line(gold,2,192+118*n,288,192+118*n,356);
      lantern(p,192+n*118,357,14);
    }
    p.line(gold,2,66,292,[192,347,318,292]);
  }else{
    for(const [x,y,r] of [[84,377,22],[146,345,13],[304,297,16],[267,322,11]])gull(p,x,y,r,cream);
    if(city==='TIANJIN'||city==='WUHAN'||city==='CHONGQING'){
      p.line(cream,4,20,651,[186,456,362,651]);p.line(deep,18,16,672,374,672);
      for(let j=0;j<=16;j++){
        const x=20+j*21.3;
        p.line(deep,3,x,670,x,556+95*((j-8)/8)**2);
      }
    }
  }
  const n=config.stops[0].asset;
  ctx.shadowColor='rgba(65,28,15,.42)';ctx.shadowBlur=10;ctx.shadowOffsetY=10;
  ctx.drawImage(atlas,n%3*512,Math.floor(n/3)*512,512,512,25,405,334,334);
  ctx.shadowBlur=ctx.shadowOffsetY=0;
  p.line('#ebc079',2,27,26,357,26,357,998,27,998,27,26);
  for(let i=0;i<2;i++){
    const y=i?939:79;
    p.line('#fbe0a0',2,68,y,168,y);p.line('#fbe0a0',2,216,y,316,y);
    p.shape('#ffe6a1',180,y,192,y-12,204,y,192,y+12);
  }
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=cream;
  ctx.font='bold '+(config.name.length>=4?66:84)+'px "Microsoft YaHei",sans-serif';
  ctx.fillText(config.name,192,178,284);
  ctx.font='bold 35px Georgia,serif';ctx.fillStyle='#ffe7a9';ctx.fillText(config.title.split('').join(' '),192,261,302);
  // Wax-coloured printer's mark, with a bowl and steam in negative space.
  p.oval(accent,192,865,43);p.ring(cream,2,192,865,36);
  p.shape(cream,167,862,217,862,[213,884,192,884],[171,884,167,862]);
  p.line(cream,4,185,886,199,886);
  for(let j=-1;j<=1;j++)p.line(cream,3,192+j*10,854,[202+j*10,849,182+j*10,844,192+j*10,837]);
  ctx.restore();
  for(let i=0;i<4800;i++){
    ctx.fillStyle=i%2?'rgba(255,248,218,.13)':'rgba(75,32,18,.09)';
    ctx.fillRect(384*rng(),1024*rng(),.8+rng()*3,.6+rng());
  }
  ctx.restore();
}

// One temporary cell, reused for all six silhouettes. Offset impressions of
// its alpha form the narrow cream paper edge, including inside arches.
export function paintTravelAtlas(ctx, cityId) {
  const size = ctx.canvas.width/3;
  const cell = document.createElement('canvas');
  cell.width = cell.height = size;
  const face = cell.getContext('2d');
  face.scale(size/160,size/160);
  const p = new Brush(face);
  artwork[cityId].cards.forEach((paint, index) => {
    const x = index%3*size, y = Math.floor(index/3)*size;
    face.clearRect(0,0,160,160);
    // Keep treetops and the outside keyline clear of adjacent cells even
    // after texture downsampling. The bottom edge sits just above the tab.
    p.at(6.4,10,.92,paint);
    // Printed ink, faint vertical paper fibres and a warm edge light.
    face.save();face.globalCompositeOperation='source-atop';
    const wash=face.createLinearGradient(16,17,100,164);
    wash.addColorStop(0,'rgba(255,239,182,.23)');wash.addColorStop(.49,'rgba(255,229,184,.01)');
    wash.addColorStop(1,'rgba(39,25,51,.19)');p.rect(wash,0,0,160,160);
    const rng=randomInk(9261+index);
    for(let j=0;j<1450;j++)p.rect(j%2?'rgba(255,255,223,.19)':'rgba(80,20,7,.13)',rng()*160,rng()*160,.3+rng(),.35+rng()*1.05);
    face.restore();
    for (let i = 0; i < 8; i++) {
      const angle = i*Math.PI/4;
      ctx.drawImage(cell,x+Math.round(8*Math.cos(angle)),y+Math.round(8*Math.sin(angle)));
    }
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = cream;
    ctx.fillRect(x,y,size,size);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(cell,x,y);
  });
  cell.width=cell.height=1;
}
