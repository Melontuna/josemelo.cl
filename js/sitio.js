{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const quieto=matchMedia('(prefers-reduced-motion:reduce)');
let pausado=quieto.matches;
const el=(t,p={},...h)=>{const e=Object.assign(document.createElement(t),p);e.append(...h);return e};

let obras=[],lista=[],actual=0,filtro='todo',vieneDePortada=false;

/* ---------- nombre: una línea de tiempo con un clip por trabajo ----------
   El cabezal estira las letras a su paso y elige el trabajo que se ve en las O.
   Pasar el mouse o arrastrar recorre; un clic abre el video completo. Si nadie lo toca, salta solo de clip en clip. */
const M={J:[396,566,1546,3679],O:[396,566,1546,3679],S:[396,566,1546,3679],'É':[396,566,1546,3679],M:[546,776,1946,4492],E:[396,566,1546,3679],L:[375,535,1456,3461]};   // avance de cada letra en ancho 68, 100, 270 y 640
const HUECO=[[146,350],[231,520],[262,1500],[280,3633]]; // asta y ancho de la O en esos mismos puntos del eje
const mezcla=(v,a,b,c,d)=>v<100?a+(b-a)*(v-68)/32:v<270?b+(c-b)*(v-100)/170:c+(d-c)*(v-270)/370;
const h1=$('#nombre'),LN=$('#linea-nombre'),CL=$('#clips'),ET=$('#etiqueta'); let filas=[],x=.04,meta=.04,visible=true,ultimo=0;
const cabezal=el('div',{className:'cabezal'}); LN.append(cabezal);
function armar(){
  const W=h1.clientWidth, grupos=W<560?['JO','SÉ','ME','LO']:['JOSÉ','MELO'], alto=innerHeight*(W<560?.54:.56);
  const minimo=Math.max(...grupos.map(g=>[...g].reduce((s,l)=>s+M[l][0],0)));
  const fs=Math.min(alto/(grupos.length*.78+.16), W*1000/(minimo*1.22));
  // hasta dónde se estira una letra, hasta dónde una O (menos, para no recortar tanto el video) y cuánto espacio se reserva la O. En pantalla ancha hay mucho más de dónde estirar
  const [tope,topeO,reserva]=W<560?[270,270,640]:[640,390,860];
  h1.replaceChildren(); h1.classList.add('vivo'); filas=[];
  grupos.forEach((g,n)=>{
    const f=el('span',{className:'fila',ariaHidden:'true'}); f.style.height=fs*.7+'px'; f.style.marginTop=(g.includes('É')?fs*.19:n?fs*.055:0)+'px';
    const letras=[...g].map(l=>{
      const o={l,w:.3,e:el('span',{className:'l',textContent:l})}; o.e.style.fontSize=fs+'px';
      if(l==='O'){o.v=el('canvas');o.v.style.top=fs*.14+'px';o.v.style.height=fs*.42+'px';f.append(o.v)}
      f.append(o.e); return o});
    h1.append(f); filas.push({letras,fs,W,tope,topeO,reserva});
  });
  visto=''; if(obras.length)montarClips(); pintar(1); videos();
}
function pintar(k){
  for(const f of filas){
    const n=f.letras.length, total=f.W*1000/f.fs;
    f.letras.forEach((o,i)=>{const d=(x*n-.5-i); o.w+=(.14+Math.exp(-d*d*1.5)*1.5-o.w)*k});
    // las O nunca se cierran, son la pantalla: se reservan la mitad del espacio libre de su fila
    const libre=total+46-f.letras.reduce((s,o)=>s+M[o.l][0],0), oa=M.O[0]+Math.max(0,Math.min(libre*.52,f.reserva)), piso=oa<M.O[1]?68+32*(oa-M.O[0])/(M.O[1]-M.O[0]):100+170*(oa-M.O[1])/(M.O[2]-M.O[1]);
    let a=0,b=6000; const v=(o,L)=>Math.min(o.v?f.topeO:f.tope,(o.v?piso:68)+o.w*L);           // reparte el ancho exacto de la fila
    for(let j=0;j<30;j++){const L=(a+b)/2; f.letras.reduce((s,o)=>s+mezcla(v(o,L),...M[o.l]),0)<total+46?a=L:b=L}
    let px=-23*f.fs/1000;
    for(const o of f.letras){const t=v(o,a); o.e.style.fontVariationSettings=`"wdth" ${t.toFixed(2)}`; o.e.style.transform=`translateX(${px.toFixed(2)}px)`;
      if(o.v){const T=mezcla(t,...HUECO.map(h=>h[0])),A=mezcla(t,...HUECO.map(h=>h[1]));o.v.style.transform=`translateX(${(px+(T+18)*f.fs/1000).toFixed(2)}px)`;o.v.style.width=((A-2*T+10)*f.fs/1000).toFixed(2)+'px'}
      px+=mezcla(t,...M[o.l])*f.fs/1000}
  }
  const W=h1.clientWidth;
  cabezal.style.transform=`translateX(${(x*(W-3)).toFixed(1)}px)`;
  ET.style.transform=`translateX(${(x*W).toFixed(1)}px) translateX(${(-x*100).toFixed(2)}%)`;
}
/* clips */
let orden=[],clips=[],clip=-1,mano=0,sobre=false,paso=0,visto='',espera=0;
const deposito=el('div',{className:'deposito',ariaHidden:'true'}); document.body.append(deposito);
function montarClips(){
  const L=(orden.length?orden.map(id=>obras.find(o=>o.id===id)):obras).filter(Boolean), n=h1.clientWidth<560?Math.min(8,L.length):L.length, antes=clips[clip];
  if(n===clips.length&&clips.every((o,i)=>o===L[i]))return;
  clips=L.slice(0,n); clip=-1; CL.replaceChildren(...clips.map(()=>el('b'))); CL.setAttribute('aria-valuemin',1);CL.setAttribute('aria-valuemax',n);
  clips.forEach(o=>{if(!o.foto){o.foto=new Image();o.foto.src=o.poster}});
  const i=Math.max(0,clips.indexOf(antes)); meta=(i+.5)/n; ET.hidden=false; elegirClip(i);
}
function cargar(o){if(o.cinta)return;o.cinta=el('video',{muted:true,loop:true,playsInline:true,preload:'auto',src:o.loop});o.cinta.setAttribute('muted','');o.cinta.setAttribute('playsinline','');deposito.append(o.cinta)}
function rodar(){                                        // corre solo el clip elegido
  const o=clips[clip]; if(!o)return; const va=!pausado&&visible&&!D.open;
  clips.forEach(c=>c!==o&&c.cinta?.pause()); if(!va)return o.cinta?.pause(); cargar(o); o.cinta.play().catch(()=>{}); const s=clips[(clip+1)%clips.length]; if(s)cargar(s);
}
function elegirClip(i){
  if(i===clip||!clips[i])return; clips[clip]?.cinta?.pause(); clip=i; const o=clips[i]; if(o.cinta)o.cinta.currentTime=0;
  [...CL.children].forEach((b,k)=>b.className=k===i?'si':''); clearTimeout(espera); espera=setTimeout(rodar,90); nombrarClip(); proyectar();
}
function nombrarClip(){const o=clips[clip];if(!o)return;const t=de(o,'corto')||de(o,'titulo');ET.children[1].textContent=t;ET.children[2].textContent=o.duracion||'';ET.ariaLabel=`${fr('ver')} ${t}, ${o.duracion}`;CL.setAttribute('aria-valuenow',clip+1);CL.setAttribute('aria-valuetext',t)}
function proyectar(){                                    // dibuja el clip en las O
  const o=clips[clip]; if(!o)return; const c=o.cinta, vivo=c&&c.readyState>1&&(c.currentTime>0||!o.foto.complete), s=vivo?c:o.foto.complete&&o.foto.naturalWidth?o.foto:null; if(!s)return;
  const w=vivo?c.videoWidth:s.naturalWidth,h=vivo?c.videoHeight:s.naturalHeight,llave=o.id+(vivo?c.currentTime:'f'); if(llave===visto||!w)return; visto=llave;
  for(const f of filas)for(const l of f.letras)if(l.v){if(l.v.width!==w||l.v.height!==h){l.v.width=w;l.v.height=h}l.v.style.objectPosition=o.foco||(h>w?'50% 30%':'50% 50%');l.v.getContext('2d').drawImage(s,0,0,w,h)}
}
function abrirClip(){const o=clips[clip];if(!o)return;if(!lista.includes(o))filtrar('todo');vieneDePortada=true;abrir(o);rodar()}
const ir=(cx)=>{const r=h1.getBoundingClientRect();meta=Math.min(1,Math.max(0,(cx-r.left)/r.width));elegirClip(Math.min(clips.length-1,Math.floor(meta*clips.length)))};
const enPantalla=e=>filas.some(f=>f.letras.some(o=>{if(!o.v)return false;const r=o.v.getBoundingClientRect();return e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom}));
let dedo=null;
LN.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')sobre=true});
LN.addEventListener('pointerleave',e=>{sobre=false;mano=performance.now()+1500;paso=0;LN.classList.remove('ver')});
LN.addEventListener('pointerdown',e=>{dedo={x:e.clientX,tipo:e.pointerType,m:false}});
LN.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'){LN.classList.toggle('ver',enPantalla(e));if(!e.target.closest('#etiqueta'))ir(e.clientX)}   // sobre la etiqueta el cabezal espera, para poder apretarla
  else if(dedo){if(Math.abs(e.clientX-dedo.x)>6)dedo.m=true;if(dedo.m){ir(e.clientX);mano=performance.now()+5000}}});
LN.addEventListener('pointercancel',()=>dedo=null);
LN.addEventListener('click',e=>{const d=dedo;dedo=null;if(d?.m)return;
  if(e.target.closest('#etiqueta')||!d||d.tipo==='mouse'||enPantalla(e))return abrirClip();
  const r=h1.getBoundingClientRect(),i=Math.min(clips.length-1,Math.max(0,Math.floor((e.clientX-r.left)/r.width*clips.length)));mano=performance.now()+5000;i===clip?abrirClip():ir(e.clientX)});   // con el dedo: primer toque lleva, segundo abre
