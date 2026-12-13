const WORDS = [
    { text: "кот", pic: "images/кот.jpg" },
    { text: "кит", pic: "images/кит.jpg" },
    { text: "клен", pic: "images/клен.jpg" },
    { text: "коза", pic: "images/коза.jpg" },
    { text: "каша", pic: "images/каша.jpg" },
    { text: "лиса", pic: "images/лиса.jpg" },
    { text: "луна", pic: "images/луна.jpg" },
    { text: "лампа", pic: "images/лампа.jpg" },
    { text: "лось", pic: "images/лось.jpg" },
    { text: "сова", pic: "images/сова.jpg" },
    { text: "слон", pic: "images/слон.jpg" },
    { text: "сок", pic: "images/сок.jpg" },
    { text: "сыр", pic: "images/сыр.jpg" },
    { text: "река", pic: "images/река.jpg" },
    { text: "роза", pic: "images/роза.jpg" },
    { text: "робот", pic: "images/робот.jpg" },
    { text: "рак", pic: "images/рак.jpg" },
    { text: "дом", pic: "images/дом.jpg" },
    { text: "дыня", pic: "images/дыня.jpg" },
    { text: "дуб", pic: "images/дуб.jpg" },
    { text: "дым", pic: "images/дым.png" },
    { text: "мяч", pic: "images/мяч.jpg" },
    { text: "мост", pic: "images/мост.jpg" },
    { text: "мел", pic: "images/мел.jpg" },
    { text: "мак", pic: "images/мак.jpg" },
    { text: "банан", pic: "images/банан.jpg" },
    { text: "бант", pic: "images/бант.jpg" },
    { text: "ваза", pic: "images/ваза.jpg" },
    { text: "волк", pic: "images/волк.jpg" },
    { text: "гриб", pic: "images/гриб.jpg" },
    { text: "жук", pic: "images/жук.jpg" },
    { text: "замок", pic: "images/замок.jpg" },
    { text: "море", pic: "images/море.jpg" },
    { text: "нитка", pic: "images/нитка.jpg" },
    { text: "окно", pic: "images/окно.jpg" },
    { text: "пион", pic: "images/пион.jpg" },
    { text: "пихта", pic: "images/пихта.jpg" },
    { text: "стол", pic: "images/стол.jpg" },
    { text: "стул", pic: "images/стул.jpg" },
    { text: "торт", pic: "images/торт.jpg" },
    { text: "шар", pic: "images/шар.jpg" }
];

const QUESTIONS = [
    { kind: "start", text: "Найдите слова, которые начинаются на «" },
    { kind: "end", text: "Найдите слова, которые заканчиваются на «" },
    { kind: "contains", text: "Найдите слова, которые содержат «" },
    { kind: "odd", text: "Найдите лишнее слово. Остальные начинаются на «" }
];

const LETTERS = ["а", "к", "л", "о", "р", "д", "м", "с", "т", "н", "б"];

function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = copy[i];
        copy[i] = copy[j];
        copy[j] = temp;
    }
    return copy;
}

function fits(word, kind, letter) {
    if (kind === "end") {
        return word.endsWith(letter);
    }
    if (kind === "contains") {
        return word.includes(letter);
    }
    return word.startsWith(letter);
}

function takeWords(list, count) {
    return shuffle(list).slice(0, count);
}

// Один вопрос: текст и два списка слов - подходящие и остальные.
function makeQuestion(level) {
    const pool = level === 3
        ? QUESTIONS.filter((item) => item.kind === "odd")
        : QUESTIONS.filter((item) => item.kind !== "odd");
    const noCount = level === 1 ? 6 : 3;
    const yesCount = level === 1 ? 5 : 3;

    for (let attempt = 0; attempt < 40; attempt += 1) {
        const spec = pool[Math.floor(Math.random() * pool.length)];
        const letter = LETTERS[Math.floor(Math.random() * LETTERS.length)];
        const matched = WORDS.filter((item) => fits(item.text, spec.kind, letter));
        const other = WORDS.filter((item) => !fits(item.text, spec.kind, letter));

        if (spec.kind === "odd" && matched.length >= 3 && other.length >= 1) {
            return {
                text: spec.text + letter.toUpperCase() + "»",
                yes: takeWords(other, 1),
                no: takeWords(matched, 3)
            };
        }

        if (spec.kind !== "odd" && matched.length >= yesCount && other.length >= noCount) {
            return {
                text: spec.text + letter.toUpperCase() + "»",
                yes: takeWords(matched, yesCount),
                no: takeWords(other, noCount)
            };
        }
    }

    return {
        text: "Найдите слова, которые начинаются на «К»",
        yes: takeWords(WORDS.filter((item) => item.text.startsWith("к")), yesCount),
        no: takeWords(WORDS.filter((item) => !item.text.startsWith("к")), noCount)
    };
}
