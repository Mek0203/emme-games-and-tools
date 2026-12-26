// The friends of Lampo move as they do in the game: the pictures lie on a net of points and the net bends.
// Without WebGL, or with less motion asked, the still pictures stay.
(()=>{ const A=document.querySelector('.amici'); if(!A||!window.IntersectionObserver||matchMedia('(prefers-reduced-motion:reduce)').matches) return;
const CARTELLA=A.dataset.immagini, TUTTI=[];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const PAD=.3, TAU=Math.PI*2, sst=(a,b,x)=>{ const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); }, mixN=(a,b,k)=>a+(b-a)*k;
let netGL;
function netInit(){
  if(netGL!==undefined) return netGL; netGL=null;
  try{
    const c=document.createElement('canvas'), gl=c.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false}); if(!gl) return null;
    const sh=(t,s)=>{ const q=gl.createShader(t); gl.shaderSource(q,s); gl.compileShader(q); return q; }, pr=gl.createProgram();
    gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p,t;varying vec2 q;void main(){q=t;gl_Position=vec4(p,0,1);}'));
    gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,'#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 q;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,q);}'));
    gl.linkProgram(pr); if(!gl.getProgramParameter(pr,gl.LINK_STATUS)) return null;
    gl.useProgram(pr); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    const o={c,gl,p:gl.createBuffer(),t:gl.createBuffer(),i:gl.createBuffer(),ap:gl.getAttribLocation(pr,'p'),at:gl.getAttribLocation(pr,'t'),tex:{},w:1,h:1,n:''};
    gl.enableVertexAttribArray(o.ap); gl.enableVertexAttribArray(o.at); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.i);
    c.addEventListener('webglcontextlost',()=>{ netGL=null; for(const o of TUTTI) spegni(o); });
    netGL=o;
  }catch(e){ netGL=null; }
  return netGL;
}
function netTex(key,src,N){ const {gl,tex}=netGL; if(tex[key]) return tex[key];
  const c=document.createElement('canvas'); c.width=c.height=N; const g=c.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(src,0,0,N,N);
  const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); return tex[key]=t; }
const lines=(n,a=0,b=1,more=[])=>[...Array.from({length:n+1},(_,i)=>a+(b-a)*i/n),...more].sort((x,y)=>x-y);
function netClear(w,h){ const o=netGL, gl=o.gl; o.w=Math.max(8,Math.ceil(w)); o.h=Math.max(8,Math.ceil(h)); if(o.c.width<o.w||o.c.height<o.h){ o.c.width=Math.max(o.c.width,o.w); o.c.height=Math.max(o.c.height,o.h); } gl.viewport(0,0,o.w,o.h); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); }
function netDraw(tex,gx,gy,f){ const o=netGL, gl=o.gl, nx=gx.length, ny=gy.length, m=nx*ny*2, P=o.P&&o.P.length===m?o.P:(o.P=new Float32Array(m)), Q=o.Q&&o.Q.length===m?o.Q:(o.Q=new Float32Array(m)), z=2/(1+2*PAD); let k=0;
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ const u=gx[i], v=gy[j], r=f(u,v); Q[k]=u; P[k++]=(r[0]+PAD)*z-1; Q[k]=v; P[k++]=1-(r[1]+PAD)*z; }
  const n=nx+'x'+ny; if(o.n!==n){ o.n=n; const I=new Uint16Array((nx-1)*(ny-1)*6); let q=0; for(let j=0;j<ny-1;j++) for(let i=0;i<nx-1;i++){ const a=j*nx+i; I[q++]=a; I[q++]=a+1; I[q++]=a+nx; I[q++]=a+1; I[q++]=a+nx+1; I[q++]=a+nx; } gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.DYNAMIC_DRAW); o.ni=I.length; }
  gl.bindTexture(gl.TEXTURE_2D,tex); gl.bindBuffer(gl.ARRAY_BUFFER,o.p); gl.bufferData(gl.ARRAY_BUFFER,P,gl.DYNAMIC_DRAW); gl.vertexAttribPointer(o.ap,2,gl.FLOAT,false,0,0); gl.bindBuffer(gl.ARRAY_BUFFER,o.t); gl.bufferData(gl.ARRAY_BUFFER,Q,gl.DYNAMIC_DRAW); gl.vertexAttribPointer(o.at,2,gl.FLOAT,false,0,0);
  gl.drawElements(gl.TRIANGLES,o.ni,gl.UNSIGNED_SHORT,0); }
