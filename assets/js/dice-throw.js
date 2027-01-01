/**
 * dice-throw.js: draws a throw over the whole page with WebGL. No libraries and no pictures: each
 * design is worked out in the shader below. The page stays usable under it; a press ends the throw.
 */
import { D10, sub, dot, cross } from './dice3d.js';
import { planThrow, FRAME } from './dice-physics.js';
import { DESIGNS } from './dice-designs.js';

/* ---------- the die as triangles ---------- */

const EDGES = (() => { // the four edges of a side, seen flat: [inward x, inward y, distance]
  const f = D10.faces[0], right = cross(f.up, f.normal);
  const p = f.idx.map(i => { const d = sub(D10.verts[i], f.center); return [dot(d, right), dot(d, f.up)]; });
  return p.map((a, i) => { const b = p[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], c = -(n[0] * a[0] + n[1] * a[1]); if (c < 0) { n = [-n[0], -n[1]]; c = -c; } return [...n, c]; });
})();
const MESH = (() => {
  const out = [];
  D10.faces.forEach((f, side) => {
    const right = cross(f.up, f.normal);
    for (const k of [0, 1, 2, 0, 2, 3]) {
      const v = D10.verts[f.idx[k]], d = sub(v, f.center);
      out.push(...v, ...f.normal, ...right, ...f.up, dot(d, right), dot(d, f.up), side);
    }
  });
  return new Float32Array(out);
})();
const FLOATS = 15, CORNERS = 60;

/* ---------- shaders ---------- */

