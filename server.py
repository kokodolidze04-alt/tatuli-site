#!/usr/bin/env python3
"""Tatuli Martiashvili — personal site server.

Standard library only (Python 3.9+). Serves the public pages, the admin
control panel and a small JSON API. Content lives in data/content.json,
uploaded media in uploads/, contact form messages in data/messages.json.

Admin password: set ADMIN_PASSWORD on first start, or a random one is
generated and printed once. Only a salted hash is stored (data/admin.json).
"""
import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import shutil
import smtplib
import ssl
from email.message import EmailMessage
from email.utils import formataddr
import sys
import threading
import time
import uuid
from http import HTTPStatus
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlparse

ROOT = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.join(ROOT, "public")
# On a host (Render, Railway, VPS) set STORAGE_DIR to a persistent disk: edited content,
# messages, the admin password hash and uploaded videos then survive restarts and redeploys.
STORAGE = os.environ.get("STORAGE_DIR", "").strip()
DATA = os.path.join(STORAGE, "data") if STORAGE else os.path.join(ROOT, "data")
UPLOADS = os.path.join(STORAGE, "uploads") if STORAGE else os.path.join(ROOT, "uploads")
CONTENT_FILE = os.path.join(DATA, "content.json")
SEED_FILE = os.path.join(ROOT, "data", "content.seed.json")   # starting content, always from the repo
MESSAGES_FILE = os.path.join(DATA, "messages.json")
ADMIN_FILE = os.path.join(DATA, "admin.json")
MAIL_FILE = os.path.join(DATA, "mail.json")      # private SMTP settings, never served
EVENTS_FILE = os.path.join(DATA, "events.jsonl")  # visitor statistics (only visitors who accepted cookies)

