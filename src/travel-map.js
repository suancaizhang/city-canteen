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

function crown(p, x, y, r, dark = pine, mid = jade, light = leaf) {
  p.oval(dark,x,y,r,r*.76);
  p.oval(mid,x-r*.26,y-r*.36,r*.89,r*.67);
  p.oval(light,x-r*.35,y-r*.64,r*.5,r*.34,-.3);
  p.oval(dark,x+r*.67,y-r*.35,r*.41,r*.39);
}

function fir(p, x, y, h, dark = pine, light = jade) {
  p.rect(ink,x-1,y-h*.6,2,h*.6);
  for (let i = 0; i < 3; i++) {
    const radius = h*(.28-.04*i), tip = y-h*(.61+.195*i);
    p.shape(dark, x,tip, x+radius,tip+h*.48, x-radius,tip+h*.48);
    p.shape(light, x,tip, x-1,tip+h*.4, x-radius,tip+h*.48);
  }
}

function water(p, y, color = tide) {
  p.shape(color, 6,y, 154,y, 142,152, 117,156, 38,156, 16,151);
  for (let i = 0; i < 14; i++) {
    const x = 18+(i*37)%107, top = y+2+(i*7.4)%(152-y);
    p.line(i%3 ? aqua : cream,1.4, x,top, x+6+i%5*3,top);
  }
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
function quarter(p, x, y, cols, rows, angle, color, size = 1) {
  p.at(x,y,size,b => {
    for (let row = 0; row < rows; row++) {
      const top = (row-rows/2)*27;
      for (let col = 0; col < cols; col++) {
        const left = (col-cols/2)*36, seed = (col*17+row*13)%11;
        b.rect(color,left,top,31,22);
        if (seed<4) {
          // A row of houses facing an alley.
          b.rect(cream,left,top+11,31,2);
          for (let i = 0; i < 3; i++) b.rect('rgba(111,71,44,.12)',left+3+i*10,top+2,6,7);
        } else {
          b.rect('rgba(255,249,215,.53)',left+seed,top+4,12,14);
          b.rect('rgba(111,71,44,.12)',left+21,top+2,7,6+seed);
        }
        if (seed===2 || seed===9) b.rect('#bccc93',left,top,16,22);
      }
    }
  },angle);
}

function road(p, ...points) {
  p.line('#c59a72',9,...points);
  p.line('#ffefc4',6,...points);
}

function river(p, width, color, ...points) {
  p.line(cream,width+7,...points);
  p.line('#679c94',width+2,...points);
  p.line(color,width,...points);
  p.line('rgba(241,252,217,.5)',1.5,...points);
}

function bay(p, color, ...coast) {
  p.line(cream,14,...coast);
  p.line('#639a96',7,...coast);
  p.shape(color,...coast);
  p.ctx.save();
  p.ctx.clip();
  for (let i = 0; i < 480; i++) {
    const x = (i*127)%951, y = (i*53+Math.sin(i)*12)%640;
    p.line('rgba(255,255,226,.46)',1.6,x,y,[x+5,y-3,x+10,y],[x+15,y+3,x+20,y]);
  }
  p.ctx.restore();
}

function park(p, x, y, width, height, color = '#aec58c') {
  p.oval(color,x,y,width,height);
  for (let i = 0; i < 20; i++) {
    const r = Math.sqrt((i+1)/20), a = i*2.4;
    const left = x+Math.cos(a)*width*r, top = y+Math.sin(a)*height*r;
    p.oval('#78a387',left,top,5,6);
    p.oval('#cdcf85',left-1,top-2,4,5);
  }
}

function ridge(p, x, y, width, height, snowy = false) {
  p.at(x,y,1,b => {
    for (let i = 0; i < 4; i++) {
      const w = width*(1-i*.18), h = height*(1-i*.19);
      b.line('rgba(77,126,102,.34)',1.6,-w,0,[-w*.69,-h*.73,-w*.4,-h*.41],[0,-h,w*.38,-h*.4],[w*.85,-h*.45,w,0]);
    }
    b.shape('#85ab91',-20,0,-5,-23,0,-18,7,-29,23,0);
    b.shape('#64978d',-1,0,7,-29,23,0);
    if (snowy) b.shape(white,-12,-12,-5,-23,0,-18,7,-29,16,-13,8,-19,1,-11,-4,-16);
  });
}

function crossing(p, x, y, length, angle) {
  p.at(x,y,1,b => {
    b.rect('#945f46',-length/2,-5,length,10);
    b.rect(cream,-length/2,-3,length,6);
    for (let i = -length/2; i <= length/2; i += 7) b.rect('#d1a975',i,-3,1,6);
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
  p.oval('#7db9b6',363,86,45,26,-.36);
  p.oval('#b5bd83',363,85,15,10);
  park(p,759,163,47,37);
  p.oval('#80b5ad',764,164,39,15,-.25);
  for (let i = 0; i < 24; i++) crown(p,40+(i*103)%901,317+(i*41)%277,10,'#a46242','#d8854f','#eabb60');
}

function liuRiver(p) {
  p.rect('#e2e6bc',0,0,960,640);
  quarter(p,343,225,12,16,-.23,'#d7c898');
  quarter(p,655,231,10,11,.04,'#dbc499');
  quarter(p,252,454,13,7,.14,'#dab691');
  for (let i = 0; i < 32; i++) {
    const x = (i*131)%970, y = (i*71)%613;
    if (x<170 || x>724 || y>520) karst(p,x,y,58,56+i%4*9,'#92b490','#b3c795');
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
  p.oval('#78bdb0',398,562,50,27,-.14);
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
  for (let i = 0; i < 18; i++) {
    ridge(p,45+i*131%256+i*4,i*35+42,77+i%4*7,65+i%5*11,true);
    ridge(p,750+i*71%184,36*i+47,57+i%5*8,68+i%4*12);
  }
  river(p,17,'#82baba',598,539,[445,619,297,506,178,651]);
  road(p,342,-17,398,99,424,193,421,300,469,439,535,553,607,664);
  road(p,534,-10,605,155,692,304,662,423,592,536);
  quarter(p,444,420,5,5,.26,'#c9bd98',.68);
  quarter(p,421,168,4,3,-.2,'#d6b286',.63);
  quarter(p,561,581,7,4,.09,'#c6aa8d');
  for (let i = 0; i < 7; i++) {
    p.line('#9cc5bc',4,296+i*13,145+i*52,485+i*13,108+i*52);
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

export function paintTravelMap(ctx, cityId) {
  ctx.save();
  ctx.scale(ctx.canvas.width/960,ctx.canvas.height/640);
  const p = new Brush(ctx);
  artwork[cityId].sheet(p);
  for (const inset of [10,15]) {
    p.line('rgba(125,76,38,.46)',inset===10 ? 2 : 1,inset,inset,960-inset,inset,
      960-inset,640-inset,inset,640-inset,inset,inset);
  }
  p.oval(cream,887,71,31);
  p.ring(clay,1.6,887,71,28);
  p.shape(blue,887,36,896,72,887,101,878,72);
  p.shape(red,887,36,896,72,887,68,878,72);
  p.oval(gold,887,72,4);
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
}