function netShow(o,b,paint,a=1,ang=0,ox=.5,oy=.5){ if(a<=0) return; const w=b[2]*(1+2*PAD), h=b[3]*(1+2*PAD); netClear(w*o.dpr,h*o.dpr); paint(); const c=netGL.c, x=o.ctx; x.save(); x.globalAlpha=a; x.translate(b[0]+b[2]*ox,b[1]+b[3]*oy); if(ang) x.rotate(ang); x.drawImage(c,0,c.height-netGL.h,netGL.w,netGL.h,-b[2]*(ox+PAD),-b[3]*(oy+PAD),w,h); x.restore(); }
class Spring{ constructor(k,c,x=0){ this.k=k; this.c=c; this.x=x; this.v=0; } to(t,dt){ const n=Math.max(1,Math.ceil(dt*240)), h=dt/n; for(let i=0;i<n;i++){ this.v+=((t-this.x)*this.k-this.v*this.c)*h; this.x+=this.v*h; } return this.x; } }
const turnIn=(x,y,cx,cy,a,as)=>{ const c=Math.cos(a), s=Math.sin(a), dx=(x-cx)*as, dy=y-cy; return [cx+(dx*c-dy*s)/as,cy+dx*s+dy*c]; };
const blinkAt=(t,first,every)=>{ const q=t-first; if(q<0) return 0; const n=Math.floor(q/every), d=q-n*every, one=d=>d<0||d>.21?0:d<.04||d>.16?1:2; return one(d)||(n%3===1?one(d-.30):0); };
const EYES={
  'velia':{w:402,h:320,e:[[224.7,114.7,13.6,17.6],[292,122.7,14.2,17.8]],sk:[245,86,26,24],sh:[70,62,70,.10],lw:3.2,c:'#2b1a12'},
  'velia-sorpresa':{w:256,h:320,e:[[110,112,13.4,17.4],[163.5,107,12.4,17]],sk:[122,86,24,22],sh:[70,62,70,.10],lw:3.2,c:'#2b1a12'},
  'puntina':{w:224,h:320,e:[[27.6,83.5,12.6,15.8],[93.3,92,16,17.4]],sk:[48,70,26,26],sh:[120,85,60,.13],lw:3,c:'#1d110b'},
  'rollo-banco':{w:674,h:762,e:[[205,330,66,52,'M144 281 270 314C268 352 245 384 208 383 168 382 138 346 139 301z'],[462,306,60,57,'M402 293C430 265 470 247 505 249 519 261 525 285 522 307 516 344 487 365 458 363 425 360 406 332 402 293z']],sk:[292,272,84,60],sh:[48,32,20,.16],lw:9,c:'#22150d',p:[[113,219,297,403],[379,209,547,385]]}
};
EYES['rollo-ride']={...EYES['rollo-banco'],w:754};
let rolloOcchi=null;
function lidPic(im,O,k){ const N=1024, c=document.createElement('canvas'); c.width=c.height=N; const g=c.getContext('2d'); g.drawImage(im,0,0,N,N); g.scale(N/O.w,N/O.h); if(O.p&&k===1&&rolloOcchi){ g.drawImage(rolloOcchi,110,204); return c; } const q=im.naturalWidth/O.w;
  for(const [cx,cy,rx,ry,d] of O.e){ const p=d?new Path2D(d):new Path2D(); if(!d) p.ellipse(cx,cy,rx,ry,0,0,7); const L=cx-rx-6, R=cx+rx+6, t=cy-ry-8, h=2*ry+16, y=mixN(cy-ry-4,cy+ry*.5,k), sg=ry*mixN(.1,.62,k), [r1,g1,b1,al]=O.sh;
    g.save(); g.clip(p); g.save(); g.beginPath(); g.moveTo(L,t); g.lineTo(R,t); g.lineTo(R,y); g.quadraticCurveTo(cx,y+sg,L,y); g.closePath(); g.clip(); g.drawImage(im,O.sk[0]*q,O.sk[1]*q,O.sk[2]*q,O.sk[3]*q,L,t,R-L,h);
    const o=g.createLinearGradient(0,t,0,cy+ry), s='rgba('+r1+','+g1+','+b1+','; o.addColorStop(0,s+'.34)'); o.addColorStop(.35,s+al+')'); o.addColorStop(1,s+'0)'); g.fillStyle=o; g.fillRect(L,t,R-L,h); g.restore();
    g.beginPath(); g.moveTo(R,y); g.quadraticCurveTo(cx,y+sg,L,y); g.lineWidth=O.lw; g.strokeStyle=O.c; g.stroke(); g.restore(); if(k===1){ g.globalAlpha=.35; g.lineWidth=O.lw*.55; g.strokeStyle=O.c; g.stroke(p); g.globalAlpha=1; } }
  return c; }
