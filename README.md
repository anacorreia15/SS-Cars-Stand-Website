# 🚗 Sistema Web Stand de Carros - Estudo de Segurança

Sistema web completo para gestão de stand de carros, desenvolvido como estudo de caso de segurança de software. Inclui duas versões: uma **vulnerável** (para demonstração) e uma **segura** (com correções).

## 🎯 Objetivo

Este projeto foi desenvolvido para demonstrar vulnerabilidades comuns em aplicações web e as respetivas correções:

- **Versão Vulnerável**: Contém vulnerabilidades intencionais para estudo
- **Versão Segura**: Implementa as correções seguindo boas práticas de segurança

⚠️ **ATENÇÃO**: A versão vulnerável NÃO deve ser usada em produção!

## 🛠 Tecnologias

### Backend
- **Python 3** com Flask
- **MySQL 8+** como base de dados
- **bcrypt** para hashing de passwords (versão segura)
- **PyJWT** para autenticação com tokens (versão segura)

### Frontend
- **React 18** com hooks
- **React Router** para navegação
- **Axios** para comunicação com API

## 📦 Instalação

### 1. Base de Dados

```bash
# Criar base de dados vulnerável
mysql -u root -p < database/schema.sql

# Criar base de dados segura
mysql -u root -p < database/schema_secure.sql
```

### 2. Backend Vulnerável

```bash
cd backend-vulnerable

# Criar ambiente virtual
python3 -m venv venv
source venv/bin/activate  # No Windows: venv\Scripts\activate

# Instalar dependências
pip install -r requirements.txt

# Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com as suas credenciais MySQL
```

### 3. Backend Seguro

```bash
cd backend-secure

# Criar ambiente virtual
python3 -m venv venv
source venv/bin/activate

# Instalar dependências
pip install -r requirements.txt

# Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com as suas credenciais MySQL

# Gerar secrets (opcional)
python -c "import os; print('SECRET_KEY=' + os.urandom(32).hex())"
python -c "import os; print('JWT_SECRET=' + os.urandom(32).hex())"
```

### 4. Frontend

```bash
cd frontend

# Instalar dependências
npm install
```

## ⚙️ Configuração

### Backend (.env)

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=root
DB_NAME=car_dealership  # ou car_dealership_secure

# Apenas para versão segura:
SECRET_KEY=gerar_com_os_urandom
JWT_SECRET=gerar_com_os_urandom
ALLOWED_ORIGINS=http://localhost:3000
```

### Frontend (src/services/api.js)

```javascript
// Alterar para usar backend vulnerável ou seguro
const USE_SECURE_BACKEND = false; // true para backend seguro
```

## 🚀 Execução

### Opção 1: Backend Vulnerável + Frontend

```bash
# Terminal 1 - Backend Vulnerável (porta 5000)
cd backend-vulnerable
source venv/bin/activate
python app.py

# Terminal 2 - Frontend (porta 3000)
cd frontend
npm start
```

Aceder a: http://localhost:3000

### Opção 2: Backend Seguro + Frontend

```bash
# Terminal 1 - Backend Seguro (porta 5001)
cd backend-secure
source venv/bin/activate
python app.py

# Terminal 2 - Frontend (porta 3000)
cd frontend
# Alterar USE_SECURE_BACKEND = true em src/services/api.js
npm start
```

Aceder a: http://localhost:3000

## 🔓 Vulnerabilidades Demonstradas

### 1. SQL Injection (Backend Vulnerável)

**Localização**: `backend-vulnerable/app.py`
- Endpoint `/api/login`
- Endpoint `/api/vehicles?search=`

**Demonstração**:
```
Login: admin' OR '1'='1
Password: <qualquer_coisa>

Pesquisa: %' UNION SELECT id, username, password_hash, role, email, created_at, NULL, NULL, NULL FROM users --
Lista utilizadores em vez de veículos (na versão vulnerável).
```

### 2. XSS - Cross-Site Scripting (Frontend)

**Localização**: `frontend/src/pages/VehicleDetailPage.js`
- Comentários renderizados sem sanitização

**Demonstração**:
```html
<img src=x onerror="alert('XSS')">
```

### 3. Autenticação Fraca (Backend Vulnerável)

**Problemas**:
- Passwords em texto simples na base de dados

```bash
curl http://localhost:5002/api/users
```

- Sessões em memória sem expiração

```bash
curl -X POST http://localhost:5002/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"joao","password":"user123"}'
```

**Guardar o token retornado:**
```json
{
  "success": true,
  "token": "311a30c8da92ac91fbbcde1fe1b5c7e5",
  "user": { ... }
}
```
Este token mantêm até que o servidor seja reiniciado.

- Tokens sem assinatura criptográfica

```bash
# Fazer login e obter token
TOKEN=$(curl -s -X POST http://localhost:5002/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"joao","password":"user123"}' \
  | sed -n 's/.*"token": "\([^"]*\)".*/\1/p')

