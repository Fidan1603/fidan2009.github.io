(function () {
  const WIDTH = 480;
  const HEIGHT = 312;
  const PIXEL_RATIO = Math.min(window.devicePixelRatio || 1, 2);
  const FOOT_HALF_WIDTH = 5;
  const FOOT_HEIGHT = 6;
  const WORLD_BOUNDS = { minX: 28, maxX: WIDTH - 28, minY: 72, maxY: HEIGHT - 7 };
  const papers = [
    { number: 1, id: "education", x: 78, y: 130, text: "I completed secondary education at School No. 72 and entered ADA University through the DIM exam with 660.1 out of 700." },
    { number: 2, id: "ada", x: 178, y: 58, text: "I am a first-year Computer Engineering student at ADA University." },
    { number: 3, id: "breadboard", x: 286, y: 112, text: "In SITE 1101, I built AND, OR, and NOT logic gates on a breadboard. I checked the connected rows and transistor setup when an LED stayed dark." },
    { number: 4, id: "hour", x: 388, y: 178, text: "I helped teach an Hour of Code activity at Kalbajar District Full Secondary School No. 18." },
    { number: 5, id: "clubs", x: 320, y: 248, text: "Languages: Azerbaijani (Native), English (B2), Russian (A2).\nFuture goal: To pursue a career in Artificial Intelligence Engineering.\nI am always eager to learn, explore new technologies, and collaborate on meaningful projects." }
  ];
  const startingPosition = { x: 48, y: 268, facing: "down", moving: false, vx: 0, vy: 0, walkTime: 0 };
  const solidRects = [
    { x: 50, y: 70, w: 16, h: 34 },
    { x: 403, y: 79, w: 17, h: 39 },
    { x: 444, y: 273, w: 12, h: 25 },
    { x: 240, y: 44, w: 15, h: 6 },
    { x: 228, y: 236, w: 15, h: 6 }
  ];
  const solidEllipses = [
    { x: 354, y: 274, rx: 12, ry: 5 },
    { x: 122, y: 118, rx: 10, ry: 5 },
    { x: 408, y: 162, rx: 12, ry: 5 }
  ];

  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduceMotion = reduceMotionQuery.matches;
  reduceMotionQuery.addEventListener("change", (event) => {
    reduceMotion = event.matches;
  });

  function ellipse(ctx, x, y, rx, ry, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function isBlocked(x, y) {
    if (x < WORLD_BOUNDS.minX || x > WORLD_BOUNDS.maxX || y < WORLD_BOUNDS.minY || y > WORLD_BOUNDS.maxY) return true;
    const footLeft = x - FOOT_HALF_WIDTH;
    const footRight = x + FOOT_HALF_WIDTH;
    const footTop = y - FOOT_HEIGHT;
    const footBottom = y;

    if (solidRects.some((rect) =>
      footRight > rect.x && footLeft < rect.x + rect.w &&
      footBottom > rect.y && footTop < rect.y + rect.h
    )) return true;

    const footCenterY = y - FOOT_HEIGHT / 2;
    return solidEllipses.some((stone) => {
      const dx = (x - stone.x) / (stone.rx + FOOT_HALF_WIDTH);
      const dy = (footCenterY - stone.y) / (stone.ry + FOOT_HEIGHT / 2);
      return dx * dx + dy * dy < 1;
    });
  }

  function clampPosition(x, y) {
    return {
      x: Math.max(WORLD_BOUNDS.minX, Math.min(WORLD_BOUNDS.maxX, x)),
      y: Math.max(WORLD_BOUNDS.minY, Math.min(WORLD_BOUNDS.maxY, y))
    };
  }

  function resolvePosition(x, y) {
    const clamped = clampPosition(x, y);
    if (!isBlocked(clamped.x, clamped.y)) return clamped;

    let nearest = { ...startingPosition };
    let nearestDistance = Infinity;
    for (let candidateY = WORLD_BOUNDS.minY; candidateY <= WORLD_BOUNDS.maxY; candidateY += 2) {
      for (let candidateX = WORLD_BOUNDS.minX; candidateX <= WORLD_BOUNDS.maxX; candidateX += 2) {
        if (isBlocked(candidateX, candidateY)) continue;
        const distance = (candidateX - x) ** 2 + (candidateY - y) ** 2;
        if (distance < nearestDistance) {
          nearest = { x: candidateX, y: candidateY };
          nearestDistance = distance;
        }
      }
    }
    return nearest;
  }

  function drawGarden(ctx) {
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

    drawTree(ctx, 58, 50, 1);
    drawTree(ctx, 412, 58, 1.05);
    drawTree(ctx, 450, 258, 0.75);
    drawBush(ctx, 235, 32); drawBush(ctx, 224, 224);
    drawStone(ctx, 354, 270); drawStone(ctx, 124, 118); drawStone(ctx, 410, 158);
    [[154,42],[136,214],[344,92],[90,276],[205,154],[274,254],[398,126],[45,184]].forEach((f) => drawFlower(ctx, f[0], f[1]));
  }

  function drawTree(ctx, x, y, s) {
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

  function drawFlower(ctx, x, y) {
    ctx.strokeStyle = "#4A733F"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y + 10); ctx.lineTo(x, y - 4); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      ellipse(ctx, x + Math.cos(a) * 4, y - 5 + Math.sin(a) * 4, 3.5, 3.5, i % 2 ? "#F9DD8A" : "#A5BDE1");
    }
  }

  function drawPaper(ctx, paper, time, active, foundPapers) {
    if (foundPapers.has(paper.id)) return;
    const foundCount = foundPapers.size;
    const locked = paper.number > foundCount + 1;
    const bob = active && !reduceMotion ? Math.sin(time / 220) * 2 : 0;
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

  const SPRITE_WIDTH = 56;
  const SPRITE_HEIGHT = 76;
  const WALK_SWING = [-3, 0, 3, 0];
  const WALK_BOB = [0, 1, 2, 1];

  function strokeLimb(ctx, x1, y1, x2, y2, color, width) {
    ctx.lineCap = "round";
    ctx.strokeStyle = "#6E1E3B";
    ctx.lineWidth = width + 2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  function drawGirlFrame(ctx, direction, pose) {
    const walking = pose < 4;
    const swing = walking ? WALK_SWING[pose] : 0;
    const hairSway = walking ? swing * 0.35 : 0;
    const plum = "#6E1E3B";
    const hair = "#51342A";
    const skin = "#C99972";

    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    ctx.fillStyle = hair;
    ctx.strokeStyle = plum;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(18, 19);
    ctx.quadraticCurveTo(12, 31, 17 + hairSway, 43);
    ctx.quadraticCurveTo(24, 39, 23, 30);
    ctx.moveTo(36, 18);
    ctx.quadraticCurveTo(45 + hairSway, 26, 40 + hairSway, 40);
    ctx.quadraticCurveTo(34, 37, 34, 28);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(40 + hairSway, 25, 5, 7, 0.25, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    strokeLimb(ctx, 23, 49, 22 + swing, 68, skin, 5);
    strokeLimb(ctx, 33, 49, 34 - swing, 68, skin, 5);
    ctx.fillStyle = plum;
    ctx.strokeStyle = plum;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(21 + swing, 70, 6, 3.5, -0.15, 0, Math.PI * 2);
    ctx.ellipse(35 - swing, 70, 6, 3.5, 0.15, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#A5BDE1";
    ctx.strokeStyle = plum;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(20, 29);
    ctx.quadraticCurveTo(28, 25, 36, 29);
    ctx.lineTo(39, 49);
    ctx.quadraticCurveTo(28, 55, 17, 49);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#F9DD8A";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(19, 43); ctx.quadraticCurveTo(28, 46, 37, 43); ctx.stroke();

    strokeLimb(ctx, 20, 32, 17 - swing * 0.45, 44, skin, 4);
    strokeLimb(ctx, 36, 32, 39 + swing * 0.45, 44, skin, 4);
    ctx.fillStyle = "#F7F6D7";
    ctx.strokeStyle = plum;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(20, 31, 4, 3, -0.3, 0, Math.PI * 2);
    ctx.ellipse(36, 31, 4, 3, 0.3, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = skin;
    ctx.strokeStyle = plum;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(24, 20, 8, 12, 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(28, 15, 9, 8.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    if (direction === "back") {
      ctx.fillStyle = hair;
      ctx.strokeStyle = plum;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(28, 15, 9, 8.5, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = plum;
      if (direction === "side") {
        ctx.beginPath(); ctx.arc(24, 14, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#F7F6D7";
        ctx.beginPath(); ctx.arc(24.4, 13.5, 0.55, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#6E1E3B";
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(23, 20); ctx.lineTo(20, 22); ctx.lineTo(24, 22); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(23, 23); ctx.quadraticCurveTo(25, 24, 27, 22.5); ctx.stroke();
      } else {
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(23, 10); ctx.lineTo(25, 9);
        ctx.moveTo(31, 9); ctx.lineTo(33, 10);
        ctx.stroke();
        ctx.fillStyle = plum;
        ctx.beginPath(); ctx.arc(24, 13, 1.5, 0, Math.PI * 2); ctx.arc(32, 13, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#F7F6D7";
        ctx.beginPath(); ctx.arc(24.3, 12.6, 0.55, 0, Math.PI * 2); ctx.arc(32.3, 12.6, 0.55, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#6E1E3B";
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(28, 15); ctx.lineTo(27, 18); ctx.lineTo(29, 18); ctx.stroke();
        ctx.beginPath(); ctx.arc(28, 20, 3, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      }
    }

    ctx.fillStyle = hair;
    ctx.strokeStyle = plum;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (direction === "back") {
      ctx.ellipse(28, 14, 9, 10, 0, Math.PI, Math.PI * 2);
      ctx.lineTo(37, 18); ctx.quadraticCurveTo(28, 22, 19, 18); ctx.closePath();
    } else if (direction === "side") {
      ctx.ellipse(28, 13, 9, 10, 0, Math.PI, Math.PI * 2);
      ctx.lineTo(37, 16); ctx.quadraticCurveTo(31, 11, 24, 18); ctx.lineTo(19, 21); ctx.closePath();
    } else {
      ctx.ellipse(28, 13, 9, 10, 0, Math.PI, Math.PI * 2);
      ctx.lineTo(37, 17); ctx.quadraticCurveTo(34, 19, 30, 17);
      ctx.lineTo(28, 20); ctx.lineTo(25, 17); ctx.quadraticCurveTo(22, 19, 19, 17); ctx.closePath();
    }
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#6E1E3B";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(20, 8); ctx.quadraticCurveTo(23, 4, 26, 5);
    ctx.moveTo(31, 5); ctx.quadraticCurveTo(35, 5, 37, 9);
    ctx.stroke();
  }

  function createSpriteFrame(direction, pose) {
    const sprite = document.createElement("canvas");
    sprite.width = SPRITE_WIDTH * PIXEL_RATIO;
    sprite.height = SPRITE_HEIGHT * PIXEL_RATIO;
    const spriteContext = sprite.getContext("2d");
    spriteContext.scale(PIXEL_RATIO, PIXEL_RATIO);
    drawGirlFrame(spriteContext, direction, pose);
    return sprite;
  }

  const spriteFrames = {
    front: Array.from({ length: 5 }, (_, pose) => createSpriteFrame("front", pose)),
    back: Array.from({ length: 5 }, (_, pose) => createSpriteFrame("back", pose)),
    side: Array.from({ length: 5 }, (_, pose) => createSpriteFrame("side", pose))
  };

  const backgroundCanvas = document.createElement("canvas");
  backgroundCanvas.width = WIDTH * PIXEL_RATIO;
  backgroundCanvas.height = HEIGHT * PIXEL_RATIO;
  const backgroundContext = backgroundCanvas.getContext("2d");
  backgroundContext.scale(PIXEL_RATIO, PIXEL_RATIO);
  drawGarden(backgroundContext);

  function drawGirl(ctx, player, time) {
    const walking = player.moving && !reduceMotion;
    const pose = walking ? Math.floor(player.walkTime / 0.11) % 4 : 4;
    const facing = player.facing === "up" ? "back" : player.facing === "down" ? "front" : "side";
    const idleBreath = !walking && !reduceMotion ? Math.sin(time / 700) : 0;
    const drawX = Math.round(player.x * PIXEL_RATIO) / PIXEL_RATIO;
    const bodyBob = walking ? WALK_BOB[pose] : idleBreath;
    const drawY = Math.round((player.y - SPRITE_HEIGHT + bodyBob) * PIXEL_RATIO) / PIXEL_RATIO;
    const shadowY = Math.round(player.y * PIXEL_RATIO) / PIXEL_RATIO + 1;

    ellipse(ctx, drawX, shadowY, 13, 4, "rgba(50,55,38,.20)");
    ellipse(ctx, drawX, shadowY, 8, 2, "rgba(50,55,38,.12)");
    ctx.save();
    ctx.translate(drawX, drawY);
    if (player.facing === "right") ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spriteFrames[facing][pose], -SPRITE_WIDTH / 2, 0, SPRITE_WIDTH, SPRITE_HEIGHT);
    ctx.restore();
  }

  function drawWorld(ctx, player, foundPapers, time = 0) {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.drawImage(backgroundCanvas, 0, 0, WIDTH, HEIGHT);
    papers.forEach((paper) => {
      drawPaper(ctx, paper, time, paper.number === foundPapers.size + 1, foundPapers);
    });
    drawGirl(ctx, player, time);
  }

  function paperAt(player) {
    return papers.find((paper) => Math.hypot(player.x - paper.x, player.y - paper.y) < 24) || null;
  }

  window.LibraryWorld = {
    papers,
    startingPosition,
    isBlocked,
    clampPosition,
    resolvePosition,
    drawWorld,
    paperAt,
    WIDTH,
    HEIGHT,
    PIXEL_RATIO
  };
})();
