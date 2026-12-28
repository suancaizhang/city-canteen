// Render the original scores locally, once per active track. No media file or network request is needed.
const cities = {
  xian: [50,82,[0,7,9,7,5,2,0,-5],[0,1.5,2.5],'lute'],
  beijing: [55,96,[7,9,12,9,7,2,4,0],[0,.75,2],'lute'],
  shanghai: [53,90,[4,7,11,9,7,4,2,0],[.5,1.65,3],'keys'],
  guangzhou: [57,98,[2,4,7,12,9,7,4,2],[0,1,2.65],'bell'],
  chengdu: [52,78,[0,4,2,7,4,2,0,-3],[0,1.65,3],'flute'],
  chongqing: [50,106,[0,3,5,7,10,7,5,3],[0,.75,2.5],'keys'],
  wuhan: [55,86,[7,4,2,0,2,4,9,7],[0,1.5,3],'flute'],
  changsha: [55,100,[0,4,7,9,7,4,2,0],[0,.75,2.5],'lute'],
  zhangjiajie: [50,78,[0,7,5,9,7,2,5,0],[0,1.5,3],'flute'],
  hangzhou: [57,80,[4,7,9,12,9,7,4,2],[.5,1.5,3],'bell'],
  tianjin: [55,104,[2,7,4,9,7,12,2,0],[0,.8,2.25],'lute'],
  harbin: [53,88,[0,4,9,7,11,4,2,-1],[0,1.5,2.8],'keys'],
  kashgar: [50,108,[0,1,5,7,3,1,8,7],[0,.75,2.75],'lute'],
  zibo: [52,112,[4,2,7,9,2,12,7,0],[.25,1,2.5],'keys'],
  liuzhou: [55,82,[9,4,7,0,2,7,4,12],[0,1.75,2.75],'flute'],
  shantou: [57,94,[0,7,2,4,9,4,12,7],[0,1.25,2],'lute'],
  dali: [52,76,[7,9,4,2,0,7,12,9],[.5,1.75,3.25],'flute'],
  haikou: [55,96,[4,9,7,2,12,4,0,7],[0,1.5,2.25],'bell']
};
const kitchenDuration = 64 * 60 / 84;
const OutputContext = window.AudioContext || window.webkitAudioContext;
const RenderContext = window.OfflineAudioContext || window.webkitOfflineAudioContext;
let output;

export function prepareMusic() {
  if (!OutputContext || !RenderContext) return Promise.reject(Error('Audio unavailable'));
  try {
    if (!output) output = new OutputContext();
    return output.state === 'running' ? Promise.resolve() : output.resume();
  } catch (error) {
    return Promise.reject(error);
  }
}

function kitchenScore(note) {
  const chords = [[50,57,62,66,71],[47,57,62,66,69],[43,55,59,62,69],[45,55,61,64,69]];
  const phrases = [
    [[0,69,.8],[1.5,72,.45],[2,76,1.35]],
    [[.55,73,.55],[1.55,71,.5],[2.55,69,1.15]],
    [[0,67,1.3],[1.55,69,.6],[2.55,71,.9]],
    [[.55,69,.8],[2,64,1.35]]
  ];
  for (let bar=0; bar<16; bar++) {
    const start=bar*4, chord=chords[bar%4];
    note(start,1.25,chord[0],'bass',.32);
    note(start+2.55,.86,chord[0]+7,'bass',.21);
    for (const offset of [.55,2.05]) {
      chord.slice(1).forEach((pitch,i)=>note(start+offset+i*.034,1.32,pitch,'lute',.088));
    }
    if (bar!==3 && bar!==8 && bar!==14) {
      for (const [offset,pitch,length] of phrases[bar%4]) {
        note(start+offset,length,pitch+(bar>=8 && bar%4===0?2:0),'lute',.19);
      }
    }
    if(bar%4===2)note(start+3,.7,81,'bell',.055);
    for (const offset of [1,3,3.56]) note(start+offset,.12,76,'brush',offset>3?.025:.045);
  }
}

