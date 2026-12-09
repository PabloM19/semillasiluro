"""Sirve el rediseño y el portal de demostración en una dirección local."""
import argparse
from contextlib import contextmanager
from datetime import datetime, timezone
from functools import partial
from getpass import getpass
import hashlib
import hmac
from http.cookies import CookieError, SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import secrets
import sqlite3
import time
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent
DIST = ROOT / 'dist'
COOKIE = 'iluro_portal'
SESSION_TTL = 3600
DEMO_EMAIL = 'compras@ejemplo.test'
DEMO_PASSWORD = 'iluro-demo'
EMAIL = re.compile(r'[^\s@]+@[^\s@]+\.[^\s@]+')
ORDER_KEY = re.compile(r'[a-zA-Z0-9_-]{16,80}')


class Problem(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def json_file(path):
    return json.loads(path.read_text(encoding='utf-8'))


def digest(password, salt):
    return hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, 600_000)


def load_offers():
    source = (DIST / 'assets/catalogo-datos.js').read_text(encoding='utf-8')
    data = json.loads(source.removeprefix('window.catalogoIluro = ').strip().removesuffix(';'))
    products = {item['id']: item for item in data['items']}
    families = {family['id']: family['name'] for family in json_file(ROOT / 'contenido.json')['families']}
    offers = {}
    for entry in json_file(ROOT / 'oferta-demo.json'):
        product = products[entry['id']]
        if entry['family'] not in product['families'] or entry['id'] in offers:
            raise ValueError(f'Familia incorrecta o referencia repetida: {entry["id"]}')
        code = re.search(r'CÓDIGO ARTÍCULO:\s*([\w-]+)', product['short'], re.IGNORECASE)
        offers[entry['id']] = {
            'id': entry['id'], 'family': families[entry['family']],
            'name': product['name'], 'group': entry.get('group', product['name']),
            'sku': product['sku'] or (code[1] if code else ''),
            'image': product['images'][0][0] if product['images'] else '',
            'format': entry['format'], 'price': entry['price'], 'stock': entry['stock'],
        }
    return offers


@contextmanager
def database(path):
    connection = sqlite3.connect(path)
    connection.row_factory = sqlite3.Row
    connection.execute('PRAGMA foreign_keys=ON')
    try:
        with connection:
            yield connection
    finally:
        connection.close()


def initialize(path, offers):
    path.parent.mkdir(parents=True, exist_ok=True)
    with database(path) as db:
        db.execute('PRAGMA journal_mode=WAL')
        db.executescript("""
            CREATE TABLE IF NOT EXISTS accounts (
                id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, company TEXT NOT NULL,
                salt BLOB NOT NULL, digest BLOB NOT NULL
            );
            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY, account INTEGER NOT NULL REFERENCES accounts(id),
                expires INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS inventory (
                product INTEGER PRIMARY KEY, stock INTEGER NOT NULL CHECK (stock >= 0)
            );
            CREATE TABLE IF NOT EXISTS orders (
                ref TEXT PRIMARY KEY, account INTEGER NOT NULL REFERENCES accounts(id),
                request_key TEXT NOT NULL, order_data TEXT NOT NULL, UNIQUE(account, request_key)
            );
        """)
        if not db.execute('SELECT 1 FROM accounts WHERE email=?', (DEMO_EMAIL,)).fetchone():
            add_account(db, DEMO_EMAIL, 'Garden de demostración', DEMO_PASSWORD)
        db.executemany('INSERT OR IGNORE INTO inventory VALUES (?, ?)',
                       ((item['id'], item['stock']) for item in offers.values()))


def add_account(db, email, company, password):
    salt = secrets.token_bytes(16)
    db.execute('INSERT INTO accounts(email,company,salt,digest) VALUES (?,?,?,?)',
               (email, company, salt, digest(password, salt)))


def token_hash(token):
    return hashlib.sha256(token.encode('utf-8')).hexdigest()


def cookie(token='', lifetime=0):
    return f'{COOKIE}={token}; Path=/; HttpOnly; SameSite=Strict; Max-Age={lifetime}'


def session_token(headers):
    try:
        entry = SimpleCookie(headers.get('Cookie', '')).get(COOKIE)
    except CookieError:
        return ''
    return entry.value if entry else ''


def current_account(db, token):
    if not token:
        return None
    return db.execute("""
        SELECT accounts.id, email, company FROM accounts
        JOIN sessions ON accounts.id=sessions.account
        WHERE sessions.token=? AND sessions.expires>?
    """, (token_hash(token), int(time.time()))).fetchone()