CL.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(d){e.preventDefault();const i=(clip+d+clips.length)%clips.length;meta=(i+.5)/clips.length;mano=performance.now()+6000;elegirClip(i)}else if(e.key==='Enter'||e.key===' '){e.preventDefault();abrirClip()}});
function cuadro(t){
  const dt=Math.min(50,t-ultimo); ultimo=t;
  if(visible&&!D.open){
    const guia=sobre||mano>t;
    if(!guia&&!pausado&&clips.length&&(paso+=dt)>2300){paso=0;const i=(clip+1)%clips.length;meta=(i+.5)/clips.length;elegirClip(i)}
    if(Math.abs(meta-x)>.0004||!pausado){x+=(meta-x)*(guia?.24:.15);pintar(.14)}
    proyectar();
  }
  requestAnimationFrame(cuadro);
}
new IntersectionObserver(e=>{visible=e[0].isIntersecting;rodar()}).observe(h1);
let anchoPrevio=0,altoPrevio=0; const conMouse=matchMedia('(hover:hover) and (min-width:901px)');   // en el celular el alto cambia al esconderse la barra del navegador: ahí se ignora
const reArmar=()=>{if(innerWidth!==anchoPrevio||conMouse.matches&&innerHeight!==altoPrevio){anchoPrevio=innerWidth;altoPrevio=innerHeight;armar();estirar();guiar()}};

/* ---------- palabras que se estiran hasta medir un ancho dado ---------- */
const regla=el('span'); regla.style.cssText='position:absolute;visibility:hidden;white-space:pre;left:0;top:0;font:400 100px/1 Empalme'; const caja=el('div',{ariaHidden:'true'},regla); caja.style.cssText='position:absolute;left:0;top:0;width:0;height:0;overflow:hidden'; document.body.append(caja);
const mide=(t,v)=>{regla.textContent=t;regla.style.fontVariationSettings=`"wdth" ${v}`;return regla.getBoundingClientRect().width/100};
function eje(t,ancho,fs,tope=270){let a=68,b=tope;for(let i=0;i<12;i++){const m=(a+b)/2;mide(t,m)*fs<ancho?a=m:b=m}return a}
const angosto=matchMedia('(max-width:900px)');
function estirar(){
  const c=$('#capitulos'), caps=[...c.querySelectorAll('button')]; if(!caps.length)return;
  const mayor=v=>Math.max(...caps.map(b=>mide(b.dataset.t,v)));
  if(angosto.matches){                                   // pista vertical: todas las palabras miden lo mismo de ancho
    const w=c.clientWidth-16, fs=Math.min(40,w/mayor(68));
    for(const b of caps){const v=eje(b.dataset.t,w,fs);for(const s of b.querySelectorAll('span')){s.style.fontSize=fs+'px';s.style.fontVariationSettings=`"wdth" ${v}`;s.style.top=Math.min(9,(Math.min(b.clientHeight,200)-fs*.96)/2)+'px'}}
  }else{                                                 // computador: letras parejas (--fs); solo la palabra elegida se estira, hasta llenar su columna (--lleno)
    const w=parseFloat(getComputedStyle(caps[0]).gridTemplateColumns), fs=Math.min(caps[0].clientHeight*.77,w/mayor(118)); c.style.setProperty('--fs',fs+'px');
    for(const b of caps){b.style.setProperty('--lleno',eje(b.dataset.t,w,fs,640));b.querySelectorAll('span').forEach(s=>s.style.cssText='')}
  }
  for(const a of $$('.ajuste')){const W2=a.clientWidth,t=a.dataset.texto,f=Math.min(W2/mide(t,150),innerHeight*.5);a.style.fontSize=f+'px';a.style.fontVariationSettings=`"wdth" ${eje(t,W2,f)}`}
}

/* ---------- idioma ----------
   El español vive en el HTML y en datos/*.json; el inglés, en datos/ingles.json y en el campo "en" de cada dato. */
let idioma='es', INGLES={}, cambiados=[]; const alIdioma=[], raiz=document.documentElement;
const FR={
 es:{todo:'Todo',vertical:'Verticales',horizontal:'Horizontales',animacion:'Animación',color:'Color',cine:'Cine y TV',dura:'Dura',rol:'Mi rol',duracion:'Duración',cliente:'Cliente',productora:'Productora',tipo:'Tipo',ano:'Año',habla:'Idioma',yt:'Ver en YouTube',
  pausar:'Pausar movimiento',activar:'Activar movimiento',extender:'Extender',comprimir:'Comprimir',copiar:'Copiar correo',copiado:'Correo copiado',marcado:'Correo seleccionado',ver:'Ver',clave:'Fotograma clave',notas:['Do','Re','Mi','Fa','Sol','La','Si','Do'],agudo:'agudo',play:'Reproducir el reel',posicion:'Posición en el reel',pausa:'Pausar el reel',mudo:'Silenciar el reel',sonido:'Activar el sonido del reel',seg:'segundos',
  rueda:'Cambiar la paleta de colores del sitio. Ahora:',boom4:'Autodestrucción en 4 segundos.',boom0:'El sitio se autodestruyó. Es una broma: recarga la página para recuperarlo.',otro:'English',otroc:'EN',titulo:'José Melo, editor de video y motion designer',error:'No se pudieron cargar los trabajos. Recarga la página.'},
 en:{todo:'All',vertical:'Vertical',horizontal:'Horizontal',animacion:'Animation',color:'Color',cine:'Film and TV',dura:'Runs',rol:'My role',duracion:'Length',cliente:'Client',productora:'Production',tipo:'Type',ano:'Year',habla:'Language',yt:'Watch on YouTube',
  pausar:'Pause motion',activar:'Play motion',extender:'Expand',comprimir:'Collapse',copiar:'Copy email',copiado:'Email copied',marcado:'Email selected',ver:'Watch',clave:'Keyframe',notas:['C','D','E','F','G','A','B','C'],agudo:'high',play:'Play the reel',posicion:'Position in the reel',pausa:'Pause the reel',mudo:'Mute the reel',sonido:'Unmute the reel',seg:'seconds',
  rueda:'Change the color palette of the site. Now:',boom4:'Self-destruct in 4 seconds.',boom0:'The site self-destructed. It is a joke: reload the page to get it back.',otro:'Español',otroc:'ES',titulo:'José Melo, video editor and motion designer',error:'The work could not be loaded. Reload the page.'}};
