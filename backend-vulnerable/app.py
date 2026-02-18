
from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
import os
from datetime import datetime
import secrets

app = Flask(__name__)
CORS(app)

# Configuração da base de dados
DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'user': os.getenv('DB_USER', 'root'),
    'password': os.getenv('DB_PASSWORD', 'root'),
    'database': os.getenv('DB_NAME', 'car_dealership')
}



active_sessions = {}

def get_db_connection():
    """Cria conexão com a base de dados"""
    return mysql.connector.connect(**DB_CONFIG)


@app.route('/api/login', methods=['POST'])
def login():
    """
    VULNERABILIDADE 1: SQL INJECTION
    A query é construída por concatenação de strings
    """
    data = request.json
    username = data.get('username', '')
    password = data.get('password', '')
    
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    

    query = f"SELECT * FROM users WHERE username = '{username}' AND password_hash = '{password}'"

    
    cursor.execute(query)
    user = cursor.fetchone()
    
    cursor.close()
    conn.close()
    
    if user:

        token = secrets.token_hex(16)
        active_sessions[token] = {
            'user_id': user['id'],
            'username': user['username'],
            'role': user['role']
        }
        


        return jsonify({
            'success': True,
            'token': token,
            'user': user  # Retorna TUDO, incluindo password_hash
        })
    else:
        return jsonify({'success': False, 'message': 'Credenciais inválidas'}), 401

@app.route('/api/logout', methods=['POST'])
def logout():
    """Logout do utilizador"""
    token = request.headers.get('Authorization', '').replace('Bearer ', '')
    if token in active_sessions:
        del active_sessions[token]
    return jsonify({'success': True})


@app.route('/api/vehicles', methods=['GET'])
def get_vehicles():
    """
    Lista todos os veículos
    VULNERABILIDADE 2: SQL INJECTION na pesquisa
    """
    search = request.args.get('search', '')
    
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    if search:

        query = f"SELECT * FROM vehicles WHERE brand LIKE '%{search}%' OR model LIKE '%{search}%' ORDER BY created_at DESC"

    else:
        query = "SELECT * FROM vehicles ORDER BY created_at DESC"
    
    cursor.execute(query)
    vehicles = cursor.fetchall()
    
    cursor.close()
    conn.close()
    
    return jsonify(vehicles)

@app.route('/api/vehicles/<int:vehicle_id>', methods=['GET'])
def get_vehicle(vehicle_id):
    """Obtém detalhes de um veículo específico"""
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    cursor.execute("SELECT * FROM vehicles WHERE id = %s", (vehicle_id,))
    vehicle = cursor.fetchone()
    
    if vehicle:

        cursor.execute("SELECT * FROM vehicle_images WHERE vehicle_id = %s", (vehicle_id,))
        images = cursor.fetchall()
        vehicle['additional_images'] = images
    
    cursor.close()
    conn.close()
    
    if vehicle:
        return jsonify(vehicle)
    else:
        return jsonify({'error': 'Veículo não encontrado'}), 404


@app.route('/api/admin/vehicles', methods=['POST'])
def create_vehicle():
    """
    VULNERABILIDADE 3: Controlo de acesso deficiente
    Não verifica se o utilizador é ADMIN
    """
    token = request.headers.get('Authorization', '').replace('Bearer ', '')
    

    if token not in active_sessions:
        return jsonify({'error': 'Não autenticado'}), 401
    
    data = request.json
    conn = get_db_connection()
    cursor = conn.cursor()
    
    query = """
        INSERT INTO vehicles (brand, model, year, price, description, image_url)
        VALUES (%s, %s, %s, %s, %s, %s)
    """
    cursor.execute(query, (
        data['brand'],
        data['model'],
        data['year'],
        data['price'],
        data.get('description', ''),
        data.get('image_url', '')
    ))
    
    conn.commit()
    vehicle_id = cursor.lastrowid
    
    cursor.close()
    conn.close()
    
    return jsonify({'success': True, 'id': vehicle_id}), 201

