import ctypes, json, logging, math, os, re, socket, sys, threading, time
from pathlib import Path
from urllib.parse import urlsplit
from flask import Flask, abort, jsonify, render_template, request, send_from_directory

BASE = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))   # Programmdateien
DATA = Path(os.environ.get("LOCALAPPDATA") or Path.home()) / "KeyStage"       # eigene Daten je Nutzer
DATA.mkdir(parents=True, exist_ok=True)
UPLOADS = DATA / "uploads"
CONFIG = DATA / "config.json"
if sys.stdout is None:                # App ohne Konsolenfenster: Meldungen in eine Datei
    sys.stdout = sys.stderr = open(DATA / "keystage.log", "w", encoding="utf-8", buffering=1)
HOST, PORT = "127.0.0.1", 8765
URL = f"http://{HOST}:{PORT}"
WINDOWS = sys.platform == "win32"
DEFAULTS = {"kb": "white", "rgb": "soft", "mat": "#0b0b10", "pad": "", "fit": "contain",
            "dim": 90, "sens": 100, "move": True,
            "theme": "snow", "layout": "c65", "letters": "qwertz", "rim": "rainbow", "cable": True, "fkeys": True, "keyglow": True, "press": "", "glow": "#bd83ef", "mrgb": "", "keycap": "classic", "keyfx": "static",
            "decal": "none", "capimg": "", "kbsize": 100, "mousesize": 100, "speed": 100, "kbglow": True, "fx": True, "shape": "ergo", "skin": "silver",
            "pad": "", "padstyle": "plain", "under": "rainbow", "sound": "clacky", "sound_on": False,
            "volume": 60, "cap": "", "text": "", "mod": "", "wasd": "", "paint": {}}

app = Flask(__name__, template_folder=str(BASE / "templates"), static_folder=str(BASE / "static"))
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024
lock = threading.Lock()

def load_config():
    try:
        data = json.loads(CONFIG.read_text("utf-8"))
        return {**DEFAULTS, **{k: v for k, v in data.items() if k in DEFAULTS}}
    except Exception:
        return dict(DEFAULTS)

config = load_config()

def save_config():
    CONFIG.write_text(json.dumps(config, indent=2), "utf-8")

# ---------------- Eingaben ----------------
NAMES = {0x08: "BACK", 0x09: "TAB", 0x0D: "ENTER", 0x14: "CAPS", 0x1B: "ESC", 0x20: "SPACE",
         0x25: "LEFT", 0x26: "UP", 0x27: "RIGHT", 0x28: "DOWN", 0x2E: "DEL",
         0x10: "LSHIFT", 0xA0: "LSHIFT", 0xA1: "RSHIFT", 0x11: "LCTRL", 0xA2: "LCTRL",
         0xA3: "RCTRL", 0x12: "LALT", 0xA4: "LALT", 0xA5: "RALT", 0x5B: "WIN", 0x5C: "WIN"}
NAMES.update({c: chr(c) for c in range(0x30, 0x3A)})   # 0-9
NAMES.update({c: chr(c) for c in range(0x41, 0x5B)})   # A-Z
# Satzzeichen nach Tastenposition (Scancode), unabhängig von der Sprache
SCAN = {0x0C: "-", 0x0D: "=", 0x1A: "[", 0x1B: "]", 0x2B: "\\", 0x27: ";", 0x28: "'",
        0x33: ",", 0x34: ".", 0x35: "/", 0x29: "`", 0x56: "<"}
MIN_SHOW = 0.10                       # kurze Anschläge bleiben mindestens so lange sichtbar
NAMES.update({0x70 + i: f"F{i + 1}" for i in range(12)})
NAMES.update({0x60 + i: f"NUM{i}" for i in range(10)})
NAMES.update({0x2C: "PRT", 0x91: "SCR", 0x13: "PAUSE", 0x2D: "INS", 0x24: "HOME", 0x23: "END",
              0x21: "PGUP", 0x22: "PGDN", 0x90: "NUMLK", 0x6F: "NUM/", 0x6A: "NUM*",
              0x6D: "NUM-", 0x6B: "NUM+", 0x6E: "NUM."})
hits = 0                              # zählt neue Anschläge für die Sounds
last_hit = ""
keys, buttons = {}, {}                # Name -> [gedrückt, seit, Tastencode]
pos = [0.0, 0.0]                      # Mausversatz von -1 bis 1
last_decay = time.monotonic()
wheel_until = 0.0

