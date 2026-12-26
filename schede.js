// one tab at a time; without JavaScript they stay one under the other
(()=>{ const B=[...document.querySelectorAll('.schede a')], F=B.map(b=>document.getElementById(b.hash.slice(1))); if(!B.length||F.includes(null)) return;
 const apri=i=>{ F.forEach((f,j)=>f.hidden=j!==i); B.forEach((b,j)=>j===i?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current')); }, qui=()=>Math.max(0,B.findIndex(b=>b.hash===location.hash));
 B.forEach((b,i)=>b.addEventListener('click',e=>{ e.preventDefault(); history.replaceState(null,'',b.hash); apri(i); })); addEventListener('hashchange',()=>apri(qui())); apri(qui()); })();
