import { land } from "./land.js";

// An orthographic Earth with elevated great-circle routes. Its only inputs
// are the bundled coastline, the clock and the operator's view controls.
const rad = Math.PI / 180, tau = Math.PI * 2;
const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
function point(lon, lat) {
  const r = Math.cos(lat * rad);
  return [r * Math.sin(lon * rad), Math.sin(lat * rad), r * Math.cos(lon * rad)];
}
function createLand() {
  const dots = [];
  for (const [lat, ...runs] of land) {
    const step = 1 / Math.max(.06, Math.cos(lat * rad));
    for (let i = 0; i < runs.length; i += 2) {
      for (let k = Math.ceil(runs[i] / (10 * step)); k * step <= runs[i + 1] / 10; k++) {
        dots.push(point(k * step, lat));
      }
    }
  }
  return dots;
}
const hubs = [[-74,41],[-43,-22],[0,51],[21,52],[55,25],[104,1],[18,-34],[-17,15],[77,28],[139,35],[-123,48],[151,-34],[-99,19],[37,-1]];
const routes = [[0,2],[0,7],[1,7],[2,7],[2,4],[3,8],[3,13],[4,6],[4,5],[5,9],[8,9],[6,1],[10,12],[12,1],[11,5],[9,10],[8,13]];
function arc([start, end], index) {
  const a = point(...hubs[start]), b = point(...hubs[end]);
  const omega = Math.acos(a.reduce((sum, coord, i) => sum + coord * b[i], 0));
  return Array.from({ length: 65 }, (_, step) => {
    const t = step / 64;
    const radius = 1 + Math.sin(Math.PI * t) * (.13 + (index % 3) * .055);
    return a.map((v, i) => radius * (Math.sin((1 - t) * omega) * v + Math.sin(t * omega) * b[i]) / Math.sin(omega));
  });
}

