/**
 * Componente de Navegação
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { getAuth, clearAuth, isAdmin } from '../utils/helpers';
import { logout as apiLogout } from '../services/api';

function Navbar() {
    const navigate = useNavigate();
    const { user } = getAuth();

    const handleLogout = async () => {
        try {
            await apiLogout();
        } catch (error) {
            console.error('Erro ao fazer logout:', error);
        }
        clearAuth();
        navigate('/');
    };

    return (
        <nav className="navbar">
            <div className="navbar-content">
                <h1 onClick={() => navigate('/')}>🚗 Stand de Carros</h1>
                <div className="navbar-links">
                    <a onClick={() => navigate('/')}>Veículos</a>

                    {user ? (
                        <>
                            {isAdmin() && (
                                <a onClick={() => navigate('/admin')}>
                                    Administração
                                    <span className="badge">ADMIN</span>
                                </a>
                            )}
                            <div className="user-info">
                                <span>Olá, {user.username}</span>
                                <button onClick={handleLogout}>Sair</button>
                            </div>
                        </>
                    ) : (
                        <a onClick={() => navigate('/login')}>Login</a>
                    )}
                </div>
            </div>
        </nav>
    );
}

export default Navbar;