echo "Token gerado: $TOKEN"
```
Os tokens são gerados usando **MD5 simples** do timestamp, sem qualquer assinatura criptográfica ou verificação de integridade.


### 4. Controlo de Acesso Deficiente

**Localização**: Endpoints `/api/admin/*` no backend vulnerável
- Qualquer utilizador autenticado pode criar/editar/apagar veículos
- Não verifica se o utilizador tem role ADMIN

**Demonstração - Escalação de Privilégios:**

```bash
# Passo 1: Login como USER normal (não ADMIN)
curl -X POST http://localhost:5002/api/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "joao",
    "password": "user123"
  }'

# TOKEN DO JOAO: 5b703a31c2c332dbcd479feb9c1eb8d3

# Passo 2: SUBSTITUIR O TOKEN NO REQUEST (AUTHORIZATION)
curl -X POST http://localhost:5002/api/admin/vehicles \
  -H "Authorization: 5b703a31c2c332dbcd479feb9c1eb8d3" \
  -H "Content-Type: application/json" \
  -d '{
    "brand": "Hacker",
    "model": "Unauthorized",
    "year": 2024,
    "price": 1
  }'
```

**Verificar:**
```bash
curl -s http://localhost:5002/api/vehicles | grep "Hacker"
```


### 5. Exposição de Dados Sensíveis

**Exemplos**:

#### 1. Endpoint `/api/users` - Expõe passwords

```bash
curl http://localhost:5002/api/users
```

**Resultado:** Retorna **todos os utilizadores** com campo `password_hash`


#### 2. Endpoint `/api/debug/sessions` - Expõe sessões ativas

```bash
curl http://localhost:5002/api/debug/sessions
```

**Resultado:** Retorna **todos os tokens válidos** de sessões ativas
<br />🚨 Atacante pode **roubar tokens** e fazer **session hijacking**!

#### 3. Endpoint `/api/debug/config` - Expõe configuração

```bash
curl http://localhost:5002/api/debug/config
```

**Resultado:** Expõe **credenciais da base de dados** e variáveis de ambiente
<br />🚨 Atacante pode **aceder diretamente à base de dados**!


### 6. CORS Permissivo

**Backend Vulnerável**: Permite todas as origens dos pedidos

## ✅ Correções Implementadas

### 1. Prevenção de SQL Injection

**Solução**: Prepared statements com parâmetros
```python
# ANTES (vulnerável):
query = f"SELECT * FROM users WHERE username = '{username}'"

# DEPOIS (seguro):
cursor.execute("SELECT * FROM users WHERE username = %s", (username,))
```

### 2. Prevenção de XSS

**Solução**: Sanitização de HTML
```javascript
// Escapar caracteres HTML
export const sanitizeHTML = (html) => {
  const div = document.createElement('div');
  div.textContent = html;
  return div.innerHTML;
};
```

### 3. Autenticação Segura

**Melhorias**:
- Passwords com hash bcrypt (salt automático)
- Tokens JWT com assinatura e expiração
- Validação de tokens em cada request

```python
# Hash de password
hashed = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())

# Verificação
bcrypt.checkpw(password.encode('utf-8'), stored_hash.encode('utf-8'))
```

### 4. Controlo de Acesso Robusto

**Solução**: Decorators para verificar role
```python
@require_admin  # Verifica se user.role == 'ADMIN'
def create_vehicle():
    # Apenas admins podem executar
```

### 5. Proteção de Dados Sensíveis

**Melhorias**:
- Endpoints não retornam password_hash
- Remoção de endpoints de debug
- Filtragem de campos sensíveis

### 6. CORS Restrito

**Configuração**:
```python
CORS(app, resources={
    r"/api/*": {
        "origins": ["http://localhost:3000"],
        "methods": ["GET", "POST", "PUT", "DELETE"]
    }
})
```

### 7. Logging de Segurança

**Implementação**:
- Registo de logins (sucesso e falha)
- Registo de tentativas de acesso não autorizado
- Registo de ações administrativas

## 🔑 Credenciais de Teste

### Versão Vulnerável
- **Admin**: `admin` / `admin123`
- **User**: `joao` / `user123`

### Versão Segura
- **Admin**: `admin` / `admin123`
- **User**: `joao` / `user123`

(As passwords são as mesmas, mas na versão segura estão com hash bcrypt)

## 📚 Funcionalidades

### Públicas
- ✅ Listagem de veículos
- ✅ Pesquisa de veículos
- ✅ Detalhes do veículo
- ✅ Comentários em veículos

### Autenticadas
- ✅ Login/Logout
- ✅ Perfil do utilizador

### Administrativas (apenas ADMIN)
- ✅ Criar veículos
- ✅ Editar veículos
- ✅ Apagar veículos
- ✅ Listar todos os veículos

## 🧪 Testes de Segurança

### Testar SQL Injection

#### 🧪 Teste Manual
1. Ir para login
2. Username: `admin' OR '1'='1`
3. Password: qualquer coisa
4. **Vulnerável**: Login com sucesso ✅
5. **Seguro**: Login falha ❌

#### 💻 Diferença de Código

**🔴 Versão Vulnerável** ([`backend-vulnerable/app.py`](backend-vulnerable/app.py#L38-L78)):
```python
# ❌ VULNERABILIDADE: SQL Injection - concatenação direta
query = f"SELECT * FROM users WHERE username = '{username}' AND password_hash = '{password}'"
cursor.execute(query)
```

**✅ Versão Segura** ([`backend-secure/app.py`](backend-secure/app.py#L139-L191)):
```python
# ✅ CORREÇÃO: Prepared statement para prevenir SQL Injection
cursor.execute("SELECT * FROM users WHERE username = %s", (username,))
user = cursor.fetchone()

# ✅ Verificar password com bcrypt
if bcrypt.checkpw(password.encode('utf-8'), user['password_hash'].encode('utf-8')):
    token = generate_token(user['id'], user['username'], user['role'])
```

**Correções aplicadas:**
- ✅ Prepared statements com parâmetros (`%s`)
- ✅ Bcrypt para hash de passwords
- ✅ JWT tokens com expiração

### Testar XSS

#### 🧪 Teste Manual
1. Ir para detalhes de um veículo
2. Adicionar comentário: `<img src=x onerror="alert('XSS')">`
3. **Vulnerável**: Alert aparece ✅
4. **Seguro**: Código é escapado e aparece como texto ❌

#### 💻 Diferença de Código

**🔴 Versão Vulnerável** ([`backend-vulnerable/app.py`](backend-vulnerable/app.py#L298-L319)):
```python
@app.route('/api/vehicles/<int:vehicle_id>/comments', methods=['POST'])
def add_comment(vehicle_id):
    data = request.json
    
    # ❌ VULNERABILIDADE: Não sanitiza o conteúdo
    comment = {
        'author': data.get('author', 'Anónimo'),
        'text': data.get('text', ''),  # Aceita qualquer HTML/JavaScript
        'created_at': datetime.now().isoformat()
    }
    vehicle_comments[vehicle_id].append(comment)
    return jsonify(comment), 201
```

**✅ Versão Segura** ([`backend-secure/app.py`](backend-secure/app.py#L443-L470)):
```python
def sanitize_html(text):
    """CORREÇÃO: Sanitiza HTML para prevenir XSS"""
    if not text:
        return ''
    return html.escape(text)  # ✅ Escapa caracteres HTML

@app.route('/api/vehicles/<int:vehicle_id>/comments', methods=['POST'])
def add_comment(vehicle_id):
    data = request.json
    
    # ✅ CORREÇÃO: Sanitiza todo o conteúdo
    author = sanitize_html(data.get('author', 'Anónimo'))
    text = sanitize_html(data.get('text', ''))
    
    # ✅ Validação adicional
    if len(text) > 1000:
        return jsonify({'error': 'Comentário muito longo'}), 400
    
    comment = {
        'author': author,
        'text': text,
        'created_at': datetime.now().isoformat()
    }
    vehicle_comments[vehicle_id].append(comment)
    return jsonify(comment), 201
```

**Correções aplicadas:**
- ✅ `html.escape()` para escapar caracteres HTML
- ✅ Validação de tamanho do comentário
- ✅ Sanitização de todos os campos de input

### Testar Controlo de Acesso

#### 🧪 Teste Manual
1. Login como user normal (`joao`)
2. Tentar aceder `/admin`
3. **Vulnerável**: Consegue criar/editar veículos ✅
4. **Seguro**: Acesso negado (403) ❌

#### 💻 Diferença de Código

**🔴 Versão Vulnerável** ([`backend-vulnerable/app.py`](backend-vulnerable/app.py#L145-L180)):
```python
@app.route('/api/admin/vehicles', methods=['POST'])
def create_vehicle():
    token = request.headers.get('Authorization', '').replace('Bearer ', '')
    
    # ❌ VULNERABILIDADE: Apenas verifica se está autenticado, não verifica role
    if token not in active_sessions:
        return jsonify({'error': 'Não autenticado'}), 401
    
    # ❌ Qualquer utilizador autenticado pode criar veículos!
    data = request.json
    # ... criar veículo ...
```

**✅ Versão Segura** ([`backend-secure/app.py`](backend-secure/app.py#L287-L329)):
```python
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
        
        # ✅ CORREÇÃO: Verifica se o utilizador é ADMIN
        if payload.get('role') != 'ADMIN':
            log_action(payload.get('user_id'), 'UNAUTHORIZED_ACCESS_ATTEMPT', 
                      f"Tentativa de acesso a recurso admin: {request.path}", 
                      request.remote_addr)
            return jsonify({'error': 'Acesso negado. Requer privilégios de administrador'}), 403
        
        request.user = payload
        return f(*args, **kwargs)
    return decorated_function

@app.route('/api/admin/vehicles', methods=['POST'])
@require_admin  # ✅ CORREÇÃO: Requer role ADMIN
def create_vehicle():
    data = request.json
    # ... criar veículo ...
```

**Correções aplicadas:**
- ✅ Decorator `@require_admin` que valida role
- ✅ Logging de tentativas de acesso não autorizado
- ✅ Mensagem de erro específica (403 Forbidden)

#### 🧪 Teste via cURL

```bash
# 1. Login como USER (joao)
TOKEN_USER=$(curl -s -X POST http://localhost:5001/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"joao","password":"user123"}' \
  | jq -r '.token')

echo "Token USER: $TOKEN_USER"

# 2. Tentar criar veículo
curl -X POST http://localhost:5001/api/admin/vehicles \
  -H "Authorization: Bearer $TOKEN_USER" \
  -H "Content-Type: application/json" \
  -d '{
    "brand": "Hacker",
    "model": "Unauthorized",
    "year": 2024,
    "price": 1
  }'

# Resultado esperado: {"error": "Acesso negado. Requer privilégios de administrador"}
```


### Testar Autenticação Fraca

#### 🧪 Teste: Passwords em Texto Simples vs Hash

**🔴 Vulnerável** - Passwords armazenadas em texto simples na BD:
```bash
# Ver passwords em texto simples
curl http://localhost:5002/api/users
# Resultado: password_hash contém "admin123", "user123" em texto simples
```

**✅ Seguro** - Passwords com bcrypt hash:
```bash
# Endpoint protegido, requer ADMIN
curl http://localhost:5001/api/admin/users

#### 💻 Diferença de Código - Passwords

**🔴 Versão Vulnerável**:
```python
# Na BD: password_hash armazena texto simples
# Exemplo: "admin123" em vez de hash bcrypt

# No login:
query = f"SELECT * FROM users WHERE username = '{username}' AND password_hash = '{password}'"
```

**✅ Versão Segura**:
```python
# Ao criar utilizador:
hashed = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())

# Ao verificar login:
if bcrypt.checkpw(password.encode('utf-8'), user['password_hash'].encode('utf-8')):
    token = generate_token(user['id'], user['username'], user['role'])
```

#### 🧪 Teste: JWT com Expiração

```bash
# Obter token seguro
TOKEN_SEC=$(curl -s -X POST http://localhost:5001/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"joao","password":"user123"}' \
  | jq -r '.token')

echo "Token seguro: $TOKEN_SEC"

# Esperar 5 minutos (tempo de expiração configurado)
sleep 300

# Tentar usar token expirado
curl -H "Authorization: Bearer $TOKEN_SEC" http://localhost:5001/api/profile
# Resultado: {"error": "Token inválido ou expirado"}
```

#### 💻 Diferença de Código - Tokens

**🔴 Versão Vulnerável**:
```python
# Tokens MD5 simples armazenados em memória
token = secrets.token_hex(16)  # Apenas 16 bytes aleatórios
active_sessions[token] = {
    'user_id': user['id'],
    'username': user['username'],
    'role': user['role']
}
# ❌ Sem expiração, válido até reiniciar servidor
```

**✅ Versão Segura**:
```python
def generate_token(user_id, username, role):
    """Gera JWT token seguro"""
    payload = {
        'user_id': user_id,
        'username': username,
        'role': role,
        'exp': datetime.utcnow() + timedelta(minutes=JWT_EXPIRATION_MINUTES),  # ✅ Expiração
        'iat': datetime.utcnow()
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)  # ✅ Assinado
```

**Correções aplicadas:**
- ✅ Bcrypt para hash de passwords (salt automático)
- ✅ JWT com assinatura criptográfica
- ✅ Tokens com expiração configurável (5 minutos para testes)


### Testar Exposição de Dados Sensíveis

#### 🧪 Teste: Endpoints de Debug

```bash
# 🔴 VULNERÁVEL - Expõe sessões ativas
curl http://localhost:5002/api/debug/sessions
# Resultado: Retorna TODOS os tokens válidos (session hijacking!)

# 🔴 VULNERÁVEL - Expõe configuração da BD
curl http://localhost:5002/api/debug/config
# Resultado: Expõe credenciais da BD e variáveis de ambiente

# ✅ SEGURO - Endpoints não devem existir (404)
curl http://localhost:5001/api/debug/sessions
curl http://localhost:5001/api/debug/config
# Resultado: 404 Not Found
```

#### 💻 Diferença de Código - Endpoints de Debug

**🔴 Versão Vulnerável** ([`backend-vulnerable/app.py`](backend-vulnerable/app.py#L325-L341)):
```python
@app.route('/api/debug/sessions', methods=['GET'])
def debug_sessions():
    """
    VULNERABILIDADE 6: Endpoint de debug em produção
    Expõe todas as sessões ativas
    """
    return jsonify(active_sessions)  # ❌ Expõe TODOS os tokens válidos!

@app.route('/api/debug/config', methods=['GET'])
def debug_config():
    """
    VULNERABILIDADE 7: Exposição de configuração
    """
    return jsonify({
        'database': DB_CONFIG,  # ❌ Expõe credenciais da BD!
        'environment': dict(os.environ)  # ❌ Expõe variáveis de ambiente!
    })
```

**✅ Versão Segura** ([`backend-secure/app.py`](backend-secure/app.py#L483-L488)):
```python
# ✅ CORREÇÃO: Removidos endpoints de debug que expõem informação sensível

# Apenas existe endpoint de health check (sem informação sensível)
@app.route('/api/health', methods=['GET'])
def health_check():
    """Endpoint de health check"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.utcnow().isoformat()
    })
```

#### 🧪 Teste: Exposição de Passwords

```bash
# 🔴 VULNERÁVEL - Endpoint público expõe passwords
curl http://localhost:5002/api/users
# Resultado: Retorna password_hash de TODOS os utilizadores

# ✅ SEGURO - Endpoint protegido e sem password_hash
curl http://localhost:5001/api/admin/users
# Resultado: 401 Unauthorized (requer token de ADMIN)
```

#### 💻 Diferença de Código - Endpoint de Utilizadores

**🔴 Versão Vulnerável** ([`backend-vulnerable/app.py`](backend-vulnerable/app.py#L245-L261)):
```python
@app.route('/api/users', methods=['GET'])
def get_users():
    """
    VULNERABILIDADE 4: Exposição de dados sensíveis
    Endpoint público que expõe informação de todos os utilizadores
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    # ❌ VULNERABILIDADE: Retorna password_hash e outros dados sensíveis
    cursor.execute("SELECT * FROM users")
    users = cursor.fetchall()
    
    cursor.close()
    conn.close()
    
    return jsonify(users)  # ❌ Endpoint PÚBLICO, sem autenticação!
```

**✅ Versão Segura** ([`backend-secure/app.py`](backend-secure/app.py#L415-L429)):
```python
@app.route('/api/admin/users', methods=['GET'])
@require_admin  # ✅ Apenas o ADMIN pode aceder
def get_users():
    """Lista utilizadores - apenas ADMIN"""
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    # ✅ CORREÇÃO: NÃO retorna password_hash
    cursor.execute("SELECT id, username, role, email, created_at FROM users")
    users = cursor.fetchall()
    
    cursor.close()
    conn.close()
    
    return jsonify(users)
```

**Correções aplicadas:**
- ✅ Endpoints de debug completamente removidos
- ✅ Endpoint `/api/users` movido para `/api/admin/users` e protegido com `@require_admin`
- ✅ Query filtra campos sensíveis (não retorna `password_hash`)
- ✅ Health check endpoint sem informação sensível






## 📖 Recursos Adicionais

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [SQL Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- [XSS Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)