MAX_JSON = 2 * 1024 * 1024          # 2 MB for content / forms
MAX_UPLOAD = 600 * 1024 * 1024      # 600 MB per video
SESSION_TTL = 12 * 3600
ALLOWED_UPLOAD = {".mp4", ".webm", ".mov", ".m4v", ".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".pdf"}

mimetypes.add_type("video/mp4", ".mp4")
mimetypes.add_type("video/webm", ".webm")
mimetypes.add_type("video/quicktime", ".mov")
mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("image/avif", ".avif")
mimetypes.add_type("application/javascript", ".js")

lock = threading.Lock()
sessions = {}                       # token -> expiry
contact_hits = {}                   # ip -> [timestamps]
track_hits = {}                     # ip -> [timestamps]


# ---------- storage helpers ----------
def read_json(path, default):
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return default


def write_json(path, value):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(value, f, ensure_ascii=False, indent=2)
    os.replace(tmp, path)


def hash_password(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 200_000).hex()
    return {"salt": salt, "hash": digest}


def check_password(password):
    stored = read_json(ADMIN_FILE, None)
    if not stored:
        return False
    test = hash_password(password, stored["salt"])["hash"]
    return hmac.compare_digest(test, stored["hash"])


def bootstrap():
    os.makedirs(DATA, exist_ok=True)
    os.makedirs(UPLOADS, exist_ok=True)
    if not os.path.exists(CONTENT_FILE):
        shutil.copyfile(SEED_FILE, CONTENT_FILE)
    if not os.path.exists(MESSAGES_FILE):
        write_json(MESSAGES_FILE, [])
    if not os.path.exists(ADMIN_FILE):
        pw = os.environ.get("ADMIN_PASSWORD")
        if pw and len(pw) >= 8:
            write_json(ADMIN_FILE, hash_password(pw))
            print("Admin password set from ADMIN_PASSWORD.", flush=True)
        else:
            print("!! Admin panel is locked: start once with ADMIN_PASSWORD='...' (8+ chars).", flush=True)


# ---------- visitor statistics ----------
EVENT_TYPES = {"pv", "leave", "int", "cta", "contact", "lead", "consent"}
SEC_IDS = {"hero", "work", "services", "process", "about", "cta", "head", "grid", "cv", "form"}
PAGES = {"home", "portfolio", "contact"}


def clean_id(v):
    v = str(v or "")
    return v if re.fullmatch(r"[a-z0-9]{8,32}", v) else ""


def clean_str(v, n=60):
    return re.sub(r"[^\w .:/@+#-]", "", str(v or ""), flags=re.UNICODE)[:n]


def clean_event(ev):
    if not isinstance(ev, dict) or ev.get("t") not in EVENT_TYPES:
        return None
    t = ev["t"]
    e = {"t": t}
    if t == "consent":
        e["v"] = "yes" if ev.get("v") == "yes" else "no"
        return e
    page = ev.get("p")
    if page not in PAGES:
        return None
    e["p"] = page
    e["pv"] = clean_id(ev.get("pv"))
    if t == "pv":
        e["ref"] = clean_str(ev.get("ref"), 80).lower()
        e["dev"] = "mobile" if ev.get("dev") == "mobile" else "desktop"
        e["lang"] = "en" if ev.get("lang") == "en" else "ka"
    elif t == "leave":
        e["dur"] = max(0, min(3600, int(ev.get("dur") or 0)))
        e["scroll"] = max(0, min(100, int(ev.get("scroll") or 0)))
        e["last"] = ev.get("last") if ev.get("last") in SEC_IDS else ""
        e["reached"] = [x for x in (ev.get("reached") or []) if x in SEC_IDS][:12]
        secs = {}
        for k, v in (ev.get("secs") or {}).items():
            k = clean_str(k, 24)
            if k and (k in SEC_IDS or k.startswith("svc:")):
                secs[k] = max(0, min(3600, int(v or 0)))
        e["secs"] = secs
    else:
        e["k"] = clean_str(ev.get("k"), 20)
        e["v"] = clean_str(ev.get("v"), 60)
        e["sec"] = ev.get("sec") if ev.get("sec") in SEC_IDS else ""
    return e


def read_events(since):
    out = []
    try:
        with open(EVENTS_FILE, "r", encoding="utf-8") as f:
            for line in f:
                try:
                    e = json.loads(line)
                except json.JSONDecodeError:
                    continue
                if e.get("ts", 0) >= since:
                    out.append(e)
    except FileNotFoundError:
        pass
    return out


def build_stats(days):
    now = time.time()
    day0 = time.localtime(now)
    start_midnight = time.mktime((day0.tm_year, day0.tm_mon, day0.tm_mday, 0, 0, 0, 0, 0, -1)) - (days - 1) * 86400
    evs = read_events(start_midnight)
    count = lambda: {}
    def inc(d, k, n=1):
        d[k] = d.get(k, 0) + n

    # last "leave" per page view wins (the page may report again after the tab comes back)
    leaves = {}
    visitors, sessions = set(), set()
    pvs, pages, refs, devs, langs = 0, count(), count(), count(), count()
    daily = {}
    consent = {"yes": 0, "no": 0}
    interests, ctas, contacts, leads = {}, count(), count(), 0
    dev_seen = set()
    for e in evs:
        t = e.get("t")
        if t == "consent":
            inc(consent, e.get("v", "no"))
            continue
        vid, sid = e.get("vid"), e.get("sid")
        if t == "pv":
            pvs += 1
            visitors.add(vid); sessions.add(sid)
            inc(pages, e.get("p"))
            if e.get("ref"):
                inc(refs, e["ref"])
            if sid not in dev_seen:   # device and language once per visit
                dev_seen.add(sid)
                inc(devs, e.get("dev", "desktop")); inc(langs, e.get("lang", "ka"))
            d = time.strftime("%Y-%m-%d", time.localtime(e["ts"]))
            day = daily.setdefault(d, {"v": set(), "pv": 0})
            day["v"].add(vid); day["pv"] += 1
        elif t == "leave":
            leaves[(sid, e.get("pv") or e.get("ts"))] = e
        elif t == "int":
            inc(interests.setdefault(e.get("k", ""), {}), e.get("v", ""))
        elif t == "cta":
            inc(ctas, e.get("sec") or "other")
        elif t == "contact":
            inc(contacts, e.get("v", ""))
        elif t == "lead":
            leads += 1

    # time on site per session, page timing, where people stop on each page
    sess_time, page_time, page_n = {}, count(), count()
    reach, exits, sec_time, home_leaves = {}, {}, {}, {}
    for (sid, _), e in leaves.items():
        p = e.get("p")
        inc(sess_time, sid, e.get("dur", 0))
        inc(page_time, p, e.get("dur", 0)); inc(page_n, p)
        inc(home_leaves, p)
        for s_ in e.get("reached", []):
            inc(reach.setdefault(p, {}), s_)
        if e.get("last"):
            inc(exits.setdefault(p, {}), e["last"])
        for k, v in (e.get("secs") or {}).items():
            inc(sec_time.setdefault(p, {}), k, v)
    # service directions: seconds spent on each service card, per visitor who looked at it for 3 s+
    svc_viewers = {}
    for (sid, _), e in leaves.items():
        for k, v in (e.get("secs") or {}).items():
            if k.startswith("svc:") and v >= 3:
                inc(svc_viewers, k[4:])

    series = []
    for i in range(days):
        d = time.strftime("%Y-%m-%d", time.localtime(start_midnight + i * 86400 + 3600))
        day = daily.get(d)
        series.append({"date": d, "visitors": len(day["v"]) if day else 0, "pageviews": day["pv"] if day else 0})
    n_sess = len(sess_time)
    return {
        "days": days,
        "visitors": len(visitors), "sessions": len(sessions), "pageviews": pvs,
        "avgTime": round(sum(sess_time.values()) / n_sess) if n_sess else 0,
        "series": series,
        "pages": {p: {"views": pages.get(p, 0), "avgTime": round(page_time.get(p, 0) / page_n[p]) if page_n.get(p) else 0} for p in PAGES},
        "reach": reach, "exits": exits, "secTime": sec_time, "pageLeaves": home_leaves,
        "interests": interests, "svcViewers": svc_viewers,
        "ctas": ctas, "contacts": contacts, "leads": leads,
        "refs": refs, "devices": devs, "langs": langs, "consent": consent,
    }


# ---------- email ----------
def mail_config():
    """SMTP settings: data/mail.json (set in the admin panel), env vars override."""
    cfg = read_json(MAIL_FILE, {})
    env = {"host": "SMTP_HOST", "port": "SMTP_PORT", "user": "SMTP_USER", "password": "SMTP_PASSWORD", "to": "MAIL_TO"}
    for key, var in env.items():
        if os.environ.get(var):
            cfg[key] = os.environ[var]
    if not cfg.get("to"):
        cfg["to"] = read_json(CONTENT_FILE, {}).get("site", {}).get("email", "")
    return cfg


def mail_ready(cfg):
    return all(cfg.get(k) for k in ("host", "user", "password", "to"))


def send_mail(cfg, subject, body, reply_to=None, reply_name=""):
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = formataddr(("Website", cfg["user"]))
    msg["To"] = cfg["to"]
    if reply_to:
        msg["Reply-To"] = formataddr((reply_name, reply_to))
    msg.set_content(body)
    port = int(cfg.get("port") or 465)
    ctx = ssl.create_default_context()
    if port == 465:
        with smtplib.SMTP_SSL(cfg["host"], port, context=ctx, timeout=20) as smtp:
            smtp.login(cfg["user"], cfg["password"])
            smtp.send_message(msg)
    else:
        with smtplib.SMTP(cfg["host"], port, timeout=20) as smtp:
            smtp.starttls(context=ctx)
            smtp.login(cfg["user"], cfg["password"])
            smtp.send_message(msg)


def set_message_status(msg_id, **fields):
    with lock:
        msgs = read_json(MESSAGES_FILE, [])
        for m in msgs:
            if m.get("id") == msg_id:
                m.update(fields)
        write_json(MESSAGES_FILE, msgs)


def email_contact(msg):
    cfg = mail_config()
    if not mail_ready(cfg):
        set_message_status(msg["id"], emailed=False, mailError="email sending is not set up")
        return
    name = f'{msg.get("firstName", "")} {msg.get("lastName", "")}'.strip() or msg.get("name", "")
    body = (f"ახალი შეტყობინება საიტიდან\n\n"
            f"სახელი: {name}\nელ-ფოსტა: {msg.get('email', '')}\n\n{msg.get('message', '')}\n\n"
            f"— პასუხისთვის უბრალოდ დააჭირე Reply.")
    try:
        send_mail(cfg, f"საიტიდან: {name}", body, reply_to=msg.get("email"), reply_name=name)
        set_message_status(msg["id"], emailed=True, mailError="")
    except Exception as exc:  # keep the message even if email fails
        set_message_status(msg["id"], emailed=False, mailError=str(exc)[:300])


# ---------- request handler ----------
class Handler(BaseHTTPRequestHandler):
    server_version = "TatuliSite/1.0"

    def log_message(self, fmt, *args):
        sys.stderr.write("%s %s\n" % (self.command, self.path))

    # --- utils
    def send_json(self, value, status=200, headers=None):
        body = json.dumps(value, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        for k, v in (headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def error(self, status, message):
        self.send_json({"error": message}, status)

    def read_body_json(self):
        length = int(self.headers.get("Content-Length") or 0)
        if length > MAX_JSON:
            raise ValueError("too large")
        raw = self.rfile.read(length) if length else b"{}"
        return json.loads(raw.decode("utf-8"))

    def session_token(self):
        cookie = SimpleCookie(self.headers.get("Cookie") or "")
        return cookie["tm_admin"].value if "tm_admin" in cookie else None

    def is_admin(self):
        tok = self.session_token()
        if not tok:
            return False
        with lock:
            exp = sessions.get(tok)
            if not exp or exp < time.time():
                sessions.pop(tok, None)
                return False
        return True

    # --- routing
    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/content":
            return self.send_json(read_json(CONTENT_FILE, {}))
        if path == "/api/admin/me":
            return self.send_json({"admin": self.is_admin()})
        if path == "/api/admin/messages":
            if not self.is_admin():
                return self.error(401, "login required")
            return self.send_json(read_json(MESSAGES_FILE, []))
        if path == "/api/admin/mail":
            if not self.is_admin():
                return self.error(401, "login required")
            cfg = mail_config()
            return self.send_json({"host": cfg.get("host", ""), "port": cfg.get("port", 465), "user": cfg.get("user", ""),
                                   "to": cfg.get("to", ""), "hasPassword": bool(cfg.get("password")), "ready": mail_ready(cfg)})
        if path == "/api/admin/stats":
            if not self.is_admin():
                return self.error(401, "login required")
            q = dict(p.split("=", 1) for p in urlparse(self.path).query.split("&") if "=" in p)
            try:
                days = max(1, min(366, int(q.get("days", "30"))))
            except ValueError:
                days = 30
            return self.send_json(build_stats(days))
        if path == "/api/admin/uploads":
            if not self.is_admin():
                return self.error(401, "login required")
            files = sorted(os.listdir(UPLOADS)) if os.path.isdir(UPLOADS) else []
            return self.send_json(["/uploads/" + f for f in files if not f.startswith(".")])
        return self.serve_static(path)

    def do_HEAD(self):
        return self.serve_static(urlparse(self.path).path, head=True)

    def do_POST(self):
        path = urlparse(self.path).path
        try:
            if path == "/api/contact":
                return self.handle_contact()
            if path == "/api/track":
                return self.handle_track()
            if path == "/api/admin/login":
                return self.handle_login()
            if path == "/api/admin/logout":
                tok = self.session_token()
                with lock:
                    sessions.pop(tok, None)
                return self.send_json({"ok": True}, headers={
                    "Set-Cookie": f"tm_admin=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict{self.secure_flag()}"})
            if not self.is_admin():
                return self.error(401, "login required")
            if path == "/api/admin/upload":
                return self.handle_upload()
            if path == "/api/admin/password":
                body = self.read_body_json()
                if not check_password(body.get("current", "")):
                    return self.error(403, "current password is wrong")
                new = body.get("new", "")
                if len(new) < 8:
                    return self.error(400, "new password must be at least 8 characters")
                write_json(ADMIN_FILE, hash_password(new))
                return self.send_json({"ok": True})
            if path == "/api/admin/mail":
                body = self.read_body_json()
                cfg = read_json(MAIL_FILE, {})
                for k in ("host", "user", "to"):
                    if k in body:
                        cfg[k] = str(body[k]).strip()[:200]
                if "port" in body:
                    cfg["port"] = int(body.get("port") or 465)
                if body.get("password"):
                    cfg["password"] = str(body["password"])[:200]
                write_json(MAIL_FILE, cfg)
                try:
                    os.chmod(MAIL_FILE, 0o600)
                except OSError:
                    pass
                return self.send_json({"ok": True, "ready": mail_ready(mail_config())})
            if path == "/api/admin/mail/test":
                cfg = mail_config()
                if not mail_ready(cfg):
                    return self.error(400, "fill in server, login, password and recipient first")
                try:
                    send_mail(cfg, "სატესტო წერილი საიტიდან", "ეს სატესტო წერილია. თუ ხედავ, საკონტაქტო ფორმის წერილები აქ მოვა.")
                except Exception as exc:
                    return self.error(502, str(exc)[:300])
                return self.send_json({"ok": True})
            if path == "/api/admin/messages/read":
                body = self.read_body_json()
                with lock:
                    msgs = read_json(MESSAGES_FILE, [])
                    for m in msgs:
                        if m.get("id") == body.get("id"):
                            m["read"] = bool(body.get("read", True))
                    write_json(MESSAGES_FILE, msgs)
                return self.send_json({"ok": True})
            return self.error(404, "not found")
        except (ValueError, json.JSONDecodeError):
            return self.error(400, "bad request")

    def do_PUT(self):
        path = urlparse(self.path).path
        if not self.is_admin():
            return self.error(401, "login required")
        if path == "/api/admin/content":
            try:
                body = self.read_body_json()
            except (ValueError, json.JSONDecodeError):
                return self.error(400, "invalid JSON")
            if not isinstance(body, dict) or "site" not in body or "projects" not in body:
                return self.error(400, "content is missing required sections")
            with lock:
                write_json(CONTENT_FILE, body)
            return self.send_json({"ok": True, "savedAt": int(time.time())})
        return self.error(404, "not found")

    def do_DELETE(self):
        path = urlparse(self.path).path
        if not self.is_admin():
            return self.error(401, "login required")
        m = re.fullmatch(r"/api/admin/messages/([\w-]+)", path)
        if m:
            with lock:
                msgs = [x for x in read_json(MESSAGES_FILE, []) if x.get("id") != m.group(1)]
                write_json(MESSAGES_FILE, msgs)
            return self.send_json({"ok": True})
        m = re.fullmatch(r"/api/admin/uploads/([\w.-]+)", path)
        if m:
            target = os.path.join(UPLOADS, m.group(1))
            if os.path.isfile(target):
                os.remove(target)
            return self.send_json({"ok": True})
        return self.error(404, "not found")

    # --- handlers
    def handle_login(self):
        body = self.read_body_json()
        time.sleep(0.4)  # slow down guessing
        if not os.path.exists(ADMIN_FILE):
            return self.error(503, "no admin password set")
        if not check_password(str(body.get("password", ""))):
            return self.error(403, "wrong password")
        tok = secrets.token_urlsafe(32)
        with lock:
            sessions[tok] = time.time() + SESSION_TTL
        return self.send_json({"ok": True}, headers={
            "Set-Cookie": f"tm_admin={tok}; Path=/; Max-Age={SESSION_TTL}; HttpOnly; SameSite=Strict{self.secure_flag()}"})

    def secure_flag(self):
        # behind the host's HTTPS proxy the admin cookie is sent over HTTPS only
        return "; Secure" if self.headers.get("X-Forwarded-Proto", "") == "https" else ""

    def client_ip(self):
        # hosts put the visitor's address in X-Forwarded-For; only trusted when TRUST_PROXY=1
        if os.environ.get("TRUST_PROXY") == "1":
            fwd = self.headers.get("X-Forwarded-For", "")
            if fwd:
                return fwd.split(",")[0].strip()
        return self.client_address[0]

    def handle_contact(self):
        ip = self.client_ip()
        now = time.time()
        with lock:
            hits = [t for t in contact_hits.get(ip, []) if now - t < 600]
            if len(hits) >= 5:
                return self.error(429, "too many messages, try again later")
            hits.append(now)
            contact_hits[ip] = hits
        body = self.read_body_json()
        if body.get("website"):  # honeypot field
            return self.send_json({"ok": True})
        fields = ["firstName", "lastName", "email", "message"]
        msg = {k: re.sub(r"[\r\n]+", " ", str(body.get(k, ""))[:200]).strip() for k in fields[:3]}
        msg["message"] = str(body.get("message", ""))[:5000].strip()
        msg["name"] = f'{msg["firstName"]} {msg["lastName"]}'.strip()
        if not msg["firstName"] or not msg["lastName"] or not msg["message"] \
                or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", msg["email"]):
            return self.error(400, "first name, last name, a valid email and a message are required")
        msg.update({"id": uuid.uuid4().hex[:12], "createdAt": int(now), "read": False,
                    "lang": str(body.get("lang", ""))[:5]})
        with lock:
            msgs = read_json(MESSAGES_FILE, [])
            msgs.insert(0, msg)
            write_json(MESSAGES_FILE, msgs)
        threading.Thread(target=email_contact, args=(msg,), daemon=True).start()
        return self.send_json({"ok": True})

    def handle_track(self):
        """Visitor statistics from js/track.js. No IP address or personal data is stored:
        only a random visitor id (kept in the visitor's browser) and what they looked at."""
        ip = self.client_ip()
        now = time.time()
        with lock:
            hits = [t for t in track_hits.get(ip, []) if now - t < 600]
            if len(hits) >= 300:
                return self.send_json({"ok": True})   # quietly drop floods
            hits.append(now)
            track_hits[ip] = hits
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > 32 * 1024:
            return self.error(400, "bad request")
        body = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
        lines = []
        vid, sid = clean_id(body.get("vid")), clean_id(body.get("sid"))
        for ev in (body.get("ev") or [])[:60]:
            e = clean_event(ev)
            if not e:
                continue
            if e["t"] != "consent" and not (vid and sid):
                continue
            e["ts"] = int(now)
            if e["t"] != "consent":
                e["vid"], e["sid"] = vid, sid
            lines.append(json.dumps(e, ensure_ascii=False))
        if lines:
            with lock:
                with open(EVENTS_FILE, "a", encoding="utf-8") as f:
                    f.write("\n".join(lines) + "\n")
        return self.send_json({"ok": True})

    def handle_upload(self):
        name = unquote(self.headers.get("X-Filename") or "file")
        ext = os.path.splitext(name)[1].lower()
        if ext not in ALLOWED_UPLOAD:
            return self.error(400, "file type not allowed")
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > MAX_UPLOAD:
            return self.error(413, "file is empty or too large")
        base = re.sub(r"[^a-z0-9]+", "-", os.path.splitext(name)[0].lower()).strip("-")[:40] or "file"
        final = f"{base}-{uuid.uuid4().hex[:6]}{ext}"
        target = os.path.join(UPLOADS, final)
        remaining = length
        with open(target, "wb") as f:
            while remaining > 0:
                chunk = self.rfile.read(min(1024 * 1024, remaining))
                if not chunk:
                    break
                f.write(chunk)
                remaining -= len(chunk)
        if remaining:
            os.remove(target)
            return self.error(400, "upload interrupted")
        return self.send_json({"ok": True, "url": "/uploads/" + final})

    # --- static files (with Range support so videos stream on iOS/Safari)
    def serve_static(self, path, head=False):
        path = unquote(path)
        if path.startswith("/uploads/"):
            base, rel = UPLOADS, path[len("/uploads/"):]
        else:
            base, rel = PUBLIC, path.lstrip("/")
            if rel in ("", "/"):
                rel = "index.html"
            elif rel in ("portfolio", "contact", "admin"):
                rel += ".html"
        full = os.path.realpath(os.path.join(base, rel))
        if not full.startswith(os.path.realpath(base) + os.sep) or not os.path.isfile(full):
            full404 = os.path.join(PUBLIC, "404.html")
            if os.path.isfile(full404) and not path.startswith("/uploads/"):
                return self._send_file(full404, head, status=404)
            return self.error(404, "not found")
        if base == PUBLIC and rel in ("index.html", "portfolio.html", "contact.html"):
            return self._send_page(full, rel, head)
        return self._send_file(full, head)

    def _send_page(self, full, rel, head):
        """Fill <title>, description and Open Graph tags so link previews work without JS."""
        import html as _html
        c = read_json(CONTENT_FILE, {})
        site, settings = c.get("site", {}), c.get("settings", {})
        lang = settings.get("defaultLang", "ka")
        pick = lambda v: (v.get(lang) or v.get("ka") or "") if isinstance(v, dict) else (v or "")
        title = pick(site.get("seoTitle")) or pick(site.get("name"))
        nav = {"portfolio.html": "navPortfolio", "contact.html": "navContact"}.get(rel)
        if nav:
            title = pick(c.get("ui", {}).get(nav)) + " · " + title
        desc = pick(site.get("seoDescription"))
        image = c.get("home", {}).get("aboutPhoto") or next((p.get("poster") for p in c.get("projects", []) if p.get("poster")), "")
        host = self.headers.get("Host", "")
        proto = self.headers.get("X-Forwarded-Proto", "http")
        e = lambda v: _html.escape(v, quote=True)
        tags = (f'<title>{e(title)}</title>\n<meta name="description" content="{e(desc)}">\n'
                f'<meta property="og:type" content="website">\n<meta property="og:title" content="{e(title)}">\n'
                f'<meta property="og:description" content="{e(desc)}">\n'
                + (f'<meta property="og:image" content="{e(proto + "://" + host + image)}">\n' if image.startswith("/") else
                   (f'<meta property="og:image" content="{e(image)}">\n' if image else "")))
        with open(full, "r", encoding="utf-8") as f:
            page = f.read()
        page = page.replace('<title>Tatuli Martiashvili</title>\n<meta name="description" content="">', tags.rstrip("\n"), 1)
        page = page.replace('<html lang="ka">', f'<html lang="{e(lang)}">', 1)
        body = page.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        if not head:
            self.wfile.write(body)

    def _send_file(self, full, head, status=200):
        size = os.path.getsize(full)
        ctype = mimetypes.guess_type(full)[0] or "application/octet-stream"
        if ctype.startswith("text/") or ctype == "application/javascript":
            ctype += "; charset=utf-8"
        start, end = 0, size - 1
        rng = self.headers.get("Range")
        if rng and status == 200:
            m = re.match(r"bytes=(\d*)-(\d*)", rng)
            if m:
                if m.group(1):
                    start = int(m.group(1))
                    if m.group(2):
                        end = min(int(m.group(2)), size - 1)
                elif m.group(2):
                    start = max(0, size - int(m.group(2)))
                if start > end or start >= size:
                    self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                    self.send_header("Content-Range", f"bytes */{size}")
                    self.end_headers()
                    return
                status = 206
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(end - start + 1))
        if status == 206:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        if "/uploads/" in full:
            self.send_header("Cache-Control", "public, max-age=604800")
        else:
            self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        if head:
            return
        with open(full, "rb") as f:
            f.seek(start)
            remaining = end - start + 1
            try:
                while remaining > 0:
                    chunk = f.read(min(256 * 1024, remaining))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    remaining -= len(chunk)
            except (BrokenPipeError, ConnectionResetError):
                pass


def main():
    bootstrap()
    port = int(os.environ.get("PORT", "8000"))
    host = os.environ.get("HOST", "127.0.0.1")
    httpd = ThreadingHTTPServer((host, port), Handler)
    print(f"Serving on http://{host}:{port}  (admin: /admin)", flush=True)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
