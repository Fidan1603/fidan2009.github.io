(function () {
  const TILE = 16;
  const WORLD_WIDTH = 20;
  const WORLD_HEIGHT = 13;
  const styles = getComputedStyle(document.documentElement);
  const palette = {
    background: styles.getPropertyValue("--background").trim(),
    surface: styles.getPropertyValue("--surface").trim(),
    orange: styles.getPropertyValue("--burnt-orange").trim(),
    sage: styles.getPropertyValue("--sage").trim(),
    text: styles.getPropertyValue("--text").trim()
  };
  const stations = [
    { id: "education", label: "Desk / Education", x: 3, y: 3, color: palette.orange },
    { id: "skills", label: "Toolbox / Skills", x: 8, y: 3, color: palette.sage },
    { id: "projects", label: "Bookshelf / Projects", x: 14, y: 3, color: palette.orange },
    { id: "activities", label: "Noticeboard / Activities", x: 3, y: 8, color: palette.sage },
    { id: "contact", label: "Telephone / Contact", x: 13, y: 8, color: palette.orange }
  ];
  const bonusItem = { x: 17, y: 10 };
  const startingPosition = { x: 2, y: 10 };

  function isBlocked(x, y) {
    if (x < 1 || y < 1 || x >= WORLD_WIDTH - 1 || y >= WORLD_HEIGHT - 1) {
      return true;
    }
    return stations.some((station) => x === station.x && y === station.y);
  }

  function drawFloor(context, x, y) {
    context.fillStyle = palette.surface;
    context.fillRect(x * TILE, y * TILE, TILE, TILE);
    if ((x + y) % 2 === 0) {
      context.fillStyle = palette.background;
      context.fillRect(x * TILE, y * TILE, TILE, TILE);
    }
    context.fillStyle = palette.background;
    context.fillRect(x * TILE, y * TILE, TILE, 1);
  }

  function drawWall(context, x, y) {
    context.fillStyle = palette.background;
    context.fillRect(x * TILE, y * TILE, TILE, TILE);
    context.fillStyle = palette.sage;
    context.fillRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 5);
  }

  function drawFurniture(context, station) {
    const left = station.x * TILE;
    const top = station.y * TILE;
    context.fillStyle = palette.background;
    context.fillRect(left - 4, top - 4, TILE + 8, TILE + 8);
    context.fillStyle = station.color;
    context.fillRect(left - 2, top - 2, TILE + 4, TILE + 4);

    if (station.id === "education") {
      context.fillStyle = palette.text;
      context.fillRect(left + 3, top + 3, 10, 5);
      context.fillStyle = palette.sage;
      context.fillRect(left + 7, top + 9, 3, 5);
    } else if (station.id === "skills") {
      context.fillStyle = palette.background;
      context.fillRect(left + 3, top + 5, 10, 7);
      context.fillStyle = palette.text;
      context.fillRect(left + 6, top + 3, 4, 3);
    } else if (station.id === "projects") {
      context.fillStyle = palette.background;
      context.fillRect(left + 2, top + 2, 4, 12);
      context.fillRect(left + 7, top + 2, 4, 12);
      context.fillRect(left + 12, top + 2, 3, 12);
      context.fillStyle = palette.text;
      context.fillRect(left + 3, top + 4, 2, 6);
      context.fillStyle = palette.sage;
      context.fillRect(left + 8, top + 4, 2, 6);
      context.fillStyle = palette.text;
      context.fillRect(left + 13, top + 4, 1, 6);
    } else if (station.id === "activities") {
      context.fillStyle = palette.text;
      context.fillRect(left + 3, top + 3, 10, 8);
      context.fillStyle = palette.orange;
      context.fillRect(left + 5, top + 5, 6, 2);
      context.fillStyle = palette.background;
      context.fillRect(left + 5, top + 8, 4, 1);
    } else {
      context.fillStyle = palette.background;
      context.fillRect(left + 3, top + 3, 10, 10);
      context.fillStyle = palette.text;
      context.fillRect(left + 5, top + 5, 6, 5);
      context.fillStyle = palette.background;
      context.fillRect(left + 7, top + 10, 2, 3);
    }
  }

  function drawWorld(context, player, stamps, foundBonus) {
    context.clearRect(0, 0, WORLD_WIDTH * TILE, WORLD_HEIGHT * TILE);
    for (let y = 0; y < WORLD_HEIGHT; y += 1) {
      for (let x = 0; x < WORLD_WIDTH; x += 1) {
        if (x === 0 || y === 0 || x === WORLD_WIDTH - 1 || y === WORLD_HEIGHT - 1) {
          drawWall(context, x, y);
        } else {
          drawFloor(context, x, y);
        }
      }
    }

    context.fillStyle = palette.background;
    context.fillRect(6 * TILE, 1 * TILE, 4 * TILE, 1);
    context.fillRect(12 * TILE, 1 * TILE, 4 * TILE, 1);
    context.fillStyle = palette.sage;
    context.fillRect(1 * TILE, 6 * TILE, 1, 4 * TILE);
    context.fillRect(18 * TILE, 5 * TILE, 1, 5 * TILE);

    stations.forEach((station) => {
      drawFurniture(context, station);
      if (stamps.has(station.id)) {
        context.fillStyle = palette.background;
        context.fillRect(station.x * TILE + 11, station.y * TILE - 7, 5, 5);
        context.fillStyle = palette.sage;
        context.fillRect(station.x * TILE + 12, station.y * TILE - 6, 3, 3);
      }
    });

    if (!foundBonus) {
      context.fillStyle = palette.background;
      context.fillRect(bonusItem.x * TILE + 5, bonusItem.y * TILE + 5, 7, 7);
      context.fillStyle = palette.sage;
      context.fillRect(bonusItem.x * TILE + 7, bonusItem.y * TILE + 7, 3, 3);
    }

    const px = player.x * TILE;
    const py = player.y * TILE;
    context.fillStyle = palette.background;
    context.fillRect(px + 3, py + 2, 10, 12);
    context.fillStyle = palette.sage;
    context.fillRect(px + 4, py + 2, 8, 4);
    context.fillStyle = palette.text;
    context.fillRect(px + 5, py + 7, 2, 2);
    context.fillRect(px + 9, py + 7, 2, 2);
    context.fillStyle = palette.orange;
    context.fillRect(px + 4, py + 10, 8, 4);
  }

  function stationInReach(player) {
    return stations.find((station) => {
      const distance = Math.abs(player.x - station.x) + Math.abs(player.y - station.y);
      return distance <= 1;
    }) || null;
  }

  window.LibraryWorld = {
    stations,
    bonusItem,
    startingPosition,
    isBlocked,
    drawWorld,
    stationInReach
  };
})();
