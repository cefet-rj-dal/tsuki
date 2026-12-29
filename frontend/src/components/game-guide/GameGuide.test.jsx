import "@testing-library/jest-dom";
import React from "react";
import { fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import GameGuide from "./GameGuide";
import { cardCatalog } from "../../game/utils/gameData";
import { computeKoiKoiScore, YAKU_GUIDE } from "../../game/utils/scoring";

test("permite consultar cartas e combos e voltar ao jogo", async () => {
    render(<GameGuide />);
    fireEvent.click(screen.getByRole("button", { name: /colinha do jogo/i }));
    const dialog = screen.getByRole("dialog", { name: /colinha do jogo/i });
    expect(within(dialog).getAllByRole("img")).toHaveLength(48);
    fireEvent.change(within(dialog).getByLabelText('Família'), { target: { value: '1' } });
    expect(within(dialog).getAllByRole('img')).toHaveLength(4);
    fireEvent.change(within(dialog).getByLabelText('Categoria'), { target: { value: 'hikari' } });
    expect(within(dialog).getAllByRole('img')).toHaveLength(1);
    fireEvent.change(within(dialog).getByLabelText('Categoria'), { target: { value: 'tane' } });
    expect(within(dialog).queryAllByRole('img')).toHaveLength(0);
    expect(within(dialog).getByText(/Esta família não tem/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Limpar filtros' }));
    expect(within(dialog).getAllByRole('img')).toHaveLength(48);
    expect(within(dialog).getByRole("heading", { name: "Novembro · Yanagi" })).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("tab", { name: /combos/i }));
    expect(within(dialog).getByText(/Nanatan · 600 pts/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Nizoro Yanagi/)).toBeInTheDocument();
    for (const yaku of YAKU_GUIDE) {
        const cards = yaku.cardIds.map(id => cardCatalog.find(card => card.id === id));
        const points = computeKoiKoiScore(cards).yakuDetails.find(item => item.name === yaku.name).points;
        expect(within(dialog).getByText(`${yaku.name} · ${points} pts`)).toBeInTheDocument();
    }
    fireEvent.click(within(dialog).getByRole("button", { name: /fechar/i }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});
