import useAuthStore from './auth';
import CreateAxios from '../../utils/api';
import { waitForApi } from '../../utils/apiAvailability';

jest.mock('../../utils/api', () => {
    const api = { get: jest.fn(), post: jest.fn() };
    return { __esModule: true, default: { getAxiosInstance: () => api } };
});
jest.mock('../user/user', () => ({
    __esModule: true,
    default: { getState: () => ({ setUser: jest.fn() }) },
}));
jest.mock('firebase/auth', () => ({ signInWithPopup: jest.fn(), GoogleAuthProvider: {} }));
jest.mock('../../utils/firebase', () => ({ getGoogleSignInConfig: jest.fn() }));
jest.mock('../../utils/apiAvailability', () => ({
    ...jest.requireActual('../../utils/apiAvailability'),
    waitForApi: jest.fn(),
}));

const mockApi = CreateAxios.getAxiosInstance();

beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    waitForApi.mockResolvedValue();
    useAuthStore.setState({ user: null, token: null, error: null, loading: false, authStatus: 'idle', sessionError: null });
});

test('espera a API ficar pronta antes de enviar o login uma unica vez', async () => {
    let ready;
    waitForApi.mockReturnValue(new Promise(resolve => { ready = resolve; }));
    const data = { user: { role: 'ADMIN' }, token: 'test-token' };
    mockApi.post.mockResolvedValue({ data });
    const result = useAuthStore.getState().login(' admin@example.com ', 'password');
    expect(mockApi.post).not.toHaveBeenCalled();
    expect(useAuthStore.getState().loading).toBe(true);
    ready();
    await expect(result).resolves.toEqual(data);
    expect(mockApi.post).toHaveBeenCalledTimes(1);
    expect(mockApi.post).toHaveBeenCalledWith('/auth/login', { email: 'admin@example.com', password: 'password' }, { timeout: 20000 });
    expect(useAuthStore.getState().loading).toBe(false);
});

test('servidor indisponivel libera o formulario e preserva a mensagem de conexao', async () => {
    const error = new Error('O servidor ainda não respondeu.');
    error.code = 'API_UNAVAILABLE';
    waitForApi.mockRejectedValue(error);
    await expect(useAuthStore.getState().login('admin@example.com', 'password')).resolves.toBeNull();
    expect(mockApi.post).not.toHaveBeenCalled();
    expect(useAuthStore.getState()).toMatchObject({ loading: false, error: error.message });
});

test('erro temporario ao verificar sessao nao apaga o token salvo', async () => {
    localStorage.setItem('token', 'existing-token');
    mockApi.get.mockRejectedValue({ code: 'ECONNABORTED' });
    await useAuthStore.getState().checkAuth();
    expect(localStorage.getItem('token')).toBe('existing-token');
    expect(useAuthStore.getState().sessionError).toMatch(/demorou para responder/);
    expect(useAuthStore.getState().authStatus).toBe('unavailable');
});

test('sessao rejeitada pela API remove o token invalido', async () => {
    localStorage.setItem('token', 'expired-token');
    mockApi.get.mockRejectedValue({ response: { status: 403 } });
    await useAuthStore.getState().checkAuth();
    expect(localStorage.getItem('token')).toBeNull();
});

test('encerra a verificacao em 20 segundos mesmo se a requisicao nao concluir', async () => {
    jest.useFakeTimers();
    localStorage.setItem('token', 'existing-token');
    mockApi.get.mockReturnValue(new Promise(() => {}));
    const first = useAuthStore.getState().checkAuth();
    const second = useAuthStore.getState().checkAuth();
    expect(second).toBe(first);
    expect(useAuthStore.getState().authStatus).toBe('checking');
    jest.advanceTimersByTime(20000);
    await first;
    expect(useAuthStore.getState().authStatus).toBe('unavailable');
    expect(localStorage.getItem('token')).toBe('existing-token');
    expect(waitForApi).not.toHaveBeenCalled();
    jest.useRealTimers();
});

test('uma resposta antiga nao restaura a sessao depois de sair', async () => {
    localStorage.setItem('token', 'existing-token');
    let resolve;
    mockApi.get.mockReturnValue(new Promise(done => { resolve = done; }));
    const pending = useAuthStore.getState().checkAuth();
    useAuthStore.getState().logout();
    resolve({ data: { role: 'ADMIN' } });
    await pending;
    expect(useAuthStore.getState()).toMatchObject({ authStatus: 'anonymous', user: null });
    expect(localStorage.getItem('token')).toBeNull();
});