function body(o,key,im,gx,gy,f,s){ const N=im.naturalWidth>420?1024:512; netDraw(netTex(key,im,N),gx,gy,f); const O=EYES[key]; if(!O) return;
  O.e.forEach(([cx,cy,rx,ry],i)=>{ const k=s[i]; if(!k) return; const t=netGL.tex[key+k]||netTex(key+k,lidPic(im,O,k/2+(k===1?.02:0)),N), [x0,y0,x1,y1]=O.p&&k===2&&rolloOcchi?O.p[i]:[cx-rx-4,cy-ry-5,cx+rx+4,cy+ry+4], a=x0/O.w, b=x1/O.w, c=y0/O.h, d=y1/O.h; netDraw(t,lines(6,a,b),lines(6,c,d),f); }); }
const VELIA={ab:.27,by:.97}, POSE={
  'velia':{...VELIA,h0:.50,h1:.80,nk:[.62,.50],c:[.638,.385],hw:.26,hl:.50,hr:.765,be:[.24,.40],a0:.38,al:u=>u<.5?.3-(.5-u)*1.2:.2},
  'velia-felice':{...VELIA,ab:.29,h0:.40,h1:.76,nk:[.57,.51],c:[.585,.385],hw:.35,hl:.42,hr:.725,be:[.20,.34],a0:.29,al:u=>u<.42?.25-(.42-u)*.95:.27},
  'velia-furba':{...VELIA,ab:.17,h0:.50,h1:.87,nk:[.68,.45],c:[.685,.30],hw:.37,hl:.53,hr:0,be:[.38,.46],a0:.42,al:()=>.17},
  'velia-sorpresa':{...VELIA,ab:.28,h0:.345,h1:.70,nk:[.53,.48],c:[.525,.365],hw:.35,hl:.40,hr:.71,be:[.20,.32],a0:.20,al:u=>u<.4?.24-(.4-u)*.7:u>.83?.05:.19},
  'puntina':{nk:[.34,.43],c:[.30,.29],hw:.565,h1:[.60,.72]}, 'puntina-sbadiglia':{nk:[.45,.43],c:[.455,.285],hw:.58,h1:[.75,.84]}, 'puntina-seria':{nk:[.34,.42],c:[.34,.285],hw:.57,h1:[.62,.72]}, 'puntina-ride':{nk:[.36,.42],c:[.355,.285],hw:.58,h1:[.64,.73]}
};
const FLY={ velia:{T:1.5,h:.09,cy:.41,hz:5.2,end:3.2,up:1.05,dn:-.5,lag:1.1,ant:d=>d>.225?.30-(d-.225)*20:.30+(.22-d)*.67,way:[[215,-182],[75,-23],[-45,-87]],small:.42,shut:0},
  puntina:{T:1.45,h:.075,cy:.375,hz:9.5,end:9.5,up:.55,dn:-.22,lag:.9,ant:d=>d>.17?.36-(d-.17)*20:.36,way:[[-104,-31],[146,-171],[86,19]],small:.6,shut:.72} };
const flyNet=(F,ph,sway,shut)=>(u,v)=>{ const d=Math.abs(u-.5), s=u<.5?-1:1, m=sst(F.ant(d)-.018,F.ant(d)+.018,v), up=Math.max(0,.4-v)*1.1;
  if(d<=F.h||m<=0){ const w=(1-m)*up; return [u+sway*w,v-Math.abs(sway)*w*.15]; }
  const q=(d-F.h)/(.5-F.h), low=sst(.55,.75,v), A=mixN(F.dn,F.up,(Math.cos(ph-F.lag*q-low*.5)+1)/2)*sst(0,.28,q)*(1-low*.25), e=(d-F.h)*(1-shut); return [mixN(u+sway*up,.5+s*(F.h+e*Math.cos(A)),m),mixN(v,v-e*Math.sin(A)*.85,m)]; };
