<div align="center">

<sub>[Français](README.md) · **English**</sub>

<img src="icone.svg" width="96" alt="Filigrane icon">

# Filigrane

**Checks a French text for AI traces, grammar and plagiarism.**<br>
Free, no account, and your text is never sent to a server.

**[Open Filigrane](https://filigrane.ajoaquim.com)** · **[One-page guide (PDF, in French)](fiche.pdf)**

<img src="docs/capture.png" width="820" alt="Filigrane: a highlighted sample text and the detector's result">

</div>

The interface is in French, and the detector is made for French texts.

## What Filigrane does

Paste a text, or drop a PDF or Word file. Word files keep their layout, and passages are highlighted inside them.

| | | Ollama |
|---|---|---|
| **AI traces** | A detector specialized in French highlights suspicious passages, from 50 words up. Marks hidden in the text are reported separately. | No |
| **Grammar** | An AI installed on your machine suggests corrections. You accept or reject each one. | Yes |
| **Clean up** | Removes copy-paste traces without touching the sentences, then suggests a simpler style if you want. | For style |
| **Plagiarism** | Your text is compared with the sources you add. For the web, sentences are ready to search in one click. | No |

> **A hint, never proof.** The detector can wrongly flag a human text, especially a very academic one, and miss an AI text that was carefully reworked. Don't accuse anyone based on a score: check the sources and talk to the author.

## AI watermarks

| Mark | Readable here? |
|---|---|
| Invisible characters and hidden messages | Yes |
| Codes left by ChatGPT, Gemini, Claude or Grok when copying and pasting | Yes |
| Letters from another alphabet that imitate ours | Yes |
| Word and PDF files: links signed by an AI, hidden text, creation software, editing time | Yes |
| Text pasted from the ChatGPT, Gemini or Claude page | Yes, if the page's code is copied with it |
| Statistical watermarks: SynthID (Gemini), textGrain (ChatGPT), Claude's watermark | No |

Statistical watermarks are hidden in the choice of words. Reading them takes the maker's secret key. OpenAI and Anthropic reserve their text detectors for [approved](https://help.openai.com/en/articles/8912793-provenance-signals-in-content-processed-by-openai-tools) [organizations](https://support.claude.com/en/articles/16266773-how-claude-marks-ai-generated-content).

## Turn on grammar

1. Install [Ollama](https://ollama.com), a free program, then open it.
2. Allow the site: copy the command from the "Installer" page, paste it in the terminal, then quit and reopen Ollama.
3. Download an AI with the button on the same page. The dot at the top of the screen turns green.
4. Paste your text and click "Corriger le texte" (Correct the text).

| Memory | Suggested AI |
|---|---|
| 4 GB or less | Qwen 3.5 2B |
| 8 GB | Gemma 4 E2B |
| 16 GB | Gemma 4 12B |
| 32 GB or more | Gemma 4 26B |

## What stays with you

- The analysis runs in the browser, and grammar goes through Ollama on your computer.
- The detector is downloaded once from Hugging Face (164 MB), then stays in the browser.
- If you search a sentence on the web, only that sentence goes to the search engine.

## Run it locally

```bash
git clone https://github.com/Andre27aj/filigrane.git
cd filigrane
python3 serveur.py
```

The page opens at http://localhost:8420. Don't open `index.html` by double-clicking: the browser and Ollama block it.

## The code

HTML, CSS and JavaScript, with no framework and no build step.

| File | Role |
|---|---|
| `js/detecteur.worker.js` | Teneur detector, with ONNX Runtime Web |
| `js/ollama.js`, `js/correction.js` | Ollama client and suggested corrections |
| `js/marques.js` | Watermarks and hidden traces (tests: `node --test tests/marques.test.mjs`) |
| `js/provenance.js` | Clues from the file and from copy-paste (tests: `node --test tests/provenance.test.mjs`) |
| `js/nettoyage.js` | Trace cleanup and rewrite checks (tests: `node --test tests/nettoyage.test.mjs`) |
| `js/plagiat.js` | Comparison with sources |
| `js/document.js` | Displays Word files with their layout (docx-preview) |
| `js/fichiers.js` | Reads PDF and Word files |
| `js/regles.js`, `js/indices.js` | Mistakes and style measures found without AI |
| `js/contenu.js` | Instructions given to the AI, suggested models, sample text |
| `js/fiches.js` | "Comprendre" (Understand) page |
| `js/mesures.js` | Test results shown in "Choisir son IA" (Choose your AI) |

### Deploy

The site is served by a Cloudflare Worker: `npx wrangler deploy`. For your own version, change the name and domain in `wrangler.jsonc`. Keep `_headers` at the root: it handles security and speeds up the detector.

## Licenses

- Filigrane's own code is under the MIT license, see [LICENSE](LICENSE). It doesn't cover the detector or the other components below.
- The [Teneur 1.0-S](https://huggingface.co/IntelligencesOuvertes/teneur-french-ai-detector-1.0-S) detector, by Intelligences Ouvertes, is licensed under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/): no commercial use without its authors' permission.
- The other components (ONNX Runtime Web, PDF.js, Mammoth, docx-preview, JSZip, fonts) are listed in [LICENCES.txt](LICENCES.txt).
