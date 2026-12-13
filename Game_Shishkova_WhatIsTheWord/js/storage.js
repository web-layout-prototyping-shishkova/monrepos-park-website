const STORAGE_KEY = "whatIsTheWord";
const PLAYER_KEY = "whatIsTheWordPlayer";

function playerName() {
    return sessionStorage.getItem(PLAYER_KEY) || "";
}

function setPlayerName(name) {
    sessionStorage.setItem(PLAYER_KEY, name);
}

function clearPlayerName() {
    sessionStorage.removeItem(PLAYER_KEY);
}

function loadData() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
        return { players: [], palette: "forest", session: null };
    }
    return JSON.parse(raw);
}

function saveData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function playersByName(players) {
    const list = [];
    players.forEach((player) => {
        const same = list.find((item) => item.name === player.name);
        if (!same) {
            list.push(player);
            return;
        }
        if (player.score >= same.score) {
            same.score = player.score;
            same.level = player.level;
            same.result = player.result;
            same.date = player.date;
        }
    });
    return list;
}

function applyPalette() {
    const data = loadData();
    document.body.classList.remove("palette-forest", "palette-night", "palette-sand");
    document.body.classList.add("palette-" + data.palette);
}

function setPalette(name) {
    const data = loadData();
    data.palette = name;
    saveData(data);
    applyPalette();
}
