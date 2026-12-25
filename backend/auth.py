import hashlib
import hmac
import json
import re
import secrets
from datetime import datetime, timedelta, timezone
from pathlib import Path
from threading import Lock
from flask import Blueprint, jsonify, request

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
USERS_PATH = DATA_DIR / "auth_users.json"
SESSIONS_PATH = DATA_DIR / "auth_sessions.json"
AUTH_LOCK = Lock()

SESSION_COOKIE_NAME = "nq_session"
SESSION_TTL_HOURS = 24
REMEMBER_ME_DAYS = 30
SCRYPT_PARAMS = {"n": 16384, "r": 8, "p": 1, "dklen": 32}
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
DUMMY_SALT = b"neuralquant-dummy-salt"

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _no_store_response(payload: dict, status: int = 200):
    response = jsonify(payload)
    response.headers["Cache-Control"] = "no-store"
    return response, status


def _read_json(path: Path, default: dict) -> dict:
    if not path.exists():
        return dict(default)
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else dict(default)
    except (OSError, ValueError):
        return dict(default)


def _write_json(path: Path, payload: dict) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    tmp_path = path.with_suffix(".tmp")
    tmp_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    tmp_path.replace(path)


def _normalize_email(raw_email) -> str:
    if not isinstance(raw_email, str):
        raise ValueError("Enter a valid email address.")
    email = raw_email.strip().lower()
    if not email or len(email) > 160 or not EMAIL_RE.match(email):
        raise ValueError("Enter a valid email address.")
    if any(0xD800 <= ord(ch) <= 0xDFFF for ch in email):
        raise ValueError("Enter a valid email address.")
    return email


def _validate_password_policy(raw_password) -> str:
    if not isinstance(raw_password, str) or len(raw_password) < 8 or len(raw_password) > 128:
        raise ValueError("Password must be between 8 and 128 characters.")
    raw_password.encode("utf-8")
    if not re.search(r"[A-Za-z]", raw_password) or not re.search(r"[0-9]", raw_password):
        raise ValueError("Password must include at least one letter and one number.")
    return raw_password


def _hash_password(password: str, salt: bytes, params: dict | None = None) -> str:
    cfg = params or SCRYPT_PARAMS
    digest = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=int(cfg["n"]),
        r=int(cfg["r"]),
        p=int(cfg["p"]),
        dklen=int(cfg["dklen"]),
    )
    return digest.hex()


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _prune_expired_sessions(sessions: dict, now: datetime) -> dict:
    active = {}
    for token_hash, record in sessions.items():
        expires_raw = record.get("expires_at")
        if not isinstance(expires_raw, str):
            continue
        try:
            expires_at = datetime.fromisoformat(expires_raw)
        except ValueError:
            continue
        if expires_at > now:
            active[token_hash] = record
    return active


def _create_session(email: str, remember_me: bool) -> str:
    now = datetime.now(timezone.utc)
    ttl = timedelta(days=REMEMBER_ME_DAYS) if remember_me else timedelta(hours=SESSION_TTL_HOURS)
    token = secrets.token_urlsafe(32)
    token_hash = _hash_token(token)

    with AUTH_LOCK:
        store = _read_json(SESSIONS_PATH, {"sessions": {}})
        sessions = _prune_expired_sessions(store.get("sessions", {}), now)
        previous_token = request.cookies.get(SESSION_COOKIE_NAME)
        if previous_token:
            sessions.pop(_hash_token(previous_token), None)
        sessions[token_hash] = {
            "email": email,
            "remember_me": bool(remember_me),
            "created_at": now.isoformat(timespec="seconds"),
            "expires_at": (now + ttl).isoformat(timespec="seconds"),
        }
        _write_json(SESSIONS_PATH, {"sessions": sessions})

    return token


def _set_session_cookie(response, token: str, remember_me: bool) -> None:
    max_age = REMEMBER_ME_DAYS * 86400 if remember_me else None
    response.set_cookie(
        SESSION_COOKIE_NAME,
        token,
        max_age=max_age,
        httponly=True,
        secure=request.is_secure,
        samesite="Lax",
        path="/",
    )


