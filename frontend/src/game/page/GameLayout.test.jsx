import React from "react";
import "@testing-library/jest-dom";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import GameLayout from "./GameLayout";
import { useTutorial } from "../../components/tutorial/TutorialProvider";
import { decideAiMove, finishMatch } from "../api/matchApi";

jest.mock("../../components/tutorial/TutorialProvider", () => ({ useTutorial: jest.fn() }));

jest.mock("@mui/material", () => ({
    ...jest.requireActual("@mui/material"),
    useMediaQuery: () => false,
}));
jest.mock("../api/matchApi", () => ({
    decideAiMove: jest.fn(),
    finishMatch: jest.fn().mockResolvedValue(null),
}));
jest.mock("../../zustand/game/game", () => {
    const state = { syncMatchState: jest.fn() };
    return { useGameStore: selector => selector(state) };
});

const snapshot = {
    userHand: ["jan-ko"],
    opponentHand: ["mar-ko"],
    tableCards: ["jan-kasu-1", "feb-kasu-1"],
    drawPile: ["apr-kasu-1", "may-kasu-1"],
    currentTurn: "PLAYER",
    turnPhase: "PLAY",
};

beforeEach(() => {
    localStorage.clear();
    useTutorial.mockReturnValue({ currentStep: null });
    decideAiMove.mockReset().mockImplementation(() => new Promise(() => {}));
    finishMatch.mockReset().mockResolvedValue(null);
});

test("encerra uma unica vez depois da ultima compra da IA, nao quando ela esvazia a mao", async () => {
    jest.useFakeTimers();
    try {
        decideAiMove.mockResolvedValueOnce(null);
        const { container } = render(<GameLayout matchId={123} matchSnapshot={{
            ...snapshot, currentTurn: 'CPU', userHand: [], opponentHand: ['mar-ko'],
            drawPile: ['apr-kasu-1'], tableCards: ['apr-kasu-2'],
        }} />);
        await act(async () => {});
        await act(async () => { jest.advanceTimersByTime(1000); });
        expect(container.querySelectorAll('.hand.opponent .hanafuda-card')).toHaveLength(0);
        expect(container.querySelector('.game-over-overlay')).not.toBeInTheDocument();
        expect(finishMatch).not.toHaveBeenCalled();
        await act(async () => { jest.advanceTimersByTime(1000); });
        expect(container.querySelector('.game-over-overlay')).not.toBeInTheDocument();
        await act(async () => { jest.advanceTimersByTime(700); });
        expect(container.querySelectorAll('.game-over-overlay')).toHaveLength(1);
        expect(finishMatch).toHaveBeenCalledTimes(1);
        await act(async () => { jest.advanceTimersByTime(5000); });
        expect(container.querySelectorAll('.game-over-overlay')).toHaveLength(1);
        expect(finishMatch).toHaveBeenCalledTimes(1);
    } finally { jest.useRealTimers(); }
});

test("a IA aguarda o fechamento do tutorial para iniciar a jogada", async () => {
    useTutorial.mockReturnValue({ currentStep: { title: "Guia" } });
    const cpuTurn = { ...snapshot, currentTurn: "CPU" };
    const view = render(<GameLayout matchSnapshot={cpuTurn} />);
    expect(decideAiMove).not.toHaveBeenCalled();
    useTutorial.mockReturnValue({ currentStep: null });
    view.rerender(<GameLayout matchSnapshot={cpuTurn} />);
    await waitFor(() => expect(decideAiMove).toHaveBeenCalledTimes(1));
});

test("a IA conclui o turno sem conta quando a API falha", async () => {
    jest.useFakeTimers();
    try {
        decideAiMove.mockRejectedValueOnce(new Error("API indisponível"));
        const { container } = render(<GameLayout matchSnapshot={{ ...snapshot, currentTurn: "CPU" }} />);
        await act(async () => {});
        await act(async () => { jest.advanceTimersByTime(1000); });
        expect(container.querySelectorAll(".hand.opponent .hanafuda-card")).toHaveLength(0);
        await act(async () => { jest.advanceTimersByTime(1000); });
        await act(async () => { jest.advanceTimersByTime(700); });

        fireEvent.click(container.querySelector(".hand.player .hanafuda-card"));
        expect(screen.getByText("Toque em uma carta destacada")).toBeInTheDocument();
        expect(decideAiMove).toHaveBeenCalledTimes(1);
        expect(finishMatch).not.toHaveBeenCalled();
    } finally {
        jest.useRealTimers();
    }
});

test("orienta a captura depois de tocar na mao sem depender de arrastar", () => {
    const { container } = render(<GameLayout matchSnapshot={snapshot} />);
    const card = container.querySelector(".hand.player .hanafuda-card");
    expect(card).toHaveAttribute("draggable", "false");
    fireEvent.click(card);
    expect(screen.getByText("Toque em uma carta destacada")).toBeInTheDocument();
    expect(container.querySelectorAll(".table-card.highlighted")).toHaveLength(1);
});

test("destaca a combinacao da compra e permite capturar por toque", async () => {
    const { container } = render(<GameLayout matchSnapshot={{
        ...snapshot,
        userHand: ["jun-kasu-1"],
        turnPhase: "RESOLVE_DRAW",
        pendingDrawnCard: "jan-ko",
    }} />);
    const highlighted = container.querySelectorAll(".table-card.highlighted");
    expect(highlighted).toHaveLength(1);
    expect(container.querySelector(".pending-drawn-card-slot .hanafuda-card")).toHaveAttribute("draggable", "false");
    fireEvent.click(highlighted[0].querySelector(".hanafuda-card"));
    await waitFor(() => expect(container.querySelector(".pending-drawn-card-slot")).not.toBeInTheDocument());
    expect(container.querySelectorAll(".table-card")).toHaveLength(1);
    expect(container.querySelectorAll(".captured-section.player .captured-cards img")).toHaveLength(2);
});
