/* Résultats de nos essais, décembre 2026. Deux textes de 23 fautes et un texte sans faute, sur 2 cœurs et 8 Go. */
export const MESURES = {
  grammaire: [{ id: 'gemma4:e2b', ok: 23, tot: 23, faux: 0, s: 17 }, { id: 'qwen3.5:4b', ok: 22, tot: 23, faux: 0, s: 46 }, { id: 'ministral-3:3b', ok: 21, tot: 23, faux: 1, s: 32 }, { id: 'qwen3.5:2b', ok: 20, tot: 23, faux: 0, s: 17 }],
  detection: [['Teneur (dans Filigrane)', '150 sur 150', '2 sur 150'], ['Gemma 4 E2B', '0 sur 20', '3 sur 20'], ['Ministral 3 3B', '0 sur 20', '0 sur 20']]
};
