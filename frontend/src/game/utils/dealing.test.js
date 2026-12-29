import { cardCatalog, initializeGame } from "./gameData";
import { createInitialDeal, dealBalanceDiff } from "./dealing";

function seededRandom(seed) {
    return () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    };
}

test("jogo normal embaralha uma vez e distribui as 48 cartas sem repeticao", () => {
    const random = jest.fn(seededRandom(42));
    const state = initializeGame({ random });
    const groups = [state.players[0].hand, state.players[1].hand, state.tableCards, state.drawPile];
    expect(groups.map(group => group.length)).toEqual([8, 8, 8, 24]);
    expect(new Set(groups.flat().map(card => card.id)).size).toBe(48);
    expect(random).toHaveBeenCalledTimes(47);
    const next = initializeGame({ random });
    expect(next.players[0].hand.map(card => card.id)).not.toEqual(state.players[0].hand.map(card => card.id));
});

test("pesquisa balanceada melhora ou preserva o equilibrio do primeiro sorteio", () => {
    const originalIds = cardCatalog.map(card => card.id);
    for (const seed of [1, 42, 512]) {
        const random = createInitialDeal(cardCatalog, { random: seededRandom(seed) });
        const balanced = createInitialDeal(cardCatalog, { balancedDeals: true, random: seededRandom(seed) });
        expect(dealBalanceDiff(balanced)).toBeLessThanOrEqual(dealBalanceDiff(random));
        const groups = [balanced.playerHand, balanced.opponentHand, balanced.tableCards, balanced.drawPile];
        expect(groups.map(group => group.length)).toEqual([8, 8, 8, 24]);
        expect(new Set(groups.flat().map(card => card.id)).size).toBe(48);
    }
    expect(cardCatalog.map(card => card.id)).toEqual(originalIds);
});
