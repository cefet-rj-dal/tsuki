import {
    canMatchFromDeck,
    canMatchFromHand,
    findBestMatchingCard,
    resolveDrawMove,
    resolvePendingDrawCapture,
    resolvePendingDrawToTable,
    resolvePlayMove,
} from "./turnEngine";

function card(id, month, type = "kasu") {
    return { id, name: id, month, type, tags: [] };
}

function baseState(overrides = {}) {
    return {
        players: [
            { id: "player", name: "Player", hand: [card("p1", 1)], capturedCards: [], score: 0 },
            { id: "cpu", name: "CPU", hand: [card("c1", 2)], capturedCards: [], score: 0 },
        ],
        tableCards: [],
        drawPile: [],
        pendingDrawnCard: null,
        moves: [],
        currentTurn: "PLAYER",
        turnPhase: "PLAY",
        turnIndex: 0,
        status: "IN_PROGRESS",
        ...overrides,
    };
}

function playThenDraw(state, actorIndex = 0, move = null) {
    const actor = state.players[actorIndex];
    const handCard = actor.hand[0];
    const bestTarget = findBestMatchingCard(state.tableCards, handCard, "HAND");
    const played = resolvePlayMove(state, actorIndex, move || {
        cardPlayed: handCard.id,
        cardTaken: bestTarget?.id ?? null,
    });
    return resolveDrawMove(played, actorIndex, { autoResolve: true });
}

