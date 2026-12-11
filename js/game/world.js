(function () {
  const WIDTH = 480;
  const HEIGHT = 312;
  const papers = [
    { number: 1, id: "education", x: 78, y: 130, text: "I completed secondary education at School No. 72 and entered ADA University through the DIM exam with 660.1 out of 700." },
    { number: 2, id: "ada", x: 178, y: 58, text: "I am a first-year Computer Engineering student at ADA University." },
    { number: 3, id: "breadboard", x: 286, y: 112, text: "In SITE 1101, I built AND, OR, and NOT logic gates on a breadboard. I checked the connected rows and transistor setup when an LED stayed dark." },
    { number: 4, id: "hour", x: 388, y: 178, text: "I helped teach an Hour of Code activity at Kalbajar District Full Secondary School No. 18." },
    { number: 5, id: "clubs", x: 320, y: 248, text: "I love Sudoku, reading books and programming. I spend time with the AI, Math and Cinema clubs at ADA. I speak Azerbaijani natively, English B2 and Russian A2." }
  ];
  const startingPosition = { x: 48, y: 248, facing: "down", moving: false };
  const obstacles = [
    { x: 18, y: 20, w: 74, h: 84 }, { x: 374, y: 18, w: 82, h: 92 },
    { x: 421, y: 220, w: 46, h: 74 }, { x: 205, y: 194, w: 70, h: 48 },
    { x: 238, y: 18, w: 64, h: 42 }
  ];

  function ellipse(ctx, x, y, rx, ry, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function isBlocked(x, y) {
    if (x < 18 || y < 18 || x > WIDTH - 18 || y > HEIGHT - 18) return true;
    return obstacles.some((o) => x > o.x - 12 && x < o.x + o.w + 12 && y > o.y - 12 && y < o.y + o.h + 12);
  }

  function drawGarden(ctx, time) {
    ctx.fillStyle = "#76966A";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#89A77B";
    for (let y = 8; y < HEIGHT; y += 18) {
      for (let x = y % 36; x < WIDTH; x += 24) {
        ctx.fillRect(x, y, 1, 6);
        ctx.fillRect(x + 3, y + 3, 4, 1);
      }
    }
    ctx.fillStyle = "#CDB58A";
    ctx.beginPath();
    ctx.moveTo(128, 312); ctx.bezierCurveTo(150, 238, 105, 182, 178, 126);
    ctx.bezierCurveTo(226, 92, 300, 142, 324, 74); ctx.bezierCurveTo(352, 31, 394, 42, 420, 10);
    ctx.lineTo(444, 10); ctx.bezierCurveTo(404, 78, 368, 74, 346, 118);
    ctx.bezierCurveTo(322, 168, 248, 130, 210, 169); ctx.bezierCurveTo(166, 222, 185, 274, 160, 312);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#E1CDA7"; ctx.lineWidth = 2; ctx.setLineDash([7, 9]); ctx.stroke(); ctx.setLineDash([]);

    drawTree(ctx, 58, 50, 1, time);
    drawTree(ctx, 412, 58, 1.05, time);
    drawTree(ctx, 450, 258, 0.75, time);
    drawBush(ctx, 235, 32); drawBush(ctx, 224, 224);
    drawStone(ctx, 354, 270); drawStone(ctx, 124, 118); drawStone(ctx, 410, 158);
    [[154,42],[136,214],[344,92],[90,276],[205,154],[274,254],[398,126],[45,184]].forEach((f) => drawFlower(ctx, f[0], f[1], time));
  }

  function drawTree(ctx, x, y, s, time) {
    ctx.fillStyle = "#5A3A27";
    ctx.beginPath(); ctx.roundRect(x - 8 * s, y + 20 * s, 16 * s, 54 * s, 5 * s); ctx.fill();
    ctx.strokeStyle = "#4B3021"; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(x, y + 28 * s); ctx.lineTo(x - 18 * s, y + 4 * s);
    ctx.moveTo(x, y + 34 * s); ctx.lineTo(x + 20 * s, y + 8 * s); ctx.stroke();
    ctx.fillStyle = "#557F50";
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4;
      ellipse(ctx, x + Math.cos(a) * 25 * s, y + Math.sin(a) * 22 * s, 18 * s, 16 * s, i % 2 ? "#557F50" : "#668E5B");
    }
  }

  function drawBush(ctx, x, y) {
    for (let i = 0; i < 5; i++) ellipse(ctx, x + i * 11, y + (i % 2) * 5, 18, 13, i % 2 ? "#557F50" : "#3F6745");
  }

  function drawStone(ctx, x, y) {
    ellipse(ctx, x, y + 4, 15, 7, "#67564A");
    ellipse(ctx, x - 2, y, 12, 7, "#9A8A72");
  }

  function drawFlower(ctx, x, y, time) {
    const sway = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : Math.sin(time / 700 + x) * 1.5;
    ctx.strokeStyle = "#4A733F"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y + 10); ctx.lineTo(x + sway, y - 4); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      ellipse(ctx, x + sway + Math.cos(a) * 4, y - 5 + Math.sin(a) * 4, 3.5, 3.5, i % 2 ? "#F9DD8A" : "#A5BDE1");
    }
  }

  function drawPaper(ctx, paper, time, active, foundCount) {
    if (foundCount >= paper.number) return;
    const locked = paper.number > foundCount + 1;
    const bob = active && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? Math.sin(time / 220) * 2 : 0;
    ctx.save(); ctx.translate(paper.x, paper.y + bob); ctx.rotate(paper.number % 2 ? -0.12 : 0.14);
    ctx.globalAlpha = locked ? 0.55 : 1;
    ellipse(ctx, 2, 10, 13, 5, "rgba(40,42,28,.28)");
    ctx.fillStyle = "#F7F6D7"; ctx.strokeStyle = "#6E1E3B"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-13,-7); ctx.lineTo(-5,-12); ctx.lineTo(4,-9); ctx.lineTo(13,-4);
    ctx.lineTo(9,7); ctx.lineTo(1,11); ctx.lineTo(-10,7); ctx.lineTo(-14,1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#E2DDBA"; ctx.beginPath(); ctx.moveTo(-5,-12); ctx.lineTo(2,-2); ctx.lineTo(-14,1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#F2EDC8"; ctx.beginPath(); ctx.moveTo(4,-9); ctx.lineTo(2,-2); ctx.lineTo(9,7); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#A98E72"; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-5,-12); ctx.lineTo(2,-2); ctx.lineTo(13,-4);
    ctx.moveTo(-14,1); ctx.lineTo(2,-2); ctx.lineTo(1,11); ctx.stroke();
    ctx.fillStyle = "#F9DD8A"; ctx.strokeStyle = "#6E1E3B";
    ctx.beginPath(); ctx.arc(10,-10,8,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#6E1E3B"; ctx.font = "bold 11px DM Sans, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(paper.number,10,-10);
    ctx.restore();
  }

  function drawGirl(ctx, p, time) {
    const moving = p.moving && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frame = moving ? Math.floor(time / 170) % 2 : 0;
    const step = frame ? 5 : -5;
    ctx.save(); ctx.translate(p.x, p.y);
    if (p.facing === "left") ctx.scale(-1, 1);
    ellipse(ctx, 0, 22, 19, 6, "rgba(50,55,38,.30)");
    ctx.lineCap = "round";
    ctx.strokeStyle = "#51342A"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-7,8); ctx.lineTo(-9+step,19); ctx.moveTo(7,8); ctx.lineTo(9-step,19); ctx.stroke();
    ctx.fillStyle = "#6E1E3B";
    ctx.beginPath(); ctx.ellipse(-9+step,21,7,4,0,0,Math.PI*2); ctx.ellipse(9-step,21,7,4,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = "#A5BDE1"; ctx.strokeStyle = "#6E1E3B"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-12,-1); ctx.quadraticCurveTo(0,8,12,-1); ctx.lineTo(16,10);
    ctx.quadraticCurveTo(0,20,-16,10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#C99972"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-11,0); ctx.lineTo(-17-step*.35,10); ctx.moveTo(11,0); ctx.lineTo(17+step*.35,10); ctx.stroke();
    ctx.fillStyle = "#C99972"; ctx.fillRect(-4,-17,8,8);
    ctx.beginPath(); ctx.ellipse(0,-25,10,12,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = "#51342A";
    ctx.beginPath(); ctx.ellipse(0,-29,12,10,Math.PI,0,Math.PI*2); ctx.lineTo(12,-20);
    ctx.quadraticCurveTo(8,-12,3,-17); ctx.quadraticCurveTo(-7,-12,-12,-21); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-10,-29); ctx.quadraticCurveTo(-16,-19,-12,-9);
    ctx.lineTo(-7,-12); ctx.lineTo(-5,-22); ctx.fill();
    ctx.fillStyle = "#51342A";
    ctx.beginPath(); ctx.arc(-4,-26,1.2,0,Math.PI*2); ctx.arc(4,-26,1.2,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = "#9B5B50"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0,-22,3.5,.15*Math.PI,.85*Math.PI); ctx.stroke();
    ctx.restore();
  }

  function drawWorld(ctx, player, foundPapers, time = 0) {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawGarden(ctx, time);
    papers.forEach((p) => drawPaper(ctx, p, time, p.number === foundPapers.size + 1, foundPapers.size));
    drawGirl(ctx, player, time);
  }

  function paperAt(player) {
    return papers.find((p) => Math.hypot(player.x - p.x, player.y - p.y) < 24) || null;
  }

  window.LibraryWorld = { papers, startingPosition, isBlocked, drawWorld, paperAt, WIDTH, HEIGHT };
})();