def current_account_email():
    token = request.cookies.get(SESSION_COOKIE_NAME)
    if not token:
        return None

    now = datetime.now(timezone.utc)
    token_hash = _hash_token(token)

    with AUTH_LOCK:
        store = _read_json(SESSIONS_PATH, {"sessions": {}})
        raw_sessions = store.get("sessions", {})
        sessions = _prune_expired_sessions(raw_sessions, now)
        if len(sessions) != len(raw_sessions):
            _write_json(SESSIONS_PATH, {"sessions": sessions})
        session_record = sessions.get(token_hash)
        if session_record:
            users = _read_json(USERS_PATH, {"users": {}}).get("users", {})
            email = session_record["email"]
            if email in users:
                return email
    return None


@auth_bp.get("/session")
def get_session():
    email = current_account_email()
    if email is None:
        resp, status = _no_store_response({"authenticated": False, "user": None})
        return resp, status

    return _no_store_response({
        "authenticated": True,
        "user": {"email": email},
    })


@auth_bp.post("/signup")
def signup():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return _no_store_response({"error": "Expected a JSON object."}, 400)
    try:
        email = _normalize_email(payload.get("email"))
        password = _validate_password_policy(payload.get("password"))
        confirm = payload.get("confirm_password")
        if password != confirm:
            raise ValueError("Passwords do not match.")
    except UnicodeError:
        return _no_store_response({"error": "Enter a valid password."}, 400)
    except ValueError as exc:
        return _no_store_response({"error": str(exc)}, 400)

    salt = secrets.token_bytes(16)
    password_hash = _hash_password(password, salt, SCRYPT_PARAMS)
    now_iso = datetime.now(timezone.utc).isoformat(timespec="seconds")

    with AUTH_LOCK:
        store = _read_json(USERS_PATH, {"users": {}})
        users = store.get("users", {})
        if email in users:
            return _no_store_response(
                {"error": "An account with this email already exists."},
                409,
            )
        users[email] = {
            "email": email,
            "algorithm": "scrypt",
            "params": SCRYPT_PARAMS,
            "salt": salt.hex(),
            "password_hash": password_hash,
            "created_at": now_iso,
        }
        _write_json(USERS_PATH, {"users": users})

    token = _create_session(email, remember_me=False)
    resp, status = _no_store_response(
        {"authenticated": True, "user": {"email": email}, "message": "Account created."},
        201,
    )
    _set_session_cookie(resp, token, remember_me=False)
    return resp, status


@auth_bp.post("/login")
def login():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return _no_store_response({"error": "Expected a JSON object."}, 400)
    raw_password = payload.get("password")
    remember_me = payload.get("remember_me") is True

    try:
        email = _normalize_email(payload.get("email"))
    except ValueError:
        return _no_store_response({"error": "Enter a valid email address."}, 400)

    if not isinstance(raw_password, str) or not 1 <= len(raw_password) <= 128:
        return _no_store_response({"error": "Enter your password."}, 400)
    try:
        raw_password.encode("utf-8")
    except UnicodeError:
        return _no_store_response({"error": "Enter a valid password."}, 400)

    with AUTH_LOCK:
        store = _read_json(USERS_PATH, {"users": {}})
        user = store.get("users", {}).get(email)

    if not user:
        _hash_password(raw_password, DUMMY_SALT, SCRYPT_PARAMS)
        return _no_store_response({"error": "Invalid email or password."}, 401)

    try:
        salt = bytes.fromhex(user["salt"])
        expected_hash = user["password_hash"]
        computed_hash = _hash_password(raw_password, salt, user.get("params"))
    except (KeyError, ValueError, TypeError):
        return _no_store_response({"error": "Invalid email or password."}, 401)

    if not hmac.compare_digest(computed_hash, expected_hash):
        return _no_store_response({"error": "Invalid email or password."}, 401)

    token = _create_session(email, remember_me=remember_me)
    resp, status = _no_store_response({
        "authenticated": True,
        "user": {"email": email},
    })
    _set_session_cookie(resp, token, remember_me=remember_me)
    return resp, status


@auth_bp.post("/logout")
def logout():
    token = request.cookies.get(SESSION_COOKIE_NAME)
    if token:
        token_hash = _hash_token(token)
        with AUTH_LOCK:
            store = _read_json(SESSIONS_PATH, {"sessions": {}})
            sessions = store.get("sessions", {})
            if token_hash in sessions:
                del sessions[token_hash]
                _write_json(SESSIONS_PATH, {"sessions": sessions})

    resp, status = _no_store_response({"authenticated": False, "user": None})
    resp.delete_cookie(SESSION_COOKIE_NAME, path="/", samesite="Lax")
    return resp, status