const fr=k=>FR[idioma][k], de=(o,k)=>(idioma==='en'&&o.en&&o.en[k])||o[k]||'';
const pon=(e,t)=>{if(e.textContent!==t){e.textContent=t;cambiados.push(e)}};
const fijos=$$('[data-t]').map(e=>({e,es:e.textContent})), rotulados=$$('[data-ta]').map(e=>({e,es:e.getAttribute('aria-label')}));
function traducir(id){
  idioma=id;cambiados=[];raiz.lang=id==='en'?'en':'es-CL';document.title=fr('titulo');
  for(const {e,es} of fijos){const t=id==='en'?INGLES[e.dataset.t]||es:es;if(e.classList.contains('ajuste'))e.dataset.texto=t;pon(e,t)}
  for(const {e,es} of rotulados)e.setAttribute('aria-label',id==='en'?INGLES[e.dataset.ta]||es:es);
  alIdioma.forEach(f=>f()); estirar(); guiar();
}
function cambiarIdioma(id,desde){
  if(id===idioma)return; try{localStorage.setItem('idioma',id)}catch{}
  const y=desde.getBoundingClientRect().top;
  transicion('idioma',()=>{raiz.style.overflowAnchor='none';traducir(id);scrollBy({top:desde.getBoundingClientRect().top-y,behavior:'instant'})});
}
$$('[data-idioma]').forEach(b=>b.onclick=()=>cambiarIdioma(b.dataset.idioma,b));
const ID=$('#idioma'); ID.onclick=()=>cambiarIdioma(idioma==='es'?'en':'es',ID);
alIdioma.push(()=>{ID.children[0].textContent=fr('otro');ID.children[1].textContent=fr('otroc');ID.lang=idioma==='es'?'en':'es';$$('[data-idioma]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.idioma===idioma))});

/* ---------- transiciones de toda la página ----------
   Se hacen a mano, sin la API de transiciones del navegador, para que se vean igual en todos los teléfonos:
   una copia fija de lo que hay en pantalla queda encima y se recorta mientras la página nueva espera debajo.
   idioma: el cabezal cruza y descubre la versión nueva; los títulos brotan estirándose a su paso.
   paleta: los colores nuevos se abren en círculo desde la rueda. */
const barrido=el('div',{id:'barrido',ariaHidden:'true'}); document.body.append(barrido);
let ocupado=false;
function calcar(){                                       // copia fija de las secciones a la vista, con sus videos detenidos
  const capa=el('div',{className:'capa',ariaHidden:'true'}),rollos=[]; capa.inert=true; capa.dataset.paleta=raiz.dataset.paleta;
  for(const s of $$('header.portada,main>section,.contacto,.pie')){
    const r=s.getBoundingClientRect(); if(r.bottom<=0||r.top>=innerHeight)continue; const c=s.cloneNode(true);
    Object.assign(c.style,{position:'absolute',margin:0,left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
    const a=s.querySelectorAll('canvas,video'),b=c.querySelectorAll('canvas,video');
    a.forEach((e,i)=>{const q=e.getBoundingClientRect(),lejos=q.bottom<0||q.top>innerHeight||q.right<0||q.left>innerWidth,n=b[i];
      try{
        if(e.tagName==='CANVAS'){n.width=e.width;n.height=e.height;if(e.width&&!lejos)n.getContext('2d').drawImage(e,0,0);return}
        n.removeAttribute('src'); if(lejos||e.readyState<2||!e.currentTime)return;
        const k=el('canvas',{width:e.videoWidth,height:e.videoHeight}),g=getComputedStyle(e);k.getContext('2d').drawImage(e,0,0);
        k.style.cssText=`display:block;position:${g.position};inset:0;width:100%;height:100%;object-fit:${g.objectFit};border-radius:${g.borderRadius};clip-path:${g.clipPath}`;n.replaceWith(k)
      }catch{}});
    const v=s.querySelector('.verticales');if(v?.scrollLeft)rollos.push([c.querySelector('.verticales'),v.scrollLeft]);
    capa.append(c)}
  return{capa,poner(){document.body.append(capa);rollos.forEach(([e,x])=>e.scrollLeft=x)}}}
async function transicion(clase,aplicar,{x=0,y=0}={}){
  if(ocupado)return; if(quieto.matches||pausado){aplicar();raiz.style.overflowAnchor='';return}
  ocupado=true; const voz=clase==='idioma',D=voz?1050:760; let letras=[],capa;
  try{
    const c=calcar(); capa=c.capa; aplicar(); if(voz)letras=partir(); c.poner();
    const W=innerWidth,H=innerHeight,R=Math.hypot(Math.max(x,W-x),Math.max(y,H-y));
    const cortar=p=>{
      if(voz){const X=p*W;capa.style.clipPath=`inset(0 0 0 ${X}px)`;barrido.style.transform=`translate3d(${X-11}px,0,0)`}
      else{const e=p<.5?2*p*p:1-(2-2*p)**2/2,r=Math.max(.1,e*R);capa.style.clipPath=`path(evenodd,"M0 0H${W}V${H}H0ZM${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z")`}};
    cortar(0); if(voz)barrido.style.display='block';
    await new Promise(fin=>{let t0; const seguro=setTimeout(fin,D+900), paso=t=>{
      if(t0===undefined){t0=t;letras.forEach(l=>l.a=l.e.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{delay:Math.max(0,l.x/W*D-30),duration:330,easing:'cubic-bezier(.2,1.5,.4,1)',fill:'both'}))}
      const p=Math.min(1,(t-t0)/D); cortar(p); if(p<1)requestAnimationFrame(paso);else{clearTimeout(seguro);fin()}};requestAnimationFrame(paso)});
    capa.remove(); barrido.style.display='';
    await Promise.race([Promise.all(letras.map(l=>l.a?.finished)),new Promise(r=>setTimeout(r,700))]);
  }catch(e){console.error(e)}finally{capa?.remove();barrido.style.display='';letras.forEach(l=>l.fin());raiz.style.overflowAnchor='';ocupado=false}
}
function partir(){                                       // títulos a la vista, letra por letra
  const r=[]; for(const e of cambiados){
    if(!e.isConnected||e.children.length||!e.closest('h2,h3,.rol,dt,.capitulos'))continue; const c=e.getBoundingClientRect(); if(c.bottom<0||c.top>innerHeight||!c.width)continue;
    const t=e.textContent, trozos=[]; e.replaceChildren(...t.split(/(\s+)/).filter(Boolean).map(w=>{if(/^\s/.test(w))return w;const p=document.createElement('x-pal');p.append(...[...w].map(l=>{const s=document.createElement('x-let');s.textContent=l;trozos.push(s);return s}));return p}));
    trozos.forEach((s,i)=>r.push({e:s,x:s.getBoundingClientRect().left,fin:i?()=>{}:()=>{if(e.querySelector('x-let'))e.textContent=t}}));
  } r.forEach(l=>l.e.style.transform='scaleX(0)'); return r}

/* ---------- reel ---------- */
const V=$('#video'),visor=$('.visor'),MU=$('#mudo'),IN=$('#capitulos'); let rutaProxy='',indice;
{const MA=el('div',{className:'marca',role:'slider',tabIndex:0},el('b')),RI=el('i',{className:'riel',ariaHidden:'true'}); let caps=[],total=1,marcado=0,quiere=0,pendiente=null,tirando=null,proxy=null;
const lanzar=()=>V.play().catch(()=>{}), reloj=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`, dentro=t=>Math.min(total-.04,Math.max(0,t));
const andar=()=>{if(!V.paused)V.pause();else if(pendiente)pendiente.then(lanzar);else lanzar()};
const nombrar=()=>{$('#play').ariaLabel=fr(V.paused?'play':'pausa');MU.ariaLabel=MU.title=fr(V.muted?'sonido':'mudo');MU.classList.toggle('sin',V.muted);MA.setAttribute('aria-label',fr('posicion'))};
$('#play').onclick=andar; V.onplay=()=>{visor.classList.add('anda');visor.classList.remove('proxy');nombrar();seguir()}; V.onpause=()=>{visor.classList.remove('anda');nombrar()};
MU.onclick=()=>{V.muted=!V.muted;nombrar()}; V.onvolumechange=nombrar; alIdioma.push(nombrar);
function avanzar(t){                                      // pone el índice en el segundo t: cuánto va de cada parte (--p), cuál suena (.va) y dónde queda el cabezal (--donde)
  if(!caps.length)return; marcado=t; let suena=0; caps.forEach((c,k)=>{if(t>=c.desde)suena=k});
  caps.forEach((c,k)=>{const p=Math.min(1,Math.max(0,(t-c.desde)/(c.hasta-c.desde)));if(p!==c.p){c.p=p;c.b.style.setProperty('--p',p);c.b.classList.toggle('ya',p>.12)}c.b.classList.toggle('va',k===suena)});
  const q=Math.min(1,t/total),s=reloj(t); MA.style.setProperty('--donde',q);MA.classList.toggle('izq',q>.85);
  if(MA.firstChild.textContent!==s){MA.firstChild.textContent=s;MA.setAttribute('aria-valuenow',Math.floor(t));MA.setAttribute('aria-valuetext',`${s}, ${de(caps[suena],'nombre')}`)}
}
V.ontimeupdate=()=>{if(!tirando&&!pendiente)avanzar(V.currentTime)};
let sigue=false; function seguir(){if(sigue)return;sigue=true;const c=()=>{if(V.paused||angosto.matches){sigue=false;return}if(!tirando&&!pendiente)avanzar(V.currentTime);requestAnimationFrame(c)};c()}   // en computador el cabezal avanza cuadro a cuadro
// deja el reel listo para ir al segundo t. Si el servidor no permite saltar dentro del video, se descarga entero, una sola vez
let entero=null; const alcanza=t=>V.src.startsWith('blob:')||V.seekable.length&&V.seekable.end(V.seekable.length-1)>=t;
async function listo(t){
  if(!V.readyState)await new Promise(r=>{V.addEventListener('loadedmetadata',r,{once:true});if(V.paused){V.preload='auto';V.load()}});
  if(alcanza(t))return;
  entero=entero||(async()=>{const p=$('#play'),o=V.src;p.classList.add('carga');
    try{V.removeAttribute('src');V.load();const u=URL.createObjectURL(await(await fetch(o+'?completo')).blob());await new Promise(r=>{V.addEventListener('loadedmetadata',r,{once:true});V.src=u;V.load()})}catch{V.src=o;entero=null}finally{p.classList.remove('carga')}})();
  await entero;
}
function llevar(t,tocar){                                 // lleva el reel al segundo t; el índice muestra el destino de inmediato
  quiere=t;avanzar(t); if(tocar&&!V.readyState&&V.paused)lanzar();      // dentro del clic, para que el celular deje sonar el reel
  const yo=pendiente=(async()=>{await listo(t);if(quiere!==t)return;const llega=new Promise(r=>V.addEventListener('seeked',r,{once:true}));V.currentTime=t;await Promise.race([llega,new Promise(r=>setTimeout(r,5000))])})().then(()=>{
    if(pendiente!==yo)return;pendiente=null;if(quiere===t)visor.classList.remove('proxy');if(tocar)lanzar()});
  return yo;
}
/* Como en un editor: al apretar en la franja por donde corre la cabeza (.riel) o en cualquier punto de la cascada, el cabezal salta ahí, y sin soltar se arrastra.
   En la franja el reel queda como estaba, en pausa o andando; un clic en la cascada además lo reproduce.
   Mientras se mueve, la imagen sale de una copia liviana del reel (proxy), que responde al instante; al detenerse o soltarlo aparece la definitiva. */
function preparar(){                                      // el proxy pesa 2 MB: se baja recién cuando el mouse llega al índice
  if(proxy||!rutaProxy||angosto.matches)return;
  proxy=el('video',{id:'proxy',muted:true,playsInline:true,preload:'auto',tabIndex:-1});['muted','playsinline'].forEach(a=>proxy.setAttribute(a,''));proxy.setAttribute('aria-hidden','true');V.after(proxy);
  proxy.onloadeddata=()=>{if(tirando)proxy.currentTime=quiere};
  proxy.onseeked=()=>{if(!tirando&&!pendiente)return;visor.classList.add('proxy');if(Math.abs(proxy.currentTime-quiere)>.05)proxy.currentTime=quiere};
  fetch(rutaProxy).then(r=>r.ok?r.blob():Promise.reject()).then(b=>{proxy.src=URL.createObjectURL(b)}).catch(()=>{});
}
let agarre=null,recien=false,calma=0;
const zona=()=>{const r=IN.getBoundingClientRect(),[a,b]=getComputedStyle(caps[0].b).gridTemplateColumns.split(' ').map(parseFloat);return{x:r.left+a+24,w:b-24}}, enZona=(z,x)=>x>z.x-14&&x<z.x+z.w+14;
const tirar=si=>[raiz,IN,visor].forEach(e=>e.classList.toggle('tirando',si));
function empezar(e,quien){preparar();tirando={...agarre,corria:!V.paused};V.pause();tirar(true);quien.setPointerCapture(e.pointerId)}
function arrastrar(e){
  const t=dentro((e.clientX-tirando.dx-tirando.z.x)/tirando.z.w*total); if(t===quiere)return; quiere=t;avanzar(t);
  if(proxy?.readyState>1){if(!proxy.seeking)proxy.currentTime=t}else if(V.readyState&&!V.seeking&&alcanza(t))V.currentTime=t;
  clearTimeout(calma);calma=setTimeout(()=>llevar(t),170);
}
function soltar(){
  agarre=null; if(!tirando)return; const{corria,clic}=tirando; tirando=null;tirar(false);clearTimeout(calma);recien=true;setTimeout(()=>recien=false);llevar(quiere,corria||clic);
}
IN.addEventListener('pointerenter',preparar);
IN.addEventListener('pointerdown',e=>{
  if(angosto.matches||e.button||!e.isPrimary||!caps.length)return;
  const suya=MA.contains(e.target),riel=e.target===RI,z=zona(); if(!suya&&!enZona(z,e.clientX))return;       // sobre las palabras y los tiempos, un clic es solo un clic
  quiere=marcado; agarre={x:e.clientX,z,dx:suya?e.clientX-z.x-z.w*Math.min(1,marcado/total):0,clic:!suya&&!riel};
  if(suya)empezar(e,MA);else if(riel||e.pointerType==='mouse'){empezar(e,riel?MA:IN);arrastrar(e)}                // con el dedo, sobre las filas, se espera: puede ser para bajar por la página
});
IN.addEventListener('pointermove',e=>{
  if(!agarre)return; const lejos=Math.abs(e.clientX-agarre.x)>4;
  if(tirando){if(lejos)tirando.clic=false;arrastrar(e)}else if(lejos&&e.buttons&1){agarre.clic=false;empezar(e,IN);arrastrar(e)}});
['pointerup','pointercancel','lostpointercapture'].forEach(n=>IN.addEventListener(n,soltar));
MA.onfocus=preparar;
MA.onkeydown=e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:10,PageDown:-10,Home:-1e4,End:1e4}[e.key];if(!d)return;e.preventDefault();llevar(dentro(marcado+d*(e.shiftKey?5:1)),!V.paused)};
indice=lista=>{
  total=lista[lista.length-1].hasta;MA.setAttribute('aria-valuemin',0);MA.setAttribute('aria-valuemax',Math.floor(total));
  caps=lista.map(c=>{const dura=c.hasta-c.desde,tramo=el('i',{className:'tramo',ariaHidden:'true'}),
      b=el('button',{type:'button'},el('span',{ariaHidden:'true'}),el('span',{className:'t2',ariaHidden:'true'}),tramo,el('small',{ariaHidden:'true',textContent:reloj(Math.round(dura))}));
    Object.entries({'--d':dura,'--a':c.desde/total,'--z':c.hasta/total}).forEach(([k,v])=>b.style.setProperty(k,v));
    // la palabra y el tiempo llevan al comienzo de la parte; la cascada, al punto que se toca
    b.onclick=e=>{if(recien)return;const z=!angosto.matches&&e.detail&&zona();llevar(dentro(z&&enZona(z,e.clientX)?(e.clientX-z.x)/z.w*total:c.desde+.05),true)};
    return{...c,b}}); IN.replaceChildren(RI,MA,...caps.map(c=>c.b));
  const f=()=>{caps.forEach(c=>{const n=de(c,'nombre');c.b.dataset.t=n;c.b.ariaLabel=`${n}, ${Math.round(c.hasta-c.desde)} ${fr('seg')}`;c.b.querySelectorAll('span').forEach(s=>pon(s,n))});MA.firstChild.textContent='';avanzar(marcado)};
  f();alIdioma.push(f);
};}

/* ---------- trabajos ---------- */

const mira=new IntersectionObserver(es=>es.forEach(e=>{e.target._v=e.isIntersecting;mover(e.target)}),{threshold:.45});
const mover=v=>v._v&&!pausado?v.play().catch(()=>{}):v.pause();
const videos=()=>{$$('.pieza video').forEach(mover);rodar()};
const FILTROS={todo:()=>true,vertical:o=>o.formato==='vertical',horizontal:o=>o.formato!=='vertical',animacion:o=>/^(Motion|3D|Storyboard)$/.test(o.tipo),color:o=>/color/i.test(o.rol),cine:o=>o.tipo==='Cine y TV'};
function tarjeta(o){
  const v=el('video',{muted:true,loop:true,playsInline:true,preload:'none',poster:o.poster,src:o.loop});v.setAttribute('muted','');v.setAttribute('playsinline','');mira.observe(v);
  const h=el('h3'),s=el('small'),b=el('button',{type:'button',className:'pieza'},el('span',{className:'marco'},v),h,s);b.onclick=()=>abrir(o);o.b=b;
  const f=()=>{pon(h,de(o,'titulo'));pon(s,`${de(o,'cliente')||o.productora||de(o,'tipo')}, ${de(o,'ano')}. ${de(o,'rol')}.${o.duracion?` ${fr('dura')}\u00a0${o.duracion}.`:''}`)};f();alIdioma.push(f);return b}
function filtrar(f){filtro=f;lista=obras.filter(FILTROS[f]);obras.forEach(o=>o.b.hidden=!lista.includes(o));
  $('#verticales').hidden=!lista.some(o=>o.formato==='vertical');$('#horizontales').hidden=!lista.some(o=>o.formato!=='vertical');const n=lista.filter(FILTROS.horizontal).length;$('#horizontales').classList.toggle('todo',f==='todo');$('#horizontales').classList.toggle('pares',f!=='todo'&&n%3>0&&n%2===0);const v=lista.length-n;$('#verticales').style.cssText=`--cu:${v>6?6.4:Math.max(v,1)};--hu:${Math.min(6,Math.max(v-1,0))}`;$('#verticales').scrollLeft=0;guiar();
  [...$('#filtros').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===f))}
function pintarObras(){
  $('#verticales').replaceChildren(...obras.filter(FILTROS.vertical).map(tarjeta));$('#horizontales').replaceChildren(...obras.filter(FILTROS.horizontal).map(tarjeta));
  $('#filtros').replaceChildren(...Object.keys(FILTROS).map(k=>{const b=el('button',{type:'button'});b.dataset.f=k;b.onclick=()=>filtrar(k);const f=()=>pon(b,fr(k));f();alIdioma.push(f);return b}));filtrar('todo')}

// si el servidor no permite avanzar dentro del video, se baja entero y sigue donde iba
function completo(v){v.addEventListener('loadedmetadata',async()=>{if(v.seekable.length&&v.seekable.end(v.seekable.length-1)>0)return;
  try{const u=URL.createObjectURL(await(await fetch(v.src+'?completo')).blob());if(!v.isConnected)return URL.revokeObjectURL(u);const t=v.currentTime,p=v.paused;v.addEventListener('loadedmetadata',()=>{v.currentTime=t;if(!p)v.play().catch(()=>{})},{once:true});v.src=u}catch{}},{once:true})}

/* carrusel de verticales: flechas, tramos y arrastre con el mouse, sin barra del navegador */
const C=$('#verticales'),G=$('#guia');
function guiar(){const n=[...C.children].filter(b=>!b.hidden).length,hay=!C.hidden&&C.scrollWidth>C.clientWidth+4;G.classList.toggle('hay',hay);if(!hay)return;
  for(const d of $('#tramos').children)if(d.children.length!==n)d.replaceChildren(...Array.from({length:n},()=>el('b')));
  const a=C.scrollLeft/C.scrollWidth*100,b=(C.scrollLeft+C.clientWidth)/C.scrollWidth*100,t=$('#tramos').style;t.setProperty('--a',a+'%');t.setProperty('--b',b+'%');
  $('#g-ant').disabled=C.scrollLeft<6;$('#g-sig').disabled=C.scrollLeft+C.clientWidth>C.scrollWidth-6}
const correr=d=>{const p=[...C.children].find(b=>!b.hidden);C.scrollBy({left:d*(p.offsetWidth+14)*Math.max(1,Math.floor(C.clientWidth/(p.offsetWidth+14))),behavior:quieto.matches?'auto':'smooth'})};
$('#g-ant').onclick=()=>correr(-1);$('#g-sig').onclick=()=>correr(1);C.addEventListener('scroll',guiar,{passive:true});
let toma=null;
C.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0&&C.scrollWidth>C.clientWidth)toma={x:e.clientX,s:C.scrollLeft,m:0}});
addEventListener('pointermove',e=>{if(!toma)return;const d=e.clientX-toma.x;if(Math.abs(d)>5){toma.m=1;C.classList.add('toma')}if(toma.m)C.scrollLeft=toma.s-d});
addEventListener('pointerup',()=>{if(toma?.m){C.addEventListener('click',e=>{e.stopPropagation();e.preventDefault()},{capture:true,once:true});setTimeout(()=>C.classList.remove('toma'),60)}toma=null});
C.addEventListener('dragstart',e=>e.preventDefault());

/* ficha con el video completo */
const D=$('#ficha');
function abrir(o){actual=lista.indexOf(o);D.classList.toggle('v',o.formato==='vertical');
  // primero el archivo completo del sitio; si no hay, Vimeo; si no, YouTube (campo "youtube", o el enlace). "desde" y "hasta" muestran solo un tramo.
  // YouTube rechaza el reproductor (error 153) si la página no dice de dónde viene: por eso va referrerPolicy
  let m; const yt=o.youtube||/[?&]v=([\w-]{11})/.exec(o.enlace||'')?.[1], marco=src=>el('iframe',{src,referrerPolicy:'strict-origin-when-cross-origin',allow:'autoplay; fullscreen; picture-in-picture',title:de(o,'titulo')}),
    tubo=()=>marco(`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0${o.desde?`&start=${o.desde}`:''}${o.hasta?`&end=${o.hasta}`:''}${o.bucle?`&loop=1&playlist=${yt}`:''}`);
  if(o.video){m=el('video',{src:o.video,poster:o.poster,controls:true,playsInline:true,preload:'auto',autoplay:true,loop:!!o.bucle,muted:V.muted});m.setAttribute('playsinline','');m.onvolumechange=()=>{if(m.isConnected)V.muted=m.muted};completo(m);if(yt)m.onerror=()=>{if(m.isConnected)m.replaceWith(tubo())}}   // si el archivo no carga, aparece la versión de YouTube
  else if(/^\d+$/.test(o.vimeo||''))m=marco(`https://player.vimeo.com/video/${o.vimeo}?autoplay=1&dnt=1`);
  else if(yt)m=tubo();
  else m=el('img',{src:o.poster,alt:''});
  $('#f-media').replaceChildren(m);$('#f-titulo').textContent=de(o,'titulo');$('#f-desc').textContent=de(o,'texto');
  $('#f-datos').replaceChildren(...[['rol',de(o,'rol')],['duracion',o.duracion],['habla',idioma==='en'&&o.en?.habla],['cliente',de(o,'cliente')],['productora',o.productora],['tipo',de(o,'tipo')],['ano',de(o,'ano')]].filter(r=>r[1]).map(r=>el('div',{},el('dt',{textContent:fr(r[0])}),el('dd',{textContent:r[1]}))));
  $('#f-enlace').replaceChildren(/^https:/.test(o.enlace||'')?el('a',{href:o.enlace,target:'_blank',rel:'noopener',textContent:fr('yt')}):'');
  if(!D.open){D.showModal();V.pause()} D.scrollTop=0}
const pasar=d=>abrir(lista[(actual+d+lista.length)%lista.length]);
$('#f-ant').onclick=()=>pasar(-1);$('#f-sig').onclick=()=>pasar(1);$('.cerrar').onclick=()=>D.close();
D.onclick=e=>{if(e.target===D)D.close()};D.onclose=()=>{$('#f-media').replaceChildren();(vieneDePortada?ET:lista[actual]?.b)?.focus({preventScroll:true});vieneDePortada=false;mano=performance.now()+2500;rodar()};alIdioma.push(nombrarClip);
D.onkeydown=e=>{if(e.target.tagName==='VIDEO')return;if(e.key==='ArrowRight')pasar(1);if(e.key==='ArrowLeft')pasar(-1)};

/* ---------- experiencia ---------- */
function linea(xs){
  const hoy=new Date(),mes=s=>{const[a,m]=s.split('-').map(Number);return a*12+m-1},ini=Math.floor(Math.min(...xs.map(j=>mes(j.desde)))/12)*12,anos=hoy.getFullYear()-ini/12+1,fin=anos*12;
  const pc=n=>n/fin*100+'%', T=$('#detalle'), ol=$('#lineas'); let tocada=false;
  const r=el('div');for(let a=0;a<anos;a++){const y=String(ini/12+a),s=el('span',{},el('s',{textContent:y.slice(0,2)}),y.slice(2));s.style.left=pc(a*12);r.append(s)}$('#regla').replaceChildren(r);
  ol.replaceChildren(...xs.map((j,n)=>{const a=mes(j.desde)-ini,b=(j.hasta?mes(j.hasta):hoy.getFullYear()*12+hoy.getMonth())-ini+1,c=el('i',{className:j.hasta?'':'hoy'});c.style.left=pc(a);c.style.width=pc(b-a);
    const p=el('div',{className:'pista',ariaHidden:'true'},c);p.style.setProperty('--anos',anos);
    const cargo=el('b'),texto=el('span'),dentro=el('div',{},el('p',{},cargo,' ',texto)),mas=el('div',{className:'mas',id:'exp-'+n},dentro),ver=/^https:/.test(j.enlace||'')&&el('a',{href:j.enlace,target:'_blank',rel:'noopener'});if(ver)dentro.append(ver);
    const bt=el('button',{type:'button'}),per=el('p',{className:'periodo'}),li=el('li',{},el('div',{},el('h3',{},bt),per),p,el('div',{className:'flecha',ariaHidden:'true'},el('i',{textContent:'↓'})),mas);
    bt.setAttribute('aria-controls',mas.id);bt.onclick=()=>{tocada=true;abrirFila(li,!li.classList.contains('abierta'));rotular()};
    const f=()=>{pon(bt,de(j,'lugar'));pon(per,de(j,'periodo'));pon(cargo,de(j,'cargo')+'.');pon(texto,de(j,'texto'));if(ver)pon(ver,fr('yt'))};f();alIdioma.push(f);return li}));
  const todas=[...ol.children];
  function abrirFila(li,si){li.classList.remove('asoma');li.classList.toggle('abierta',si);li.querySelector('.mas').inert=!si;li.querySelector('button').setAttribute('aria-expanded',si)}
  function rotular(){const si=todas.every(l=>l.classList.contains('abierta'));pon(T,fr(si?'comprimir':'extender'));T.setAttribute('aria-expanded',si)}
  T.onclick=()=>{tocada=true;const si=!todas.every(l=>l.classList.contains('abierta'));todas.forEach(l=>abrirFila(l,si));rotular()};
  todas.forEach(l=>abrirFila(l,!angosto.matches));rotular();alIdioma.push(rotular);
  // al llegar a la sección, las filas cerradas asoman su texto una tras otra
  new IntersectionObserver(e=>{if(!e[0].isIntersecting||tocada||pausado)return;todas.filter(l=>!l.classList.contains('abierta')).forEach((l,i)=>{setTimeout(()=>tocada||l.classList.add('asoma'),250+i*130);setTimeout(()=>l.classList.remove('asoma'),950+i*130)})},{threshold:.6}).observe(ol);
}

/* ---------- rueda de color: cuatro paletas ---------- */
const PALETAS=[{id:'pabellon',es:'Pabellón',en:'Scrubs',c:['#0A2B1D','#BDEBF0','#F08BAE','#E4377A']},{id:'lima',es:'Lima',en:'Lime',c:['#0A2B1D','#CBF23C','#B9A9FF','#6A3DF0']},{id:'mostaza',es:'Mostaza',en:'Mustard',c:['#0A2B1D','#EDB02F','#F5AFC2','#D4335F']},{id:'lila',es:'Lila',en:'Lilac',c:['#2B0509','#A79DFF','#E4E600','#FF2B14']}];
const RU=$('#rueda'),RS=$('#d-color'); let elegida=0,giro=0,agarre=null,arrastro=false;
{const u=Math.PI/180,p=(r,a)=>`${(200+r*Math.cos(a*u)).toFixed(2)} ${(250+r*Math.sin(a*u)).toFixed(2)}`,s=(o,n,a,b,c)=>`<path style="fill:${c}" d="M${p(o,a)}A${o} ${o} 0 0 1 ${p(o,b)}L${p(n,b)}A${n} ${n} 0 0 0 ${p(n,a)}Z"/>`;
RS.innerHTML='<g class="giro">'+PALETAS.map((P,i)=>`<g class="q" data-q="${i}" transform="rotate(${i*90} 200 250)">${[0,1,2].map(k=>s(228,140,-133+k*29,-133+(k+1)*29-1,P.c[k])).join('')}${Array.from({length:9},(_,k)=>s(134,90,-133+k*9.67,-133+(k+1)*9.67-1,`color-mix(in oklab,${P.c[k<5?1:2]},${P.c[k<5?2:3]} ${(k<5?k:k-5)*25}%)`)).join('')}${s(84,34,-133,-47,P.c[3])}</g>`).join('')+'</g><path class="t" d="M184 0h32v14l-16 16l-16-16z"/>'}
const girar=()=>RS.querySelector('.giro').style.transform=`rotate(${giro}deg)`;
const centro=()=>new DOMPoint(200,250).matrixTransform(RS.getScreenCTM());
const angulo=e=>{const c=centro();return Math.atan2(e.clientY-c.y,e.clientX-c.x)*180/Math.PI};
const nombrarPaleta=()=>{const n=PALETAS[elegida][idioma];RU.ariaLabel=`${fr('rueda')} ${n}`};
function paleta(i){elegida=i;raiz.dataset.paleta=PALETAS[i].id;$('meta[name=theme-color]').content=getComputedStyle($('.portada')).backgroundColor;[...RS.querySelectorAll('.q')].forEach(q=>q.classList.toggle('si',+q.dataset.q===i));nombrarPaleta()}
function elegir(i){                                      // i: 0 a 3; gira por el camino más corto
  const base=Math.round(-giro/90);let d=((i-base)%4+4)%4;if(d===3)d=-1;const g=-(base+d)*90;
  if(i===elegida||ocupado){giro=i===elegida?g:-Math.round(-giro/90)*90;girar();return}
  const c=centro();transicion('paleta',()=>{giro=g;girar();paleta(i)},{x:c.x,y:c.y})}
RU.addEventListener('pointerdown',e=>{if(e.button)return;agarre={a:angulo(e),g:giro,m:0};arrastro=false});
addEventListener('pointermove',e=>{if(!agarre)return;let d=angulo(e)-agarre.a;d=((d+540)%360)-180;if(Math.abs(d)>4)agarre.m=1;if(agarre.m){RU.classList.add('gira');giro=agarre.g+d;girar()}});
const soltar=()=>{if(agarre?.m){arrastro=true;setTimeout(()=>arrastro=false,80);RU.classList.remove('gira');elegir(((Math.round(-giro/90)%4)+4)%4)}agarre=null};
addEventListener('pointerup',soltar);addEventListener('pointercancel',soltar);
RU.onclick=e=>{if(arrastro){arrastro=false;return}const q=e.detail&&e.target.closest?.('.q'),i=q?+q.dataset.q:-1;elegir(i>=0&&i!==elegida?i:(elegida+1)%4)};
RU.onkeydown=e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(d){e.preventDefault();elegir((elegida+d+4)%4)}};
alIdioma.push(nombrarPaleta);

/* ---------- dibujos de herramientas ---------- */
{
const forma=(x,y,w,h,c)=>`<path class="${c}" d="M${x} ${y+h}V${y+12}Q${x} ${y} ${x+12} ${y}H${x+w}V${y+h-10}L${x+w-10} ${y+h}Z"/>`;
const punto=(svg,e)=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());     // de la pantalla al dibujo
const bucle=f=>{let va=false,previo=0;const t=n=>{const dt=Math.min(.05,(n-previo)/1000);previo=n;if(f(dt)===false)va=false;else requestAnimationFrame(t)};return()=>{if(!va){va=true;previo=performance.now();requestAnimationFrame(t)}}};
const tactil=!matchMedia('(hover:hover)').matches;

// un solo contexto de audio para todo; se crea con el primer toque, como piden los navegadores
let AC,salida;const encender=()=>{if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();salida=AC.createDynamicsCompressor();salida.connect(AC.destination)}return AC.state==='running'};

// edición: pistas con clips cortados y un cabezal que sigue al mouse o al dedo
const SE=$('#d-edicion'),pistas=[[[-20,150],[140,70],[222,190],[424,96],[532,300]],[[40,230],[282,60],[354,250],[616,220]],[[-20,90],[82,310],[404,120],[536,60],[608,240]],[[120,160],[292,300],[604,90]]];
SE.innerHTML=pistas.map((f,i)=>f.map(([x,w],k)=>{const y=18+i*54;return (i+k)%4===1?forma(x,y,w-6,46,'m'):i===2?`<g>${forma(x,y,w-6,46,'t')}${Array.from({length:Math.max(0,Math.floor((w-30)/10))},(_,n)=>{const h=6+26*Math.abs(Math.sin(n*1.7+k*2)*Math.cos(n*.6));return`<rect class="f" x="${x+14+n*10}" y="${y+23-h/2}" width="4" height="${h}"/>`}).join('')}</g>`:forma(x,y,w-6,46,'t')}).join('')).join('')+'<g class="cab"><path class="f" d="M-7 0h14v240h-14z"/><path class="t" d="M-2 0h4v240h-4zM-12 0h24v14l-12 12l-12-12z"/></g>';
const cab=SE.querySelector('.cab');let cx=0,cm=150,tocado=false;
const llevar=bucle(()=>{cx+=(cm-cx)*.28;if(Math.abs(cm-cx)<.2)cx=cm;cab.setAttribute('transform',`translate(${cx.toFixed(1)} 0)`);return cx!==cm});
const seguir=e=>{const fin=punto(SE,{clientX:SE.getBoundingClientRect().right,clientY:0}).x;cm=Math.min(fin-12,Math.max(12,punto(SE,e).x));tocado=true;llevar()};
SE.addEventListener('pointerdown',seguir);SE.addEventListener('pointermove',seguir);llevar();

// animación: tres fotogramas clave sobre el piso. Entre uno y otro la pelota cae con gravedad constante:
// mientras más separados, más dura el salto y más alto llega.
const SA=$('#d-animacion'),K=[0,0,0],PISO=176,RP=24,VEL=205,GR=.0058,LEJOS=158,CERCA=46;let LI=28,LD=372;
SA.innerHTML='<path class="s arco" style="stroke-width:2;stroke-dasharray:3 7"/><g class="rastro"></g><path class="t" d="M0 200h400v3H0z"/><g class="bola"><circle class="m" r="24"/></g>'+K.map((_,i)=>`<g class="clave" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="400" data-i="${i}"><path fill="transparent" d="M-24 -20h48v44h-48z"/><path class="t rombo" d="M0 -15l15 15l-15 15l-15-15z"/></g>`).join('');
const arco=SA.querySelector('.arco'),rastro=SA.querySelector('.rastro'),bola=SA.querySelector('.bola'),claves=[...SA.querySelectorAll('.clave')];
const alto=i=>GR*(K[i+1]-K[i])**2, dura=()=>[(K[1]-K[0])/VEL,(K[2]-K[1])/VEL];
function donde(t){const[a,b]=dura(),i=t<a?0:1,d=i?b:a,u=Math.min(1,Math.max(0,(i?t-a:t)/d)),h=alto(i);return{x:K[i]+(K[i+1]-K[i])*u,y:PISO-4*h*u*(1-u),vy:-4*h*(1-2*u)/d,a,b}}
function trazar(){
  arco.setAttribute('d',`M${K[0]} ${PISO}Q${(K[0]+K[1])/2} ${PISO-2*alto(0)} ${K[1]} ${PISO}Q${(K[1]+K[2])/2} ${PISO-2*alto(1)} ${K[2]} ${PISO}`);
  const[a,b]=dura(),T=a+b,n=Math.max(4,Math.round(T/.095));             // cuadros a intervalos iguales: se juntan arriba y se separan al caer
  rastro.innerHTML=Array.from({length:n},(_,i)=>{const p=donde(T*i/n);return`<circle class="t" style="opacity:${(.08+.3*i/n).toFixed(2)}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${RP}"/>`}).join('');
  claves.forEach((c,i)=>{c.setAttribute('transform',`translate(${K[i]} 221)`);c.setAttribute('aria-valuenow',Math.round(K[i]))});
}
function posar(t){
  const p=donde(t),T=p.a+p.b,golpe=s=>Math.exp(-(((t-s)/.045)**2)),fin=t-T;
  let ap=Math.max(golpe(0),golpe(p.a)), v=Math.min(1,Math.abs(p.vy)/800), est=1+.2*v*v*(1-ap), sq=1-.3*ap;
  if(fin>0){est=1;sq=1-.3*Math.exp(-fin*8)*Math.cos(fin*26)-.26*Math.max(0,1-Math.abs(fin-.62)/.13)}             // aterriza, se acomoda y se agacha para volver a saltar
  const ang=fin>0?0:Math.atan2(p.vy,VEL)*180/Math.PI;
  bola.setAttribute('transform',`translate(${p.x.toFixed(2)} ${(p.y+RP*(1-sq)).toFixed(2)}) scale(${(1/sq).toFixed(3)} ${sq.toFixed(3)}) rotate(${ang.toFixed(1)}) scale(${est.toFixed(3)} ${(1/est).toFixed(3)})`);
}
let ta=9,mueve=null;const cajaA=SA.closest('.fichas>div');
const saltar2=bucle(dt=>{const[a,b]=dura(),T=a+b;ta+=dt;if(ta>T+.75){if(mueve||(cajaA.classList.contains('va')&&!pausado))ta=0;else{posar(T+.4);return false}}posar(ta)});
const correrClave=(i,x)=>{const a=i?Math.max(K[i-1]+CERCA,i<2?K[i+1]-LEJOS:0):Math.max(LI,K[1]-LEJOS),b=i<2?Math.min(K[i+1]-CERCA,i?K[i-1]+LEJOS:400):Math.min(LD,K[1]+LEJOS);K[i]=Math.min(b,Math.max(a,x));trazar();saltar2()};
SA.addEventListener('pointerdown',e=>{const p=punto(SA,e),i=K.map(k=>Math.abs(k-p.x)).reduce((m,d,i,l)=>d<l[m]?i:m,0);if(Math.abs(K[i]-p.x)>44||p.y<150&&!e.target.closest('.clave'))return;mueve={i,d:K[i]-p.x};claves[i].classList.add('toma');SA.setPointerCapture(e.pointerId)});
SA.addEventListener('pointermove',e=>{if(mueve)correrClave(mueve.i,punto(SA,e).x+mueve.d)});
const dejar=()=>{if(mueve)claves[mueve.i].classList.remove('toma');mueve=null};SA.addEventListener('pointerup',dejar);SA.addEventListener('pointercancel',dejar);
SA.addEventListener('keydown',e=>{const c=e.target.closest?.('.clave'),d={ArrowRight:8,ArrowUp:8,ArrowLeft:-8,ArrowDown:-8}[e.key];if(c&&d){e.preventDefault();ta=Math.min(ta,9);correrClave(+c.dataset.i,K[+c.dataset.i]+d);if(ta>dura()[0]+dura()[1])ta=0}});
// los límites son lo que se alcanza a ver del dibujo; al cambiar de tamaño se conserva la proporción
function encuadrar(){const c=SA.getBoundingClientRect();if(!c.width)return;const a=punto(SA,{clientX:c.left,clientY:c.top}).x+30,b=punto(SA,{clientX:c.right,clientY:c.top}).x-30,m=(a+b)/2,w=Math.min(b-a,262)/2,f=K[2]?K.map(k=>(k-LI)/(LD-LI)):null;
  if(f){K.forEach((_,i)=>K[i]=a+f[i]*(b-a));if(Math.max(K[1]-K[0],K[2]-K[1])>LEJOS||Math.min(K[1]-K[0],K[2]-K[1])<CERCA)K.splice(0,3,m-w,m+w*.2,m+w)}else K.splice(0,3,m-w,m+w*.2,m+w);LI=a;LD=b;trazar()}
encuadrar();addEventListener('resize',encuadrar);posar(dura()[0]+dura()[1]+.4);
const nombrarClaves=()=>claves.forEach((c,i)=>c.setAttribute('aria-label',`${fr('clave')} ${i+1}`));nombrarClaves();alIdioma.push(nombrarClaves);

// cámara: diafragma. Cada hoja es la prolongación de un lado del heptágono, así que hojas y centro se mueven juntos
const SC=$('#d-camara'),RC=96;
SC.innerHTML='<circle class="t" cx="200" cy="120" r="96"/><path class="m hueco"/>'+Array.from({length:7},()=>'<path class="hoja"/>').join('')+[[60,14,1,1],[340,14,-1,1],[60,226,1,-1],[340,226,-1,-1]].map(([x,y,a,b])=>`<path class="s" style="stroke-width:6" d="M${x+34*a} ${y}H${x}V${y+34*b}"/>`).join('');
const hueco=SC.querySelector('.hueco'),hojas=[...SC.querySelectorAll('.hoja')];let ap=1,aim=1,vap=0,reloj=0;
function diafragma(){
  const r=62*ap,g=(1-ap)*1.25,V=Array.from({length:7},(_,i)=>{const a=i/7*Math.PI*2-Math.PI/2+g;return[r*Math.cos(a),r*Math.sin(a)]}),s=([x,y])=>`${(200+x).toFixed(2)} ${(120+y).toFixed(2)}`;
  hueco.setAttribute('d','M'+V.map(s).join('L')+'Z');
  V.forEach((v,i)=>{const w=V[(i+6)%7],l=Math.hypot(v[0]-w[0],v[1]-w[1]),d=[(v[0]-w[0])/l,(v[1]-w[1])/l],k=v[0]*d[0]+v[1]*d[1],t=-k+Math.sqrt(k*k-(r*r-RC*RC));hojas[i].setAttribute('d',`M${s(v)}L${s([v[0]+d[0]*t,v[1]+d[1]*t])}`)});
}
diafragma();const cajaC=SC.closest('.fichas>div'),DI=$('#disparo'),destello=el('div',{id:'destello',ariaHidden:'true'});document.body.append(destello);let foto=-1,desde=1;
const enfocar=bucle(dt=>{const va=cajaC.classList.contains('va')&&!pausado;
  if(foto>=0){foto+=dt;if(foto<.08)ap=desde+(.03-desde)*foto/.08;else if(foto<.22)ap=.03;vap=foto<.22?0:vap;if(foto>.9){foto=-1;reloj=1.3}}       // el diafragma se cierra de golpe y vuelve a abrir
  if(foto<0||foto>=.22){reloj=va&&foto<0?reloj+dt:foto<0?0:reloj;aim=va&&foto<0&&reloj%2.4<1.25?.26:1;vap+=((aim-ap)*90-vap*13)*dt;ap=Math.min(1.04,Math.max(.03,ap+vap*dt))}
  if(!va&&foto<0&&Math.abs(1-ap)<.002&&Math.abs(vap)<.01){ap=1;vap=0;diafragma();return false}diafragma()});
// disparo: 0,9 segundos en total. Un solo destello por foto, y ninguno si la persona pidió menos movimiento
let clac=null;                                             // grabación de una cámara real (créditos en sonidos/LEEME.txt); se prepara antes del primer toque
function grabacion(u,listo){fetch(u).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,44100).decodeAudioData(b,listo,()=>{})).catch(()=>{})}
grabacion('sonidos/obturador.wav',x=>clac=x);
function obturador(){if(!clac)return;const o=AC.createBufferSource(),g=AC.createGain();o.buffer=clac;g.gain.value=.9;o.connect(g).connect(salida);o.start()}
DI.onclick=()=>{
  if(foto>=0)return;desde=ap;foto=0;enfocar();
  if(encender())obturador();else AC.resume().then(obturador).catch(()=>{});
  if(!quieto.matches)destello.animate([{opacity:0,offset:0},{opacity:0,offset:.055},{opacity:1,offset:.1},{opacity:1,offset:.24,easing:'cubic-bezier(.25,.6,.4,1)'},{opacity:0,offset:1}],{duration:900});
};

