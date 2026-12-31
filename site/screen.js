// WebGL2-scherm: de VHS-shader plus een tekst-texture met naam en aantal nachtjes.
import { createConfetti } from './confetti.js';

const VS = `#version 300 es
in vec2 p;out vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0,1);}`;

const FS = `#version 300 es
precision highp float;
in vec2 vUv;out vec4 o;
uniform sampler2D uText,uConfetti;
uniform bool uParty;
uniform vec2 uRes;
uniform float uTime,uWave,uGlitch,uCrt,uGrain,uHue,uPix;
uniform vec3 uClicks[8];

const vec3 GREEN=vec3(.45,.87,.36),CYAN=vec3(.40,.86,.90),BLUE=vec3(.27,.30,1.),
           MAG=vec3(1.,.38,.92),ORA=vec3(1.,.63,.38),YEL=vec3(.93,.93,.45);

// PCG-hash op integers: geen zichtbare herhaling of rasterpatronen (de oude fract-hash wel)
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;
  v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
float h3(vec3 p){return float(pcg(uvec3(ivec3(floor(p)))).x)*(1./4294967295.);}
float hash(vec2 p){return h3(vec3(p,7.));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*noise(p);p*=2.03;a*=.5;}return v;}

// Kleur over de doorsnede van één golffront.
// s<0 = vóór het front (geel/oranje rand), s=0 = blauwe kern, s>0 = erachter (cyaan, terug naar groen)
vec3 band(float s){
  vec3 c=GREEN;
  c=mix(c,YEL ,smoothstep(-2.3,-1.6,s));
  c=mix(c,ORA ,smoothstep(-1.6,-1.0,s));
  c=mix(c,MAG ,smoothstep(-1.0,-.45,s));
  c=mix(c,BLUE,smoothstep(-.45,-.05,s));
  c=mix(c,MAG ,smoothstep(.12,.42,s)*.45);
  c=mix(c,CYAN,smoothstep(.35,.85,s));
  c=mix(c,GREEN,smoothstep(.85,1.9,s));
  return c;
}
float bmask(float s){return smoothstep(2.4,1.3,abs(s));}

vec3 scene(vec2 p,float asp){
  float t=uTime;
  // 1. groene basis met zachte variatie
  float n=fbm(p*vec2(1.4,2.6)+vec2(0.,t*.05));
  vec3 col=mix(GREEN,mix(CYAN,YEL,n),.25+.3*n);

  // 2. onder de horizon: spiegeling (water) + lichtzuil
  float H=-.13,amp=1.;
  vec2 q=p;
  if(p.y<H){
    float dy=H-p.y;
    q.y=H+dy*1.6;
    q.x+=(noise(vec2(p.x*4.,p.y*30.-t*.8))-.5)*.14*uWave;
    amp=smoothstep(.36,.62,noise(vec2(p.x*7.+t*.15,p.y*24.-t*1.3)))*(.95-dy*.7);
    float pil=exp(-p.x*p.x/(.002+dy*.012))*smoothstep(0.,.06,dy);
    col=mix(col,mix(ORA,MAG,noise(vec2(p.x*25.,p.y*45.-t*3.))),pil*.75);
  }

  // 3. klik-rimpels vervormen de ruimte rond hun front
  for(int i=0;i<8;i++){
    vec3 c=uClicks[i];float age=t-c.z;
    if(age<0.||age>9.)continue;
    vec2 dv=q-c.xy;float r=length(dv),fr=age*.28;
    float env=exp(-age*.22)*smoothstep(0.,.2,age);
    q+=dv/(r+1e-3)*sin((r-fr)*45.)*.008*uWave*env*exp(-abs(r-fr)*5.);
  }

  float streak=(fbm(vec2(q.x*2.5,q.y*70.+t*.3))-.5)*.9*uWave;   // horizontale VHS-rafels
  float spike=noise(vec2(q.x*48.,q.y*2.5-t*1.8))-.5;               // opstekende 'vlammen'

  // 4. bergvormige golffronten die van boven naar beneden trekken
  float m=.42-.55*pow(abs(q.x),1.25)+.05*sin(q.x*9.+t*.5)*uWave+.07*(fbm(vec2(q.x*2.5,t*.12))-.5);
  float F=m-q.y;
  for(int i=0;i<2;i++){
    float f=fract(t*.11+float(i)*.5);
    float d=f*1.55-.15, w=.045+f*.09;
    float s0=(F-d)/w;
    float s=s0+streak+spike*smoothstep(.0,-2.2,s0)*1.6;
    float a=smoothstep(0.,.08,f)*smoothstep(1.,.72,f)*amp;
    col=mix(col,band(s),a*bmask(s));
  }

  // 5. klik-rimpels als eigen kleurringen
  for(int i=0;i<8;i++){
    vec3 c=uClicks[i];float age=t-c.z;
    if(age<0.||age>9.)continue;
    float r=length(q-c.xy),fr=age*.28;
    float s=(fr-r)/(.035+age*.025)+streak;
    float a=exp(-age*.22)*smoothstep(0.,.15,age)*(p.y<H?amp:1.);
    col=mix(col,band(s),a*bmask(s));
  }

  vec2 tu=p/vec2(asp,1.)+.5;
  // confetti: achter de tekst, zodat die leesbaar blijft (premultiplied alpha)
  if(uParty){vec4 k=texture(uConfetti,tu);col=col*(1.-k.a)+k.rgb;}

  // 6. tekst: staat stil, gloed + donkere outline + doorschijnende vulling
  vec4 tx=texture(uText,tu);
  float glo=textureLod(uText,tu,4.).g+textureLod(uText,tu,6.).g*1.5;
  col=mix(col,ORA,clamp(glo*(.35+spike*.6),0.,.5));
  col=mix(col,mix(col,vec3(1.,.82,.95),.45),tx.g);
  col=mix(col,col*.14,tx.r);
  return col;
}

vec3 hueRot(vec3 c,float a){vec3 k=vec3(.57735);float co=cos(a);
  return c*co+cross(k,c)*sin(a)+k*dot(k,c)*(1.-co);}

void main(){
  vec2 uv=vUv;
  vec2 cc=uv*2.-1.;
  cc*=1.+uCrt*.10*dot(cc,cc);                         // beeldbuis-kromming
  uv=cc*.5+.5;
  if(any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1)))){o=vec4(0,0,0,1);return;}
  vec2 px=uPix/uRes;uv=(floor(uv/px)+.5)*px;           // pixelgrootte
  float asp=uRes.x/uRes.y, t=uTime;
  float G=uGlitch;

  // ── Analoge VHS-fouten (vloeiend, geen willekeurig verspringende blokken) ──
  // a. tracking-wobble: elke lijn schuift een fractie, langzaam golvend
  uv.x+=(noise(vec2(uv.y*6.,t*1.3))-.5)*.006*G;
  // b. tracking-band: een storingsband die af en toe langzaam door beeld rolt
  float by=fract(-t*.045);
  float bd=uv.y-by;bd-=floor(bd+.5);
  float bandAmt=smoothstep(.07,0.,abs(bd))*smoothstep(.15,.6,noise(vec2(floor(t*.045),3.)))*G;
  uv.x+=(noise(vec2(uv.y*260.,t*30.))-.5)*.035*bandAmt;
  // c. head-switching: onderste lijnen trekken scheef, zoals bij een echte band
  float hs=smoothstep(.045,.0,uv.y)*G;
  uv.x+=hs*(.02+.015*noise(vec2(uv.y*90.,t*8.)));

  vec2 p=(uv-.5)*vec2(asp,1.);
  // d. chroma-bleed: helderheid blijft scherp, kleur smeert naar rechts uit (VHS-kleursignaal heeft weinig bandbreedte)
  float bl=(.4+G)*min(asp,1.);                         // op een staand scherm minder, anders is de tekst onleesbaar
  vec3 c0=scene(p,asp);
  vec3 c1=scene(p-vec2(.012,0.)*bl,asp);
  vec3 c2=scene(p-vec2(.026,0.)*bl,asp);
  const mat3 toYIQ=mat3(.299,.596,.211, .587,-.274,-.523, .114,-.322,.312);
  const mat3 toRGB=mat3(1.,1.,1., .956,-.272,-1.106, .621,-.647,1.703);
  vec3 y0=toYIQ*c0, ys=toYIQ*(c0*.45+c1*.35+c2*.2);
  vec3 col=toRGB*vec3(y0.x*.85+ys.x*.15,ys.yz);
  col=mix(vec3(dot(col,vec3(.3,.59,.11))),col,1.18); // iets meer verzadiging terug
  col=hueRot(col,uHue);
  col+=col*col*.15;                                    // zachte bloom

  // e. ruis + lichte witte flitsjes in de tracking-band
  float fr=floor(t*30.);
  vec2 sp=floor(gl_FragCoord.xy);                 // canvas = 1 css-pixel per pixel
  col+=bandAmt*(h3(vec3(sp.x*.25,sp.y,fr))-.35)*.5;
  col+=hs*(h3(vec3(sp,fr+3.))-.5)*.4;

  // CRT: zachte scanlines + vignet (geen hard pixelmasker meer → geen moiré)
  col*=1.-uCrt*.12*(.5+.5*sin(sp.y*2.1));
  col*=mix(1.,smoothstep(1.7,.55,length(cc)),uCrt);

  // f. filmkorrel: per pixel én per frame uniek, gauss-achtig, sterkst in middentonen
  float g=(h3(vec3(sp,fr))+h3(vec3(sp,fr+101.))+h3(vec3(sp,fr+211.)))/3.-.5;
  float clump=noise(sp*.45+vec2(fr*13.7,fr*5.3))-.5;  // grovere klonten
  float lum=dot(col,vec3(.3,.59,.11));
  float mid=1.-abs(lum-.55)*1.2;
  col*=1.06;
  col+=(g*.32+clump*.08)*uGrain*mid;
  col+=(vec3(h3(vec3(sp,fr+7.)),h3(vec3(sp,fr+13.)),h3(vec3(sp,fr+29.)))-.5)*.035*uGrain; // kleurruis
  o=vec4(clamp(col,0.,1.),1);
}`;


