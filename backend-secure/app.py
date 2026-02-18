
from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
from mysql.connector import pooling
import os
from datetime import datetime, timedelta
import bcrypt
import jwt
from functools import wraps
import re
import html
from dotenv import load_dotenv


load_dotenv()

app = Flask(__name__)


CORS(app, resources={
    r"/api/*": {
        "origins": os.getenv('ALLOWED_ORIGINS', 'http://localhost:3000').split(','),
        "methods": ["GET", "POST", "PUT", "DELETE"],
        "allow_headers": ["Content-Type", "Authorization"]
    }
})


app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', os.urandom(32).hex())
JWT_SECRET = os.getenv('JWT_SECRET', os.urandom(32).hex())
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_MINUTES = 5  # Para testes rápidos de expiração (era 24 horas)


DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'user': os.getenv('DB_USER', 'root'),
    'password': os.getenv('DB_PASSWORD', ''),
    'database': os.getenv('DB_NAME', 'car_dealership'),
    'pool_name': 'mypool',
    'pool_size': 5
}

connection_pool = pooling.MySQLConnectionPool(**DB_CONFIG)

def get_db_connection():
    """Obtém conexão do pool"""
    return connection_pool.get_connection()

def log_action(user_id, action, details, ip_address):
    """CORREÇÃO: Logging seguro de ações"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO logs (user_id, action, details, ip_address) VALUES (%s, %s, %s, %s)",
            (user_id, action, details, ip_address)
        )
        conn.commit()
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Erro ao registar log: {e}")


def generate_token(user_id, username, role):
    """Gera JWT token seguro"""
    payload = {
        'user_id': user_id,
        'username': username,
        'role': role,
        'exp': datetime.utcnow() + timedelta(minutes=JWT_EXPIRATION_MINUTES),
        'iat': datetime.utcnow()
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_token(token):
    """Verifica e descodifica JWT token"""
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None

def require_auth(f):
    """Decorator para exigir autenticação"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        token = request.headers.get('Authorization', '').replace('Bearer ', '')
        
        if not token:
            return jsonify({'error': 'Token não fornecido'}), 401
        
        payload = verify_token(token)
        if not payload:
            return jsonify({'error': 'Token inválido ou expirado'}), 401
        
        request.user = payload
        return f(*args, **kwargs)
    
    return decorated_function

