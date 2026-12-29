import { cardValue } from "./scoring";

// Same potential weights and search limits as MatchService's research deals.
const COMBOS = [
    [["jan-ko", "mar-ko", "aug-ko", "dec-ko"], 26],
    [["jan-ko", "aug-ko", "dec-ko"], 16],
    [["jan-ko", "feb-tane", "mar-ko"], 15],
    [["mar-ko", "aug-ko", "sep-tane"], 16],
    [["mar-ko", "sep-tane"], 12],
    [["aug-ko", "sep-tane"], 12],
    [["jun-tane", "jul-tane", "oct-tane"], 20],
    [["apr-tan", "may-tan", "jul-tan"], 14],
    [["jun-tan", "sep-tan", "oct-tan"], 14],
    [["jan-tan", "feb-tan", "mar-tan"], 15],
];

export function hasThreeOfSameFamily(cards = []) {
    const counts = new Map();
    for (const card of cards) {
        if (!card || !Number.isFinite(card.month)) {
            continue;
        }
        const next = (counts.get(card.month) || 0) + 1;
        if (next >= 3) {
            return true;
        }
        counts.set(card.month, next);
    }
    return false;
}

function potential(hand, table) {
    const ids = new Set(hand.map(card => card.id));
    const months = new Map();
    let score = 0;
    for (const card of hand) {
        score += cardValue(card) + (card.type === "tanzaku" ? 8 : 0);
        months.set(card.month, (months.get(card.month) || 0) + 1);
        const matches = table.filter(other => other.month === card.month);
        if (matches.length) score += 18 + cardValue(card) + Math.max(...matches.map(cardValue));
    }
    for (const [combo, weight] of COMBOS) {
        const count = combo.filter(id => ids.has(id)).length;
        score += count * count * weight;
    }
    score += months.size * 3;
    for (const count of months.values()) if (count >= 2) score += count * 4;
    return score;
}

export function dealBalanceDiff(deal) {
    return Math.abs(potential(deal.playerHand, deal.tableCards) - potential(deal.opponentHand, deal.tableCards));
}

function shuffleOnce(cards, random) {
    const deck = [...cards];
    // Fisher-Yates: shuffle the entire deck without changing the catalog.
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return {
        playerHand: deck.slice(0, 8),
        opponentHand: deck.slice(8, 16),
        tableCards: deck.slice(16, 24),
        drawPile: deck.slice(24),
    };
}

export function createInitialDeal(cards, { balancedDeals = false, random = Math.random } = {}) {
    if (!balancedDeals) {
        let deal = shuffleOnce(cards, random);
        for (let attempt = 1; attempt < 200 && hasThreeOfSameFamily(deal.tableCards); attempt++) {
            deal = shuffleOnce(cards, random);
        }
        return deal;
    }

    let bestDeal = null;
    let bestDiff = Infinity;
    for (let attempt = 0; attempt < 400; attempt++) {
        const deal = shuffleOnce(cards, random);
        if (hasThreeOfSameFamily(deal.tableCards)) {
            continue;
        }
        const diff = dealBalanceDiff(deal);
        if (diff < bestDiff) {
            bestDeal = deal;
            bestDiff = diff;
        }
        if (diff <= 18) break;
    }
    return bestDeal || shuffleOnce(cards, random);
}
