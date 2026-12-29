import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ProtectedRoute from './protectedRoute';
import useAuthStore from '../zustand/auth/auth';

jest.mock('../zustand/auth/auth', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('react-router-dom', () => ({
    Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a>,
    Navigate: ({ to }) => <div>Redirect: {to}</div>,
}), { virtual: true });

let state;
beforeEach(() => {
    state = { token: null, user: null, authStatus: 'checking', checkAuth: jest.fn() };
    useAuthStore.mockImplementation(selector => selector(state));
});

test('permite voltar ao inicio enquanto verifica a sessao', () => {
    render(<ProtectedRoute><div>Conteudo privado</div></ProtectedRoute>);
    expect(screen.getByRole('status')).toHaveTextContent('Verificando');
    expect(screen.getByRole('link', { name: 'Voltar ao início' })).toHaveAttribute('href', '/');
    expect(screen.queryByText('Conteudo privado')).not.toBeInTheDocument();
});

test('falha de conexao oferece nova tentativa e nao libera dados privados', () => {
    state.authStatus = 'unavailable';
    state.sessionError = 'O servidor demorou para responder.';
    render(<ProtectedRoute><div>Conteudo privado</div></ProtectedRoute>);
    expect(screen.getByRole('alert')).toHaveTextContent(state.sessionError);
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(state.checkAuth).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Conteudo privado')).not.toBeInTheDocument();
});

test('libera o painel somente para a sessao administrativa validada', () => {
    Object.assign(state, { authStatus: 'authenticated', token: 'valid', user: { role: 'ADMIN' } });
    render(<ProtectedRoute allowedRoles={['ADMIN']}><div>Conteudo privado</div></ProtectedRoute>);
    expect(screen.getByText('Conteudo privado')).toBeVisible();
});

test('administrador tambem pode acessar as paginas de jogador', () => {
    Object.assign(state, { authStatus: 'authenticated', token: 'valid', user: { role: 'ADMIN_PLAYER' } });
    render(<ProtectedRoute allowedRoles={['USER']}><div>Mesa de jogo</div></ProtectedRoute>);
    expect(screen.getByText('Mesa de jogo')).toBeVisible();
});

test('jogador comum continua sem acesso ao painel administrativo', () => {
    Object.assign(state, { authStatus: 'authenticated', token: 'valid', user: { role: 'USER' } });
    render(<ProtectedRoute allowedRoles={['ADMIN']}><div>Painel privado</div></ProtectedRoute>);
    expect(screen.queryByText('Painel privado')).not.toBeInTheDocument();
    expect(screen.getByText('Redirect: /home')).toBeVisible();
});

test('admin exclusivo continua no painel e nao acessa a mesa', () => {
    Object.assign(state, { authStatus: 'authenticated', token: 'valid', user: { role: 'ADMIN' } });
    render(<ProtectedRoute allowedRoles={['USER']}><div>Mesa privada</div></ProtectedRoute>);
    expect(screen.queryByText('Mesa privada')).not.toBeInTheDocument();
    expect(screen.getByText('Redirect: /admin')).toBeVisible();
});

test('admin jogador acessa o painel', () => {
    Object.assign(state, { authStatus: 'authenticated', token: 'valid', user: { role: 'ADMIN_PLAYER' } });
    render(<ProtectedRoute allowedRoles={['ADMIN']}><div>Painel privado</div></ProtectedRoute>);
    expect(screen.getByText('Painel privado')).toBeVisible();
});
