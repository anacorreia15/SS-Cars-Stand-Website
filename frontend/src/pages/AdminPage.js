/**
 * Página de Administração
 * Gestão de veículos (CRUD)
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getVehicles, createVehicle, updateVehicle, deleteVehicle } from '../services/api';
import { formatPrice, isAdmin } from '../utils/helpers';

function AdminPage() {
    const navigate = useNavigate();
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const [accessDenied, setAccessDenied] = useState(false);

    // Estado do formulário
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        brand: '',
        model: '',
        year: new Date().getFullYear(),
        price: '',
        description: '',
        image_url: '',
    });

    useEffect(() => {
        // Verificar se é admin
        if (!isAdmin()) {
            setAccessDenied(true);
            setLoading(false);
            return;
        }

        loadVehicles();
    }, []);

    const loadVehicles = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await getVehicles();
            setVehicles(data);
        } catch (err) {
            setError('Erro ao carregar veículos');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);

        try {
            // Converter year e price para números
            const vehicleData = {
                ...formData,
                year: parseInt(formData.year),
                price: parseFloat(formData.price),
            };

            if (editingId) {
                await updateVehicle(editingId, vehicleData);
                setSuccess('Veículo atualizado com sucesso!');
            } else {
                await createVehicle(vehicleData);
                setSuccess('Veículo criado com sucesso!');
            }

            // Resetar formulário
            setFormData({
                brand: '',
                model: '',
                year: new Date().getFullYear(),
                price: '',
                description: '',
                image_url: '',
            });
            setShowForm(false);
            setEditingId(null);

            // Recarregar lista
            await loadVehicles();
        } catch (err) {
            setError(err.response?.data?.error || 'Erro ao guardar veículo');
            console.error(err);
        }
    };

    const handleEdit = (vehicle) => {
        setFormData({
            brand: vehicle.brand,
            model: vehicle.model,
            year: vehicle.year,
            price: vehicle.price,
            description: vehicle.description || '',
            image_url: vehicle.image_url || '',
        });
        setEditingId(vehicle.id);
        setShowForm(true);
        window.scrollTo(0, 0);
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Tem a certeza que deseja apagar este veículo?')) {
            return;
        }

        try {
            setError(null);
            await deleteVehicle(id);
            setSuccess('Veículo apagado com sucesso!');
            await loadVehicles();
        } catch (err) {
            setError(err.response?.data?.error || 'Erro ao apagar veículo');
            console.error(err);
        }
    };

    const handleCancel = () => {
        setFormData({
            brand: '',
            model: '',
            year: new Date().getFullYear(),
            price: '',
            description: '',
            image_url: '',
        });
        setEditingId(null);
        setShowForm(false);
    };

    // Se acesso negado, mostrar aviso
    if (accessDenied) {
        return (
            <div className="container">
                <div className="alert alert-error" style={{
                    maxWidth: '600px',
                    margin: '50px auto',
                    padding: '30px',
                    textAlign: 'center'
                }}>
                    <h2 style={{ marginBottom: '15px' }}>🚫 Acesso Negado</h2>
                    <p style={{ fontSize: '16px', marginBottom: '20px' }}>
                        Não tem permissões para aceder a esta página.
                        <br />
                        <strong>Apenas administradores podem aceder à área de administração.</strong>
                    </p>
                    <button
                        className="btn btn-primary"
                        onClick={() => navigate('/')}
                        style={{ marginTop: '10px' }}
                    >
                        Voltar à Página Inicial
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="container">
            <h2>Administração de Veículos</h2>

            {error && <div className="alert alert-error">{error}</div>}
            {success && <div className="alert alert-success">{success}</div>}

            {!showForm && (
                <button
                    className="btn btn-success"
                    onClick={() => setShowForm(true)}
                    style={{ marginBottom: '20px' }}
                >
                    + Adicionar Veículo
                </button>
            )}

            {/* Formulário */}
            {showForm && (
                <div className="form-container" style={{ maxWidth: '800px', margin: '0 0 30px 0' }}>
                    <h3>{editingId ? 'Editar Veículo' : 'Novo Veículo'}</h3>

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label>Marca *</label>
                            <input
                                type="text"
                                name="brand"
                                value={formData.brand}
                                onChange={handleInputChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Modelo *</label>
                            <input
                                type="text"
                                name="model"
                                value={formData.model}
                                onChange={handleInputChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Ano *</label>
                            <input
                                type="number"
                                name="year"
                                value={formData.year}
                                onChange={handleInputChange}
                                min="1900"
                                max={new Date().getFullYear() + 1}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Preço (€) *</label>
                            <input
                                type="number"
                                name="price"
                                value={formData.price}
                                onChange={handleInputChange}
                                min="0"
                                step="0.01"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Descrição</label>
                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleInputChange}
                            />
                        </div>

                        <div className="form-group">
                            <label>URL da Imagem</label>
                            <input
                                type="url"
                                name="image_url"
                                value={formData.image_url}
                                onChange={handleInputChange}
                                placeholder="https://..."
                            />
                        </div>

                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button type="submit" className="btn btn-primary">
                                {editingId ? 'Atualizar' : 'Criar'}
                            </button>
                            <button type="button" className="btn btn-secondary" onClick={handleCancel}>
                                Cancelar
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Tabela de veículos */}
            {loading ? (
                <div className="loading">A carregar</div>
            ) : (
                <div className="admin-table">
                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Marca</th>
                                <th>Modelo</th>
                                <th>Ano</th>
                                <th>Preço</th>
                                <th>Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {vehicles.map((vehicle) => (
                                <tr key={vehicle.id}>
                                    <td>{vehicle.id}</td>
                                    <td>{vehicle.brand}</td>
                                    <td>{vehicle.model}</td>
                                    <td>{vehicle.year}</td>
                                    <td>{formatPrice(vehicle.price)}</td>
                                    <td className="actions">
                                        <button
                                            className="btn btn-primary"
                                            onClick={() => handleEdit(vehicle)}
                                        >
                                            Editar
                                        </button>
                                        <button
                                            className="btn btn-danger"
                                            onClick={() => handleDelete(vehicle.id)}
                                        >
                                            Apagar
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

export default AdminPage;