function mapScore(city,note) {
  const [root,tempo,motif,accents,voice]=cities[city];
  const beat=60/tempo;
  for (let bar=0; bar<Math.floor(52/beat/4); bar++) {
    const start=bar*4, lower=root+[0,-5,-3,-5][bar%4];
    note(start,2,lower-12,'bass',.34);
    note(start+2,1.4,lower-5,'bass',.19);
    if (['xian','chongqing','beijing','zibo','kashgar'].includes(city)) {
      note(start,.6,root,'drum',.30);
      note(start+2.5,.5,root,'drum',.16);
    }
    accents.forEach((offset,i)=>{
      note(start+offset,1.28,root+12+motif[(bar*3+i)%motif.length],voice,.32);
      if (bar>1) note(start+offset+.33,.7,lower+7,'lute',.1);
    });
  }
  note(52/beat,2.6,root+12,voice,.3);
  note(52/beat,2.8,root,'bass',.27);
}

function renderScore(id,duration) {
  const beat=60/(id==='kitchen'?84:cities[id][1]);
  const ctx=new RenderContext(1,Math.round(duration*22050),22050);
  const harmonics={bass:[1,.16,.08],lute:[1,.50,.25],keys:[1,.28,.14],bell:[1,.04,.38,.12],flute:[1,.15],drum:[1],brush:[.12,.25,.4,.25]};
  const waves={};
  for (const voice of Object.keys(harmonics)) {
    const partials=new Float32Array([0,...harmonics[voice]]);
    waves[voice]=ctx.createPeriodicWave(new Float32Array(partials.length),partials);
  }
  const master=ctx.createGain();
  master.gain.value=id==='kitchen'?.32:.42;
  master.connect(ctx.destination);
  function note(position,beats,pitch,voice,level) {
    const start=position*beat, end=Math.min(duration,start+beats*beat);
    const attack=Math.min(voice==='flute'?.06:.007,(end-start)/3);
    const tail=Math.max(start+attack,end-.06);
    const oscillator=ctx.createOscillator(), envelope=ctx.createGain();
    oscillator.setPeriodicWave(waves[voice]);
    oscillator.frequency.value=440*Math.pow(2,(pitch-69)/12);
    if (voice==='drum') {
      oscillator.frequency.setValueAtTime(132,start);
      oscillator.frequency.exponentialRampToValueAtTime(59,end);
    }
    const decay=voice==='drum'?12:voice==='lute'?3:2;
    envelope.gain.setValueAtTime(0,start);
    envelope.gain.linearRampToValueAtTime(level,start+attack);
    envelope.gain.exponentialRampToValueAtTime(Math.max(.0001,level*Math.exp(-decay*(tail-start))),tail);
    envelope.gain.linearRampToValueAtTime(0,end);
    oscillator.connect(envelope);envelope.connect(master);
    oscillator.start(start);oscillator.stop(end);
  }
  if(id==='kitchen') kitchenScore(note);
  else mapScore(id,note);
  return ctx.startRendering();
}

export function createScoreTrack(id) {
  const loop=id==='kitchen', duration=loop?kitchenDuration:55;
  let rendering=null, buffer=null, source=null, offset=0, origin=0, generation=0;
  function position(){
    if (!source) return offset;
    const elapsed=Math.max(0,output.currentTime-origin);
    return loop?elapsed%duration:Math.min(elapsed,duration);
  }
  function silence(){
    if (!source) return;
    offset=position();
    source.onended=null;
    source.stop();source.disconnect();source=null;
  }
  function start(seconds){
    offset=seconds;
    source=output.createBufferSource();
    source.buffer=buffer;source.loop=loop;
    source.connect(output.destination);
    origin=output.currentTime-offset;
    source.onended=()=>{source.disconnect();source=null;offset=duration;};
    source.start(0,offset);
  }
  return {
    available:!!(OutputContext && RenderContext),
    get paused(){return !source || output.state!=='running';},
    get currentTime(){return position();},
    set currentTime(value){
      const running=!!source;
      silence();offset=Math.max(0,Math.min(value,duration));
      if (running) start(offset);
    },
    async play(getPosition){
      const attempt=++generation;
      // Resume synchronously from the tap, before the first asynchronous render.
      await prepareMusic();
      if(attempt!==generation) return;
      if(!rendering) rendering=renderScore(id,duration).catch(error=>{rendering=null;throw error;});
      const rendered=await rendering;
      if(attempt!==generation) return;
      buffer=rendered;
      silence();start(getPosition?getPosition():offset);
    },
    pause(){generation++;silence();},
    dispose(){generation++;silence();buffer=null;rendering=null;},
    inspect(){return {id,duration,time:position(),playing:!!source && output.state==='running'};}
  };
}
