import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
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
