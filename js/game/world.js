(function () {
  const TILE = 16;
  const WORLD_WIDTH = 20;
  const WORLD_HEIGHT = 13;
  const styles = getComputedStyle(document.documentElement);
  const palette = {
    ivory: styles.getPropertyValue("--ivory").trim(),
    blue: styles.getPropertyValue("--powder-blue").trim(),
    plum: styles.getPropertyValue("--dried-plum").trim(),
    gold: styles.getPropertyValue("--golden-yellow").trim()
  };
  const papers = [
    { number: 1, id: "education", x: 3, y: 3, rotation: -0.18, text: "I graduated from School No. 72 and entered ADA University through the DIM exam with 660.1 points." },
    { number: 2, id: "ada", x: 6, y: 3, rotation: 0.14, text: "I am a first-year Computer Engineering student at ADA University." },
    { number: 3, id: "breadboard", x: 10, y: 4, rotation: -0.3, text: "For SITE 1101, I built AND, OR, and NOT logic gates on a breadboard. When an LED stayed dark, I checked the connected rows and the transistor-as-switch setup." },
    { number: 4, id: "hour-of-code", x: 14, y: 7, rotation: 0.22, text: "I helped teach an Hour of Code activity at Kalbajar District Full Secondary School No. 18." },
    { number: 5, id: "clubs-languages", x: 16, y: 10, rotation: -0.12, text: "I spend time with the AI, Math, and Cinema clubs at ADA. I speak Azerbaijani natively, English at B2, and Russian at A2." }
  ];
  const paperShapes = [
    [[-9,-5],[-5,-10],[0,-7],[6,-9],[10,-3],[7,2],[9,7],[2,9],[-3,6],[-9,8],[-7,1]],
    [[-8,-7],[-2,-9],[3,-6],[8,-8],[9,-1],[6,4],[8,8],[0,7],[-4,10],[-9,5],[-6,0]],
    [[-10,-3],[-7,-8],[-1,-6],[4,-10],[9,-5],[7,1],[10,5],[4,9],[-2,7],[-8,9],[-9,2]],
    [[-7,-9],[-1,-7],[4,-9],[9,-4],[6,1],[9,7],[2,8],[-3,6],[-9,8],[-8,1],[-10,-4]],
    [[-9,-6],[-4,-9],[1,-6],[7,-9],[10,-2],[6,3],[8,8],[1,7],[-4,10],[-9,5],[-6,0]]
  ];
  const startingPosition = { x: 2, y: 6 };

  function isBlocked(x, y) {
    return x < 1 || y < 1 || x >= WORLD_WIDTH - 1 || y >= WORLD_HEIGHT - 1;
  }

  function polygon(context, points, fill, stroke = null) {
    context.beginPath();
    points.forEach(([x, y], index) => {
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.closePath();
    context.fillStyle = fill;
    context.fill();
    if (stroke) {
      context.strokeStyle = stroke;
      context.lineWidth = 1.5;
      context.stroke();
    }
  }

  function drawCrumple(context, paper, time, active, foundCount) {
    const centerX = paper.x * TILE + TILE / 2;
    const centerY = paper.y * TILE + TILE / 2;
    const locked = paper.number > foundCount + 1;
    const isPrize = paper.number === papers.length;
    const bob = active && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? Math.sin(time / 180) * 1.8
      : 0;
    const shape = paperShapes[(paper.number - 1) % paperShapes.length];
    context.save();
    context.translate(centerX, centerY + bob);
    context.rotate(paper.rotation + (active && bob ? Math.sin(time / 250) * 0.04 : 0));
    if (isPrize) context.scale(1.35, 1.35);
    if (locked) context.globalAlpha = 0.35;

    context.fillStyle = "rgba(110, 30, 59, 0.2)";
    context.beginPath();
    context.ellipse(0, 7, isPrize ? 16 : 12, 4, 0, 0, Math.PI * 2);
    context.fill();

    if (isPrize) {
      context.shadowColor = palette.gold;
      context.shadowBlur = 7;
    }
    polygon(context, shape, isPrize ? palette.gold : palette.ivory, palette.plum);
    context.shadowBlur = 0;
    polygon(context, [[-7,-4],[-3,-7],[0,-2],[-2,3]], palette.blue);
    polygon(context, [[1,-6],[6,-5],[4,0],[0,-2]], palette.gold);
    polygon(context, [[-2,3],[3,0],[7,4],[2,7],[-3,6]], palette.blue);
    context.strokeStyle = palette.plum;
    context.lineWidth = 0.8;
    context.beginPath();
    context.moveTo(-7, -4);
    context.lineTo(1, 0);
    context.lineTo(4, -5);
    context.moveTo(-2, 3);
    context.lineTo(3, 0);
    context.lineTo(2, 7);
    context.stroke();

    context.rotate(-paper.rotation);
    const badgeX = isPrize ? 9 : 7;
    const badgeY = isPrize ? -14 : -12;
    context.fillStyle = palette.gold;
    context.fillRect(badgeX - 5, badgeY - 5, 11, 11);
    context.strokeStyle = palette.plum;
    context.lineWidth = 1;
    context.strokeRect(badgeX - 5, badgeY - 5, 11, 11);
    context.fillStyle = palette.plum;
    context.font = "bold 9px system-ui, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(String(paper.number), badgeX + 0.5, badgeY + 0.5);
    context.restore();
  }

  function drawGirl(context, player, time) {
    const moving = player.walkingUntil > time;
    const frame = moving && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? Math.floor(time / 120) % 2
      : 0;
    const px = player.x * TILE;
    const py = player.y * TILE;
    const armSwing = frame ? 3 : -3;
    const legSwing = frame ? -2 : 2;
    const faceSide = 1;

    context.save();
    context.translate(px + 8, py + 1);
    context.scale(player.facing === "left" ? -1 : 1, 1);

    context.fillStyle = "rgba(110, 30, 59, 0.22)";
    context.beginPath();
    context.ellipse(0, 15, 7, 2.5, 0, 0, Math.PI * 2);
    context.fill();

    // Plum silhouette gives each pixel-art body part a crisp outline.
    context.fillStyle = palette.plum;
    context.fillRect(-6, -8, 12, 10);
    context.fillRect(-3, 1, 6, 3);
    context.fillRect(-5, 3, 10, 9);
    context.fillRect(-7, 4 + armSwing, 3, 8);
    context.fillRect(4, 4 - armSwing, 3, 8);
    context.fillRect(-4 + legSwing, 11, 3, 5);
    context.fillRect(1 - legSwing, 11, 3, 5);
    context.fillRect(-5 + legSwing, 15, 4, 2);
    context.fillRect(1 - legSwing, 15, 4, 2);

    // Hair, skin, dress, arms, legs, and shoes use distinct existing palette colors.
    context.fillStyle = palette.gold;
    context.fillRect(-4, -5, 8, 6);
    context.fillRect(-3, -4, 6, 5);
    context.fillStyle = palette.blue;
    context.fillRect(-5, -8, 10, 3);
    context.fillRect(-6, -6, 3, 6);
    context.fillRect(3, -6, 3, 5);
    if (player.facing !== "up") {
      context.fillRect(faceSide * 1, -2, 1, 1);
    }
    context.fillStyle = palette.gold;
    context.fillRect(-2, 1, 4, 3);
    context.fillStyle = palette.ivory;
    context.fillRect(-4, 4, 8, 7);
    context.fillStyle = palette.gold;
    context.fillRect(-6, 5 + armSwing, 2, 5);
    context.fillRect(4, 5 - armSwing, 2, 5);
    context.fillStyle = palette.gold;
    context.fillRect(-3 + legSwing, 12, 2, 3);
    context.fillRect(1 - legSwing, 12, 2, 3);
    context.fillStyle = palette.plum;
    context.fillRect(-5 + legSwing, 15, 4, 2);
    context.fillRect(1 - legSwing, 15, 4, 2);
    context.fillStyle = palette.ivory;
    context.fillRect(-4 + legSwing, 15, 2, 1);
    context.fillRect(2 - legSwing, 15, 2, 1);
    context.restore();
  }

  function drawWorld(context, player, foundPapers, time = 0) {
    context.clearRect(0, 0, WORLD_WIDTH * TILE, WORLD_HEIGHT * TILE);
    context.fillStyle = palette.ivory;
    context.fillRect(0, 0, WORLD_WIDTH * TILE, WORLD_HEIGHT * TILE);
    context.fillStyle = palette.blue;
    context.fillRect(0, 0, WORLD_WIDTH * TILE, TILE);
    context.fillRect(0, (WORLD_HEIGHT - 1) * TILE, WORLD_WIDTH * TILE, TILE);
    context.fillRect(0, 0, TILE, WORLD_HEIGHT * TILE);
    context.fillRect((WORLD_WIDTH - 1) * TILE, 0, TILE, WORLD_HEIGHT * TILE);
    context.fillStyle = palette.plum;
    context.fillRect(4 * TILE, TILE, 8 * TILE, 2);
    context.fillStyle = palette.gold;
    context.fillRect(5 * TILE, TILE * 2, 6 * TILE, 1);

    papers.forEach((paper) => {
      if (!foundPapers.has(paper.id)) {
        drawCrumple(context, paper, time, paper.number === foundPapers.size + 1, foundPapers.size);
      }
    });
    drawGirl(context, player, time);
  }

  function paperAt(player) {
    return papers.find((paper) => paper.x === player.x && paper.y === player.y) || null;
  }

  window.LibraryWorld = { papers, startingPosition, isBlocked, drawWorld, paperAt };
})();