@app.route('/api/admin/vehicles/<int:vehicle_id>', methods=['PUT'])
def update_vehicle(vehicle_id):
    """
    VULNERABILIDADE 3: Controlo de acesso deficiente
    Não verifica se o utilizador é ADMIN
    """
    token = request.headers.get('Authorization', '').replace('Bearer ', '')
    
    if token not in active_sessions:
        return jsonify({'error': 'Não autenticado'}), 401
    
    data = request.json
    conn = get_db_connection()
    cursor = conn.cursor()
    
    query = """
        UPDATE vehicles 
        SET brand = %s, model = %s, year = %s, price = %s, 
            description = %s, image_url = %s, updated_at = NOW()
        WHERE id = %s
    """
    cursor.execute(query, (
        data['brand'],
        data['model'],
        data['year'],
        data['price'],
        data.get('description', ''),
        data.get('image_url', ''),
        vehicle_id
    ))
    
    conn.commit()
    cursor.close()
    conn.close()
    
    return jsonify({'success': True})

@app.route('/api/admin/vehicles/<int:vehicle_id>', methods=['DELETE'])
def delete_vehicle(vehicle_id):
    """
    VULNERABILIDADE 3: Controlo de acesso deficiente
    Qualquer utilizador autenticado pode apagar veículos
    """
    token = request.headers.get('Authorization', '').replace('Bearer ', '')
    
    if token not in active_sessions:
        return jsonify({'error': 'Não autenticado'}), 401
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("DELETE FROM vehicles WHERE id = %s", (vehicle_id,))
    conn.commit()
    
    cursor.close()
    conn.close()
    
    return jsonify({'success': True})


@app.route('/api/users', methods=['GET'])
def get_users():
    """
    VULNERABILIDADE 4: Exposição de dados sensíveis
    Endpoint público que expõe informação de todos os utilizadores
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    

    cursor.execute("SELECT * FROM users")
    users = cursor.fetchall()
    
    cursor.close()
    conn.close()
    
    return jsonify(users)

@app.route('/api/users/profile', methods=['GET'])
def get_profile():
    """Obtém perfil do utilizador autenticado"""
    token = request.headers.get('Authorization', '').replace('Bearer ', '')
    
    if token not in active_sessions:
        return jsonify({'error': 'Não autenticado'}), 401
    
    session = active_sessions[token]
    
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    cursor.execute("SELECT * FROM users WHERE id = %s", (session['user_id'],))
    user = cursor.fetchone()
    
    cursor.close()
    conn.close()
    

    return jsonify(user)



vehicle_comments = {}

@app.route('/api/vehicles/<int:vehicle_id>/comments', methods=['GET'])
def get_comments(vehicle_id):
    """Obtém comentários de um veículo"""
    comments = vehicle_comments.get(vehicle_id, [])
    return jsonify(comments)

@app.route('/api/vehicles/<int:vehicle_id>/comments', methods=['POST'])
def add_comment(vehicle_id):
    """
    VULNERABILIDADE 5: XSS (Cross-Site Scripting)
    Aceita e armazena conteúdo HTML sem sanitização
    """
    data = request.json
    
    if vehicle_id not in vehicle_comments:
        vehicle_comments[vehicle_id] = []
    

    comment = {
        'id': len(vehicle_comments[vehicle_id]) + 1,
        'author': data.get('author', 'Anónimo'),
        'text': data.get('text', ''),  # Aceita qualquer HTML/JavaScript
        'created_at': datetime.now().isoformat()
    }
    
    vehicle_comments[vehicle_id].append(comment)
    
    return jsonify(comment), 201


@app.route('/api/debug/sessions', methods=['GET'])
def debug_sessions():
    """
    VULNERABILIDADE 6: Endpoint de debug em produção
    Expõe todas as sessões ativas
    """
    return jsonify(active_sessions)

@app.route('/api/debug/config', methods=['GET'])
def debug_config():
    """
    VULNERABILIDADE 7: Exposição de configuração
    """
    return jsonify({
        'database': DB_CONFIG,
        'environment': dict(os.environ)
    })


if __name__ == '__main__':
    print("=" * 50)
    print("BACKEND VULNERÁVEL - APENAS PARA ESTUDO")
    print("ATENÇÃO: Contém vulnerabilidades intencionais!")
    print("=" * 50)
    app.run(debug=True, host='0.0.0.0', port=5002)
