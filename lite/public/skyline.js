// A local architectural drawing, sized to the banner. The skyline is decorative.
const canvas = document.querySelector("#skyline");
if (canvas && !canvas.closest("[hidden]")) {
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  const cyan = "#59dafa";
  const blue = "#579dff";
  let seed = 128;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function path(points, color, width = 1, fill) {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function line(x, y, toX, toY, color, width) {
    path([[x, y], [toX, toY]], color, width);
  }
  function light(x, y, size) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, size);
    glow.addColorStop(0, "#d5fdff");
    glow.addColorStop(.18, "#68ecff99");
    glow.addColorStop(1, "#52caff00");
    ctx.fillStyle = glow;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }
  function tower(x, y, w, taper, color) {
    const edge = x + w * .64;
    path([[x, 224], [x + taper, y], [edge, y - 6], [x + w - taper, y + 2], [x + w, 224]], color, 1, "#103669");
    path([[edge, y - 6], [x + w - taper, y + 2], [x + w, 224], [edge, 224]], blue, .6, "#0b264f");
    for (let j = y + 4; j < 222; j += 4) {
      const dx = taper * (224 - j) / (224 - y);
      line(x + dx, j, edge, j - 5, color, .32);
      if (random() < .55) line(edge, j - 5, x + w - dx, j + 1, blue, .38);
    }
    for (let i = 3; i < w * .64 - taper; i += 4) line(x + taper + i, y - 1, x + i, 224, color, .38);
  }
  for (let i = 0; i < 85; i++) {
    const x = random() * 900;
    const y = 150 + random() * 65;
    ctx.globalAlpha = .18 + random() * .3;
    tower(x, y, 8 + random() * 20, 0, blue);
  }
  ctx.globalAlpha = .9;
  for (const [x, y, w, taper] of [[270,139,26,1],[297,113,32,0],[335,152,28,0],[365,98,42,6],[410,74,32,1],[445,130,31,0],[625,112,40,3],[662,144,21,1],[689,84,32,2],[726,43,48,10],[768,117,37,1],[812,95,34,2],[847,147,30,0]]) {
    tower(x,y,w,taper,cyan);
  }
  for (const [x,y] of [[426,67],[756,37],[707,78]]) {
    line(x,y,x,y-20,cyan,.8);
    light(x,y-20,5);
  }
  // Cable-stayed crossing above the river.
  for (const [x,y,span] of [[202,117,106],[546,56,176]]) {
    for (let i = 1; i <= 14; i++) {
      const top = y + i * 3;
      line(x - 2, top, x - span + i * span / 16, 209, cyan, .65);
      line(x + 2, top, x + span - i * span / 16, 209, cyan, .65);
    }
    path([[x - 14,226],[x - 2,y],[x + 2,y],[x + 14,226],[x + 8,226],[x, y + 51],[x - 8,226]], "#91f2ff", 1.3, "#124979");
    light(x,y,10);
  }
  line(0,210,900,210,"#0c305b",7);
  line(0,208,900,208,"#a3faff",1.6);
  line(0,212,900,212,blue,1);
  for (let x = 25; x < 900; x += 39) {
    line(x,212,x,225,cyan,1);
    light(x,208,random() * 6 + 2);
  }
  line(0,225,900,225,cyan,.7);
  for (let i = 0; i < 375; i++) {
    const x = random() * 900;
    const y = 227 + random() * 50;
    ctx.globalAlpha = (277-y)/80;
    line(x,y,x + random()*33,y,random() > .6 ? cyan : blue,.6);
  }
}
