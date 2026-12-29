// Same potential weights and search limits as MatchService's research deals.
const COMBOS = [
    [["jan-ko", "mar-ko", "aug-ko", "dec-ko"], 26],
    [["jan-ko", "aug-ko", "dec-ko"], 16],
    [["jan-ko", "feb-tane", "mar-ko"], 15],
    [["mar-ko", "aug-ko", "sep-tane"], 20],
    [["mar-ko", "sep-tane"], 12],
    [["aug-ko", "sep-tane"], 12],
    [["jun-tane", "jul-tane", "oct-tane"], 20],
    [["jan-tan", "feb-tan", "mar-tan"], 14],
    [["jun-tan", "sep-tan", "oct-tan"], 14],
];
const value = card => card.type === "hikari" ? 50 : ["tane", "tanzaku"].includes(card.type) ? 10 : 0;

function potential(hand, table) {
    const ids = new Set(hand.map(card => card.id));
    const months = new Map();
    let score = 0;
    for (const card of hand) {
        score += value(card) + (card.type === "tanzaku" ? 8 : 0);
        months.set(card.month, (months.get(card.month) || 0) + 1);
        const matches = table.filter(other => other.month === card.month);
        if (matches.length) score += 18 + value(card) + Math.max(...matches.map(value)) + (matches.length === 3 ? 20 : 0);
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

export function createInitialDeal(cards, { balancedDeals = false, random = Math.random } = {}) {
    let bestDeal;
    let bestDiff = Infinity;
    for (let attempt = 0; attempt < (balancedDeals ? 400 : 1); attempt++) {
        const deck = [...cards];
        // Fisher-Yates: shuffle the entire deck without changing the catalog.
        for (let i = deck.length - 1; i > 0; i--) {
            const j = Math.floor(random() * (i + 1));
            [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        const deal = {
            playerHand: deck.slice(0, 8), opponentHand: deck.slice(8, 16),
            tableCards: deck.slice(16, 24), drawPile: deck.slice(24),
        };
        if (!balancedDeals) return deal;
        const diff = dealBalanceDiff(deal);
        if (diff < bestDiff) { bestDeal = deal; bestDiff = diff; }
        if (diff <= 18) break;
    }
    return bestDeal;
}
