"""Generate the game's Bangla voice lines with Gemini text-to-speech.

Usage (Windows PowerShell):
    $env:GEMINI_API_KEY = "<your key>"      # or put GEMINI_API_KEY=... in a .env file next to this repo
    python tools/make_voices.py             # writes voices/<key>.wav (+ _2, _3 variants)
    python tools/make_voices.py --only dhor # regenerate one line set

Then run `bash build` (or ask Claude) and the clips are embedded in index.html.
Only the Python standard library is used.
"""
import base64, json, os, pathlib, sys, time, urllib.request, urllib.error, wave

HERE = pathlib.Path(__file__).resolve().parent
# inside the repo (tools/) write to <repo>/voices; run on its own, write next to the script
ROOT = HERE.parent if (HERE.parent / "src").exists() else HERE
OUT = ROOT / "voices"

# key -> (speaker voice, how it should sound, [lines]) — keys match src/voice.js
LINES = {
    "escape":   ("Algenib", "a panicked middle-aged Dhaka man shouting at the top of his voice", ["লালু পালাইছে!", "গরু পালাইছে রে!"]),
    "dhor":     ("Algenib", "an out-of-breath man chasing his runaway cow, shouting", ["ধর! ধর!", "ধর ধর ধর!", "আটকাও আটকাও!"]),
    "tham":     ("Algenib", "an exasperated man yelling at his cow", ["লালু থাম!", "ওই লালু, থাম!"]),
    "show":     ("Algenib", "a proud man showing off his new Eid cow to neighbours, cheerful", ["দেখেন ভাই, আমার কোরবানির গরু!"]),
    "caught":   ("Algenib", "a tired but triumphant man who finally caught his cow, panting", ["ধরছি! পাইছি!"]),
    "video":    ("Leda", "an excited teenage boy in a Dhaka lane", ["ভিডিও কর! ভিডিও কর!"]),
    "pagla":    ("Leda", "a teenage boy laughing and shouting in amazement", ["লালু পাগল হইয়া গেছে!"]),
    "fuchka":   ("Fenrir", "a street fuchka seller wailing in comic despair", ["আমার ফুচকা!", "হায় হায়, আমার ফুচকা!"]),
    "cha":      ("Enceladus", "a tea-stall owner, annoyed", ["চা পইড়া গেল!"]),
    "live":     ("Puck", "an over-excited Facebook live streamer talking fast", ["হ্যালো ফ্রেন্ডস, আমি এখন লাইভে আছি!", "লাইক দেন, শেয়ার দেন!"]),
    "reporter": ("Kore", "a serious TV news reporter speaking quickly into a microphone", ["আমরা এখন সরাসরি চলে যাচ্ছি ঘটনাস্থলে!"]),
    "dalal":    ("Orus", "a smooth-talking cattle-market middleman", ["ভাই, গরু বেচবেন?", "দাম কত ভাই?"]),
    "hawker":   ("Enceladus", "a jhalmuri hawker calling out loudly in a sing-song way", ["ঝালমুড়ি! ঝালমুড়ি!"]),
    "police":   ("Charon", "a stern policeman shouting through a megaphone", ["থামো! থামো!"]),
    "oimia":    ("Fenrir", "an angry rickshaw puller shouting", ["ওই মিয়া, দেইখা চলেন!"]),
    "bus":      ("Zubenelgenubi", "a Dhaka bus helper calling passengers rapidly", ["গাবতলী! গাবতলী! আরিচা!"]),
}
MODELS = ["gemini-2.5-flash-preview-tts", "gemini-2.5-pro-preview-tts"]
API = "https://generativelanguage.googleapis.com/v1beta/models"


def api_key():
    k = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if not k:
        for env in (ROOT / ".env", ROOT.parent / ".env"):
            if env.exists():
                for line in env.read_text(encoding="utf-8").splitlines():
                    if line.strip().startswith(("GEMINI_API_KEY=", "GOOGLE_API_KEY=")):
                        k = line.split("=", 1)[1].strip().strip('"').strip("'")
    if not k:
        sys.exit("GEMINI_API_KEY is not set. In PowerShell: $env:GEMINI_API_KEY = \"...\"")
    return k


def post(url, body, key):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": key})
    with urllib.request.urlopen(req, timeout=90) as r:
        return json.load(r)


def tts_models(key):
    """Prefer the known TTS models; fall back to any model whose name says tts."""
    try:
        req = urllib.request.Request(f"{API}?pageSize=200", headers={"x-goog-api-key": key})
        names = [m["name"].split("/")[-1] for m in json.load(urllib.request.urlopen(req, timeout=30)).get("models", [])]
        found = [n for n in names if "tts" in n]
        return [m for m in MODELS if m in found] + [n for n in found if n not in MODELS] or MODELS
    except Exception:
        return MODELS


def speak(text, voice, style, key, models):
    prompt = f"Say this in natural colloquial Bangladeshi Bengali (Dhaka accent), as {style}. Say only the words: {text}"
    body = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}},
    }
    last = None
    for model in models:
        for attempt in range(4):
            try:
                data = post(f"{API}/{model}:generateContent", body, key)
                part = data["candidates"][0]["content"]["parts"][0]["inlineData"]
                return base64.b64decode(part["data"]), part.get("mimeType", "")
            except urllib.error.HTTPError as e:
                body = e.read().decode("utf-8", "ignore")
                last = f"{model}: HTTP {e.code} {body[:200]}"
                if e.code == 429:
                    if "PerDay" in body or "per day" in body.lower():
                        raise DailyLimit()  # today's free quota is used up: stop, try again tomorrow
                    time.sleep(20 * (attempt + 1)); continue  # per-minute limit: wait and retry
                break
            except Exception as e:
                last = f"{model}: {e}"; break
    raise RuntimeError(last)


class DailyLimit(Exception):
    pass


def save_wav(path, pcm, mime):
    rate = 24000
    if "rate=" in mime:
        rate = int(mime.split("rate=")[1].split(";")[0])
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(pcm)


def main():
    only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else None
    key = api_key(); models = tts_models(key)
    OUT.mkdir(exist_ok=True)
    print("models:", ", ".join(models))
    ok = fail = 0
    for name, (voice, style, lines) in LINES.items():
        if only and name != only:
            continue
        for i, text in enumerate(lines):
            f = OUT / (name + (f"_{i + 1}" if i else "") + ".wav")
            if f.exists() and not only:
                print("skip (exists)", f.name); continue
            try:
                pcm, mime = speak(text, voice, style, key, models)
                save_wav(f, pcm, mime); ok += 1
                print("ok  ", f.name, "-", text)
            except DailyLimit:
                print(f"\nToday's free Gemini voice limit is used up after {ok} new clips.")
                print("Run the same command again tomorrow: finished clips are kept and skipped.")
                return
            except Exception as e:
                fail += 1; print("FAIL", f.name, "-", e)
            time.sleep(7)  # stay under the free-tier requests-per-minute limit
    print(f"done: {ok} made, {fail} failed. Files are in {OUT}")


if __name__ == "__main__":
    main()
