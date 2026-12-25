# beamfall — build prompt
<!--⁠​‌​​​‌​‌​‌‌‌‌​‌‌​​‌​‌‌​‌‌‌‌‌​​‌‌​​‌​‌​​​‌​​​​​‌​⁠ uberdesigner prompt format v1 · beamfall · v1.0.0 -->
.\.venv-integration\Scripts\python.exe -m flask --app backend.app run --host 127.0.0.1 --port 5000

## Goal
You're building one full-screen UI motion piece: a dark glass **fintech card held in a beam of light**. On a
near-black page, a 520 × 400 glass card ("02 — SETTLEMENT", a pulsing **Live** badge, "Volume settled today",
**$4.82M ▲ 12.4%** and an area chart with a time axis) sits in the middle of a 1080 × 1080 stage. It plays by itself:

1. **0 – 0.75 s:** a thin, fibrous beam of light falls from above the top of the screen and reaches the card.
2. **0.6 – 1.6 s:** where it meets the card the beam is already flared into a wide bell; light runs from the top
   centre along the card's outline, around the rounded corners and down the sides; the glass lights up from inside,
   the backdrop brightens and eight thin circuit lines on both sides come on and start pulsing outwards.
3. **1.25 – 2.0 s:** the light leaves the card's bottom edge as a second, flared beam that narrows and dissolves
   towards the bottom of the screen.
4. **0.9 – 2.8 s:** the card's content fades in and rises 8 px; the volume counts up from $0.00M to $4.82M and the
   change from 0.0% to 12.4%; the chart draws in from left to right across the full card width; then a marker with a
   dashed guide line and a value tooltip fades in on the curve.
5. **From then on it runs live, forever (no loop):** fibres stream down both beams, sparks ride the light, a faint
   sheen crosses the glass every 10 s, sparkles twinkle in the air, the chart curve slowly morphs, the marker glides
   along it (and the tooltip value follows), the Live badge's ring pulses every 1.6 s.

The original is a self-playing 1080 × 1080 motion concept (one HTML file). The light, the backdrop and the card's
glass are **one WebGL fragment shader** (given below in full: copy it exactly); the circuit lines and the chart are
SVG, the sparks a 2D canvas, and all text is real HTML. This build matches the original's look, motion and timing
exactly, frame for frame. The stage scales as a whole to fit the window; it adds a font-loading gate, reduced motion,
a sharper canvas on high-density screens, and a phone zoom (portrait windows zoom in so the card stays large). Keep
the copy as given; the user swaps in their own content afterwards. There are no images; the only external files are
the two Google Fonts.

## Stack and setup
- Vite + React 19 + TypeScript (strict). Plain CSS: one global tokens file plus CSS Modules per component. No CSS
  framework, no animation library, no WebGL library: raw WebGL 1 for the shader, one shared `requestAnimationFrame`
  loop drives everything from pure functions of time. Written against create-vite 9.3 (Vite 8.3.5, React 19.3.1,
  TypeScript 7.0.2); later minor versions are fine.
- Create the project (create-vite 9 is interactive unless you pass `--no-interactive`):
  ```bash
  npm create vite@latest beamfall -- --template react-ts --no-interactive
  cd beamfall
  npm install
  ```
  Then write the files below; `npm run dev` shows it and `npm run build` must pass.
- Folder layout:
  ```
  index.html                          title, description, empty favicon, Google Fonts link
  src/main.tsx                        renders <App /> in <StrictMode>, imports tokens.css then global.css
  src/App.tsx                         waits for the font faces (M8), renders <Beamfall ready={ready} />
  src/lib/motion.ts                   every motion number, as pure functions of t; the card's geometry (given in full)
  src/lib/clock.ts                    the one shared animation-frame loop (given in full)
  src/lib/stage.ts                    how the stage fits the window; canvas resolution (given in full)
  src/lib/beam.ts                     the WebGL shader and its setup (given in full)
  src/lib/sparks.ts                   the 70 sparks riding the light (given in full)
  src/lib/chart.ts                    the chart's curve and paths (given in full)
  src/styles/tokens.css               all design values (given in full)
  src/styles/global.css               reset (given in full)
  src/components/Beamfall.tsx         the scene, back to front
  src/components/Stage.tsx            the scaled, centred stage (+ Stage.module.css)
  src/components/BeamLight.tsx        the WebGL canvas (given in full) (+ BeamLight.module.css)
  src/components/Circuits.tsx         circuit lines and pulses (+ Circuits.module.css)
  src/components/SettlementCard.tsx   the card's content (+ SettlementCard.module.css)
  src/components/LiveChart.tsx        chart, marker, tooltip, time axis (+ LiveChart.module.css)
  src/components/Sparks.tsx           the sparks canvas (+ Sparks.module.css)
  ```
