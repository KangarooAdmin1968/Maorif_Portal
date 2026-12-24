# Barscha Voice — Alternatives Research & Samples

Experimental alternatives to the rejected base Meta MMS voice
(`../test/` — kept untouched as fallback). Goal: warm, friendly,
young female child-like voice (~8–12 character age), native Tajik
Cyrillic pronunciation.

**Nothing here is selected or integrated. User review required.**

## Generated samples (local, listen now)

### A. `mms-female/` — Timathk/mms-tts-tgk-female-finetuned

- **Source:** HuggingFace community fine-tune of `facebook/mms-tts-tgk`
  (VITS, 36M params), tuned toward a female Tajik speaker.
- **Language support:** Native `tgk` tokenizer — all six Cyrillic
  letters (ӯ қ ғ ҳ ҷ ӣ) fully covered, same as base MMS.
- **Settings:** `seed=42`, `speaking_rate=0.95`, `noise_scale=0.45`,
  `noise_scale_duration=0.6`. 16 kHz mono. WAV masters + OGG + MP3.
- **Duration:** 3.2–6.4 s per clip (slower, softer delivery than base).
- **License:** ⚠ **Not declared on the model card.** Base MMS is
  CC-BY-NC-4.0 (non-commercial) — the fine-tune inherits that risk.
  Fine for this experiment; NOT cleared for production/commercial use.
- **Limitations:** VITS engine is still robotic-adjacent (same
  architecture as rejected base); adult voice, not child-like;
  quieter peaks (0.32–0.47). Judge by ear.

### B. `mms-female-pitched/` — same model, +18% rate/pitch shift

- Derived from A by resampling (`RATE=1.18`, tape-speed style shift —
  faster AND higher pitch) to approximate a younger vocal character.
- Same license/status caveats as A. Standard vocal-design technique;
  no voice cloning involved.
- Expect: brighter/younger timbre, slightly chipmunk-tendency at edges.

## Verified options — NOT yet sampled

### C. ElevenLabs Eleven v4 (cloud service) — STRONGEST on paper

- **Tajik support: verified** — official docs list `Tajik (tg)` among
  Eleven v4's 90+ languages, `language_code="tg"`.
- Voice library has many warm/young-sounding female voices; styles
  and speed controls. One voice can be fixed for consistency.
- **Cost:** free tier ~10k credits/month (enough to test all six
  scripts); **commercial usage requires a paid plan** (Starter ~$5/mo).
- **Requires:** API key / account — cannot generate without your
  credentials. Output → MP3/WAV download → our OGG/MP3 pipeline.

### D. SaidzodaEng/orpheus-tajik-tts (HuggingFace, Apache-2.0)

- Orpheus-3B LLM-based TTS fine-tuned **for Tajik** — expressive,
  emotionally controllable generation (unlike VITS).
- **License: Apache-2.0** — the cleanest licensing of any option.
- **Limitations:** 3B model needs the Orpheus inference stack
  (llama backend + SNAC decoder); CPU-only generation would be slow
  (~minutes per clip) and setup-heavy. Feasible on this machine but
  needs a dedicated setup session. Voice gender/age: unknown until
  tested — includes `roundtrip_wer.json` (author measured WER).

### E. Human voice recording (Tajik-speaking female)

- Only path to a genuinely natural, warm, child-appropriate voice
  with full rights. Local Tajik voice actors / dubbing studios;
  six ~3-second lines ≈ small session, low cost.
- For a child actor: parent/guardian consent + simple buyout
  agreement required (as you specified).
- Deliverable: WAV masters → same `cutout`-style OGG/MP3 pipeline.

### F. Narro Reader (reference only)

- Consumer iOS/Android reader app with **5 real Tajik neural voices**
  (Firdavs, Rustam, Daler, Farrukh, Jamshed) — proof that native-
  quality Tajik TTS voices exist, but voices are locked inside the
  app; not licensed/extractable for our use. Reference only.

## Verified NO Tajik support (rejected)

| Engine | Result |
|---|---|
| Microsoft/Azure + Edge TTS | 309 voices, **0 `tg`** (verified via `edge_tts.list_voices()`) |
| Google Cloud TTS / gTTS | No `tg` in language list (verified) |
| Piper TTS | ~40 languages (incl. fa, kk, ne) — **no tg** (verified voice list) |
| TTSMaker | API language list ends at `sw` — **no tg** (verified docs) |
| Yandex SpeechKit | No Tajik |
| eSpeak-NG | No Tajik voice; formant synthesis anyway (worse than MMS) |
| Coqui XTTS / Kokoro / Silero / Bark | No Tajik support |
| Persian (fa) voices reading Tajik | Script (Arabic vs Cyrillic) + phonology (ӯ) mismatch — would sound foreign-accented; rejected |

### Unverified

- **Narakeet** — claims 115 languages, site blocked (403) for
  verification; no confirmed Tajik voice. Paid service anyway.
- **Giggy.ai** — advertises a Tajik voice library (incl. young-adult
  females: Шурохтон Бостр, Самира Худойини, Сарвара Раҳимова).
  Paid voiceover service; licensing terms unverified.

## Recommendation

1. **Listen to `mms-female/` and `mms-female-pitched/`** — if either
   clears your quality bar, we have a free local path (with a license
   caveat to resolve).
2. If not: **ElevenLabs v4 (tg)** is the most promising next test —
   one free-tier session with your account produces all six samples
   in minutes with far more expressive control.
3. **Orpheus-tajik-tts** is the best *licensing-clean* synthetic path
   (Apache-2.0) if we're willing to spend a setup session.
4. **Human recording** remains the gold standard and the only true
   "child-like" option with proper consent.