const PLACE = `
uniform vec4 uQ; uniform vec3 uPos; uniform vec4 uView; uniform vec2 uMid; uniform float uSize;
vec3 turn(vec3 v){ vec3 t=2.0*cross(uQ.yzw,v); return v+uQ.x*t+cross(uQ.yzw,t); }
vec4 place(vec3 p){ float w=(uView.z-p.z)/uView.z; return vec4(p.xy*uView.w/(uView.xy*.5)+uMid*w,-p.z*.045*w,w); }`;
const DIE_V = `attribute vec3 aPos,aN,aR,aU; attribute vec3 aFlat;
varying vec3 vN,vR,vU,vObj,vEye; varying vec2 vP; varying float vSide;${PLACE}
void main(){ vec3 p=turn(aPos)*uSize+uPos; vN=turn(aN); vR=turn(aR); vU=turn(aU); vObj=aPos; vP=aFlat.xy; vSide=aFlat.z; vEye=vec3(0.,0.,uView.z)-p; gl_Position=place(p); }`;
const DIE_F = `precision highp float;
varying vec3 vN,vR,vU,vObj,vEye; varying vec2 vP; varying float vSide;
uniform sampler2D uNum; uniform vec3 uE[4]; uniform float uKind,uSeed,uShow,uTime; uniform vec3 uLit;
uniform float uTone,uAlpha; // tone: 0 miss, 1 success, 2 ten, 3 one, 4 none
float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return noise(p)*.5+noise(p*2.1)*.27+noise(p*4.3)*.15+noise(p*8.7)*.08; }
// a dark room with one big soft lamp, a cool window and a warm floor
vec3 room(vec3 r){ vec3 c=mix(vec3(.10,.075,.06),vec3(.17,.18,.21),smoothstep(-.4,.9,r.z));
 c+=vec3(1.25,1.18,1.05)*smoothstep(.72,.93,dot(r,normalize(vec3(-.45,.6,.75))));
 c+=vec3(.35,.45,.6)*smoothstep(.86,.97,dot(r,normalize(vec3(.8,-.1,.5))));
 return c; }
float number(vec2 p){ if(abs(p.x)>.48||abs(p.y)>.48) return 0.; float k=floor(vSide+.5),w=floor((k+.5)/4.),c=k-w*4.; // rounded: 3.9999 once drew the wrong number
 return texture2D(uNum,vec2((c+p.x+.5)/4.,(w+.5-p.y)/4.)).a; }
void main(){
 vec3 n=normalize(vN),V=normalize(vEye); float d=9.; vec2 lean=vec2(0.);
 for(int i=0;i<4;i++){ float e=dot(uE[i].xy,vP)+uE[i].z; d=min(d,e); lean-=uE[i].xy*(1.-smoothstep(0.,.085,e)); }
 float m=number(vP), h=.012; vec2 dig=vec2(number(vP+vec2(h,0.))-number(vP-vec2(h,0.)),number(vP+vec2(0.,h))-number(vP-vec2(0.,h)));
 float rim=1.-smoothstep(.02,.075,d); vec3 o=vObj+uSeed*7.3;
 vec3 base=vec3(.05),ink=vec3(1.),glow=vec3(0.); float gloss=.35,metal=0.,hard=40.,bump=0.,clear=1.;
 if(uKind<.5){ base=vec3(.045,.045,.052)*(.85+.3*fbm(o*5.)); base=mix(base,vec3(.16,.16,.175),rim*.7); ink=vec3(.95); gloss=.45; hard=60.; }
 else if(uKind<1.5){ vec3 s=o*1.75+vec3(0.,uTime*.10,uTime*.05); float a=fbm(s+2.8*vec3(fbm(s+1.7),fbm(s+8.3),fbm(s+4.1))); a+=.075*sin(dot(vObj,vec3(3.1,2.3,-2.7))+uSeed*3.); float curl=smoothstep(.595,.435,a), thin=smoothstep(.03,.0,abs(a-.52));
  base=mix(vec3(.50,.02,.035),vec3(.045,.002,.006),curl); base+=vec3(.55,.05,.05)*thin*.6; float bub=smoothstep(.80,.86,noise(o*9.)); base+=vec3(.35,.05,.05)*bub*.5;
  float cage=1.-smoothstep(.040,.052,d); base=mix(base,vec3(.055,.050,.058),cage); glow=vec3(.20,.004,.012)*(1.-curl)*(1.-cage); gloss=mix(.95,.55,cage); hard=mix(150.,60.,cage); ink=vec3(1.,.90,.84); base*=1.-.7*smoothstep(.0,.5,number(vP+vec2(.014,0.))+number(vP-vec2(.014,0.))+number(vP+vec2(0.,.014))+number(vP-vec2(0.,.014))); clear=.95; }
 else if(uKind<2.5){ float f=fbm(o*3.); float crack=smoothstep(.035,.0,abs(fbm(o*vec3(3.,1.1,3.)+3.)-.47))*(1.-.7*smoothstep(.34,.18,length(vP))); float grain=noise(o*vec3(26.,5.,26.));
  base=mix(vec3(.80,.70,.50),vec3(.93,.87,.72),f)*(.90+.14*grain); base=mix(base,vec3(.36,.23,.11),crack*.75); base=mix(base,vec3(.50,.36,.20),rim*.75); ink=vec3(.17,.085,.03); gloss=.13; hard=14.; bump=f*.5; }
 else if(uKind<3.5){ float f=fbm(o*2.2+vec3(0.,uTime*.05,0.)); base=mix(vec3(.055,.02,.095),vec3(.30,.13,.47),smoothstep(.35,.75,f)); gloss=.5; hard=80.;
  float brass=1.-smoothstep(.055,.07,d); float line=smoothstep(.012,.004,abs(d-.115)); brass=max(brass,line*.85);
  base=mix(base,vec3(.86,.62,.27)*(.85+.3*noise(o*40.)),brass); metal=brass*.85; ink=vec3(1.,.82,.46); glow=vec3(.26,.19,.08)*m; }
 else if(uKind<4.5){ float s=floor(vSide+.5); s=s>4.5?s-5.:s; vec3 g=s<.5?vec3(.05,.55,.47):s<1.5?vec3(.86,.52,.07):s<2.5?vec3(.09,.36,.66):s<3.5?vec3(.70,.14,.28):vec3(.40,.22,.68);
  float f=fbm(o*3.4); base=g*(.62+.75*f); glow=g*.30*(.4+f); gloss=.75; hard=120.; float lead=1.-smoothstep(.05,.066,d); base=mix(base,vec3(.022,.028,.028),lead); glow*=1.-lead; gloss=mix(gloss,.35,lead);
  float halo=smoothstep(.0,.35,number(vP*1.0)+number(vP+vec2(.018,.0))+number(vP-vec2(.018,.0))+number(vP+vec2(0.,.018))+number(vP-vec2(0.,.018))); base=mix(base,vec3(.02,.04,.04),halo*.9); glow*=1.-halo; ink=vec3(1.,.97,.86); }
 else if(uKind<5.5){ float f=fbm(o*1.9+vec3(uTime*.10,0.,uTime*.06)); base=mix(vec3(.26,.32,.36),vec3(.86,.91,.94),smoothstep(.28,.72,f)); metal=.35; gloss=.6; hard=70.; base=mix(base,vec3(.95),rim*.6); ink=vec3(.05,.075,.095); clear=mix(.80,.97,f); }
 else { base=vec3(.038,.040,.050)*(.8+.4*fbm(o*4.)); gloss=.55; hard=90.; vec2 g=vP*8.5+vec2(.5,.0); vec2 c=floor(g),q=fract(g); float r=hash(vec3(c,floor(vSide+.5)*3.1+uSeed*11.));
  float win=step(.22,q.x)*step(q.x,.74)*step(.2,q.y)*step(q.y,.8)*step(.10,d); float on=step(.52,r)*win; float away=smoothstep(.19,.27,length(vP*vec2(.95,1.)));
  vec3 lamp=r>.93?vec3(.6,.8,1.):vec3(1.,.62,.22); glow=lamp*on*away*(.35+.65*fract(r*9.))*.85; base+=win*away*.012; base=mix(base,vec3(.30,.26,.21),rim*.55); ink=vec3(1.,.70,.28); }
 base=mix(base,ink,m);
 if(uKind>5.5) glow=mix(glow,vec3(1.,.60,.18)*.75,m);
 n=normalize(n+vR*(lean.x*.62-dig.x*.55)+vU*(lean.y*.62-dig.y*.55)+(bump-.5)*.10*vec3(noise(o*6.)-.5,noise(o*6.+9.)-.5,0.));
 vec3 L=normalize(vec3(-.45,.6,.95)),H=normalize(L+V); float nl=dot(n,L),nv=max(0.,dot(n,V));
 float soft=uKind>.5&&uKind<1.5?.35:uKind>3.5&&uKind<4.5?.3:.12; float light=max(0.,(nl+soft)/(1.+soft));
 vec3 refl=room(reflect(-V,n)); float fres=.04+.96*pow(1.-nv,5.);
 vec3 col=base*(1.-metal)*(vec3(.20,.21,.24)+vec3(1.02,.97,.90)*light);
 col+=base*metal*refl*1.9; col+=refl*gloss*(fres*.9+.045)*(1.-metal*.6)*(1.-m*.85); col+=vec3(1.,.96,.88)*pow(max(0.,dot(n,H)),hard)*gloss*.75*(1.-m*.7); col+=glow;
 // what it rolled: a miss steps back, a 1 cracks, successes catch the light of their ring
 float side=smoothstep(.995,.97,normalize(vN).z)*uShow; col*=1.-side*.62; // once it lies still, only the side on top stays bright
 if(uTone<.5) col=mix(col,col*.50+.010,uShow);
 if(uTone>.5&&uTone<2.5) col+=uLit*rim*uShow*.20*(1.-side);
 if(uTone>2.5&&uTone<3.5){ float k=abs(fbm(vObj*1.35+uSeed*5.)-.5); float line=smoothstep(.016*uShow,.003,k)*uShow*(1.-m); col=mix(col,vec3(1.,.20,.12),line*.95); col+=vec3(.9,.10,.06)*smoothstep(.06,.0,k)*uShow*.22*(1.-m); }
 col=col/(1.+col*.18); col=pow(clamp(col,0.,1.),vec3(.4545*1.06)); float a=clear*uAlpha; gl_FragColor=vec4(col*a,a); }`;
