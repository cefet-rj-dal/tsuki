import useUserStore from './user';
import CreateAxios from '../../utils/api';
import { waitForApi } from '../../utils/apiAvailability';
import useAuthStore from '../auth/auth';
jest.mock('../../utils/api', () => {
    const api = { post: jest.fn() };
    return { __esModule: true, default: { getAxiosInstance: () => api } };
});
jest.mock('../auth/auth', () => {
    const state = { setAuth: jest.fn() };
    return { __esModule: true, default: { getState: () => state } };
});
jest.mock('../../utils/apiAvailability', () => ({
    ...jest.requireActual('../../utils/apiAvailability'), waitForApi: jest.fn(),
}));
const api = CreateAxios.getAxiosInstance();
beforeEach(() => {
    jest.clearAllMocks();
    useUserStore.setState({ loading: false, error: null, users: [] });
});
test('aguarda o servidor e cadastra uma unica vez, estabelecendo a sessao', async () => {
    let ready;
    waitForApi.mockReturnValue(new Promise(resolve => { ready = resolve; }));
    const data = { user: { role: 'USER' }, token: 'test-token' };
    api.post.mockResolvedValue({ data });
    const form = new FormData();
    const pending = useUserStore.getState().createUser(form);
    expect(api.post).not.toHaveBeenCalled();
    ready();
    await pending;
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith('/auth/register', form, expect.objectContaining({ timeout: 30000 }));
    expect(useAuthStore.getState().setAuth).toHaveBeenCalledWith(data.user, data.token);
    expect(useUserStore.getState().loading).toBe(false);
});
test('indisponibilidade libera o cadastro sem enviar POST nem perder o erro', async () => {
    const error = Object.assign(new Error('O servidor ainda nao respondeu.'), { code: 'API_UNAVAILABLE' });
    waitForApi.mockRejectedValue(error);
    await expect(useUserStore.getState().createUser(new FormData())).rejects.toThrow(error.message);
    expect(api.post).not.toHaveBeenCalled();
    expect(useUserStore.getState()).toMatchObject({ loading: false, error: error.message });
});
