applyPalette();

// Имя сбрасывается только при перезагрузке главного экрана.
const navigation = performance.getEntriesByType("navigation")[0];
if (navigation && navigation.type === "reload") {
    clearPlayerName();
}

const form = document.querySelector(".enter");
const nameInput = document.querySelector(".enter__name");
const note = document.querySelector(".enter__note");
const playerCard = document.querySelector(".player-card");
const playerCardName = document.querySelector(".player-card__name");

form.addEventListener("submit", (event) => {
    event.preventDefault();
    startGame(1);
});

document.querySelector(".player-card__play").addEventListener("click", () => {
    startGame(1);
});

document.querySelector(".player-card__change").addEventListener("click", () => {
    clearPlayerName();
    nameInput.value = "";
    note.textContent = "";
    showPlayer();
});

nameInput.addEventListener("input", () => {
    note.textContent = "";
});

document.querySelectorAll(".palette__btn").forEach((button) => {
    button.addEventListener("click", () => {
        setPalette(button.dataset.palette);
        markPalette();
    });
});

document.querySelectorAll(".check__btn").forEach((button) => {
    button.addEventListener("click", () => {
        if (!currentName()) {
            document.querySelector("#menu-toggle").checked = false;
        }
        startGame(Number(button.dataset.level));
    });
});

const rulesButton = document.querySelector(".rules__btn");
const rulesList = document.querySelector(".rules__list");

rulesButton.addEventListener("click", () => {
    rulesList.hidden = !rulesList.hidden;
    rulesButton.classList.toggle("is-open", !rulesList.hidden);
});

markPalette();
showPlayer();

function currentName() {
    const saved = playerName();
    if (saved) {
        return saved;
    }
    return nameInput.value.trim();
}

function showPlayer() {
    const name = playerName();
    if (!name) {
        form.hidden = false;
        playerCard.hidden = true;
        return;
    }

    form.hidden = true;
    playerCard.hidden = false;
    playerCardName.textContent = name;
}

function startGame(level) {
    const name = currentName();
    if (!name) {
        note.textContent = "Введите имя";
        return;
    }

    setPlayerName(name);

    const data = loadData();
    data.session = {
        name: name,
        score: 0,
        level: level,
        result: "",
        date: ""
    };
    saveData(data);
    location.href = "game.html";
}

function markPalette() {
    const data = loadData();
    document.querySelectorAll(".palette__btn").forEach((button) => {
        button.classList.toggle("is-on", button.dataset.palette === data.palette);
    });
}
