import { getAuthErrorMessage, waitForApi } from './apiAvailability';
const flushPromises = () => new Promise(jest.requireActual('timers').setImmediate);

afterEach(() => jest.useRealTimers());

test('aguarda a API iniciar e compartilha a mesma verificacao entre chamadas', async () => {
    jest.useFakeTimers();
    const api = { get: jest.fn()
        .mockRejectedValueOnce({ response: { status: 503 } })
        .mockResolvedValueOnce({ data: { status: 'UP' } }) };
    const ready = waitForApi(api);
    expect(waitForApi(api)).toBe(ready);
    await flushPromises();
    expect(api.get).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(2000);
    await ready;
    expect(api.get).toHaveBeenCalledTimes(2);
    expect(api.get).toHaveBeenLastCalledWith('/actuator/health', expect.objectContaining({ timeout: 10000 }));
});

test('pagina HTML da hospedagem nao equivale a uma API pronta', async () => {
    jest.useFakeTimers();
    const api = { get: jest.fn()
        .mockResolvedValueOnce({ data: '<html>Loading</html>' })
        .mockResolvedValueOnce({ data: { status: 'UP' } }) };
    const ready = waitForApi(api);
    await flushPromises();
    jest.advanceTimersByTime(2000);
    await ready;
    expect(api.get).toHaveBeenCalledTimes(2);
});

test('encerra a espera no limite e permite uma nova tentativa', async () => {
    jest.useFakeTimers();
    const api = { get: jest.fn().mockRejectedValue(new Error('offline')) };
    const result = waitForApi(api, { timeoutMs: 3000, retryDelayMs: 3000 }).catch(error => error);
    await flushPromises();
    jest.advanceTimersByTime(3000);
    expect((await result).code).toBe('API_UNAVAILABLE');
    api.get.mockResolvedValue({ data: { status: 'UP' } });
    await waitForApi(api);
    expect(api.get).toHaveBeenCalledTimes(2);
});

test('diferencia senha incorreta de erro de conexao ou servidor', () => {
    expect(getAuthErrorMessage({ response: { status: 400 } }, { passwordLogin: true })).toBe('E-mail ou senha incorretos.');
    expect(getAuthErrorMessage({ response: { status: 503, data: '<html>private details</html>' } }, { passwordLogin: true })).toMatch(/temporariamente indisponível/);
    expect(getAuthErrorMessage({ code: 'ERR_NETWORK' }, { passwordLogin: true })).toMatch(/conectar ao servidor/);
    expect(getAuthErrorMessage({ code: 'ECONNABORTED' }, { passwordLogin: true })).toMatch(/demorou para responder/);
});

test('reaproveita a preparacao recente sem outra requisicao ao enviar o formulario', async () => {
    const api = { get: jest.fn().mockResolvedValue({ data: { status: 'UP' } }) };
    await waitForApi(api);
    await waitForApi(api);
    expect(api.get).toHaveBeenCalledTimes(1);
});
