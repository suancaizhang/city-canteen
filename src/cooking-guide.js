import {actionTargets, corners, edges} from './shared/specialty-gestures.js';

// Keep the marks finger-sized in CSS pixels, even when the scene is rotated
// or the renderer lowers its resolution. The overlay never receives input.
export function createCookingGuide(viewport) {
  const namespace = 'http://www.w3.org/2000/svg';
  const overlay = document.createElementNS(namespace, 'svg');
  overlay.id = 'cooking-guide';
  overlay.setAttribute('aria-hidden', 'true');
  viewport.appendChild(overlay);
  let previous;
  const labelWidths = new Map();
  function tagHalfWidth(name) {
    if (labelWidths.has(name)) return labelWidths.get(name);
    const probe = element('text', {class:'cup-name', visibility:'hidden'});
    probe.textContent = name;
    const measured = typeof probe.getComputedTextLength === 'function' ? probe.getComputedTextLength() : 0;
    overlay.removeChild(probe);
    // CJK glyphs can be twice as wide as Latin letters. Cache each actual
    // label so orbiting does not synchronously remeasure the SVG each frame.
    const half = Math.max(18, Math.ceil((measured || name.length * 13) / 2) + 6);
    if (measured > 0) labelWidths.set(name, half);
    return half;
  }
  function element(type, attrs) {
    const shape = document.createElementNS(namespace, type);
    for (const key of Object.keys(attrs)) shape.setAttribute(key, attrs[key]);
    overlay.appendChild(shape);
    return shape;
  }
  function dot([cx, cy]) {
    element('circle', {cx, cy, r: 12, class: 'touch-halo'});
    element('circle', {cx, cy, r: 7.5, class: 'touch-mark'});
    element('circle', {cx, cy, r: 2.5, class: 'touch-center'});
  }
  function arrow(points, showDot = true, arc = false) {
    const [x, y] = points[points.length - 1];
    const [a, b] = points[points.length - 2];
    const bow=arc?Math.min(40,Math.hypot(x-a,y-b)*.223):0;
    const angle = Math.atan2(y - b + bow*2, x - a);
    const wing = rotation => [x - Math.cos(angle + rotation)*8, y - Math.sin(angle + rotation)*8];
    const shaft = arc?'M'+a+','+b+' Q'+(a+x)/2+','+((b+y)/2-bow)+' '+x+','+y:'M'+points.join(' L');
    const head = 'M'+wing(.66)+' L'+x+','+y+' L'+wing(-.66);
    for(const style of ['stroke-edge','stroke-ink']){
      element('path', {d:shaft, class:style+' trail'});
      element('path', {d:head, class:style+' arrow-tip'});
    }
    if (showDot) dot(points[0]);
  }
  return function render(stage, food, project, ready, changedView = false, names = null, ingredientX, active, surface = .77) {
    const {kind, count, lastSide} = stage;
    const key = [kind, count, lastSide, ready, food.wrap, food.corners, food.folds, names, active].join(':');
    if (key === previous && !changedView) return;
    previous = key;
    overlay.textContent = '';
    if (names) {
      const width = viewport.clientWidth, height = viewport.clientHeight;
      const labels = names.map((name,i) => {
        const [x,top] = project(ingredientX(i), .39, -1.915);
        const y=Math.max(13,top-13);
        return {i,name,x,y,top,half:tagHalfWidth(name)};
      });
      // Keep all three names legible on a short phone. First lay them out
      // about the middle bowl, then bring the outside edges into the frame.
      // On a steep diagonal, the staggered heights already avoid collisions.
      const visible=labels.filter(p=>p.x>0&&p.x<width&&p.y+10<height&&p.half*2+4<width);
      const line=visible.slice().sort((a,b)=>a.x-b.x);
      const total=line.reduce((sum,p)=>sum+2*p.half+3,0);
      const single=total<width-1&&line.every(p=>Math.abs(p.y-labels[1].y)<22);
      const placed=[];
      if(single){
        let cursor=2;
        for(let i=0;i<line.length;i++){
          const label=line[i];
          const neighbor=line[i+1];
          const ideal=neighbor&&i===0?Math.min(label.x,neighbor.x-neighbor.half-3-label.half):label.x;
          label.cx=Math.max(ideal,cursor+label.half);
          cursor=label.cx+label.half+3;
        }
        cursor=width-2;
        for(let i=line.length-1;i>=0;i--){
          const label=line[i];
          label.cx=Math.min(label.cx,cursor-label.half);
          cursor=label.cx-label.half-3;
        }
      }
      for(const label of visible){
        const {name,x,y,half,i,top}=label;
        const cx=single?label.cx:Math.max(half+2,Math.min(width-half-2,x));
        for(const cy of [y,y-24,y+24]){
          if(cy<12||cy>height-12||placed.some(p=>Math.abs(p.y-cy)<22&&Math.abs(p.x-cx)<p.half+half+2))continue;
          if(Math.abs(cx-x)>9||Math.abs(cy-y)>12){
            const tip=Math.max(3,Math.min(height-3,top+6));
            element('line',{x1:cx,y1:cy,x2:x,y2:tip,class:'cup-stem'});
            element('circle',{cx:x,cy:tip,r:2.25,class:'cup-pin'});
          }
          element('rect',{x:cx-half,y:cy-10,width:half*2,height:20,rx:6,class:i===active?'cup-paper in-use':'cup-paper'});
          element('text',{x:cx,y:cy+4,'text-anchor':'middle',class:'cup-name'}).textContent=name;
          placed.push({x:cx,y:cy,half});
          break;
        }
      }
      return;
    }
    if (ready || (!actionTargets[kind] && !['fill','serve','roll','stir','fold'].includes(kind))) return;
    const at = (x, z, h = surface) => project(x, h, .65 + z + (kind==='squeeze'?count*.26:0));
    if (kind === 'fold') {
      // Project the six actual hit points. Use the same height as the input
      // ray, both on the pastry and on the raised tops of the tofu.
      window.KitchenCore.spots.forEach(([x,z],i)=>{
        if(food.folds.includes(i))return;
        const [cx,cy]=at((x-180)*1.03/100,(z-145)*1.03/65);
        element('circle',{cx,cy,r:8,class:'fold-base'});
        element('circle',{cx,cy,r:8,class:'fold-dot'});
        element('circle',{cx,cy,r:2.1,class:'fold-core'});
      });
    } else if (kind === 'wrap' || kind === 'corners' || kind === 'squeeze') {
      // One arrow means one finger. Both edges and all four corners still
      // work in either order, even if the player chooses a different one.
      const targets = kind === 'wrap' ? edges : kind === 'corners' ? corners : [[-.8,0],[.8,0]];
      if(kind==='corners'){
        targets.forEach(([x,z],i)=>{ if(!food.corners.includes(i)) dot(at(x,z)); });
      }else{
        const [x,z]=kind==='wrap'?targets.find((_,i)=>!food.wrap.includes(i)):targets[count%2];
        arrow([at(x,z), at(x*.12,z*.12)]);
      }
    } else if (kind === 'drizzle' || kind === 'stir') {
      const points = Array.from({length: 40}, (_, i) => {
        const a = .69 + i * (2 * Math.PI - .15) / 39;
        return at(.785 * Math.cos(a), .785 * Math.sin(a));
      });
      arrow(points);
    } else if (kind === 'fill') {
      arrow([at(-3,.85,.37), at(-.49,.03,.72)],true,true);
    } else if (kind === 'serve') {
      arrow([at(.785,.22,.77), at(2.74,.41,.22)],false,true);
    } else if (kind === 'egg' || kind === 'ice') dot(at(0,0));
    else if (kind === 'pound') dot(at(count % 2 ? .55 : -.55,0));
    else {
      const horizontal = ['glaze','pull','lay','roll'].includes(kind);
      const sign = ['flip','skewer','toss'].includes(kind) || lastSide === 1 ? -1 : 1;
      const step = .8 * sign;
      arrow(horizontal ? [at(-step,0),at(step,0)] : [at(0,-step),at(0,step)]);
    }
  };
}


// Keep the cue away from the finger. It is tied to the active pointer,
// never to a timer, and vanishes on cancel, release or camera takeover.
export function createReleaseCue(viewport) {
  const cue=document.createElement('span');
  cue.className='release-cue';
  cue.setAttribute('aria-hidden','true');
  viewport.appendChild(cue);
  return function show(event,canRelease,caption) {
    if(!canRelease){cue.hidden=true;return;}
    const rect=viewport.getBoundingClientRect();
    const x=Math.max(54,Math.min(rect.width-54,event.clientX-rect.left));
    const y=event.clientY-rect.top;
    if(cue.textContent!==caption)cue.textContent=caption;
    cue.hidden=false;
    cue.style.left=x+'px';
    cue.style.top=Math.max(7,Math.min(rect.height-39,y>85?y-76:y+45))+'px';
  };
}
