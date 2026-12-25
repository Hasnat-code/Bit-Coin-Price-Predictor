import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from backend import auth
from backend import app as backend


class AuthHistoryTests(unittest.TestCase):
    def setUp(self):
        temp = self.enterContext(tempfile.TemporaryDirectory())
        data = Path(temp)
        self.enterContext(patch.multiple(
            auth, DATA_DIR=data, USERS_PATH=data / "users.json", SESSIONS_PATH=data / "sessions.json",
        ))
        self.enterContext(patch.object(backend, "USER_HISTORY_DB", data / "history.sqlite3"))
        self.alice = backend.app.test_client()
        self.bob = backend.app.test_client()
        self.forecast = self.alice.post("/api/predict", json={"model": "Ridge"}).get_json()

    def signup(self, client, email):
        response = client.post("/api/auth/signup", json={
            "email": email, "password": "Forecast123", "confirm_password": "Forecast123",
        })
        self.assertEqual(response.status_code, 201)
        self.assertIn("HttpOnly", response.headers["Set-Cookie"])

    def assert_history_locked(self, client):
        for path in ("/api/user-history", "/api/user-history/download"):
            response = client.get(path)
            self.assertEqual(response.status_code, 401)
            self.assertEqual(response.headers["Cache-Control"], "no-store")
        self.assertEqual(client.post("/api/user-history", json={"prediction": self.forecast}).status_code, 401)

    def test_each_account_can_only_read_write_and_download_its_own_history(self):
        self.assert_history_locked(self.alice)
        self.signup(self.alice, "Alice@example.com")
        self.signup(self.bob, "bob@example.com")
        for client, owner, spoofed in (
            (self.alice, "alice@example.com", "bob@example.com"),
            (self.bob, "bob@example.com", "alice@example.com"),
        ):
            response = client.post("/api/user-history", json={
                "user": {"email": spoofed}, "note": owner, "prediction": self.forecast,
            })
            self.assertEqual(response.status_code, 201)
            self.assertEqual(response.json["record"]["user"]["email"], owner)
        for client, owner, other in (
            (self.alice, "alice@example.com", "bob@example.com"),
            (self.bob, "bob@example.com", "alice@example.com"),
        ):
            entries = client.get("/api/user-history", query_string={"email": other})
            self.assertEqual(len(entries.json["entries"]), 1)
            self.assertEqual(entries.json["entries"][0]["user"]["email"], owner)
            download = client.get("/api/user-history/download", query_string={"email": other})
            self.assertEqual(download.status_code, 200)
            self.assertEqual(download.headers["Cache-Control"], "no-store")
            self.assertEqual([json.loads(line) for line in download.data.splitlines()], entries.json["entries"])

    def test_validation_logout_and_login_restore_saved_history(self):
        bad_signup = self.alice.post("/api/auth/signup", json={
            "email": "alice@example.com", "password": "Forecast123", "confirm_password": "Wrong123",
        })
        self.assertEqual(bad_signup.status_code, 400)
        self.signup(self.alice, "alice@example.com")
        duplicate = self.bob.post("/api/auth/signup", json={
            "email": "ALICE@example.com", "password": "Forecast123", "confirm_password": "Forecast123",
        })
        self.assertEqual(duplicate.status_code, 409)
        self.assertEqual(self.alice.post("/api/user-history", json={"prediction": {}}).status_code, 400)
        save = self.alice.post("/api/user-history", json={"prediction": self.forecast})
        self.assertEqual(save.status_code, 201)
        token = self.alice.get_cookie(auth.SESSION_COOKIE_NAME).value
        self.assertEqual(self.alice.post("/api/auth/logout").status_code, 200)
        self.assert_history_locked(self.alice)
        self.bob.set_cookie(auth.SESSION_COOKIE_NAME, token)
        self.assert_history_locked(self.bob)
        self.assertEqual(self.alice.post("/api/auth/login", json={
            "email": "alice@example.com", "password": "Wrong123",
        }).status_code, 401)
        login = self.alice.post("/api/auth/login", json={
            "email": "ALICE@example.com", "password": "Forecast123", "remember_me": True,
        })
        self.assertEqual(login.status_code, 200)
        self.assertIn("Max-Age=2592000", login.headers["Set-Cookie"])
        self.assertEqual(self.alice.get("/api/auth/session").json["user"]["email"], "alice@example.com")
        self.assertEqual(self.alice.get("/api/user-history").json["entries"], [save.json["record"]])
