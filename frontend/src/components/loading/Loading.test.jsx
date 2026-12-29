import { act, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import Loading from './Loading';

test('mantem o carregamento visivel enquanto o componente estiver montado', () => {
    jest.useFakeTimers();
    render(<Loading message="Verificando seu acesso" />);
    act(() => jest.advanceTimersByTime(10000));
    expect(screen.getByRole('status')).toHaveTextContent('Verificando seu acesso');
    jest.useRealTimers();
});
