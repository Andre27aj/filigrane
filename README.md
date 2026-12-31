<div align="center">

<sub>**Français** · [English](README.en.md)</sub>

<img src="icone.svg" width="96" alt="Icône de Filigrane">

# Filigrane

**Vérifie un texte en français : traces d'IA, grammaire, plagiat.**<br>
Gratuit, sans compte, et ton texte n'est envoyé à aucun serveur.

**[Ouvrir Filigrane](https://filigrane.ajoaquim.com)** · **[La fiche en une page (PDF)](fiche.pdf)**

<img src="docs/capture.png" width="820" alt="Filigrane : un texte d'exemple surligné et le résultat du détecteur">

</div>

## Ce que fait Filigrane

Colle un texte, ou dépose un PDF ou un fichier Word. Un fichier Word s'affiche avec sa mise en page, et les passages sont surlignés dedans.

| | | Ollama |
|---|---|---|
| **Traces d'IA** | Un détecteur spécialisé en français surligne les passages suspects, à partir de 50 mots. Les marques cachées dans le texte sont signalées à part. | Non |
| **Grammaire** | Une IA installée chez toi propose des corrections. Tu acceptes ou tu refuses chacune d'elles. | Oui |
| **Nettoyer** | Enlève les traces de copier-coller sans toucher aux phrases, puis propose un style plus simple si tu veux. | Pour le style |
| **Plagiat** | Ton texte est comparé aux sources que tu ajoutes. Pour le web, des phrases sont prêtes à chercher en un clic. | Non |

> **Un indice, jamais une preuve.** Le détecteur peut accuser à tort un texte humain, surtout s'il est très scolaire, et laisser passer un texte d'IA bien retravaillé. N'accuse personne sur un score : vérifie les sources et parle avec l'auteur.

## Filigranes des IA

| Marque | Lisible ici ? |
|---|---|
| Caractères invisibles et messages cachés | Oui |
| Codes laissés par ChatGPT, Gemini, Claude ou Grok dans un copier-coller | Oui |
| Lettres d'un autre alphabet qui imitent les nôtres | Oui |
| Fichiers Word et PDF : liens signés par une IA, texte masqué, programme de création, temps d'édition | Oui |
| Texte collé depuis la page de ChatGPT, Gemini ou Claude | Oui, si le code de la page est copié avec |
| Filigranes statistiques : SynthID (Gemini), textGrain (ChatGPT), filigrane de Claude | Non |

Les filigranes statistiques sont cachés dans le choix des mots. Il faut la clé secrète du fabricant pour les lire. OpenAI et Anthropic réservent leur détecteur de texte à des [organismes](https://help.openai.com/en/articles/8912793-provenance-signals-in-content-processed-by-openai-tools) [agréés](https://support.claude.com/en/articles/16266773-how-claude-marks-ai-generated-content).

## Activer la grammaire

1. Installe [Ollama](https://ollama.com), un logiciel gratuit, puis ouvre-le.
2. Autorise le site : copie la commande de la page « Installer », colle-la dans le terminal, puis quitte et rouvre Ollama.
3. Télécharge une IA avec le bouton de la même page. Le point en haut de l'écran devient vert.
4. Colle ton texte et clique sur « Corriger le texte ».

| Mémoire vive | IA conseillée |
|---|---|
| 4 Go ou moins | Qwen 3.5 2B |
| 8 Go | Gemma 4 E2B |
| 16 Go | Gemma 4 12B |
| 32 Go ou plus | Gemma 4 26B |

## Ce qui reste chez toi

- L'analyse se fait dans le navigateur, et la grammaire passe par l'Ollama de ton ordinateur.
- Le détecteur se télécharge une seule fois depuis Hugging Face (164 Mo), puis reste dans le navigateur.
- Si tu cherches une phrase sur le web, seule cette phrase part vers le moteur de recherche.

## Lancer en local

```bash
git clone https://github.com/Andre27aj/filigrane.git
cd filigrane
python3 serveur.py
```

La page s'ouvre sur http://localhost:8420. N'ouvre pas `index.html` par double-clic : le navigateur et Ollama le bloquent.

## Le code

Du HTML, du CSS et du JavaScript, sans framework ni étape de build.

| Fichier | Rôle |
|---|---|
| `js/detecteur.worker.js` | Détecteur Teneur, avec ONNX Runtime Web |
| `js/ollama.js`, `js/correction.js` | Dialogue avec Ollama et corrections proposées |
| `js/marques.js` | Filigranes et traces cachées (tests : `node --test tests/marques.test.mjs`) |
| `js/provenance.js` | Indices du fichier et du copier-coller (tests : `node --test tests/provenance.test.mjs`) |
| `js/nettoyage.js` | Nettoyage des traces et contrôle des réécritures (tests : `node --test tests/nettoyage.test.mjs`) |
| `js/plagiat.js` | Comparaison aux sources |
| `js/document.js` | Affichage des fichiers Word avec leur mise en page (docx-preview) |
| `js/fichiers.js` | Lecture des PDF et des fichiers Word |
| `js/regles.js`, `js/indices.js` | Fautes et mesures de style repérées sans IA |
| `js/contenu.js` | Instructions données à l'IA, modèles conseillés, texte d'exemple |
| `js/fiches.js` | Page « Comprendre » |
| `js/mesures.js` | Résultats des essais de « Choisir son IA » |

### Mettre en ligne

Le site est servi par un Worker Cloudflare : `npx wrangler deploy`. Pour ta propre version, change le nom et le domaine dans `wrangler.jsonc`. Garde `_headers` à la racine : il règle la sécurité et accélère le détecteur.

## Licences

- Le code de Filigrane est sous licence MIT, voir [LICENSE](LICENSE). Elle ne couvre ni le détecteur ni les autres composants ci-dessous.
- Le détecteur [Teneur 1.0-S](https://huggingface.co/IntelligencesOuvertes/teneur-french-ai-detector-1.0-S), par Intelligences Ouvertes, est sous licence [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.fr) : pas d'usage commercial sans l'accord de ses auteurs.
- Les autres composants (ONNX Runtime Web, PDF.js, Mammoth, docx-preview, JSZip, polices) sont détaillés dans [LICENCES.txt](LICENCES.txt).
