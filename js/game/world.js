(function () {
  const WIDTH = 480;
  const HEIGHT = 312;
  const PIXEL_RATIO = Math.min(window.devicePixelRatio || 1, 2);
  const FOOT_WIDTH = 8;
  const FOOT_HEIGHT = 6;
  const BOUNDS = { left: 14, right: WIDTH - 14, top: 28, bottom: HEIGHT - 5 };
  const papers = [
    {
      number: 1,
      id: "education",
      label: "PAPER 01 / EDUCATION",
      x: 92,
      y: 249,
      text: "I completed secondary education at School No. 72 and entered ADA University through the DIM exam with 660.1 out of 700. I am a first-year Computer Engineering student.",
      summary: "I completed secondary education at School No. 72, earned 660.1 out of 700 on the DIM exam, and study Computer Engineering at ADA University."
    },
    {
      number: 2,
      id: "toolbox",
      label: "PAPER 02 / TOOLBOX",
      x: 212,
      y: 63,
      text: "Programming, web designing, debugging, troubleshooting, and collaborating.",
      summary: "My listed skills are programming, web designing, debugging, troubleshooting, and collaborating."
    },
    {
      number: 3,
      id: "projects",
      label: "PAPER 03 / PROJECTS",
      x: 294,
      y: 140,
      text: "Logic Gates on a Breadboard: I built AND, OR, and NOT gates using a breadboard, jumper wires, resistors, transistors, LEDs, and a power supply. When an LED stayed dark, I learned to check the connected rows and the transistor-as-switch setup.\n\nHour of Code / Hour of AI: We taught algorithm activities at Kalbajar District Full Secondary School No. 18. When students got stuck, working through examples together helped more than definitions alone.\n\nLine-Following Robot: Our team of 19 programmed and tested a LEGO Mindstorms EV3. Due to technical issues, we lost two of our three scheduled lab sessions. During our final session, the robot only became functional in the last 15 minutes, leaving us with very limited time to complete and test the project. I tested the robot and edited the video.",
      summary: "I built and tested breadboard logic gates, helped teach algorithm activities, and worked with a team on a LEGO Mindstorms EV3 robot."
    },
    {
      number: 4,
      id: "clubs",
      label: "PAPER 04 / CLUBS",
      x: 384,
      y: 210,
      text: "I love playing Sudoku, reading books and programming, and I spend time with the AI, Math and Cinema clubs at ADA.",
      summary: "I enjoy Sudoku, reading, and programming, and spend time with the AI, Math, and Cinema clubs at ADA."
    },
    {
      number: 5,
      id: "looking-ahead",
      label: "PAPER 05 / LOOKING AHEAD",
      x: 325,
      y: 287,
      text: "Languages: Azerbaijani (Native), English (B2), Russian (A2).\n\nFuture goal: To pursue a career in Artificial Intelligence Engineering.\n\nI am always eager to learn, explore new technologies, and collaborate on meaningful projects.",
      summary: "I speak Azerbaijani, English, and Russian, and hope to pursue Artificial Intelligence Engineering."
    }
  ];

  const startingPosition = {
    x: 38,
    y: 273,
    facing: "right",
    vx: 0,
    vy: 0,
    moving: false,
    walkTime: 0
  };

  const trees = [
    { x: 57, y: 48, scale: 1, trunk: { x: 49, y: 76, w: 16, h: 39 }, base: { x: 43, y: 107, w: 28, h: 10 } },
    { x: 423, y: 61, scale: 1, trunk: { x: 415, y: 88, w: 16, h: 40 }, base: { x: 409, y: 120, w: 28, h: 10 } },
    { x: 431, y: 228, scale: 0.9, trunk: { x: 424, y: 252, w: 14, h: 34 }, base: { x: 418, y: 278, w: 26, h: 9 } }
  ];
  const bushes = [
    { x: 167, y: 118, w: 42, h: 20 },
    { x: 261, y: 225, w: 44, h: 22 }
  ];
  const stones = [
    { x: 139, y: 184, w: 28, h: 18 },
    { x: 348, y: 153, w: 30, h: 19 },
    { x: 356, y: 257, w: 28, h: 17 }
  ];
  const obstacles = [
    ...trees.flatMap((tree) => [tree.trunk, tree.base]),
    ...bushes.map((bush) => ({ x: bush.x - 2, y: bush.y - 3, w: bush.w + 4, h: bush.h + 13 })),
    ...stones.map((stone) => ({ x: stone.x - 2, y: stone.y - 3, w: stone.w + 4, h: stone.h + 7 }))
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

  function brick(ctx, x, y, w, h, color, edge, stud = true) {
    ctx.fillStyle = edge;
    ctx.fillRect(x + 2, y + 3, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w - 2, h - 3);
    ctx.fillStyle = "rgba(255,255,255,.24)";
    ctx.fillRect(x + 2, y + 1, w - 6, 2);
    ctx.fillStyle = "rgba(21,19,15,.18)";
    ctx.fillRect(x + 3, y + h - 5, w - 7, 2);
    if (stud) {
      ctx.fillStyle = edge;
      ctx.fillRect(x + w / 2 - 3, y - 2, 7, 4);
      ctx.fillStyle = color;
      ctx.fillRect(x + w / 2 - 3, y - 3, 6, 3);
      ctx.fillStyle = "rgba(255,255,255,.28)";
      ctx.fillRect(x + w / 2 - 2, y - 3, 3, 1);
    }
  }

  function distanceToSegment(px, py, segment) {
    const dx = segment.x2 - segment.x1;
    const dy = segment.y2 - segment.y1;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared ? Math.max(0, Math.min(1, ((px - segment.x1) * dx + (py - segment.y1) * dy) / lengthSquared)) : 0;
    return Math.hypot(px - (segment.x1 + t * dx), py - (segment.y1 + t * dy));
  }

  const pathSegments = [
    { x1: 21, y1: 284, x2: 118, y2: 229 },
    { x1: 118, y1: 229, x2: 193, y2: 189 },
    { x1: 193, y1: 189, x2: 292, y2: 168 },
    { x1: 292, y1: 168, x2: 382, y2: 197 },
    { x1: 382, y1: 197, x2: 463, y2: 155 }
  ];

  function drawPath(ctx) {
    for (let y = 16; y < HEIGHT; y += 14) {
      for (let x = 0; x < WIDTH; x += 22) {
        const centerX = x + 11;
        const centerY = y + 7;
        if (!pathSegments.some((segment) => distanceToSegment(centerX, centerY, segment) < 20)) continue;
        const offset = (Math.floor(y / 14) % 2) * 11;
        brick(ctx, x - offset, y, 22, 14, "#C9AE80", "#A98E67", true);
      }
    }
  }

  function drawTree(ctx, tree) {
    const { x, y, scale } = tree;
    const crownColors = ["#5E8B55", "#77A568", "#4F794A", "#86AE70"];
    const layers = [
      { x: x - 27 * scale, y: y + 9 * scale, w: 25 * scale },
      { x: x - 11 * scale, y: y - 5 * scale, w: 29 * scale },
      { x: x + 8 * scale, y: y + 9 * scale, w: 24 * scale },
      { x: x - 19 * scale, y: y + 23 * scale, w: 30 * scale },
      { x: x + 1 * scale, y: y + 23 * scale, w: 27 * scale }
    ];
    layers.forEach((layer, index) => {
      brick(ctx, layer.x, layer.y, layer.w, 18 * scale, crownColors[index % crownColors.length], "#3F6741", true);
    });

    const trunk = tree.trunk;
    brick(ctx, trunk.x, trunk.y, trunk.w, 15, "#8D5B3D", "#67432F", true);
    brick(ctx, trunk.x, trunk.y + 13, trunk.w, 15, "#A06A45", "#67432F", true);
    brick(ctx, trunk.x, trunk.y + 26, trunk.w, 14, "#8D5B3D", "#67432F", true);
    brick(ctx, tree.base.x, tree.base.y, tree.base.w, tree.base.h, "#9A6846", "#67432F", true);
  }

  function drawBush(ctx, bush) {
    brick(ctx, bush.x, bush.y + 7, bush.w, bush.h, "#5E8B55", "#416B43", true);
    brick(ctx, bush.x + 7, bush.y, bush.w - 8, bush.h, "#78A568", "#416B43", true);
  }

  function drawStone(ctx, stone, index) {
    const colors = ["#928675", "#A39782", "#817768"];
    brick(ctx, stone.x, stone.y + 4, stone.w, stone.h - 3, colors[index % colors.length], "#645C52", true);
    brick(ctx, stone.x + 5, stone.y, stone.w - 8, stone.h - 5, "#A89A83", "#645C52", true);
  }

  function drawFlower(ctx, x, y, petal) {
    ctx.fillStyle = "#4F794A";
    ctx.fillRect(x - 1, y + 1, 2, 10);
    ctx.fillRect(x - 5, y + 5, 5, 2);
    ctx.fillRect(x + 1, y + 7, 5, 2);
    const petals = ["#A5BDE1", "#F9DD8A", "#F7F6D7", "#6E1E3B"];
    const color = petals[petal % petals.length];
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2;
      const px = x + Math.round(Math.cos(angle) * 4);
      const py = y + Math.round(Math.sin(angle) * 4);
      ctx.fillStyle = "#6E1E3B";
      ctx.fillRect(px - 2, py - 2, 5, 5);
      ctx.fillStyle = color;
      ctx.fillRect(px - 1, py - 2, 4, 4);
    }
    ctx.fillStyle = "#F9DD8A";
    ctx.fillRect(x - 1, y - 1, 3, 3);
    ctx.fillStyle = "#A98E67";
    ctx.fillRect(x, y - 2, 2, 2);
  }

  function drawGarden(ctx) {
    const grass = ["#78A46D", "#719D67", "#82AA75", "#6B965F"];
    for (let y = 0; y < HEIGHT; y += 18) {
      for (let x = 0; x < WIDTH; x += 24) {
        const color = grass[(Math.floor(x / 24) + Math.floor(y / 18)) % grass.length];
        ctx.fillStyle = "#4F794A";
        ctx.fillRect(x + 1, y + 2, 23, 17);
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 22, 16);
        ctx.fillStyle = "rgba(255,255,255,.16)";
        ctx.fillRect(x + 2, y + 1, 18, 2);
        ctx.fillStyle = "#527C4C";
        ctx.fillRect(x + 5, y + 5, 5, 2);
        ctx.fillRect(x + 15, y + 10, 5, 2);
        ctx.fillStyle = "#94B884";
        ctx.fillRect(x + 6, y + 4, 3, 2);
        ctx.fillRect(x + 16, y + 9, 3, 2);
      }
    }

    drawPath(ctx);
    trees.forEach((tree) => drawTree(ctx, tree));
    bushes.forEach((bush) => drawBush(ctx, bush));
    stones.forEach((stone, index) => drawStone(ctx, stone, index));
    [
      [104, 49, 0], [127, 91, 1], [92, 176, 2], [190, 62, 3],
      [231, 95, 1], [242, 190, 0], [324, 76, 2], [322, 222, 3],
      [402, 151, 0], [447, 198, 1], [188, 271, 2], [75, 294, 3]
    ].forEach(([x, y, color]) => drawFlower(ctx, x, y, color));
  }

  function isBlocked(x, y) {
    const footLeft = x - FOOT_WIDTH / 2;
    const footRight = x + FOOT_WIDTH / 2;
    const footTop = y - FOOT_HEIGHT;
    const footBottom = y;
    if (footLeft < BOUNDS.left || footRight > BOUNDS.right || footTop < BOUNDS.top || footBottom > BOUNDS.bottom) return true;
    return obstacles.some((rect) =>
      footRight > rect.x && footLeft < rect.x + rect.w &&
      footBottom > rect.y && footTop < rect.y + rect.h
    );
  }

  function clampPosition(x, y) {
    return {
      x: Math.max(BOUNDS.left + FOOT_WIDTH / 2, Math.min(BOUNDS.right - FOOT_WIDTH / 2, x)),
      y: Math.max(BOUNDS.top + FOOT_HEIGHT, Math.min(BOUNDS.bottom, y))
    };
  }

  function resolvePosition(x, y) {
    const clamped = clampPosition(x, y);
    if (!isBlocked(clamped.x, clamped.y)) return clamped;
    const maxRadius = Math.max(WIDTH, HEIGHT);
    for (let radius = 2; radius <= maxRadius; radius += 2) {
      for (let offset = -radius; offset <= radius; offset += 2) {
        const candidates = [
          [x + offset, y - radius],
          [x + offset, y + radius],
          [x - radius, y + offset],
          [x + radius, y + offset]
        ];
        for (const [candidateX, candidateY] of candidates) {
          const candidate = clampPosition(candidateX, candidateY);
          if (!isBlocked(candidate.x, candidate.y)) return candidate;
        }
      }
    }
    return { x: startingPosition.x, y: startingPosition.y };
  }

  function drawPaper(ctx, paper, time, foundPapers) {
    if (foundPapers.has(paper.id)) return;
    const bob = reduceMotion ? 0 : Math.sin(time / 240 + paper.number) * 1.5;
    ctx.save();
    ctx.translate(paper.x, paper.y + bob);
    ctx.rotate(paper.number % 2 ? -0.12 : 0.13);
    ellipse(ctx, 2, 9, 12, 4, "rgba(21,19,15,.24)");
    ctx.fillStyle = "#F7F6D7";
    ctx.strokeStyle = "#6E1E3B";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12, -6); ctx.lineTo(-5, -12); ctx.lineTo(3, -9); ctx.lineTo(12, -4);
    ctx.lineTo(9, 7); ctx.lineTo(1, 10); ctx.lineTo(-10, 7); ctx.lineTo(-13, 1);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#E8E2BF";
    ctx.beginPath(); ctx.moveTo(-5, -12); ctx.lineTo(2, -2); ctx.lineTo(-13, 1); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(3, -9); ctx.lineTo(2, -2); ctx.lineTo(9, 7); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#A98E67";
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-5, -12); ctx.lineTo(2, -2); ctx.lineTo(12, -4); ctx.moveTo(-13, 1); ctx.lineTo(2, -2); ctx.lineTo(1, 10); ctx.stroke();
    ctx.fillStyle = "#F9DD8A";
    ctx.strokeStyle = "#6E1E3B";
    ctx.beginPath(); ctx.arc(9, -10, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#6E1E3B";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(paper.number), 9, -10);
    ctx.restore();
  }

  const SPRITE_WIDTH = 52;
  const SPRITE_HEIGHT = 72;
  const gait = [-3, -1, 2, 3, 1, -2];

  function outlinedBox(ctx, x, y, w, h, fill, highlight = "#FFFFFF") {
    ctx.fillStyle = "#6E1E3B";
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = highlight;
    ctx.fillRect(x + 2, y + 1, Math.max(1, w - 5), 2);
    ctx.fillStyle = "rgba(21,19,15,.2)";
    ctx.fillRect(x + 2, y + h - 3, Math.max(1, w - 4), 2);
  }

  function drawAvatarFrame(ctx, direction, frame) {
    const walking = frame < 6;
    const swing = walking ? gait[frame] : 0;
    const bob = walking ? (frame % 3 === 1 ? 1 : 0) : 0;
    const hairSway = walking ? Math.round(swing / 2) : 0;
    const skin = "#C99972";
    const hair = "#51342A";
    const outfit = "#A5BDE1";
    const back = direction === "back";
    const side = direction === "left" || direction === "right";

    ctx.save();
    ctx.translate(0, bob);
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = hair;
    ctx.strokeStyle = "#6E1E3B";
    ctx.lineWidth = 2;
    ctx.fillRect(15 + hairSway, 13, 22, 25);
    ctx.strokeRect(15 + hairSway, 13, 22, 25);
    ctx.fillRect((direction === "left" ? 11 : 33) + hairSway, 19, 8, 16);
    ctx.strokeRect((direction === "left" ? 11 : 33) + hairSway, 19, 8, 16);

    outlinedBox(ctx, 19 + swing, 50, 7, 15, skin);
    outlinedBox(ctx, 27 - swing, 50, 7, 15, skin);
    outlinedBox(ctx, 17 + swing, 63, 11, 6, "#6E1E3B", "#A5BDE1");
    outlinedBox(ctx, 26 - swing, 63, 11, 6, "#6E1E3B", "#A5BDE1");

    outlinedBox(ctx, 17, 26, 18, 20, outfit);
    outlinedBox(ctx, 14, 43, 24, 12, "#6E1E3B", "#A5BDE1");
    ctx.fillStyle = "#F9DD8A";
    ctx.fillRect(16, 43, 20, 2);
    ctx.fillStyle = "#6E1E3B";
    ctx.fillRect(25, 43, 3, 3);

    outlinedBox(ctx, 12 - swing, 27, 7, 11, outfit);
    outlinedBox(ctx, 35 + swing, 27, 7, 11, outfit);
    outlinedBox(ctx, 12 - swing, 36, 7, 7, skin);
    outlinedBox(ctx, 35 + swing, 36, 7, 7, skin);
    outlinedBox(ctx, 23, 22, 8, 7, skin);

    ctx.fillStyle = "#C99972";
    ctx.strokeStyle = "#6E1E3B";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(17, 4, 20, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#E1B18D";
    ctx.fillRect(19, 6, 7, 3);

    if (!back) {
      ctx.fillStyle = "#6E1E3B";
      if (side) {
        const eyeX = direction === "left" ? 21 : 31;
        ctx.fillRect(eyeX, 13, 3, 3);
        ctx.fillStyle = "#F7F6D7";
        ctx.fillRect(eyeX + 1, 13, 1, 1);
        ctx.strokeStyle = "#6E1E3B";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(eyeX, 19); ctx.lineTo(eyeX + 3, 20);
        ctx.moveTo(eyeX - 1, 11); ctx.lineTo(eyeX + 2, 10);
        ctx.stroke();
      } else {
        ctx.fillRect(21, 12, 3, 4);
        ctx.fillRect(30, 12, 3, 4);
        ctx.fillStyle = "#F7F6D7";
        ctx.fillRect(22, 12, 1, 1);
        ctx.fillRect(31, 12, 1, 1);
        ctx.strokeStyle = "#6E1E3B";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(20, 10); ctx.lineTo(24, 9);
        ctx.moveTo(30, 9); ctx.lineTo(34, 10);
        ctx.moveTo(26, 16); ctx.lineTo(25, 19); ctx.lineTo(28, 19);
        ctx.moveTo(24, 21); ctx.lineTo(27, 22); ctx.lineTo(30, 21);
        ctx.stroke();
      }
    }

    ctx.fillStyle = hair;
    ctx.strokeStyle = "#6E1E3B";
    ctx.lineWidth = 2;
    if (back) {
      ctx.fillRect(17, 4, 20, 11);
      ctx.fillRect(17, 13, 5, 8);
      ctx.fillRect(32, 13, 5, 8);
      ctx.fillRect(20, 20, 14, 5);
    } else if (side) {
      ctx.fillRect(17, 4, 20, 8);
      ctx.fillRect(direction === "left" ? 17 : 30, 10, 9, 7);
      ctx.fillRect(direction === "left" ? 17 : 33, 14, 5, 5);
      ctx.fillRect(15 + hairSway, 6, 6, 8);
    } else {
      ctx.fillRect(17, 4, 20, 8);
      ctx.fillRect(17, 9, 6, 7);
      ctx.fillRect(23, 11, 4, 6);
      ctx.fillRect(28, 10, 4, 7);
      ctx.fillRect(32, 9, 5, 7);
      ctx.fillRect(15 + hairSway, 6, 6, 8);
    }
    ctx.restore();
  }

  function createSprite(direction, frame) {
    const sprite = document.createElement("canvas");
    sprite.width = SPRITE_WIDTH * PIXEL_RATIO;
    sprite.height = SPRITE_HEIGHT * PIXEL_RATIO;
    const spriteContext = sprite.getContext("2d");
    spriteContext.scale(PIXEL_RATIO, PIXEL_RATIO);
    spriteContext.imageSmoothingEnabled = false;
    drawAvatarFrame(spriteContext, direction, frame);
    return sprite;
  }

  const sprites = Object.fromEntries(
    ["front", "back", "left", "right"].map((direction) => [
      direction,
      Array.from({ length: 7 }, (_, frame) => createSprite(direction, frame))
    ])
  );
  const background = document.createElement("canvas");
  background.width = WIDTH * PIXEL_RATIO;
  background.height = HEIGHT * PIXEL_RATIO;
  const backgroundContext = background.getContext("2d");
  backgroundContext.scale(PIXEL_RATIO, PIXEL_RATIO);
  drawGarden(backgroundContext);

  function drawGirl(ctx, player, time) {
    const walking = player.moving && !reduceMotion;
    const frame = walking ? Math.floor(player.walkTime / 0.095) % 6 : 6;
    const direction = player.facing;
    const bodyBob = walking ? (frame % 3 === 1 ? 1 : 0) : (!reduceMotion ? Math.sin(time / 700) : 0);
    const x = Math.round(player.x * PIXEL_RATIO) / PIXEL_RATIO;
    const y = Math.round((player.y - SPRITE_HEIGHT + bodyBob) * PIXEL_RATIO) / PIXEL_RATIO;
    ellipse(ctx, x, player.y + 1, 13, 4, "rgba(21,19,15,.2)");
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprites[direction][frame], x - SPRITE_WIDTH / 2, y, SPRITE_WIDTH, SPRITE_HEIGHT);
    ctx.restore();
  }

  function drawWorld(ctx, player, foundPapers, time = 0) {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.drawImage(background, 0, 0, WIDTH, HEIGHT);
    papers.forEach((paper) => drawPaper(ctx, paper, time, foundPapers));
    drawGirl(ctx, player, time);
  }

  function paperAt(player) {
    return papers.find((paper) => Math.hypot(player.x - paper.x, player.y - paper.y) < 20) || null;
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
