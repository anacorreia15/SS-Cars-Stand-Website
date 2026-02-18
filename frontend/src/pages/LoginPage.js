/**
 * Página de Login
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../services/api';
import { saveAuth } from '../utils/helpers';

function LoginPage() {
    const navigate = useNavigate();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const response = await login(username, password);

            if (response.success) {
                saveAuth(response.token, response.user);

                // Redirecionar para admin se for ADMIN, senão para home
                if (response.user.role === 'ADMIN') {
                    navigate('/admin');
                } else {
                    navigate('/');
                }
            } else {
                setError(response.message || 'Erro ao fazer login');
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Erro ao fazer login');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container">
            <div className="form-container">
                <h2>Login</h2>

                <div className="alert alert-warning">
                    <strong>Credenciais de teste:</strong><br />
                    Admin: <code>admin</code> / <code>admin123</code><br />
                    User: <code>joao</code> / <code>user123</code>
                </div>

                {error && <div className="alert alert-error">{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Username</label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                            autoFocus
                        />
                    </div>

                    <div className="form-group">
                        <label>Password</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={loading}
                        style={{ width: '100%' }}
                    >
                        {loading ? 'A entrar...' : 'Entrar'}
                    </button>
                </form>

                <div style={{ marginTop: '20px', textAlign: 'center' }}>
                    <button
                        className="btn btn-secondary"
                        onClick={() => navigate('/')}
                    >
                        Voltar
                    </button>
                </div>
            </div>
        </div>
    );
}

export default LoginPage;
