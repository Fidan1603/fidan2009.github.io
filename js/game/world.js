(function () {
  const TILE = 16;
  const WORLD_WIDTH = 20;
  const WORLD_HEIGHT = 13;
  const styles = getComputedStyle(document.documentElement);
  const palette = {
    ivory: styles.getPropertyValue("--ivory").trim(),
    powder: styles.getPropertyValue("--powder-blue").trim(),
    plum: styles.getPropertyValue("--dried-plum").trim(),
    gold: styles.getPropertyValue("--golden-yellow").trim()
  };

  const papers = [
    { id: "education", x: 3, y: 3, text: "I graduated from School No. 72." },
    { id: "dim", x: 7, y: 3, text: "The DIM exam admitted me to ADA University with 660.1 points." },
    { id: "ada", x: 14, y: 3, text: "I am a first-year Computer Engineering student at ADA University." },
    { id: "breadboard", x: 17, y: 6, text: "In SITE 1101, I built AND, OR, and NOT logic gates on a breadboard." },
    { id: "hour", x: 13, y: 9, text: "I helped teach the Hour of Code / Hour of AI activity." },
    { id: "robotics", x: 8, y: 10, text: "I worked with a team on a LEGO Mindstorms EV3 line-following robot." },
    { id: "clubs", x: 3, y: 9, text: "I spend time with the AI, Math, and Cinema clubs at ADA." },
    { id: "languages", x: 15, y: 11, text: "I speak Azerbaijani natively, English at B2, and Russian at A2." },
    { id: "debugging", x: 17, y: 9, text: "My debugging habit is to check the connection and the symptom before changing anything." }
  ];

  const startingPosition = { x: 2, y: 6 };

  function isBlocked(x, y) {
    return x < 1 || y < 1 || x >= WORLD_WIDTH - 1 || y >= WORLD_HEIGHT - 1;
  }

  function drawPaper(context, paper) {
    const left = paper.x * TILE;
    const top = paper.y * TILE;
    context.fillStyle = palette.plum;
    context.fillRect(left + 3, top + 3, 10, 9);
    context.fillStyle = palette.ivory;
    context.fillRect(left + 4, top + 4, 8, 7);
    context.fillStyle = palette.powder;
    context.fillRect(left + 6, top + 6, 4, 1);
    context.fillRect(left + 6, top + 8, 3, 1);
  }

  function drawTulip(context) {
    const left = 17 * TILE;
    const top = 9 * TILE;
    context.fillStyle = palette.plum;
    context.fillRect(left + 7, top + 8, 2, 8);
    context.fillStyle = palette.powder;
    context.fillRect(left + 3, top + 3, 10, 7);
    context.fillStyle = palette.gold;
    context.fillRect(left + 6, top + 1, 4, 5);
  }

  function drawGirl(context, player) {
    const px = player.x * TILE;
    const py = player.y * TILE;
    context.fillStyle = palette.plum;
    context.fillRect(px + 3, py + 2, 10, 12);
    context.fillStyle = palette.gold;
    context.fillRect(px + 5, py + 1, 6, 5);
    context.fillStyle = palette.ivory;
    context.fillRect(px + 5, py + 6, 6, 5);
    context.fillStyle = palette.powder;
    context.fillRect(px + 4, py + 11, 8, 3);
    context.fillStyle = palette.plum;
    context.fillRect(px + 5, py + 7, 1, 1);
    context.fillRect(px + 10, py + 7, 1, 1);
  }

  function drawWorld(context, player, foundPapers) {
    context.clearRect(0, 0, WORLD_WIDTH * TILE, WORLD_HEIGHT * TILE);
    context.fillStyle = palette.ivory;
    context.fillRect(0, 0, WORLD_WIDTH * TILE, WORLD_HEIGHT * TILE);

    context.fillStyle = palette.powder;
    context.fillRect(0, 0, WORLD_WIDTH * TILE, TILE);
    context.fillRect(0, (WORLD_HEIGHT - 1) * TILE, WORLD_WIDTH * TILE, TILE);
    context.fillRect(0, 0, TILE, WORLD_HEIGHT * TILE);
    context.fillRect((WORLD_WIDTH - 1) * TILE, 0, TILE, WORLD_HEIGHT * TILE);

    context.fillStyle = palette.plum;
    context.fillRect(4 * TILE, 1 * TILE, 8 * TILE, 2);
    context.fillStyle = palette.gold;
    context.fillRect(5 * TILE, 2 * TILE, 6 * TILE, 1);

    papers.forEach((paper) => {
      if (!foundPapers.has(paper.id)) drawPaper(context, paper);
    });

    if (foundPapers.size === papers.length) drawTulip(context);
    drawGirl(context, player);
  }

  function paperInReach(player) {
    return papers.find((paper) =>
      !paper.found && Math.abs(player.x - paper.x) + Math.abs(player.y - paper.y) <= 1
    ) || null;
  }

  window.LibraryWorld = {
    papers,
    startingPosition,
    isBlocked,
    drawWorld,
    paperInReach
  };
})();