const G44=lines(44), G30=lines(30);
const pic=n=>new Promise((ok,no)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=no; i.src=CARTELLA+n+'.webp'; });
function spegni(o){ o.vivo=false; o.li.classList.remove('vivo'); }
// where the still picture lies in its place, and a canvas around it with room to move (m: left, top, right, bottom, in heights of the picture)
function posto(o){ const L=o.li.getBoundingClientRect(), R=o.foto.getBoundingClientRect(), nw=o.im.naturalWidth, nh=o.im.naturalHeight, k=Math.min(R.width/o.nw,R.height/o.nh), h=o.nh*k, w=h*nw/nh, x=R.left-L.left+(R.width-w)/2, y=R.top-L.top+(R.height-h)/2;
  o.box=[x,y,w,h]; o.S=h/150; const m=o.vola?o.largo:o.stretto; o.dpr=Math.min(2,devicePixelRatio||1); o.x=x-m[0]*h; o.y=y-m[1]*h; o.w=w+(m[0]+m[2])*h; o.h=h+(m[1]+m[3])*h;
  const c=o.cv; c.width=Math.round(o.w*o.dpr); c.height=Math.round(o.h*o.dpr); c.style.cssText='left:'+o.x+'px;top:'+o.y+'px;width:'+o.w+'px;height:'+o.h+'px'; }
const luce=(x,X,Y,R,c,a)=>{ const g=x.createRadialGradient(X,Y,0,X,Y,R); g.addColorStop(0,'rgba('+c+','+a+')'); g.addColorStop(1,'rgba('+c+',0)'); x.fillStyle=g; x.fillRect(X-R,Y-R,2*R,2*R); };

