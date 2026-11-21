const startScreen = document.getElementById("start-screen");
const gameScreen = document.getElementById("game-screen");
const gameOverScreen = document.getElementById("game-over-screen");

const startButton = document.getElementById("start-button");
const restartButton = document.getElementById("restart-button");
const resumeButton = document.getElementById("resume-button");

const scoreDisplay = document.getElementById("score");
const timerDisplay = document.getElementById("timer");
const finalScoreDisplay = document.getElementById("final-score");
const bestScoreDisplay = document.getElementById("best-score");
const gameOverTag = document.getElementById("game-over-tag");
const newBestTag = document.getElementById("new-best-tag");
const gridContainer = document.getElementById("grid-container");
const pausedOverlay = document.getElementById("paused-overlay");
const timerBar = document.getElementById("timer-bar");
const hud = document.querySelector(".hud");

/* App hooks (haptics); a no-op in browsers. See js/platform.js. */
const nativeHook =
    (window.ColorPlatform && window.ColorPlatform.nativeHook) ||
    function () {};
/* Saved values; plain localStorage in browsers. See js/store.js. */
const store = window.ColorStore || {
    get: () => null,
    set: () => {},
    whenReady: (fn) => fn(),
};

let score = 0;
let currentTime = 60;
let currentLevel = 1;
let timerInterval = null;
let resumeTimeout = null;
let lastTickAt = 0;
let msIntoSecond = 0;
let state = "start"; // "start" | "playing" | "paused" | "over"
let lastBoard = null; // the board on screen, for the app's game-over details
let maxGridSize = 0;

let bestScore = 0;
let storeReady = false;
store.whenReady(() => {
    bestScore = parseInt(store.get("best"), 10) || 0;
    storeReady = true;
});

const MAX_TIME = 60;

/** Updates the timer number, the progress bar and the low-time warning. */
function renderTimer() {
    timerDisplay.textContent = currentTime;
    timerBar.style.transform = `scaleX(${Math.max(currentTime, 0) / MAX_TIME})`;
    hud.classList.toggle("low", currentTime <= 10);
}

/**
 * Shows only the screen selected.
 * @param {string} screenId Screen ID to show
 */
function showScreen(screenId) {
    startScreen.classList.remove("active");
    gameScreen.classList.remove("active");
    gameOverScreen.classList.remove("active");

    document.getElementById(screenId).classList.add("active");
}

/**
 * Generates a new level.
 * @param {number} level Level being played
 */
function generateLevel(level) {
    gridContainer.innerHTML = "";

    // Stepwise grid sizes: 2x2, 4x4, 6x6, 8x8
    const gridSizes = [2, 4, 6, 8];
    const gridSize =
        gridSizes[Math.min(Math.floor(level / 2), gridSizes.length - 1)];
    const totalItems = gridSize * gridSize;

    gridContainer.style.gridTemplateColumns = `repeat(${gridSize}, 1fr)`;
    gridContainer.style.gridTemplateRows = `repeat(${gridSize}, 1fr)`;

    // Pastel colors: high RGB values with small variations
    const maxDelta = 40; // max difference for the odd tile
    const colorDelta = Math.max(10, Math.min(maxDelta, 50 - level)); // capped and min delta

    function randomPastel() {
        const r = Math.floor(Math.random() * 128 + 127);
        const g = Math.floor(Math.random() * 128 + 127);
        const b = Math.floor(Math.random() * 128 + 127);

        return [r, g, b];
    }

    const [baseR, baseG, baseB] = randomPastel();
    const baseColor = `rgb(${baseR}, ${baseG}, ${baseB})`;

    // Slightly lighter odd tile
    const oddR = Math.min(baseR + colorDelta, 255);
    const oddG = Math.min(baseG + colorDelta, 255);
    const oddB = Math.min(baseB + colorDelta, 255);
    const oddColor = `rgb(${oddR}, ${oddG}, ${oddB})`;

    const oddItemIndex = Math.floor(Math.random() * totalItems);
    lastBoard = { size: gridSize, base: baseColor, odd: oddColor, oddIndex: oddItemIndex };
    maxGridSize = Math.max(maxGridSize, gridSize);

    for (let i = 0; i < totalItems; i++) {
        const item = document.createElement("div");
        item.classList.add("grid-item");

        if (i === oddItemIndex) {
            item.style.backgroundColor = oddColor;
            item.dataset.correct = "true";
        } else {
            item.style.backgroundColor = baseColor;
        }

        item.addEventListener("click", handleItemClick);
        gridContainer.appendChild(item);
    }
}

