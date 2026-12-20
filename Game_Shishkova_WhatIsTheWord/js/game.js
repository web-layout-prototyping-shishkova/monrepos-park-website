// Время и скорость - по уровням 1, 2 и 3.
// За фигурку 1, 10 и 20 баллов. Порог 12, 180 и 100. Вопросы идут, пока есть время.
const TIME = [90, 80, 55];
const SPEED = [6, 5.5, 3.5];
const SPAWN = [1400, 700, 420];
const POINTS = [1, 10, 20];
const PASS = [12, 180, 100];
const MISTAKES = 5;

const LEVEL_NAMES = ["Полёт", "Группы", "Падения"];

const HINTS = [
    "Наведите на слово и нажмите пробел.",
    "Клавиша R крутит на 45 градусов. Слово должно лежать в нужной колонке и стоять прямо.",
    "Стрелки двигают корзину, пробел ловит слово."
];

const state = {
    name: "",
    level: 1,
    score: 0,
    levelScore: 0,
    levelStart: 0,
    mistakes: 0,
    levelMistakes: 0,
    round: 0,
    timeLeft: 0,
    ended: false
};

const playerNode = document.querySelector("#player");
const titleNode = document.querySelector("#level-title");
const roundNode = document.querySelector("#round");
const missesNode = document.querySelector("#misses");
const scoreNode = document.querySelector("#score");
const timeNode = document.querySelector("#time");
const timer = document.querySelector("#timer");
const timerRing = document.querySelector("#timer-ring");
const questionNode = document.querySelector("#question");
const hintNode = document.querySelector("#hint");
const field = document.querySelector("#field");
const pauseNode = document.querySelector("#pause");
const overlay = document.querySelector("#overlay");
const overlayTitle = document.querySelector("#overlay-title");
const overlayText = document.querySelector("#overlay-text");
const nextButton = document.querySelector("#next-level");
const passButton = document.querySelector("#pass-next");
const retryButton = document.querySelector("#retry-level");
const homeButton = document.querySelector("#overlay-home");
const finishOverlayButton = document.querySelector("#overlay-finish");

let playing = false;
let paused = false;
let gameResult = "Игрок закончил игру";
let timerId = null;
let timeouts = [];
let cardsLeft = 0;
let roundClosing = false;
let hoveredCard = null;
let draggedCard = null;
let moved = false;
let startX = 0;
let startY = 0;
let offsetX = 0;
let offsetY = 0;
let basket = null;
let basketX = 36;

applyPalette();
boot();

function boot() {
    const data = loadData();
    if (!playerName() || !data.session || data.session.name !== playerName()) {
        location.href = "index.html";
        return;
    }

    state.name = playerName();
    state.score = Number(data.session.score) || 0;
    bindPage();
    startLevel(data.session.level || 1);
}

function bindPage() {
    document.querySelector("#finish-game").addEventListener("click", () => {
        endGame("Игрок закончил игру");
    });
    passButton.addEventListener("click", () => {
        if (state.level === 3) {
            gameResult = "Все уровни пройдены";
            endGame(gameResult);
            return;
        }
        startLevel(state.level + 1);
    });
    finishOverlayButton.addEventListener("click", () => {
        endGame(gameResult);
    });
    homeButton.addEventListener("click", () => {
        endGame("Пять ошибок", "index.html");
    });
    nextButton.addEventListener("click", () => {
        startLevel(state.level + 1);
    });
    retryButton.addEventListener("click", () => {
        state.score = state.levelStart;
        state.mistakes -= state.levelMistakes;
        if (state.mistakes < 0) {
            state.mistakes = 0;
        }
        startLevel(state.level);
    });

    document.querySelectorAll(".check__btn").forEach((button) => {
        button.addEventListener("click", () => {
            startLevel(Number(button.dataset.level));
        });
    });

    document.querySelectorAll(".palette__btn").forEach((button) => {
        button.addEventListener("click", () => {
            setPalette(button.dataset.palette);
            markPalette();
        });
    });

    document.addEventListener("pointerdown", startDrag);
    document.addEventListener("pointermove", moveDrag);
    document.addEventListener("pointerup", stopDrag);
    document.addEventListener("pointercancel", stopDrag);
    document.addEventListener("keydown", onKey);
    markPalette();
}

