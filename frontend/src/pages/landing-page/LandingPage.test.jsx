import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import LandingPage from './LandingPage';

jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn() }), { virtual: true });

test('abre a pagina inicial sem exibir uma tela de carregamento permanente', () => {
    localStorage.setItem('token', 'saved-session');
    render(<LandingPage />);
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Jogar sem conta' })).toBeVisible();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    localStorage.clear();
});