/* Velia and Puntina fly in and land; then they breathe, blink, look around */
function volo(o,t,dt){ const F=FLY[o.chi], T=F.T, vel=o.chi==='velia', S=o.S;
  const qui=t-T, muta=o.sonno&&!o.sb&&qui>1.25?1:o.sonno&&o.sb===1&&qui>3.6?2:0; if(muta){ o.sb=muta; o.im=muta===1?o.sonno:o.calma; o.key=muta===1?'puntina-sbadiglia':o.chi; o.sq.v=-1.5; }
  if(o.vola&&t-T>.5||muta){ o.vola=false; posto(o); o.ctx.setTransform(o.dpr,0,0,o.dpr,-o.x*o.dpr,-o.y*o.dpr); }
  const p=POSE[o.key], q=t-T, k=clamp(t/T,0,1), b=o.box, hx=b[0]+p.c[0]*b[2], hy=b[1]+p.c[1]*b[3];
  if(q<.07){ const way=e=>{ const m=1-e, w=F.way; return [0,1].map(i=>m*m*m*w[0][i]+3*m*m*e*w[1][i]+3*m*e*e*w[2][i]); }, e=1-Math.pow(1-k,vel?2.1:1.9), [cx,cy]=way(e), [nx]=way(Math.min(1,e+.01));
    o.bank=mixN(o.bank||0,clamp((nx-cx)*.047,-.33,.33),1-Math.pow(.84,dt*60)); o.an.to(-o.bank*1.5,dt);
    const left=T-Math.min(t,T), ph=-TAU*(F.end*left+(F.hz-F.end)*Math.max(0,left-.35)), s=p.hw*b[2]/(vel?.1875:.235)*mixN(F.small,1,sst(0,.9,k)), bob=(vel?Math.cos(ph)*5*(1-sst(.85,1,k)):Math.sin(t*9)*3*(1-k))*S;
    netShow(o,[hx+cx*S-s*.5,hy+cy*S-s*F.cy+bob,s,s],()=>netDraw(netTex(o.chi+'-volo',o.fly,512),G44,G44,flyNet(F,ph,o.an.x,sst(T-.17,T+.02,t)*F.shut)),clamp(t*5,0,1)*(1-sst(T,T+.07,t)),o.bank,.5,.45); }
  if(q>-.04){ if(!o.down){ o.down=1; o.sq.v=vel?-1.6:-2.6; } o.sq.to(0,dt); const L=TAU/3.1, st=Math.sin(q*TAU/3.4)*.0105+o.sq.x*(vel?.10:.11), as=o.im.naturalWidth/o.im.naturalHeight, bl=blinkAt(q,1.1,2.9);
    o.te.to(q>.65?.075*Math.sin((q-.65)*(vel?1.5:1.7)):0,dt); o.an.to(o.te.v*.27+Math.sin(t*2)*.065+(vel&&q<.3?.25:0)+(vel?0:o.sq.v*.05),dt);
    const al=vel?o.al.to(q<.08?.86:.10+.05*(1-Math.cos((q-.1)*L)),dt):0, soft=Math.sin(q*L-1)*.02;
    const f=vel?(u,v)=>{ let X=u, Y=v; const ln=p.al(u), am=(1-sst(ln-.02,ln+.02,v))*sst(p.a0-.03,p.a0+.03,u), wl=sst(p.hl,p.hl-.2,u)*(1-am)*(1-sst(p.be[0],p.be[1],u)*sst(.70,.80,v)), wr=p.hr?sst(p.hr,p.hr+.095,u)*(1-am)*(1-sst(.86,.90,v)):0;
      if(wl>0){ const e=p.hl-u, A=(al+soft*(1+e))*1.25; X=mixN(u,p.hl-e*Math.cos(A),wl); Y=mixN(v,v-e*Math.sin(A)*.55,wl); } if(wr>0){ const e=u-p.hr, A=(al+soft)*1.2; X=mixN(X,p.hr+e*Math.cos(A),wr); Y=mixN(Y,Y-e*Math.sin(A)*.55,wr); }
      const hd=Math.max(am,sst(p.nk[1]+.02,p.nk[1]-.08,v)*sst(p.h0-.04,p.h0+.03,u)*(1-sst(p.h1,p.h1+.04,u))); if(hd>0){ const r=turnIn(X,Y,p.nk[0],p.nk[1],o.te.x,as), n=Math.pow(Math.max(0,p.ab-v),1.35)*am; X=mixN(X,r[0],hd)+o.an.x*n*1.5; Y=mixN(Y,r[1],hd)+o.an.x*n*(u-p.nk[0])*2; }
      return [p.nk[0]+(X-p.nk[0])*(1-st*.7),.97-(.97-Y)*(1+st)]; }
    :(u,v)=>{ let X=u, Y=v; const hd=sst(p.nk[1]+.04,p.nk[1]-.07,v)*(1-sst(p.h1[0],p.h1[1],u)); if(hd>0){ const r=turnIn(X,Y,p.nk[0],p.nk[1],o.te.x,as); X=mixN(X,r[0],hd); Y=mixN(Y,r[1],hd); }
      X+=o.an.x*Math.pow(Math.max(0,.19-v),1.3)*2.6+sst(.5,1,u)*sst(.2,.5,v)*(1-sst(.8,.95,v))*(Math.sin(q*TAU/3-.5)*.014-o.sq.x*.05); return [.5+(X-.5)*(1-st*.75),.97-(.97-Y)*(1+st)]; };
    netShow(o,b,()=>body(o,o.key,o.im,G44,G30,f,[bl,bl]),sst(-.03,.05,q)); } }

