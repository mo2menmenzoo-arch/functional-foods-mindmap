/* ================= LAYOUT ================= */
let nodes=[], links=[], zoom={x:0,y:0,k:1}, drag=false, last={x:0,y:0}, hNode=null;
function leaves(n){return !n.ch||!n.ch.length?1:n.ch.reduce((a,c)=>a+leaves(c),0)}
function layout(node,a0,a1,depth,pa){
  const r=R_STEP[Math.min(depth,R_STEP.length-1)];
  const mid=(a0+a1)/2, x=Math.cos(mid)*r, y=Math.sin(mid)*r;
  node.x=x; node.y=y; node.a=mid; node.depth=depth; node.r=r;
  nodes.push(node);
  if(pa!==null&&depth>0) links.push({s:node,p:{x:Math.cos(pa)*(R_STEP[depth-1]||0),y:Math.sin(pa)*(R_STEP[depth-1]||0),a:pa},c:node.c});
  if(node.ch&&node.ch.length&&node.o!==false){
    const Lv=node.ch.map(leaves), T=Lv.reduce((a,b)=>a+b,0);
    let cur=a0;
    node.ch.forEach((ch,i)=>{const sp=(Lv[i]/T)*(a1-a0); layout(ch,cur,cur+sp,depth+1,mid); cur+=sp;});
  }
}
function rebuild(){nodes=[];links=[];layout(DATA,0,Math.PI*2,0,null);render();}

/* ================= RENDER ================= */
function render(){
  const L=document.getElementById('links-layer'), N=document.getElementById('nodes-layer');
  L.innerHTML=''; N.innerHTML='';
  links.forEach(lk=>{
    const p=lk.p,c=lk.s;
    const cx1=Math.cos(p.a)*c.r, cy1=Math.sin(p.a)*c.r, cx2=Math.cos(c.a)*p.r, cy2=Math.sin(c.a)*p.r;
    const co=C[lk.c]||C.root;
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',`M ${p.x.toFixed(1)} ${p.y.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${c.x.toFixed(1)} ${c.y.toFixed(1)}`);
    path.setAttribute('fill','none'); path.setAttribute('stroke',co.m||co.c); path.setAttribute('stroke-width',Math.max(1.5,4-c.depth));
    path.setAttribute('opacity',0.55); path.setAttribute('stroke-linecap','round');
    L.appendChild(path);
  });
  nodes.forEach(n=>{
    const co=C[n.c]||C.root;
    const rad=n.depth===0?52:n.depth===1?32:n.depth===2?20:13;
    const g=document.createElementNS('http://www.w3.org/2000/svg','g');
    g.setAttribute('transform',`translate(${n.x.toFixed(1)},${n.y.toFixed(1)})`);
    g.style.cursor=n.ch&&n.ch.length?'pointer':'default';
    const circ=document.createElementNS('http://www.w3.org/2000/svg','circle');
    circ.setAttribute('r',rad); circ.setAttribute('fill',n.depth===0?'url(#grad-root)':(n.depth===1?co.c:(n.depth===2?(co.m||co.c):(co.l||co.m||co.c))));
    circ.setAttribute('stroke','rgba(255,255,255,0.25)'); circ.setAttribute('stroke-width',n.depth<2?2:1);
    if(n.depth<2) circ.setAttribute('filter',`url(#${co.f||co.f})`);
    g.appendChild(circ);
    if(n.i){
      const txt=document.createElementNS('http://www.w3.org/2000/svg','text');
      txt.textContent=n.i; txt.setAttribute('text-anchor','middle'); txt.setAttribute('dy',n.depth===0?'6':'4');
      txt.setAttribute('fill','#fff'); txt.setAttribute('font-size',n.depth===0?'28':(n.depth===1?'18':'12')); txt.setAttribute('font-weight','700');
      txt.style.pointerEvents='none'; g.appendChild(txt);
    }
    // label
    const lb=document.createElementNS('http://www.w3.org/2000/svg','text');
    lb.textContent=n.n;
    const ly=n.depth===0?72:(n.depth===1?48:30);
    const a=n.a, off=n.depth>1?((a>Math.PI/2&&a<3*Math.PI/2)?-1:1):0;
    lb.setAttribute('y',ly); lb.setAttribute('x',off*(n.depth>1?18:0));
    lb.setAttribute('text-anchor',n.depth===0?'middle':(off<0?'end':(off>0?'start':'middle')));
    lb.setAttribute('fill','#f1f5f9'); lb.setAttribute('font-size',n.depth===0?'15':(n.depth===1?'12.5':'10.5'));
    lb.setAttribute('font-weight','600'); lb.setAttribute('font-family','Inter,system-ui,sans-serif');
    lb.style.pointerEvents='none'; lb.setAttribute('opacity',0.95);
    // subtle dark outline for readability
    const st=document.createElementNS('http://www.w3.org/2000/svg','text');
    st.textContent=n.n; st.setAttribute('y',ly); st.setAttribute('x',off*(n.depth>1?18:0));
    st.setAttribute('text-anchor',n.depth===0?'middle':(off<0?'end':(off>0?'start':'middle')));
    st.setAttribute('fill','none'); st.setAttribute('stroke','rgba(0,0,0,0.55)'); st.setAttribute('stroke-width','2.5');
    st.setAttribute('font-size',n.depth===0?'15':(n.depth===1?'12.5':'10.5')); st.setAttribute('font-weight','600');
    st.setAttribute('font-family','Inter,system-ui,sans-serif'); st.style.pointerEvents='none';
    g.appendChild(st); g.appendChild(lb);
    // collapse indicator
    if(n.ch&&n.ch.length){
      const ind=document.createElementNS('http://www.w3.org/2000/svg','circle');
      ind.setAttribute('r',5); ind.setAttribute('cy',-rad-6); ind.setAttribute('fill',n.o===false?'#f87171':'#34d399');
      ind.setAttribute('stroke','rgba(255,255,255,0.4)'); ind.setAttribute('stroke-width','1');
      g.appendChild(ind);
    }
    // events
    g.addEventListener('click',e=>{e.stopPropagation(); if(n.ch&&n.ch.length){n.o=n.o===false?true:false; rebuild();}});
    g.addEventListener('mouseenter',()=>showInfo(n,g));
    g.addEventListener('mouseleave',()=>hideInfo());
    N.appendChild(g);
  });
}

