applyPalette();

const data = loadData();
const session = data.session;
const resultBox = document.querySelector(".result");

if (session && session.name) {
    resultBox.hidden = false;
    document.querySelector(".result__name").textContent = session.name;
    document.querySelector(".result__score").textContent = String(session.score);
    document.querySelector(".result__level").textContent = String(session.level);
    document.querySelector(".result__text").textContent = session.result || "Игра не была закончена";
}

const table = document.querySelector(".rating");
const tableBox = document.querySelector(".rating-table");
const emptyNote = document.querySelector(".rating-empty");
const players = playersByName(data.players).sort((a, b) => b.score - a.score);
data.players = players;
saveData(data);

if (players.length === 0) {
    emptyNote.hidden = false;
    tableBox.hidden = true;
} else {
    players.forEach((player, index) => {
        const row = document.createElement("tr");
        if (session && player.name === session.name) {
            row.className = "is-current";
        }

        [index + 1, player.name, player.score, player.level, player.result, player.date].forEach((value) => {
            const cell = document.createElement("td");
            cell.textContent = String(value);
            row.append(cell);
        });
        table.append(row);
    });
}
