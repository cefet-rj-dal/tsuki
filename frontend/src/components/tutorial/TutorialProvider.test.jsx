import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import TutorialProvider, { TutorialHelpButton } from './TutorialProvider';
import CreateNewGame from '../create-new-game/CreateNewGame';

beforeEach(() => {
    jest.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
    window.scrollTo = jest.fn();
    window.scrollBy = jest.fn();
    HTMLElement.prototype.scrollIntoView = jest.fn();
});
afterEach(() => { jest.runOnlyPendingTimers(); jest.useRealTimers(); });
const waitForAuto = () => act(() => jest.advanceTimersByTime(600));

test.each(['/', '/play-without-account', '/play-guest', '/home'])('visitante nao recebe guia nem botao de ajuda em %s', pathname => {
    render(<TutorialProvider pathname={pathname}><TutorialHelpButton /></TutorialProvider>);
    waitForAuto();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

test('pular vale para a sessao; nao mostrar novamente persiste e ajuda reabre', () => {
    const user = { userId: 'tutorial-preferences', role: 'USER' };
    const view = render(<TutorialProvider pathname="/home" user={user}><TutorialHelpButton /></TutorialProvider>);
    waitForAuto();
    expect(screen.getByRole('dialog')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Pular por agora' }));
    view.unmount();
    render(<TutorialProvider pathname="/home" user={user}><TutorialHelpButton /></TutorialProvider>);
    waitForAuto();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Abrir tutorial desta página' }));
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Pular por agora' }));
    expect(JSON.parse(localStorage.getItem('tsuki:tutorial:v1:tutorial-preferences')).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Abrir tutorial desta página' }));
    expect(screen.getByRole('dialog')).toBeVisible();
});

test('preferencia global bloqueia outros guias e fica separada por jogador', () => {
    localStorage.setItem('tsuki:tutorial:v1:disabled-user', JSON.stringify({ disabled: true }));
    const view = render(<TutorialProvider pathname="/play" user={{ userId: 'disabled-user' }} />);
    waitForAuto();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    view.rerender(<TutorialProvider pathname="/play" user={{ userId: 'new-user' }} />);
    waitForAuto();
    expect(screen.getByRole('dialog')).toBeVisible();
});

test('concluir salva o guia e a demonstracao de pesquisa nao altera o jogo normal', () => {
    const onContinue = jest.fn();
    render(<TutorialProvider pathname="/home" user={{ userId: 'setup-user' }}>
        <CreateNewGame onContinue={onContinue} />
    </TutorialProvider>);
    waitForAuto();
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: 'Próximo' }));
    expect(document.querySelector('[data-tour="research-modes"]')).toBeInTheDocument();
    expect(onContinue).not.toHaveBeenCalled();
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole('button', { name: 'Próximo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Concluir' }));
    expect(document.querySelector('[data-tour="research-modes"]')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(onContinue).toHaveBeenCalledWith(expect.objectContaining({ researchMode: false, balancedDeals: false }));
    expect(JSON.parse(localStorage.getItem('tsuki:tutorial:v1:setup-user')).completed).toContain('home');
});

test('aguarda a sessao e nao abre no painel administrativo', () => {
    const view = render(<TutorialProvider pathname="/home" ready={false} />);
    waitForAuto();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    view.rerender(<TutorialProvider pathname="/admin" user={{ role: 'ADMIN' }} />);
    waitForAuto();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('administrador recebe o tutorial quando acessa a area de jogador', () => {
    render(<TutorialProvider pathname="/home" user={{ email: 'admin-player-test', role: 'ADMIN_PLAYER' }} />);
    waitForAuto();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
});