function markPalette() {
    const data = loadData();
    document.querySelectorAll(".palette__btn").forEach((button) => {
        button.classList.toggle("is-on", button.dataset.palette === data.palette);
    });
}

function startLevel(level) {
    stopRound();
    hideOverlay();
    playing = true;
    state.level = level;
    state.levelStart = state.score;
    state.levelScore = 0;
    state.levelMistakes = 0;
    state.round = 0;
    state.timeLeft = TIME[level - 1];
    gameResult = "Игрок закончил игру";
    passButton.hidden = true;
    remember();
    nextRound();
    timerId = setInterval(tick, 1000);
}

function nextRound() {
    if (!playing || state.ended) {
        return;
    }

    clearTimeouts();
    state.round += 1;

    clearField();
    const task = makeQuestion(state.level);
    questionNode.textContent = task.text;
    hintNode.textContent = HINTS[state.level - 1];
    showStats();

    const pieces = [];
    task.yes.forEach((item) => pieces.push({ item: item, ok: true }));
    task.no.forEach((item) => pieces.push({ item: item, ok: false }));
    const cards = shuffle(pieces).map((piece) => createCard(piece.item, piece.ok));
    const flyTop = [2, 200];
    const flyLanes = [];
    const fallSlots = [];
    if (state.level === 1) {
        field.classList.add("field--fly");
        let previousLane = -1;
        for (let index = 0; index < cards.length; index += flyTop.length) {
            let order = shuffle([0, 1]);
            if (order[0] === previousLane) {
                order = [order[1], order[0]];
            }
            for (let step = 0; step < order.length && flyLanes.length < cards.length; step += 1) {
                flyLanes.push(order[step]);
            }
            previousLane = flyLanes[flyLanes.length - 1];
        }
    }
    if (state.level === 3) {
        for (let index = 0; index < cards.length; index += 4) {
            const order = shuffle([0, 1, 2, 3]);
            for (let step = 0; step < 4 && fallSlots.length < cards.length; step += 1) {
                fallSlots.push(order[step]);
            }
        }
    }
    cardsLeft = cards.length;
    roundClosing = false;

    if (state.level === 2) {
        buildZones();
    }
    if (state.level === 3) {
        buildBasket();
    }

    cards.forEach((card, index) => {
        if (state.level === 1) {
            card.style.top = flyTop[flyLanes[index]] + "px";
        }
        if (state.level === 2) {
            const col = index % 3;
            const row = Math.floor(index / 3);
            const gap = Math.max(130, (field.clientWidth - 36) / 3);
            card.style.left = (12 + col * gap) + "px";
            card.style.top = (6 + row * 118) + "px";
        }
        if (state.level === 3) {
            card.style.left = (6 + fallSlots[index] * 22) + "%";
        }
        later(() => {
            if (!playing || state.ended) {
                return;
            }
            putCard(card);
        }, 700 + index * SPAWN[state.level - 1]);
    });
}

function tick() {
    if (paused) {
        return;
    }
    state.timeLeft -= 1;
    showStats();
    if (state.timeLeft <= 0) {
        finishLevel("Время вышло");
    }
}

function finishLevel(reason) {
    if (!playing || state.ended) {
        return;
    }

    const need = PASS[state.level - 1];
    const passed = state.levelScore >= need;
    const levelScore = state.levelScore;
    const level = state.level;
    stopRound();
    passButton.hidden = true;
    remember();

    if (passed && level === 3) {
        gameResult = "Все уровни пройдены";
        showOverlay("Уровень пройден", reason + ". Баллов на уровне: " + levelScore + ". Это последний уровень.", true);
        nextButton.hidden = true;
        return;
    }
    if (passed) {
        showOverlay("Уровень пройден", reason + ". Баллов на уровне: " + levelScore + ". Можно перейти дальше.", true);
        return;
    }
    showOverlay("Уровень не пройден", reason + ". Нужно " + need + " баллов, сейчас " + levelScore + ".", false);
}