// audio: una sola onda continua que se toca. De izquierda a derecha recorre ocho notas, de do a do, con un sintetizador;
// cada nota mueve la onda a su manera, desde el punto exacto donde se aprieta
const TE=$('#teclado'),SO=$('#d-audio'),cajaO=TE.closest('.fichas>div'),NB=40,HZ=[261.63,293.66,329.63,349.23,392,440,493.88,523.25];
const base=Array.from({length:NB},(_,i)=>16+176*Math.abs(Math.sin(i*.45)*Math.cos(i*.17+.4))*(.62+.38*Math.sin(i*2.3)**2));
SO.innerHTML=base.map((h,i)=>`<rect x="${i*10+2}" y="${120-h/2}" width="6" height="${h}"/>`).join('');
const barras=[...SO.children],tinte=barras.map(()=>-1);let voces=[],ultima=-1,pendiente=-1,pulso=0,anima=0,cerca=0,cercaVa=0,px=0,pxVa=0;
const teclas=HZ.map((_,k)=>{const b=el('button',{type:'button',tabIndex:k?-1:0});b.dataset.k=k;b.style.left=k*12.5+'%';return b});TE.append(...teclas);
const camp=(u,a)=>Math.exp(-((u/a)**2)),azar=(i,n)=>{const s=Math.sin(i*127.1+n*311.7)*43758.5453;return s-Math.floor(s)};
const GESTO=[                                            // i: barra, u: distancia al punto tocado, T: segundos
  {r:1.9,f:(i,u,T)=>camp(u,13)*(.6+.45*Math.cos(T*9))},                                                                 // oleada ancha y lenta
  {r:1.3,f:(i,u,T,x)=>{const L=NB-1,c=(x+T*42)%(2*L),p=c>L?2*L-c:c;return 1.15*camp(i-p,2.6)+.4*camp(i-p+(c>L?-7:7),3.2)}},  // pulso que viaja y rebota en el borde
  {r:2.1,f:(i,u,T)=>Math.abs(u)<T*48+2?Math.max(0,Math.cos(Math.abs(u)*.8-T*20))*Math.exp(-Math.abs(u)/12)*1.15:0},      // anillos hacia los dos lados
  {r:1.9,f:(i,u,T)=>(1-1.75*camp(u,4.6))*camp(u,16)*(.75+.3*Math.cos(T*13))},                                           // se hunde al centro y sube alrededor
  {r:2.3,f:(i,u,T)=>camp(u,10)*(.55+(i%2?.55:-.55)*Math.cos(T*15))},                                                    // pares e impares se turnan
  {r:2.5,f:(i,u,T)=>1.4*camp(u,1.3+T*6)*Math.abs(Math.cos(T*10))},                                                      // aguja que rebota y se abre
  {r:2.1,f:(i,u,T)=>{const n=Math.floor(T*20),m=T*20-n;return 1.35*camp(u,13)*(azar(i,n)*(1-m)+azar(i,n+1)*m)**2.2}},    // chispas
  {r:1.9,f:(i,u,T)=>1.3*camp(u,17)*Math.max(0,Math.sin(i*.95+T*24)*Math.sin(i*.31-T*8))}];                              // dos ondas que se cruzan