const SHADE_V = `attribute vec3 aPos;${PLACE}
void main(){ vec3 p=turn(aPos)*uSize+uPos; p.xy+=vec2(.42,-.55)*max(0.,p.z); p.z=0.; gl_Position=place(p); }`;
const SHADE_F = 'precision mediump float; uniform float uDark; void main(){ gl_FragColor=vec4(0.,0.,0.,uDark); }';
const FULL_V = 'attribute vec2 aAt; varying vec2 vUv; void main(){ vUv=aAt*.5+.5; gl_Position=vec4(aAt,0.,1.); }';
const BLUR_F = `precision mediump float; varying vec2 vUv; uniform sampler2D uTex; uniform vec2 uPx; uniform float uAlpha;
void main(){ float s=0.,w=0.; for(int x=-3;x<=3;x++) for(int y=-3;y<=3;y++){ float g=exp(-float(x*x+y*y)*.16); s+=g*texture2D(uTex,vUv+vec2(float(x),float(y))*uPx).a; w+=g; } gl_FragColor=vec4(0.,0.,0.,s/w*uAlpha); }`;
const RING_V = `attribute vec2 aAt; varying vec2 vAt; uniform vec3 uRing; uniform vec4 uView; uniform vec2 uMid;
void main(){ vAt=aAt*1.6; vec2 p=(uRing.xy+aAt*1.6*uRing.z)*uView.w/(uView.xy*.5)+uMid; gl_Position=vec4(p,0.,1.); }`;
const RING_F = `precision mediump float; varying vec2 vAt; uniform vec3 uLit; uniform float uShow,uTwo,uAlpha;
void main(){ float r=length(vAt),t=1.+(1.-uShow)*.45; float a=smoothstep(.055,.012,abs(r-1.02*t)); float g=exp(-pow((r-1.02)*5.,2.))*.42;
 if(uTwo>1.5){ float th=atan(vAt.y,vAt.x); a*=step(.2,sin(th*8.)); g*=.6; }
 else if(uTwo>.5){ a=max(a,smoothstep(.045,.01,abs(r-1.17*t))); float th=atan(vAt.y,vAt.x); a=max(a,step(1.23,r)*step(r,1.40)*smoothstep(.86,.97,cos(th*12.))*.9); g*=1.3; }
 float k=(a+g*(1.-step(1.55,r)))*uShow*uAlpha; gl_FragColor=vec4(uLit*k,k*.85); }`;

