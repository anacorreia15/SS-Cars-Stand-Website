/**
 * Componente de Card de Veículo
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { formatPrice } from '../utils/helpers';

function VehicleCard({ vehicle }) {
    const navigate = useNavigate();

    const handleClick = () => {
        navigate(`/vehicles/${vehicle.id}`);
    };

    return (
        <div className="vehicle-card" onClick={handleClick}>
            <img
                src={vehicle.image_url || 'https://via.placeholder.com/300x200?text=Sem+Imagem'}
                alt={`${vehicle.brand} ${vehicle.model}`}
            />
            <div className="vehicle-card-content">
                <h3>{vehicle.brand} {vehicle.model}</h3>
                <div className="price">{formatPrice(vehicle.price)}</div>
                <div className="details">
                    Ano: {vehicle.year}
                </div>
            </div>
        </div>
    );
}

export default VehicleCard;