export function mountGlobe(canvas, { pause, reset, onMotion } = {}) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dots = createLand(), paths = routes.map(arc), pins = hubs.map(pair => point(...pair));
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let yaw = -12 * rad, pitch = 24 * rad, clock = 0, last = 0, frame = 0;
  let visible = false, paused = motion.matches, drag = null;
  let velocity = 0;
  const palette = ["#104387","#1469ba","#1586d9","#0ca7ee","#22c2fc","#47d8ff","#8ae9ff","#b2f6ff"];
  const grid = [];
  for (let lat = -75; lat < 90; lat += 15) grid.push(Array.from({length: 121}, (_, i) => point(i * 3, lat)));
  for (let lon = 0; lon < 360; lon += 15) grid.push(Array.from({length: 61}, (_, i) => point(lon, i * 3 - 90)));

  function draw(time) {
    frame = 0;
    if (!visible || document.hidden) { last = 0; return; }
    if (last && time - last < 32 && !paused && !drag) { frame = requestAnimationFrame(draw); return; }
    const dt = last ? Math.min(70, time - last) : 0;
    if (!paused && !drag) {
      clock += dt / 1000;
      yaw += dt * (.000035 + velocity);
      velocity *= Math.exp(-dt / 290);
      frame = requestAnimationFrame(draw);
    }
    last = time;
    const w = canvas.clientWidth, h = canvas.clientHeight, scale = Math.min(devicePixelRatio || 1, 2);
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
      canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const r = Math.min(w * .397, h * .4);
    ctx.translate(w / 2, h * .515);
    ctx.rotate(-.13);
    const cos = Math.cos(yaw), sin = Math.sin(yaw), up = Math.sin(pitch), tilt = Math.cos(pitch);
    function project([x, y, z]) {
      const depth = z * cos - x * sin;
      return [(x * cos + z * sin) * r, (depth * up - y * tilt) * r, depth * tilt + y * up];
    }
    function circle(x, y, size, fill, stroke, width = 1) {
      ctx.beginPath(); ctx.arc(x, y, size, 0, tau);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.lineWidth = width; ctx.strokeStyle = stroke; ctx.stroke(); }
    }
    function glow(x, y, size, color) {
      const g = ctx.createRadialGradient(x,y,0,x,y,size);
      g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + "00");
      circle(x, y, size, g);
    }
    // A circular orbit tilted relative to the camera. Paint the far half
    // before the Earth, so the limb occludes the trail as well as the light.
    function orbit(front) {
      const radius = r*1.31, tilt = .34, angle = clock*.48 + .6;
      ctx.save();
      ctx.rotate(-.34);
      ctx.beginPath();
      ctx.ellipse(0,0,radius,radius*tilt,0,front ? 0 : Math.PI,front ? Math.PI : tau);
      ctx.strokeStyle = front ? "#88ceff57" : "#7ab8f545";
      ctx.lineWidth = .8;
      ctx.stroke();
      for (let i = 38; i >= 0; i--) {
        const a = angle - .015*i;
        if ((Math.sin(a) >= 0) !== front) continue;
        const x = radius*Math.cos(a), y = radius*tilt*Math.sin(a);
        ctx.globalAlpha = (1-i/39)**2;
        if (!i) {
          glow(x,y,18,"#41edffde");
          circle(x,y,4.7,null,"#9fefffbd");
        }
        circle(x,y,i ? 1.45 : 2.4,i ? "#54edff" : "#fff");
      }
      ctx.restore();
    }
    const aura = ctx.createRadialGradient(0,0,r*.96,0,0,r*1.55);
    for (const [offset, color] of [[0,"#28cdffb0"],[.09,"#008dff60"],[.3,"#006bff22"],[1,"#1434ac00"]]) aura.addColorStop(offset, color);
    circle(0,0,r*1.55,aura);
    for (const s of [1.09,1.27,1.48]) circle(0,0,r*s,null,"#438ddb32",.7);
    for (let i = 0; i < 144; i++) {
      const a = i * tau / 144 + clock * .02;
      const x = Math.cos(a), y = Math.sin(a);
      ctx.beginPath(); ctx.moveTo(x*r*1.09,y*r*1.09); ctx.lineTo(x*(r*1.09+(i%6?3:7)),y*(r*1.09+(i%6?3:7)));
      ctx.strokeStyle = i%6 ? "#489fea55" : "#61c8ff90"; ctx.stroke();
    }
    orbit(false);
    const sea = ctx.createRadialGradient(0,0,0,0,0,r);
    for (const [offset, color] of [[0,"#06152d"],[.66,"#072049"],[.91,"#073575"],[.986,"#0a63b2"],[1,"#4db8ee"]]) sea.addColorStop(offset,color);
    circle(0,0,r,sea,"#80eaff",.9);
    glow(-r*.43,-r*.56,r*.86,"#0079e955");
    glow(r*.45,r*.45,r*.77,"#03205187");
    for (const line of grid) {
      ctx.beginPath();
      let join = false;
      for (const p of line) {
        const [x,y,z] = project(p);
        if (z < 0) { join = false; continue; }
        if (join) ctx.lineTo(x,y); else ctx.moveTo(x,y);
        join = true;
      }
      ctx.lineWidth = .55; ctx.strokeStyle = "#39b0ff45"; ctx.stroke();
    }
    // Batch dots by luminance to avoid thousands of canvas state changes per frame.
    const buckets = palette.map(() => []);
    for (let i = 0; i < dots.length; i++) {
      const [x,y,z] = project(dots[i]);
      if (z < .015) continue;
      const light = 2.1 + 2.6*z - 2.25*y/r - 1.25*x/r + ((i*17)%13)/6 - 1;
      buckets[clamp(Math.round(light),0,7)].push(x,y,z);
    }
    buckets.forEach((coords, i) => {
      ctx.beginPath();
      for (let j = 0; j < coords.length; j += 3) {
        const size = Math.max(.6, r*.0059) * (.65 + .35*coords[j+2]);
        ctx.moveTo(coords[j]+size, coords[j+1]); ctx.arc(coords[j],coords[j+1],size,0,tau);
      }
      ctx.fillStyle = palette[i]; ctx.fill();
    });
    for (const [i, path] of paths.entries()) {
      const head = ((clock * .22 + i * .37) % 1) * 64;
      const blue = i%3 === 1;
      ctx.beginPath();
      let join = false, tip, previous;
      for (const [step, p] of path.entries()) {
        const [x,y,z] = project(p);
        if (z < 0 && x*x + y*y < r*r) { join = false; continue; }
        if (join) ctx.lineTo(x,y); else ctx.moveTo(x,y);
        if (join && step === Math.floor(head)+1) {
          const f = head - Math.floor(head);
          tip = [previous[0]+(x-previous[0])*f,previous[1]+(y-previous[1])*f];
        }
        previous = [x,y];
        join = true;
      }
      ctx.strokeStyle = blue ? "#629fffcc" : "#56efffb5"; ctx.lineWidth = 1;
      ctx.shadowBlur = 6; ctx.shadowColor = blue ? "#3285ff" : "#00dee9"; ctx.stroke(); ctx.shadowBlur = 0;
      if (tip) { glow(...tip,7,"#83ffffba"); circle(...tip,1.3,"#fff"); }
    }
    pins.forEach((p,i) => {
      const [x,y,z] = project(p);
      if (z < .05) return;
      const pulse = (clock * .54 + i * .27) % 1;
      glow(x,y,14,"#1bfaffdd");
      ctx.globalAlpha = 1-pulse;
      circle(x,y,4+pulse*10,null,"#6cfbff",.9);
      ctx.globalAlpha = 1;
      circle(x,y,3.8,"#00d5ff","#d8ffff",.9); circle(x,y,1.9,"#fff");
    });
    glow(-r*.74, -r*.67, r*.21, "#30dcffad");
    orbit(true);
  }

  function restart() {
    last = 0;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  }
  function setPause(value) { velocity = 0; paused = value; onMotion?.(!paused); restart(); }
  function home() { velocity = 0; yaw = -12*rad; pitch = 24*rad; clock = 0; restart(); }
  pause?.addEventListener("click", () => setPause(!paused));
  reset?.addEventListener("click", home);
  if (canvas.hasAttribute("tabindex")) {
    canvas.addEventListener("pointerdown", e => {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      velocity = 0;
      drag = { x: e.clientX, y: e.clientY, yaw, pitch, time:e.timeStamp };
    });
    canvas.addEventListener("pointermove", e => {
      if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
      const next = drag.yaw + (e.clientX-drag.x)*.007;
      if (!paused && !motion.matches) velocity = clamp((next-yaw)/Math.max(10,e.timeStamp-drag.time),-.0025,.0025);
      drag.time = e.timeStamp;
      yaw = next;
      pitch = clamp(drag.pitch + (e.clientY-drag.y)*.007, -1.3, 1.3);
      restart();
    });
    canvas.addEventListener("lostpointercapture", e => {
      if (!drag || e.timeStamp-drag.time > 80) velocity = 0;
      drag = null;
      restart();
    });
    canvas.addEventListener("keydown", e => {
      if (e.key === "Home") { e.preventDefault(); return home(); }
      if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)) return;
      e.preventDefault();
      velocity = 0;
      yaw += (Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft"))*.2;
      pitch = clamp(pitch + (Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp"))*.15, -1.3, 1.3);
      restart();
    });
  }
  new ResizeObserver(restart).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; restart(); }).observe(canvas);
  document.addEventListener("visibilitychange", restart);
  motion.addEventListener("change", () => setPause(motion.matches));
  setPause(paused);
}
