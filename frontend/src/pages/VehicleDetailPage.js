/**
 * Página de Detalhes do Veículo
 * DEMONSTRA: Vulnerabilidade XSS nos comentários (versão vulnerável)
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getVehicle, getComments, addComment } from '../services/api';
import { formatPrice, formatDate, renderUnsafeHTML } from '../utils/helpers';

// CONFIGURAÇÃO: Altere para false para demonstrar XSS (versão vulnerável)
const SANITIZE_COMMENTS = false;

function VehicleDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [vehicle, setVehicle] = useState(null);
    const [comments, setComments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Formulário de comentário
    const [commentAuthor, setCommentAuthor] = useState('');
    const [commentText, setCommentText] = useState('');
    const [commentError, setCommentError] = useState(null);

    useEffect(() => {
        loadVehicle();
        loadComments();
    }, [id]);

    const loadVehicle = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await getVehicle(id);
            setVehicle(data);
        } catch (err) {
            setError('Erro ao carregar veículo');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const loadComments = async () => {
        try {
            const data = await getComments(id);
            setComments(data);
        } catch (err) {
            console.error('Erro ao carregar comentários:', err);
        }
    };

    const handleSubmitComment = async (e) => {
        e.preventDefault();
        setCommentError(null);

        if (!commentText.trim()) {
            setCommentError('Por favor, escreva um comentário');
            return;
        }

        try {
            await addComment(id, {
                author: commentAuthor || 'Anónimo',
                text: commentText,
            });

            // Recarregar comentários
            await loadComments();

            // Limpar formulário
            setCommentAuthor('');
            setCommentText('');
        } catch (err) {
            setCommentError('Erro ao adicionar comentário');
            console.error(err);
        }
    };

    if (loading) {
        return <div className="container"><div className="loading">A carregar</div></div>;
    }

    if (error || !vehicle) {
        return (
            <div className="container">
                <div className="alert alert-error">{error || 'Veículo não encontrado'}</div>
                <button className="btn btn-secondary" onClick={() => navigate('/')}>
                    Voltar
                </button>
            </div>
        );
    }

    return (
        <div className="container">
            <button className="btn btn-secondary" onClick={() => navigate('/')}>
                ← Voltar
            </button>

            <div className="vehicle-detail">
                <img
                    src={vehicle.image_url || 'https://via.placeholder.com/800x500?text=Sem+Imagem'}
                    alt={`${vehicle.brand} ${vehicle.model}`}
                />

                <h2>{vehicle.brand} {vehicle.model}</h2>
                <div className="price">{formatPrice(vehicle.price)}</div>

                <div className="details">
                    <p><strong>Ano:</strong> {vehicle.year}</p>
                    <p><strong>Marca:</strong> {vehicle.brand}</p>
                    <p><strong>Modelo:</strong> {vehicle.model}</p>
                </div>

                {vehicle.description && (
                    <div className="description">
                        <h3>Descrição</h3>
                        <p>{vehicle.description}</p>
                    </div>
                )}

                {vehicle.additional_images && vehicle.additional_images.length > 0 && (
                    <div>
                        <h3>Mais Imagens</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '10px' }}>
                            {vehicle.additional_images.map((img) => (
                                <img
                                    key={img.id}
                                    src={img.image_url}
                                    alt="Imagem adicional"
                                    style={{ width: '100%', borderRadius: '8px' }}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* SECÇÃO DE COMENTÁRIOS - DEMONSTRAÇÃO XSS */}
            <div className="comments-section">
                <h3>Comentários</h3>

                {!SANITIZE_COMMENTS && (
                    <div className="alert alert-warning">
                        ⚠️ ATENÇÃO: Esta secção é VULNERÁVEL a XSS (Cross-Site Scripting)!<br />
                        Experimente adicionar: <code>&lt;script&gt;alert('XSS')&lt;/script&gt;</code> ou <code>&lt;img src=x onerror="alert('XSS')"&gt;</code>
                    </div>
                )}

                {/* Formulário de comentário */}
                <form onSubmit={handleSubmitComment} style={{ marginBottom: '30px' }}>
                    <div className="form-group">
                        <label>Nome (opcional)</label>
                        <input
                            type="text"
                            value={commentAuthor}
                            onChange={(e) => setCommentAuthor(e.target.value)}
                            placeholder="Anónimo"
                        />
                    </div>
                    <div className="form-group">
                        <label>Comentário</label>
                        <textarea
                            value={commentText}
                            onChange={(e) => setCommentText(e.target.value)}
                            placeholder="Escreva o seu comentário..."
                            required
                        />
                    </div>
                    {commentError && <div className="alert alert-error">{commentError}</div>}
                    <button type="submit" className="btn btn-primary">
                        Adicionar Comentário
                    </button>
                </form>

                {/* Lista de comentários */}
                {comments.length === 0 ? (
                    <p>Ainda não há comentários. Seja o primeiro!</p>
                ) : (
                    comments.map((comment) => (
                        <div key={comment.id} className="comment">
                            <div className="comment-author">{comment.author}</div>
                            {/* VULNERABILIDADE XSS: Renderiza HTML sem sanitização */}
                            {SANITIZE_COMMENTS ? (
                                <div className="comment-text">{comment.text}</div>
                            ) : (
                                <div
                                    className="comment-text"
                                    dangerouslySetInnerHTML={renderUnsafeHTML(comment.text)}
                                />
                            )}
                            <div className="comment-date">{formatDate(comment.created_at)}</div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

export default VehicleDetailPage;
