"""Pre-record every line with neural voices (edge-tts) into public/audio.  Usage: npm run voices

  en       en-GB-LibbyNeural   teacher, normal
  slow     en-GB-LibbyNeural   teacher, slow (dictation)
  alya     en-GB-MaisieNeural  child voice (About Me)
  alyaslow en-GB-MaisieNeural  child voice, slow
  tr       tr-TR-EmelNeural    Turkish
Clips that already exist are reused.
"""
import asyncio, hashlib, json, sys
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "audio"
VOICES = {
    "en": ("en-GB-LibbyNeural", "-10%"),
    "slow": ("en-GB-LibbyNeural", "-38%"),
    "alya": ("en-GB-MaisieNeural", "-8%"),
    "alyaslow": ("en-GB-MaisieNeural", "-35%"),
    "tr": ("tr-TR-EmelNeural", "-5%"),
}


def too_short(voice, text, path):
    """the voice service sometimes cuts a clip off ("Stand on one leg!" came back as "Stand on")"""
    sec = path.stat().st_size / 6000  # 48 kbit/s mp3
    need = 0.25 + 0.042 * len(text) * (1.6 if voice in ("slow", "alyaslow") else 1)
    return sec < need


async def gen(sem, voice, text, path):
    async with sem:
        name, rate = VOICES[voice]
        for attempt in range(6):
            try:
                # after two short tries, end the sentence with a full stop: the service cuts "!" lines more often
                say = text if attempt < 2 else text.rstrip("!") + "."
                await edge_tts.Communicate(say, name, rate=rate).save(str(path))
                if too_short(voice, text, path) and attempt < 5:
                    await asyncio.sleep(1)
                    continue
                return True
            except Exception as e:
                if attempt == 5:
                    print("FAILED", voice, text, e, file=sys.stderr)
                    return False
                await asyncio.sleep(1.5)


async def main():
    lines = json.loads((ROOT / "tools" / "voice-lines.json").read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    manifest, jobs = {}, []
    sem = asyncio.Semaphore(6)
    for ln in lines:
        v, t = ln["voice"], ln["text"].strip()
        fn = f"{v}_{hashlib.sha1(f'{v}|{t}'.encode()).hexdigest()[:12]}.mp3"
        manifest[f"{v}|{t}"] = fn
        p = OUT / fn
        if not p.exists() or p.stat().st_size < 800 or too_short(v, t, p):
            jobs.append(gen(sem, v, t, p))
    print(f"{len(lines)} lines, {len(jobs)} to record")
    res = await asyncio.gather(*jobs)
    manifest = {k: f for k, f in manifest.items() if (OUT / f).exists()}
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=0), encoding="utf-8")
    print("recorded", sum(1 for r in res if r), "failed", sum(1 for r in res if not r))


asyncio.run(main())
