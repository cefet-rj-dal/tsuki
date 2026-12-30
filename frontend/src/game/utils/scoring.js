export const BOGEYMAN_CARD_ID = "nov-ko";
export const FIFTY_POINT_CARD_IDS = new Set([
    "jan-ko",
    "feb-tane",
    "mar-ko",
    "aug-ko",
    "nov-ko",
    "dec-ko",
]);
export const SCORING_FAMILY_MONTHS = new Set([1, 2, 3, 4, 8, 10, 12]);
export const NIZORO_MONTH = 11;

const SHIKO = ["jan-ko", "mar-ko", "aug-ko", "dec-ko"];
const MATSU_KIRIBOZU = ["jan-ko", "aug-ko", "dec-ko"];
const OOZAN = ["jan-ko", "feb-tane", "mar-ko"];
const TEPO = ["mar-ko", "aug-ko", "sep-tane"];
const HANAMI_IPAI = ["mar-ko", "sep-tane"];
const TSUKIMI_IPAI = ["aug-ko", "sep-tane"];
const INO_SHIKA_CHO = ["jun-tane", "jul-tane", "oct-tane"];
const ACATAN = ["apr-tan", "may-tan", "jul-tan"];
const AOTAN = ["jun-tan", "sep-tan", "oct-tan"];
const COSAN = ["jan-tan", "feb-tan", "mar-tan"];
export const FAMILY_NAMES = {
    1: "Matsu",
    2: "Ume",
    3: "Sakura",
    4: "Fuji",
    5: "Ayame",
    6: "Botan",
    7: "Hagi",
    8: "Susuki",
    9: "Kiku",
    10: "Momiji",
    11: "Yanagi",
    12: "Kiri",
};

// Os mesmos conjuntos usados pelo cálculo alimentam a consulta durante a partida.
export const YAKU_GUIDE = [
    { name: "Shiko", cardIds: SHIKO },
    { name: "Matsu-Kiri-Bozu", cardIds: MATSU_KIRIBOZU },
    { name: "Ino-Shika-Cho", cardIds: INO_SHIKA_CHO },
    { name: "Oozan", cardIds: OOZAN },
    { name: "Tepo", cardIds: TEPO },
    { name: "Hanami I-Pai", cardIds: HANAMI_IPAI },
    { name: "Tsukimi I-Pai", cardIds: TSUKIMI_IPAI },
    { name: "Aotan", cardIds: AOTAN },
    { name: "Acatan", cardIds: ACATAN },
    { name: "Cosan", cardIds: COSAN },
];

function hasAll(ids, requiredIds) {
    return requiredIds.every((cardId) => ids.has(cardId));
}

export function cardValue(card) {
    if (!card) {
        return 0;
    }

    if (card.type === "hikari" || FIFTY_POINT_CARD_IDS.has(card.id)) {
        return 50;
    }

    if (card.type === "tane" || card.type === "tanzaku") {
        return 10;
    }

    return 0;
}

export function cardCategory(card) {
    if (!card) {
        return null;
    }

    if (cardValue(card) === 50) {
        return "hikari";
    }

    return card.type || null;
}

function addYaku(yakuDetails, name, points, cardIds = []) {
    yakuDetails.push({ name, points, cardIds });
}

export function computeRoppyakkenScore(capturedCards = []) {
    const safeCards = Array.isArray(capturedCards) ? capturedCards.filter(Boolean) : [];
    const ids = new Set(safeCards.map((card) => card.id).filter(Boolean));
    const monthCounts = new Map();
    const yakuDetails = [];
    let score = safeCards.reduce((total, card) => total + cardValue(card), 0);

    for (const card of safeCards) {
        if (Number.isFinite(card.month)) {
            monthCounts.set(card.month, (monthCounts.get(card.month) || 0) + 1);
        }
    }

    for (const [month, count] of monthCounts.entries()) {
        if (count >= 4) {
            const isNizoro = month === NIZORO_MONTH;
            if (!isNizoro && !SCORING_FAMILY_MONTHS.has(month)) {
                continue;
            }
            const points = isNizoro ? 200 : 50;
            const familyName = FAMILY_NAMES[month] || `Mes ${month}`;
            const familyCardIds = safeCards
                .filter((card) => card.month === month)
                .map((card) => card.id);
            score += points;
            addYaku(yakuDetails, isNizoro ? "Nizoro Yanagi" : `Familia ${familyName}`, points, familyCardIds);
        }
    }

    if (hasAll(ids, SHIKO)) {
        addYaku(yakuDetails, "Shiko", 600, SHIKO);
        score += 600;
    }

    const ribbonCardIds = safeCards
        .filter((card) => card.type === "tanzaku")
        .map((card) => card.id);
    if (ribbonCardIds.length >= 7) {
        addYaku(yakuDetails, "Nanatan", 600, ribbonCardIds);
        score += 600;
    }

    if (hasAll(ids, MATSU_KIRIBOZU)) {
        addYaku(yakuDetails, "Matsu-Kiri-Bozu", 150, MATSU_KIRIBOZU);
        score += 150;
    }

    if (hasAll(ids, INO_SHIKA_CHO)) {
        addYaku(yakuDetails, "Ino-Shika-Cho", 300, INO_SHIKA_CHO);
        score += 300;
    }

    if (hasAll(ids, OOZAN)) {
        addYaku(yakuDetails, "Oozan", 150, OOZAN);
        score += 150;
    }

    if (hasAll(ids, TEPO)) {
        addYaku(yakuDetails, "Tepo", 100, TEPO);
        score += 100;
    }

    if (hasAll(ids, HANAMI_IPAI)) {
        addYaku(yakuDetails, "Hanami I-Pai", 100, HANAMI_IPAI);
        score += 100;
    }

    if (hasAll(ids, TSUKIMI_IPAI)) {
        addYaku(yakuDetails, "Tsukimi I-Pai", 100, TSUKIMI_IPAI);
        score += 100;
    }

    if (hasAll(ids, AOTAN)) {
        addYaku(yakuDetails, "Aotan", 100, AOTAN);
        score += 100;
    }

    if (hasAll(ids, ACATAN)) {
        addYaku(yakuDetails, "Acatan", 100, ACATAN);
        score += 100;
    }

    if (hasAll(ids, COSAN)) {
        addYaku(yakuDetails, "Cosan", 150, COSAN);
        score += 150;
    }

    return {
        score,
        yaku: yakuDetails.map((item) => item.name),
        yakuDetails,
    };
}

export const computeKoiKoiScore = computeRoppyakkenScore;

export function hasSpecialVictory(capturedCards = []) {
    const { yaku } = computeRoppyakkenScore(capturedCards);
    return yaku.includes("Shiko") || yaku.includes("Nanatan");
}

export function getSpecialVictoryYaku(capturedCards = []) {
    const { yakuDetails } = computeRoppyakkenScore(capturedCards);
    return yakuDetails.find((item) => item.name === "Shiko" || item.name === "Nanatan") ?? null;
}
