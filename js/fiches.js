/* Page « Comprendre ». Contenu écrit à la main, sans donnée extérieure. */
export const FICHES = `
<h1>Comprendre ce que tu lis</h1>
<p class="chapo">Des fiches courtes pour relire un texte toi-même, avec ou sans IA.</p>

<h2>Repérer un texte écrit par une IA</h2>
<p>Aucun de ces signes ne suffit seul. Cherche-en plusieurs au même endroit, et demande-toi si la personne écrit d'habitude comme ça.</p>
<div class="fiches">
<details open><summary>La syntaxe : des phrases trop régulières</summary>
<p>Une IA aligne souvent des phrases de même longueur et de même forme. Une personne alterne : une longue, une courte, une bancale.</p>
<div class="duo"><div><b>Très régulier</b><p>L'organisation permet de gagner du temps. La rigueur garantit de bons résultats. La motivation favorise la réussite.</p></div><div><b>Plus vivant</b><p>Je m'organise mal. Enfin, mieux qu'avant : depuis que je note tout le dimanche soir, j'ai arrêté de rendre mes TD à minuit.</p></div></div>
<p>À surveiller aussi : les énumérations par trois, « non seulement… mais aussi », « ce n'est pas X, c'est Y », et les fins de phrase en « permettant ainsi de… ».</p></details>
<details><summary>La manière de parler : un ton qui ne bouge jamais</summary>
<p>Le texte reste poli, positif et prudent du début à la fin. Il ne prend pas parti, n'hésite pas, ne s'agace pas. Dans un texte personnel, cherche les traces de quelqu'un : un avis, un souvenir, une expression à lui, un détail inutile.</p></details>
<details><summary>Le vocabulaire : des mots qui sonnent bien sans rien dire</summary>
<p>« Rôle crucial », « véritable levier », « en constante évolution », « au cœur des enjeux ». Fais le test : enlève la phrase. Si le paragraphe ne perd rien, elle était creuse. Beaucoup de gens écrivent aussi comme ça à l'école, donc ça ne prouve rien.</p></details>
<details><summary>Le contenu : aucun détail qu'on peut vérifier</summary>
<p>Pas de nom, de date, de lieu ni de chiffre, ou alors des chiffres sans source. Vérifie les références citées : une IA peut inventer un livre ou un article qui paraît vrai. C'est l'un des signes les plus solides, parce qu'il se contrôle.</p></details>
<details><summary>Les ruptures : un passage qui ne ressemble pas au reste</summary>
<p>Un paragraphe sans faute au milieu d'un texte qui en a beaucoup, un mot savant jamais réutilisé, un « tu » qui devient « vous ». La rupture peut venir d'une IA, d'un copier-coller, ou d'un ami qui a relu.</p></details>
</div>

<h2>Les filigranes des IA</h2>
<div class="fiches">
<details><summary>Ce que Filigrane sait lire</summary>
<p>Les caractères invisibles, les messages cachés dans le texte, les lettres d'un autre alphabet qui imitent les nôtres, et les codes que ChatGPT, Gemini, Claude ou Grok laissent parfois dans une réponse copiée. Ces marques sont vraiment dans le texte : tu peux les voir et les vérifier.</p>
<p>Avec un fichier Word ou un PDF, il regarde aussi les liens signés par une IA, le texte masqué ou écrit en blanc, le programme qui a créé le fichier et le temps d'édition. Si tu colles un texte depuis la page de ChatGPT, Gemini ou Claude, il peut reconnaître le code de cette page. Ouvre donc le fichier d'origine plutôt qu'une copie du texte.</p></details>
<details><summary>Ce que personne d'autre que le fabricant ne peut lire</summary>
<p>Gemini (SynthID), ChatGPT (textGrain) et Claude peuvent marquer leurs textes en favorisant certains mots, selon un calcul secret. Le texte paraît normal, et il faut la clé du fabricant pour retrouver la marque. En décembre 2026, OpenAI et Anthropic réservent leur détecteur de texte à des organismes agréés, et le détecteur public de Google ne prend que les images, les vidéos et le son.</p>
<p>Méfie-toi d'un site qui promet de lire ces filigranes : sans la clé, il devine d'après le style, comme n'importe quel détecteur.</p></details>
<details><summary>Aucune marque ne veut pas dire « écrit par un humain »</summary>
<p>Beaucoup de textes d'IA n'ont aucune marque lisible, et une marque s'efface en recopiant à la main. À l'inverse, un caractère invisible peut venir de Word ou d'un site web. Le code laissé par une IA est l'indice le plus solide.</p></details>
</div>

<h2>Lire le résultat du détecteur</h2>
<div class="fiches">
<details><summary>Ce que le résultat veut dire</summary>
<p>« Rien de suspect » veut dire que le détecteur n'a rien trouvé, pas que le texte est humain à coup sûr. « Retouché » veut dire qu'il pense lire un mélange. Le pourcentage estime la part de mots écrits par une IA. Ce n'est pas une probabilité d'être coupable.</p></details>
<details><summary>Est-ce qu'il repère Claude ?</summary>
<p>Souvent, grâce au style, sans lire son filigrane. Dans un petit essai, il a repéré 8 textes sur 8 écrits par Claude Opus 5.6 : dissertation, mail, récit, avis familier, faux texte d'élève. Il n'a accusé aucun des 4 extraits de Wikipédia de 2019. C'est trop peu pour garantir un taux, et un texte réécrit à la main peut passer.</p></details>
<details><summary>Il peut se tromper</summary>
<p>Sur 150 textes humains publics, il en a accusé 2 à tort, tous deux universitaires. Ses auteurs annoncent jusqu'à 6 % d'erreurs sur ce genre de textes. Un style très scolaire ou très neutre augmente le risque. À l'inverse, un texte d'IA bien repris à la main peut passer.</p></details>
<details><summary>Tu corriges une copie</summary>
<p>N'accuse jamais sur un score. Compare avec d'autres textes de la même personne, vérifie les sources, puis parle avec elle : demande-lui d'expliquer un passage ou de raconter comment elle a travaillé.</p></details>
<details><summary>On t'accuse à tort</summary>
<p>Montre ton travail : l'historique des versions dans Word ou Google Docs, tes brouillons, tes notes, les pages que tu as consultées. Propose d'expliquer ton texte à l'oral. Rappelle qu'un détecteur donne un indice et pas une preuve.</p></details>
<details><summary>Pourquoi un autre outil donne un autre score</summary>
<p>Chaque outil a son propre modèle, ses propres sources et ses propres seuils. Filigrane ne prédit pas le score de Compilatio, de Turnitin ou d'un autre logiciel.</p></details>
</div>

<h2>Repérer et éviter le plagiat</h2>
<div class="fiches">
<details><summary>Les trois formes les plus courantes</summary>
<ul class="liste"><li><strong>Le copier-coller</strong> : les mêmes mots, sans guillemets.</li><li><strong>La reformulation non citée</strong> : d'autres mots, mais l'idée, l'ordre et les exemples de quelqu'un.</li><li><strong>La réutilisation de soi-même</strong> : rendre à nouveau un ancien devoir sans le dire.</li></ul></details>
<details><summary>Citer proprement en deux gestes</summary>
<p>Tu reprends les mots exacts : guillemets, puis la source. Tu reprends l'idée : tes propres mots, puis la source aussi. Dans les deux cas, la référence complète va dans la bibliographie, au format demandé par ton école.</p></details>
<details><summary>Reformuler pour de vrai</summary>
<p>Lis le passage, ferme-le, puis explique-le à voix haute comme à un ami. Écris ce que tu viens de dire. Rouvre la source seulement pour vérifier que tu n'as pas déformé l'idée. Changer trois mots par des synonymes reste du plagiat.</p></details>
<details><summary>Ce que Filigrane ne peut pas voir</summary>
<p>Il compare ton texte aux sources que tu ajoutes. Il ne fouille ni le web entier, ni les livres payants, ni les copies des autres étudiants. Une reformulation poussée peut aussi lui échapper. Pour le web, il te prépare des phrases à chercher en un clic.</p></details>
</div>

<h2>Les fautes qui reviennent tout le temps</h2>
<div class="defile"><table><thead><tr><th>On hésite entre</th><th>Le test</th><th>Exemple</th></tr></thead><tbody>
<tr><th>-er ou -é</th><td>Remplace par « vendre » ou « vendu »</td><td>Je vais manger (vendre). J'ai mangé (vendu).</td></tr>
<tr><th>a ou à</th><td>Remplace par « avait »</td><td>Il a faim (avait). Il va à Lyon.</td></tr>
<tr><th>on ou ont</th><td>Remplace par « avaient »</td><td>Ils ont fini (avaient). On arrive.</td></tr>
<tr><th>ces ou ses</th><td>Dis « les siens » ou « ceux-là »</td><td>Il range ses clés (les siennes). Regarde ces nuages.</td></tr>
<tr><th>quand ou quant</th><td>« En ce qui concerne » donne « quant à »</td><td>Quant à lui, il dort. Quand il dort, il ronfle.</td></tr>
<tr><th>leur ou leurs</th><td>Remplace par « lui » : jamais de s</td><td>Je leur parle (lui). Leurs amis viennent.</td></tr>
<tr><th>si j'avais ou si j'aurais</th><td>Pas de « -rais » juste après « si »</td><td>Si j'avais su, je serais venu.</td></tr>
<tr><th>Accord avec « avoir »</th><td>Le complément est-il avant ?</td><td>J'ai lu les notes. Les notes que j'ai lues.</td></tr>
</tbody></table></div>`;
