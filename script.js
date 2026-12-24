'use strict';
const opening=document.querySelector('#opening');
const openButton=document.querySelector('#openButton');
const balloon=document.querySelector('#balloon');
const arrow=document.querySelector('#arrow');
const burstLayer=document.querySelector('#burstLayer');
const main=document.querySelector('#main');
const canvas=document.querySelector('#tree');
const ctx=canvas.getContext('2d');
const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
let activated=false,frame=0,start=0,cssW=1,cssH=1,dpr=1,cache=null,scale=1,ox=0,oy=0,visible=true;
const W=660,H=620;
function randomSeed(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
const rng=randomSeed(117);
const range=(lo,hi)=>lo+(hi-lo)*rng();
const palette=['#a74459','#bf5367','#d3667b','#ef8697','#f5a0ad','#e5a6b1','#f8bdc2','#ffd6d2','#cf7884','#f9d5cc','#bd6475'];
const leaves=[];
function withinHeart(x,y){let xx=x/1.05, yy=y;return (xx*xx+yy*yy-1)**3-xx*xx*yy**3<=0;}
while(leaves.length<1120){
  const x=range(-1.20,1.20),y=range(-1.08,1.30);
  if(!withinHeart(x,y))continue;
  const px=400+x*222,py=287-y*194;
  const depth=rng();
  leaves.push({x:px,y:py,s:range(4.0,11.4)*(0.78+depth*.25),a:range(-.63,.63),color:palette[Math.floor(rng()*palette.length)],delay:.52+Math.abs(px-400)/750+Math.max(0,(405-py))/470+range(0,.72),depth,opacity:range(.79,1)});
}
leaves.sort((a,b)=>a.depth-b.depth);
const ground=[];
for(let i=0;i<64;i++){const a=range(0,Math.PI*2),r=Math.sqrt(rng());ground.push({x:400+Math.cos(a)*198*r,y:572+Math.sin(a)*18*r,s:range(2,6),a:range(-1.8,1.8),color:palette[Math.floor(rng()*palette.length)]});}
const petals=[];
for(let i=0;i<30;i++){petals.push({x:range(150,650),y:range(78,535),s:range(3,8),a:range(0,Math.PI*2),speed:range(10,27),phase:range(0,Math.PI*2),color:palette[Math.floor(rng()*palette.length)],alpha:range(.25,.65)});}
const branches=[
{p:[400,566,392,494,422,434,403,342],w:31,e:9,t:0},
{p:[393,508,356,459,331,416,279,358],w:17,e:4,t:.15},
{p:[405,493,454,449,460,403,519,357],w:16,e:4,t:.19},
{p:[407,419,388,370,364,329,333,276],w:11,e:2.5,t:.33},
{p:[405,405,433,357,464,314,494,264],w:10,e:2,t:.36},
{p:[399,359,405,310,393,267,384,224],w:8,e:1.6,t:.47},
{p:[337,408,291,388,261,340,229,302],w:7.5,e:1.5,t:.47},
{p:[457,413,504,391,539,346,574,307],w:7.5,e:1.5,t:.49},
{p:[331,337,293,300,242,276,220,226],w:6,e:1,t:.53},
{p:[478,300,514,271,537,235,554,198],w:5.5,e:1,t:.55},
{p:[384,271,353,247,335,203,312,165],w:5,e:1,t:.61},
{p:[392,297,424,251,451,209,464,163],w:4.5,e:.8,t:.61},
{p:[270,354,249,322,210,303,193,273],w:4,e:.7,t:.64},
{p:[530,349,560,323,597,282,607,236],w:4,e:.7,t:.64}
];
const clamp=(v)=>Math.max(0,Math.min(1,v));
const ease=v=>1-Math.pow(1-clamp(v),3);
function heart(c,x,y,s,a,color,alpha=1){
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.globalAlpha=alpha;c.fillStyle=color;
  c.beginPath();c.moveTo(0,.9);c.bezierCurveTo(-.27,.56,-1.03,-.02,-.96,-.49);c.bezierCurveTo(-.9,-1.02,-.29,-1.07,0,-.54);c.bezierCurveTo(.29,-1.07,.9,-1.02,.96,-.49);c.bezierCurveTo(1.03,-.02,.27,.56,0,.9);c.fill();c.restore();
}
function point(p,t){const u=1-t;return [u*u*u*p[0]+3*u*u*t*p[2]+3*u*t*t*p[4]+t*t*t*p[6],u*u*u*p[1]+3*u*u*t*p[3]+3*u*t*t*p[5]+t*t*t*p[7]];}
function branch(c,b,progress){
  const p=ease(progress);if(p<=0)return;
  const segments=44;
  for(let i=1;i<=Math.ceil(p*segments);i++){
    const t0=(i-1)/segments,t1=Math.min(i/segments,p);
    const a=point(b.p,t0),z=point(b.p,t1);
    const w=b.e+(b.w-b.e)*Math.pow(1-t0,.82);
    c.lineCap='round';c.lineWidth=w;c.strokeStyle=b.w>20?'#81534b':'#94625b';
    c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(z[0],z[1]);c.stroke();
    c.lineWidth=Math.max(.7,w*.22);c.strokeStyle='#b88370a6';c.beginPath();c.moveTo(a[0]-w*.22,a[1]);c.lineTo(z[0]-w*.22,z[1]);c.stroke();
  }
}
function tree(c,t){
  // Diffuse ground shadow and scattered little petals.
  c.save();
  const shadow=c.createRadialGradient(400,568,0,400,568,1);
  shadow.addColorStop(0,'rgba(135,73,77,.18)');shadow.addColorStop(.55,'rgba(168,89,92,.09)');shadow.addColorStop(1,'rgba(168,89,92,0)');
  c.translate(400,570);c.scale(237,23);c.translate(-400,-568);c.fillStyle=shadow;c.fillRect(399,567,2,2);c.restore();
  const a=ease((t-.3)/1.4);
  for(const item of ground){heart(c,item.x,item.y,item.s*ease(t/1.45),item.a,item.color,a*.58);}
  // Root flare.
  if(t>.02){c.save();c.globalAlpha=ease(t/.4);c.fillStyle='#82554c';c.beginPath();c.moveTo(384,552);c.bezierCurveTo(380,563,369,567,354,572);c.bezierCurveTo(380,571,393,571,400,572);c.bezierCurveTo(414,570,425,572,446,570);c.bezierCurveTo(423,564,419,560,415,550);c.closePath();c.fill();c.restore();}
  for(const b of branches){branch(c,b,(t-b.t)/.88);}
  // Each leaf blooms individually into the heart silhouette.
  for(const leaf of leaves){let p=ease((t-leaf.delay)/.58);if(p===0)continue;heart(c,leaf.x,leaf.y,leaf.s*p,leaf.a,leaf.color,leaf.opacity*p);}
  // Little points of light within the canopy.
  if(t>1){c.save();c.globalAlpha=ease((t-1)/1.2)*.64;c.fillStyle='#fff6eb';for(let i=13;i<leaves.length;i+=47){let l=leaves[i];c.beginPath();c.arc(l.x,l.y,1.7,0,Math.PI*2);c.fill();}c.restore();}
}
function sizeCanvas(){
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  cssW=rect.width;cssH=rect.height;dpr=Math.min(window.devicePixelRatio||1,3);
  canvas.width=Math.round(cssW*dpr);canvas.height=Math.round(cssH*dpr);
  scale=Math.min(cssW/W,cssH/H);ox=(cssW-W*scale)/2-70*scale;oy=(cssH-H*scale)/2-10*scale;
  cache=null;
}
function transform(c){c.setTransform(scale*dpr,0,0,scale*dpr,ox*dpr,oy*dpr);}
function draw(now){
  if(!activated||main.hidden)return;
  if(!start)start=now;
  const t=motion.matches?4:(now-start)/1000;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
  if(t>2.95){
    if(!cache){cache=document.createElement('canvas');cache.width=canvas.width;cache.height=canvas.height;const c=cache.getContext('2d');transform(c);tree(c,4);}
    ctx.drawImage(cache,0,0);
  }else{transform(ctx);tree(ctx,t);}
  transform(ctx);
  if(t>.6){
    const a=ease((t-.6)/1.2);
    for(const p of petals){
      const time=motion.matches?0:t,yy=75+((p.y+time*p.speed-75)%495+495)%495,xx=p.x+Math.sin(time*.63+p.phase)*20;
      heart(ctx,xx,yy,p.s,p.a+Math.sin(time*.73+p.phase)*.7,p.color,p.alpha*a*clamp((570-yy)/35));
    }
  }
  if(!motion.matches&&visible)frame=requestAnimationFrame(draw);
}
function confetti(){
  const ring=document.createElement('i');ring.className='burst-ring';burstLayer.append(ring);
  const rand=randomSeed(95);
  for(let i=0;i<48;i++){
    const el=document.createElement('i');el.className='burst-piece'+(i%3===0?' heart':'');if(i%3===0)el.textContent='♥';
    const theta=(i/48)*Math.PI*2+rand()*.35,r=70+rand()*210;
    el.style.setProperty('--x',Math.cos(theta)*r+'px');el.style.setProperty('--y',Math.sin(theta)*r+'px');el.style.setProperty('--r',(rand()-.5)*770+'deg');
    el.style.setProperty('--size',(i%3===0?10+rand()*16:5+rand()*9)+'px');el.style.setProperty('--color',palette[Math.floor(rand()*palette.length)]);
    burstLayer.append(el);
  }
  window.setTimeout(()=>burstLayer.replaceChildren(),1000);
}
function reveal(){
  opening.classList.add('fade');opening.setAttribute('aria-hidden','true');
  main.hidden=false;document.body.classList.add('revealed');document.body.style.overflow='';
  window.scrollTo({top:0,behavior:'instant'});sizeCanvas();start=0;cache=null;
  cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);
  const delay=motion.matches?20:560;
  window.setTimeout(()=>{opening.hidden=true;document.querySelector('#treeTitle').setAttribute('tabindex','-1');document.querySelector('#treeTitle').focus({preventScroll:true});},delay);
}
function launch(){
  if(activated)return;activated=true;openButton.disabled=true;arrow.classList.add('launch');
  window.setTimeout(()=>{balloon.classList.add('pop');arrow.classList.remove('launch');arrow.style.opacity='0';confetti();},motion.matches?0:380);
  window.setTimeout(reveal,motion.matches?25:840);
}
openButton.addEventListener('click',launch);
document.querySelector('#replay').addEventListener('click',()=>{
  cancelAnimationFrame(frame);activated=false;start=0;cache=null;
  main.hidden=true;document.body.classList.remove('revealed');opening.hidden=false;opening.classList.remove('fade');opening.removeAttribute('aria-hidden');
  arrow.classList.remove('launch');arrow.style.opacity='';balloon.classList.remove('pop');burstLayer.replaceChildren();openButton.disabled=false;
  window.scrollTo({top:0,behavior:'instant'});openButton.focus({preventScroll:true});
});
let pending=false;
window.addEventListener('resize',()=>{
  if(main.hidden||pending)return;pending=true;
  requestAnimationFrame(()=>{pending=false;sizeCanvas();if(motion.matches)draw(performance.now());});
});
new IntersectionObserver(entries=>{
  visible=entries[0].isIntersecting;
  cancelAnimationFrame(frame);
  if(visible&&activated&&!main.hidden){frame=requestAnimationFrame(draw);}
},{rootMargin:'100px'}).observe(canvas);
motion.addEventListener?.('change',()=>{if(!main.hidden){cancelAnimationFrame(frame);draw(performance.now());}});