const vibrar=bucle(dt=>{
  pulso+=dt;const va=cajaO.classList.contains('va')&&!pausado?1:0;anima+=(va-anima)*Math.min(1,dt*5);cerca+=(cercaVa-cerca)*Math.min(1,dt*9);px+=(pxVa-px)*Math.min(1,dt*14);
  voces.forEach(v=>v.T+=dt);voces=voces.filter(v=>Math.exp(-v.T*GESTO[v.k].r)>.012);
  const E=voces.map(v=>Math.min(1,v.T/.03)*Math.exp(-v.T*GESTO[v.k].r)),act=Math.min(1,E.reduce((a,b)=>Math.max(a,b),0));
  barras.forEach((b,i)=>{
    let F=0,q=0;voces.forEach((v,n)=>{const f=GESTO[v.k].f(i,i-v.x,v.T,v.x)*E[n];F+=f;q+=Math.abs(f)});
    const h=base[i]*(1-.6*act)*(1+.2*anima*Math.sin(pulso*2.3+i*.62))+44*cerca*camp(i-px,3.4)*(1-act)+158*F;
    b.style.transform=`scaleY(${(Math.min(232,Math.max(6,h))/base[i]).toFixed(3)})`;
    const c=Math.round(Math.min(1,Math.max((i<13?1:0)*(1-act),q*1.25))*20)*5;if(c!==tinte[i]){tinte[i]=c;b.style.fill=c===0?'var(--t)':c===100?'var(--m)':`color-mix(in oklab,var(--m) ${c}%,var(--t))`}
  });
  if(!voces.length&&!va&&anima<.01&&cerca<.01&&!cercaVa){barras.forEach(b=>b.style.transform='');return false}});