function endGame(result, page) {
    if (state.ended) {
        return;
    }

    state.ended = true;
    stopRound();
    const data = loadData();
    const date = new Date().toLocaleString("ru-RU");
    data.session = {
        name: state.name,
        score: state.score,
        level: state.level,
        result: result,
        date: date
    };
    data.players.push({
        name: state.name,
        score: state.score,
        level: state.level,
        result: result,
        date: date
    });
    data.players = playersByName(data.players);
    saveData(data);
    location.href = page || "rating.html";
}

function addPoints(correct) {
    const levelIndex = state.level - 1;
    const points = POINTS[levelIndex];
    if (correct) {
        state.score += points;
        state.levelScore += points;
    } else {
        state.mistakes += 1;
        state.levelMistakes += 1;
        state.score -= points;
        state.levelScore -= points;
    }
    scoreNode.classList.toggle("is-plus", correct);
    scoreNode.classList.toggle("is-minus", !correct);
    showStats();
    remember();
    showPassButton();

    if (state.levelMistakes >= MISTAKES) {
        showLose();
        return true;
    }
    return false;
}

// Кнопка перехода, когда баллов уже хватает. Уровень при этом не останавливается.
function showPassButton() {
    const passed = state.levelScore >= PASS[state.level - 1];
    passButton.hidden = !passed;
    passButton.textContent = state.level === 3 ? "Завершить игру" : "Следующий уровень";
    if (!passed) {
        return;
    }
    hintNode.textContent = state.level === 3
        ? "Баллов достаточно. Можно завершить игру или играть до конца времени."
        : "Баллов достаточно. Можно перейти дальше или играть до конца времени.";
}

function showStats() {
    const levelIndex = state.level - 1;
    playerNode.textContent = state.name;
    titleNode.textContent = "Уровень " + state.level + ". " + LEVEL_NAMES[levelIndex];
    roundNode.textContent = String(state.round);
    missesNode.textContent = String(state.levelMistakes);
    scoreNode.textContent = state.levelScore + " из " + PASS[levelIndex];
    paintTimer(levelIndex);
}

function paintTimer(levelIndex) {
    const total = TIME[levelIndex];
    const ratio = state.timeLeft / total;
    timerRing.style.strokeDashoffset = String(100 * (1 - ratio));
    timeNode.textContent = state.timeLeft + " с";
    timer.classList.remove("is-green", "is-yellow", "is-red");
    if (ratio <= 0.1) {
        timer.classList.add("is-red");
        return;
    }
    if (ratio <= 0.3) {
        timer.classList.add("is-yellow");
        return;
    }
    timer.classList.add("is-green");
}

function remember() {
    const data = loadData();
    data.session.name = state.name;
    data.session.score = state.score;
    data.session.level = state.level;
    saveData(data);
}

function later(fn, ms) {
    const wait = {
        fn: fn,
        left: ms,
        at: Date.now(),
        id: 0
    };
    wait.id = setTimeout(() => {
        timeouts = timeouts.filter((item) => item !== wait);
        fn();
    }, ms);
    timeouts.push(wait);
}

function clearTimeouts() {
    timeouts.forEach((wait) => clearTimeout(wait.id));
    timeouts = [];
}

function stopRound() {
    playing = false;
    paused = false;
    hidePause();
    clearInterval(timerId);
    timerId = null;
    clearTimeouts();
    clearField();
}

function togglePause() {
    if (!playing || state.ended) {
        return;
    }
    if (paused) {
        resumeGame();
        return;
    }
    pauseGame();
}

function pauseGame() {
    paused = true;
    clearInterval(timerId);
    timerId = null;
    timeouts.forEach((wait) => {
        clearTimeout(wait.id);
        wait.left -= Date.now() - wait.at;
        if (wait.left < 0) {
            wait.left = 0;
        }
    });
    if (draggedCard) {
        draggedCard.classList.remove("is-drag");
        draggedCard.classList.add("is-shake");
        draggedCard = null;
        moved = false;
        clearZoneMark();
    }
    field.classList.add("is-paused");
    pauseNode.hidden = false;
}