def set_input(table, name, down, code=0):
    global hits, last_hit
    with lock:
        if down:
            if not (name in table and table[name][0]):
                hits, last_hit = hits + 1, name
            old = table.get(name)
            table[name] = [True, old[1] if old and old[0] else time.monotonic(), code]
        elif name in table:
            table[name][0] = False

def active(table, check_stuck=False):
    now = time.monotonic()
    for name, item in list(table.items()):
        # Verlorenes Loslassen (z. B. Sperrbildschirm) erkennen
        if check_stuck and WINDOWS and item[0] and item[2] and now - item[1] > 0.5:
            if not ctypes.windll.user32.GetAsyncKeyState(item[2]) & 0x8000:
                item[0] = False
        if not item[0] and now - item[1] >= MIN_SHOW:
            del table[name]
    return sorted(table)

def handle_key(vk, scan, down):
    if scan == 0x21D:                 # künstliches Strg, das AltGr mitsendet
        return
    name = NAMES.get(vk) or SCAN.get(scan)
    if name:
        set_input(keys, name, down, vk)

def key_filter(msg, data):
    if msg in (0x100, 0x104):
        handle_key(data.vkCode, data.scanCode, True)
    elif msg in (0x101, 0x105):
        handle_key(data.vkCode, data.scanCode, False)
    return False   # pynput muss nichts weiter tun; die Taste geht normal an Windows

def move(dx, dy):
    with lock:
        s = config["sens"] / 100 / 500
        pos[0] = max(-1.0, min(1.0, pos[0] + dx * s))
        pos[1] = max(-1.0, min(1.0, pos[1] + dy * s))

def raw_mouse_thread(ready, ok):
    """Windows Raw Input: echte Mausbewegung, auch in Spielen mit festem Cursor."""
    try:
        from ctypes import wintypes as w
        user32, kernel32 = ctypes.WinDLL("user32"), ctypes.WinDLL("kernel32")
        LRESULT = ctypes.c_ssize_t
        PROC = ctypes.WINFUNCTYPE(LRESULT, w.HWND, w.UINT, w.WPARAM, w.LPARAM)

        class WNDCLASS(ctypes.Structure):
            _fields_ = [("style", w.UINT), ("proc", PROC), ("clsExtra", ctypes.c_int),
                        ("wndExtra", ctypes.c_int), ("instance", w.HINSTANCE), ("icon", w.HANDLE),
                        ("cursor", w.HANDLE), ("brush", w.HANDLE), ("menu", w.LPCWSTR),
                        ("name", w.LPCWSTR)]
        class DEVICE(ctypes.Structure):
            _fields_ = [("page", w.USHORT), ("usage", w.USHORT), ("flags", w.DWORD), ("target", w.HWND)]
        class HEADER(ctypes.Structure):
            _fields_ = [("type", w.DWORD), ("size", w.DWORD), ("device", w.HANDLE), ("wParam", w.WPARAM)]
        class MOUSE(ctypes.Structure):
            _fields_ = [("flags", w.USHORT), ("buttons", w.ULONG), ("raw", w.ULONG),
                        ("x", w.LONG), ("y", w.LONG), ("extra", w.ULONG)]
        class RAWINPUT(ctypes.Structure):
            _fields_ = [("header", HEADER), ("mouse", MOUSE)]

        user32.DefWindowProcW.argtypes = [w.HWND, w.UINT, w.WPARAM, w.LPARAM]
        user32.DefWindowProcW.restype = LRESULT
        user32.GetRawInputData.argtypes = [w.HANDLE, w.UINT, ctypes.c_void_p,
                                           ctypes.POINTER(w.UINT), w.UINT]
        user32.GetRawInputData.restype = w.UINT
        user32.CreateWindowExW.argtypes = [w.DWORD, w.LPCWSTR, w.LPCWSTR, w.DWORD, ctypes.c_int,
                                           ctypes.c_int, ctypes.c_int, ctypes.c_int, w.HWND,
                                           w.HMENU, w.HINSTANCE, w.LPVOID]
        user32.CreateWindowExW.restype = w.HWND
        user32.RegisterClassW.argtypes = [ctypes.POINTER(WNDCLASS)]
        kernel32.GetModuleHandleW.argtypes = [w.LPCWSTR]
        kernel32.GetModuleHandleW.restype = w.HMODULE

        def proc(hwnd, msg, wparam, lparam):
            if msg == 0x00FF:  # WM_INPUT
                data = RAWINPUT()
                size = w.UINT(ctypes.sizeof(data))
                n = user32.GetRawInputData(lparam, 0x10000003, ctypes.byref(data),
                                           ctypes.byref(size), ctypes.sizeof(HEADER))
                if n != 0xFFFFFFFF and data.header.type == 0 and not data.mouse.flags & 1:
                    move(data.mouse.x, data.mouse.y)
            return user32.DefWindowProcW(hwnd, msg, wparam, lparam)

        callback = PROC(proc)
        instance = kernel32.GetModuleHandleW(None)
        cls = WNDCLASS(proc=callback, instance=instance, name="KeyStageRawInput")
        user32.RegisterClassW(ctypes.byref(cls))
        hwnd = user32.CreateWindowExW(0, cls.name, "", 0, 0, 0, 0, 0, None, None, instance, None)
        device = DEVICE(1, 2, 0x100, hwnd)  # Maus, auch im Hintergrund
        if not hwnd or not user32.RegisterRawInputDevices(ctypes.byref(device), 1, ctypes.sizeof(DEVICE)):
            return
        ok.append(True)
        ready.set()
        msg = w.MSG()
        while user32.GetMessageW(ctypes.byref(msg), None, 0, 0) > 0:
            user32.DispatchMessageW(ctypes.byref(msg))
    except Exception as error:
        print("Hinweis: Raw Input nicht verfügbar:", error)
    finally:
        ready.set()