describe("turnEngine", () => {
    test("ultima carta da mao ainda exige compra; so a ultima compra encerra a partida", () => {
        const state = baseState({ drawPile: [card('draw-a', 3), card('draw-b', 4)] });
        const playerPlayed = resolvePlayMove(state, 0, { cardPlayed: 'p1' });
        expect(playerPlayed.status).toBe('IN_PROGRESS');
        const playerDrew = resolveDrawMove(playerPlayed, 0, { autoResolve: true });
        expect(playerDrew.status).toBe('IN_PROGRESS');
        const cpuPlayed = resolvePlayMove(playerDrew, 1, { cardPlayed: 'c1' });
        expect(cpuPlayed.status).toBe('IN_PROGRESS');
        expect(cpuPlayed.turnPhase).toBe('DRAW');
        const cpuDrew = resolveDrawMove(cpuPlayed, 1, { autoResolve: true });
        expect(cpuDrew.status).toBe('FINISHED');
        expect(cpuDrew.tableCards.map(c => c.id)).toContain('draw-b');
        expect(cpuDrew.drawPile).toHaveLength(0);
    });
    test("coloca a carta do monte na mesa quando nao ha correspondencia", () => {
        const state = baseState({
            players: [
                { id: "player", name: "Player", hand: [], capturedCards: [], score: 0 },
                { id: "cpu", name: "CPU", hand: [], capturedCards: [], score: 0 },
            ],
            tableCards: [card("table-2", 2)],
            drawPile: [card("draw-3", 3), card("draw-rest", 4)],
            currentTurn: "PLAYER",
            turnPhase: "DRAW",
        });

        const next = resolveDrawMove(state, 0, { autoResolve: true });

        expect(next.drawPile).toHaveLength(1);
        expect(next.players[0].hand).toHaveLength(0);
        expect(next.tableCards.map((item) => item.id)).toEqual(["table-2", "draw-3"]);
        expect(next.players[0].capturedCards).toHaveLength(0);
        expect(next.pendingDrawnCard).toBeNull();
        expect(next.status).toBe("FINISHED");
        expect(next.turnPhase).toBe("NO_MORE_HAND_CARDS");
    });

    test("captura a carta do monte com uma correspondencia sem passar pela mao", () => {
        const state = baseState({
            players: [
                { id: "player", name: "Player", hand: [], capturedCards: [], score: 0 },
                { id: "cpu", name: "CPU", hand: [], capturedCards: [], score: 0 },
            ],
            tableCards: [card("table-5", 5), card("table-9", 9)],
            drawPile: [card("draw-5", 5), card("draw-rest", 10)],
            currentTurn: "PLAYER",
            turnPhase: "DRAW",
        });

        const next = resolveDrawMove(state, 0, { autoResolve: true });

        expect(next.drawPile).toHaveLength(1);
        expect(next.players[0].hand).toHaveLength(0);
        expect(next.tableCards.map((item) => item.id)).toEqual(["table-9"]);
        expect(next.players[0].capturedCards.map((item) => item.id)).toEqual(["draw-5", "table-5"]);
        expect(next.pendingDrawnCard).toBeNull();
    });

    test("consome exatamente uma carta da mao e uma carta do monte em um turno completo", () => {
        const state = baseState({
            players: [
                { id: "player", name: "Player", hand: [card("hand-1", 1), card("hand-2", 2)], capturedCards: [], score: 0 },
                { id: "cpu", name: "CPU", hand: [card("cpu-1", 3)], capturedCards: [], score: 0 },
            ],
            tableCards: [card("table-8", 8)],
            drawPile: [card("draw-10", 10), card("draw-11", 11), card("draw-12", 12)],
        });

        const next = playThenDraw(state, 0, { cardPlayed: "hand-1" });

        expect(next.players[0].hand.map((item) => item.id)).toEqual(["hand-2"]);
        expect(next.drawPile.map((item) => item.id)).toEqual(["draw-11", "draw-12"]);
        expect(next.players[0].hand.some((item) => item.id === "draw-10")).toBe(false);
        expect(next.turnPhase).toBe("PLAY");
        expect(next.currentTurn).toBe("CPU");
    });

    test("encerra a rodada normal com maos vazias e oito cartas restantes no monte", () => {
        const playerHand = Array.from({ length: 8 }, (_, index) => card(`p-${index}`, (index % 12) + 1));
        const cpuHand = Array.from({ length: 8 }, (_, index) => card(`c-${index}`, ((index + 4) % 12) + 1));
        const tableCards = Array.from({ length: 8 }, (_, index) => card(`t-${index}`, ((index + 8) % 12) + 1));
        const drawPile = Array.from({ length: 24 }, (_, index) => card(`d-${index}`, ((index + 2) % 12) + 1));
        let state = baseState({
            players: [
                { id: "player", name: "Player", hand: playerHand, capturedCards: [], score: 0 },
                { id: "cpu", name: "CPU", hand: cpuHand, capturedCards: [], score: 0 },
            ],
            tableCards,
            drawPile,
        });

        for (let turn = 0; turn < 16; turn += 1) {
            const actorIndex = state.currentTurn === "PLAYER" ? 0 : 1;
            state = playThenDraw(state, actorIndex);
        }

        expect(state.players[0].hand).toHaveLength(0);
        expect(state.players[1].hand).toHaveLength(0);
        expect(state.drawPile).toHaveLength(8);
        expect([...state.players[0].hand, ...state.players[1].hand].some((item) => item.id.startsWith("d-"))).toBe(false);
    });

    test("ignora uma segunda compra no mesmo turno", () => {
        const state = baseState({
            players: [
                { id: "player", name: "Player", hand: [], capturedCards: [], score: 0 },
                { id: "cpu", name: "CPU", hand: [], capturedCards: [], score: 0 },
            ],
            tableCards: [],
            drawPile: [card("draw-1", 1), card("draw-2", 2)],
            currentTurn: "PLAYER",
            turnPhase: "DRAW",
        });

        const afterFirstDraw = resolveDrawMove(state, 0, { autoResolve: true });
        const afterSecondDraw = resolveDrawMove(afterFirstDraw, 0, { autoResolve: true });

        expect(afterSecondDraw).toBe(afterFirstDraw);
        expect(afterSecondDraw.drawPile.map((item) => item.id)).toEqual(["draw-2"]);
    });

    test("mantem escolha pendente quando a carta do monte possui duas correspondencias", () => {
        const state = baseState({
            players: [
                { id: "player", name: "Player", hand: [], capturedCards: [], score: 0 },
                { id: "cpu", name: "CPU", hand: [], capturedCards: [], score: 0 },
            ],
            tableCards: [card("table-7-a", 7), card("table-7-b", 7)],
            drawPile: [card("draw-7", 7), card("draw-rest", 8)],
            currentTurn: "PLAYER",
            turnPhase: "DRAW",
        });

        const pending = resolveDrawMove(state, 0, { autoResolve: false });
        const resolved = resolvePendingDrawCapture(pending, 0, pending.tableCards[1]);

        expect(pending.turnPhase).toBe("RESOLVE_DRAW");
        expect(pending.drawPile).toHaveLength(1);
        expect(pending.players[0].hand).toHaveLength(0);
        expect(resolved.players[0].capturedCards.map((item) => item.id)).toEqual(["draw-7", "table-7-b"]);
    });

    test("detecta estado invalido quando o monte esta vazio com cartas nas maos", () => {
        const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
        const state = baseState({
            players: [
                { id: "player", name: "Player", hand: [card("hand-1", 1)], capturedCards: [], score: 0 },
                { id: "cpu", name: "CPU", hand: [], capturedCards: [], score: 0 },
            ],
            drawPile: [],
            currentTurn: "PLAYER",
            turnPhase: "DRAW",
        });

        const next = resolveDrawMove(state, 0, { autoResolve: true });

        expect(next.status).toBe("INVALID_STATE");
        expect(next.invalidReason).toBe("Invalid game state: deck is empty while players still have cards in hand.");
        expect(consoleSpy).toHaveBeenCalled();
        consoleSpy.mockRestore();
    });

    test("encerra imediatamente quando uma captura completa Shiko", () => {
        const state = baseState({
            players: [
                {
                    id: "player",
                    name: "Player",
                    hand: [card("dec-ko", 12, "hikari")],
                    capturedCards: [
                        card("jan-ko", 1, "hikari"),
                        card("mar-ko", 3, "hikari"),
                        card("aug-ko", 8, "hikari"),
                    ],
                    score: 150,
                },
                { id: "cpu", name: "CPU", hand: [], capturedCards: [], score: 0 },
            ],
            tableCards: [card("dec-kasu-1", 12)],
            drawPile: [card("draw-rest", 2)],
        });

        const next = resolvePlayMove(state, 0, { cardPlayed: "dec-ko", cardTaken: "dec-kasu-1" });

        expect(next.status).toBe("FINISHED");
        expect(next.turnPhase).toBe("SPECIAL_VICTORY_SHIKO");
        expect(next.specialVictoryYaku).toBe("Shiko");
        expect(next.pendingDrawnCard).toBeNull();
    });

    test("encerra imediatamente quando uma captura completa Nanatan", () => {
        const sixRibbons = Array.from({ length: 6 }, (_, index) => card(`tan-${index}`, index + 1, "tanzaku"));
        const state = baseState({
            players: [
                {
                    id: "player",
                    name: "Player",
                    hand: [card("jun-tan", 6, "tanzaku")],
                    capturedCards: sixRibbons,
                    score: 60,
                },
                { id: "cpu", name: "CPU", hand: [], capturedCards: [], score: 0 },
            ],
            tableCards: [card("jun-kasu-1", 6)],
            drawPile: [card("draw-rest", 2)],
        });

        const next = resolvePlayMove(state, 0, { cardPlayed: "jun-tan", cardTaken: "jun-kasu-1" });

        expect(next.status).toBe("FINISHED");
        expect(next.turnPhase).toBe("SPECIAL_VICTORY_NANATAN");
        expect(next.specialVictoryYaku).toBe("Nanatan");
    });

    test("Bicho-Papao (nov-ko) segue regras da mao e do monte", () => {
        const bogeyman = card("nov-ko", 11, "hikari");
        const janKo = card("jan-ko", 1, "hikari");
        const febKasu = card("feb-kasu-1", 2, "kasu");
        const novKasu = card("nov-kasu", 11, "kasu");

        // Da mao: Bicho-Papao pega carta de valor > 0, mas nao kasu de outro mes
        expect(canMatchFromHand(bogeyman, janKo)).toBe(true);
        expect(canMatchFromHand(bogeyman, febKasu)).toBe(false);
        expect(canMatchFromHand(bogeyman, novKasu)).toBe(true);
        // Da mao: Bicho-Papao na mesa so e pego por carta de Novembro
        expect(canMatchFromHand(janKo, bogeyman)).toBe(false);
        expect(canMatchFromHand(novKasu, bogeyman)).toBe(true);

        // Do monte: Bicho-Papao pega carta de valor > 0 E pode ser pego por carta de valor > 0
        expect(canMatchFromDeck(bogeyman, janKo)).toBe(true);
        expect(canMatchFromDeck(janKo, bogeyman)).toBe(true);
        expect(canMatchFromDeck(febKasu, bogeyman)).toBe(false);
    });

    test("nao permite descartar carta da mao ou do monte que combina com a mesa", () => {
        const state = baseState({
            players: [
                { id: "player", name: "Player", hand: [card("jan-tan", 1, "tanzaku")], capturedCards: [], score: 0 },
                { id: "cpu", name: "CPU", hand: [card("feb-kasu-1", 2)], capturedCards: [], score: 0 },
            ],
            tableCards: [card("jan-kasu-1", 1)],
            drawPile: [card("mar-tan", 3, "tanzaku")],
        });

        const rejectedHandDiscard = resolvePlayMove(state, 0, { cardPlayed: "jan-tan", cardTaken: null });
        expect(rejectedHandDiscard).toBe(state);

        const drawState = baseState({
            tableCards: [card("mar-kasu-1", 3)],
            pendingDrawnCard: card("mar-tan", 3, "tanzaku"),
            turnPhase: "RESOLVE_DRAW",
        });
        const rejectedDrawDiscard = resolvePendingDrawToTable(drawState, 0);
        expect(rejectedDrawDiscard).toBe(drawState);
    });

    test("com 3 cartas da mesma familia na mesa captura apenas a carta escolhida", () => {
        const state = baseState({
            players: [
                { id: "player", name: "Player", hand: [card("jan-ko", 1, "hikari")], capturedCards: [], score: 0 },
                { id: "cpu", name: "CPU", hand: [card("feb-kasu-1", 2)], capturedCards: [], score: 0 },
            ],
            tableCards: [
                card("jan-tan", 1, "tanzaku"),
                card("jan-kasu-1", 1, "kasu"),
                card("jan-kasu-2", 1, "kasu"),
            ],
            drawPile: [card("apr-kasu-1", 4)],
        });

        const next = resolvePlayMove(state, 0, { cardPlayed: "jan-ko", cardTaken: "jan-tan" });
        expect(next.players[0].capturedCards.map((c) => c.id)).toEqual(["jan-ko", "jan-tan"]);
        expect(next.tableCards.map((c) => c.id)).toEqual(["jan-kasu-1", "jan-kasu-2"]);
    });
});