/* Rollo laughs and waves when you arrive, then he waits for you */
const R34=lines(34), RIDE_K=754/674;
function rollo(o,t,dt){ const r=t-.45, D=2.5, ri=sst(0,.13,r)*(1-sst(D-.16,D,r));
  o.co.to(r>-.12&&r<.02?-.7:0,dt); o.te.to(ri>.5?-.05+.03*Math.sin(r*5):.032*Math.sin(t*1.7),dt); o.an.to(Math.sin(t*1.8)*.07-o.te.v*.35,dt); o.fo.to(o.co.x*.9,dt); o.br.to(r>0&&r<D-.12?.24*Math.sin(r*TAU*1.75)*sst(.12,.4,r):.75,dt);
  const st=Math.sin(t*TAU/3.6)*.009+o.co.x*.075, late=o.fo.x-o.co.x, bl=blinkAt(t,4.1,4.3), laugh=Math.sin(r*24)*.006*sst(D-.5,D-1.1,r);
  const f=(u,v)=>{ let X=u, Y=v; const hd=sst(.68,.57,v)*(1-sst(.83,.87,u)); if(hd>0){ const q=turnIn(X,Y,.5,.64,o.te.x,.885); X=mixN(X,q[0],hd); Y=mixN(Y,q[1],hd); }
    const d=Math.abs(u-.485), n=Math.pow(Math.max(0,.27-v),1.25)*sst(.05,.16,d), up=Math.max(0,.9-v); X+=n*o.an.x*1.7-n*Math.sign(u-.485)*late*.35; Y+=n*late*.35+sst(.29,.12,v)*(1-sst(.06,.2,d))*late*.05-up*st; return [.5+(X-.5)*(1-st*.5*sst(.9,.55,v))+Math.sin(t*1.1)*.006*up,Y]; };
  const g=(a,v)=>{ const u=a*RIDE_K, w=sst(.735,.62,v)*sst(.845,.885,u), p=f(u,v); if(v<.62&&u<.83) p[1]+=laugh; if(!w) return p; const q=turnIn(p[0],p[1],.915,.735,o.br.x,.885); return [mixN(p[0],q[0],w),mixN(p[1],q[1],w)]; };
  const a=sst(0,.35,t); if(ri<1) netShow(o,o.box,()=>body(o,'rollo-banco',o.im,G30,R34,f,[bl,bl]),a*(1-sst(.6,1,ri))); if(ri>0) netShow(o,o.box,()=>body(o,'rollo-ride',o.ride,R34,R34,g,[0,0]),ri); }

