import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import SignIn from './SignIn';
import useAuthStore from '../../zustand/auth/auth';

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate }), { virtual: true });
jest.mock('../../zustand/auth/auth', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('../../utils/NotificationContext', () => ({ useNotification: () => ({ showNotification: jest.fn() }) }));

let state;
beforeEach(() => {
    jest.clearAllMocks();
    state = { loading: false, error: null, login: jest.fn(), loginWithGoogle: jest.fn() };
    useAuthStore.mockImplementation(() => state);
    useAuthStore.getState = () => state;
});
afterEach(() => jest.useRealTimers());

test('permite enviar o formulario e mostra validacao dos campos vazios', async () => {
    render(<SignIn />);
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('O e-mail é obrigatório.')).toBeInTheDocument();
    expect(state.login).not.toHaveBeenCalled();
});

test('login administrativo envia as credenciais e direciona para o painel', async () => {
    state.login.mockResolvedValue({ user: { role: 'ADMIN' } });
    render(<SignIn />);
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'admin@example.com' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'test-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/admin'));
    expect(state.login).toHaveBeenCalledTimes(1);
    expect(state.login).toHaveBeenCalledWith('admin@example.com', 'test-password');
});

test('durante a espera mostra progresso e impede envios repetidos', () => {
    jest.useFakeTimers();
    state.loading = true;
    render(<SignIn />);
    expect(screen.getByRole('button', { name: 'Entrando…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Entrar com Google' })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('Conectando');
    act(() => jest.advanceTimersByTime(7000));
    expect(screen.getByRole('status')).toHaveTextContent('alguns minutos');
});

test('mantem erros de conexao visiveis no formulario', () => {
    state.error = 'Não foi possível conectar ao servidor. Tente novamente.';
    render(<SignIn />);
    expect(screen.getByRole('alert')).toHaveTextContent(state.error);
});