function resumeGame() {
    paused = false;
    timerId = setInterval(tick, 1000);
    timeouts.forEach((wait) => {
        wait.at = Date.now();
        wait.id = setTimeout(() => {
            timeouts = timeouts.filter((item) => item !== wait);
            wait.fn();
        }, wait.left);
    });
    field.classList.remove("is-paused");
    hidePause();
}

function hidePause() {
    pauseNode.hidden = true;
    field.classList.remove("is-paused");
}

function clearField() {
    field.innerHTML = "";
    field.className = "field";
    hoveredCard = null;
    draggedCard = null;
    moved = false;
    basket = null;
}

function showOverlay(title, text, passed) {
    overlay.hidden = false;
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    nextButton.hidden = !passed;
    retryButton.hidden = passed;
    homeButton.hidden = true;
    finishOverlayButton.hidden = false;
}

function showLose() {
    if (!playing || state.ended) {
        return;
    }

    stopRound();
    passButton.hidden = true;
    showOverlay(
        "Пять ошибок",
        "На уровне уже пять ошибок. Игра заканчивается. Баллов сейчас " + state.levelScore + ".",
        false
    );
    homeButton.hidden = false;
    finishOverlayButton.hidden = true;
}

function hideOverlay() {
    overlay.hidden = true;
}

function createCard(item, ok) {
    const card = document.createElement("div");
    card.className = "card";
    card.dataset.ok = ok ? "1" : "0";
    card.setAttribute("aria-label", item.text);
    card.dataset.angle = String(randomAngle(state.level));
    const size = (0.9 + Math.random() * 0.18).toFixed(2);
    card.style.setProperty("--size", size);
    card.style.transform = "rotate(" + card.dataset.angle + "deg)";

    const face = document.createElement("div");
    face.className = "card__face";

    const pic = document.createElement("img");
    pic.className = "card__pic";
    pic.src = item.pic;
    pic.alt = item.text;
    pic.draggable = false;

    const word = document.createElement("div");
    word.className = "card__word";
    word.textContent = item.text;

    face.append(pic, word);
    card.append(face);

    card.addEventListener("mouseenter", () => {
        if (paused) {
            return;
        }
        hoveredCard = card;
        card.classList.add("is-hover");
        if (state.level === 1) {
            card.style.transform = "rotate(0deg) scale(1.08)";
        }
    });
    card.addEventListener("mouseleave", () => {
        if (hoveredCard === card) {
            hoveredCard = null;
        }
        card.classList.remove("is-hover");
        if (state.level === 1 && card.dataset.done !== "1" && !paused) {
            card.style.transform = "rotate(" + card.dataset.angle + "deg)";
        }
    });

    return card;
}

function randomAngle(level) {
    if (level === 2) {
        const angles = [90, 180, 270];
        return angles[Math.floor(Math.random() * angles.length)];
    }
    if (level === 3) {
        return Math.floor(Math.random() * 41) - 20;
    }
    return 40 + Math.floor(Math.random() * 250);
}

function putCard(card) {
    const speed = SPEED[state.level - 1] + "s";

    if (state.level === 1) {
        card.classList.add("is-fly");
        card.style.animationDuration = speed;
        card.addEventListener("animationend", onMotionEnd);
    }

    if (state.level === 2) {
        card.classList.add("is-shake");
        card.style.animationDuration = SPEED[state.level - 1] / 8 + "s";
    }

    if (state.level === 3) {
        card.classList.add("is-fall");
        card.style.animationDuration = speed;
        card.addEventListener("animationend", onMotionEnd);
    }

    field.append(card);
}

function onMotionEnd(event) {
    if (event.animationName !== "fly" && event.animationName !== "fall") {
        return;
    }

    const card = event.currentTarget;
    if (!playing || card.dataset.done === "1") {
        return;
    }

    card.dataset.done = "1";
    let lost = false;
    if (card.dataset.ok === "1") {
        hintNode.textContent = "Слово ушло";
        if (state.level !== 1) {
            lost = addPoints(false);
        }
    }
    card.remove();
    if (lost) {
        return;
    }
    cardDone();
}

