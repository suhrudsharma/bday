import React, { useEffect, useRef } from 'react';

const TAU = Math.PI * 2;
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t));
const add = (a, b) => a.map((v, i) => v + b[i]);
const mul = (a, n) => a.map(v => v * n);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const norm = a => mul(a, 1 / (Math.hypot(...a) || 1));
const dot = (a,b) => a.reduce((s,v,i)=>s+v*b[i],0);
const direction = (p,a) => [Math.sin(p)*Math.sin(a), Math.cos(p), Math.sin(p)*Math.cos(a)];
function frame(axis, spin) {
  const a = norm(cross(Math.abs(axis[1])>.9 ? [0,0,1] : [0,1,0], axis));
  const b = cross(a, axis);
  return [add(mul(a,Math.cos(spin)),mul(b,Math.sin(spin))), axis,
    add(mul(b,Math.cos(spin)),mul(a,-Math.sin(spin)))];
}
const place = (p, f) => add(add(mul(f[0],p[0]),mul(f[1],p[1])),mul(f[2],p[2]));

// Sample curved surfaces into colored points, following the supplied Python scene.
function makeBouquet() {
  let seed = 42;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const pts = [];
  const push = (p,n,c,kind=0) => pts.push({p,n:norm(n),c,kind});
  const origin = [0,-.45,0];
  const lilyAxes = [];
  for (const [count, polar, turn] of [[3,27,.52],[6,70,0]]) {
    for(let k=0;k<count;k++) lilyAxes.push(direction((polar+(rand()-.5)*5)*Math.PI/180, TAU*k/count+turn));
  }
  function buildLily(axis, size=1) {
    const f = frame(axis, rand()*TAU), base = add(origin,mul(axis,1.8));
    const onLily = p => add(base,place(mul(p,size),f));
    for(let k=0;k<6;k++) {
      const phi=TAU*k/6, width=k%2 ? .25 : .36, spots=Array.from({length:12},()=>[.18+rand()*.53,(rand()-.5)*1.4]);
      // Integrate the petal's bend from its throat to its curled tip.
      let r=.05,h=0;
      for(let row=0;row<=48;row++) {
        const s=row/48, theta=(22+136*s*s)*Math.PI/180;
        r+=Math.sin(theta)*1.22/48; h+=Math.cos(theta)*1.22/48;
        const shape=Math.pow(Math.max(.001,Math.sin(Math.PI*Math.pow(.07+.93*s,.95))),.8);
        for(let col=0;col<=18;col++) {
          const v=col/9-1, across=v*shape*width;
          const lift=(.17*v*v-.055*Math.exp(-Math.pow(v/.16,2)))*shape + .05*Math.sin(17*s+k)*Math.pow(Math.abs(v),2.5)*shape;
          const radial=r-lift*Math.cos(theta), height=h+lift*Math.sin(theta);
          const local=[radial*Math.cos(phi)-across*Math.sin(phi),height,radial*Math.sin(phi)+across*Math.cos(phi)];
          const side=-.8*v-.35*Math.sign(v)*Math.exp(-Math.pow((Math.abs(v)-.12)/.14,2));
          const n=[-Math.cos(theta)*Math.cos(phi)-side*Math.sin(phi),Math.sin(theta),-Math.cos(theta)*Math.sin(phi)+side*Math.cos(phi)];
          let c=mix([255,228,236],[244,95,158],smooth((.84-Math.abs(v))/.48)*(.3+.7*(1-s)));
          c=mix(c,[199,22,94],.78*Math.exp(-Math.pow(v/(.46-.22*s),2))*(1-s));
          c=mix(c,[199,22,94],.16*Math.pow(.5+.5*Math.cos(v*30*(1-.15*s)),4));
          for(const [ss,vv] of spots) if(Math.hypot((s-ss)*2.7,(v-vv)*.7)<.048) c=[126,12,58];
          if(s<.16) c=mix(c,[192,213,91],(.16-s)*4);
          push(onLily(local),place(n,f),c,0);
        }
      }
    }
    // Filaments and pollen.
    for(let k=0;k<7;k++) {
      const a=TAU*k/6, reach=k===6?.9:.72;
      for(let j=0;j<28;j++) {
        const s=j/27, p=[Math.cos(a)*.42*s*s,reach*s,Math.sin(a)*.42*s*s];
        push(onLily(p),axis,[220,222,160],1);
        if(j>24) for(let q=0;q<5;q++) {
          const t=TAU*q/5;
          push(onLily(add(p,[.035*Math.cos(t),0,.035*Math.sin(t)])),place([Math.cos(t),.4,Math.sin(t)],f),[177,72,24],1);
        }
      }
    }
  }
  for(const axis of lilyAxes) buildLily(axis);
  // Place two smaller lilies of the same variety in the front-facing gaps.
  const savedSeed=seed;
  buildLily(direction(47*Math.PI/180,-.42),.80);
  buildLily(direction(76*Math.PI/180,-.46),.78);
  seed=savedSeed;
  // Retain the original arrangement of roses behind the lilies.
  for(let k=0;k<38;k++) {
    const axis=direction(Math.acos(1-1.38*(k+.5)/38),k*2.39996);
    if(lilyAxes.some(a=>dot(a,axis)>.92)) continue;
    const f=frame(axis,rand()*TAU), base=add(origin,mul(axis,1.6));
    for(let pet=0;pet<17;pet++) {
      const q=pet/16, a=pet*2.39996, lean=(3+62*Math.pow(q,1.15))*Math.PI/180;
      for(let j=0;j<14;j++) for(let m=0;m<12;m++) {
        const s=j/13,v=m/5.5-1, ang=a+v*(1.35-.5*q);
        const r=.035+.11*q+.43*s*Math.sin(lean)*(.95-.18*v*v);
        const h=.43*s*Math.cos(lean)*(1-.18*v*v)+.06*(1-q);
        push(add(base,place([r*Math.cos(ang),h,r*Math.sin(ang)],f)),
          place([Math.cos(ang)*.7,.7,Math.sin(ang)*.7],f),mix([130,36,56],[248,164,157],s*.8+q*.2),2);
      }
    }
  }
  // Folded paper shells, with angular creases and fine grain.
  const heights=[-5.15,-4.42,-4.1,-2.1,-.8,.02,.52], radii=[.95,.42,.36,1.34,2.16,2.76,3.18];
  const knots=[0,.1,.16,.5,.78,1,1.2];
  const interp=(v,x)=>{let i=0;while(i<5&&x>knots[i+1])i++;const t=clamp((x-knots[i])/(knots[i+1]-knots[i]));return v[i]+(v[i+1]-v[i])*t;};
  for(let layer=0;layer<2;layer++) for(let j=0;j<100;j++) for(let k=0;k<260;k++) {
    const s=j/99,a=TAU*k/260,corners=layer?6:5;
    const wedge=Math.abs(((a/TAU*corners+layer*.55)%1)*2-1);
    const q=s*(.84+(.25-.05*layer)*Math.pow(wedge,1.2));
    const fold=Math.sin(a*corners*3+1.4*layer)+.5*Math.sin(a*corners*5+2);
    const r=interp(radii,q)*(1+.04*fold*smooth(q/.35))+layer*.09*s;
    const y=interp(heights,q)-layer*.10*s;
    const c=mix([132,94,72],[237,204,171],.62+.10*fold+.22*s+(rand()-.5)*.13);
    push([r*Math.sin(a),y,r*Math.cos(a)],[Math.sin(a),-.38,Math.cos(a)],c,3);
  }
  for(let j=0;j<12;j++) for(let k=0;k<120;k++) {
    const a=TAU*k/120,r=.46+.025*Math.cos(j/11*5);
    push([r*Math.sin(a),-4.38+j*.03,r*Math.cos(a)],[Math.sin(a),0,Math.cos(a)],[232,139,168],4);
  }
  // A folded satin bow. Its surfaces face the viewer and curl back into the knot.
  const bowTurn=-.40, bc=Math.cos(bowTurn), bs=Math.sin(bowTurn);
  const bowRotate=p=>[p[0]*bc+p[2]*bs,p[1],-p[0]*bs+p[2]*bc];
  const cubic=(p,t)=>[0,1,2].map(i=>(1-t)**3*p[0][i]+3*(1-t)**2*t*p[1][i]+3*(1-t)*t*t*p[2][i]+t**3*p[3][i]);
  function fabric(path,width,tail=false) {
    for(let j=0;j<=160;j++) {
      const t=j/160, center=cubic(path,t);
      const before=cubic(path,Math.max(0,t-.001)), after=cubic(path,Math.min(1,t+.001));
      const tangent=norm(after.map((v,i)=>v-before[i]));
      const across=norm([-tangent[1],tangent[0],0]);
      const twist=.65*Math.sin(t*TAU);
      const side=norm(add(mul(across,Math.cos(twist)),[0,0,Math.sin(twist)]));
      const normal=norm(cross(tangent,side));
      const breadth=width*(.56+.44*Math.sin(Math.PI*t)**.6);
      for(let k=0;k<=16;k++) {
        const v=k/8-1;
        // A shallow crease and a V-cut at the loose ends give the silk thickness.
        const notch=tail ? .09*Math.max(0,1-Math.abs(v))*smooth((t-.9)/.1) : 0;
        const p=add(add(center,mul(side,v*breadth)),mul(normal,.025*(1-v*v)));
        p[1]+=notch;
        const color=mix([164,66,101],[255,192,208],.56+.22*Math.cos(v*Math.PI)+.12*Math.sin(t*TAU));
        push(bowRotate(p),bowRotate(normal),color,4);
      }
    }
  }
  for(const sign of [-1,1]) {
    fabric([[0,-4.2,.59],[sign*.95,-3.52,.84],[sign*1.38,-4.42,.72],[0,-4.2,.61]],.115);
    fabric([[sign*.04,-4.23,.62],[sign*.15,-4.5,.78],[sign*.42,-4.95,.69],[sign*.61,-5.32,.56]],.11,true);
  }
  for(let j=0;j<=24;j++) for(let k=0;k<48;k++) {
    const a=TAU*k/48, p=Math.PI*j/24;
    const n=[Math.sin(p)*Math.cos(a),Math.cos(p),Math.sin(p)*Math.sin(a)];
    const v=add([0,-4.2,.64],[n[0]*.14,n[1]*.17,n[2]*.11]);
    push(bowRotate(v),bowRotate(n),[233,139,166],4);
  }
  for(let k=0;k<8500;k++) {
    const a=rand()*TAU,y=-.35+rand()*1.35,r=Math.sqrt(Math.max(0,1-y*y));
    const n=[r*Math.sin(a),y,r*Math.cos(a)];
    if(!lilyAxes.some(v=>dot(v,n)>.96)) push(add(origin,mul(n,1.55)),n,mix([22,48,27],[88,126,67],rand()*.55),5);
  }
  return pts;
}