/* ---------- drawing ---------- */

const LIT = { success: [0.45, 1, 0.58], ten: [1, 0.82, 0.34], one: [1, 0.27, 0.2] };
const RINGS = { success: 0, ten: 1, one: 2 };
const TONE = { miss: 0, success: 1, ten: 2, one: 3, neutral: 4 };

function program(gl, v, f) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
  const u = {}, a = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); }
  return { p, u, a };
}

function makePainter(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const die = program(gl, DIE_V, DIE_F), shade = program(gl, SHADE_V, SHADE_F), blur = program(gl, FULL_V, BLUR_F), ring = program(gl, RING_V, RING_F);
  const mesh = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, mesh); gl.bufferData(gl.ARRAY_BUFFER, MESH, gl.STATIC_DRAW);
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const soft = gl.createTexture(), frame = gl.createFramebuffer(), numbers = {};
  let sw = 0, sh = 0;
  const numbersIn = (font) => numbers[font] ||= (() => {
    const c = document.createElement('canvas'); c.width = c.height = 1024;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    D10.faces.forEach((f, i) => {
      const cx = (i % 4) * 256 + 128, cy = Math.floor(i / 4) * 256 + 128, t = String(f.value);
      x.font = `700 ${t.length > 1 ? 104 : 128}px ${font}`; x.fillText(t, cx, cy + 6);
      if (f.value === 6 || f.value === 9) x.fillRect(cx - 34, cy + 62, 68, 11);
    });
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return t;
  })();
  const useQuad = (pr) => { gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(pr.a.aAt); gl.vertexAttribPointer(pr.a.aAt, 2, gl.FLOAT, false, 0, 0); };
  const off = (pr) => Object.values(pr.a).forEach(i => gl.disableVertexAttribArray(i));

  /** scene: { view: [w, h, eye, pixels for one unit], mid: [x, y], size, dice: [{ d, tone, seed }], show, alpha, time, design } */
  return {
    gl,
    /** `over`: on top of what this frame has already. */
    paint(s, over = false) {
      const W = canvas.width, H = canvas.height, qw = Math.max(1, W >> 2), qh = Math.max(1, H >> 2);
      if (qw !== sw || qh !== sh) {
        sw = qw; sh = qh; gl.bindTexture(gl.TEXTURE_2D, soft);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, sw, sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, soft, 0);
      }
      const common = (pr) => { gl.useProgram(pr.p); gl.uniform4fv(pr.u.uView, s.view); gl.uniform2fv(pr.u.uMid, s.mid); };
      const put = (pr, d) => { gl.uniform3f(pr.u.uPos, d[0], d[1], d[2]); gl.uniform4f(pr.u.uQ, d[3], d[4], d[5], d[6]); };
      // shadows, small and then softened
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, sw, sh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      common(shade); gl.uniform1f(shade.u.uSize, s.size);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh); gl.enableVertexAttribArray(shade.a.aPos); gl.vertexAttribPointer(shade.a.aPos, 3, gl.FLOAT, false, FLOATS * 4, 0);
      for (const x of [...s.dice].sort((a, b) => b.d[2] - a.d[2])) { gl.uniform1f(shade.u.uDark, 0.75 / (1 + Math.max(0, x.d[2] - 1) * 0.35)); put(shade, x.d); gl.drawArrays(gl.TRIANGLES, 0, CORNERS); }
      off(shade);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clear(over ? gl.DEPTH_BUFFER_BIT : gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(blur.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, soft); gl.uniform1i(blur.u.uTex, 0); gl.uniform2f(blur.u.uPx, 1.3 / sw, 1.3 / sh); gl.uniform1f(blur.u.uAlpha, s.alpha);
      useQuad(blur); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); off(blur);
      // the ring round a success, a double one with rays round a 10
      if (s.show > 0) {
        common(ring); useQuad(ring);
        for (const x of s.dice) {
          if (!LIT[x.tone]) continue;
          const near = s.view[2] / (s.view[2] - x.d[2]); // round the die as it is seen, not where it touches
          gl.uniform3f(ring.u.uRing, x.d[0] * near, x.d[1] * near, s.size * near); gl.uniform3fv(ring.u.uLit, LIT[x.tone]);
          gl.uniform1f(ring.u.uShow, s.show); gl.uniform1f(ring.u.uTwo, RINGS[x.tone]); gl.uniform1f(ring.u.uAlpha, s.alpha);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        off(ring);
      }
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      common(die); gl.bindTexture(gl.TEXTURE_2D, numbersIn(s.design.font)); gl.uniform1i(die.u.uNum, 0);
      gl.uniform1f(die.u.uSize, s.size); gl.uniform3fv(die.u.uE, EDGES.flat()); gl.uniform1f(die.u.uKind, s.design.kind); gl.uniform1f(die.u.uTime, s.time); gl.uniform1f(die.u.uAlpha, s.alpha); gl.uniform1f(die.u.uShow, s.show);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
      for (const [name, size, at] of [['aPos', 3, 0], ['aN', 3, 3], ['aR', 3, 6], ['aU', 3, 9], ['aFlat', 3, 12]]) { gl.enableVertexAttribArray(die.a[name]); gl.vertexAttribPointer(die.a[name], size, gl.FLOAT, false, FLOATS * 4, at * 4); }
      for (const x of s.dice) { put(die, x.d); gl.uniform1f(die.u.uSeed, x.seed); gl.uniform1f(die.u.uTone, TONE[x.tone] ?? 4); gl.uniform3fv(die.u.uLit, LIT[x.tone] || [0, 0, 0]); gl.drawArrays(gl.TRIANGLES, 0, CORNERS); }
      off(die); gl.disable(gl.CULL_FACE);
    }
  };
}

