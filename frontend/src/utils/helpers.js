/**
 * Utilitários de autenticação
 */

export const saveAuth = (token, user) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
};

export const getAuth = () => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;

    return { token, user };
};

export const clearAuth = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
};

export const isAuthenticated = () => {
    return !!localStorage.getItem('token');
};

export const isAdmin = () => {
    const { user } = getAuth();
    return user && user.role === 'ADMIN';
};

/**
 * Utilitário para sanitizar HTML (versão segura do frontend)
 * NOTA: Em produção, usar biblioteca como DOMPurify
 */
export const sanitizeHTML = (html) => {
    const div = document.createElement('div');
    div.textContent = html;
    return div.innerHTML;
};

/**
 * Utilitário para renderizar HTML sem sanitização (VULNERÁVEL - apenas para demonstração)
 * ATENÇÃO: Isto permite XSS!
 */
export const renderUnsafeHTML = (html) => {
    return { __html: html };
};

/**
 * Formatar preço
 */
export const formatPrice = (price) => {
    return new Intl.NumberFormat('pt-PT', {
        style: 'currency',
        currency: 'EUR',
    }).format(price);
};

/**
 * Formatar data
 */
export const formatDate = (dateString) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('pt-PT', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
};