let cachedPoints;
function packPoints(points) {
  const data = new Float32Array(points.length * 10);
  points.forEach(({p,n,c,kind}, i) => data.set([...p,...n,...c,kind], i*10));
  return data;
}
let surface;
function drawBouquet(ctx,w,h,points,t,reveal) {
  if (!w || !h) return;
  ctx.clearRect(0,0,w,h);
  // Render the shaded points at pixel resolution, with overlapping round splats.
  // A depth buffer keeps petals and wrapping correctly ordered during rotation.
  const quality=Math.min(Math.max(devicePixelRatio||1,1.5),2);
  const sw=Math.ceil(w*quality), sh=Math.ceil(h*quality);
  if(!surface || surface.canvas.width!==sw || surface.canvas.height!==sh) {
    const canvas=document.createElement('canvas');canvas.width=sw;canvas.height=sh;
    const context=canvas.getContext('2d');
    surface={canvas,context,image:context.createImageData(sw,sh),depth:new Float32Array(sw*sh)};
  }
  const {image,depth,context,canvas}=surface, pixels=image.data;
  if(surface.ready) {
    ctx.drawImage(canvas,0,Math.sin(t*1.15)*h*.008,w,h);
    drawFly(ctx,w,h,t);
    return;
  }
  depth.fill(-Infinity);pixels.fill(0);
  const turn=.40, c=Math.cos(turn),s=Math.sin(turn);
  const tilt=.30, ct=Math.cos(tilt),st=Math.sin(tilt);
  // Fit the projected bouquet itself to the center of its stage.
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  for(let k=0;k<points.length;k+=10) {
    const x=points[k],y=points[k+1],z=points[k+2];
    const xx=x*c+z*s, zz=-x*s+z*c, yy=y*ct-zz*st, z2=y*st+zz*ct;
    const perspective=17/(17-z2), a=xx*perspective, b=-yy*perspective;
    if(!Number.isFinite(a+b)) continue;
    minX=Math.min(minX,a);maxX=Math.max(maxX,a);
    minY=Math.min(minY,b);maxY=Math.max(maxY,b);
  }
  const scale=Math.min(w/(maxX-minX+1.4),h/(maxY-minY+.7));
  const centerX=(minX+maxX)/2, centerY=(minY+maxY)/2;
  for(let k=0;k<points.length;k+=10) {
    const x=points[k],y=points[k+1],z=points[k+2];
    const xx=x*c+z*s, zz=-x*s+z*c;
    const yy=y*ct-zz*st, z2=y*st+zz*ct;
    const perspective=17/(17-z2);
    const px=(w/2+(xx*perspective-centerX)*scale)*quality;
    const py=(h/2+(-yy*perspective-centerY)*scale)*quality;
    if(px<0||px>=sw||py<0||py>=sh) continue;
    const nx=points[k+3],ny=points[k+4],nz=points[k+5];
    const ax=nx*c+nz*s, az=-nx*s+nz*c;
    const ay=ny*ct-az*st, vz=ny*st+az*ct;
    const sign=vz<0?-1:1;
    const diffuse=Math.max(0,((-ax*.5+ay*.68+vz*.54)*sign+.35)/1.35);
    const shine=Math.pow(Math.max(0,(-ax*.25+ay*.34+vz*.91)*sign),points[k+9]===4?14:22);
    const shade=.53+.57*diffuse+.12*(1-Math.abs(vz))**2;
    const gloss=shine*(points[k+9]===4?48:15);
    const red=points[k+6]*shade+gloss;
    const green=points[k+7]*shade+gloss;
    const blue=points[k+8]*shade+gloss;
    const kind=points[k+9];
    const radius=Math.max(1.15,scale*quality*perspective*(kind===1?.018:kind===5?.05:.038));
    const x0=Math.max(0,Math.floor(px-radius)),x1=Math.min(sw-1,Math.ceil(px+radius));
    const y0=Math.max(0,Math.floor(py-radius)),y1=Math.min(sh-1,Math.ceil(py+radius));
    const rr=radius*radius;
    for(let iy=y0;iy<=y1;iy++) for(let ix=x0;ix<=x1;ix++) {
      const d=(ix+.5-px)**2+(iy+.5-py)**2;
      if(d>rr) continue;
      const i=iy*sw+ix, z=z2+.008*Math.sqrt(1-d/rr);
      if(z<depth[i]) continue;
      depth[i]=z;
      const j=i*4;
      pixels[j]=red;pixels[j+1]=green;pixels[j+2]=blue;pixels[j+3]=255;
    }
  }
  context.putImageData(image,0,0);
  surface.ready=true;
  ctx.drawImage(canvas,0,Math.sin(t*1.15)*h*.008,w,h);
  drawFly(ctx,w,h,t);
}
function drawFly(ctx,w,h,t) {
  const x=w*(.77+.07*Math.sin(t*.85)),y=h*(.20+.06*Math.sin(t*1.17));
  const size=Math.max(27,Math.min(54,w*.075)), flap=.30+.70*Math.abs(Math.sin(t*10));
  ctx.save();ctx.translate(x,y);ctx.rotate(.36*Math.cos(t*.85));ctx.scale(size/44,size/44);
  for(const sign of [-1,1]) {
    ctx.save();ctx.scale(sign*flap,1);
    const sheen=ctx.createLinearGradient(2,8,32,-28);
    sheen.addColorStop(0,'#294278');sheen.addColorStop(.35,'#4898d2');
    sheen.addColorStop(.64,'#a5e5ff');sheen.addColorStop(1,'#405a9d');
    ctx.fillStyle=sheen;ctx.strokeStyle='#25304e';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.moveTo(1,2);
    ctx.bezierCurveTo(5,-13,22,-30,35,-31);
    ctx.bezierCurveTo(39,-23,30,-9,17,1);
    ctx.bezierCurveTo(29,1,30,10,23,17);
    ctx.bezierCurveTo(14,25,5,16,1,5);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle='rgba(32,58,105,.75)';ctx.lineWidth=.7;
    for(const [ex,ey] of [[32,-27],[30,-20],[24,-12],[19,-5],[23,7],[20,14],[13,17]]) {
      ctx.beginPath();ctx.moveTo(2,3);ctx.quadraticCurveTo(ex*.65,ey*.35,ex,ey);ctx.stroke();
    }
    ctx.fillStyle='#d6f2ff';
    for(const [sx,sy] of [[33,-26],[32,-22],[30,-17],[26,-12],[23,-8],[25,7],[22,12],[17,16]]) {
      ctx.beginPath();ctx.ellipse(sx,sy,1.15,.65,-.6,0,TAU);ctx.fill();
    }
    ctx.restore();
  }
  ctx.fillStyle='#302e46';ctx.beginPath();ctx.ellipse(0,4,2.2,10,0,0,TAU);ctx.fill();
  ctx.strokeStyle='#a4accb';ctx.lineWidth=.7;
  ctx.beginPath();ctx.moveTo(-1,-4);ctx.quadraticCurveTo(-3,-10,-7,-12);
  ctx.moveTo(1,-4);ctx.quadraticCurveTo(3,-10,7,-12);ctx.stroke();ctx.restore();
}

