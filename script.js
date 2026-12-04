
// ==========================================
// MINIJUEGO: ¡RUMBO AL REFUGIO!
// ==========================================

const contenedorJuego = document.getElementById("juego-contenedor");

if (contenedorJuego) {
  contenedorJuego.innerHTML = `
    <div class="rhino-game">
      <div class="rhino-game-header">
        <span class="game-tag">RETO DE CONSERVACIÓN</span>
        <h3>¡Rumbo al refugio!</h3>
        <p>
          Ayuda al rinoceronte a llegar a un lugar seguro.
          Avanza cuando el sendero esté libre y detente
          cuando aparezca la señal de observación.
        </p>
      </div>

      <div class="game-status" id="game-status" aria-live="polite">
        ¡Prepárate para comenzar!
      </div>

      <div class="game-scene">
        <div class="game-sun"></div>
        <div class="game-cloud cloud-one"></div>
        <div class="game-cloud cloud-two"></div>

        <div class="game-finish">🏡</div>

        <div class="game-track">
          <div class="game-rhino" id="game-rhino">🦏</div>
        </div>
      </div>

      <div class="game-signal" id="game-signal">
        <span id="signal-icon">🌿</span>
        <strong id="signal-text">Sendero listo</strong>
      </div>

      <div class="game-progress">
        <div class="progress-label">
          <span>Camino al refugio</span>
          <strong id="progress-number">0%</strong>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" id="progress-fill"></div>
        </div>
      </div>

      <div class="game-mistakes">
        Errores: <strong id="mistakes">0</strong> / 3
      </div>

      <div class="game-controls">
        <button id="game-start" class="game-button">
          Comenzar aventura
        </button>
        <button id="game-move" class="game-button" disabled>
          Avanzar 🦏
        </button>
      </div>

      <p class="game-instructions">
        También puedes usar la barra espaciadora para avanzar.
        ¡Recuerda detenerte cuando aparezca la alerta!
      </p>

      <div id="game-result" class="game-result" aria-live="polite"></div>
    </div>
  `;

  // Estilos del minijuego
  const gameStyles = document.createElement("style");

  gameStyles.textContent = `
    .rhino-game {
      max-width: 850px;
      margin: 25px auto;
      padding: 25px;
      border-radius: 22px;
      background: #172720;
      color: #f4f0df;
      text-align: center;
      border: 1px solid #526d51;
    }

    .game-tag {
      color: #c7d99a;
      font-size: 12px;
      letter-spacing: 2px;
      font-weight: bold;
    }

    .rhino-game-header h3 {
      font-size: 30px;
      margin: 12px 0;
      color: #e4d6a5;
    }

    .rhino-game-header p,
    .game-instructions {
      line-height: 1.6;
      color: #d2ddcf;
    }

    .game-status {
      margin: 20px 0;
      padding: 12px;
      border-radius: 12px;
      background: #294235;
      font-weight: bold;
    }

    .game-scene {
      position: relative;
      height: 230px;
      overflow: hidden;
      border-radius: 16px;
      background: linear-gradient(#a8c9bd 0%, #d8d8a4 70%, #748e53 70%);
    }

    .game-sun {
      position: absolute;
      top: 20px;
      right: 55px;
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: #f4d77b;
    }

    .game-cloud {
      position: absolute;
      top: 45px;
      width: 75px;
      height: 22px;
      border-radius: 30px;
      background: rgba(255,255,255,.75);
    }

    .cloud-one { left: 12%; }
    .cloud-two { left: 55%; top: 75px; }

    .game-finish {
      position: absolute;
      right: 12px;
      bottom: 65px;
      font-size: 43px;
      z-index: 2;
    }

    .game-track {
      position: absolute;
      left: 12px;
      right: 12px;
      bottom: 40px;
      height: 48px;
      border-radius: 30px;
      background: #b58d5b;
      border: 4px solid #876b47;
    }

    .game-rhino {
      position: absolute;
      left: 0;
      bottom: 27px;
      font-size: 48px;
      transform: translateX(0);
      transition: left .35s ease;
      z-index: 3;
      filter: drop-shadow(2px 3px 1px rgba(0,0,0,.2));
    }

    .game-signal {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 10px;
      margin: 18px auto;
      padding: 13px;
      max-width: 300px;
      border-radius: 12px;
      background: #294235;
    }

    .game-signal.safe {
      background: #315d3b;
      color: #e8ffd9;
    }

    .game-signal.alert {
      background: #80533b;
      color: #fff0d9;
    }

    .progress-label {
      display: flex;
      justify-content: space-between;
      margin-bottom: 8px;
    }

    .progress-bar {
      height: 13px;
      overflow: hidden;
      border-radius: 20px;
      background: #34483c;
    }

    .progress-fill {
      width: 0%;
      height: 100%;
      border-radius: 20px;
      background: #c4d58c;
      transition: width .3s ease;
    }

    .game-mistakes {
      margin: 16px 0;
      color: #e8d9b5;
    }

    .game-controls {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 12px;
      margin: 18px 0;
    }

    .game-button {
      padding: 13px 22px;
      border: 0;
      border-radius: 30px;
      background: #c4d58c;
      color: #172720;
      font-weight: bold;
      cursor: pointer;
      font-size: 15px;
    }

    .game-button:hover:not(:disabled) {
      transform: translateY(-2px);
      filter: brightness(1.08);
    }

    .game-button:disabled {
      opacity: .45;
      cursor: not-allowed;
    }

    .game-result {
      margin-top: 15px;
      font-weight: bold;
      line-height: 1.6;
    }

    @media (max-width: 600px) {
      .rhino-game { padding: 16px; }
      .rhino-game-header h3 { font-size: 24px; }
      .game-scene { height: 190px; }
    }
  `;

  document.head.appendChild(gameStyles);

  // Elementos del juego
  const startButton = document.getElementById("game-start");
  const moveButton = document.getElementById("game-move");
  const statusText = document.getElementById("game-status");
  const signal = document.getElementById("game-signal");
  const signalIcon = document.getElementById("signal-icon");
  const signalText = document.getElementById("signal-text");
  const rhino = document.getElementById("game-rhino");
  const progressFill = document.getElementById("progress-fill");
  const progressNumber = document.getElementById("progress-number");
  const mistakesText = document.getElementById("mistakes");
  const resultText = document.getElementById("game-result");

  let progress = 0;
  let mistakes = 0;
  let playing = false;
  let safeToMove = false;
  let signalTimer = null;
  let signalTimeout = null;

  function updateProgress() {
    progressFill.style.width = progress + "%";
    progressNumber.textContent = progress + "%";

    // El rinoceronte recorre el sendero
    rhino.style.left = `calc(${progress * 0.78}% + 0px)`;
  }

  function showSafeSignal() {
    safeToMove = true;
    signal.className = "game-signal safe";
    signalIcon.textContent = "🌿";
    signalText.textContent = "¡Sendero libre! Avanza";
    statusText.textContent = "¡Es tu oportunidad!";
  }

  function showAlertSignal() {
    safeToMove = false;
    signal.className = "game-signal alert";
    signalIcon.textContent = "👀";
    signalText.textContent = "¡Atención! Detente";
    statusText.textContent = "Es momento de hacer una pausa";
  }

  function changeSignal() {
    if (!playing) return;

    if (safeToMove) {
      showAlertSignal();
      signalTimeout = setTimeout(changeSignal, 1300);
    } else {
      showSafeSignal();
      signalTimeout = setTimeout(changeSignal, 1900);
    }
  }

  function finishGame(won) {
    playing = false;
    safeToMove = false;
    clearTimeout(signalTimer);
    clearTimeout(signalTimeout);

    moveButton.disabled = true;
    startButton.disabled = false;
    startButton.textContent = "Volver a jugar";

    if (won) {
      statusText.textContent = "¡Lo lograste!";
      resultText.textContent =
        "🎉 ¡El rinoceronte llegó al refugio! Proteger sus hábitats ayuda a conservar la vida silvestre.";
    } else {
      statusText.textContent = "Fin de la aventura";
      resultText.textContent =
        "¡No te rindas! Puedes intentarlo de nuevo y ayudar al rinoceronte a llegar al refugio.";
    }
  }

  function advanceRhino() {
    if (!playing) return;

    if (!safeToMove) {
      mistakes++;
      mistakesText.textContent = mistakes;

      statusText.textContent = "¡Debías detenerte!";
      rhino.classList.remove("game-shake");
      void rhino.offsetWidth;
      rhino.classList.add("game-shake");

      if (mistakes >= 3) {
        finishGame(false);
      }

      return;
    }

    progress = Math.min(progress + 10, 100);
    updateProgress();

    if (progress >= 100) {
      finishGame(true);
    }
  }

  startButton.addEventListener("click", () => {
    clearTimeout(signalTimer);
    clearTimeout(signalTimeout);

    progress = 0;
    mistakes = 0;
    playing = true;

    updateProgress();
    mistakesText.textContent = "0";
    resultText.textContent = "";
    startButton.disabled = true;
    moveButton.disabled = false;

    showSafeSignal();
    signalTimeout = setTimeout(changeSignal, 1900);
  });

  moveButton.addEventListener("click", advanceRhino);

  // Barra espaciadora para avanzar
  document.addEventListener("keydown", (event) => {
    if (
      event.code === "Space" &&
      playing &&
      document.activeElement !== moveButton &&
      document.activeElement.tagName !== "BUTTON"
    ) {
      event.preventDefault();
      advanceRhino();
    }
  });
}