def read_order(payload):
    rows = payload.get('items')
    key = payload.get('key')
    delivery = payload.get('delivery')
    postal = payload.get('postal', '')
    note = payload.get('note', '')
    if not isinstance(key, str) or not ORDER_KEY.fullmatch(key):
        raise Problem(400, 'Vuelve a revisar el pedido antes de registrarlo.')
    if not isinstance(rows, list) or not 1 <= len(rows) <= 50:
        raise Problem(400, 'Añade entre 1 y 50 referencias.')
    if delivery not in ('pickup', 'shipping') or not isinstance(postal, str) or not isinstance(note, str):
        raise Problem(400, 'Revisa la entrega y las observaciones.')
    if delivery == 'shipping' and not re.fullmatch(r'[0-9]{5}', postal.strip()):
        raise Problem(400, 'Introduce un código postal de cinco cifras.')
    if len(note.strip()) > 300:
        raise Problem(400, 'Usa hasta 300 caracteres en las observaciones.')
    items = {}
    for row in rows:
        if not isinstance(row, dict):
            raise Problem(400, 'Revisa las cantidades del pedido.')
        product, quantity = row.get('id'), row.get('quantity')
        if type(product) is not int or type(quantity) is not int or not 1 <= quantity <= 99 or product in items:
            raise Problem(400, 'Revisa las cantidades del pedido.')
        items[product] = quantity
    return items, key, delivery, postal.strip() if delivery == 'shipping' else '', note.strip()