/* ---------- the sound of dice on wood, made on the spot ---------- */

let audio = null;
function knock(at, loud) {
  const t = audio.currentTime + Math.max(0, at), len = 0.045 + loud * 0.03;
  const b = audio.createBuffer(1, Math.ceil(audio.sampleRate * len), audio.sampleRate), x = b.getChannelData(0);
  for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.exp(-i / x.length * 7);
  const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 1500; f.Q.value = 1.6; g.gain.value = 0.05 + loud * 0.4;
  s.connect(f).connect(g).connect(audio.destination); s.start(t);
  return s;
}

/* ---------- a throw ---------- */

let painter = null, broken = false, live = null;
const canvasOf = () => {
  let c = document.getElementById('throwCanvas');
  if (!c) { c = document.createElement('canvas'); c.id = 'throwCanvas'; c.className = 'throw-canvas no-print'; c.setAttribute('aria-hidden', 'true'); document.body.append(c); }
  return c;
};
/** Whether this browser can draw it at all. */
export function canThrow() {
  if (broken) return false;
  if (painter) return true;
  try {
    const c = canvasOf();
    painter = makePainter(c);
    c.addEventListener('webglcontextlost', () => { painter = null; broken = true; stopThrow(); });
  } catch (e) { console.warn('Thrown dice are not available here:', e); painter = null; }
  broken = !painter;
  return Boolean(painter);
}
export function stopThrow() { live?.end(); }
/** For the check that reads the numbers back from the picture. */
export const __paint = (scene) => { if (canThrow()) painter.paint(scene); return painter; };