def start_listeners():
    from pynput import keyboard, mouse
    if WINDOWS:
        try:
            ctypes.windll.shcore.SetProcessDpiAwareness(2)
        except Exception:
            pass
    ready, ok = threading.Event(), []
    if WINDOWS:
        threading.Thread(target=raw_mouse_thread, args=(ready, ok), daemon=True).start()
        ready.wait(3)

    last = []
    def on_move(x, y):   # Ersatz, falls Raw Input nicht geht
        if last:
            move(x - last[0], y - last[1])
        last[:] = [x, y]

    def on_click(x, y, button, pressed):
        set_input(buttons, button.name.upper(), pressed)

    def on_scroll(x, y, dx, dy):
        global wheel_until
        wheel_until = time.monotonic() + 0.15

    if WINDOWS:
        kb = keyboard.Listener(win32_event_filter=key_filter)
    else:
        def press(k, down):
            vk = getattr(getattr(k, "value", k), "vk", None)
            if vk is not None:
                handle_key(vk, 0, down)
        kb = keyboard.Listener(on_press=lambda k: press(k, True), on_release=lambda k: press(k, False))
    kb.start()
    mouse.Listener(on_click=on_click, on_scroll=on_scroll, on_move=None if ok else on_move).start()

# ---------------- Webserver ----------------
@app.before_request
def only_local():
    # Fremde Webseiten dürfen weder mitlesen noch etwas ändern
    if request.host not in (f"{HOST}:{PORT}", f"localhost:{PORT}"):
        abort(403)
    origin = request.headers.get("Origin")
    if request.method == "POST" and origin and urlsplit(origin).netloc != request.host:
        abort(403)

@app.route("/")
def dashboard():
    return render_template("index.html", overlay=False)

@app.route("/overlay")
def overlay():
    return render_template("index.html", overlay=True)

@app.route("/api/state")
def get_state():
    global last_decay
    with lock:
        now = time.monotonic()
        factor = math.exp(-(now - last_decay) / 0.9)   # Maus gleitet zur Mitte zurück
        last_decay = now
        pos[0] *= factor
        pos[1] *= factor
        data = {"keys": active(keys, True), "buttons": active(buttons), "wheel": now < wheel_until,
                "x": round(pos[0], 4), "y": round(pos[1], 4), "config": config, "hits": hits, "last": last_hit}
        response = jsonify(data)
    response.headers["Cache-Control"] = "no-store"
    return response