barras.forEach((b,i)=>b.style.fill=i<13?'var(--m)':'var(--t)');
function sonar(k){                                       // dos sierras apenas desafinadas y una cuadrada una octava abajo, con un filtro que se abre y se cierra
  const t=AC.currentTime+.005,hz=HZ[k],br=Math.sqrt(hz/415),f=AC.createBiquadFilter(),g=AC.createGain();f.type='lowpass';f.Q.value=2;
  f.frequency.setValueAtTime(500,t);f.frequency.exponentialRampToValueAtTime(4200*br,t+.05);f.frequency.exponentialRampToValueAtTime(1100*br,t+.9);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.2,t+.018);g.gain.exponentialRampToValueAtTime(.12,t+.35);g.gain.exponentialRampToValueAtTime(.0001,t+1.15);f.connect(g).connect(salida);
  for(const[m,tipo,det,vol]of[[1,'sawtooth',-6,.5],[1,'sawtooth',7,.5],[.5,'square',0,.28]]){const o=AC.createOscillator(),v=AC.createGain();o.type=tipo;o.frequency.value=hz*m;o.detune.value=det;v.gain.value=vol;o.connect(v).connect(f);o.start(t);o.stop(t+1.2)}
}
function tocar(k,x=k*5+2){                               // en el teléfono el sonido se habilita recién al soltar el primer toque: esa nota queda pendiente
  if(encender()){pendiente=-1;sonar(k)}else{pendiente=k;AC.resume().then(()=>{if(pendiente>=0){sonar(pendiente);pendiente=-1}}).catch(()=>{})}
  voces.push({k,x,T:0});if(voces.length>5)voces.shift();vibrar();
}
const lugar=e=>{const r=TE.getBoundingClientRect(),p=(e.clientX-r.left)/r.width;return e.clientY<r.top||e.clientY>r.bottom||p<0||p>=1?null:{k:Math.floor(p*8),x:p*NB-.5}};
TE.addEventListener('pointerdown',e=>{const l=lugar(e);if(e.button||!l)return;ultima=l.k;tocar(l.k,l.x)});
TE.addEventListener('pointermove',e=>{const l=lugar(e);if(!l)return;if(e.pointerType==='mouse'){pxVa=l.x;if(!cercaVa)px=l.x;cercaVa=1;vibrar()}
  if(ultima<0||e.pointerType==='mouse'&&!e.buttons||l.k===ultima)return;ultima=l.k;tocar(l.k,l.x)});