def require_admin(f):
    """Decorator para exigir role ADMIN"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        token = request.headers.get('Authorization', '').replace('Bearer ', '')
        
        if not token:
            return jsonify({'error': 'Token não fornecido'}), 401
        
        payload = verify_token(token)
        if not payload:
            return jsonify({'error': 'Token inválido ou expirado'}), 401
        

        if payload.get('role') != 'ADMIN':
            log_action(payload.get('user_id'), 'UNAUTHORIZED_ACCESS_ATTEMPT', 
                      f"Tentativa de acesso a recurso admin: {request.path}", 
                      request.remote_addr)
            return jsonify({'error': 'Acesso negado. Requer privilégios de administrador'}), 403
        
        request.user = payload
        return f(*args, **kwargs)
    
    return decorated_function

@app.route('/api/login', methods=['POST'])
def login():
    """
    CORREÇÃO: Login seguro com prepared statements e bcrypt
    """
    data = request.json
    username = data.get('username', '').strip()
    password = data.get('password', '')
    

    if not username or not password:
        return jsonify({'success': False, 'message': 'Username e password são obrigatórios'}), 400
    


    
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    

    cursor.execute("SELECT * FROM users WHERE username = %s", (username,))
    user = cursor.fetchone()
    
    cursor.close()
    conn.close()
    
    if user:

        if bcrypt.checkpw(password.encode('utf-8'), user['password_hash'].encode('utf-8')):

            token = generate_token(user['id'], user['username'], user['role'])
            
            log_action(user['id'], 'LOGIN_SUCCESS', f"Login de {username}", request.remote_addr)
            

            return jsonify({
                'success': True,
                'token': token,
                'user': {
                    'id': user['id'],
                    'username': user['username'],
                    'role': user['role'],
                    'email': user['email']

                }
            })
        else:
            log_action(user['id'], 'LOGIN_FAILED', f"Password incorreta para {username}", request.remote_addr)
    else:
        log_action(None, 'LOGIN_FAILED', f"Username não encontrado: {username}", request.remote_addr)
    

    return jsonify({'success': False, 'message': 'Credenciais inválidas'}), 401

@app.route('/api/logout', methods=['POST'])
@require_auth
def logout():
    """Logout do utilizador"""
    log_action(request.user['user_id'], 'LOGOUT', 'Logout realizado', request.remote_addr)
    return jsonify({'success': True})


def sanitize_html(text):
    """CORREÇÃO: Sanitiza HTML para prevenir XSS"""
    if not text:
        return ''

    return html.escape(text)

@app.route('/api/vehicles', methods=['GET'])
def get_vehicles():
    """
    CORREÇÃO: Pesquisa segura com prepared statements
    """
    search = request.args.get('search', '').strip()
    
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    if search:


        if len(search) > 100:
            return jsonify({'error': 'Termo de pesquisa muito longo'}), 400
        
        search_param = f"%{search}%"
        query = "SELECT * FROM vehicles WHERE brand LIKE %s OR model LIKE %s ORDER BY created_at DESC"
        cursor.execute(query, (search_param, search_param))
    else:
        cursor.execute("SELECT * FROM vehicles ORDER BY created_at DESC")
    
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


def validate_vehicle_data(data):
    """Valida dados do veículo"""
    errors = []
    
    if not data.get('brand') or len(data['brand']) > 50:
        errors.append('Marca inválida')
    
    if not data.get('model') or len(data['model']) > 50:
        errors.append('Modelo inválido')
    
    year = data.get('year')
    if not year or not isinstance(year, int) or year < 1900 or year > datetime.now().year + 1:
        errors.append('Ano inválido')
    
    price = data.get('price')
    if not price or not isinstance(price, (int, float)) or price < 0:
        errors.append('Preço inválido')
    
    return errors

@app.route('/api/admin/vehicles', methods=['POST'])
@require_admin
def create_vehicle():
    """Criar novo veículo - apenas ADMIN"""
    data = request.json
    

    errors = validate_vehicle_data(data)
    if errors:
        return jsonify({'error': 'Dados inválidos', 'details': errors}), 400
    
    conn = get_db_connection()
    cursor = conn.cursor()
    

    query = """
        INSERT INTO vehicles (brand, model, year, price, description, image_url)
        VALUES (%s, %s, %s, %s, %s, %s)
    """
    

    description = sanitize_html(data.get('description', ''))
    
    cursor.execute(query, (
        data['brand'],
        data['model'],
        data['year'],
        data['price'],
        description,
        data.get('image_url', '')
    ))
    
    conn.commit()
    vehicle_id = cursor.lastrowid
    
    cursor.close()
    conn.close()
    
    log_action(request.user['user_id'], 'CREATE_VEHICLE', 
              f"Criado veículo: {data['brand']} {data['model']}", 
              request.remote_addr)
    
    return jsonify({'success': True, 'id': vehicle_id}), 201

@app.route('/api/admin/vehicles/<int:vehicle_id>', methods=['PUT'])
@require_admin
def update_vehicle(vehicle_id):
    """Atualizar veículo - apenas ADMIN"""
    data = request.json
    
    errors = validate_vehicle_data(data)
    if errors:
        return jsonify({'error': 'Dados inválidos', 'details': errors}), 400
    
    conn = get_db_connection()
    cursor = conn.cursor()
    

    query = """
        UPDATE vehicles 
        SET brand = %s, model = %s, year = %s, price = %s, 
            description = %s, image_url = %s, updated_at = NOW()
        WHERE id = %s
    """
    
    description = sanitize_html(data.get('description', ''))
    
    cursor.execute(query, (
        data['brand'],
        data['model'],
        data['year'],
        data['price'],
        description,
        data.get('image_url', ''),
        vehicle_id
    ))
    
    conn.commit()
    cursor.close()
    conn.close()
    
    log_action(request.user['user_id'], 'UPDATE_VEHICLE', 
              f"Atualizado veículo ID {vehicle_id}", 
              request.remote_addr)
    
    return jsonify({'success': True})

@app.route('/api/admin/vehicles/<int:vehicle_id>', methods=['DELETE'])
@require_admin
def delete_vehicle(vehicle_id):
    """Apagar veículo - apenas ADMIN"""
    conn = get_db_connection()
    cursor = conn.cursor()
    

    cursor.execute("DELETE FROM vehicles WHERE id = %s", (vehicle_id,))
    conn.commit()
    
    cursor.close()
    conn.close()
    
    log_action(request.user['user_id'], 'DELETE_VEHICLE', 
              f"Apagado veículo ID {vehicle_id}", 
              request.remote_addr)
    
    return jsonify({'success': True})


@app.route('/api/users/profile', methods=['GET'])
@require_auth
def get_profile():
    """Obtém perfil do utilizador autenticado"""
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    cursor.execute("SELECT id, username, role, email, created_at FROM users WHERE id = %s", 
                  (request.user['user_id'],))
    user = cursor.fetchone()
    
    cursor.close()
    conn.close()
    

    return jsonify(user)

@app.route('/api/admin/users', methods=['GET'])
@require_admin
def get_users():
    """Lista utilizadores - apenas ADMIN"""
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    

    cursor.execute("SELECT id, username, role, email, created_at FROM users")
    users = cursor.fetchall()
    
    cursor.close()
    conn.close()
    
    return jsonify(users)


vehicle_comments = {}

@app.route('/api/vehicles/<int:vehicle_id>/comments', methods=['GET'])
def get_comments(vehicle_id):
    """Obtém comentários de um veículo"""
    comments = vehicle_comments.get(vehicle_id, [])
    return jsonify(comments)

@app.route('/api/vehicles/<int:vehicle_id>/comments', methods=['POST'])
def add_comment(vehicle_id):
    """
    CORREÇÃO: Sanitiza conteúdo para prevenir XSS
    """
    data = request.json
    
    if vehicle_id not in vehicle_comments:
        vehicle_comments[vehicle_id] = []
    

    author = sanitize_html(data.get('author', 'Anónimo'))
    text = sanitize_html(data.get('text', ''))

    if len(text) > 1000:
        return jsonify({'error': 'Comentário muito longo'}), 400
    
    comment = {
        'id': len(vehicle_comments[vehicle_id]) + 1,
        'author': author,
        'text': text,
        'created_at': datetime.now().isoformat()
    }
    
    vehicle_comments[vehicle_id].append(comment)
    
    return jsonify(comment), 201


@app.route('/api/health', methods=['GET'])
def health_check():
    """Endpoint de health check"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat()
    })




@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Recurso não encontrado'}), 404

@app.errorhandler(500)
def internal_error(error):

    return jsonify({'error': 'Erro interno do servidor'}), 500


if __name__ == '__main__':
    print("=" * 50)
    print("BACKEND SEGURO - VERSÃO CORRIGIDA")
    print("Implementa boas práticas de segurança")
    print("=" * 50)
    

    debug_mode = os.getenv('FLASK_ENV') == 'development'
    app.run(debug=debug_mode, host='0.0.0.0', port=5001)
