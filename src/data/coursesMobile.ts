import { Chapter } from '../types/lms.ts';

export const COURSES_MOBILE: Chapter[] = [
  {
    id: 'mob-f-01',
    specialtyId: 'mobile',
    levelId: 'fondamentaux',
    moduleId: 'mob-m1',
    moduleTitle: 'Module 1 · Fondamentaux Android, iOS et UX mobile',
    order: 1,
    title: 'Écosystème mobile, zones tactiles et ergonomie UX/UI',
    difficulty: 'Débutant',
    durationMinutes: 35,
    objectives: [
      'Comparer les approches native (Kotlin/Swift) et multiplateforme (React Native / Expo).',
      'Respecter les cibles tactiles minimales (44 pt iOS / 48 dp Android) et les zones sûres (Safe Area).',
      'Adapter la navigation à l’utilisation à une main sur smartphone.',
    ],
    prerequisites: ['Notions de base en programmation et conception d’interfaces.'],
    introduction:
      'Un écran mobile impose des contraintes physiques radicalement différentes d’un bureau : interaction au doigt, connectivité intermittente, batterie limitée et encoches d’écran. Une bonne application mobile commence par une ergonomie pensée pour le pouce.',
    detailedExplanation: [
      {
        heading: '1. Native vs Multiplateforme',
        paragraphs: [
          'Le développement natif (Kotlin/Jetpack Compose sur Android, Swift/SwiftUI sur iOS) offre l’accès direct et immédiat à toutes les API constructeur. React Native avec Expo permet de partager la majorité de la logique métier et de l’interface en TypeScript tout en rendant de véritables composants natifs.',
        ],
      },
      {
        heading: '2. Safe Areas et cibles tactiles',
        paragraphs: [
          'Les écrans modernes comportent des encoches, capteurs frontaux et barres de gestes système. Ne placez jamais un bouton ou un titre critique contre le bord brut de l’écran : utilisez les marges sécurisées (`SafeAreaView` / `useSafeAreaInsets`).',
        ],
      },
    ],
    definitions: [
      { term: 'Safe Area', definition: 'Zone d’affichage garantie sans recouvrement par les encoches, barres de statut ou gestes système.' },
      { term: 'dp / pt', definition: 'Unités de densité indépendantes permettant une taille physique cohérente sur tous les écrans haute résolution.' },
    ],
    examples: [
      {
        title: 'Conteneur sûr et bouton tactile accessible (React Native)',
        description: 'Respect d’une hauteur tactile confortable de 48 dp.',
        code: `import { Pressable, Text, StyleSheet } from 'react-native';\nimport { SafeAreaView } from 'react-native-safe-area-context';\n\nexport function HomeScreen() {\n  return (\n    <SafeAreaView style={styles.container}>\n      <Pressable style={styles.button} accessibilityRole="button">\n        <Text style={styles.label}>Démarrer le cours</Text>\n      </Pressable>\n    </SafeAreaView>\n  );\n}\n\nconst styles = StyleSheet.create({\n  container: { flex: 1, padding: 16 },\n  button: { minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 10 },\n  label: { fontSize: 16, fontWeight: '600' },\n});`,
        language: 'tsx',
      },
    ],
    caseStudy: {
      title: 'Boutons trop petits causant des erreurs de saisie en mobilité',
      context: 'Des icônes d’action de 20 × 20 px sont alignées à 4 px d’écart en haut de l’écran.',
      solution:
        'Agrandir la zone cliquable à 48 × 48 dp (ou utiliser `hitSlop` en React Native) et déplacer les actions principales vers la moitié inférieure accessible au pouce.',
    },
    commonErrors: [
      'Ignorer la zone de sécurité sous la barre de statut iOS/Android.',
      'Concevoir un écran mobile avec des survols `:hover` qui n’existent pas au tactile.',
      'Oublier la gestion du clavier virtuel (`KeyboardAvoidingView`).',
    ],
    summary: [
      'Respectez une cible tactile minimale de 44 pt (iOS) / 48 dp (Android).',
      'Encapsulez vos écrans dans une Safe Area.',
      'Placez les actions fréquentes dans la zone de confort du pouce.',
    ],
    applicationExercises: [
      {
        prompt: 'Quelle propriété React Native agrandit la zone tactile d’un bouton sans modifier son apparence visuelle ?',
        hint: 'En pixels/dp autour de l’élément.',
        expected: 'hitSlop',
      },
    ],
    quiz: [
      {
        id: 'mob-f-01-q1',
        question: 'Quelle taille minimale de cible tactile est recommandée par les directives Material Design (Android) ?',
        options: ['24 × 24 dp', '32 × 32 dp', '48 × 48 dp', '72 × 72 dp'],
        correctIndex: 2,
        explanation: 'Google recommande une zone interactive minimale de 48 × 48 dp pour éviter les appuis accidentels.',
      },
    ],
    resources: [
      { title: 'React Native Official Docs', source: 'reactnative.dev', url: 'https://reactnative.dev/docs/getting-started' },
      { title: 'Android Accessibility Guidelines', source: 'Android Developers', url: 'https://developer.android.com/guide/topics/ui/accessibility' },
    ],
  },
  {
    id: 'mob-i-01',
    specialtyId: 'mobile',
    levelId: 'intermediaire',
    moduleId: 'mob-m2',
    moduleTitle: 'Module 2 · React Native, Expo et navigation',
    order: 1,
    title: 'Navigation par onglets, listes performantes (FlatList) et stockage local',
    difficulty: 'Intermédiaire',
    durationMinutes: 50,
    objectives: [
      'Structurer une application Expo avec navigation par pile (Stack) et onglets (Tabs).',
      'Rendre des listes longues fluides avec `FlatList` et `keyExtractor`.',
      'Choisir entre AsyncStorage (préférences) et SecureStore (jetons sensibles).',
    ],
    prerequisites: ['React, TypeScript et bases mobiles.'],
    introduction:
      'Les performances mobiles se dégradent immédiatement si une longue liste est rendue avec un simple `ScrollView`. De même, stocker un jeton d’authentification en clair dans AsyncStorage expose les données utilisateur.',
    detailedExplanation: [
      {
        heading: 'Stockage local : AsyncStorage vs SecureStore',
        paragraphs: [
          'AsyncStorage convient aux réglages non sensibles (thème sombre, filtres, brouillons). Pour tout jeton d’accès, clé ou identifiant sensible, utilisez obligatoirement `expo-secure-store`, qui s’appuie sur le Keychain (iOS) et le Keystore matériel (Android).',
        ],
      },
    ],
    definitions: [
      { term: 'FlatList', definition: 'Composant virtualisé qui ne rend que les éléments visibles à l’écran afin d’économiser mémoire et batterie.' },
      { term: 'Keychain / Keystore', definition: 'Coffre-fort chiffré géré par le système d’exploitation mobile.' },
    ],
    examples: [
      {
        title: 'Sauvegarde sécurisée d’un jeton avec Expo SecureStore',
        description: 'Ne jamais écrire de token dans AsyncStorage.',
        code: `import * as SecureStore from 'expo-secure-store';\n\nexport async function saveSessionToken(token: string) {\n  await SecureStore.setItemAsync('session_token', token);\n}\n\nexport async function getSessionToken() {\n  return SecureStore.getItemAsync('session_token');\n}`,
        language: 'typescript',
      },
    ],
    caseStudy: {
      title: 'Saccades et crash mémoire sur une liste de 1 500 chapitres',
      context: 'L’écran affiche 1 500 cartes avec `.map()` à l’intérieur d’un `ScrollView`.',
      solution:
        'Remplacer `ScrollView` par `FlatList` avec `keyExtractor` stable, mémoïsation des éléments (`React.memo`) et chargement paginé côté API.',
    },
    commonErrors: [
      'Utiliser `ScrollView` pour une collection de taille dynamique ou importante.',
      'Stocker des jetons JWT ou mots de passe dans `AsyncStorage`.',
      'Oublier de tester le bouton retour matériel sur Android.',
    ],
    summary: [
      '`FlatList` virtualise les listes longues.',
      '`expo-secure-store` protège les jetons sensibles via Keychain/Keystore.',
      'Testez toujours sur appareil réel et pas uniquement sur simulateur.',
    ],
    applicationExercises: [
      {
        prompt: 'Quel composant React Native remplace avantageusement `ScrollView` + `.map()` pour 500 éléments ?',
        hint: 'Virtualisation intégrée.',
        expected: 'FlatList',
      },
    ],
    quiz: [
      {
        id: 'mob-i-01-q1',
        question: 'Quel module Expo doit être utilisé pour enregistrer un jeton d’authentification sensible ?',
        options: ['AsyncStorage', 'expo-secure-store', 'console.log', 'expo-clipboard'],
        correctIndex: 1,
        explanation: '`expo-secure-store` chiffre les données via le Keychain iOS et le Keystore Android.',
      },
    ],
    resources: [
      { title: 'Expo Documentation — SecureStore', source: 'docs.expo.dev', url: 'https://docs.expo.dev/versions/latest/sdk/securestore/' },
    ],
  },
  {
    id: 'mob-a-01',
    specialtyId: 'mobile',
    levelId: 'avance',
    moduleId: 'mob-m3',
    moduleTitle: 'Module 3 · Hors ligne, permissions et synchronisation',
    order: 1,
    title: 'Architecture Offline-First, file de synchronisation et permissions',
    difficulty: 'Avancé',
    durationMinutes: 55,
    objectives: [
      'Gérer la perte de réseau sans bloquer ni perdre les actions de l’utilisateur.',
      'Demander les permissions système (caméra, localisation, notifications) de façon contextuelle.',
      'Résoudre les conflits lors de la resynchronisation serveur.',
    ],
    prerequisites: ['React Native, API REST et stockage local.'],
    introduction:
      'En mobilité, la connexion réseau varie constamment (métro, ascenseur, zone rurale). Une application avancée lit d’abord son cache local, met en file les mutations hors ligne et informe honnêtement l’utilisateur de l’état de synchronisation.',
    detailedExplanation: [
      {
        heading: 'Principe de moindre privilège pour les permissions',
        paragraphs: [
          'Ne demandez jamais toutes les permissions au premier lancement. Expliquez d’abord la valeur métier (ex. « Scannez le QR code du routeur ») puis déclenchez la boîte de dialogue OS au moment exact de l’action. Gérez toujours proprement le refus permanent.',
        ],
      },
    ],
    definitions: [
      { term: 'Offline-First', definition: 'Architecture privilégiant la lecture/écriture locale immédiate avec synchronisation asynchrone vers le backend.' },
      { term: 'Idempotence', definition: 'Propriété garantissant que rejouer deux fois la même requête après une coupure réseau ne crée pas de doublon.' },
    ],
    examples: [
      {
        title: 'Envoi idempotent lors de la resynchronisation',
        description: 'Transmettre un identifiant de mutation unique généré localement.',
        code: `interface PendingAction {\n  idempotencyKey: string;\n  payload: { chapterId: string; status: 'completed' };\n  createdAt: number;\n}`,
        language: 'typescript',
      },
    ],
    caseStudy: {
      title: 'Double soumission de résultat lors d’un passage 4G → Wi-Fi',
      context: 'L’app renvoie une requête qui avait déjà réussi côté serveur avant la perte de la réponse.',
      solution:
        'Inclure un `idempotencyKey` (UUID) stocké côté serveur pour ignorer tout doublon déjà traité.',
    },
    commonErrors: [
      'Afficher un écran blanc dès que la connexion est absente.',
      'Demander la permission caméra/GPS sans justification claire.',
      'Ne pas prévoir de stratégie de résolution de conflit.',
    ],
    summary: [
      'L’utilisateur doit toujours connaître l’état réel de synchronisation.',
      'Rendez vos mutations hors ligne idempotentes.',
      'Sollicitez les permissions OS au moment précis où elles deviennent utiles.',
    ],
    applicationExercises: [
      {
        prompt: 'Quel concept empêche la création de doublons lorsqu’une file hors ligne rejoue une requête ?',
        hint: 'Mot technique débutant par « i ».',
        expected: 'L’idempotence (via une clé d’idempotence unique).',
      },
    ],
    quiz: [
      {
        id: 'mob-a-01-q1',
        question: 'Quel est le meilleur moment pour demander la permission de localisation sur mobile ?',
        options: ['Dès l’écran de démarrage', 'Uniquement quand l’utilisateur active une fonctionnalité géolocalisée', 'Pendant la compilation', 'Toutes les 5 minutes'],
        correctIndex: 1,
        explanation: 'Les guides iOS et Android imposent une demande contextuelle expliquant clairement le bénéfice immédiat.',
      },
    ],
    resources: [
      { title: 'Expo NetInfo & Offline Patterns', source: 'docs.expo.dev', url: 'https://docs.expo.dev/' },
    ],
  },
  {
    id: 'mob-e-01',
    specialtyId: 'mobile',
    levelId: 'expert',
    moduleId: 'mob-m4',
    moduleTitle: 'Module 4 · Sécurité mobile, CI/CD et publication',
    order: 1,
    title: 'Durcissement mobile, signatures, EAS Build et publication stores',
    difficulty: 'Expert',
    durationMinutes: 60,
    objectives: [
      'Sécuriser la chaîne de compilation (signatures Android Keystore et certificats iOS).',
      'Appliquer les bonnes pratiques OWASP MASVS (pas de secrets embarqués, TLS strict).',
      'Préparer un pipeline de release progressive vers Google Play et App Store.',
    ],
    prerequisites: ['Architecture mobile avancée et CI/CD.'],
    introduction:
      'Un binaire mobile (.apk/.aab/.ipa) est directement téléchargeable et inspectable par n’importe quel utilisateur : toute clé secrète placée dans le bundle JavaScript ou natif est considérée comme compromise.',
    detailedExplanation: [
      {
        heading: 'Publication et déploiement progressif',
        paragraphs: [
          'Privilégiez des déploiements échelonnés (10 % → 25 % → 100 % des utilisateurs) associés à un suivi des crashs pour interrompre une livraison défectueuse avant qu’elle n’affecte tout le parc.',
        ],
      },
    ],
    definitions: [
      { term: 'AAB', definition: 'Android App Bundle : format officiel de publication Google Play générant des APK optimisés par appareil.' },
      { term: 'OWASP MASVS', definition: 'Mobile Application Security Verification Standard : référentiel d’audit sécurité pour apps mobiles.' },
    ],
    examples: [
      {
        title: 'Profil de build EAS (production vs preview)',
        description: 'Extrait `eas.json` séparant les builds de recette et de publication store.',
        code: `{\n  "build": {\n    "preview": { "distribution": "internal" },\n    "production": {\n      "autoIncrement": true,\n      "android": { "buildType": "app-bundle" }\n    }\n  }\n}`,
        language: 'json',
      },
    ],
    caseStudy: {
      title: 'Clé privée API extraite d’un fichier APK',
      context: 'Un audit révèle qu’une clé de service tiers était définie dans `.env` et intégrée au bundle mobile.',
      solution:
        'Révoquer immédiatement la clé, déplacer l’appel vers une API backend sécurisée et authentifier l’application via un jeton utilisateur à courte durée de vie.',
    },
    commonErrors: [
      'Croire que l’obfuscation JS protège un secret d’API.',
      'Publier directement à 100 % sans canal de test interne (TestFlight / Internal Testing).',
      'Perdre la sauvegarde de la clé de signature Android.',
    ],
    summary: [
      'Ne placez jamais de clé secrète dans une application cliente mobile.',
      'Utilisez le format AAB sur Android et un déploiement progressif sur les stores.',
      'Appuyez vos audits sur le référentiel OWASP MASVS.',
    ],
    applicationExercises: [
      {
        prompt: 'Pourquoi l’extraction d’une clé dans un fichier `.apk` est-elle triviale pour un attaquant ?',
        hint: 'Qui détient le binaire final ?',
        expected: 'L’utilisateur contrôle le binaire distribué ; tout fichier embarqué peut être décompressé et inspecté.',
      },
    ],
    quiz: [
      {
        id: 'mob-e-01-q1',
        question: 'Quel format d’archive est requis par Google Play pour les nouvelles applications Android ?',
        options: ['EXE', 'AAB (Android App Bundle)', 'ISO', 'TAR'],
        correctIndex: 1,
        explanation: 'Google Play impose le format AAB qui optimise automatiquement la taille téléchargée selon l’architecture du téléphone.',
      },
    ],
    resources: [
      { title: 'OWASP Mobile Application Security (MASVS)', source: 'OWASP', url: 'https://mas.owasp.org/' },
    ],
  },
  {
    id: 'mob-f-02',
    specialtyId: 'mobile',
    levelId: 'fondamentaux',
    moduleId: 'mob-m-f2',
    moduleTitle: 'Interfaces mobiles interactives',
    order: 2,
    title: 'Logique mobile, composants d’interface et gestion des formulaires',
    difficulty: 'Débutant',
    durationMinutes: 50,
    objectives: [
      'Structurer des écrans tactiles respectant les zones sûres (`SafeAreaView`) et les tailles de cibles (44×44 dp).',
      'Gérer les formulaires mobiles avec `TextInput`, claviers adaptés et `KeyboardAvoidingView`.',
      'Optimiser l’affichage de listes longues avec `FlatList` et une clé stable `keyExtractor`.',
    ],
    prerequisites: ['mob-f-01'],
    introduction:
      'Concevoir un écran mobile exige de prendre en compte le clavier virtuel, l’encoche écran, le défilement fluide à 60 ips et l’ergonomie du pouce. Ce chapitre présente les briques d’interface fondamentales de React Native / Expo.',
    detailedExplanation: [
      {
        heading: 'Cibles tactiles, SafeArea et clavier virtuel',
        paragraphs: [
          'Les composants natifs `Pressable` doivent offrir une zone cliquable d’au moins 44×44 points (iOS) ou 48×48 dp (Android) via `hitSlop` si l’icône est petite. Enveloppez la vue principale dans `SafeAreaView` pour éviter le chevauchement avec l’encoche ou la barre d’état.',
          'Sur un formulaire, configurez `keyboardType="email-address"` ou `"numeric"`, `autoCapitalize="none"` pour les e-mails et encadrez le contenu d’un `KeyboardAvoidingView` pour garder le bouton de soumission visible.',
        ],
      },
      {
        heading: 'Listes virtualisées avec FlatList',
        paragraphs: [
          'Ne rendez jamais des centaines d’éléments dans un `ScrollView` simple : tous les nœuds seraient montés en mémoire immédiatement. `FlatList` ne rend que la fenêtre visible (plus une marge tampon), ce qui préserve la mémoire vive et la fluidité sur les téléphones d’entrée de gamme.',
        ],
      },
    ],
    definitions: [
      { term: 'FlatList', definition: 'Composant React Native virtualisant les listes longues pour limiter la consommation mémoire.' },
      { term: 'hitSlop', definition: 'Marge tactile invisible élargissant la zone réactive d’un bouton sans modifier son rendu visuel.' },
      { term: 'SafeAreaView', definition: 'Conteneur décalant automatiquement le contenu hors des encoches et barres système.' },
    ],
    examples: [
      {
        title: 'Liste et champ e-mail ergonomique dans React Native',
        description: 'Clavier adapté et extraction de clé stable.',
        language: 'tsx',
        code: `<TextInput
  value={email}
  onChangeText={setEmail}
  keyboardType="email-address"
  autoCapitalize="none"
  autoCorrect={false}
  placeholder="etudiant@reseaulab.fr"
/>
<FlatList
  data={chapters}
  keyExtractor={(item) => item.id}
  renderItem={({ item }) => <ChapterRow chapter={item} />}
/>`,
      },
    ],
    caseStudy: {
      title: 'Bouton Valider masqué par le clavier sur iOS',
      context: 'Sur iPhone, dès que l’apprenant touche le champ mot de passe, le clavier recouvre intégralement le bouton de connexion.',
      solution: 'Encapsulation du formulaire dans `<KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"}>` associée à un `<ScrollView keyboardShouldPersistTaps="handled">`.',
    },
    commonErrors: [
      'Utiliser l’index de tableau comme clé `keyExtractor` dans une `FlatList` dynamique.',
      'Rendre 500 cartes de cours dans un simple `ScrollView`.',
      'Oublier `autoCapitalize="none"` sur les champs d’identifiant ou d’adresse IP.',
    ],
    summary: [
      'Protégez les écrans avec `SafeAreaView` et adaptez `keyboardType` à chaque donnée.',
      'Utilisez `FlatList` dès que le nombre d’éléments peut grandir.',
      'Testez systématiquement les formulaires avec le clavier virtuel ouvert.',
    ],
    applicationExercises: [
      {
        prompt: 'Quelle propriété `TextInput` empêche le téléphone de mettre une majuscule automatique sur un identifiant ?',
        hint: 'Contrôle de la casse automatique.',
        expected: 'autoCapitalize="none"',
      },
    ],
    quiz: [
      {
        id: 'mob-f-02-q1',
        question: 'Quel composant React Native est adapté pour afficher une liste virtualisée de 1 000 éléments ?',
        options: ['View', 'ScrollView', 'FlatList', 'TextInput'],
        correctIndex: 2,
        explanation: 'FlatList ne rend à l’écran que les éléments visibles et recycle la mémoire automatiquement.',
      },
    ],
    resources: [
      { title: 'React Native — FlatList Documentation', source: 'React Native', url: 'https://reactnative.dev/docs/flatlist' },
    ],
  },
  {
    id: 'mob-i-02',
    specialtyId: 'mobile',
    levelId: 'intermediaire',
    moduleId: 'mob-m-i2',
    moduleTitle: 'Données réseau et résilience hors-ligne',
    order: 2,
    title: 'Consommation d’API REST, gestion d’état et cache dans Expo',
    difficulty: 'Intermédiaire',
    durationMinutes: 60,
    objectives: [
      'Gérer explicitement les 4 états réseau (chargement, succès, vide, erreur) dans un écran mobile.',
      'Séparer les jetons sensibles (`expo-secure-store`) des données de cache (`AsyncStorage`).',
      'Prévenir les fuites mémoire avec `AbortController` lors du démontage d’un écran.',
    ],
    prerequisites: ['mob-f-02', 'mob-i-01'],
    introduction:
      'Les réseaux mobiles sont instables : latence variable, passage 4G/Wi-Fi, perte temporaire de signal. Une application mobile fiable gère les annulations de requêtes, affiche des états de chargement clairs et distingue strictement stockage chiffré et cache local.',
    detailedExplanation: [
      {
        heading: 'Annulation propre des requêtes avec AbortController',
        paragraphs: [
          'Si un utilisateur quitte un écran avant la réponse de l’API, annulez la requête dans la fonction de nettoyage de `useEffect` via `controller.abort()`. Cela évite les mises à jour d’état obsolètes et économise la batterie et la data mobile.',
        ],
      },
      {
        heading: 'AsyncStorage vs SecureStore',
        paragraphs: [
          '`AsyncStorage` est un stockage clé-valeur asynchrone **non chiffré** : il convient aux préférences (thème, filtre) et au cache de lecture de cours publics. Les jetons d’authentification, sessions et secrets utilisateur doivent être conservés dans `expo-secure-store` (Keychain iOS / Keystore Android).',
        ],
      },
    ],
    definitions: [
      { term: 'AbortController', definition: 'API standard permettant d’annuler proprement une requête `fetch` en cours.' },
      { term: 'expo-secure-store', definition: 'Module Expo chiffrant les valeurs sensibles via le Keychain iOS ou le Keystore Android.' },
      { term: 'AsyncStorage', definition: 'Stockage clé-valeur persistant local non chiffré adapté au cache léger et aux préférences.' },
    ],
    examples: [
      {
        title: 'Fetch annulable avec gestion d’état complète',
        description: 'Évite les conditions de course lors d’un changement rapide de filtre.',
        language: 'tsx',
        code: `useEffect(() => {
  const controller = new AbortController();
  setLoading(true);
  fetch(url, { signal: controller.signal })
    .then((r) => {
      if (!r.ok) throw new Error(\`HTTP \${r.status}\`);
      return r.json();
    })
    .then((data) => setItems(data))
    .catch((err) => {
      if (err.name !== 'AbortError') setError(err.message);
    })
    .finally(() => setLoading(false));
  return () => controller.abort();
}, [url]);`,
      },
    ],
    caseStudy: {
      title: 'Jetons JWT stockés en clair sur Android',
      context: 'Un audit de sécurité révèle que le jeton de session est écrit dans `AsyncStorage` accessible sur un appareil rooté.',
      solution: 'Migration immédiate du jeton vers `SecureStore.setItemAsync("auth_token", token)` tout en conservant les préférences d’affichage dans `AsyncStorage`.',
    },
    commonErrors: [
      'Stocker des mots de passe ou jetons d’accès dans `AsyncStorage`.',
      'Ignorer le cas réseau coupé et afficher un écran blanc infini.',
      'Oublier de gérer `AbortError` dans le bloc `catch` et afficher une fausse alerte d’erreur.',
    ],
    summary: [
      'Traitez toujours les 4 états : chargement, données, liste vide et erreur avec bouton Réessayer.',
      'Utilisez `expo-secure-store` pour tout secret local et `AsyncStorage` pour le cache non sensible.',
      'Annulez les requêtes périmées grâce à `AbortController`.',
    ],
    applicationExercises: [
      {
        prompt: 'Quel module Expo utiliseriez-vous pour stocker un jeton de session utilisateur ?',
        hint: 'Doit exploiter le Keychain / Keystore chiffré.',
        expected: 'expo-secure-store',
      },
    ],
    quiz: [
      {
        id: 'mob-i-02-q1',
        question: 'Pourquoi passe-t-on `signal: controller.signal` à `fetch()` dans un `useEffect` ?',
        options: ['Pour accélérer le DNS', 'Pour annuler la requête si le composant est démonté ou relancé', 'Pour chiffrer le JSON', 'Pour activer le cache permanent'],
        correctIndex: 1,
        explanation: 'AbortController évite les mises à jour obsolètes et libère le réseau lorsqu’un écran est fermé.',
      },
    ],
    resources: [
      { title: 'Expo Docs — SecureStore', source: 'Expo', url: 'https://docs.expo.dev/versions/latest/sdk/securestore/' },
      { title: 'MDN — AbortController', source: 'MDN', url: 'https://developer.mozilla.org/fr/docs/Web/API/AbortController' },
    ],
  },
];