/* Brace is a light first: it goes round once, stops where her tail is, and the light shows her. Her lids are her own */
const BX=lines(28,0,1,[...lines(8,.20,.29),...lines(12,.35,.47)]), BY=lines(24,0,1,lines(18,.29,.42)), BO=[[.2462,.031,.3135,.3516,.402],[.4096,.050,.302,.341,.405]], GIRO=2.5;
function brace(o,t,dt){ const x=o.ctx, b=o.box, h=b[3], fl=Math.sin(t*1.4)*h*.011, ex=b[0]+b[2]*.895, ey=b[1]+h*.905+fl, q=t-GIRO, puls=.5+.5*Math.sin(t*1.9);
  if(q>0){ o.te.to(.04*Math.sin(q*1.05),dt); o.an.to(o.te.v*.35+Math.sin(t*1.7)*.08,dt); const st=Math.sin(q*TAU/4.2)*.008, blk=q<1.6?0:(()=>{ const d=(q-1.6)%4.1; return d<.34?Math.sin(Math.PI*d/.34):0; })();
    netShow(o,[b[0],b[1]+fl,b[2],h],()=>netDraw(netTex('brace',o.im,b[2]*o.dpr>420?1024:512),BX,BY,(u,v)=>{ let X=u, Y=v;
      if(blk>0) for(const [cu,ru,vt,vl,vb] of BO){ const w=1-sst(.85,1.2,Math.abs(u-cu)/ru); if(w>0&&v>vt&&v<vb) Y+=w*blk*(vb-vl)*.9*(v<vl?sst(vt,vl,v):(vb-v)/(vb-vl)); }
      const c=1-sst(.18,.30,Math.hypot(u-.33,(v-.37)*1.046)), up=(1-sst(.25,.31,v))*(1-sst(.42,.50,u)), hd=Math.max(c,up); if(hd>0){ const r=turnIn(X,Y,.45,.46,o.te.x,.956); X=mixN(X,r[0],hd); Y=mixN(Y,r[1],hd); }
      const n=Math.pow(Math.max(0,.28-v),1.25)*(1-sst(.40,.5,u)); X+=o.an.x*n*2.1; Y-=o.an.x*n*(u-.3)*1.5; return [.6+(X-.6)*(1+st*.6),.6+(Y-.6)*(1+st)]; }));
    if(q<1.25){ const R=h*(.06+1.75*sst(0,1.2,q)); x.save(); x.globalCompositeOperation='destination-in'; const g=x.createRadialGradient(ex,ey,0,ex,ey,R); g.addColorStop(0,'#000'); g.addColorStop(.62,'rgba(0,0,0,.95)'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(o.x,o.y,o.w,o.h); x.restore(); } }
  x.save(); x.globalCompositeOperation='lighter';
  if(q<.3){ const strada=T=>{ const k=clamp(T/GIRO,0,1), e=1-Math.pow(1-k,1.7), a=.81-TAU*1.12*(1-e), m=(1-e)*(1-e); return [b[0]+b[2]*.5+Math.cos(a)*h*.548*(1+.3*m),b[1]+h*.5+Math.sin(a)*h*.559*(1+.2*m)]; };
    const via=sst(0,.35,t)*(1-sst(0,.3,q)); for(let i=9;i>0;i--){ const [X,Y]=strada(t-i*.045); luce(x,X,Y,h*.05*(1-i/14),'255,186,104',.30*via*(1-i/10)); } const [X,Y]=strada(t); luce(x,X,Y+(q>0?fl:0),h*.20,'255,172,84',.55*via); luce(x,X,Y+(q>0?fl:0),h*.055,'255,240,205',via); }
  if(q>-.1){ const s=sst(-.1,.35,q), lampo=Math.exp(-Math.max(0,q-.15)*2.2)*s; luce(x,ex,ey,h*.24,'255,176,86',(.14+.12*puls)*s+.35*lampo); x.globalCompositeOperation='destination-over'; luce(x,ex,ey,h*(.42+.42*lampo),'255,160,70',(.16+.08*puls)*s+.42*lampo); }
  x.restore(); }

/* Frilì sings: her mouth opens on every note, and the note leaves from there */
const SING=[.35,1,1.65,2,2.7,3.35], BAR=5.2, META=[[.98,-.17],[.62,-.26],[1.22,.02],[.80,-.33]], FX=lines(26,0,1,lines(11,.66,.79)), FY=lines(26,0,1,lines(12,.19,.32));
function frili(o,t,dt){ let op=.12; const s=t%BAR, b=o.box, x=o.ctx, a=sst(0,.35,t); for(const c of SING){ const d=s-c; if(d>0&&d<.52) op=Math.max(op,Math.sin(Math.PI*Math.pow(d/.52,.7))); }
  o.mo.to(op,dt); o.te.to((op-.4)*-.05+Math.sin(t*1.6)*.028,dt); o.an.to(o.te.v*.6+Math.sin(t*1.3)*.05,dt); const m=o.mo.x, buzz=Math.sin(t*TAU*13)*.0014*(.35+m);
  netShow(o,b,()=>netDraw(netTex('frili',o.im,b[2]*o.dpr>420?1024:512),FX,FY,(u,v)=>{ let X=u, Y=v; const mb=1-sst(1,1.75,Math.hypot((u-.725)/.0346,(v-.2553)/.0357)); if(mb>0){ Y+=(v-.247)*mb*mixN(-.80,.20,m); X+=(u-.725)*mb*mixN(.35,-.05,m); }
    const up=Math.max(0,.92-v); X+=Math.sin(t*1.6-.4)*.012*up; const hd=sst(.40,.34,v)*sst(.30,.42,u+Math.max(0,.2-v)*2); if(hd>0){ const r=turnIn(X,Y,.638,.37,o.te.x,.714); X=mixN(X,r[0],hd); Y=mixN(Y,r[1],hd); }
    X+=o.an.x*Math.pow(Math.max(0,.155-v),1.2)*2.6; const wi=sst(.55,.25,u)*sst(.42,.6,v)*(1-sst(.93,1,v)); X+=wi*buzz*1.4; Y+=wi*(buzz+Math.sin(t*1.2)*.004); return [X,Y]; }),a);
  for(let r=0;r<2;r++) SING.forEach((c,i)=>{ if(r&&t<BAR) return; const d=(s+r*BAR-c-.06)/2.3; if(d<=0||d>=1) return; const [mx,my]=META[i%4], n=o.no[i%4], e=1-Math.pow(1-d,2.4), H=b[3]*.15*mixN(.25,1,sst(0,.35,d)), W=H*n.naturalWidth/n.naturalHeight;
    x.save(); x.globalAlpha=sst(0,.07,d)*(1-sst(.72,1,d)); x.translate(b[0]+b[2]*(mixN(.76,mx,e)+Math.sin(d*7+i)*.03*d),b[1]+b[3]*(mixN(.25,my,e)-.05*d*d)); x.rotate(Math.sin(d*8+i)*.16); x.drawImage(n,-W/2,-H/2,W,H); x.restore(); }); }

/* who they are: the pictures they need, the room they need */
const CHI={
  velia:{pic:['velia','velia-volo'],largo:[.75,1.45,1.75,.4],stretto:[PAD*1.3,PAD,PAD*1.3,.04],fai:(o,[a,b])=>Object.assign(o,{im:a,fly:b,key:'velia',vola:true,draw:volo,an:new Spring(100,6),te:new Spring(58,8.5),al:new Spring(70,7,.86),sq:new Spring(250,13)})},
  puntina:{pic:['puntina','puntina-volo','puntina-sbadiglia'],largo:[1.15,1.05,1.3,.4],stretto:[PAD,PAD,PAD,.04],fai:(o,[a,b,c])=>Object.assign(o,{im:a,fly:b,calma:a,sonno:c,key:'puntina',vola:true,draw:volo,an:new Spring(100,6),te:new Spring(58,8.5),al:new Spring(70,7,.86),sq:new Spring(250,13)})},
  rollo:{pic:['rollo','rollo-ride','rollo-occhi'],stretto:[PAD,PAD,PAD,.05],fai:(o,[a,b,c])=>{ rolloOcchi=c; Object.assign(o,{im:a,ride:b,draw:rollo,br:new Spring(95,8,.75),an:new Spring(75,4.2),te:new Spring(60,9),co:new Spring(190,9.5),fo:new Spring(120,7)}); }},
  brace:{pic:['brace-ritaglio'],stretto:[.45,.45,.85,.85],fai:(o,[a])=>Object.assign(o,{im:a,draw:brace,an:new Spring(60,5),te:new Spring(40,8)})},
  frili:{pic:['frili','nota-3','nota-1','nota-4','nota-2'],stretto:[.15,.5,.45,.05],fai:(o,[a,...n])=>Object.assign(o,{im:a,no:n,draw:frili,mo:new Spring(420,30,.4),te:new Spring(50,8),an:new Spring(60,4)})}
};
let giro=0, prima=0; const vai=()=>{ if(!giro){ prima=0; giro=requestAnimationFrame(passo); } };
function passo(ora){ giro=0; const dt=prima?Math.min(.05,(ora-prima)/1000):1/60; prima=ora; let n=0;
  for(const o of TUTTI) if(o.vivo&&o.partito&&o.vista){ n++; o.t+=dt; const x=o.ctx; try{ x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,o.cv.width,o.cv.height); x.setTransform(o.dpr,0,0,o.dpr,-o.x*o.dpr,-o.y*o.dpr); o.draw(o,o.t,dt); }catch(e){ spegni(o); } }
  if(n) giro=requestAnimationFrame(passo); }
