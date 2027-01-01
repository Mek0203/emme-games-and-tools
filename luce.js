// The light is you: move and the meadow shows, tap twice and the others answer. The same idea as in Lampo.
// With a finger she flies on her own and only the double tap counts: a finger is there to scroll (26/12/2026)
(()=>{ const N=document.querySelector('.notte'); if(!N) return; const C=N.querySelector('canvas'), K=N.querySelector('.chiaro'), M=N.querySelector('.prova'), x=C.getContext('2d'), I=new Image(); I.src=N.dataset.lucciola;
 const fermo=matchMedia('(prefers-reduced-motion:reduce)').matches; let W=0,H=0,D=1,mx=.68,my=.66,px=.68,py=.66,a=0,usata=false,lampo=-9,t=0,ultimo=0,vivo=true;
 const dito=matchMedia('(hover:none) and (pointer:coarse)').matches, brilla=()=>{ const o=performance.now(); if(o-ultimo<380){ lampo=t; if(M) M.classList.add('fatto'); } ultimo=o; };
 const F=[]; let s=7; const r=()=>(s=s*16807%2147483647)/2147483647; for(let i=0;i<26;i++) F.push({x:r(),y:.5+r()*.42,f:r()*6.28,v:.4+r()*.8});
 const misura=()=>{ D=Math.min(2,devicePixelRatio||1); W=N.clientWidth; H=N.clientHeight; C.width=W*D; C.height=H*D; }; addEventListener('resize',misura); misura();
 const vai=e=>{ const b=N.getBoundingClientRect(); mx=(e.clientX-b.left)/W; my=(e.clientY-b.top)/H; usata=true; };
 if(dito) N.addEventListener('click',brilla); else { N.addEventListener('pointermove',vai); N.addEventListener('pointerdown',e=>{ vai(e); brilla(); }); }
 const alone=(X,Y,R,c,o)=>{ const g=x.createRadialGradient(X,Y,0,X,Y,R); g.addColorStop(0,`rgba(${c},${o})`); g.addColorStop(1,`rgba(${c},0)`); x.fillStyle=g; x.fillRect(X-R,Y-R,2*R,2*R); };
 function giro(){ t+=1/60; if(!usata && !fermo){ mx=.62+.2*Math.sin(t*.33); my=.64+.1*Math.sin(t*.55+1); }
  const vx=(mx-px)*W, vy=(my-py)*H; px+=(mx-px)*(fermo?1:.055); py+=(my-py)*(fermo?1:.055); if(Math.hypot(vx,vy)>6){ let d=Math.atan2(vy,vx)+Math.PI/2-a; d=Math.atan2(Math.sin(d),Math.cos(d)); a+=d*.07; }
  const q=t-lampo, forte=q<1.5?Math.exp(-q*2.1):0, base=W<760?11:17; K.style.setProperty('--x',px*100+'%'); K.style.setProperty('--y',py*100+'%'); K.style.setProperty('--r',base*(1+2.1*forte)+'rem');
  x.setTransform(D,0,0,D,0,0); x.clearRect(0,0,W,H);
  for(const f of F){ const X=(f.x+Math.sin(t*.12*f.v+f.f)*.02)*W, Y=(f.y+Math.sin(t*.4*f.v+f.f)*.012)*H, d=Math.hypot(X-px*W,Y-py*H), risp=q>0&&q<3 ? Math.max(0,1-Math.abs(q-.35-d/900)*2.2) : 0, o=Math.min(1,.1+.1*Math.sin(t*1.3*f.v+f.f)+risp); if(o<=.02) continue; alone(X,Y,16+10*risp,'255,232,160',.55*o); x.fillStyle=`rgba(255,244,205,${o})`; x.beginPath(); x.arc(X,Y,1.7,0,7); x.fill(); }
  const X=px*W,Y=py*H; alone(X,Y,44+60*forte,'255,214,120',.55+.35*forte); if(I.complete&&I.width){ x.save(); x.translate(X,Y); x.rotate(a); const n=fermo?6:Math.floor(t*16/6.2832*20)%20; x.drawImage(I,n%5*168,(n/5|0)*168,168,168,-27,-27,54,54); x.restore(); }
  if(q>0&&q<1){ x.strokeStyle=`rgba(255,220,140,${.5*(1-q)})`; x.lineWidth=2; x.beginPath(); x.arc(X,Y,30+q*340,0,7); x.stroke(); }
  if(vivo) requestAnimationFrame(giro); }
 new IntersectionObserver(e=>{ const v=e[0].isIntersecting; if(v&&!vivo){ vivo=true; giro(); } else vivo=v; }).observe(N); giro(); })();