/**
 * Handles a click on a grid tile.
 * @param {Event} event The click event
 */
function handleItemClick(event) {
    if (state !== "playing") return;
    if (event.target.dataset.correct === "true") {
        score++;
        currentLevel++;
        scoreDisplay.textContent = score;
        nativeHook("correct");

        currentTime = Math.min(currentTime + 1, MAX_TIME);
        renderTimer();
        generateLevel(currentLevel);
    } else {
        nativeHook("wrong");
        gameOver("wrong", Array.prototype.indexOf.call(gridContainer.children, event.target));
    }
}

function startGame() {
    score = 0;
    currentLevel = 1;
    currentTime = MAX_TIME;
    scoreDisplay.textContent = score;
    renderTimer();
    setPausedOverlay(false);
    state = "playing";
    maxGridSize = 0;

    showScreen("game-screen");

    startTimer();

    generateLevel(currentLevel);
    nativeHook("start");
}

function stopTimer() {
    clearInterval(timerInterval);
    clearTimeout(resumeTimeout);
    timerInterval = resumeTimeout = null;
}

function tick() {
    lastTickAt = Date.now();
    currentTime--;
    renderTimer();
    if (currentTime <= 0) {
        gameOver("time");
    } else if (currentTime <= 10) {
        nativeHook("tick", currentTime);
    }
}

/**
 * Starts the countdown. After a pause, the first tick comes after what was
 * left of the interrupted second, so pausing never gains or loses time.
 * @param {number} [firstTickIn=1000] Milliseconds until the first tick
 */
function startTimer(firstTickIn = 1000) {
    stopTimer();
    lastTickAt = Date.now() - (1000 - firstTickIn);
    resumeTimeout = setTimeout(() => {
        resumeTimeout = null;
        tick();
        if (state === "playing") timerInterval = setInterval(tick, 1000);
    }, firstTickIn);
}

function setPausedOverlay(paused) {
    pausedOverlay.hidden = !paused;
    gridContainer.classList.toggle("is-paused", paused);
}

/** Pauses a running game (tab hidden, or the app going to the background). */
function pauseGame() {
    if (state !== "playing") return;
    msIntoSecond = Math.min(Date.now() - lastTickAt, 999);
    stopTimer();
    state = "paused";
    setPausedOverlay(true);
}

function resumeGame() {
    if (state !== "paused") return;
    state = "playing";
    setPausedOverlay(false);
    startTimer(1000 - msIntoSecond);
}

/** Leaves the game for the start screen (used by the app's back button). */
function quitGame() {
    stopTimer();
    setPausedOverlay(false);
    state = "start";
    showScreen("start-screen");
}

/**
 * Ends the game.
 * @param {"time"|"wrong"} reason Why the game ended
 * @param {number} [tappedIndex] The wrong tile that was tapped
 */
function gameOver(reason, tappedIndex = -1) {
    stopTimer();
    state = "over";

    const previousBest = bestScore;
    const isNewBest = storeReady && score > bestScore;
    nativeHook("gameOver", score, {
        reason,
        level: currentLevel,
        maxGridSize,
        previousBest,
        isNewBest,
        board: lastBoard && { ...lastBoard, tappedIndex },
    });
    if (isNewBest) {
        bestScore = score;
        store.set("best", bestScore);
        nativeHook("newBest", score);
    }
    gameOverTag.hidden = isNewBest;
    newBestTag.hidden = !isNewBest;

    finalScoreDisplay.textContent = score;
    bestScoreDisplay.textContent = bestScore;
    showScreen("game-over-screen");
}

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);
resumeButton.addEventListener("click", resumeGame);

document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseGame();
});

/* For the iOS / Android app (back button, going to the background). */
window.ColorGame = {
    start: startGame,
    pause: pauseGame,
    resume: resumeGame,
    quit: quitGame,
    state: () => state,
    info: () => ({
        score,
        level: currentLevel,
        gridSize: lastBoard ? lastBoard.size : 0,
        time: currentTime,
        best: bestScore,
    }),
};
