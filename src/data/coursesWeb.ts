import { Chapter } from '../types/lms.ts';

export const COURSES_WEB: Chapter[] = [
  {
    id: 'web-f-01',
    specialtyId: 'web',
    levelId: 'fondamentaux',
    moduleId: 'web-m1',
    moduleTitle: 'Module 1 · Fondations du Web (HTML5, CSS3, JavaScript)',
    order: 1,
    title: 'HTML5 sémantique, accessibilité et CSS Flexbox / Grid',
    difficulty: 'Débutant',
    durationMinutes: 45,
    objectives: [
      'Structurer une page avec les balises sémantiques HTML5 (`header`, `nav`, `main`, `article`, `footer`).',
      'Construire des mises en page réactives avec Flexbox (1D) et CSS Grid (2D).',
      'Appliquer les bases de l’accessibilité (attributs `alt`, hiérarchie des titres, contrastes).',
    ],
    prerequisites: ['Aucun prérequis technique obligatoire.'],
    introduction:
      'Le HTML structure le sens du contenu, le CSS organise sa présentation adaptative sur tous les écrans et JavaScript apporte l’interactivité. Une base sémantique propre améliore simultanément l’accessibilité, la maintenabilité et le référencement.',
    detailedExplanation: [
      {
        heading: '1. Sémantique et hiérarchie documentaire',
        paragraphs: [
          'Évitez l’empilement excessif de `<div>` sans signification. Utilisez `<main>` une seule fois par page, respectez un seul `<h1>` principal puis descendez logiquement vers `<h2>` et `<h3>`, et associez toujours chaque `<input>` à un `<label htmlFor="...">`.',
        ],
      },
      {
        heading: '2. Choisir entre Flexbox et CSS Grid',
        paragraphs: [
          'Flexbox excelle sur un seul axe (barre de navigation, alignement de boutons, rangée horizontale ou verticale). CSS Grid s’impose pour les grilles bidimensionnelles (tableaux de bord, catalogues, layouts éditoriaux complexes).',
        ],
      },
    ],
    definitions: [
      { term: 'DOM', definition: 'Document Object Model : représentation arborescente en mémoire du document HTML manipulable en JavaScript.' },
      { term: 'WCAG AA', definition: 'Niveau de référence d’accessibilité exigeant notamment un contraste minimal de 4.5:1 pour le texte courant.' },
    ],
    diagram: {
      title: 'Architecture structurelle d’une page web sémantique',
      caption: 'Séparation claire des zones fonctionnelles pour l’accessibilité et le responsive design.',
      nodes: [
        { id: 'hdr', label: '<header>', sublabel: 'Logo + Navigation', type: 'browser', x: 380, y: 60 },
        { id: 'nav', label: '<aside> / <nav>', sublabel: 'Liens secondaires', type: 'layer', x: 160, y: 170 },
        { id: 'main', label: '<main>', sublabel: 'Sections & Articles', type: 'layer', x: 440, y: 170 },
        { id: 'ftr', label: '<footer>', sublabel: 'Mentions & Liens', type: 'layer', x: 380, y: 280 },
      ],
      links: [
        { from: 'hdr', to: 'nav' },
        { from: 'hdr', to: 'main', highlight: true },
        { from: 'main', to: 'ftr' },
      ],
    },
    examples: [
      {
        title: 'Grille CSS responsive sans media queries rigides',
        description: 'Adaptation automatique du nombre de colonnes selon la largeur disponible.',
        code: `.course-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));\n  gap: 1.5rem;\n}\n\n.toolbar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 1rem;\n}`,
        language: 'css',
      },
    ],
    caseStudy: {
      title: 'Formulaire illisible sur smartphone et inutilisable au clavier',
      context: 'Un formulaire de contact utilise des `<div>` cliquables et des placeholders sans `<label>`.',
      solution:
        'Remplacer les `<div>` par de vrais éléments `<button type="submit">` et ajouter des `<label>` explicites reliés via `for`/`id`, garantissant le focus clavier (`Tab`) et la lecture par lecteur d’écran.',
    },
    commonErrors: [
      'Sauter des niveaux de titres (passer de `<h1>` à `<h4>`).',
      'Utiliser des largeurs fixes en pixels (`width: 1200px`) causant un défilement horizontal mobile.',
      'Omettre la balise `<meta name="viewport" content="width=device-width, initial-scale=1.0">`.',
    ],
    summary: [
      'Privilégiez toujours les balises HTML5 sémantiques et les contrôles natifs.',
      'Flexbox = 1 dimension ; CSS Grid = 2 dimensions.',
      'Vérifiez contrastes, focus clavier et rendu mobile dès la conception.',
    ],
    applicationExercises: [
      {
        prompt: 'Quelle propriété CSS Grid permet de créer des colonnes responsives d’au moins 260 px sans media query ?',
        hint: 'Utilisez `repeat(auto-fit, minmax(...))`.',
        expected: 'grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));',
      },
    ],
    quiz: [
      {
        id: 'web-f-01-q1',
        question: 'Quel élément HTML doit être utilisé pour déclencher une action JavaScript sans changer de page ?',
        options: ['<div>', '<span>', '<button type="button">', '<a href="#">'],
        correctIndex: 2,
        explanation: '`<button type="button">` gère nativement le focus clavier, les touches Entrée/Espace et la sémantique ARIA.',
      },
    ],
    resources: [
      { title: 'MDN Web Docs — HTML5 Semantics', source: 'MDN', url: 'https://developer.mozilla.org/fr/docs/Glossary/Semantics' },
    ],
  },
  {
    id: 'web-i-01',
    specialtyId: 'web',
    levelId: 'intermediaire',
    moduleId: 'web-m2',
    moduleTitle: 'Module 2 · TypeScript, React et API REST',
    order: 1,
    title: 'React moderne, TypeScript strict et consommation d’API REST',
    difficulty: 'Intermédiaire',
    durationMinutes: 55,
    objectives: [
      'Typer proprement les props, états et réponses API avec TypeScript.',
      'Éviter les bugs classiques de `useEffect` (nettoyage, dépendances, conditions de course).',
      'Gérer explicitement les états de chargement, succès, vide et erreur.',
    ],
    prerequisites: ['JavaScript ES2022 (promesses, async/await, déstructuration) et bases HTML/CSS.'],
    introduction:
      'React organise l’interface en composants déclaratifs dont le rendu est fonction pure de l’état. Couplé à TypeScript, il détecte dès la compilation les erreurs de structure de données et sécurise l’évolution des applications.',
    detailedExplanation: [
      {
        heading: '1. Flux de données unidirectionnel et immuabilité',
        paragraphs: [
          'En React, l’état (`useState`) ne doit jamais être muté directement. Pour mettre à jour un tableau ou un objet, créez une nouvelle référence (`setItems(prev => [...prev, newItem])`). Cette discipline garantit des rendus prévisibles.',
        ],
      },
      {
        heading: '2. Appels réseau fiables avec AbortController',
        paragraphs: [
          'Lorsqu’un composant change rapidement de filtre ou se démonte pendant une requête `fetch`, annulez la requête précédente avec `AbortController` afin d’éviter d’écraser des données récentes par une réponse plus lente.',
        ],
      },
    ],
    definitions: [
      { term: 'Props', definition: 'Paramètres en lecture seule transmis d’un composant parent vers un composant enfant.' },
      { term: 'Hook', definition: 'Fonction préfixée par `use` permettant de gérer l’état, les effets ou le contexte dans un composant fonctionnel.' },
    ],
    examples: [
      {
        title: 'Récupération API typée avec annulation propre',
        description: 'Modèle recommandé dans la documentation officielle React.',
        code: `interface Course { id: string; title: string; }\n\nuseEffect(() => {\n  const controller = new AbortController();\n  async function load() {\n    const res = await fetch('/api/courses', { signal: controller.signal });\n    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);\n    const data: Course[] = await res.json();\n    setCourses(data);\n  }\n  load().catch((err) => {\n    if (err.name !== 'AbortError') setError('Chargement impossible');\n  });\n  return () => controller.abort();\n}, []);`,
        language: 'typescript',
      },
    ],
    caseStudy: {
      title: 'Boucle infinie de requêtes HTTP sur une page catalogue',
      context: 'L’onglet Réseau du navigateur affiche des centaines de requêtes identiques par seconde.',
      solution:
        'Un `useEffect` mettait à jour un objet passé lui-même dans son tableau de dépendances. Stabilisez les dépendances avec des valeurs primitives (`id`, `filter`) ou déplacez le calcul dérivé hors de `useEffect` (avec `useMemo` si coûteux).',
    },
    commonErrors: [
      'Utiliser l’index du tableau comme `key` sur une liste réorganisable ou filtrable.',
      'Ignorer `res.ok` après `fetch()` (rappel : `fetch` ne rejette pas sur HTTP 404 ou 500).',
      'Employer `any` en TypeScript et perdre la sécurité statique.',
    ],
    summary: [
      'Toute mutation d’état React doit être immuable.',
      'Vérifiez toujours `response.ok` et annulez les requêtes obsolètes.',
      'Modélisez vos données API avec des interfaces TypeScript strictes.',
    ],
    applicationExercises: [
      {
        prompt: 'Pourquoi `fetch("/api/users")` ne passe-t-il pas dans le bloc `catch` en cas de réponse HTTP 404 ?',
        hint: 'Différence entre erreur réseau et statut HTTP.',
        expected: '`fetch` ne rejette sa promesse qu’en cas d’échec réseau ou d’annulation, pas sur un statut HTTP 4xx/5xx.',
      },
    ],
    quiz: [
      {
        id: 'web-i-01-q1',
        question: 'Quel mécanisme standard permet d’annuler un `fetch` lorsque le composant React est démonté ?',
        options: ['JSON.parse()', 'AbortController', 'setTimeout()', 'localStorage.clear()'],
        correctIndex: 1,
        explanation: 'On transmet `controller.signal` à `fetch()` et on appelle `controller.abort()` dans la fonction de nettoyage de `useEffect`.',
      },
    ],
    resources: [
      { title: 'React Official Documentation', source: 'react.dev', url: 'https://react.dev/' },
      { title: 'TypeScript Handbook', source: 'typescriptlang.org', url: 'https://www.typescriptlang.org/docs/' },
    ],
  },
  {
    id: 'web-a-01',
    specialtyId: 'web',
    levelId: 'avance',
    moduleId: 'web-m3',
    moduleTitle: 'Module 3 · Backend Node.js, sécurité et tests',
    order: 1,
    title: 'Sécurité des API REST : validation, auth et protection OWASP',
    difficulty: 'Avancé',
    durationMinutes: 60,
    objectives: [
      'Prévenir les injections SQL/NoSQL, les failles XSS et les contournements d’autorisation (IDOR).',
      'Valider strictement les entrées côté serveur sans jamais faire confiance au client.',
      'Appliquer les en-têtes de sécurité et la limitation de débit (rate limiting).',
    ],
    prerequisites: ['HTTP, REST, Express/Node.js et concepts d’authentification.'],
    introduction:
      'La sécurité d’une application web repose entièrement sur les contrôles exécutés côté serveur et au niveau des règles de base de données. L’interface frontend ne constitue jamais une barrière de sécurité.',
    detailedExplanation: [
      {
        heading: 'Principes défensifs essentiels',
        paragraphs: [
          '1) Authentification vs Autorisation : vérifier qui est l’utilisateur (JWT/session signée) puis vérifier s’il a réellement le droit d’accéder à la ressource demandée. 2) Requêtes paramétrées obligatoires pour tout accès base de données. 3) Validation stricte des schémas entrants (types, longueurs max, listes autorisées).',
        ],
      },
    ],
    definitions: [
      { term: 'IDOR', definition: 'Insecure Direct Object Reference : faille permettant de lire ou modifier les données d’un autre utilisateur en changeant simplement un identifiant dans l’URL.' },
      { term: 'XSS', definition: 'Cross-Site Scripting : injection de script exécuté dans le navigateur d’une victime via un rendu HTML non échappé.' },
    ],
    examples: [
      {
        title: 'Middleware de contrôle de propriété (anti-IDOR)',
        description: 'Vérifie explicitement l’appartenance ou le rôle administrateur avant toute réponse.',
        code: `app.get('/api/results/:id', requireAuth, async (req, res) => {\n  const result = await db.findResultById(req.params.id);\n  if (!result) return res.status(404).json({ error: 'Introuvable' });\n  if (result.userId !== req.user.uid && req.user.role !== 'admin') {\n    return res.status(403).json({ error: 'Accès refusé' });\n  }\n  return res.json(result);\n});`,
        language: 'typescript',
      },
    ],
    caseStudy: {
      title: 'Modification de rôle via le corps JSON d’inscription',
      context: 'Un utilisateur envoie `{ "email": "...", "role": "admin" }` à la route `/api/register`.',
      solution:
        'Ne jamais recopier aveuglément `req.body` en base de données (mass assignment). Lister explicitement les champs autorisés et forcer `role: "student"` côté serveur.',
    },
    commonErrors: [
      'Cacher un bouton « Admin » côté frontend sans protéger l’API ou les règles Firestore.',
      'Stocker des mots de passe en clair ou avec un hachage rapide non salé (MD5/SHA-1).',
      'Placer une clé API privée dans une variable préfixée `VITE_`.',
    ],
    summary: [
      'Validez chaque entrée et chaque autorisation côté serveur ou dans les règles de sécurité.',
      'Protégez les secrets exclusivement dans les variables d’environnement serveur.',
      'Testez les accès croisés entre comptes (tests négatifs).',
    ],
    applicationExercises: [
      {
        prompt: 'Pourquoi ne faut-il jamais utiliser `dangerouslySetInnerHTML` sur un texte saisi par un utilisateur sans assainissement ?',
        hint: 'Risque d’exécution de script.',
        expected: 'Cela expose l’application à une attaque XSS (vol de session ou détournement d’action).',
      },
    ],
    quiz: [
      {
        id: 'web-a-01-q1',
        question: 'Quelle vulnérabilité permet à un étudiant de consulter la note d’un autre étudiant en changeant `/results/12` en `/results/13` ?',
        options: ['CORS', 'IDOR', 'DNS Spoofing', 'ARP Poisoning'],
        correctIndex: 1,
        explanation: 'IDOR (Insecure Direct Object Reference) survient lorsque le contrôle d’accès par propriétaire n’est pas vérifié côté serveur.',
      },
    ],
    resources: [
      { title: 'OWASP Top 10 Web Application Security Risks', source: 'OWASP', url: 'https://owasp.org/www-project-top-ten/' },
    ],
  },
  {
    id: 'web-e-01',
    specialtyId: 'web',
    levelId: 'expert',
    moduleId: 'web-m4',
    moduleTitle: 'Module 4 · Architecture Full-Stack, performance et CI/CD',
    order: 1,
    title: 'Applications évolutives, Core Web Vitals et pipeline CI/CD',
    difficulty: 'Expert',
    durationMinutes: 65,
    objectives: [
      'Optimiser le chargement (code splitting, cache HTTP, compression, lazy loading).',
      'Concevoir un pipeline d’intégration continue automatisant lint, typage, tests et build.',
      'Mettre en place une observabilité réaliste et des stratégies de déploiement sans coupure.',
    ],
    prerequisites: ['Architecture frontend/backend, Git et tests automatisés.'],
    introduction:
      'Industrialiser une application web consiste à garantir qu’elle reste rapide, testable et fiable au fil des livraisons et de la croissance du trafic.',
    detailedExplanation: [
      {
        heading: 'Chaîne CI/CD minimale professionnelle',
        paragraphs: [
          'Chaque pull request doit exécuter automatiquement : (1) vérification TypeScript (`tsc --noEmit`), (2) analyse statique ESLint, (3) tests unitaires et d’intégration, (4) compilation de production (`npm run build`). Le déploiement n’est autorisé que si toutes les étapes réussissent.',
        ],
      },
    ],
    definitions: [
      { term: 'LCP', definition: 'Largest Contentful Paint : temps d’affichage du plus grand élément visible dans le viewport (cible ≤ 2,5 s).' },
      { term: 'Code Splitting', definition: 'Découpage du bundle JavaScript en morceaux chargés à la demande pour réduire le temps de démarrage.' },
    ],
    examples: [
      {
        title: 'Stratégie de cache HTTP pour SPA moderne',
        description: 'Différencier `index.html` (revalidé) des assets hachés (immuables).',
        code: `# HTML d'entrée : toujours frais\nCache-Control: no-cache\n\n# Bundles JS/CSS avec hash (/assets/app-9a1b2c.js)\nCache-Control: public, max-age=31536000, immutable`,
        language: 'text',
      },
    ],
    caseStudy: {
      title: 'Bundle initial de 4 Mo ralentissant l’accès mobile 4G',
      context: 'Toutes les pages d’administration et graphiques lourds sont importés dès le premier chargement.',
      solution:
        'Appliquer `React.lazy()` et `Suspense` sur les modules secondaires (admin, graphiques, éditeurs) et analyser les dépendances via un visualiseur de bundle.',
    },
    commonErrors: [
      'Mettre un cache `immutable` longue durée sur `index.html`.',
      'Ignorer les tests automatisés avant de fusionner vers `main`.',
      'Optimiser prématurément sans mesurer d’abord les métriques réelles.',
    ],
    summary: [
      'Automatisez typage, lint, tests et build dans le pipeline CI.',
      'Séparez finement les politiques de cache HTTP selon les ressources.',
      'Découpez les modules lourds via import dynamique.',
    ],
    applicationExercises: [
      {
        prompt: 'Pourquoi doit-on éviter de mettre `max-age=31536000, immutable` sur `index.html` ?',
        hint: 'Que se passe-t-il lors d’un nouveau déploiement ?',
        expected: 'Les navigateurs continueraient de charger l’ancien HTML référençant d’anciens bundles supprimés.',
      },
    ],
    quiz: [
      {
        id: 'web-e-01-q1',
        question: 'Quelle métrique Core Web Vitals mesure la rapidité d’affichage du plus grand bloc visible ?',
        options: ['CLS', 'LCP', 'TTFB', 'DNS'],
        correctIndex: 1,
        explanation: 'LCP (Largest Contentful Paint) mesure le délai d’affichage du contenu principal le plus volumineux.',
      },
    ],
    resources: [
      { title: 'Web.dev — Core Web Vitals', source: 'Google Web.dev', url: 'https://web.dev/articles/vitals' },
    ],
  },
  {
    id: 'web-f-02',
    specialtyId: 'web',
    levelId: 'fondamentaux',
    moduleId: 'web-m-f2',
    moduleTitle: 'JavaScript moderne et versionnement',
    order: 2,
    title: 'JavaScript ES2022, asynchrone (async/await) et Git/GitHub',
    difficulty: 'Débutant',
    durationMinutes: 55,
    objectives: [
      'Manipuler tableaux et objets sans mutation grâce à `map`, `filter`, `reduce` et la déstructuration.',
      'Écrire des appels réseau fiables avec `fetch`, `async/await`, `try/catch` et `response.ok`.',
      'Maîtriser le cycle Git de base (`status`, `add`, `commit`, `branch`, `merge`) et les pull requests.',
    ],
    prerequisites: ['web-f-01'],
    introduction:
      'Le JavaScript moderne structure aussi bien les interfaces interactives que les serveurs Node.js. Comprendre l’immutabilité, la gestion asynchrone propre des erreurs HTTP et le travail par branches Git constitue le socle opérationnel de tout développeur web.',
    detailedExplanation: [
      {
        heading: 'Tableaux fonctionnels et immutabilité',
        paragraphs: [
          'En React et en TypeScript moderne, on évite de muter directement un tableau ou un objet partagé (`push`, réaffectation directe). Les méthodes `map`, `filter` et l’opérateur de décomposition (`...`) produisent de nouvelles références faciles à comparer et à tester.',
        ],
      },
      {
        heading: 'Programmation asynchrone avec async/await et fetch',
        paragraphs: [
          'Une promesse (`Promise`) représente une opération future. Le mot-clé `async/await` rend la lecture séquentielle plus claire qu’une chaîne de `.then()`. Point critique souvent oublié : `fetch` ne rejette pas la promesse sur un code HTTP 404 ou 500 ; il faut impérativement vérifier `if (!res.ok)` avant de lire `res.json()`.',
        ],
      },
      {
        heading: 'Workflow Git propre en équipe',
        paragraphs: [
          'Travaillez sur une branche dédiée (`git checkout -b feat/formulaire-contact`) avec des commits atomiques et descriptifs. Avant d’ouvrir une pull request, synchronisez la branche principale et résolvez les conflits localement pour garder un historique lisible.',
        ],
      },
    ],
    definitions: [
      { term: 'Promise', definition: 'Objet JavaScript représentant la réussite ou l’échec éventuel d’une tâche asynchrone.' },
      { term: 'res.ok', definition: 'Booléen de l’API Fetch vrai uniquement lorsque le code HTTP est compris entre 200 et 299.' },
      { term: 'Branche Git', definition: 'Pointeur léger permettant de développer une fonctionnalité sans altérer la branche principale.' },
    ],
    examples: [
      {
        title: 'Requête HTTP robuste avec async/await',
        description: 'Vérification explicite du statut HTTP et gestion propre des erreurs.',
        language: 'typescript',
        code: `async function fetchCourses(url: string): Promise<string[]> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(\`Échec HTTP \${res.status}\`);
  }
  const data = (await res.json()) as { title: string }[];
  return data.map((item) => item.title);
}`,
      },
    ],
    caseStudy: {
      title: 'Erreur silencieuse sur un 404 côté client',
      context: 'L’interface tente d’afficher `data.items` et plante avec `Cannot read properties of undefined` lorsque l’API répond 404.',
      solution: 'Ajout de la garde `if (!res.ok) throw new Error(...)` avant `res.json()` et affichage d’un message d’erreur clair à l’utilisateur dans le bloc `catch`.',
    },
    commonErrors: [
      'Croire que `fetch()` déclenche automatiquement le bloc `catch` sur une erreur HTTP 404 ou 500.',
      'Commiter un fichier `.env` contenant des secrets dans Git (toujours le lister dans `.gitignore`).',
      'Oublier le mot-clé `await` et manipuler un objet `Promise` au lieu des données attendues.',
    ],
    summary: [
      'Privilégiez `map`, `filter` et l’opérateur spread pour un code prévisible.',
      'Vérifiez toujours `res.ok` lors d’un appel `fetch`.',
      'Isolez chaque changement dans une branche Git et ne versionnez jamais de secrets.',
    ],
    applicationExercises: [
      {
        prompt: 'Quelle commande Git permet de créer et basculer immédiatement sur une branche nommée `fix/nav` ?',
        hint: 'Option `-b` avec `checkout` ou `-c` avec `switch`.',
        expected: 'git checkout -b fix/nav (ou git switch -c fix/nav).',
      },
    ],
    quiz: [
      {
        id: 'web-f-02-q1',
        question: 'Quel comportement a `fetch()` lorsqu’un serveur répond avec un code HTTP 500 ?',
        options: ['Il lève automatiquement une exception JS', 'La promesse est résolue avec `res.ok === false`', 'Il réessaie 3 fois automatiquement', 'Il recharge la page'],
        correctIndex: 1,
        explanation: 'Fetch ne rejette sa promesse qu’en cas de panne réseau (DNS, coupure). Pour un code 4xx/5xx, il faut tester `res.ok`.',
      },
    ],
    resources: [
      { title: 'MDN — Utiliser l’API Fetch', source: 'MDN', url: 'https://developer.mozilla.org/fr/docs/Web/API/Fetch_API/Using_Fetch' },
      { title: 'Pro Git Book (FR)', source: 'Git SCM', url: 'https://git-scm.com/book/fr/v2' },
    ],
  },
  {
    id: 'web-i-02',
    specialtyId: 'web',
    levelId: 'intermediaire',
    moduleId: 'web-m-i2',
    moduleTitle: 'Applications full-stack React et Express',
    order: 2,
    title: 'Formulaires React contrôlés, routage SPA et API REST Express',
    difficulty: 'Intermédiaire',
    durationMinutes: 60,
    objectives: [
      'Construire un formulaire React contrôlé avec validation synchrone et accessibilité.',
      'Comprendre la navigation SPA et la gestion de l’historique navigateur.',
      'Concevoir une API REST Express validant les entrées utilisateur et renvoyant les bons codes HTTP.',
    ],
    prerequisites: ['web-f-02', 'web-i-01'],
    introduction:
      'Une application web professionnelle connecte des interfaces React réactives et accessibles à une API REST Node.js/Express stricte sur les entrées et les codes de retour HTTP. Ce module assemble ces trois briques avec de vraies pratiques de production.',
    detailedExplanation: [
      {
        heading: 'Formulaires contrôlés et validation double côté client / serveur',
        paragraphs: [
          'Un champ contrôlé en React lie sa valeur (`value`) et sa mise à jour (`onChange`) à un état React. Cela permet une validation immédiate, un bouton de soumission cohérent et des messages d’erreur liés via `aria-describedby`.',
          'La validation côté client améliore l’expérience utilisateur mais ne remplace jamais la validation serveur : un client HTTP peut toujours envoyer un payload arbitraire directement à l’API.',
        ],
      },
      {
        heading: 'API REST Express et codes de statut sémantiques',
        paragraphs: [
          'Une API REST exploite les verbes HTTP (`GET`, `POST`, `PUT`/`PATCH`, `DELETE`) et renvoie des codes précis : `200 OK`, `201 Created` après création, `400 Bad Request` pour des données invalides, `401 Unauthorized` sans authentification, `403 Forbidden` sans permission et `404 Not Found` si la ressource n’existe pas.',
        ],
      },
      {
        heading: 'Routage SPA sans rechargement complet',
        paragraphs: [
          'Une Single Page Application intercepte les changements de route via l’History API (`pushState` / `popstate`) pour préserver l’état mémoire tout en permettant les liens profonds et le bouton Précédent du navigateur. En production, le serveur doit renvoyer `index.html` pour les routes frontend inconnues.',
        ],
      },
    ],
    definitions: [
      { term: 'Composant contrôlé', definition: 'Élément de formulaire React dont la valeur affichée est pilotée par l’état du composant.' },
      { term: '201 Created', definition: 'Code HTTP retourné par une API REST lorsqu’une nouvelle ressource a été créée avec succès.' },
      { term: '401 vs 403', definition: '401 indique une authentification absente ou invalide ; 403 indique un accès refusé malgré une identité connue.' },
    ],
    examples: [
      {
        title: 'Route POST Express avec validation stricte',
        description: 'Refuse tout payload incomplet avec un code 400 avant persistance.',
        language: 'typescript',
        code: `app.post('/api/modules', (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  if (title.length < 3 || title.length > 120) {
    return res.status(400).json({ error: 'Titre invalide (3 à 120 caractères).' });
  }
  const created = { id: crypto.randomUUID(), title };
  return res.status(201).json(created);
});`,
      },
    ],
    caseStudy: {
      title: 'Formulaire d’inscription contourné via curl',
      context: 'Un utilisateur crée un compte avec un nom vide alors que le champ React porte l’attribut HTML `required`.',
      solution: 'Ajout d’une validation stricte dans le gestionnaire Express `POST /api/users` retournant `400 Bad Request` en cas de champ manquant ou mal formé.',
    },
    commonErrors: [
      'Oublier `e.preventDefault()` dans `onSubmit` d’un formulaire React (rechargement complet de la page).',
      'Renvoyer systématiquement `200 OK` même lorsque la requête contient une erreur métier.',
      'Faire confiance aux paramètres de rôle envoyés dans `req.body` sans contrôle côté serveur.',
    ],
    summary: [
      'Un formulaire contrôlé garantit une source unique de vérité côté interface.',
      'Validez systématiquement les entrées côté serveur et retournez les codes HTTP exacts.',
      'Distinguez clairement 401 (non authentifié) de 403 (non autorisé).',
    ],
    applicationExercises: [
      {
        prompt: 'Quel code HTTP renvoyez-vous à un utilisateur authentifié qui tente d’accéder à une route d’administration interdite ?',
        hint: 'Son identité est connue mais ses droits sont insuffisants.',
        expected: '403 Forbidden',
      },
    ],
    quiz: [
      {
        id: 'web-i-02-q1',
        question: 'Quel code HTTP confirme la création d’une nouvelle ressource suite à une requête `POST` ?',
        options: ['200 OK', '201 Created', '204 No Content', '302 Found'],
        correctIndex: 1,
        explanation: 'Le code 201 Created indique explicitement que la ressource demandée a été créée côté serveur.',
      },
    ],
    resources: [
      { title: 'MDN — Codes de réponse HTTP', source: 'MDN', url: 'https://developer.mozilla.org/fr/docs/Web/HTTP/Status' },
      { title: 'React Docs — Partager l’état entre composants', source: 'React', url: 'https://fr.react.dev/learn/sharing-state-between-components' },
    ],
  },
];

