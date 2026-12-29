import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import SignUp from './SignUp';
import useAuthStore from '../../zustand/auth/auth';
import useUserStore from '../../zustand/user/user';
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate }), { virtual: true });
jest.mock('../../zustand/auth/auth', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('../../zustand/user/user', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('../../utils/NotificationContext', () => ({ useNotification: () => ({ showNotification: jest.fn() }) }));
let auth, user;
beforeEach(() => {
    jest.clearAllMocks();
    auth = { loading: false, loginWithGoogle: jest.fn(), prepareAuth: jest.fn() };
    user = { loading: false, createUser: jest.fn() };
    useAuthStore.mockImplementation(() => auth);
    useAuthStore.getState = () => auth;
    useUserStore.mockImplementation(() => user);
});
test('prepara a API ao abrir e valida formulario vazio', async () => {
    render(<SignUp />);
    expect(auth.prepareAuth).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar', exact: true }));
    expect(await screen.findByText('O e-mail é obrigatório.')).toBeVisible();
    expect(user.createUser).not.toHaveBeenCalled();
});
test('bloqueia os dois metodos enquanto aguarda o Google', () => {
    auth.loading = true;
    render(<SignUp />);
    expect(screen.getByRole('button', { name: 'Cadastrar com Google' })).toBeDisabled();
    expect(screen.getByRole('status')).toBeVisible();
    expect(screen.getAllByRole('button').filter(button => button.type === 'submit')[0]).toBeDisabled();
});
test('administrador que entra pela tela de cadastro vai ao painel', async () => {
    auth.loginWithGoogle.mockResolvedValue({ user: { role: 'ADMIN' } });
    render(<SignUp />);
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar com Google' }));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/admin'));
});
test('mantem erro de cadastro visivel para nova tentativa', async () => {
    user.createUser.mockRejectedValue(new Error('Esse email ja esta em uso!'));
    render(<SignUp />);
    for (const [label, value] of [['E-mail', 'test@example.com'], ['Usuário', 'TestUser'], ['Senha', 'TestPass123!'], ['Confirmar senha', 'TestPass123!']]) {
        fireEvent.change(screen.getByLabelText(label, { exact: true }), { target: { value } });
    }
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar', exact: true }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Esse email ja esta em uso!');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Cadastrar', exact: true })).toBeEnabled());
});
