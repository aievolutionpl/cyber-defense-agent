// Local vector artwork. Paths and paint come from these constants only.
export function svg(tag, attrs) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

const glyphs = {
  plan: "M9 5H5v16h14V5h-4M9 3h6v4H9zM8 12l1 1 2-2m2 1h3m-8 5 1 1 2-2m2 1h3",
  search: "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Zm-2.25 5.25L21 21",
  timeline: "M3 4v16h18M7 15v-4m5 4V5m5 10V9m4 6v-3",
  compare: "M4 7h16l-4-4m4 14H4l4 4M4 4v6m16 4v6",
  previous: "m15 5-7 7 7 7",
  close: "M6 6l12 12M18 6 6 18",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  files: "M6 2h9l5 5v15H6zM14 2v6h6M9 12h7m-7 4h5",
  radar: "M21.2 8a10 10 0 1 1-5.2-5.2M17.9 11a6 6 0 1 1-4.9-4.9M12 12l8-8M13.5 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0",
  updates: "M21 9a9.5 9.5 0 0 0-16-3L3 9m0-6v6h6M3 15a9.5 9.5 0 0 0 16 3l2-3m0 6v-6h-6",
  bot: "M12 3v4m-2-4h2M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2ZM9 12v3m6-3v3M1 12v3m22-3v3",
  folder: "M3 5h6l2 2h9q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V6q0-1 1-1ZM2 10h20",
  scan: "M4 8V4h4m8 0h4v4M4 16v4h4m8 0h4v-4M15 11a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm-1 3 3 3",
  settings: "M9 5l1-3h4l1 3 2 1 3-.5 2 3.5-2 2v2l2 2-2 3.5-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5L2 15l2-2v-2L2 9l2-3.5L7 6Zm6.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0",
  demo: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM10 8l6 4-6 4Z",
  plus: "M5 12h14M12 5v14",
  refresh: "M21 4v6h-6M21 10a9.1 9.1 0 1 0-.6 6",
  reset: "M3 4v6h6M3 10a9 9 0 1 1 .5 6M12 8v4l3 2",
  menu: "M3 6h18M3 12h18M3 18h18",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  next: "m9 5 7 7-7 7",
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2a16 16 0 0 1 0 20 16 16 0 0 1 0-20Z",
  pause: "M7 5h3v14H7zm7 0h3v14h-3z",
  play: "M7 4v16l13-8Z",
  hand: "M8 13V5a1.6 1.6 0 0 1 3.2 0v6-8a1.6 1.6 0 0 1 3.2 0v8-5a1.6 1.6 0 0 1 3.2 0v6-3a1.6 1.6 0 0 1 3.2 0v5a8 8 0 0 1-14 5L2 13c-1-2 1-4 3-2l3 3",
  code: "m7 6-6 6 6 6M17 6l6 6-6 6M14 3l-4 18",
  pc: "M4 4h16q2 0 2 2v10q0 1-2 1H4q-2 0-2-1V6q0-2 2-2ZM8 21h8m-4-4v4",
  clock: "M3 10a9 9 0 1 1 .5 6M3 4v6h6m3-3v5l3 2",
  chart: "M10 2a10 10 0 1 0 12 12H10zM14 2v8h8a10 10 0 0 0-8-8Z",
  copy: "M9 9h12v12H9ZM15 5V3H3v12h2",
  codex: "M7 3h10l5 5v8l-5 5H7l-5-5V8zM7 9l3 3-3 3m6 0h4",
  ollama: "M6 10C4-4 11 1 10 8h4c-1-7 6-12 4 2 4 2 4 8 0 10-3 3-9 3-12 0-4-2-4-8 0-10ZM8 13v.5m8-.5v.5M8 18c0-4 8-4 8 0s-8 4-8 0Zm3-1h2",
  anthropic: "m3 19 6-14 6 14M5.5 14h7M15 5l6 14",
  openrouter: "M2 12h4c7 0 6-6 10-6h5l-3-3m0 6 3-3M6 12c7 0 6 6 10 6h5l-3-3m0 6 3-3",
  openai: "M12 4a5 5 0 0 1 9 5 5 5 0 0 1-3 9 5 5 0 0 1-9 2 5 5 0 0 1-6-7A5 5 0 0 1 6 5a5 5 0 0 1 6-1ZM8 10l4-2 4 2v5l-4 2-4-2Zm0 0V5m4 3 5-3m-1 5 5 3m-5 2v4m-4-2-5 3m1-5-5-3",
  "local-openai": "M3 3h18v7H3zM3 14h18v7H3zM7 6v1m0 10v1",
};

