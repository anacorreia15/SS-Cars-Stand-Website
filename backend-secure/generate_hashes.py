"""
Script para gerar passwords com hash bcrypt
para popular a base de dados na versão segura
"""

import bcrypt

def hash_password(password):
    """Gera hash bcrypt de uma password"""
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
    return hashed.decode('utf-8')

if __name__ == '__main__':
    print("=" * 50)
    print("GERADOR DE PASSWORD HASHES (bcrypt)")
    print("=" * 50)
    
    passwords = {
        'admin123': 'Password do admin',
        'user123': 'Password dos utilizadores normais'
    }
    
    print("\nUse estes hashes no schema_secure.sql:\n")
    
    for password, description in passwords.items():
        hashed = hash_password(password)
        print(f"{description}:")
        print(f"Password: {password}")
        print(f"Hash: {hashed}")
        print()