function hash(x,y) { const v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v); }
function noise(x,y) {
  const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b);
  return (hash(a,b)*(1-u)+hash(a+1,b)*u)*(1-v)+(hash(a,b+1)*(1-u)+hash(a+1,b+1)*u)*v;
}
function galaxyTexture() {
  const c=document.createElement('canvas');c.width=420;c.height=420;
  const ctx=c.getContext('2d'),img=ctx.createImageData(420,420);
  for(let y=0;y<420;y++) for(let x=0;x<420;x++) {
    const u=x/420,v=y/420;
    let n=0,amp=.52,f=3;
    for(let k=0;k<6;k++){n+=amp*noise(u*f+12,v*f+8);f*=2; amp*=.51;}
    const band=Math.exp(-Math.pow((v-.53+.32*(u-.5)+.09*Math.sin(u*7))/.24,2));
    const cloud=Math.pow(clamp((n-.24)*1.65),2)*band;
    const i=(y*420+x)*4;
    const dust=(hash(x+31,y+17)-.5)*cloud*9;
    img.data[i]=3+cloud*58+dust;img.data[i+1]=3+cloud*38+dust;img.data[i+2]=8+cloud*83+dust;img.data[i+3]=255;
  }
  ctx.putImageData(img,0,0);return c;
}
export function Galaxy({ revealed }) {
  const ref=useRef(null);
  useEffect(()=>{
    const canvas=ref.current,ctx=canvas.getContext('2d'),texture=galaxyTexture();
    const stars=Array.from({length:650},(_,i)=>({x:hash(i,1),y:hash(i,2),z:hash(i,3),phase:hash(i,4)*TAU}));
    const petals=Array.from({length:19},(_,i)=>({x:hash(i,8),phase:hash(i,9),z:hash(i,10)}));
    let id=0,w=0,h=0,mouse=0,shift=0;
    const resize=()=>{w=canvas.clientWidth;h=canvas.clientHeight;const d=Math.min(devicePixelRatio||1,1.5);canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);};
    const move=e=>{mouse=(e.clientX/Math.max(1,innerWidth)-.5)*14;};
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const render=(ms)=>{
      const t=reduce?0:ms/1000;shift+=(mouse-shift)*.04;
      ctx.fillStyle='#030308';ctx.fillRect(0,0,w,h);
      ctx.drawImage(texture,-24+shift*.3,-24,w+48,h+48);
      if(revealed){ctx.fillStyle='rgba(135,78,43,.09)';ctx.fillRect(0,0,w,h);}
      for(const p of stars) {
        const x=p.x*w+shift*p.z,y=p.y*h,alpha=(.20+.60*p.z)*(.78+.22*Math.sin(t*(.6+p.z)+p.phase));
        ctx.fillStyle=`rgba(216,207,237,${alpha})`;
        const r=.35+p.z*p.z*1.05;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
        if(p.z>.975){ctx.fillStyle=`rgba(179,156,235,${alpha*.12})`;ctx.beginPath();ctx.arc(x,y,r*4,0,TAU);ctx.fill();}
      }
      if(!reduce) for(const p of petals) {
        const q=(p.phase+t*(.026+p.z*.023))%1;
        const x=p.x*w+Math.sin(q*7+p.phase*20)*(15+p.z*32),y=q*(h+40)-20;
        ctx.save();ctx.translate(x,y);ctx.rotate(q*8+p.phase*9);ctx.scale(.35+.65*Math.abs(Math.cos(q*6)),1);
        ctx.fillStyle=`rgba(226,135,177,${(.25+p.z*.38)*Math.min(1,q*14,(1-q)*14)})`;
        ctx.beginPath();ctx.ellipse(0,0,2+p.z*3,4+p.z*5,0,0,TAU);ctx.fill();ctx.restore();
      }
      if(!reduce) id=requestAnimationFrame(render);
    };
    resize();id=requestAnimationFrame(render);window.addEventListener('resize',resize);window.addEventListener('pointermove',move);
    return()=>{cancelAnimationFrame(id);window.removeEventListener('resize',resize);window.removeEventListener('pointermove',move);};
  },[revealed]);
  return <canvas ref={ref} className="galaxy-canvas" aria-hidden="true"/>;
}
export function BouquetScene({ revealed }) {
  const ref=useRef(null);
  useEffect(()=>{
    cachedPoints ||= packPoints(makeBouquet());
    const canvas=ref.current,ctx=canvas.getContext('2d');
    let id=0,w=0,h=0,last=0;
    const resize=()=>{w=canvas.clientWidth;h=canvas.clientHeight;const d=Math.min(devicePixelRatio||1,1.5);canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);};
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const render=ms=>{if(ms-last>=40||reduce){drawBouquet(ctx,w,h,cachedPoints,reduce?0:ms/1000,revealed);last=ms;}if(!reduce)id=requestAnimationFrame(render);};
    resize();id=requestAnimationFrame(render);window.addEventListener('resize',resize);
    return()=>{cancelAnimationFrame(id);window.removeEventListener('resize',resize);};
  },[revealed]);
  return <canvas ref={ref} className="scene-canvas" role="img" aria-label="A floating three-dimensional bouquet of pink lilies and roses with a blue butterfly"/>;
}