TE.addEventListener('pointerleave',()=>cercaVa=0);
const levantar=()=>{ultima=-1;if(AC&&AC.state!=='running')AC.resume()};addEventListener('pointerup',levantar);addEventListener('pointercancel',levantar);
TE.addEventListener('click',e=>{if(e.detail===0){const b=e.target.closest('button');if(b)tocar(+b.dataset.k)}});        // teclado y lectores de pantalla
TE.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key],b=e.target.closest('button');if(!d||!b)return;e.preventDefault();const n=teclas[Math.min(7,Math.max(0,+b.dataset.k+d))];teclas.forEach(x=>x.tabIndex=x===n?0:-1);n.focus();tocar(+n.dataset.k)});
const nombrarNotas=()=>teclas.forEach((b,k)=>{const n=fr('notas')[k];b.ariaLabel=k===7?`${n} ${fr('agudo')}`:n});nombrarNotas();alIdioma.push(nombrarNotas);

// se mueven al pasar el mouse; en pantallas táctiles, cuando están a la vista
const cajas=$$('.fichas>div'),mover3=(c,si)=>{c.classList.toggle('va',si);if(!si)return;if(c===cajaA){if(ta>dura()[0]+dura()[1])ta=0;saltar2()}if(c===cajaC)enfocar();if(c===cajaO)vibrar();
  if(tactil&&c.contains(SE)&&!tocado){const ida=cm;cm=ida+130;llevar();setTimeout(()=>{if(!tocado){cm=ida;llevar()}},520)}};
if(!tactil)cajas.forEach(c=>{c.onpointerenter=()=>pausado||mover3(c,true);c.onpointerleave=()=>mover3(c,false)});
else{const ver=new IntersectionObserver(es=>es.forEach(e=>mover3(e.target,e.isIntersecting&&!pausado)),{rootMargin:'-32% 0px -32% 0px'});cajas.forEach(c=>ver.observe(c))}
// la rueda se mece una vez al aparecer, para mostrar que gira
const mece=new IntersectionObserver(e=>{if(!e[0].isIntersecting)return;mece.disconnect();if(!pausado)RS.querySelector('.giro').animate([{rotate:'0deg'},{rotate:'-16deg'},{rotate:'9deg'},{rotate:'0deg'}],{duration:1100,delay:250,easing:'ease-in-out'})},{threshold:.7});mece.observe(RU);