const occhio=new IntersectionObserver(es=>{ for(const e of es){ const o=TUTTI.find(q=>q.li===e.target); o.vista=e.isIntersecting; if(e.intersectionRatio>=.4) o.partito=true; } vai(); },{threshold:[0,.4]});
// the pictures arrive only when you get near them
const vicino=new IntersectionObserver(es=>{ if(!es.some(e=>e.isIntersecting)) return; vicino.disconnect(); if(!netInit()) return;
  for(const k in CHI){ const li=A.querySelector('.'+k), foto=li&&li.querySelector('img'); if(!foto) continue;
    Promise.all(CHI[k].pic.map(pic)).then(p=>{ const cv=document.createElement('canvas'), o={chi:k,li,foto,cv,ctx:cv.getContext('2d'),t:0,nw:p[0].naturalWidth,nh:p[0].naturalHeight,...CHI[k]}; o.fai(o,p); cv.setAttribute('aria-hidden','true'); li.append(cv); posto(o); o.vivo=true; li.classList.add('vivo'); TUTTI.push(o); occhio.observe(li); }).catch(()=>{}); } },{rootMargin:'700px 0px'}); vicino.observe(A);
let largo=innerWidth; addEventListener('resize',()=>{ if(innerWidth===largo) return; largo=innerWidth; for(const o of TUTTI) posto(o); vai(); });
})();