/**
 * @param {{value:number, tone:string}[]} values
 * @param {{ design:string, fast?:boolean, sound?:boolean, area?:{left,top,width,height}, onLand?:Function, onGone?:Function, onSlow?:Function }} o
 */
export function throwDice(values, o) {
  stopThrow();
  const c = canvasOf(), W = innerWidth, H = innerHeight, dpr = Math.min(1.75, devicePixelRatio || 1);
  c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
  const area = o.area || { left: 0, top: 0, width: W, height: H }, n = values.length;
  const px = Math.max(20, Math.min(46, Math.sqrt(area.width * area.height / n) / 5.2)); // pixels for one unit
  const plan = planThrow(values.map(v => v.value), area.width / px / 2, area.height / px / 2);
  const design = DESIGNS[o.design] || DESIGNS.neutral;
  const scene = {
    view: [W, H, Math.max(W, H) / px * 1.15, px], size: 1, design, show: 0, alpha: 1, time: 0,
    mid: [(area.left + area.width / 2) / W * 2 - 1, 1 - (area.top + area.height / 2) / H * 2],
    dice: values.map(v => ({ d: plan.path[0][0], tone: v.tone, seed: Math.random() * 10 }))
  };
  const speed = o.fast ? 2.3 : 1.3, stay = o.fast ? 900 : 1700, fade = 350, land = plan.time / speed * 1000;
  let start = 0, raf = 0, landed = false, before = 0;
  const gaps = [], sounds = [];
  if (o.sound) {
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      let last = -1;
      for (const [t, loud] of plan.hits) if (t - last > 0.02) { sounds.push(knock(t / speed, loud)); last = t; }
    } catch (e) { /* no sound here */ }
  }
  c.classList.add('is-on');
  const done = () => { if (!landed) { landed = true; o.onLand?.(); } };
  const end = () => {
    cancelAnimationFrame(raf);
    removeEventListener('pointerdown', skip, true); removeEventListener('keydown', skip, true); removeEventListener('resize', end);
    if (live?.end === end) live = null;
    c.classList.toggle('is-on', tosses.length > 0);
    if (tosses.length) requestAnimationFrame(tossed);
    if (painter) { painter.gl.clearColor(0, 0, 0, 0); painter.gl.clear(painter.gl.COLOR_BUFFER_BIT); }
    done(); o.onGone?.();
  };
  // a press shows the result at once; a second one clears the table
  const skip = () => {
    const t = performance.now() - start;
    if (!start || t < 120) return;
    if (t < land) { start -= land - t; sounds.forEach(s => { try { s.stop(); } catch (e) { /* over */ } }); } else if (t < land + stay) start -= land + stay - t;
  };
  const tick = (now) => {
    if (!start) start = now;
    if (before) gaps.push(now - before);
    before = now;
    const t = now - start, f = Math.min(plan.path.length - 1, t / 1000 * speed / FRAME), i = Math.floor(f), k = f - i;
    const a = plan.path[i], b = plan.path[Math.min(i + 1, plan.path.length - 1)];
    scene.dice.forEach((x, j) => {
      const p = a[j], q = b[j], s = p[3] * q[3] + p[4] * q[4] + p[5] * q[5] + p[6] * q[6] < 0 ? -1 : 1;
      const m = p.map((v, z) => (z < 3 ? v + (q[z] - v) * k : v + (q[z] * s - v) * k)), l = Math.hypot(m[3], m[4], m[5], m[6]);
      for (let z = 3; z < 7; z++) m[z] /= l;
      x.d = m;
    });
    scene.time = now / 1000;
    if (t >= land) done();
    const r = Math.min(1, Math.max(0, (t - land) / 260));
    scene.show = r * r * (3 - 2 * r);
    scene.alpha = 1 - Math.min(1, Math.max(0, (t - land - stay) / fade));
    if (!painter || t >= land + stay + fade) { if (gaps.length > 5 && gaps.sort((x, y) => x - y)[gaps.length >> 1] > 80) o.onSlow?.(); end(); return; }
    painter.paint(scene);
    drawTosses(now);
    raf = requestAnimationFrame(tick);
  };
  addEventListener('pointerdown', skip, true); addEventListener('keydown', skip, true); addEventListener('resize', end);
  live = { end };
  raf = requestAnimationFrame(tick);
  return plan;
}