def record_order(db, account, offers, payload):
    items, key, delivery, postal, note = read_order(payload)
    db.execute('BEGIN IMMEDIATE')
    previous = db.execute('SELECT order_data FROM orders WHERE account=? AND request_key=?',
                          (account, key)).fetchone()
    if previous:
        return json.loads(previous['order_data']), False
    lines = []
    for product, quantity in items.items():
        offer = offers.get(product)
        if not offer:
            raise Problem(400, 'Una referencia ya no está en la oferta.')
        updated = db.execute('UPDATE inventory SET stock=stock-? WHERE product=? AND stock>=?',
                             (quantity, product, quantity))
        if not updated.rowcount:
            raise Problem(409, f'No hay suficientes formatos disponibles de {offer["name"]}. Revisa la cantidad.')
        lines.append({key: offer[key] for key in ('id', 'name', 'sku', 'format', 'price')} | {'quantity': quantity})
    order = {
        'ref': 'IL-' + secrets.token_hex(5).upper(),
        'placed': datetime.now(timezone.utc).isoformat(),
        'delivery': delivery, 'postal': postal, 'note': note, 'items': lines,
        'subtotal': sum(row['price'] * row['quantity'] for row in lines),
    }
    db.execute('INSERT INTO orders VALUES (?,?,?,?)',
               (order['ref'], account, key, json.dumps(order, ensure_ascii=False)))
    return order, True


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, db_path, offers, **kwargs):
        self.db_path = db_path
        self.offers = offers
        super().__init__(*args, directory=str(DIST), **kwargs)

    def end_headers(self):
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'same-origin')
        self.send_header('Content-Security-Policy', "object-src 'none'; base-uri 'self'; frame-ancestors 'none'")
        if self.route in ('/portal', '/portal.html', '/acceso.html') or self.route.startswith('/api/'):
            self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    @property
    def route(self):
        return unquote(urlsplit(self.path).path)

    def list_directory(self, path):
        self.send_error(404)
        return None

    def send_json(self, status, data, set_cookie=None):
        body = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        if set_cookie is not None:
            self.send_header('Set-Cookie', set_cookie)
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(body)

    def read_json(self):
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 16_384 or self.headers.get_content_type() != 'application/json':
                raise ValueError
            result = json.loads(self.rfile.read(length))
            if not isinstance(result, dict):
                raise ValueError
            return result
        except (ValueError, RecursionError):
            raise Problem(400, 'El formato de la solicitud no es válido.') from None

    def check_origin(self, post=False):
        host = self.headers.get('Host')
        allowed = {f'127.0.0.1:{self.server.server_port}', f'localhost:{self.server.server_port}'}
        origin = self.headers.get('Origin')
        if host not in allowed or (post and origin is not None and origin != f'http://{host}'):
            raise Problem(403, 'Origen no permitido.')

    def do_GET(self):
        self.read()

    def do_HEAD(self):
        self.read()

    def read(self):
        try:
            self.check_origin()
            route = self.route
            # Comprueba la ruta normalizada igual que SimpleHTTPRequestHandler.
            is_portal = route == '/portal' or Path(self.translate_path(self.path)).resolve() == DIST / 'portal.html'
            if route.startswith('/api/') or is_portal:
                with database(self.db_path) as db:
                    account = current_account(db, session_token(self.headers))
                    if is_portal:
                        if not account:
                            self.send_response(303)
                            self.send_header('Location', '/acceso.html')
                            self.end_headers()
                            return
                        self.path = '/portal.html'
                    else:
                        return self.get_api(db, account)
            if self.command == 'HEAD':
                super().do_HEAD()
            else:
                super().do_GET()
        except Problem as error:
            self.send_json(error.status, {'error': str(error)})

    def get_api(self, db, account):
        route = self.route
        if route == '/api/portal/session':
            return self.send_json(200, {'account': dict(account) if account else None})
        if not account:
            raise Problem(401, 'Inicia sesión con una cuenta autorizada.')
        if route == '/api/portal/offers':
            stock = dict(db.execute('SELECT product, stock FROM inventory').fetchall())
            return self.send_json(200, {'offers': [offer | {'stock': stock[pid]} for pid, offer in self.offers.items()]})
        if route == '/api/portal/orders':
            rows = db.execute('SELECT order_data, request_key FROM orders WHERE account=? ORDER BY rowid DESC', (account['id'],))
            return self.send_json(200, {'orders': [json.loads(row[0]) | {'requestKey': row[1]} for row in rows]})
        raise Problem(404, 'Recurso desconocido.')

    def do_POST(self):
        try:
            self.check_origin(post=True)
            data = self.read_json()
            token = session_token(self.headers)
            route = self.route
            with database(self.db_path) as db:
                if route == '/api/portal/login':
                    return self.login(db, token, data)
                if route == '/api/portal/logout':
                    db.execute('DELETE FROM sessions WHERE token=?', (token_hash(token),))
                    db.commit()
                    return self.send_json(200, {}, cookie())
                account = current_account(db, token)
                if not account:
                    raise Problem(401, 'Inicia sesión con una cuenta autorizada.')
                if route != '/api/portal/orders':
                    raise Problem(404, 'Recurso desconocido.')
                order, created = record_order(db, account['id'], self.offers, data)
                stock = dict(db.execute('SELECT product, stock FROM inventory').fetchall())
                db.commit()
            self.send_json(201 if created else 200, {'order': order, 'stock': stock})
        except Problem as error:
            self.send_json(error.status, {'error': str(error)})

    def login(self, db, old, data):
        email, password = data.get('email'), data.get('password')
        account = None
        if isinstance(email, str) and isinstance(password, str) and len(email) <= 200 and len(password) <= 200:
            account = db.execute('SELECT * FROM accounts WHERE email=?', (email.strip().lower(),)).fetchone()
            expected = account['digest'] if account else b'\x00' * 32
            salt = account['salt'] if account else b'\x00' * 16
            if not hmac.compare_digest(digest(password, salt), expected):
                account = None
        if account is None:
            raise Problem(401, 'El correo o la contraseña no coinciden con una cuenta autorizada.')
        token = secrets.token_urlsafe(32)
        now = int(time.time())
        db.execute('DELETE FROM sessions WHERE expires<=? OR token=?', (now, token_hash(old)))
        db.execute('INSERT INTO sessions VALUES (?,?,?)', (token_hash(token), account['id'], now + SESSION_TTL))
        db.commit()
        self.send_json(200, {'account': {key: account[key] for key in ('id', 'email', 'company')}},
                       cookie(token, SESSION_TTL))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8768)
    parser.add_argument('--datos', type=Path, default=ROOT / 'var' / 'portal.sqlite3')
    parser.add_argument('--crear-cuenta', metavar='CORREO')
    args = parser.parse_args()
    offers = load_offers()
    initialize(args.datos, offers)
    if args.crear_cuenta:
        email = args.crear_cuenta.strip().lower()
        if len(email) > 200 or not EMAIL.fullmatch(email):
            parser.error('Introduce un correo válido.')
        company = input('Empresa: ').strip()
        password = getpass('Contraseña (mínimo 12 caracteres): ')
        if not 1 <= len(company) <= 100 or not 12 <= len(password) <= 200:
            parser.error('Revisa el nombre de la empresa y la longitud de la contraseña.')
        try:
            with database(args.datos) as db:
                add_account(db, email, company, password)
        except sqlite3.IntegrityError:
            parser.error('Ya existe una cuenta con ese correo.')
        print('Cuenta autorizada creada.')
        return
    handler = partial(Handler, db_path=args.datos, offers=offers)
    with ThreadingHTTPServer(('127.0.0.1', args.port), handler) as server:
        print(f'Semillas Iluro · http://127.0.0.1:{server.server_port}/acceso.html', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