const FAM = '"Geist Pixel",ui-monospace,"Courier New",monospace';
const LABEL_Y = .8; // hoogte onder het midden, 1 = onderrand
const UNIFORMS = ['uRes', 'uTime', 'uWave', 'uGlitch', 'uCrt', 'uGrain', 'uHue', 'uPix', 'uText', 'uClicks', 'uConfetti', 'uParty'];

/** @param {() => {speed,wave,glitch,grain,crt,pix}} getSettings  Geeft null terug zonder WebGL2. */
export function createScreen(cv, getSettings) {
  const gl = cv.getContext('webgl2', { antialias: false });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program), ...gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s)));
    return null;
  }
  gl.useProgram(program);
  const U = Object.fromEntries(UNIFORMS.map(n => [n, gl.getUniformLocation(program, n)]));

  // Eén driehoek die het hele scherm vult
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  // Tekst-texture: outline in rood kanaal, vulling in groen
  const tc = document.createElement('canvas'), tx = tc.getContext('2d');
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const texture = unit => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  // Unit 1: confetti, alleen gevuld op de dag zelf
  const confetti = createConfetti();
  texture(1);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  // Unit 0: tekst
  texture(0);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  let name = '', count = '', age = '', labels = [], party = false;

  // Grootste lettergrootte die binnen maxW past, met een bovengrens
  function fit(text, maxSize, maxW) {
    tx.font = `400 100px ${FAM}`;
    return Math.min(maxSize, 100 * maxW / (tx.measureText(text).width || 1));
  }
  function line(text, size, y, x = tc.width / 2) {
    tx.font = `400 ${size}px ${FAM}`;
    tx.lineWidth = Math.max(2, size * .07);
    tx.strokeText(text, x, y);
    tx.fillText(text, x, y);
  }
  const labelY = (H, i, size, stacked) => H * (.5 + LABEL_Y / 2) - (stacked ? (labels.length - 1 - i) * size * 2.4 : 0);
  // Op een staand scherm, of als ze niet naast elkaar passen, staan de knopteksten onder elkaar
  function layoutLabels(W, H) {
    const size = Math.max(22, H * .04), gap = size * 2.6;
    tx.font = `400 ${size}px ${FAM}`;
    const widths = labels.map(l => tx.measureText(l.text).width);
    const total = widths.reduce((a, b) => a + b, 0) + gap * (labels.length - 1);
    const stacked = W < H || total > W * .85;
    const top = labelY(H, 0, size, stacked) - size * .95; // bovenkant van het kader om de bovenste knop
    return { size, gap, widths, total, stacked, top };
  }
  function drawLabels(W, H, { size, gap, widths, total, stacked }) {
    tx.font = `400 ${size}px ${FAM}`;
    let left = (W - total) / 2;
    tx.fillStyle = '#f00';
    labels.forEach((l, i) => {
      const w = widths[i];
      const cx = stacked ? W / 2 : left + w / 2;
      const y = labelY(H, i, size, stacked);
      left += w + gap;
      l.x = cx / W * 2 - 1; l.y = y / H * 2 - 1; // -1..1, voor labelPositions
      line(l.text, size, y, cx);
      tx.fillRect(cx - w / 2, y + size * .6, w, Math.max(2, size * .1));
      if (!l.framed) return;
      // Pixelkader met afgeknotte hoeken; storing, korrel en kromming komen vanzelf uit de shader
      const p = 4, fw = Math.round(w / 2 + size) * 2, fh = Math.round(size * .95) * 2;
      const x0 = Math.round(cx - fw / 2), y0 = Math.round(y - fh / 2) + 2;
      tx.fillRect(x0 + p, y0, fw - 2 * p, p);
      tx.fillRect(x0 + p, y0 + fh - p, fw - 2 * p, p);
      tx.fillRect(x0, y0 + p, p, fh - 2 * p);
      tx.fillRect(x0 + fw - p, y0 + p, p, fh - 2 * p);
    });
  }
  function drawText() {
    const W = tc.width = cv.width, H = tc.height = cv.height;
    tx.fillStyle = '#000'; tx.fillRect(0, 0, W, H);
    tx.textAlign = 'center'; tx.textBaseline = 'middle'; tx.lineJoin = 'miter';
    tx.strokeStyle = '#f00';

    // Regels met hun hoogte ten opzichte van de naam
    const big = fit(name || ' ', H * .15, W * (W < H ? .8 : .62));
    const rows = [{ text: name, size: big, y: 0, fill: '#0f0' }];
    // Klein, dus massief donker (alleen het outline-kanaal): leesbaar op alle kleuren.
    const add = (text, size, y) => rows.push({ text, size, y, fill: '#f00' });
    if (party) {
      // Felicitatie boven de naam, leeftijd eronder
      const size = fit(count, H * .1, W * .8);
      add(count, size, -big * .5 - size * .9);
      if (age) {
        const small = fit(age, Math.max(30, H * .07), W * .8);
        add(age, small, big * .5 + small * 1.1);
      }
    } else if (count) {
      // Op een staand scherm over twee regels, anders wordt de tekst te klein
      const cut = W < H ? count.indexOf(' ', count.length / 3) : -1;
      const lines = cut > 0 ? [count.slice(0, cut), count.slice(cut + 1)] : [count];
      if (age) lines.push(age);
      const size = Math.min(...lines.map(l => fit(l, Math.max(26, H * .055), W * .8)));
      lines.forEach((l, i) => add(l, size, big * .5 + size * (1.3 + i * 1.3)));
    }

    // Het hele blok in het midden, gemeten op de letters zelf; alleen hoger als het anders de knoppen raakt
    const edges = rows.filter(r => r.text).map(r => {
      tx.font = `400 ${r.size}px ${FAM}`;
      const m = tx.measureText(r.text);
      return [r.y - m.actualBoundingBoxAscent, r.y + m.actualBoundingBoxDescent];
    });
    const top = Math.min(...edges.map(e => e[0])), bottom = Math.max(...edges.map(e => e[1]));
    const layout = layoutLabels(W, H);
    const mid = Math.min((H - top - bottom) / 2, layout.top - layout.size * 1.5 - bottom);
    for (const r of rows) {
      tx.fillStyle = r.fill;
      line(r.text, r.size, mid + r.y);
    }
    drawLabels(W, H, layout);

    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc);
    gl.generateMipmap(gl.TEXTURE_2D);
    screen.onlayout?.();
  }

  // Eén canvaspixel per css-pixel: korrel en blokjes zijn toch niet kleiner,
  // en op telefoons scheelt het een factor 4 aan rekenwerk.
  function resize() {
    const w = Math.max(80, cv.clientWidth), h = Math.max(60, cv.clientHeight);
    if (cv.width === w && cv.height === h) return;
    cv.width = w; cv.height = h;
    gl.viewport(0, 0, w, h);
    confetti.resize(w, h);
    drawText();
  }

  let t = 0, last = performance.now(), next = 0;
  const clicks = new Float32Array(24).fill(-100);

  const screen = {
    playing: true,
    hue: 0,
    onlayout: null, // aangeroepen als de knopteksten verschuiven
    /** Met isParty verschijnt c als felicitatie boven de naam en valt er confetti. */
    setText(n, c, a, isParty) {
      if (isParty && !party) { confetti.burst(.25, .35); confetti.burst(.75, .35); }
      party = isParty;
      name = n.toLocaleUpperCase('nl'); count = c.toLocaleUpperCase('nl'); age = a.toLocaleUpperCase('nl');
      drawText();
    },
    /** Knopteksten onderin: [{ text, framed }]. Naast elkaar, of onder elkaar op een staand scherm. */
    setLabels(next) {
      labels = next.map(l => ({ ...l, text: l.text.toLocaleUpperCase('nl') }));
      drawText();
    },
    /** Waar elke knoptekst na de beeldbuis-kromming staat, als fractie van het canvas. */
    labelPositions() {
      const k = getSettings().crt * .1;
      return labels.map(({ x: tx = 0, y: ty = LABEL_Y }) => {
        let x = tx, y = ty;
        for (let i = 0; i < 10; i++) { const f = 1 + k * (x * x + y * y); x = tx / f; y = ty / f; }
        return { x: .5 + x / 2, y: .5 + y / 2 };
      });
    },
    /** Rimpelgolf; zonder positie vanuit het midden. */
    ripple(clientX, clientY) {
      let x = 0, y = 0;
      if (clientX !== undefined) {
        // klikpositie → scènecoördinaten, met dezelfde beeldbuis-kromming als de shader
        const r = cv.getBoundingClientRect(), k = getSettings().crt * .1;
        x = (clientX - r.left) / r.width * 2 - 1;
        y = 1 - (clientY - r.top) / r.height * 2;
        const f = 1 + k * (x * x + y * y);
        x *= f * .5 * r.width / r.height; y *= f * .5;
      }
      if (party) confetti.burst(x * cv.height / cv.width + .5, .5 - y);
      clicks.set([x, y, t], next * 3);
      next = (next + 1) % 8;
    },
  };

  new ResizeObserver(resize).observe(cv);
  resize();
  document.fonts.load(`400 40px ${FAM}`).then(drawText, () => {});

  requestAnimationFrame(function frame(now) {
    const s = getSettings();
    const dt = screen.playing ? Math.min(.1, (now - last) / 1000) * s.speed : 0;
    t += dt;
    last = now;
    if (party) {
      confetti.step(dt * 60);
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, confetti.canvas);
    }
    gl.uniform1i(U.uParty, party);
    gl.uniform1i(U.uConfetti, 1);
    gl.uniform2f(U.uRes, cv.width, cv.height);
    gl.uniform1f(U.uTime, t);
    gl.uniform1f(U.uWave, s.wave);
    gl.uniform1f(U.uGlitch, s.glitch);
    gl.uniform1f(U.uCrt, s.crt);
    gl.uniform1f(U.uGrain, s.grain);
    gl.uniform1f(U.uHue, screen.hue);
    gl.uniform1f(U.uPix, s.pix);
    gl.uniform3fv(U.uClicks, clicks);
    gl.uniform1i(U.uText, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    requestAnimationFrame(frame);
  });
  return screen;
}