/* ---------- one die for each of several people, whenever each of them presses ---------- */

const tosses = [];
/** Where a die is between two steps of its path. */
function between(plan, seconds) {
  const f = Math.min(plan.path.length - 1, seconds / FRAME), i = Math.floor(f), k = f - i, p = plan.path[i][0], q = plan.path[Math.min(i + 1, plan.path.length - 1)][0];
  const s = p[3] * q[3] + p[4] * q[4] + p[5] * q[5] + p[6] * q[6] < 0 ? -1 : 1, m = p.map((v, z) => (z < 3 ? v + (q[z] - v) * k : v + (q[z] * s - v) * k)), l = Math.hypot(m[3], m[4], m[5], m[6]);
  for (let z = 3; z < 7; z++) m[z] /= l;
  return m;
}
function drawTosses(now, first = false) {
  for (const t of [...tosses]) {
    const at = now - (t.start ||= now);
    if (at >= t.land && !t.landed) { t.landed = true; t.onLand?.(); }
    if (!painter || at >= t.land + t.stay + 350) { tosses.splice(tosses.indexOf(t), 1); t.onGone?.(); continue; }
    Object.assign(t.scene, { time: now / 1000, alpha: 1 - Math.max(0, (at - t.land - t.stay) / 350) });
    t.scene.dice[0].d = between(t.plan, at / 1000 * t.speed);
    painter.paint(t.scene, !first);
    first = false;
  }
  return first;
}
let paintedAt = 0;
function tossed(now) {
  if (live) return; // the big throw draws them along
  if (drawTosses(now, true) && painter) { painter.gl.clearColor(0, 0, 0, 0); painter.gl.clear(painter.gl.COLOR_BUFFER_BIT); }
  const c = canvasOf();
  if (!tosses.length) { c.classList.remove('is-on'); paintedAt = 0; return; }
  if (paintedAt) tosses.forEach(t => { t.gaps.push(now - paintedAt); if (t.gaps.length === 12 && [...t.gaps].sort((a, b) => a - b)[6] > 90) t.onSlow?.(); });
  paintedAt = now;
  requestAnimationFrame(tossed);
}
/**
 * One die in its own part of the page, beside any others. Returns where it will lie, in pixels.
 * @param {number} value
 * @param {{ design:string, fast?:boolean, sound?:boolean, stay?:number, area:{left,top,width,height}, onLand?:Function, onGone?:Function, onSlow?:Function }} o
 */
