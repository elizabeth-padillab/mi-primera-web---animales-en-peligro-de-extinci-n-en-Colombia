
(() => {
  const container = document.getElementById("juego-contenedor");
  if (!container || container.dataset.pixelGame === "loaded") return;
  container.dataset.pixelGame = "loaded";

  container.innerHTML = `
    <div class="pixel-game">
      <div class="pixel-heading">
        <span>AVENTURA DE CONSERVACIÓN</span>
        <h3>Rumbo a la selva protegida</h3>
        <p>Ayuda al rinoceronte a cruzar la selva. Observa a los cazadores, recoge hojas y encuentra escondites.</p>
      </div>

      <div class="pixel-hud">
        <span>🌿 CAMINO: <b id="pixel-distance">0%</b></span>
        <span>❤️ VIDAS: <b id="pixel-lives">3</b></span>
        <span>🍃 HOJAS: <b id="pixel-leaves">0</b></span>
      </div>

      <div class="pixel-screen">
        <canvas id="pixel-canvas" width="900" height="420"></canvas>
      </div>

      <div class="pixel-status" id="pixel-status" aria-live="polite">
        ¡Prepárate para la aventura!
      </div>

      <div class="pixel-controls">
        <button id="pixel-left" disabled>◀</button>
        <button id="pixel-move" disabled>AVANZAR ▶</button>
        <button id="pixel-hide" disabled>🌿 ESCONDERSE</button>
      </div>

      <div class="pixel-bottom">
        <button id="pixel-start">COMENZAR</button>
        <button id="pixel-restart">REINICIAR</button>
        <button id="pixel-sound">🔊 SONIDO</button>
      </div>

      <p class="pixel-help">
        Usa las flechas para caminar y ESPACIO para esconderte.
        También puedes utilizar los botones.
      </p>

      <div class="pixel-result" id="pixel-result" aria-live="polite"></div>
    </div>
  `;

  const style = document.createElement("style");
  style.textContent = `
    .pixel-game {
      max-width: 960px;
      margin: 25px auto;
      padding: 20px;
      box-sizing: border-box;
      color: #edf1d7;
      background: #14251e;
      border: 3px solid #637c4b;
      border-radius: 10px;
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
      color: #e8dba4;
      font-size: clamp(22px, 4vw, 32px);
      margin: 12px 0;
    }

    .pixel-heading p {
      font-family: Arial, sans-serif;
      font-size: 14px;
      line-height: 1.6;
    }

    .pixel-hud {
      display: flex;
      justify-content: space-around;
      flex-wrap: wrap;
      gap: 10px;
      margin: 18px 0 10px;
      padding: 12px;
      background: #263e2e;
      border: 2px solid #708a54;
      font-size: 12px;
    }

    .pixel-screen {
      width: 100%;
      overflow: hidden;
      border: 4px solid #82965e;
      background: #91bd79;
      line-height: 0;
    }

    #pixel-canvas {
      display: block;
      width: 100%;
      height: auto;
      image-rendering: pixelated;
    }

    .pixel-status {
      min-height: 22px;
      margin: 14px 0;
      padding: 12px;
      background: #263e2e;
      color: #f1e5b0;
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

    .pixel-help {
      color: #bdcbb7;
      font-family: Arial, sans-serif;
      font-size: 12px;
      line-height: 1.5;
    }

    .pixel-result {
      margin-top: 12px;
      color: #e7d99f;
      font-size: 14px;
      line-height: 1.7;
    }

    @media(max-width: 520px) {
      .pixel-game { padding: 12px; }
      .pixel-hud { font-size: 10px; }
      .pixel-game button { padding: 12px 9px; font-size: 10px; }
    }
  `;
  document.head.appendChild(style);

  const canvas = document.getElementById("pixel-canvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const $ = id => document.getElementById(id);

  const WORLD_END = 2200;
  const player = { x: 45, hidden: false, direction: 1 };

  const objects = [
    { x: 260, type: "bush" },
    { x: 520, type: "rock" },
    { x: 800, type: "log" },
    { x: 1110, type: "bush" },
    { x: 1430, type: "rock" },
    { x: 1720, type: "log" },
    { x: 1950, type: "bush" }
  ];

  const leaves = [160, 430, 680, 960, 1210, 1510, 1810, 2040]
    .map(x => ({ x, collected: false }));

  const hunters = [
    { x: 390, phase: 0 },
    { x: 900, phase: 2 },
    { x: 1500, phase: 4 },
    { x: 1990, phase: 1, boss: true }
  ];

  let camera = 0;
  let lives = 3;
  let leafScore = 0;
  let running = false;
  let moving = false;
  let elapsed = 0;
  let lastTime = 0;
  let hitCooldown = 0;
  let animationFrame = null;

  let audioContext = null;
  let musicTimer = null;
  let musicStep = 0;
  let soundEnabled = true;

  const status = $("pixel-status");
  const result = $("pixel-result");
  const startButton = $("pixel-start");
  const moveButton = $("pixel-move");
  const leftButton = $("pixel-left");
  const hideButton = $("pixel-hide");

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function text(value, x, y, size = 13, color = "#fff") {
    ctx.font = `bold ${size}px monospace`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#253b28";
    ctx.fillText(value, x + 2, y + 2);
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  // AUDIO

  function initAudio() {
    if (!soundEnabled) return;

    if (!audioContext) {
      const AudioClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioClass) return;
      audioContext = new AudioClass();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }
  }

  function tone(frequency, duration, type = "square", volume = 0.025) {
    if (!audioContext || !soundEnabled) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  }

  function playSound(type) {
    initAudio();
    if (!audioContext) return;

    if (type === "leaf") {
      tone(880, .09);
      setTimeout(() => tone(1175, .13), 75);
    }

    if (type === "hide") tone(330, .15, "triangle");
    if (type === "caught") tone(160, .35, "sawtooth");
    if (type === "step") tone(125, .05, "triangle", .012);

    if (type === "win") {
      [523, 659, 784, 1046].forEach((note, i) => {
        setTimeout(() => tone(note, .2), i * 130);
      });
    }
  }

  function startMusic() {
    initAudio();
    if (!audioContext || musicTimer) return;

    const melody = [392, 494, 587, 494, 440, 587, 659, 587];

    musicTimer = setInterval(() => {
      if (!running || !soundEnabled) return;

      tone(melody[musicStep % melody.length], .16, "square", .016);

      if (musicStep % 2 === 0) {
        tone(196, .12, "triangle", .012);
      }

      musicStep++;
    }, 210);
  }

  function stopMusic() {
    clearInterval(musicTimer);
    musicTimer = null;
  }

  $("pixel-sound").addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    $("pixel-sound").textContent = soundEnabled ? "🔊 SONIDO" : "🔇 SILENCIO";

    if (soundEnabled) {
      initAudio();
      if (running) startMusic();
    } else {
      stopMusic();
    }
  });

  // ENTORNO

  function drawTree(x, y, scale = 1) {
    rect(x + 13 * scale, y + 20 * scale, 12 * scale, 45 * scale, "#694b32");
    rect(x + 3 * scale, y + 5 * scale, 33 * scale, 30 * scale, "#285b37");
    rect(x - 5 * scale, y + 15 * scale, 20 * scale, 22 * scale, "#397a42");
    rect(x + 20 * scale, y + 12 * scale, 22 * scale, 25 * scale, "#316b3b");
    rect(x + 8 * scale, y + 9 * scale, 8 * scale, 8 * scale, "#79a64f");
  }

  function drawBush(x, y) {
    rect(x + 5, y + 17, 44, 18, "#315e35");
    rect(x, y + 11, 24, 22, "#477e3d");
    rect(x + 18, y + 2, 25, 29, "#579247");
    rect(x + 38, y + 13, 24, 20, "#3e783b");
    rect(x + 9, y + 9, 9, 7, "#91b65c");
  }

  function drawRock(x, y) {
    rect(x + 7, y + 12, 43, 23, "#777d69");
    rect(x + 15, y + 4, 25, 12, "#9ba08a");
    rect(x + 2, y + 20, 12, 13, "#69735f");
    rect(x + 27, y + 10, 9, 6, "#c1c4a4");
  }

  function drawLog(x, y) {
    rect(x, y + 12, 62, 18, "#80583a");
    rect(x + 8, y + 6, 43, 10, "#a77848");
    rect(x + 51, y + 11, 12, 19, "#d0a16a");
    rect(x + 9, y + 17, 35, 3, "#5b3d2d");
  }

  function drawLeaf(x, y) {
    rect(x + 5, y, 9, 5, "#d7e878");
    rect(x, y + 5, 19, 8, "#8dbd4d");
    rect(x + 5, y + 13, 9, 5, "#6a9c3d");
    rect(x + 8, y + 5, 3, 12, "#e4e9a0");
  }

  function drawRhino(x, y, hidden) {
    const bob = running && moving && !hidden
      ? Math.sin(elapsed * .02) * 3 : 0;

    y += bob;

    if (hidden) {
      rect(x + 4, y + 19, 34, 17, "#788b80");
      rect(x + 26, y + 12, 18, 17, "#788b80");
      rect(x + 39, y + 12, 8, 5, "#d8d7bd");
      rect(x + 31, y + 16, 3, 3, "#17251e");
      return;
    }

    // Patas
    rect(x + 8, y + 34, 9, 13, "#697d72");
    rect(x + 29, y + 34, 9, 13, "#697d72");
    rect(x + 11, y + 44, 9, 4, "#374b40");
    rect(x + 30, y + 44, 9, 4, "#374b40");

    // Cuerpo
    rect(x + 3, y + 16, 39, 23, "#84988b");
    rect(x + 9, y + 10, 27, 10, "#9eafa0");

    // Cabeza
    rect(x + 34, y + 17, 19, 18, "#84988b");
    rect(x + 40, y + 10, 7, 10, "#84988b");
    rect(x + 35, y + 8, 6, 8, "#536d60");

    // Cuerno
    rect(x + 50, y + 23, 9, 5, "#e2d7b7");
    rect(x + 56, y + 20, 5, 4, "#f1e8ce");

    rect(x + 45, y + 19, 3, 3, "#17251e");
    rect(x, y + 18, 5, 8, "#536d60");
  }

  function drawHunter(x, y, facing, watching, boss = false) {
    const s = boss ? 1.35 : 1;
    const body = boss ? "#493b39" : "#786448";
    const skin = boss ? "#98745d" : "#c59a72";

    rect(x + 1, y + 51 * s, 32 * s, 5, "#3f5736");
    rect(x + 7 * s, y + 37 * s, 8 * s, 17 * s, "#303b35");
    rect(x + 21 * s, y + 37 * s, 8 * s, 17 * s, "#303b35");

    rect(x + 5 * s, y + 19 * s, 27 * s, 21 * s, body);
    rect(x + 2 * s, y + 22 * s, 33 * s, 8 * s, body);

    rect(x + 8 * s, y + 5 * s, 22 * s, 18 * s, skin);
    rect(x + 5 * s, y + 2 * s, 28 * s, 7 * s, "#38382f");
    rect(x + 7 * s, y, 25 * s, 5 * s, "#716747");

    // Los ojos miran en la dirección de la cabeza.
    const eyeX = facing > 0 ? x + 25 * s : x + 10 * s;
    rect(eyeX, y + 12 * s, 4 * s, 4 * s, boss ? "#f04d3f" : "#211d18");

    rect(x, y + 25 * s, 7 * s, 15 * s, body);
    rect(x + 31 * s, y + 25 * s, 7 * s, 15 * s, body);

    if (boss) {
      text("JEFE", x + 22, y - 10, 12, "#ffaaa0");
      rect(x + 4, y - 5, 32, 4, "#47302f");
    }

    if (watching) {
      ctx.fillStyle = boss
        ? "rgba(240,70,55,.22)"
        : "rgba(255,226,122,.18)";

      ctx.beginPath();
      ctx.moveTo(x + 17 * s, y + 14 * s);
      ctx.lineTo(x + 17 * s + facing * 190, y - 25);
      ctx.lineTo(x + 17 * s + facing * 190, y + 65);
      ctx.closePath();
      ctx.fill();
    }
  }

  function nearestObject() {
    return objects.find(object => Math.abs(object.x - player.x) < 55);
  }

  function drawBackground() {
    rect(0, 0, 900, 420, "#91bd79");
    rect(0, 0, 900, 125, "#9ac7bd");

    rect(80, 35, 60, 8, "#d7e5c1");
    rect(105, 27, 50, 8, "#d7e5c1");
    rect(650, 50, 55, 8, "#d7e5c1");

    rect(0, 105, 220, 45, "#6c9972");
    rect(130, 91, 170, 60, "#719d72");
    rect(540, 100, 200, 52, "#6c9972");
    rect(730, 88, 170, 65, "#719d72");

    for (let i = 0; i < 11; i++) {
      const x = i * 100 - (camera * .25 % 100);
      drawTree(x, 105, 1.1);
    }

    rect(0, 230, 900, 190, "#477b43");
    rect(0, 280, 900, 100, "#a88b58");
    rect(0, 285, 900, 8, "#c4a66b");
    rect(0, 365, 900, 9, "#806846");

    for (let i = 0; i < 38; i++) {
      const x = (i * 37 - camera * .7) % 930;
      rect(x, 260 + (i % 3) * 8, 4, 12, "#b0c86a");
      if (i % 4 === 0) rect(x + 5, 270, 5, 5, "#e4c66e");
    }

    // Entrada a la selva protegida
    const endScreen = WORLD_END - camera;

    if (endScreen < 1050) {
      const offset = endScreen - 850;
      drawTree(750 - offset, 85, 2.2);
      drawTree(815 - offset, 110, 1.7);

      rect(745 - offset, 250, 120, 65, "#326a3b");
      rect(760 - offset, 264, 90, 42, "#5b944c");
      rect(780 - offset, 277, 48, 29, "#8fbd6b");

      text("SELVA PROTEGIDA", 780 - offset, 220, 15, "#fff3bd");
      text("REFUGIO", 805 - offset, 345, 13, "#ffffff");
    }
  }

  function drawScene() {
    ctx.clearRect(0, 0, 900, 420);
    drawBackground();

    for (const object of objects) {
      const x = object.x - camera;
      if (x < -100 || x > 1000) continue;

      if (object.type === "bush") drawBush(x, 315);
      if (object.type === "rock") drawRock(x, 315);
      if (object.type === "log") drawLog(x, 320);
    }

    for (const leaf of leaves) {
      if (!leaf.collected) {
        const x = leaf.x - camera;
        if (x > -30 && x < 930) {
          const y = 255 + Math.sin(elapsed * .005 + leaf.x) * 4;
          drawLeaf(x, y);
        }
      }
    }

    hunters.forEach(hunter => {
      const x = hunter.x - camera;
      if (x < -100 || x > 1000) return;

      // Alternan entre mirar al rinoceronte y vigilar hacia otro lado.
      const watching = Math.sin(elapsed * .0013 + hunter.phase) > 0;
      const directionToPlayer = Math.sign(player.x - hunter.x) || 1;
      const facing = watching ? directionToPlayer : -directionToPlayer;

      drawHunter(x, 205, facing, watching, hunter.boss);
    });

    drawRhino(player.x - camera, 295, player.hidden);
  }

  function updateHUD() {
    const percent = Math.min(100, Math.round(player.x / WORLD_END * 100));
    $("pixel-distance").textContent = percent + "%";
    $("pixel-lives").textContent = lives;
    $("pixel-leaves").textContent = leafScore;
  }

  function setStatus(message) {
    status.textContent = message;
  }

  function collectLeaves() {
    for (const leaf of leaves) {
      if (!leaf.collected && Math.abs(player.x - leaf.x) < 28) {
        leaf.collected = true;
        leafScore++;
        playSound("leaf");
      }
    }
  }

  function caught() {
    if (hitCooldown > 0 || player.hidden) return;

    lives--;
    hitCooldown = 1500;
    moving = false;
    player.hidden = false;
    player.x = Math.max(45, player.x - 90);

    updateHUD();
    playSound("caught");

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
      const watching = Math.sin(elapsed * .0013 + hunter.phase) > 0;
      const facing = watching
        ? Math.sign(distance)
        : -Math.sign(distance);

      const lookingAtPlayer = facing === Math.sign(distance);
      const inRange = Math.abs(distance) < (hunter.boss ? 240 : 205);

      if (watching && lookingAtPlayer && inRange) {
        caught();
        break;
      }
    }
  }

  function movePlayer(direction) {
    if (!running) return;

    player.hidden = false;
    player.direction = direction;
    player.x = Math.max(35, Math.min(WORLD_END, player.x + direction * 3.5));

    camera = Math.max(0, Math.min(WORLD_END - 900, player.x - 180));

    collectLeaves();
    updateHUD();

    if (player.x >= WORLD_END) {
      endGame(true);
    }
  }

  function toggleHide() {
    if (!running) return;

    if (player.hidden) {
      player.hidden = false;
      setStatus("Has salido del escondite. ¡Observa a los cazadores!");
      return;
    }

    const object = nearestObject();

    if (!object) {
      setStatus("No hay escondites cerca. Busca un arbusto, roca o tronco.");
      return;
    }

    player.hidden = true;
    moving = false;
    playSound("hide");
    setStatus("¡Bien escondido! Espera a que el cazador mire hacia otro lado.");
  }

  function endGame(success) {
    running = false;
    moving = false;
    stopMusic();

    startButton.disabled = false;
    moveButton.disabled = true;
    leftButton.disabled = true;
    hideButton.disabled = true;

    if (success) {
      setStatus("¡Lo conseguiste!");
      result.textContent =
        "🌳 ¡El rinoceronte llegó a la selva protegida! Recogiste " +
        leafScore + " hojas. Proteger los hábitats es esencial.";
      playSound("win");
    } else {
      setStatus("La aventura terminó.");
      result.textContent =
        "Puedes volver a intentarlo. ¡Cada recorrido es una nueva oportunidad!";
    }
  }

  function resetGame() {
    cancelAnimationFrame(animationFrame);
    stopMusic();

    running = false;
    moving = false;
    player.x = 45;
    player.hidden = false;
    camera = 0;
    lives = 3;
    leafScore = 0;
    elapsed = 0;
    lastTime = 0;
    hitCooldown = 0;

    leaves.forEach(leaf => leaf.collected = false);

    startButton.disabled = false;
    moveButton.disabled = true;
    leftButton.disabled = true;
    hideButton.disabled = true;

    result.textContent = "";
    setStatus("¡Prepárate para la aventura!");
    updateHUD();
    drawScene();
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
    resetGame();
    initAudio();

    running = true;
    startButton.disabled = true;
    moveButton.disabled = false;
    leftButton.disabled = false;
    hideButton.disabled = false;

    startMusic();
    setStatus("¡Adelante! Observa a los cazadores y recoge hojas.");
    animationFrame = requestAnimationFrame(frame);
  }

  function bindHold(button, direction) {
    button.addEventListener("pointerdown", event => {
      if (!running) return;
      event.preventDefault();

      if (direction > 0) {
        moving = true;
      } else {
        moving = false;
        movePlayer(-1);
      }
    });

    ["pointerup", "pointerleave", "pointercancel"].forEach(type => {
      button.addEventListener(type, () => moving = false);
    });
  }

  bindHold(moveButton, 1);
  bindHold(leftButton, -1);

  hideButton.addEventListener("click", toggleHide);
  startButton.addEventListener("click", startGame);
  $("pixel-restart").addEventListener("click", startGame);

  const keys = {};

  document.addEventListener("keydown", event => {
    if (!running) return;

    if (event.code === "ArrowRight" || event.code === "ArrowLeft") {
      event.preventDefault();
      keys[event.code] = true;
      moving = event.code === "ArrowRight";
      if (event.code === "ArrowLeft") movePlayer(-1);
    }

    if (event.code === "Space" && !event.repeat) {
      event.preventDefault();
      toggleHide();
    }
  });

  document.addEventListener("keyup", event => {
    keys[event.code] = false;
    if (event.code === "ArrowRight" || event.code === "ArrowLeft") {
      moving = false;
    }
  });

  resetGame();
})();
