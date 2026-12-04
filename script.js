
(() => {
  const container = document.getElementById("juego-contenedor");
  if (!container) return;

  // Evita duplicar el juego si el archivo se carga más de una vez.
  if (container.dataset.pixelGame === "loaded") return;
  container.dataset.pixelGame = "loaded";

  container.innerHTML = `
    <div class="pixel-game">
      <div class="pixel-heading">
        <span>AVENTURA · CONSERVACIÓN</span>
        <h3>Rumbo a la selva protegida</h3>
        <p>Avanza con cuidado, observa a los cazadores y utiliza los escondites.</p>
      </div>

      <div class="pixel-hud">
        <span>🌿 DISTANCIA: <b id="pixel-distance">0%</b></span>
        <span>❤️ OPORTUNIDADES: <b id="pixel-lives">3</b></span>
      </div>

      <div class="pixel-screen">
        <canvas id="pixel-canvas" width="900" height="420"
          aria-label="Videojuego de un rinoceronte que cruza una selva"></canvas>
      </div>

      <div class="pixel-status" id="pixel-status" aria-live="polite">
        ¡La aventura comienza! Observa el movimiento de los cazadores.
      </div>

      <div class="pixel-controls">
        <button id="pixel-left" type="button" disabled>◀</button>
        <button id="pixel-move" type="button" disabled>AVANZAR ▶</button>
        <button id="pixel-hide" type="button" disabled>🌿 ESCONDERSE</button>
      </div>

      <p class="pixel-help">
        Teclado: ← → para moverte y ESPACIO para esconderte.
        En celular, mantén pulsado AVANZAR.
      </p>

      <div class="pixel-bottom">
        <button id="pixel-start" type="button">COMENZAR AVENTURA</button>
        <button id="pixel-restart" type="button">REINICIAR</button>
      </div>

      <div id="pixel-result" class="pixel-result" aria-live="polite"></div>
    </div>
  `;

  const style = document.createElement("style");
  style.textContent = `
    .pixel-game {
      width: min(100%, 960px);
      margin: 25px auto;
      padding: 20px;
      box-sizing: border-box;
      color: #e8f0d5;
      background: #14251e;
      border: 3px solid #536d43;
      border-radius: 12px;
      font-family: monospace;
      text-align: center;
      box-shadow: 0 8px 0 #0b1712;
    }

    .pixel-heading > span {
      color: #b9d47e;
      font-size: 12px;
      letter-spacing: 2px;
    }

    .pixel-heading h3 {
      margin: 12px 0;
      color: #e8dba4;
      font-size: clamp(21px, 4vw, 32px);
    }

    .pixel-heading p {
      line-height: 1.6;
      font-family: Arial, sans-serif;
      font-size: 14px;
    }

    .pixel-hud {
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      margin: 18px 0 10px;
      padding: 12px;
      background: #243d2d;
      border: 2px solid #6c8650;
      font-size: 12px;
    }

    .pixel-screen {
      width: 100%;
      overflow: hidden;
      border: 4px solid #80935a;
      background: #8ebc78;
      line-height: 0;
    }

    #pixel-canvas {
      display: block;
      width: 100%;
      height: auto;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
    }

    .pixel-status {
      min-height: 22px;
      margin: 14px 0;
      padding: 12px;
      background: #263e2e;
      color: #e9e8bb;
      font-size: 13px;
      line-height: 1.5;
    }

    .pixel-controls,
    .pixel-bottom {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 9px;
      margin: 12px 0;
    }

    .pixel-game button {
      padding: 13px 15px;
      border: 2px solid #9bae6b;
      border-radius: 4px;
      background: #d2d99b;
      color: #17251a;
      font-family: monospace;
      font-weight: bold;
      cursor: pointer;
      touch-action: none;
    }

    .pixel-game button:disabled {
      opacity: .4;
      cursor: not-allowed;
    }

    .pixel-game button:active:not(:disabled) {
      transform: translateY(2px);
      background: #a8bf76;
    }

    .pixel-game #pixel-hide {
      background: #92b879;
    }

    .pixel-game #pixel-start {
      background: #e4d39a;
    }

    .pixel-help {
      color: #bdcbb7;
      font-size: 12px;
      line-height: 1.5;
      font-family: Arial, sans-serif;
    }

    .pixel-result {
      margin-top: 12px;
      color: #e7d99f;
      font-size: 14px;
      line-height: 1.6;
    }

    @media (max-width: 520px) {
      .pixel-game { padding: 12px; }
      .pixel-hud { font-size: 10px; }
      .pixel-game button { padding: 12px 10px; font-size: 11px; }
    }
  `;
  document.head.appendChild(style);

  const canvas = document.getElementById("pixel-canvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const $ = (id) => document.getElementById(id);
  const status = $("pixel-status");
  const distanceText = $("pixel-distance");
  const livesText = $("pixel-lives");
  const result = $("pixel-result");
  const startButton = $("pixel-start");
  const restartButton = $("pixel-restart");
  const moveButton = $("pixel-move");
  const leftButton = $("pixel-left");
  const hideButton = $("pixel-hide");

  const WORLD_END = 2100;
  const player = { x: 45, y: 0, hidden: false, direction: 1 };

  const objects = [
    { x: 260, type: "bush" },
    { x: 520, type: "rock" },
    { x: 790, type: "log" },
    { x: 1080, type: "bush" },
    { x: 1390, type: "rock" },
    { x: 1690, type: "log" }
  ];

  const hunters = [
    { x: 390, phase: 0 },
    { x: 900, phase: 2 },
    { x: 1510, phase: 4 }
  ];

  let camera = 0;
  let lives = 3;
  let running = false;
  let won = false;
  let moving = false;
  let lastTime = 0;
  let elapsed = 0;
  let hitCooldown = 0;
  let animationFrame = null;

  function rectangle(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function pixelText(text, x, y, size = 13, color = "#ffffff") {
    ctx.font = `bold ${size}px monospace`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#263b28";
    ctx.fillText(text, x + 2, y + 2);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function drawTree(x, y, scale = 1) {
    rectangle(x + 13 * scale, y + 20 * scale, 12 * scale, 45 * scale, "#694b32");
    rectangle(x + 3 * scale, y + 5 * scale, 33 * scale, 30 * scale, "#285b37");
    rectangle(x - 5 * scale, y + 15 * scale, 20 * scale, 22 * scale, "#397a42");
    rectangle(x + 20 * scale, y + 12 * scale, 22 * scale, 25 * scale, "#316b3b");
    rectangle(x + 8 * scale, y + 9 * scale, 8 * scale, 8 * scale, "#79a64f");
  }

  function drawBush(x, y) {
    rectangle(x + 5, y + 17, 44, 18, "#315e35");
    rectangle(x, y + 11, 24, 22, "#477e3d");
    rectangle(x + 18, y + 2, 25, 29, "#579247");
    rectangle(x + 38, y + 13, 24, 20, "#3e783b");
    rectangle(x + 9, y + 9, 9, 7, "#91b65c");
  }

  function drawRock(x, y) {
    rectangle(x + 7, y + 12, 43, 23, "#777d69");
    rectangle(x + 15, y + 4, 25, 12, "#9ba08a");
    rectangle(x + 2, y + 20, 12, 13, "#69735f");
    rectangle(x + 27, y + 10, 9, 6, "#c1c4a4");
  }

  function drawLog(x, y) {
    rectangle(x, y + 12, 62, 18, "#80583a");
    rectangle(x + 8, y + 6, 43, 10, "#a77848");
    rectangle(x + 51, y + 11, 12, 19, "#d0a16a");
    rectangle(x + 9, y + 17, 35, 3, "#5b3d2d");
  }

  function drawRhino(x, y, hidden) {
    const bob = running && moving && !hidden
      ? Math.sin(elapsed * 0.02) * 3
      : 0;
    y += bob;

    if (hidden) {
      // El rinoceronte queda parcialmente detrás del escondite.
      rectangle(x + 4, y + 19, 34, 17, "#788b80");
      rectangle(x + 26, y + 12, 18, 17, "#788b80");
      rectangle(x + 39, y + 12, 8, 5, "#d8d7bd");
      rectangle(x + 31, y + 16, 3, 3, "#17251e");
      return;
    }

    // Patas
    rectangle(x + 8, y + 34, 9, 13, "#697d72");
    rectangle(x + 29, y + 34, 9, 13, "#697d72");
    rectangle(x + 11, y + 44, 9, 4, "#374b40");
    rectangle(x + 30, y + 44, 9, 4, "#374b40");

    // Cuerpo
    rectangle(x + 3, y + 16, 39, 23, "#84988b");
    rectangle(x + 9, y + 10, 27, 10, "#9eafa0");

    // Cabeza y orejas
    rectangle(x + 34, y + 17, 19, 18, "#84988b");
    rectangle(x + 40, y + 10, 7, 10, "#84988b");
    rectangle(x + 35, y + 8, 6, 8, "#536d60");

    // Cuerno
    rectangle(x + 50, y + 23, 9, 5, "#e2d7b7");
    rectangle(x + 56, y + 20, 5, 4, "#f1e8ce");

    // Ojo
    rectangle(x + 45, y + 19, 3, 3, "#17251e");

    // Cola
    rectangle(x, y + 18, 5, 8, "#536d60");
  }

  function drawHunter(x, y, facing, isWatching) {
    // Sombra
    rectangle(x + 1, y + 51, 32, 5, "#3f5736");

    // Piernas
    rectangle(x + 7, y + 37, 8, 17, "#354b40");
    rectangle(x + 21, y + 37, 8, 17, "#354b40");

    // Cuerpo
    rectangle(x + 5, y + 19, 27, 21, "#786448");
    rectangle(x + 2, y + 22, 33, 8, "#8a704d");

    // Cabeza
    rectangle(x + 8, y + 5, 22, 18, "#c59a72");
    rectangle(x + 5, y + 2, 28, 7, "#4b4635");
    rectangle(x + 7, y, 25, 5, "#716747");

    // Cara: el ojo cambia de lado al girar.
    const eyeX = facing > 0 ? x + 25 : x + 10;
    rectangle(eyeX, y + 12, 3, 3, "#211d18");

    // Brazos
    rectangle(x, y + 25, 7, 15, "#8a704d");
    rectangle(x + 31, y + 25, 7, 15, "#8a704d");

    if (isWatching) {
      // Línea de mirada estilizada.
      ctx.fillStyle = "rgba(255, 226, 122, 0.18)";
      ctx.beginPath();
      ctx.moveTo(x + 17, y + 14);
      ctx.lineTo(x + 17 + facing * 190, y - 25);
      ctx.lineTo(x + 17 + facing * 190, y + 65);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawBackground() {
    rectangle(0, 0, 900, 420, "#91bd79");

    // Cielo
    rectangle(0, 0, 900, 125, "#9ac7bd");
    rectangle(80, 35, 60, 8, "#d7e5c1");
    rectangle(105, 27, 50, 8, "#d7e5c1");
    rectangle(650, 50, 55, 8, "#d7e5c1");

    // Montañas lejanas
    rectangle(0, 105, 220, 45, "#6c9972");
    rectangle(130, 91, 170, 60, "#719d72");
    rectangle(540, 100, 200, 52, "#6c9972");
    rectangle(730, 88, 170, 65, "#719d72");

    // Vegetación del fondo
    for (let i = 0; i < 11; i++) {
      const x = i * 100 - (camera * 0.25 % 100);
      drawTree(x, 105, 1.1);
    }

    // Suelo y sendero
    rectangle(0, 230, 900, 190, "#477b43");
    rectangle(0, 280, 900, 100, "#a88b58");
    rectangle(0, 285, 900, 8, "#c4a66b");
    rectangle(0, 365, 900, 9, "#806846");

    // Hierbas y flores
    for (let i = 0; i < 38; i++) {
      const x = (i * 37 - camera * 0.7) % 930;
      rectangle(x, 260 + (i % 3) * 8, 4, 12, "#b0c86a");
      if (i % 4 === 0) {
        rectangle(x + 5, 270, 5, 5, "#e4c66e");
      }
    }

    // Refugio selvático al final
    if (WORLD_END - camera < 1050) {
      drawTree(750 - (WORLD_END - 850 - camera), 85, 2.2);
      drawTree(815 - (WORLD_END - 850 - camera), 110, 1.7);
      pixelText("SELVA PROTEGIDA", 780 - (WORLD_END - 850 - camera), 220, 16, "#fff3bd");
      rectangle(745 - (WORLD_END - 850 - camera), 250, 120, 65, "#326a3b");
      rectangle(760 - (WORLD_END - 850 - camera), 264, 90, 42, "#5b944c");
      rectangle(780 - (WORLD_END - 850 - camera), 277, 48, 29, "#8fbd6b");
      pixelText("REFUGIO", 805 - (WORLD_END - 850 - camera), 345, 13, "#ffffff");
    }
  }

  function nearestObject() {
    return objects.find(object => Math.abs(object.x - player.x) < 48);
  }

  function drawScene() {
    ctx.clearRect(0, 0, 900, 420);
    drawBackground();

    // Objetos del camino
    for (const object of objects) {
      const x = object.x - camera;
      if (x < -100 || x > 1000) continue;

      if (object.type === "bush") drawBush(x, 315);
      if (object.type === "rock") drawRock(x, 315);
      if (object.type === "log") drawLog(x, 320);
    }

    // Cazadores
    hunters.forEach((hunter, index) => {
      const x = hunter.x - camera;
      if (x < -100 || x > 1000) return;

      const facing = Math.sin(elapsed * 0.0013 + hunter.phase) > 0 ? 1 : -1;
      const watching = facing === Math.sign(player.x - hunter.x);

      drawHunter(x, 205, facing, watching);

      if (index === 0 && x > 0 && x < 900) {
        pixelText("PATRULLA", x + 18, 193, 10, "#fff0c5");
      }
    });

    // Jugador
    const playerScreenX = player.x - camera;
    drawRhino(playerScreenX, 295, player.hidden);

    // Entrada al refugio
    if (player.x > WORLD_END - 250) {
      pixelText("¡LA SELVA TE ESPERA!", 690, 65, 15, "#fff4c5");
    }
  }

  function updateHUD() {
    const percentage = Math.min(100, Math.round(player.x / WORLD_END * 100));
    distanceText.textContent = percentage + "%";
    livesText.textContent = lives;
  }

  function setStatus(message) {
    status.textContent = message;
  }

  function caught() {
    if (hitCooldown > 0) return;

    lives--;
    hitCooldown = 1500;
    player.hidden = false;
    moving = false;
    player.x = Math.max(45, player.x - 90);

    updateHUD();

    if (lives <= 0) {
      endGame(false);
    } else {
      setStatus("¡Te descubrieron! Busca un escondite y vuelve a intentarlo.");
    }
  }

  function checkDetection() {
    if (player.hidden || hitCooldown > 0) return;

    for (const hunter of hunters) {
      const distance = player.x - hunter.x;
      const facing = Math.sin(elapsed * 0.0013 + hunter.phase) > 0 ? 1 : -1;

      const lookingAtPlayer = Math.sign(distance) === facing;
      const inRange = Math.abs(distance) < 205;

      if (lookingAtPlayer && inRange) {
        caught();
        break;
      }
    }
  }

  function movePlayer(direction) {
    if (!running || won) return;

    const nextX = Math.max(35, Math.min(WORLD_END, player.x + direction * 3.5));
    player.x = nextX;
    player.direction = direction;

    if (player.hidden) {
      player.hidden = false;
    }

    camera = Math.max(0, Math.min(WORLD_END - 900, player.x - 180));

    updateHUD();

    if (player.x >= WORLD_END) {
      endGame(true);
    }
  }

  function toggleHide() {
    if (!running || won) return;

    const object = nearestObject();

    if (player.hidden) {
      player.hidden = false;
      setStatus("Has salido del escondite. ¡Observa a los cazadores!");
      return;
    }

    if (object) {
      player.hidden = true;
      moving = false;
      setStatus("¡Bien escondido! Espera a que el cazador mire hacia otro lado.");
    } else {
      setStatus("No hay ningún escondite cerca. Busca un arbusto, roca o tronco.");
    }
  }

  function endGame(success) {
    running = false;
    moving = false;
    won = success;
    startButton.disabled = false;
    moveButton.disabled = true;
    leftButton.disabled = true;
    hideButton.disabled = true;

    if (success) {
      setStatus("¡Lo conseguiste!");
      result.textContent = "🌳 ¡El rinoceronte llegó a la selva protegida! Cuidar los hábitats es fundamental para la vida silvestre.";
    } else {
      setStatus("La aventura terminó.");
      result.textContent = "Puedes volver a intentarlo. ¡Cada recorrido es una oportunidad para aprender!";
    }
  }

  function resetGame() {
    running = false;
    won = false;
    moving = false;
    player.x = 45;
    player.hidden = false;
    camera = 0;
    lives = 3;
    elapsed = 0;
    hitCooldown = 0;

    updateHUD();
    drawScene();

    startButton.disabled = false;
    moveButton.disabled = true;
    leftButton.disabled = true;
    hideButton.disabled = true;

    result.textContent = "";
    setStatus("¡La aventura comienza! Observa el movimiento de los cazadores.");
  }

  function frame(time) {
    if (!running) return;

    const delta = Math.min(40, time - (lastTime || time));
    lastTime = time;
    elapsed += delta;

    if (hitCooldown > 0) hitCooldown -= delta;

    if (moving && !player.hidden) {
      movePlayer(1);
    }

    checkDetection();
    drawScene();

    if (running) {
      animationFrame = requestAnimationFrame(frame);
    }
  }

  function startGame() {
    cancelAnimationFrame(animationFrame);
    resetGame();

    running = true;
    startButton.disabled = true;
    moveButton.disabled = false;
    leftButton.disabled = false;
    hideButton.disabled = false;

    setStatus("¡Adelante! Vigila hacia dónde miran los cazadores.");
    lastTime = 0;
    animationFrame = requestAnimationFrame(frame);
  }

  // Controles de teclado
  const keys = {};

  document.addEventListener("keydown", (event) => {
    if (!running) return;

    if (event.code === "ArrowRight" || event.code === "ArrowLeft") {
      event.preventDefault();
      keys[event.code] = true;
      moving = true;
    }

    if (event.code === "Space" && !event.repeat) {
      event.preventDefault();
      toggleHide();
    }
  });

  document.addEventListener("keyup", (event) => {
    keys[event.code] = false;

    if (event.code === "ArrowRight" || event.code === "ArrowLeft") {
      moving = false;
    }
  });

  function bindHold(button, direction) {
    button.addEventListener("pointerdown", (event) => {
      if (!running) return;
      event.preventDefault();
      moving = true;
      if (direction < 0) {
        player.direction = -1;
        moving = false;
        movePlayer(-1);
      }
    });

    ["pointerup", "pointerleave", "pointercancel"].forEach(type => {
      button.addEventListener(type, () => {
        moving = false;
      });
    });
  }

  bindHold(moveButton, 1);
  bindHold(leftButton, -1);

  hideButton.addEventListener("click", toggleHide);
  startButton.addEventListener("click", startGame);
  restartButton.addEventListener("click", startGame);

  resetGame();
})();