@app.route("/api/config", methods=["POST"])
def set_config():
    data = request.get_json(silent=True) or {}
    with lock:
        for key, allowed in (("kb", ("white", "black", "pink")), ("rgb", ("soft", "purple", "ice", "rainbow", "off", "custom")),
                             ("fit", ("contain", "cover"))):
            if data.get(key) in allowed:
                config[key] = data[key]
        for key, low, high in (("dim", 20, 100), ("sens", 20, 300)):
            if isinstance(data.get(key), int):
                config[key] = max(low, min(high, data[key]))
        for key in ("theme", "layout", "letters", "shape", "skin", "padstyle", "under", "sound", "rim", "keycap", "keyfx", "decal"):
            value = data.get(key)
            if isinstance(value, str) and re.fullmatch(r"[a-z0-9]{1,16}", value):
                config[key] = value
        for key in ("cap", "text", "mod", "wasd", "press", "glow", "mrgb"):
            if data.get(key) == "" or is_color(data.get(key)):
                config[key] = data[key]
        paint = data.get("paint")
        if isinstance(paint, dict) and len(paint) <= 130:
            config["paint"] = {str(k)[:8]: v for k, v in paint.items() if is_color(v)}
        for key in ("sound_on", "cable", "fx", "keyglow", "kbglow", "fkeys"):
            if isinstance(data.get(key), bool):
                config[key] = data[key]
        for key, low, high in (("kbsize", 60, 110), ("mousesize", 60, 140), ("speed", 25, 300)):
            if isinstance(data.get(key), int):
                config[key] = max(low, min(high, data[key]))
        if data.get("capimg") == "":
            config["capimg"] = ""
        if isinstance(data.get("volume"), int):
            config["volume"] = max(0, min(100, data["volume"]))
        mat = data.get("mat")
        if isinstance(mat, str) and len(mat) == 7 and mat[0] == "#" and all(c in "0123456789abcdefABCDEF" for c in mat[1:]):
            config["mat"] = mat
        if isinstance(data.get("move"), bool):
            config["move"] = data["move"]
        save_config()
        return jsonify({"ok": True})

def is_color(value):
    return isinstance(value, str) and re.fullmatch(r"#[0-9a-fA-F]{6}", value) is not None

def image_type(head):
    if head.startswith(b"\x89PNG\r\n\x1a\n"): return "png"
    if head.startswith(b"\xff\xd8\xff"): return "jpg"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP": return "webp"

def remove_pads():
    for old in UPLOADS.glob("pad_*"):
        try: old.unlink()
        except OSError: pass

@app.route("/api/upload-pad", methods=["POST"])
def upload_pad(slot="pad"):
    file = request.files.get("image")
    if not file:
        return jsonify(ok=False, error="Keine Datei ausgewählt."), 400
    kind = image_type(file.stream.read(12))
    if not kind:
        return jsonify(ok=False, error="Bitte ein PNG-, JPG- oder WEBP-Bild verwenden."), 400
    file.stream.seek(0)
    UPLOADS.mkdir(parents=True, exist_ok=True)
    if slot == "pad":
        remove_pads()
    else:
        for old in UPLOADS.glob("capimg_*"):
            old.unlink(missing_ok=True)
    name = f"{slot}_{int(time.time() * 1000)}.{kind}"
    file.save(UPLOADS / name)
    with lock:
        config[slot] = name
        save_config()
    return jsonify(ok=True)

@app.route("/api/upload-capimg", methods=["POST"])
def upload_cap_image():
    return upload_pad("capimg")

@app.route("/api/remove-pad", methods=["POST"])
def remove_pad():
    remove_pads()
    with lock:
        config["pad"] = ""
        save_config()
    return jsonify(ok=True)

@app.route("/pad/<name>")
def pad(name):
    return send_from_directory(UPLOADS, name)

@app.errorhandler(413)
def too_large(_):
    return jsonify(ok=False, error="Das Bild ist größer als 10 MB."), 413

def message(text):
    if WINDOWS:
        ctypes.windll.user32.MessageBoxW(None, text, "KeyStage", 0x40)
    else:
        print(text)

def selftest():
    """Prüft beim Bauen, ob alle Dateien und Bibliotheken in der App stecken."""
    client = app.test_client()
    for path in ("/", "/overlay", "/static/extras.js", "/static/plus.js"):
        assert client.get(path, base_url=URL).status_code == 200, path
    if WINDOWS:
        import clr, webview                  # noqa: F401
        from pynput import keyboard, mouse   # noqa: F401

def main():
    if "--selftest" in sys.argv:
        selftest()
        return
    with socket.socket() as s:
        if s.connect_ex((HOST, PORT)) == 0:
            message("KeyStage läuft bereits (oder ein anderes Programm nutzt Port 8765).")
            return
    try:
        import webview
        start_listeners()
        logging.getLogger("werkzeug").setLevel(logging.ERROR)
        threading.Thread(target=app.run, daemon=True,
                         kwargs={"host": HOST, "port": PORT, "threaded": True}).start()
        webview.create_window("KeyStage", URL, width=1280, height=880, min_size=(900, 600),
                              background_color="#09090e")
        webview.start(gui="edgechromium" if WINDOWS else None)
    except Exception as error:
        message(f"KeyStage konnte nicht starten:\n{error}")
        raise

if __name__ == "__main__":
    main()