export function tossDie(value, o) {
  if (!canThrow()) return null;
  const c = canvasOf(), W = innerWidth, H = innerHeight, dpr = Math.min(1.75, devicePixelRatio || 1), a = o.area, px = Math.max(20, Math.min(40, Math.min(a.width, a.height) / 4.4));
  if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  const plan = planThrow([value], a.width / px / 2, a.height / px / 2), speed = o.fast ? 2.3 : 1.3, x = a.left + a.width / 2, y = a.top + a.height / 2, end = plan.path[plan.path.length - 1][0];
  if (o.sound) {
    try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); plan.hits.slice(0, 6).forEach(([t, loud]) => knock(t / speed, loud * 0.7)); } catch (e) { /* no sound here */ }
  }
  tosses.push({ plan, speed, land: plan.time / speed * 1000, stay: o.stay ?? 2200, gaps: [], onLand: o.onLand, onGone: o.onGone, onSlow: o.onSlow,
    scene: { view: [W, H, Math.max(W, H) / px * 1.15, px], size: 1, design: DESIGNS[o.design] || DESIGNS.neutral, show: 0, alpha: 1, time: 0, mid: [x / W * 2 - 1, 1 - y / H * 2], dice: [{ d: plan.path[0][0], tone: 'neutral', seed: Math.random() * 10 }] } });
  c.classList.add('is-on');
  if (tosses.length === 1 && !live) requestAnimationFrame(tossed);
  return { x: x + end[0] * px, y: y - end[1] * px, r: px * 1.2, land: plan.time / speed * 1000 };
}

/** One still picture of a design. The pictures in the roller (dice-designs.webp) were made with it. */
export function portrait(design, canvas, seed = 2) {
  if (live || !canThrow()) return false;
  const c = canvasOf(), S = canvas.width;
  c.width = c.height = S;
  const plan = planThrow([7], 12, 8, () => 0.42), d = plan.path[plan.path.length - 1][0];
  const q = d.slice(3), w = Math.cos(-0.27), s = Math.sin(-0.27); // lean it back a little
  const lean = [w * q[0] - s * q[1], w * q[1] + s * q[0], w * q[2] - s * q[3], w * q[3] + s * q[2]];
  painter.paint({ view: [2.5, 2.5, 9, 1], mid: [0, 0], size: 1, design: DESIGNS[design], show: 0, alpha: 1, time: 1, dice: [{ d: [0, 0, 0, ...lean], tone: 'neutral', seed }] });
  canvas.getContext('2d').clearRect(0, 0, S, S);
  canvas.getContext('2d').drawImage(c, 0, 0);
  painter.gl.clear(painter.gl.COLOR_BUFFER_BIT);
  return true;
}