- Delete the scaffold's leftovers that aren't in this layout (`App.css`, `index.css`, `src/assets/`, the sample icons
  in `public/`, and `public/` itself once it's empty); its other files (`README.md`, `.gitignore`, lint config, `tsconfig.node.json`, `vite.config.ts`)
  stay as they are. The scaffold's `tsconfig.app.json` has no `strict`: add `"strict": true` to its `compilerOptions` and keep its other
  compiler settings (so import types with `import type`, and write ref callbacks with braces so they return nothing).
- Named exports everywhere (`export function App`, `import { App } from "./App"`). Snippets that aren't marked "copy
  this exactly" leave out their import lines.
- `index.html`: keep the scaffold's `lang="en"`, charset and viewport meta; `<title>Beamfall — Glass card in a beam
  of light</title>`; meta description "A glass settlement card with a live chart, held in a beam of light that falls
  from above, wraps around the card and flows on below."; `<link rel="icon" href="data:,">`; preconnects to
  `https://fonts.googleapis.com` and `https://fonts.gstatic.com` (`crossorigin`), and the stylesheet
  `https://fonts.googleapis.com/css2?family=Geist:wght@400;500&family=Geist+Mono:wght@500&display=swap`.
- Keep `<StrictMode>`. Every effect cleans up after itself (StrictMode runs effects twice in development).
- Per-frame updates write straight to the DOM through refs (attributes, `textContent`, inline styles); never set React
  state per frame.

## Design tokens
**Scale.** Everything lives on a fixed **1080 × 1080 stage**, in the original's own pixels, and the stage is scaled
as a whole by one CSS transform (section 1). So every size below is a plain `px` value of the 1080 stage, never
`vw`/`vh`. The card sits at (280, 340), 520 × 400, centred on the stage.

**Type.** [Geist](https://fonts.google.com/specimen/Geist) 400 and 500 and
[Geist Mono](https://fonts.google.com/specimen/Geist+Mono) 500, from Google Fonts (SIL Open Font License). Line
height `normal` everywhere except the big value (1.24, which puts its baseline 56 px below its row's top). The ▲ in
"▲ 12.4%" isn't in Google's Geist Mono subsets, so the browser draws it from the system monospace font: that's
intended (the original does the same).

### `src/styles/tokens.css` (copy this exactly)
```css
/* Every design value. Sizes are stage px: the 1080 × 1080 stage is scaled as a whole to fit the window, so 1px here
   is one pixel of the original 1080² design. The light, the backdrop and the card's glass are drawn by the shader
   (src/lib/beam.ts), with their colours there. */
:root {
  --stage: 1080px;

  /* page */
  --page: #010103;
  --text: #eef3ff;
  --glass-fallback: #070a17; /* the card's glass when WebGL is unavailable */

  /* type */
  --font-sans: "Geist", system-ui, sans-serif;
  --font-mono: "Geist Mono", monospace;

  /* card: 520 × 400 at (280, 340), centred on the stage */
  --card-left: 280px;
  --card-top: 340px;
  --card-width: 520px;
  --card-height: 400px;
  --card-pad-y: 34px;
  --card-pad-x: 38px;
  --card-radius: 34px;

  /* "02 — SETTLEMENT" */
  --index-size: 14px;
  --index-tracking: 0.14em;
  --index-color: rgb(190 210 255 / 0.5);

  /* live badge */
  --live-size: 13px;
  --live-tracking: 0.14em;
  --live-color: rgb(200 225 255 / 0.75);
  --live-bg: rgb(90 150 255 / 0.08);
  --live-ring: rgb(140 185 255 / 0.18);
  --live-gap: 9px;
  --live-pad: 6px 11px 6px 10px;
  --live-dot: 7px;
  --live-dot-color: #8fd0ff;
  --live-dot-glow: #7cc4ff;

  /* "Volume settled today" */
  --label-size: 17px;
  --label-tracking: -0.005em;
  --label-color: rgb(200 215 255 / 0.62);
  --label-gap: 26px; /* above the label */

  /* $4.82M and ▲ 12.4% */
  --value-size: 58px;
  --value-leading: 1.24; /* the design's line height: puts the baseline 56 px below the row's top */
  --value-tracking: -0.035em;
  --value-color: #f4f7ff;
  --value-gap: 6px; /* above the value row */
  --value-chip-gap: 14px;
  --chip-size: 17px;
  --chip-tracking: 0.02em;
  --chip-color: #9fd0ff;

  /* chart: the card's full width, 150 tall, 30 above the card's bottom edge */
  --chart-bottom: 30px;
  --chart-height: 150px;
  --chart-grid: rgb(160 190 255 / 0.08);
  --chart-line-from: #7fb2ff; /* the line's gradient, left → right: this at 0.2 opacity, then the two below */
  --chart-line-mid: #cfe2ff;
  --chart-line-to: #ffffff;
  --chart-line-width: 2.4px;
  --chart-fill: #6aa8ff; /* the area's gradient, 0.38 opacity at the top → 0 at the bottom */
  --chart-guide: rgb(190 215 255 / 0.25);
  --marker: #ffffff;
  --marker-glow: rgb(150 195 255 / 0.25);

  /* time axis */
  --axis-size: 11.5px;
  --axis-tracking: 0.08em;
  --axis-color: rgb(170 190 240 / 0.38);
  --axis-inset: 38px;
  --axis-bottom: 8px;

  /* tooltip */
  --tip-size: 13px;
  --tip-color: #e9f1ff;
  --tip-pad: 5px 8px;
  --tip-radius: 7px;
  --tip-bg: rgb(20 30 70 / 0.85);
  --tip-ring: rgb(150 190 255 / 0.3);

  /* circuit lines */
  --trace: rgb(90 130 255 / 0.16);
  --trace-width: 1.2px;
  --pulse-from: #bcd6ff; /* the pulse's gradient, transparent → opaque left to right */
  --pulse-to: #d8e8ff;
  --pulse-width: 2px;
}
```

### `src/styles/global.css` (copy this exactly)
```css
*,
*::before,
*::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html,
body {
  height: 100%;
  overflow: hidden;
  background: var(--page);
}

body {
  font-family: var(--font-sans);
  color: var(--text);
  -webkit-font-smoothing: antialiased;
}
```

## Assets
| Asset | URL | Used in |
|---|---|---|
| Geist 400, 500 and Geist Mono 500 | `https://fonts.googleapis.com/css2?family=Geist:wght@400;500&family=Geist+Mono:wght@500&display=swap` | `index.html` |

No images, no other files.

## Layout — section by section
Paint order matters, so keep every element in the order given. `Beamfall.tsx` (copy this exactly):
```tsx
import { useStageFit } from "../lib/stage";
import { BeamLight } from "./BeamLight";
import { Circuits } from "./Circuits";
import { SettlementCard } from "./SettlementCard";
import { Sparks } from "./Sparks";
import { Stage } from "./Stage";

// The scene, back to front: the shader (backdrop, light, glass), the circuit lines, the card's content, the sparks.
export function Beamfall({ ready }: { ready: boolean }) {
  const { scale, buffer } = useStageFit();
  return (
    <Stage scale={scale}>
      <BeamLight ready={ready} buffer={buffer} />
      <Circuits ready={ready} />
      <SettlementCard ready={ready} />
      <Sparks ready={ready} buffer={buffer} />
    </Stage>
  );
}
```

### 1. Page and stage (`Stage.tsx`, `src/lib/stage.ts`)
`Stage({ scale, children })` renders `<main className={styles.viewport}>` holding one
`<div className={styles.stage}>` with the inline style `transform: translate(-50%, -50%) scale(${scale})`, children
inside. `Stage.module.css`:
```css
.viewport {
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: var(--page);
}

/* the stage clips at its square, like the original; the shader fades its edges to the page colour */
.stage {
  position: absolute;
  left: 50%;
  top: 50%;
  width: var(--stage);
  height: var(--stage);
  overflow: hidden;
  isolation: isolate;
  transform-origin: center;
}
```
How big the stage is drawn (copy `src/lib/stage.ts` exactly):
```ts
import { useEffect, useState } from "react";
import { STAGE } from "./motion";

// How big the 1080 stage is drawn. Landscape and square windows fit the whole stage (its height, like the original).
// Portrait windows zoom in until the card plus a 40 px margin each side (600 stage px) fills the width, still fitting
// the height, so phones show the card large and crop only the outer circuit lines.
export const FIT_WIDTH = 600;

export interface StageFit {
  scale: number; // screen px per stage px
  buffer: number; // canvas drawing-buffer size: one buffer px per device px, at least the original's 1080, at most 2160
}

export const stageFit = (): StageFit => {
  const scale = Math.min(innerHeight / STAGE, innerWidth / FIT_WIDTH);
  const buffer = Math.min(STAGE * 2, Math.max(STAGE, Math.round(STAGE * scale * devicePixelRatio)));
  return { scale, buffer };
};

/** The current fit; updates on resize (zooming the page changes devicePixelRatio and fires resize too). */
export function useStageFit() {
  const [fit, setFit] = useState(stageFit);
  useEffect(() => {
    const onResize = () =>
      setFit((old) => {
        const next = stageFit();
        return next.scale === old.scale && next.buffer === old.buffer ? old : next;
      });
    addEventListener("resize", onResize);
    return () => removeEventListener("resize", onResize);
  }, []);
  return fit;
}
```
So 1440 × 900 shows the stage at 900 × 900 (scale 0.833), 2560 × 1080 at 1080 × 1080 with dark page on both sides,
a 768 × 1024 tablet at 1024 × 1024 (scale 0.948: the height binds, the stage's sides are cropped), and a 375 × 667
phone at 667 × 667 (scale 0.618: the width rule binds): the card is 321 px wide with 27 px either side, the beam runs
from the top of the screen to the bottom, and the circuit lines run off the screen's edges. The stage's own edges never
show: the shader fades its outer 110 px to the page colour (`#010103`).

### 2. The light, backdrop and glass (`BeamLight.tsx`, `src/lib/beam.ts`)
A `<canvas>` covering the stage (1080 × 1080 stage px), drawn by the shader below. Its drawing buffer is `buffer` ×
`buffer` px from `useStageFit` (one buffer px per screen px, at least 1080, at most 2160), and the shader works in
stage px whatever the buffer size, so a retina screen gets a sharp render of the same picture. What the shader draws,
for orientation (the code is the spec):
- **Backdrop:** near-black `rgb(1, 1, 4)` with a soft navy glow round the card's centre that brightens with `lit`.
- **Top beam:** a column of fibrous light (fbm noise strands flowing down, a white-hot core, blue halo) from above the
  stage to the card's top edge. Its half width is 4.5 px high up and flares into a 154 px bell over the last 190 px
  above the card. Its leading edge is `front` (falls from y −60 to 350 with an ease-in).
- **Edge light:** from the card's top centre, light runs along the outline (distance `|dx| + (y − TOP)`), its reach
  growing with `ign` (to 820 px: the whole outline), as a 1.4 px bright rim plus a 16 px outer glow, with a shimmer
  travelling along it. The bottom edge lights up with `splash`.
- **Bottom beam:** the same fibrous column leaving the bottom edge (154 px flare narrowing to 4 px within ~150 px),
  its front `bot` running from 740 down past the stage, dissolving between y 820 and 1090.
- **Glass:** inside the rounded rectangle (centre (540, 540), half size 260 × 200, radius 34): a deep navy fill,
  blue light leaking in from the top edge (with `ign`, `lit`) and the bottom edge (with `splash`), a diagonal sheen
  sweeping across every 10 s, fine grain and an inner hairline.
- **Sparkles:** about 1.5% of the cells in a 14 px grid hold a tiny twinkling dot that drifts in a small circle,
  fading with distance from the centre line.
- Then: blue → white colour by intensity, a filmic tone curve, the edge fade, and a 1/200 dither against banding.

**`src/lib/beam.ts` (copy this exactly; don't "improve" the shader: every constant is the design):**
```ts
import { BOT, CX, HH, HW, RAD, STAGE, TOP, type Light } from "./motion";

// The light, the backdrop and the card's glass: one full-screen WebGL fragment shader drawn on a square canvas over
// the 1080 stage. p is the fragment's position in stage px (y down), whatever the drawing-buffer size.

const VERTEX = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const f = (n: number) => `${n}.`; // a GLSL float literal from a whole number

const FRAGMENT = `precision highp float;
uniform float uT, uFront, uIgn, uBot, uSplash, uLit;
uniform float uSize, uK; // drawing-buffer size in px, buffer px per stage px
const float CX=${f(CX)},TOP=${f(TOP)},BOT=${f(BOT)},HW=${f(HW)},HH=${f(HH)},RAD=${f(RAD)};
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
float sdRR(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
// fibrous column: x offset dx, half width w, flow coordinate y
float column(float dx,float w,float y,float speed,float seed){
  float u=dx/w;
  float core=exp(-u*u*1.6);
  float hot=exp(-u*u*14.)*1.4;
  float fib=fbm(vec2(u*7.5+seed,y*.010-uT*speed));
  float fib2=vn(vec2(u*26.+seed*3.,y*.03-uT*speed*1.6));
  float strands=.45+.9*fib*fib+.35*fib2;
  return core*strands*1.35+hot;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uSize-gl_FragCoord.y)/uK;
  float x=p.x,y=p.y,dx=x-CX;
  vec3 blue=vec3(.18,.42,1.), violet=vec3(.42,.3,1.), white=vec3(.86,.93,1.);
  // background
  float r=length(p-vec2(CX,(TOP+BOT)*.5));
  vec3 col=vec3(.004,.005,.014)+vec3(.012,.02,.065)*exp(-r/380.)*(.4+.6*uLit);

  float sd=sdRR(p-vec2(CX,(TOP+BOT)*.5),vec2(HW,HH),RAD);
  float I=0.;
  // ---- top beam ----
  if(y<TOP+6.){
    float d=TOP-y;
    float w=4.5+150.*pow(max(0.,1.-d/190.),2.6)+1.5*sin(y*.02+uT*2.);
    float m=smoothstep(uFront+4.,uFront-40.,y);
    I+=column(dx,w,y,2.6,0.)*m*(1.+.6*exp(-d/50.))*smoothstep(-10.,240.,y);
  }
  // ---- bottom beam: leaves the card and dissolves into nothing ----
  if(y>BOT-6.){
    float d=y-BOT;
    float w=4.+146.*exp(-d/50.)+1.2*sin(y*.02-uT*2.);
    float m=smoothstep(uBot+4.,uBot-60.,y);
    float dis=smoothstep(1090.,820.,y);
    I+=column(dx,w,y,3.2,4.)*m*(.85+.5*exp(-d/50.))*dis;
  }
  // ---- soft glow around each beam: round falloff, no cut-offs anywhere ----
  {
    float yt=min(y,TOP);float wt=4.5+150.*pow(max(0.,1.-(TOP-yt)/190.),2.6);
    float vy=max(0.,y-TOP);
    float gT=exp(-pow(dx/(wt*1.05+22.),2.)-pow(vy/55.,2.))*.34;
    float hT=exp(-length(vec2(dx,vy*1.4))/(wt*.9+80.))*.05;
    float mT=smoothstep(uFront+60.,uFront-60.,yt)*smoothstep(-10.,240.,y+vy*3.);
    I+=(gT+hT)*mT;
    float yb=max(y,BOT);float wb=4.+146.*exp(-(yb-BOT)/50.);
    float vb=max(0.,BOT-y);
    float gB=exp(-pow(dx/(wb*1.05+22.),2.)-pow(vb/55.,2.))*.3;
    float hB=exp(-length(vec2(dx,vb*1.4))/(wb*.9+80.))*.045;
    float mB=smoothstep(uBot+60.,uBot-60.,yb)*smoothstep(1090.,820.,yb);
    I+=(gB+hB)*mB;
  }
  // ---- light flowing around the card edge ----
  float aTop=abs(dx)+max(0.,y-TOP);
  float aBot=abs(dx)+max(0.,BOT-y);
  float ign=smoothstep(uIgn*820.+20.,uIgn*820.-60.,aTop);
  float fTop=exp(-max(0.,aTop-70.)/250.)*ign;
  float fBot=exp(-max(0.,aBot-60.)/200.)*smoothstep(0.,1.,uSplash*1.2)*.8;
  float shimmer=.72+.28*sin(aTop*.032-uT*5.)+.12*vn(vec2(aTop*.05-uT*3.,0.));
  float F=max(fTop*shimmer,fBot*(.8+.2*sin(aBot*.04-uT*4.)));
  float rim=exp(-abs(sd)/1.4)*1.6+exp(-abs(sd)/5.)*.55;
  float outer=exp(-max(sd,0.)/16.)*.38*step(0.,sd);
  I+=(rim+outer)*F;
  // ---- card glass ----
  if(sd<0.){
    float lit=uLit;
    vec3 c=mix(vec3(.026,.036,.09),vec3(.022,.03,.078),(y-TOP)/(BOT-TOP));
    float leak=exp(-(y-TOP)/120.)*exp(-pow(dx/230.,2.))*.85*ign;
    float leakB=exp(-(BOT-y)/110.)*exp(-pow(dx/260.,2.))*.35*smoothstep(0.,1.,uSplash);
    c+=blue*(leak*.32+leakB*.4)*lit+violet*leak*.05;
    float sheen=exp(-pow(((x-280.)-(y-340.)*.6-mod(uT*90.,900.)+200.)/90.,2.))*.025;
    c+=vec3(.6,.75,1.)*sheen;
    c+=vec3(.02,.03,.07)*vn(p*.9)*.35; // glass grain
    col=mix(col,c,smoothstep(1.,-1.5,sd));
    // inner hairline
    col+=vec3(.25,.35,.7)*exp(-abs(sd+2.)/0.8)*.08;
  }
  // sparkles in the air
  vec2 g=floor(p/14.); float hh=h21(g);
  if(hh>.985){vec2 c2=(g+.5+.3*vec2(sin(uT+hh*40.),cos(uT*.8+hh*30.)))*14.;float d2=length(p-c2);
    col+=vec3(.5,.7,1.)*exp(-d2*1.2)*(.4+.6*sin(uT*3.+hh*90.))*exp(-abs(dx)/320.)*.8;}
  // colour the light: blue halo -> white core
  vec3 light=mix(blue*1.1,white,smoothstep(.55,2.2,I))*I;
  light+=violet*I*.08;
  col+=light;
  col=1.-exp(-col*1.05);            // filmic-ish tonemap
  col=pow(col,vec3(.92));
  float e=max(smoothstep(430.,540.,abs(dx)),smoothstep(430.,540.,abs(y-540.)));
  col=mix(col,vec3(.004,.005,.012),e); // fade to the page colour at the stage edges
  col+=(h21(p+fract(uT))-.5)/200.;  // dither, kills banding
  gl_FragColor=vec4(col,1.);
}`;

const UNIFORMS = ["uT", "uFront", "uIgn", "uBot", "uSplash", "uLit", "uSize", "uK"] as const;
type UniformName = (typeof UNIFORMS)[number];

export interface Beam {
  draw: (t: number, light: Light) => void;
  dispose: () => void;
}

const compile = (gl: WebGLRenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("createShader failed");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "compile failed");
  return shader;
};

/** Sets up the shader on the canvas; null when WebGL isn't available. The canvas's width/height is the buffer size. */
export function createBeam(canvas: HTMLCanvasElement): Beam | null {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false });
  if (!gl) return null;

  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "link failed");
  gl.useProgram(program);

  // one triangle that covers the whole canvas
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const u = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(program, n)])) as Record<
    UniformName,
    WebGLUniformLocation | null
  >;

  return {
    draw(t, light) {
      const size = canvas.width;
      gl.viewport(0, 0, size, size);
      gl.uniform1f(u.uT, t);
      gl.uniform1f(u.uFront, light.front);
      gl.uniform1f(u.uIgn, light.ign);
      gl.uniform1f(u.uBot, light.bot);
      gl.uniform1f(u.uSplash, light.splash);
      gl.uniform1f(u.uLit, light.lit);
      gl.uniform1f(u.uSize, size);
      gl.uniform1f(u.uK, size / STAGE);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}
```
**`BeamLight.tsx` (copy this exactly):** it sets the shader up once, draws the current moment again whenever the
buffer size changes (resizing a canvas clears it), survives a lost WebGL context, and shows a plain glass card when
WebGL isn't available.
```tsx
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { createBeam, type Beam } from "../lib/beam";
import { useClock } from "../lib/clock";
import { light } from "../lib/motion";
import styles from "./BeamLight.module.css";

// The WebGL layer: backdrop, light beams, the light running round the card's edge, and the card's glass.
export function BeamLight({ ready, buffer }: { ready: boolean; buffer: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const beamRef = useRef<Beam | null>(null);
  const lastT = useRef(0);
  const [failed, setFailed] = useState(false);

  const draw = useCallback((t: number) => {
    lastT.current = t;
    beamRef.current?.draw(t, light(t));
  }, []);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const start = () => {
      try {
        beamRef.current = createBeam(canvas);
      } catch (error) {
        console.error(error);
        beamRef.current = null;
      }
      setFailed(beamRef.current === null);
      draw(lastT.current);
    };
    const onLost = (event: Event) => {
      event.preventDefault(); // allows the browser to restore the context
      beamRef.current = null;
    };
    start();
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", start);
    return () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", start);
      beamRef.current?.dispose();
      beamRef.current = null;
    };
  }, [draw]);

  // a new buffer size clears the canvas: draw the current moment again
  useLayoutEffect(() => draw(lastT.current), [buffer, draw]);

  useClock(draw, ready);

  return (
    <>
      <canvas ref={canvasRef} className={styles.canvas} width={buffer} height={buffer} aria-hidden="true" />
      {failed && <div className={styles.fallback} aria-hidden="true" />}
    </>
  );
}
```
`BeamLight.module.css`:
```css
.canvas {
  position: absolute;
  left: 0;
  top: 0;
  width: var(--stage);
  height: var(--stage);
}

/* without WebGL: a plain glass card so the content stays readable */
.fallback {
  position: absolute;
  left: var(--card-left);
  top: var(--card-top);
  width: var(--card-width);
  height: var(--card-height);
  border-radius: var(--card-radius);
  background: var(--glass-fallback);
}
```

### 3. Circuit lines (`Circuits.tsx`)
An `<svg viewBox="0 0 1080 1080" fill="none" aria-hidden="true">` covering the stage (class `circuits`: `position:
absolute; inset: 0; width: var(--stage); height: var(--stage)`). In `<defs>`, a horizontal `<linearGradient
id="trace-pulse">` (default bounding-box units) with two stops: offset 0 `var(--pulse-from)` at opacity 0, offset 1
`var(--pulse-to)` (set stop colours with CSS classes, not attributes). Then, for each of these eight paths in this
order, a `<g>` with two `<path>`s using the same `d`:
```ts
const TRACES = [
  "M280 470 H220 L180 430 H40",
  "M280 500 H200 L160 540 H-10",
  "M280 560 H236 L196 600 H90",
  "M280 610 H250 L214 646 H20",
  "M800 470 H860 L900 430 H1040",
  "M800 500 H880 L920 540 H1090",
  "M800 560 H844 L884 600 H990",
  "M800 610 H830 L866 646 H1060",
];
```
1. the trace: `stroke: var(--trace)`, `stroke-width: var(--trace-width)` (1.2);
2. the pulse: `pathLength={1}`, `strokeDasharray="0.12 1"`, `stroke: url(#trace-pulse)`, `stroke-width:
   var(--pulse-width)` (2), `stroke-linecap: round`; keep refs to the eight pulse paths in
   `useRef<(SVGPathElement | null)[]>([])` (braced ref callback).

The gradient runs left → right over each path's own box, so on the left traces the pulse is brightest near the card
and on the right traces near the far end: that's the design. The traces ending at x −10 and 1090 are clipped by the
stage.

### 4. Card content (`SettlementCard.tsx`)
The card has **no background**: the glass is the shader's. The `div` only places and clips the content. Copy at the
top of the file: `INDEX = "02 — SETTLEMENT"` (an em dash), `LABEL = "Volume settled today"`, `VOLUME = 4.82`
($ millions), `CHANGE = 12.4` (%). Structure, in this order:
```tsx
<div ref={cardRef} className={styles.card}>
  <div className={styles.row}>
    <span className={styles.index}>{INDEX}</span>
    <span className={styles.live}>
      <span ref={ringRef} className={styles.ring} />
      <span className={styles.dot} />
      Live
    </span>
  </div>
  <div className={styles.label}>{LABEL}</div>
  <div className={styles.values}>
    <span ref={volumeRef} className={styles.volume} />   {/* text written per frame */}
    <span ref={changeRef} className={styles.change} />   {/* text written per frame */}
  </div>
  <LiveChart ready={ready} />
</div>
```
`SettlementCard.module.css` (copy this exactly):
```css
/* no background: the glass is drawn by the shader underneath; this box only holds and clips the content */
.card {
  position: absolute;
  left: var(--card-left);
  top: var(--card-top);
  width: var(--card-width);
  height: var(--card-height);
  padding: var(--card-pad-y) var(--card-pad-x);
  border-radius: var(--card-radius);
  overflow: hidden;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.index {
  font: 500 var(--index-size) var(--font-mono);
  letter-spacing: var(--index-tracking);
  color: var(--index-color);
}

.live {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--live-gap);
  font: 500 var(--live-size) var(--font-mono);
  letter-spacing: var(--live-tracking);
  text-transform: uppercase;
  color: var(--live-color);
  padding: var(--live-pad);
  border-radius: 99px;
  background: var(--live-bg);
  box-shadow: inset 0 0 0 1px var(--live-ring);
}

.dot {
  position: relative;
  width: var(--live-dot);
  height: var(--live-dot);
  border-radius: 50%;
  background: var(--live-dot-color);
  box-shadow: 0 0 8px var(--live-dot-glow);
}

/* the pulse ring: sits on the dot (the badge's 10 px left padding), grows to 2.8× and fades every 1.6 s */
.ring {
  position: absolute;
  left: 10px;
  top: 50%;
  width: var(--live-dot);
  height: var(--live-dot);
  margin-top: calc(var(--live-dot) / -2);
  border-radius: 50%;
  border: 1px solid var(--live-dot-color);
}

.label {
  font-size: var(--label-size);
  color: var(--label-color);
  margin-top: var(--label-gap);
  letter-spacing: var(--label-tracking);
}

.values {
  display: flex;
  align-items: baseline;
  gap: var(--value-chip-gap);
  margin-top: var(--value-gap);
}

.volume {
  font-weight: 500;
  font-size: var(--value-size);
  line-height: var(--value-leading);
  letter-spacing: var(--value-tracking);
  color: var(--value-color);
  font-variant-numeric: tabular-nums;
}

.change {
  font: 500 var(--chip-size) var(--font-mono);
  color: var(--chip-color);
  letter-spacing: var(--chip-tracking);
}
```
At scale 1 this puts: the header row's text centred on y 389 (the badge 75.5 × 29 at (686.5, 374), its right edge at 762, 38 in from the card's); the
label's baseline at y 446 (x 318); the value's baseline at y 513, "$4.82M" starting at x 318, "▲ 12.4%" 14 px after
it on the same baseline.

### 5. Chart, marker, tooltip and time axis (`LiveChart.tsx`)
Keep refs to the reveal rect, the area and line paths, the guide, both circles and the tooltip. Constants at the top
of the file:
```ts
const GRID = [30, 70, 110]; // y of the three grid lines
const TIMES = ["09:00", "11:00", "13:00", "15:00", "17:00"];
/** the tooltip's value at chart y: $300K at the bottom, +$3.1K per chart px up */
const tipValue = (y: number) => `$${Math.round(300 + (CHART_H - y) * 3.1)}K`;
```
It returns a fragment of three siblings inside the card, in this order:
```tsx
<>
  <div className={styles.chart}>
    <svg className={styles.svg} viewBox={`0 0 ${CHART_W} ${CHART_H}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1">
          <stop className={styles.fillTop} offset="0" />
          <stop className={styles.fillBottom} offset="1" />
        </linearGradient>
        <linearGradient id="chart-line" x1="0" y1="0" x2="1" y2="0">
          <stop className={styles.lineFrom} offset="0" />
          <stop className={styles.lineMid} offset="0.55" />
          <stop className={styles.lineTo} offset="1" />
        </linearGradient>
        <clipPath id="chart-reveal">
          <rect ref={revealRef} x="0" y="-20" width="0" height="200" />
        </clipPath>
      </defs>
      <g className={styles.grid}>
        {GRID.map((y) => <line key={y} x1="0" x2={CHART_W} y1={y} y2={y} />)}
      </g>
      <g clipPath="url(#chart-reveal)">
        <path ref={areaRef} className={styles.area} />
        <path ref={lineRef} className={styles.line} />
      </g>
      <line ref={guideRef} className={styles.guide} y1="0" y2={CHART_H} />
      <circle ref={glowRef} className={styles.glow} r="11" />
      <circle ref={dotRef} className={styles.dot} r="4.5" />
    </svg>
  </div>
  <div ref={tipRef} className={styles.tip} />            {/* text written per frame */}
  <div className={styles.axis}>
    {TIMES.map((time) => <span key={time}>{time}</span>)}
  </div>
</>
```
The chart spans the card's full width (it's absolutely placed, so the card's padding doesn't apply), 150 tall, 30
above the card's bottom edge: its top is 220 px into the card (`CHART_TOP`). The tooltip's `left` / `top` are the
marker's position, and its transform centres it above the marker. Gradient stop colours and opacities are set by CSS
classes, not presentation attributes. `LiveChart.module.css` (copy this exactly):
```css
/* the card's full width (the card's padding doesn't apply to it), 30 px above the card's bottom edge */
.chart {
  position: absolute;
  left: 0;
  right: 0;
  bottom: var(--chart-bottom);
  height: var(--chart-height);
}

.svg {
  width: 100%;
  height: 100%;
  overflow: visible;
}

.fillTop {
  stop-color: var(--chart-fill);
  stop-opacity: 0.38;
}

.fillBottom {
  stop-color: var(--chart-fill);
  stop-opacity: 0;
}

.lineFrom {
  stop-color: var(--chart-line-from);
  stop-opacity: 0.2;
}

.lineMid {
  stop-color: var(--chart-line-mid);
}

.lineTo {
  stop-color: var(--chart-line-to);
}

.grid {
  stroke: var(--chart-grid);
  stroke-width: 1;
}

.area {
  fill: url(#chart-fill);
}

.line {
  fill: none;
  stroke: url(#chart-line);
  stroke-width: var(--chart-line-width);
  stroke-linecap: round;
}

.guide {
  stroke: var(--chart-guide);
  stroke-dasharray: 3 4;
}

.glow {
  fill: var(--marker-glow);
}

.dot {
  fill: var(--marker);
}

/* centred above the marker: left / top are the marker's position, set per frame */
.tip {
  position: absolute;
  font: 500 var(--tip-size) var(--font-mono);
  color: var(--tip-color);
  padding: var(--tip-pad);
  border-radius: var(--tip-radius);
  background: var(--tip-bg);
  box-shadow: inset 0 0 0 1px var(--tip-ring);
  white-space: nowrap;
  transform: translate(-50%, -130%);
}

.axis {
  position: absolute;
  left: var(--axis-inset);
  right: var(--axis-inset);
  bottom: var(--axis-bottom);
  display: flex;
  justify-content: space-between;
  font: 500 var(--axis-size) var(--font-mono);
  color: var(--axis-color);
  letter-spacing: var(--axis-tracking);
}
```

### 6. Sparks (`Sparks.tsx`)
A second `<canvas>` over everything (same size as section 2, `width` / `height` = `buffer`), class `canvas`:
`position: absolute; left: 0; top: 0; width: var(--stage); height: var(--stage); mix-blend-mode: screen;
pointer-events: none`. Each frame: `ctx.setTransform(k, 0, 0, k, 0, 0)` with `k = canvas.width / STAGE`, then
`drawSparks(ctx, t, front, bot)` with `front` / `bot` from `light(t)`. Draw t = 0 in a `useLayoutEffect` that depends
on `[buffer, draw]` (a resize clears the canvas), keeping the last t in a ref like `BeamLight` does.

## Motion
All times in seconds. t is the time since the clock started (the first frame after the fonts loaded); it never wraps.
Every motion is a pure function of t, so any moment can be drawn on its own.

### `src/lib/motion.ts` (copy this exactly)
```ts
// Every motion number, as pure functions of t (seconds since the piece started). The intro runs once (0 – 2.8 s),
// then everything keeps moving live: nothing loops, so any moment can be drawn on its own with one call.

export const STAGE = 1080; // the design stage, scaled as a whole to fit the window
export const REDUCED_MOTION_T = 6; // the still frame for prefers-reduced-motion: the settled card in its beam

// Card geometry in stage px: centred at (CX, 540), 520 × 400, corner radius 34.
export const CX = 540;
export const TOP = 340; // card top edge
export const BOT = 740; // card bottom edge
export const HW = 260; // half width
export const HH = 200; // half height
export const RAD = 34; // corner radius

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** 0 → 1 as t goes from a to b, clamped */
export const prog = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const easeInOutCubic = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const easeOutCubic = (k: number) => 1 - Math.pow(1 - k, 3);
export const easeInQuad = (k: number) => k * k;

export interface Light {
  front: number; // y of the falling beam's leading edge: -60 → 350 (just past the card's top edge)
  ign: number; // 0 → 1: light runs from the top centre around the card's outline
  bot: number; // y of the beam leaving the bottom edge: 740 → 1160 (off the stage)
  splash: number; // 0 → 1: the bottom edge lights up
  lit: number; // 0 → 1: the glass glows from inside, the backdrop brightens, the circuit lines come on
}

export const light = (t: number): Light => ({
  front: -60 + (TOP + 70) * easeInQuad(prog(t, 0, 0.75)),
  ign: easeOutCubic(prog(t, 0.62, 1.55)),
  bot: BOT + (1160 - BOT) * easeInQuad(prog(t, 1.25, 1.95)),
  splash: easeOutCubic(prog(t, 1.25, 1.7)),
  lit: easeOutCubic(prog(t, 0.55, 1.4)),
});

/** how far the card content rises as it fades in, px */
export const CARD_RISE = 8;
/** card content: fades in and rises */
export const cardIn = (t: number) => easeOutCubic(prog(t, 0.9, 1.7));
/** the volume and the change count up */
export const countUp = (t: number) => easeOutCubic(prog(t, 1.0, 2.6));
/** the chart draws in from the left, across the full card width */
export const chartReveal = (t: number) => easeInOutCubic(prog(t, 1.2, 2.6));
/** the marker, its guide line and the tooltip fade in (linear) */
export const markerIn = (t: number) => prog(t, 2.4, 2.8);
/** where the marker sits along the chart (0 … 1): starts at 0.28, glides to 0.78 and back, one round in 4π s */
export const markerAt = (t: number) => 0.28 + 0.5 * (0.5 + 0.5 * Math.sin(Math.max(0, t - 2.4) * 0.5 - Math.PI / 2));
/** the live badge's ring: 0 → 1 every 1.6 s */
export const livePulse = (t: number) => (t % 1.6) / 1.6;
/** circuit pulse i's position along its trace: 0 → 1 every 1 / 0.35 s, each trace 0.27 later */
export const tracePulse = (t: number, i: number) => (t * 0.35 + i * 0.27) % 1;
```

### M1 · The clock (`src/lib/clock.ts`, copy this exactly)
```ts
import { useEffect, useRef } from "react";
import { REDUCED_MOTION_T } from "./motion";

// One requestAnimationFrame loop shared by every part of the scene, so they all read the same t (seconds since the
// loop started; it never wraps: the piece keeps running live). With prefers-reduced-motion each subscriber is drawn
// once, at REDUCED_MOTION_T.

type Tick = (t: number) => void;

const subscribers = new Set<Tick>();
let frame = 0;
let start = -1;

const loop = (now: number) => {
  frame = requestAnimationFrame(loop);
  if (start < 0) start = now;
  const t = (now - start) / 1000;
  subscribers.forEach((tick) => tick(t));
};

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useClock(tick: Tick, running: boolean) {
  const tickRef = useRef(tick);
  useEffect(() => {
    tickRef.current = tick;
  });

  useEffect(() => {
    if (!running) return;
    const subscriber: Tick = (t) => tickRef.current(t);
    if (reducedMotion()) {
      subscriber(REDUCED_MOTION_T);
      return;
    }
    subscribers.add(subscriber);
    if (subscribers.size === 1) {
      start = -1;
      frame = requestAnimationFrame(loop);
    }
    return () => {
      subscribers.delete(subscriber);
      if (subscribers.size === 0) cancelAnimationFrame(frame);
    };
  }, [running]);
}
```
Every component defines `const draw = useCallback((t: number) => { … }, [])`, calls `useLayoutEffect(() => draw(0),
[draw])` so the first paint already shows t = 0 (the two canvases use `[buffer, draw]` and their last t instead), and
then `useClock(draw, ready)`.

### M2 · The light (shader uniforms)
`light(t)` feeds the shader each frame (`BeamLight`): `front` falls −60 → 350 over 0 – 0.75 s (ease-in quad); `lit`
0 → 1 over 0.55 – 1.4 s (ease-out cubic); `ign` 0 → 1 over 0.62 – 1.55 s (ease-out cubic); `splash` 0 → 1 over
1.25 – 1.7 s (ease-out cubic); `bot` 740 → 1160 over 1.25 – 1.95 s (ease-in quad). The shader's own clock `uT` = t
drives the flowing fibres (top beam 2.6, bottom 3.2 noise units/s), the edge shimmer, the sheen (`mod(uT·90, 900)`:
every 10 s) and the sparkles.

### M3 · Circuit lines (in `Circuits`)
Per frame: the svg's `style.opacity = 0.4 + 0.6 × lit` (so the traces show faintly from the start); each pulse path
i: `style.strokeDashoffset = -tracePulse(t, i) × 1.1 + 0.12` and `style.opacity = lit × 0.9` (numbers as strings).
Each pulse runs outwards from the card to the far end in 1 / 0.35 = 2.86 s, the eight 0.27 of a run apart.

### M4 · Card content (in `SettlementCard`)
Per frame, with `k = cardIn(t)` and `c = countUp(t)`:
- card: `style.opacity = k`, `style.transform = translateY(${(1 - k) * CARD_RISE}px)` (fades in and rises 8 px over
  0.9 – 1.7 s, ease-out cubic);
- volume: `` `$${(VOLUME * c + 0.004 * Math.sin(t * 2)).toFixed(2)}M` `` (counts over 1.0 – 2.6 s; the ± 0.004 live
  wobble rounds away);
- change: `` `▲ ${(CHANGE * c).toFixed(1)}%` ``;
- the Live ring, with `p = livePulse(t)`: `style.transform = scale(${1 + p * 1.8})`, `style.opacity = (1 − p) × 0.9`
  (grows 1 → 2.8× and fades every 1.6 s).

### M5 · Chart (in `LiveChart`)
Per frame:
- `const d = linePath(t)`; the line's `d` = `d`, the area's `d` = `areaPath(d)` (the curve morphs continuously);
- the reveal rect's `width` = `CHART_W × chartReveal(t)` (draws in over 1.2 – 2.6 s, ease-in-out cubic);
- marker: `u = markerAt(t)`, `x = u × CHART_W`, `y = curveY(u, t)`; both circles' `cx` / `cy` = x / y; the guide's
  `x1` and `x2` = x; the tooltip's `style.left = ${x}px`, `style.top = ${CHART_TOP + y}px`, text
  `` `$${Math.round(300 + (CHART_H - y) * 3.1)}K` `` (as a `tipValue(y)` helper);
- circles, guide and tooltip: `style.opacity = markerIn(t)` (fade in over 2.4 – 2.8 s, linear).
The marker holds at x 145.6 until 2.4 s, then glides to x 405.6 (at 8.68 s) and back (at 14.97 s), and so on.

`src/lib/chart.ts` (copy this exactly):
```ts
// The live area chart: 520 × 150 (the card's full width), 61 points on a curve that slowly morphs over time.

export const CHART_W = 520;
export const CHART_H = 150;
/** the chart's top inside the 400-tall card: card height − 30 bottom gap − chart height (the tooltip is placed from it) */
export const CHART_TOP = 400 - 30 - CHART_H;
const POINTS = 60; // segments

/** the curve's y (chart px, down) at u = 0 … 1 across the chart, at time t */
export const curveY = (u: number, t: number) => {
  const v =
    0.52 +
    0.2 * Math.sin(u * 5.2 + t * 0.55) +
    0.1 * Math.sin(u * 11.3 - t * 0.9 + 1.2) +
    0.05 * Math.sin(u * 23 + t * 1.4) -
    0.22 * u +
    0.28 * u * u;
  return CHART_H - 12 - v * (CHART_H - 30);
};

type Point = [number, number];

const series = (t: number): Point[] => {
  const pts: Point[] = [];
  for (let i = 0; i <= POINTS; i++) {
    const u = i / POINTS;
    pts.push([u * CHART_W, curveY(u, t)]);
  }
  return pts;
};

/** Catmull-Rom through the points, as cubic Béziers (the ends repeat their end point) */
const smoothPath = (pts: Point[]) => {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`;
  }
  return d;
};

/** the line's path at time t; the area is the same path closed along the bottom */
export const linePath = (t: number) => smoothPath(series(t));
export const areaPath = (line: string) => `${line} L${CHART_W} ${CHART_H} L0 ${CHART_H} Z`;
```

### M6 · Sparks
`src/lib/sparks.ts` (copy this exactly). 70 sparks: half on the top beam (from y −20 down to the beam's front, never
past the card's top edge), half on the bottom beam (from the card's bottom edge down to `bot`, at most y 1060). Each
runs at its own speed (0.12 – 0.34 runs/s), sits at its own place across the beam's width, fades in and out along
its run and twinkles; the canvas adds them (`lighter`) and is screen-blended over the scene.
```ts
import { BOT, CX, TOP } from "./motion";

// 70 sparks riding the light, drawn on a 2D canvas (additive, and the canvas is screen-blended over the scene).
// Half ride the top beam from above the stage down to the card, half ride the bottom beam from the card down. Each
// follows its beam's width (lat = its place across it), fades in and out along its run and twinkles.

interface Spark {
  beam: 0 | 1; // 0 top, 1 bottom
  off: number; // start offset along the run, 0 … 1
  speed: number; // runs per second
  lat: number; // place across the beam, -0.5 … 0.5
  size: number;
  phase: number; // twinkle phase
}

// a fixed pseudo-random value for spark i, slot n (0 … 1)
const rand = (i: number, n: number) => {
  const s = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const SPARKS: Spark[] = Array.from({ length: 70 }, (_, i) => ({
  beam: rand(i, 1) < 0.5 ? 0 : 1,
  off: rand(i, 2),
  speed: 0.12 + rand(i, 3) * 0.22,
  lat: rand(i, 4) - 0.5,
  size: 0.6 + rand(i, 5) * 1.6,
  phase: rand(i, 6) * 6.28,
}));

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Draws the sparks at time t, in stage px (the caller has set the transform). front / bot as in light(t). */
export function drawSparks(ctx: CanvasRenderingContext2D, t: number, front: number, bot: number) {
  ctx.clearRect(0, 0, 1080, 1080);
  ctx.globalCompositeOperation = "lighter";
  for (const s of SPARKS) {
    const y0 = s.beam === 0 ? -20 : BOT;
    const y1 = s.beam === 0 ? Math.min(TOP, front) : Math.min(1060, bot);
    if (y1 <= y0 + 5) continue; // that beam hasn't arrived yet
    const k = (s.off + t * s.speed) % 1;
    const y = y0 + (y1 - y0) * k;
    // the beam's half width at y (the shader's top bell / bottom flare)
    const w = s.beam === 0 ? 5 + 150 * Math.pow(Math.max(0, 1 - (TOP - y) / 190), 2.6) : 4 + 146 * Math.exp(-(y - BOT) / 50);
    const x = CX + s.lat * w * 1.6;
    const a =
      (0.35 + 0.65 * Math.abs(Math.sin(t * 3 + s.phase))) *
      Math.sin(Math.PI * k) *
      (s.beam === 0 ? clamp01(y / 240) : clamp01((1060 - y) / 260));
    const r = s.size * 5;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(225,238,255,${a})`);
    g.addColorStop(1, "rgba(120,170,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  }
}
```

### M7 · Resize
`useStageFit` updates `scale` and `buffer` on `resize` (zooming the page fires it too). The canvases get the new
`width` / `height` from React and redraw their last moment in their layout effect; the clock keeps running.

### M8 · Load
`App` (`useState(false)` for `ready`) waits for `Promise.all` of `document.fonts.load()` for `'400 1em "Geist"'`,
`'500 1em "Geist"'` and `'500 1em "Geist Mono"'`, each with a `.catch()` that logs a `console.warn` and carries on
(not `document.fonts.ready`), with a cancelled flag for cleanup, then sets `ready` and renders `<Beamfall
ready={ready} />`. Until then everything shows t = 0 (the dim glass card, the faint circuit lines, no content); the
clock starts with the first frame after that, so the beam always falls with the text already in its font.

### Reduced motion (`prefers-reduced-motion: reduce`)
No clock: each part is drawn once at t = 6 (`REDUCED_MOTION_T`): the card lit in its full beam, $4.82M, ▲ 12.4%,
the marker at x 305 with "$550K".

## Build order
1. Set up the project, `tokens.css`, `global.css`, `index.html` with the fonts.
2. `motion.ts`, `clock.ts`, `stage.ts`, then `Stage` and `BeamLight` with `beam.ts`: at 1080 × 1080 you should see
   the beam fall and wrap round an empty glass card. Check 1440 × 900 (stage 900 × 900, centred) and 375 × 667 (card
   321 px wide).
3. `Circuits`, then `SettlementCard` without the chart, then `LiveChart` with `chart.ts`.
4. `Sparks` with `sparks.ts`.
5. M8 and reduced motion, then check the sizes below.
6. Compare with this description section by section and fix the differences.
After each step: run the project and check it before going on. Judge motion in a visible browser tab: background
tabs and hidden preview panes pause or throttle `requestAnimationFrame`.

## Done when
Positions at a 1080 × 1080 window (stage scale 1). To look at an exact moment, temporarily set `REDUCED_MOTION_T` to
it and turn on reduced-motion emulation (Chrome DevTools → Rendering → "Emulate CSS media feature
prefers-reduced-motion"); set it back to 6 afterwards.
- [ ] t = 0: near-black page, a dim navy glass card at (280, 340), 520 × 400, radius 34, with a faint glow along its
      bottom edge; faint circuit lines; a few sparkles; no beam, no content.
- [ ] t = 0.5: the beam's thin tip at y ≈ 122, falling straight down the centre line.
- [ ] t = 1.0: the bell sits on the card's top edge, light has run most of the way round the outline, the glass and
      the circuit lines are lit; the content at 33% opacity, still "$0.00M" / "▲ 0.0%".
- [ ] t = 1.5: "$3.25M", "▲ 8.4%"; the bottom edge glowing and the bottom beam's front at y ≈ 794; the chart's first
      20 px drawn.
- [ ] t = 2.0: "$4.56M"; the bottom beam reaches past the stage; the chart drawn to x ≈ 356.
- [ ] t = 2.6: "$4.82M", "▲ 12.4%"; the chart drawn across the full width; marker, guide and tooltip half faded in.
- [ ] t = 6: marker at chart (305, 69.5), tooltip "$550K" centred above it; sparks on both beams; fibres flowing.
- [ ] Over the next minute: the curve keeps morphing, the marker glides between x 145.6 and 405.6, the Live ring
      pulses every 1.6 s, pulses run out along the circuit lines every 2.86 s; nothing jumps or repeats abruptly.
- [ ] At 1440 × 900, 1280 × 720, 1920 × 1080, 2560 × 1080 and 667 × 375 the whole stage fits the window's height,
      centred, with no visible stage edge. In portrait the stage is wider than the window and its sides are cropped:
      at 375 × 667 and 390 × 844 the card + 40 px margins fill the width (card 321 / 338 px wide) and the circuit
      lines run off the sides; at 768 × 1024 the height binds first (scale 0.948, card 493 px wide). No scrollbars at
      any size.
- [ ] The canvases' buffers are 1080 × scale × devicePixelRatio px, but never under 1080 or over 2160 (so 1800 at
      1440 × 900 on a 2× screen, 1080 on a 1× one); on a 2× screen the edge rim looks as crisp as the text.
- [ ] Geist and Geist Mono load from Google Fonts (no fallback font visible except the ▲); the value uses tabular
      figures.
- [ ] Reduced motion shows the still t = 6 frame. Without WebGL the card's content shows on a plain dark panel.
- [ ] No console errors.

## Make it yours
- **Copy and numbers:** `INDEX`, `LABEL`, `VOLUME` and `CHANGE` in `SettlementCard.tsx`; `TIMES`, `GRID` and
  `tipValue` in `LiveChart.tsx`; the curve's shape in `curveY` (`chart.ts`).
- **Timing:** `light()`, `cardIn`, `countUp`, `chartReveal`, `markerIn`, `markerAt`, `livePulse` and `tracePulse` in
  `motion.ts`.
- **Colours:** the card, chart and lines in `tokens.css`; the light's `blue`, `violet` and `white` and the glass's
  navy (`c` under "card glass") in the shader in `beam.ts`.
- **The card's size and place:** `TOP`, `BOT`, `HW`, `HH` and `RAD` in `motion.ts` drive the shader and the sparks;
  keep the `--card-*` tokens in step with them.