function takeCard(card) {
    if (!playing || state.ended || card.dataset.done === "1") {
        return;
    }

    card.dataset.done = "1";
    const correct = card.dataset.ok === "1";
    card.classList.add(correct ? "is-yes" : "is-no");
    if (!correct) {
        hintNode.textContent = "Это слово не подходит";
    }
    const lost = addPoints(correct);
    if (lost) {
        return;
    }
    card.remove();
    cardDone();
}

function cardDone() {
    cardsLeft -= 1;
    if (cardsLeft > 0 || !playing || state.ended) {
        return;
    }
    later(() => nextRound(), 700);
}

function buildZones() {
    field.classList.add("field--groups");
    const zones = document.createElement("div");
    zones.className = "zones";
    zones.append(buildZone("yes", "Подходит"), buildZone("no", "Не подходит"));
    field.append(zones);
}

function buildZone(kind, title) {
    const zone = document.createElement("div");
    zone.className = "zone";
    zone.dataset.zone = kind;
    const label = document.createElement("p");
    label.className = "zone__title";
    label.textContent = title;
    const row = document.createElement("div");
    row.className = "zone__row";
    zone.append(label, row);
    return zone;
}

function basketMax() {
    const width = field.clientWidth;
    return (width - basket.offsetWidth) / width * 100;
}

function buildBasket() {
    basket = document.createElement("div");
    basket.className = "basket";
    basket.textContent = "Корзина";
    field.append(basket);
    basketX = basketMax() / 2;
    basket.style.left = basketX + "%";
}

function onKey(event) {
    if (event.code === "KeyP" && !event.repeat) {
        event.preventDefault();
        togglePause();
        return;
    }
    if (!playing || state.ended || paused) {
        return;
    }
    if (event.code === "KeyR") {
        turnHovered();
    }
    if (event.code === "Space") {
        event.preventDefault();
        if (state.level === 1 && hoveredCard) {
            takeCard(hoveredCard);
        }
        if (state.level === 3) {
            catchByBasket();
        }
    }
    if (state.level !== 3 || !basket) {
        return;
    }
    if (event.key === "ArrowLeft") {
        event.preventDefault();
        basketX = Math.max(0, basketX - 4);
        basket.style.left = basketX + "%";
    }
    if (event.key === "ArrowRight") {
        event.preventDefault();
        basketX = Math.min(basketMax(), basketX + 4);
        basket.style.left = basketX + "%";
    }
}

function turnHovered() {
    if (state.level !== 2 || !hoveredCard) {
        return;
    }

    const angle = Number(hoveredCard.dataset.angle) + 45;
    hoveredCard.dataset.angle = String(angle);
    hoveredCard.style.transform = "rotate(" + angle + "deg)";
    hoveredCard.classList.toggle("is-ready", angle % 360 === 0);
    checkSolution(hoveredCard);
}

function startDrag(event) {
    if (event.button !== 0 || state.level !== 2 || !playing || paused || draggedCard) {
        return;
    }

    const card = event.target.closest(".card");
    if (!card) {
        return;
    }

    event.preventDefault();

    draggedCard = card;
    moved = false;
    startX = event.clientX;
    startY = event.clientY;
    const rect = card.getBoundingClientRect();
    offsetX = event.clientX - rect.left;
    offsetY = event.clientY - rect.top;
    card.classList.remove("is-shake");
    card.setPointerCapture(event.pointerId);
}

function moveDrag(event) {
    if (!draggedCard || paused) {
        return;
    }

    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (!moved && dx * dx + dy * dy < 25) {
        return;
    }

    if (!moved) {
        moved = true;
        liftCard(draggedCard);
        draggedCard.classList.add("is-drag");
    }

    const fieldRect = field.getBoundingClientRect();
    draggedCard.style.left = (event.clientX - fieldRect.left - offsetX) + "px";
    draggedCard.style.top = (event.clientY - fieldRect.top - offsetY) + "px";
    markZone(event.clientX, event.clientY);
}

