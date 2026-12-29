import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import CreateNewGame from "./CreateNewGame";

test("modo normal envia distribuicao aleatoria e esconde as escolhas", () => {
    const onContinue = jest.fn();
    render(<CreateNewGame onContinue={onContinue} />);
    expect(screen.queryByRole("button", { name: "Cartas balanceadas" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Totalmente aleatorio" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(onContinue).toHaveBeenLastCalledWith(expect.objectContaining({ researchMode: false, balancedDeals: false }));
});

test("pesquisa permite ambas as escolhas e sair dela restaura o aleatorio", () => {
    const onContinue = jest.fn();
    render(<CreateNewGame onContinue={onContinue} />);
    fireEvent.click(screen.getByRole("button", { name: "Modo pesquisa" }));
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(onContinue).toHaveBeenLastCalledWith(expect.objectContaining({ researchMode: true, balancedDeals: true }));
    fireEvent.click(screen.getByRole("button", { name: "Totalmente aleatorio" }));
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(onContinue).toHaveBeenLastCalledWith(expect.objectContaining({ researchMode: true, balancedDeals: false }));
    fireEvent.click(screen.getByRole("button", { name: "Cartas balanceadas" }));
    fireEvent.click(screen.getByRole("button", { name: "Modo pesquisa ativo" }));
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(onContinue).toHaveBeenLastCalledWith(expect.objectContaining({ researchMode: false, balancedDeals: false }));
});

test("os 10 avatares usam 10 algoritmos distintos e nenhum usa RANDOM_PLAYER", () => {
    jest.useFakeTimers();
    try {
        const onContinue = jest.fn();
        const { container } = render(<CreateNewGame onContinue={onContinue} />);
        const indicators = container.querySelectorAll(".position-indicators .indicator");
        expect(indicators).toHaveLength(10);

        const algorithms = new Set();
        for (let i = 0; i < indicators.length; i += 1) {
            if (i > 0) {
                fireEvent.click(indicators[i]);
                act(() => {
                    jest.advanceTimersByTime(350);
                });
            }
            fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
            const payload = onContinue.mock.calls[onContinue.mock.calls.length - 1][0];
            expect(payload.algorithmType).not.toBe("RANDOM_PLAYER");
            algorithms.add(payload.algorithmType);
        }

        expect(algorithms.size).toBe(10);
    } finally {
        jest.useRealTimers();
    }
});