export function icon(name) {
  const node = svg("svg", { viewBox:"0 0 24 24", "aria-hidden":"true", fill:"none", stroke:"currentColor",
    "stroke-width":1.7, "stroke-linecap":"round", "stroke-linejoin":"round" });
  if (name === "claude-code") {
    for (let i=0;i<12;i++) node.append(svg("path",{d:"M12 2v10",transform:"rotate("+i*30+" 12 12)","stroke-width":2.8}));
  } else if (name === "gemini") {
    const gradient = svg("linearGradient",{id:"star"+starIndex,x2:".9",y2:"1"});
    ["#fe636e","#9d7afb","#42b5ff"].forEach((color,i) => gradient.append(svg("stop",{offset:i/2,"stop-color":color})));
    node.append(gradient, svg("path",{d:"M12 0Q13 11 24 12 13 13 12 24 11 13 0 12 11 11 12 0",fill:"url(#star"+starIndex++ +")",stroke:"none"}));
  } else {
    node.append(svg("path",{d:glyphs[name]}));
  }
  return node;
}
let starIndex = 0;

// Isometric miniatures for the four navigation counters.
export function miniature(kind) {
  const art = svg("svg", { viewBox:"0 0 100 86", "aria-hidden":"true", class:"miniature",
    fill:"none", stroke:"currentColor","stroke-linejoin":"round","stroke-linecap":"round" });
  const path = (d,fill="none",opacity=1,width=1) => art.append(svg("path",{d,fill,opacity,"stroke-width":width}));
  for (let i=0;i<4;i++) {
    const y = 25+i*10;
    path("M0 "+y+"l76 38m24 -38L24 "+(y+38), "none", .12, .8);
  }
  for (const [y,opacity] of [[57,.24],[52,.5]]) path("M14 "+y+"l36 -18 36 18 -36 18Z", "var(--wash)", opacity);
  if (kind === "files") {
    for (const y of [45,35,25]) {
      path("M19 "+y+"l31 16 31 -16v5L50 "+(y+21)+" 19 "+(y+5)+"Z","var(--shade)");
      path("M19 "+y+"l31 -16 31 16 -31 16Z", "var(--face)");
    }
    path("m38 21 19 10m-24-7 14 7m-4-12 19 10", "none",.85,1.6);
  } else if (kind === "radar") {
    for (const r of [32,24,16,8]) art.append(svg("ellipse",{cx:50,cy:40,rx:r,ry:r*.64,fill:"var(--wash)"}));
    path("M50 40 62 21q15 4 19 14Z","currentColor",.55);
    path("M50 40 80 34M50 40V9", "none",.8,1.5);
    for (const [cx,cy] of [[33,32],[62,46],[39,49],[50,9]]) art.append(svg("circle",{cx,cy,r:2,fill:"currentColor"}));
  } else if (kind === "scan") {
    path("M23 46 47 9l6 1 25 38-2 5-28 15-25-14Z","var(--shade)");
    path("m24 51 22-38q2-4 5 0l22 37q2 4-3 4H26q-4 0-2-3Z","var(--face)",1,1.5);
    path("M48.5 26v12m0 7v.5", "none",1,4);
  } else {
    path("M23 26v29l27 14 27-14V26L50 12Z","var(--shade)");
    path("M23 26v29l27 14V40Z","var(--face)");
    path("M23 26 50 12l27 14-27 14Z","var(--face)");
    path("M50 28V4m-9 9 9-9 9 9", "none",1,2.9);
    path("M56 52l14-7m-14 12 9-4", "none",.7,1.5);
  }
  return art;
}
