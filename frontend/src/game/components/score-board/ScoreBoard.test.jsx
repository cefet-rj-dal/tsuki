import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import ScoreBoard from './ScoreBoard';
import { useMediaQuery } from '@mui/material';
jest.mock('@mui/material', () => ({ ...jest.requireActual('@mui/material'), useMediaQuery: jest.fn() }));
const cards = [{ id: 'pine', name: 'Pinheiro', type: 'hikari', image: '/card.svg' }];
beforeEach(() => useMediaQuery.mockImplementation(query => !query.includes('min-width')));

test('abre capturas por toque e retorna ao placar sem perder os pontos', async () => {
    render(<ScoreBoard playerName="Ana" playerScore={20} playerCaptured={cards} />);
    fireEvent.click(screen.getByRole('button', { name: 'Pontuação e capturas' }));
    const score = screen.getByRole('dialog', { name: 'Pontuação e capturas' });
    expect(within(score).getByText('20 pts')).toBeVisible();
    fireEvent.click(within(score).getByRole('button', { name: 'Ana - Hikari (1)' }));
    const details = screen.getByRole('dialog', { name: 'Ana - Hikari (1)' });
    expect(within(details).getByAltText('Pinheiro')).toBeVisible();
    fireEvent.click(within(details).getByRole('button', { name: 'Fechar detalhes' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Ana - Hikari (1)' })).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao jogo' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByText('20 pts')).toBeVisible();
});

test('permite consultar cartas de um yaku por toque em tela pequena', () => {
    render(<ScoreBoard playerName="Ana" playerCaptured={cards} playerYaku={[{ name:'Sanko', points:5, cardIds:['pine'] }]} />);
    fireEvent.click(screen.getByRole('button', { name: /Pontua/ }));
    fireEvent.click(screen.getByRole('button', { name: /Sanko/ }));
    expect(within(screen.getByRole('dialog')).getByAltText('Pinheiro')).toBeVisible();
});

test.each(['Ana - Hikari (1)', 'Ana - Sanko (5 pts)'])('mostra %s ao passar o mouse no desktop sem abrir modal', async name => {
    useMediaQuery.mockImplementation(query => query.includes('min-width'));
    render(<ScoreBoard playerName="Ana" playerCaptured={cards} playerYaku={[{ name:'Sanko', points:5, cardIds:['pine'] }]} />);
    const trigger = screen.getByRole('button', { name });
    fireEvent.mouseOver(trigger);
    const preview = await screen.findByRole('tooltip');
    expect(within(preview).getByAltText('Pinheiro')).toBeVisible();
    fireEvent.click(trigger);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.mouseLeave(trigger);
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
});

test('agrupa feb-tane (50 pts) junto das cartas Hikari e nao em Tane', () => {
    useMediaQuery.mockImplementation(query => query.includes('min-width'));
    const febCard = { id: 'feb-tane', name: 'February - Tane', month: 2, type: 'tane', image: '/feb.svg' };
    render(<ScoreBoard playerName="Ana" playerScore={50} playerCaptured={[febCard]} />);
    expect(screen.getByRole('button', { name: 'Ana - Hikari (1)' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ana - Tane (1)' })).not.toBeInTheDocument();
});