// autodestrucción (broma): cuatro segundos de alarma y luz roja, explosión en blanco, corte a negro. Solo vuelve al recargar.
// La luz parpadea dos veces por segundo, bajo el límite de tres que recomiendan las pautas para personas fotosensibles.
const BO=$('#boom');// números de la cuenta, en Wallpoet (licencia OFL): [ancho, trazo] con alto 100
const CIFRAS={4:[121.9,'M121.9 100H101.6V60.5H65.6V40.2H101.6V0H121.9ZM36 40.2H57V60.5H0L36 0.7H59.8Z'],3:[120.5,'M100.7 100H64.8V79.5H98.6V59.8H64.8V40.2H98.6V19.8H64.8V0H100.7L120.5 12V41.6L104.2 49.9L120.5 57.7V88ZM22.5 67.6V79.5H56.3V100H20.5L0 88V67.6ZM0.7 31.7V12L20.5 0H56.3V19.8H22.5V31.7ZM56.3 59.8H34.5V40.2H56.3Z'],2:[119.8,'M0 52.2 19.8 40.2H55.6V59.8H21.1V79.5H54.9V100H0ZM0 31.7V12L19.8 0H55.6V19.8H21.8V31.7ZM119.8 100H64.1V79.5H119.8ZM97.2 59.8H63.4V40.2H97.2V19.8H63.4V0H99.3L119.8 12V47.8Z'],1:[55.6,'M55.6 0V100L35.9 99.8V23.7L0 38.6V16.1L35.9 0H55.6Z']};
let fatal=null,roto=false,llega=()=>{};const lista=new Promise(r=>llega=r);
// alarma de 4 s y explosión de 0,3 s en una sola grabación, para que calcen siempre con la imagen; se baja recién al acercarse al pie
const cerca2=new IntersectionObserver(e=>{if(e[0].isIntersecting){cerca2.disconnect();grabacion('sonidos/autodestruccion.wav',x=>{fatal=x;llega()})}},{rootMargin:'900px'});cerca2.observe(BO);
const espera=ms=>new Promise(r=>setTimeout(r,ms));
// screamer (broma), hecho para apretarlo muchas veces seguidas: cada clic suma un gnomo con su "woo", y se van todos juntos al terminar el último.
// Solo salen gnomos, salvo que alguien lo apriete más de cuatro veces en un segundo: mientras mantenga ese ritmo, uno de cada cinco clics trae el grito,
// que calla y borra a los gnomos en el acto. Después del grito la cuenta parte de cero y todo vuelve a ser gnomos.
{const SU=$('#susto'),caja=el('div',{className:'sustos'});document.body.append(caja);
const crea=(f,n)=>({f,fotos:Array.from({length:n},()=>el('img',{alt:'',decoding:'sync',className:f.split('.')[0]})),son:null,listo:false}),GNOMO=crea('gnomo.webp',14),GRITO=crea('grito.jpg',1);
// el primer gnomo sale al centro y los que siguen, en un lugar al azar (--x, --y): entre varios se elige el más lejano a los últimos, para que siempre se note el nuevo.
// En el computador ocupan todo el alto; en el celular son apenas más chicos y se paran justo encima del botón, sin taparlo.
let cerca=[];
const azar=f=>{const alto=innerHeight>innerWidth?.4:0;let sitio=[0,0],lejos=-1;if(puestos)for(let i=0;i<7;i++){const p=[Math.random()*2-1,Math.random()],d=Math.min(...cerca.map(q=>Math.hypot(p[0]-q[0],(p[1]-q[1])*alto)));if(d>lejos){lejos=d;sitio=p}}
  cerca=puestos?[sitio,...cerca].slice(0,4):[sitio];f.style.setProperty('--x',sitio[0]);f.style.setProperty('--y',sitio[1]);return f};
const lugar=()=>caja.style.setProperty('--zona',Math.max(innerHeight*.6,Math.min(innerHeight,SU.getBoundingClientRect().top-4))+'px');
const traer=s=>s.baja||(s.baja=Promise.all([...s.fotos.map(x=>new Promise(r=>{x.onload=x.onerror=r;x.src='media/'+s.f})),new Promise(r=>grabacion('sonidos/'+s.f.split('.')[0]+'.wav',x=>{s.son=x;r()}))]).then(()=>{s.listo=true}));
const cerca3=new IntersectionObserver(e=>{if(e[0].isIntersecting){cerca3.disconnect();traer(GNOMO);traer(GRITO)}},{rootMargin:'900px'});cerca3.observe(SU);
let golpes=[],antes=-1e9,puestos=0,turno=-1e9,fin=0,corre=false,gritando=false,coro=null,woos=[],abajo=false;
const suena=(s,vol,sale)=>{const o=AC.createBufferSource(),g=AC.createGain();o.buffer=s.son;g.gain.value=vol;o.connect(g);g.connect(sale);o.start()};
const paso=t=>{if(t<fin)return requestAnimationFrame(paso);corre=false;puestos=0;caja.replaceChildren();raiz.classList.remove('gnomos');if(gritando)setTimeout(()=>{gritando=false},250)};
const apretar=async()=>{
  const ahora=performance.now();if(roto||gritando||ahora-antes<35)return;
  antes=ahora;golpes=golpes.filter(t=>ahora-t<1000);golpes.push(ahora);
  const s=golpes.length>4&&Math.random()<1/5?GRITO:GNOMO;if(s===GRITO)golpes=[];
  if(!encender())await Promise.race([AC.resume().catch(()=>{}),espera(300)]);
  if(!s.listo)await Promise.race([traer(s),espera(1500)]);
  if(roto||gritando)return;
  const hay=s.son&&AC.state==='running',ya=AC.currentTime,t=performance.now();raiz.classList.toggle('gnomos',s===GNOMO);
  if(s===GRITO){
    gritando=true;if(coro){coro.gain.setValueAtTime(1,ya);coro.gain.linearRampToValueAtTime(0,ya+.004);coro=null;woos=[]}
    if(hay)suena(s,1,AC.destination);caja.replaceChildren(s.fotos[0]);
  }else{
    // mientras más gnomos suenan juntos, más bajo va cada uno: así el coro nunca tapa al grito
    if(hay){if(!coro){coro=AC.createGain();coro.connect(AC.destination)}woos=woos.filter(x=>x>ya);woos.push(ya+s.son.duration);suena(s,woos.length**-.6,coro)}
    // unas ocho imágenes por segundo como máximo, para que la pantalla no parpadee de más (cada clic suena igual)
    if(t>=turno-100){turno=Math.max(turno,t)+125;if(!puestos)lugar();caja.classList.toggle('juntos',quieto.matches||pausado);caja.append(azar(s.fotos[puestos%14]));puestos++}
  }
  fin=t+(s.son?s.son.duration*1000:300);if(!corre){corre=true;requestAnimationFrame(paso)}
};
// el primer clic espera a que se suelte, para no asustar a quien solo desliza la página; los que siguen responden apenas se baja el dedo o el mouse
SU.onpointerdown=e=>{abajo=!e.button&&performance.now()-antes<900;if(abajo)apretar()};
SU.onclick=e=>{if(!(abajo&&e.detail))apretar()};
SU.onkeydown=e=>{if(e.repeat)e.preventDefault()};}
BO.onclick=async()=>{
  if(roto)return;roto=true;$$('video').forEach(v=>v.muted||v.pause());
  const F=el('div',{id:'fin'}),N=el('canvas',{ariaHidden:'true'}),L=N.getContext('2d'),voz=el('p',{role:'alert'}),calmo=quieto.matches||pausado;F.append(N,voz);document.body.append(F);
  [...document.body.children].forEach(e=>{if(e!==F)e.inert=true});
  if(!encender())await Promise.race([AC.resume().catch(()=>{}),espera(300)]);
  if(!fatal)await Promise.race([lista,espera(1500)]);
  if(fatal&&AC.state==='running'){const o=AC.createBufferSource();o.buffer=fatal;o.connect(AC.destination);o.start(AC.currentTime+.03)}
  voz.textContent=fr('boom4');
  const t0=performance.now()+30,densa=Math.min(2,devicePixelRatio||1),ancho=innerWidth*.98,alto=innerHeight*.98;
  N.width=ancho*densa;N.height=alto*densa;N.style.cssText=`width:${ancho}px;height:${alto}px`;
  const k=Math.min(N.width*.86/Math.max(...Object.values(CIFRAS).map(c=>c[0])),N.height*.74/100);
  const pintar4=(n,color)=>{const[w,d]=CIFRAS[n];L.setTransform(1,0,0,1,0,0);L.clearRect(0,0,N.width,N.height);L.setTransform(k,0,0,k,(N.width-w*k)/2,(N.height-100*k)/2);L.fillStyle=color;L.fill(new Path2D(d))};
  const rojo=getComputedStyle(raiz).getPropertyValue('--peligro').trim()||'#F0140A';let visto='';
  const paso=ahora=>{
    const T=Math.max(0,(ahora-t0)/1000);
    if(T<4){const n=4-Math.floor(T),luz=calmo||T*2%1<.5;F.className=luz?'luz':'';
      if(visto!==n+'|'+luz){visto=n+'|'+luz;N.dataset.n=n;pintar4(n,luz?'#fff':rojo)}}
    else if(T<4.3)F.className=calmo?'negro':'blanco';                                                        // el blanco dura lo mismo que la explosión
    else{F.className='negro';pausado=true;setTimeout(()=>{raiz.classList.add('destruido');$$('video').forEach(v=>v.pause());$('meta[name=theme-color]').content='#000000';AC.close().catch(()=>{});voz.textContent=fr('boom0')},60);return}
    requestAnimationFrame(paso)};
  requestAnimationFrame(paso);
};
}

/* ---------- controles y arranque ---------- */
const P=$('#pausa'),rotulo=()=>{pon(P,fr(pausado?'activar':'pausar'));P.setAttribute('aria-pressed',pausado)};
P.onclick=()=>{pausado=!pausado;rotulo();videos()};rotulo();alIdioma.push(rotulo);
const CO=$('#copiar'),rotuloCo=()=>pon(CO,fr('copiar'));alIdioma.push(rotuloCo);
CO.onclick=async()=>{try{await navigator.clipboard.writeText($('#correo').textContent);CO.textContent=fr('copiado')}catch{getSelection().selectAllChildren($('#correo'));CO.textContent=fr('marcado')}setTimeout(rotuloCo,2200)};
const trae=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.json()});
document.fonts.load('100px Empalme').finally(async()=>{reArmar();requestAnimationFrame(cuadro);
  await Promise.allSettled([
    trae('datos/ingles.json').then(t=>INGLES=t),
    trae('datos/sitio.json').then(s=>{if(s.reel&&s.reel!==V.getAttribute('src'))V.src=s.reel;if(s.reel_poster)V.poster=s.reel_poster;const i=Math.max(0,PALETAS.findIndex(p=>p.id===s.paleta));orden=s.portada||[];giro=-i*90;girar();paleta(i);
      const f=()=>s.formacion&&pon($('#formacion'),de(s,'formacion'));f();alIdioma.push(f);rutaProxy=s.reel_proxy||'';indice(s.capitulos);linea(s.experiencia);
      $('#correo').textContent=s.correo;$('#correo').href='mailto:'+s.correo;$('#wsp').textContent=s.telefono;$('#wsp').href='https://wa.me/'+s.whatsapp;$('#lin').href=s.linkedin;
      if(s.cv){for(const a of [$('#cv'),$('#cvboton')]){a.href=s.cv;a.hidden=false}$('#cvcaja').hidden=false}   // sin archivo en "cv", los dos enlaces al currículum no aparecen
      estirar()}),
    trae('datos/trabajos.json').then(t=>{obras=t;pintarObras()}).catch(()=>$('#horizontales').textContent=fr('error'))]);
  if(obras.length){montarClips();pintar(1)}
  let id='es';try{id=localStorage.getItem('idioma')||'es'}catch{} traducir(id==='en'?'en':'es');
});
addEventListener('resize',reArmar);
}
