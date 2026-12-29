import { cardCatalog, initializeGame, resetOya } from "./gameData";
import { createInitialDeal, dealBalanceDiff, hasThreeOfSameFamily } from "./dealing";

function seededRandom(seed) {
    return () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };
}

beforeEach(() => {
    resetOya();
});

test("jogo normal distribui as 48 cartas sem repeticao, sem 3 iguais na mesa e alterna Oya", () => {
    const random = jest.fn(seededRandom(42));
    const state = initializeGame({ random });
    const groups = [state.players[0].hand, state.players[1].hand, state.tableCards, state.drawPile];
    expect(groups.map(group => group.length)).toEqual([8, 8, 8, 24]);
    expect(new Set(groups.flat().map(card => card.id)).size).toBe(48);
    expect(hasThreeOfSameFamily(state.tableCards)).toBe(false);

    const next = initializeGame({ random });
    expect(next.players[0].hand.map(card => card.id)).not.toEqual(state.players[0].hand.map(card => card.id));
    expect(hasThreeOfSameFamily(next.tableCards)).toBe(false);
    expect(next.currentTurn).not.toBe(state.currentTurn);
});

test("pesquisa balanceada melhora ou preserva o equilibrio e rejeita 3 cartas da mesma familia na mesa", () => {
    const originalIds = cardCatalog.map(card => card.id);
    for (const seed of [1, 42, 512]) {
        const random = createInitialDeal(cardCatalog, { random: seededRandom(seed) });
        const balanced = createInitialDeal(cardCatalog, { balancedDeals: true, random: seededRandom(seed) });
        expect(dealBalanceDiff(balanced)).toBeLessThanOrEqual(dealBalanceDiff(random));
        expect(hasThreeOfSameFamily(random.tableCards)).toBe(false);
        expect(hasThreeOfSameFamily(balanced.tableCards)).toBe(false);
        const groups = [balanced.playerHand, balanced.opponentHand, balanced.tableCards, balanced.drawPile];
        expect(groups.map(group => group.length)).toEqual([8, 8, 8, 24]);
        expect(new Set(groups.flat().map(card => card.id)).size).toBe(48);
    }
    expect(cardCatalog.map(card => card.id)).toEqual(originalIds);
});
