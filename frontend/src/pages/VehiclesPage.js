/**
 * Página de Listagem de Veículos (Pública)
 */

import React, { useState, useEffect } from 'react';
import VehicleCard from '../components/VehicleCard';
import { getVehicles } from '../services/api';

function VehiclesPage() {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');

    useEffect(() => {
        loadVehicles();
    }, []);

    const loadVehicles = async (searchTerm = '') => {
        try {
            setLoading(true);
            setError(null);
            const data = await getVehicles(searchTerm);
            setVehicles(data);
        } catch (err) {
            setError('Erro ao carregar veículos');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        loadVehicles(search);
    };

    return (
        <div className="container">
            <h2>Veículos Disponíveis</h2>

            <form className="search-bar" onSubmit={handleSearch}>
                <input
                    type="text"
                    placeholder="Pesquisar por marca ou modelo..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <button type="submit" className="btn btn-primary">
                    Pesquisar
                </button>
            </form>

            {error && <div className="alert alert-error">{error}</div>}

            {loading ? (
                <div className="loading">A carregar veículos</div>
            ) : (
                <>
                    {vehicles.length === 0 ? (
                        <p>Nenhum veículo encontrado.</p>
                    ) : (
                        <div className="vehicles-grid">
                            {vehicles.map((vehicle) => (
                                <VehicleCard key={vehicle.id} vehicle={vehicle} />
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

export default VehiclesPage;
