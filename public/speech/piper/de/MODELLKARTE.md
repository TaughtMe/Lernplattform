# Deutsche Lernraum-Stimme: Piper Thorsten (mittel)

- Quelle: <https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten/medium>,
  Revision `f91ed70ea42ea6cd64ed84e69e1d005dade0b9d7`.
- Dateien: `de_DE-thorsten-medium.onnx` (63 221 984 Byte, SHA-256
  `fd270eb3d1ebf91d763f8a0f949b1b1bebdfefaea18c3aaf8577dd34536e064f`), mit
  `split -n 3 -d -a 1 --numeric-suffixes=1` geteilt in `model.part1.onnx` bis `model.part3.onnx`
  (Cloudflare liefert höchstens 25 MiB je Datei aus). `config.json` ist
  `de_DE-thorsten-medium.onnx.json` unverändert.
- Lizenz: Modell MIT (`rhasspy/piper-voices`); Sprachaufnahmen Thorsten-Voice
  (<https://github.com/thorstenMueller/Thorsten-Voice>), Thorsten Müller, CC0.
- Ein Sprecher, 22 050 Hz, Vorgaben `noise_scale` 0,5, `length_scale` 1,0, `noise_w` 0,333.
- Eingabe wie Piper 1.5: eSpeak-NG-Lautschrift (Lernraum-Phonemizer, Stimme `de`), Unicode-NFD,
  Doppelvokale aus `vowel_clusters` als ein Zeichen. Umsetzung: `src/speech/model/piper.ts`.
- Lernraum hängt an einzeln vorgelesene Wörter ein „!“ an (Entscheidung 97).

## Modellkarte des Originals

```
# Model card for thorsten (medium)

* Language: de_DE (German, Germany)
* Speakers: 1
* Quality: medium
* Samplerate: 22,050Hz

## Dataset

* URL: https://github.com/thorstenMueller/Thorsten-Voice
* License: CC0

## Training

Finetuned from the rdh base model (medium quality; nl_BE, one Flemish speaker, CC0), with MRD and SDP.

Default inference settings are noise_scale 0.5 and noise_w 0.333.

Requires Piper 1.5 or higher.
```
