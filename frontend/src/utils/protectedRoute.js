//serve para proteger as rotas que so podem ser acessadas por usuarios logados
import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Button, Stack } from '@mui/material';
import Loading from '../components/loading/Loading';
import useAuthStore from '../zustand/auth/auth';

const ProtectedRoute = ({ children, allowedRoles }) => {
    const token = useAuthStore((state) => state.token);
    const user = useAuthStore((state) => state.user);
    const authStatus = useAuthStore((state) => state.authStatus);
    const checkAuth = useAuthStore((state) => state.checkAuth);
    const sessionError = useAuthStore((state) => state.sessionError);
    const role = user?.role;

    if (authStatus === 'checking' || (authStatus === 'idle' && localStorage.getItem('token'))) {
        return <Loading message="Verificando seu acesso…">
            <Button component={Link} to="/">Voltar ao início</Button>
        </Loading>;
    }

    if (authStatus === 'unavailable') {
        return <div className="loading-container" role="alert">
            <p>{sessionError}</p>
            <p>No primeiro acesso após um período sem uso, o servidor pode levar alguns minutos para iniciar.</p>
            <Stack direction="row" spacing={2}>
                <Button variant="contained" onClick={() => checkAuth()}>Tentar novamente</Button>
                <Button component={Link} to="/">Voltar ao início</Button>
            </Stack>
        </div>;
    }

    if (!token) {
        return <Navigate to="/signin" replace />;
    }

    const canAccess = allowedRoles?.includes(role)
        || (role === 'ADMIN_PLAYER' && allowedRoles?.some(allowed => ['ADMIN', 'USER'].includes(allowed)));
    if (allowedRoles && !canAccess) {
        if (role === 'ADMIN') {
            return <Navigate to="/admin" replace />;
        }
        return <Navigate to="/home" replace />;
    }

    return children;
};

export default ProtectedRoute;