/* ================= INFO PANEL ================= */
function showInfo(n,el){
  hNode=n;
  const p=document.getElementById('info'), t=document.getElementById('i-t'), d=document.getElementById('i-d'), tg=document.getElementById('i-tags');
  t.textContent=n.n.replace(/\n/g,' '); d.textContent=n.d||''; tg.innerHTML='';
  if(n.t) n.t.forEach(tag=>{const s=document.createElement('span'); s.className='tag'; s.textContent=tag; tg.appendChild(s);});
  p.classList.add('open');
}
function hideInfo(){document.getElementById('info').classList.remove('open'); hNode=null;}

/* ================= ZOOM & PAN ================= */
const wrap=document.getElementById('svg-wrap'), svg=document.getElementById('mindmap'), zlayer=document.getElementById('zoom-layer');
wrap.addEventListener('wheel',e=>{
  e.preventDefault();
  const rect=svg.getBoundingClientRect();
  const mx=(e.clientX-rect.left)/rect.width*2400-1200, my=(e.clientY-rect.top)/rect.height*1800-900;
  const factor=e.deltaY<0?1.08:0.92;
  zoom.x=mx-(mx-zoom.x)*factor; zoom.y=my-(my-zoom.y)*factor; zoom.k*=factor;
  applyZoom();
},{passive:false});
wrap.addEventListener('mousedown',e=>{drag=true; last={x:e.clientX,y:e.clientY}; wrap.style.cursor='grabbing';});
window.addEventListener('mousemove',e=>{
  if(!drag) return;
  const rect=svg.getBoundingClientRect();
  const dx=(e.clientX-last.x)/rect.width*2400/zoom.k, dy=(e.clientY-last.y)/rect.height*1800/zoom.k;
  zoom.x-=dx; zoom.y-=dy; last={x:e.clientX,y:e.clientY}; applyZoom();
});
window.addEventListener('mouseup',()=>{drag=false; wrap.style.cursor='grab';});
function applyZoom(){zlayer.setAttribute('transform',`translate(${zoom.x.toFixed(1)},${zoom.y.toFixed(1)}) scale(${zoom.k.toFixed(3)})`);}
function resetView(){zoom={x:0,y:0,k:1}; applyZoom();}
function expandAll(){walk(DATA,n=>{if(n.ch)n.o=true;}); rebuild();}
function collapseAll(){walk(DATA,n=>{if(n.ch&&n.depth>0)n.o=false;}); rebuild();}
function walk(n,fn){fn(n); if(n.ch) n.ch.forEach(c=>walk(c,fn));}

/* ================= EXPORT ================= */
function downloadSVG(){
  const clone=svg.cloneNode(true);
  clone.setAttribute('xmlns','http://www.w3.org/2000/svg');
  clone.querySelector('#bg-grid').setAttribute('opacity','0.06');
  const blob=new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n'+clone.outerHTML],{type:'image/svg+xml'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a'); a.href=url; a.download='functional-foods-mindmap.svg'; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),500);
}
function downloadPNG(){
  const clone=svg.cloneNode(true);
  clone.setAttribute('xmlns','http://www.w3.org/2000/svg');
  clone.querySelector('#bg-grid').setAttribute('opacity','0.06');
  const svgData='<?xml version="1.0" encoding="UTF-8"?>\n'+clone.outerHTML;
  const blob=new Blob([svgData],{type:'image/svg+xml;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const img=new Image();
  const canvas=document.createElement('canvas');
  canvas.width=4800; canvas.height=3600;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#070a14'; ctx.fillRect(0,0,canvas.width,canvas.height);
  img.onload=()=>{
    ctx.drawImage(img,0,0,4800,3600);
    canvas.toBlob(b=>{const u=URL.createObjectURL(b); const a=document.createElement('a'); a.href=u; a.download='functional-foods-mindmap.png'; a.click(); setTimeout(()=>URL.revokeObjectURL(u),500);},'image/png');
    URL.revokeObjectURL(url);
  };
  img.src=url;
}

/* ================= INIT ================= */
rebuild();
setTimeout(()=>{document.getElementById('loader').classList.add('done');},600);
