-- ========================================
-- SCRIPT DE CRIAÇÃO DA BASE DE DADOS - VERSÃO SEGURA
-- Sistema de Stand de Carros
-- ========================================
-- DIFERENÇAS: Passwords com hash bcrypt

-- Criar base de dados
DROP DATABASE IF EXISTS car_dealership_secure;

CREATE DATABASE car_dealership_secure CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE car_dealership_secure;

-- ========================================
-- TABELA: users
-- Armazena informação dos utilizadores
-- ========================================
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('ADMIN', 'USER') NOT NULL DEFAULT 'USER',
    email VARCHAR(100),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_role (role)
) ENGINE = InnoDB;

-- ========================================
-- TABELA: vehicles
-- Armazena informação dos veículos
-- ========================================
CREATE TABLE vehicles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    brand VARCHAR(50) NOT NULL,
    model VARCHAR(50) NOT NULL,
    year INT NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    description TEXT,
    image_url VARCHAR(255),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_brand (brand),
    INDEX idx_year (year),
    INDEX idx_price (price)
) ENGINE = InnoDB;

-- ========================================
-- TABELA: vehicle_images
-- Suporta múltiplas imagens por veículo
-- ========================================
CREATE TABLE vehicle_images (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id INT NOT NULL,
    image_url VARCHAR(255) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles (id) ON DELETE CASCADE,
    INDEX idx_vehicle_id (vehicle_id)
) ENGINE = InnoDB;

-- ========================================
-- TABELA: logs
-- Registo de ações para análise de segurança
-- ========================================
CREATE TABLE logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    action VARCHAR(100) NOT NULL,
    details TEXT,
    ip_address VARCHAR(45),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    INDEX idx_user_id (user_id),
    INDEX idx_action (action),
    INDEX idx_created_at (created_at)
) ENGINE = InnoDB;

-- ========================================
-- DADOS DE TESTE - VERSÃO SEGURA
-- ========================================

-- NOTA: Passwords com hash bcrypt
-- Para gerar novos hashes, execute: python generate_hashes.py

-- Utilizador Admin (password: admin123)
-- Hash gerado com bcrypt
INSERT INTO
    users (
        username,
        password_hash,
        role,
        email
    )
VALUES (
        'admin',
        '$2b$12$uAtCYNa8bzgpUCbUYAXo4.qjxDYaxWm2M.ik8ihUcSKoyMQvSmhs2',
        'ADMIN',
        'admin@carstand.pt'
    );

-- Utilizadores Normais (password: user123)
INSERT INTO
    users (
        username,
        password_hash,
        role,
        email
    )
VALUES (
        'joao',
        '$2b$12$cYQjmAxNXVPUCiqvwriDf.FxacOJiYVo1J6VIuTBhfccelz6NP6FC',
        'USER',
        'joao@email.pt'
    ),
    (
        'maria',
        '$2b$12$cYQjmAxNXVPUCiqvwriDf.FxacOJiYVo1J6VIuTBhfccelz6NP6FC',
        'USER',
        'maria@email.pt'
    );

-- Inserir veículos de teste (mesmos dados)
INSERT INTO
    vehicles (
        brand,
        model,
        year,
        price,
        description,
        image_url
    )
VALUES (
        'BMW',
        '320d',
        2020,
        35000.00,
        'BMW Série 3 em excelente estado, full extras, apenas 45.000 km',
        'https://images.unsplash.com/photo-1555215695-3004980ad54e'
    ),
    (
        'Mercedes-Benz',
        'Classe A 180',
        2021,
        32000.00,
        'Mercedes Classe A como novo, garantia de fábrica, pack AMG',
        'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8'
    ),
    (
        'Audi',
        'A4 Avant',
        2019,
        28000.00,
        'Audi A4 Avant, motor 2.0 TDI, interior em pele, GPS',
        'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6'
    ),
    (
        'Volkswagen',
        'Golf GTI',
        2022,
        38000.00,
        'Golf GTI 8ª geração, pack performance, 245cv',
        'https://images.unsplash.com/photo-1622353219448-46a009f0d44f'
    ),
    (
        'Tesla',
        'Model 3',
        2023,
        45000.00,
        'Tesla Model 3 Long Range, autopilot, carregamento rápido',
        'https://images.unsplash.com/photo-1560958089-b8a1929cea89'
    ),
    (
        'Porsche',
        '911 Carrera',
        2020,
        95000.00,
        'Porsche 911 Carrera, impecável, livro de revisões completo',
        'https://images.unsplash.com/photo-1503376780353-7e6692767b70'
    ),
    (
        'Ford',
        'Mustang',
        2021,
        52000.00,
        'Ford Mustang GT 5.0 V8, 450cv, escape desportivo',
        'https://images.unsplash.com/photo-1584345604476-8ec5f5e8e8d0'
    ),
    (
        'Renault',
        'Clio',
        2022,
        18000.00,
        'Renault Clio 1.0 TCe, económico, ideal para cidade',
        'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7'
    ),
    (
        'Peugeot',
        '3008 GT',
        2021,
        33000.00,
        'Peugeot 3008 GT Line, i-Cockpit, teto panorâmico',
        'https://images.unsplash.com/photo-1581540222194-0def2dda95b8'
    ),
    (
        'Toyota',
        'Corolla Hybrid',
        2023,
        29000.00,
        'Toyota Corolla Hybrid, consumos reduzidos, garantia 5 anos',
        'https://images.unsplash.com/photo-1623869675781-80aa31bfa4e2'
    );

-- Inserir imagens adicionais para alguns veículos
INSERT INTO
    vehicle_images (vehicle_id, image_url)
VALUES (
        1,
        'https://images.unsplash.com/photo-1617531653332-bd46c24f2068'
    ),
    (
        1,
        'https://images.unsplash.com/photo-1617531653520-bd788c6823f5'
    ),
    (
        5,
        'https://images.unsplash.com/photo-1617788138017-80ad40651399'
    ),
    (
        5,
        'https://images.unsplash.com/photo-1617788138016-9a8dd7d7c4b5'
    );

-- ========================================
-- VERIFICAÇÃO
-- ========================================
SELECT 'Secure database created successfully!' AS status;

SELECT COUNT(*) AS total_users FROM users;

SELECT COUNT(*) AS total_vehicles FROM vehicles;