function stopDrag(event) {
    if (!draggedCard || paused) {
        return;
    }

    const card = draggedCard;
    draggedCard = null;
    card.classList.remove("is-drag");
    clearZoneMark();

    if (!moved) {
        card.classList.add("is-shake");
        return;
    }

    const zone = zoneAtPoint(event.clientX, event.clientY);
    if (!zone) {
        card.classList.add("is-shake");
        return;
    }
    moveToZone(card, zone);
}

function liftCard(card) {
    const rect = card.getBoundingClientRect();
    const fieldRect = field.getBoundingClientRect();
    field.append(card);
    card.style.left = (rect.left - fieldRect.left) + "px";
    card.style.top = (rect.top - fieldRect.top) + "px";
    card.classList.remove("is-shake");
    releaseSolution(card);
    card.dataset.wrong = "0";
    card.classList.remove("is-no");
    refreshRound();
}

function zoneAtPoint(x, y) {
    const zones = document.querySelectorAll(".zone");
    for (let i = 0; i < zones.length; i += 1) {
        const rect = zones[i].getBoundingClientRect();
        if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
            return zones[i];
        }
    }
    return null;
}

function markZone(x, y) {
    clearZoneMark();
    const zone = zoneAtPoint(x, y);
    if (zone) {
        zone.classList.add("is-over");
    }
}

function clearZoneMark() {
    document.querySelectorAll(".zone").forEach((zone) => zone.classList.remove("is-over"));
}

function moveToZone(card, zone) {
    card.classList.remove("is-shake", "is-drag");
    card.style.left = "";
    card.style.top = "";
    zone.querySelector(".zone__row").append(card);
    checkSolution(card);
}

function releaseSolution(card) {
    if (card.dataset.scored === "1") {
        const points = POINTS[state.level - 1];
        state.score -= points;
        state.levelScore -= points;
        card.dataset.scored = "0";
        showStats();
        remember();
        showPassButton();
    }
    card.dataset.done = "0";
    card.classList.remove("is-placed", "is-yes");
}

function refreshRound() {
    const cards = field.querySelectorAll(".card");
    cardsLeft = 0;
    cards.forEach((card) => {
        if (card.dataset.done !== "1") {
            cardsLeft += 1;
        }
    });
    if (cardsLeft > 0 || !playing || state.ended) {
        roundClosing = false;
        return;
    }
    if (roundClosing) {
        return;
    }
    roundClosing = true;
    later(() => {
        roundClosing = false;
        if (!playing || state.ended || cardsLeft > 0) {
            return;
        }
        nextRound();
    }, 700);
}

function checkSolution(card) {
    const zone = card.closest(".zone");
    const upright = Number(card.dataset.angle) % 360 === 0;
    if (!zone || !upright) {
        releaseSolution(card);
        card.dataset.wrong = "0";
        card.classList.remove("is-no");
        refreshRound();
        return;
    }

    const want = card.dataset.ok === "1" ? "yes" : "no";
    if (zone.dataset.zone !== want) {
        releaseSolution(card);
        card.classList.add("is-no");
        if (card.dataset.wrong !== "1") {
            card.dataset.wrong = "1";
            addPoints(false);
        }
        refreshRound();
        return;
    }

    card.dataset.wrong = "0";
    card.classList.remove("is-no", "is-shake");
    if (card.dataset.done === "1") {
        return;
    }

    card.dataset.done = "1";
    card.dataset.scored = "1";
    card.classList.add("is-placed", "is-yes");
    const lost = addPoints(true);
    if (lost) {
        return;
    }
    refreshRound();
}

function catchByBasket() {
    if (!basket) {
        return;
    }

    const basketRect = basket.getBoundingClientRect();
    const cards = field.querySelectorAll(".card");
    for (let i = 0; i < cards.length; i += 1) {
        const card = cards[i];
        if (card.dataset.done === "1") {
            continue;
        }
        const rect = card.getBoundingClientRect();
        const center = rect.left + rect.width / 2;
        const hit = center > basketRect.left && center < basketRect.right
            && rect.bottom > basketRect.top && rect.top < basketRect.bottom;
        if (hit) {
            takeCard(card);
            return;
        }
    }
    hintNode.textContent = "В корзине пусто. Подведите ее под слово и нажмите пробел.";
}
