import { Chapter } from '../types/lms.ts';

export const COURSES_PACKET_TRACER: Chapter[] = [
  {
    id: 'cpt-f-01',
    specialtyId: 'packet-tracer',
    levelId: 'fondamentaux',
    moduleId: 'cpt-m1',
    moduleTitle: 'Module 1 · Prise en main de Cisco Packet Tracer',
    order: 1,
    title: 'Interface, câblage et configuration initiale Cisco IOS',
    difficulty: 'Débutant',
    durationMinutes: 40,
    objectives: [
      'Identifier les modes d’exécution Cisco IOS (utilisateur, privilégié, configuration globale, interface).',
      'Sélectionner le bon type de câble dans Packet Tracer (droit, croisé, fibre, console).',
      'Sauvegarder durablement une configuration de démarrage (`startup-config`).',
    ],
    prerequisites: ['Installation de Cisco Packet Tracer sur poste Windows, macOS ou Linux.'],
    introduction:
      'Cisco Packet Tracer est un simulateur de topologie réseau indispensable pour expérimenter sans matériel physique. Attention : il ne s’exécute pas dans ce navigateur. Les fichiers `.pkt` fournis ou créés doivent être ouverts et vérifiés dans l’application locale Cisco Packet Tracer.',
    detailedExplanation: [
      {
        heading: '1. Modes de commande Cisco IOS',
        paragraphs: [
          'L’interface en ligne de commande (CLI) Cisco fonctionne par niveaux d’autorisation hiérarchiques. L’invite de commande change à chaque transition : `>` (utilisateur), `#` (privilégié), `(config)#` (global) et `(config-if)#` (interface).',
        ],
        bullets: [
          'disable / enable : basculer entre mode utilisateur et privilégié.',
          'configure terminal (`conf t`) : entrer en configuration globale.',
          'end ou Ctrl+Z : revenir directement au mode privilégié.',
          'copy running-config startup-config : sauvegarder dans la NVRAM.',
        ],
      },
      {
        heading: '2. Règles de câblage dans Packet Tracer',
        paragraphs: [
          'Bien que les switches récents gèrent Auto-MDIX, il est fondamental de connaître les règles classiques : câble droit (Copper Straight-Through) entre équipements différents (PC ↔ Switch, Switch ↔ Routeur) et câble croisé (Copper Cross-Over) entre équipements identiques (Switch ↔ Switch, PC ↔ PC, Routeur ↔ Routeur).',
        ],
      },
    ],
    definitions: [
      { term: 'running-config', definition: 'Configuration active stockée en RAM, perdue au redémarrage si non sauvegardée.' },
      { term: 'startup-config', definition: 'Configuration enregistrée en mémoire non volatile (NVRAM) chargée au démarrage.' },
      { term: 'Câble console', definition: 'Liaison série RS-232/USB utilisée pour la première configuration hors bande d’un équipement.' },
    ],
    diagram: {
      title: 'Première topologie lab Packet Tracer',
      caption: 'Raccordement type à reproduire dans votre logiciel Cisco Packet Tracer.',
      nodes: [
        { id: 'admin', label: 'PC Admin', sublabel: 'RS-232 → Console', type: 'pc', x: 100, y: 240 },
        { id: 'pc', label: 'PC0', sublabel: '192.168.1.10/24', type: 'pc', x: 100, y: 100 },
        { id: 'sw', label: 'SW1 (2960)', sublabel: 'VLAN1: 192.168.1.2', type: 'switch', x: 380, y: 140 },
        { id: 'rtr', label: 'R1 (1941)', sublabel: 'G0/0: 192.168.1.1', type: 'router', x: 640, y: 140 },
      ],
      links: [
        { from: 'pc', to: 'sw', label: 'Droit (Fa0/1)' },
        { from: 'sw', to: 'rtr', label: 'Droit (G0/1 ↔ G0/0)', highlight: true },
        { from: 'admin', to: 'sw', label: 'Console bleu', dashed: true },
      ],
    },
    examples: [
      {
        title: 'Script d’initialisation sécurisée d’un routeur R1',
        description: 'À saisir dans l’onglet CLI de R1 dans Cisco Packet Tracer.',
        code: `Router> enable\nRouter# configure terminal\nRouter(config)# hostname R1\nR1(config)# no ip domain-lookup\nR1(config)# enable secret CiscoLab2026!\nR1(config)# service password-encryption\nR1(config)# banner motd # Acces strictement autorise #\nR1(config)# interface g0/0\nR1(config-if)# ip address 192.168.1.1 255.255.255.0\nR1(config-if)# no shutdown\nR1(config-if)# end\nR1# copy running-config startup-config`,
        language: 'ios',
      },
    ],
    caseStudy: {
      title: 'Voyants rouges persistants entre un routeur et un switch',
      context: 'Après avoir câblé G0/0 sur un routeur 1941 vers un switch 2960 dans Packet Tracer, les indicateurs restent rouges.',
      solution:
        'Contrairement aux ports d’un commutateur, les interfaces d’un routeur Cisco sont administrativement désactivées par défaut (`shutdown`). Entrez dans `interface g0/0` puis exécutez `no shutdown`.',
    },
    commonErrors: [
      'Oublier `no shutdown` sur les interfaces du routeur.',
      'Oublier de sauvegarder via `copy running-config startup-config` avant de fermer Packet Tracer.',
      'Confondre `enable password` (clair) et `enable secret` (haché).',
    ],
    summary: [
      'Cisco Packet Tracer s’ouvre localement pour valider réellement vos fichiers `.pkt`.',
      'Activez systématiquement les interfaces routeur avec `no shutdown`.',
      'Utilisez `no ip domain-lookup` pour éviter les blocages dus aux fautes de frappe.',
    ],
    applicationExercises: [
      {
        prompt: 'Quelle commande empêche le routeur d’interpréter une faute de frappe CLI comme un nom d’hôte DNS ?',
        hint: 'À placer en configuration globale.',
        expected: 'no ip domain-lookup',
      },
    ],
    quiz: [
      {
        id: 'cpt-f-01-q1',
        question: 'Quelle commande permet de rendre persistante la configuration active après un redémarrage ?',
        options: ['write erase', 'show running-config', 'copy running-config startup-config', 'reload'],
        correctIndex: 2,
        explanation: 'Cette commande copie la RAM (`running-config`) vers la NVRAM (`startup-config`).',
      },
    ],
    resources: [
      { title: 'Cisco Networking Academy — Packet Tracer', source: 'Cisco', url: 'https://www.netacad.com/cisco-packet-tracer' },
    ],
  },
  {
    id: 'cpt-i-01',
    specialtyId: 'packet-tracer',
    levelId: 'intermediaire',
    moduleId: 'cpt-m2',
    moduleTitle: 'Module 2 · Routage statique, DHCP et VLAN en simulation',
    order: 1,
    title: 'Serveur DHCP Cisco IOS et routage statique inter-sites',
    difficulty: 'Intermédiaire',
    durationMinutes: 50,
    objectives: [
      'Configurer des pools DHCP complets avec exclusions d’adresses statiques.',
      'Écrire des routes statiques et routes par défaut (`0.0.0.0/0`).',
      'Valider la table de routage et les baux DHCP via les commandes `show`.',
    ],
    prerequisites: ['Configuration initiale IOS et adressage IPv4.'],
    introduction:
      'Dans une agence multisite, l’attribution dynamique des adresses IP (DHCP) réduit les erreurs humaines et le routage statique offre une maîtrise totale des chemins simples sans consommation de protocole dynamique.',
    detailedExplanation: [
      {
        heading: '1. Configuration d’un pool DHCP sur routeur',
        paragraphs: [
          'Toujours exclure en premier les adresses déjà utilisées (passerelle, serveurs, imprimantes) avec `ip dhcp excluded-address`, puis créer le pool réseau, passerelle et DNS.',
        ],
      },
      {
        heading: '2. Syntaxe de routage statique aller-retour',
        paragraphs: [
          'Règle d’or : le routage IP doit toujours fonctionner dans les deux sens ! Si R1 possède une route vers le LAN de R2, R2 doit impérativement connaître le chemin retour vers le LAN de R1.',
        ],
      },
    ],
    definitions: [
      { term: 'Next-hop', definition: 'Adresse IP de l’interface du routeur voisin vers laquelle transférer le paquet.' },
      { term: 'Route par défaut', definition: 'Route 0.0.0.0/0 utilisée lorsqu’aucune entrée plus précise ne correspond dans la table de routage.' },
    ],
    examples: [
      {
        title: 'DHCP + route statique sur R1',
        description: 'Attribution dynamique sur le LAN 192.168.10.0/24 et jointure du LAN distant 192.168.20.0/24.',
        code: `R1(config)# ip dhcp excluded-address 192.168.10.1 192.168.10.10\nR1(config)# ip dhcp pool LAN_AGENCE\nR1(dhcp-config)# network 192.168.10.0 255.255.255.0\nR1(dhcp-config)# default-router 192.168.10.1\nR1(dhcp-config)# dns-server 192.168.20.5\nR1(dhcp-config)# exit\n\nR1(config)# ip route 192.168.20.0 255.255.255.0 10.0.12.2\nR1# show ip dhcp binding\nR1# show ip route static`,
        language: 'ios',
      },
    ],
    caseStudy: {
      title: 'Le ping depuis PC1 vers PC2 expire (Request timed out)',
      context: 'R1 connaît la route vers 192.168.20.0/24 mais les tests ping échouent.',
      solution:
        'Exécutez `show ip route` sur R2 : si le réseau 192.168.10.0/24 est absent de R2, les paquets Echo Request arrivent à PC2 mais les réponses Echo Reply sont abandonnées faute de route retour.',
    },
    commonErrors: [
      'Oublier la route retour sur le routeur distant.',
      'Inclure l’adresse de la passerelle dans la plage distribuée par DHCP.',
      'Tester uniquement en mode Realtime sans vérifier le mode Simulation (enveloppes ICMP) de Packet Tracer.',
    ],
    summary: [
      'Excluez les adresses statiques avant la distribution DHCP.',
      'Vérifiez toujours les tables de routage des deux côtés.',
      'Utilisez `show ip dhcp binding` pour contrôler les baux distribués.',
    ],
    applicationExercises: [
      {
        prompt: 'Écrivez la commande Cisco IOS d’une route par défaut sortant vers le next-hop 203.0.113.1.',
        hint: 'Réseau 0.0.0.0 masque 0.0.0.0.',
        expected: 'ip route 0.0.0.0 0.0.0.0 203.0.113.1',
      },
    ],
    quiz: [
      {
        id: 'cpt-i-01-q1',
        question: 'Quelle commande liste les adresses IP déjà attribuées par un routeur Cisco agissant en serveur DHCP ?',
        options: ['show dhcp leases', 'show ip dhcp binding', 'show ip pool all', 'show arp dhcp'],
        correctIndex: 1,
        explanation: '`show ip dhcp binding` affiche l’association entre adresses IP attribuées et adresses MAC clientes.',
      },
    ],
    resources: [
      { title: 'Cisco IOS — Configuring DHCP', source: 'Cisco Documentation', url: 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/ipaddr_dhcp/configuration/xe-16/dhcp-xe-16-book.html' },
    ],
  },
  {
    id: 'cpt-a-01',
    specialtyId: 'packet-tracer',
    levelId: 'avance',
    moduleId: 'cpt-m3',
    moduleTitle: 'Module 3 · NAT/PAT et dépannage multi-réseaux',
    order: 1,
    title: 'NAT Overload (PAT) et validation sur topologie ISP',
    difficulty: 'Avancé',
    durationMinutes: 60,
    objectives: [
      'Identifier les interfaces `ip nat inside` et `ip nat outside`.',
      'Configurer la traduction PAT permettant à tout un LAN privé de partager une seule IP publique.',
      'Auditer les traductions actives via `show ip nat translations`.',
    ],
    prerequisites: ['ACL standard, routage par défaut et adressage RFC 1918.'],
    introduction:
      'Pour économiser l’espace IPv4 public, le PAT (Port Address Translation, ou NAT Overload) associe de nombreuses sessions privées à une unique adresse publique en réécrivant dynamiquement les numéros de ports source TCP/UDP.',
    detailedExplanation: [
      {
        heading: 'Étapes de configuration PAT sur Cisco IOS',
        paragraphs: [
          '1) Marquer l’interface côté LAN en `ip nat inside` et l’interface côté opérateur en `ip nat outside`. 2) Créer une ACL identifiant les réseaux privés autorisés à être traduits. 3) Relier cette ACL à l’interface publique avec le mot-clé essentiel `overload`.',
        ],
      },
    ],
    definitions: [
      { term: 'Inside Local', definition: 'Adresse IP privée assignée à un hôte interne avant traduction.' },
      { term: 'Inside Global', definition: 'Adresse IP publique vue depuis Internet après traduction PAT.' },
    ],
    examples: [
      {
        title: 'PAT complet sur routeur de bordure',
        description: 'Traduction de 192.168.0.0/16 derrière l’IP publique de G0/0.',
        code: `R_EDGE(config)# access-list 10 permit 192.168.0.0 0.0.255.255\nR_EDGE(config)# interface g0/1\nR_EDGE(config-if)# ip nat inside\nR_EDGE(config)# interface g0/0\nR_EDGE(config-if)# ip nat outside\nR_EDGE(config)# ip nat inside source list 10 interface g0/0 overload\nR_EDGE# show ip nat translations`,
        language: 'ios',
      },
    ],
    caseStudy: {
      title: 'Un seul poste accède à Internet à la fois',
      context: 'Le premier PC ouvre une page web mais le second ne reçoit aucune réponse.',
      solution:
        'Le mot-clé `overload` a été omis dans la commande `ip nat inside source list...`, forçant un mappage dynamique 1-pour-1 sur l’unique adresse publique.',
    },
    commonErrors: [
      'Inverser `ip nat inside` et `ip nat outside`.',
      'Oublier le mot-clé `overload` en fin de règle PAT.',
      'Ne pas avoir configuré de route par défaut vers le routeur ISP.',
    ],
    summary: [
      'NAT inside = LAN privé ; NAT outside = WAN/ISP.',
      'Le mot-clé `overload` active le multiplexage par numéros de port.',
      'Inspectez toujours `show ip nat statistics` et `show ip nat translations`.',
    ],
    applicationExercises: [
      {
        prompt: 'Quelle table distingue Inside Local et Inside Global dans Cisco IOS ?',
        hint: 'Commande `show ip nat ...`',
        expected: 'show ip nat translations',
      },
    ],
    quiz: [
      {
        id: 'cpt-a-01-q1',
        question: 'Quel mot-clé active le PAT (partage d’une seule IP publique par plusieurs hôtes) ?',
        options: ['dynamic', 'static', 'overload', 'multiplex'],
        correctIndex: 2,
        explanation: 'Le mot-clé `overload` indique à IOS d’utiliser les numéros de port TCP/UDP pour multiplexer les sessions.',
      },
    ],
    resources: [
      { title: 'RFC 3022 — Traditional IP Network Address Translator', source: 'IETF', url: 'https://datatracker.ietf.org/doc/html/rfc3022' },
    ],
  },
  {
    id: 'cpt-e-01',
    specialtyId: 'packet-tracer',
    levelId: 'expert',
    moduleId: 'cpt-m4',
    moduleTitle: 'Module 4 · Architecture multisite et audit Packet Tracer',
    order: 1,
    title: 'Déploiement multisite sécurisé : OSPF + VLAN + HSRP + NAT',
    difficulty: 'Expert',
    durationMinutes: 90,
    objectives: [
      'Assembler un plan d’adressage VLSM cohérent reliant siège, agence et DMZ.',
      'Vérifier la résilience de la topologie par coupure volontaire de liens en mode Simulation.',
      'Documenter un dossier d’audit exploitable en situation professionnelle.',
    ],
    prerequisites: ['Tous les modules Packet Tracer intermédiaires et avancés.'],
    introduction:
      'Ce chapitre synthétise l’ensemble des compétences Packet Tracer dans un scénario d’entreprise complet : segmentation VLAN, commutation multicouche redondante, routage OSPF, filtrage DMZ par ACL étendues et sortie Internet PAT.',
    detailedExplanation: [
      {
        heading: 'Méthodologie de validation professionnelle dans Packet Tracer',
        paragraphs: [
          'Un TP expert ne se valide jamais par un simple ping unique. L’évaluation réelle exige : (1) des tests de connectivité croisés, (2) des coupures de liens redondants pour prouver la convergence HSRP/STP/OSPF, (3) des tests négatifs confirmant que les ACL bloquent les accès interdits, et (4) la sauvegarde propre de toutes les configurations.',
        ],
      },
    ],
    definitions: [
      { term: 'Test négatif', definition: 'Vérification qu’un flux interdit (ex. Invités vers Serveurs RH) est effectivement rejeté par la sécurité.' },
      { term: 'DMZ', definition: 'Zone démilitarisée hébergeant les services exposés (web, DNS public) isolée du réseau interne.' },
    ],
    examples: [
      {
        title: 'Grille de commandes de recette finale',
        description: 'À exécuter sur chaque équipement avant validation du fichier `.pkt`.',
        code: `show vlan brief\nshow interfaces trunk\nshow spanning-tree summary\nshow standby brief\nshow ip ospf neighbor\nshow ip route\nshow access-lists\nshow ip nat translations`,
        language: 'ios',
      },
    ],
    caseStudy: {
      title: 'Bascule de lien cœur de réseau sur perte d’alimentation',
      context: 'Le commutateur multicouche principal MLS1 tombe en panne durant les heures de production.',
      solution:
        'Vérifier dans Packet Tracer en éteignant physiquement MLS1 que le switch de secours MLS2 devient HSRP Active et Root Bridge STP, et que les stations accèdent toujours à la DMZ en moins de 3 secondes après reprise.',
    },
    commonErrors: [
      'Valider la connectivité uniquement avant d’appliquer les ACL de sécurité.',
      'Laisser les ports inutilisés actifs sur le VLAN 1 (risque de branchement sauvage).',
      'Oublier de tester le scénario de panne redondante.',
    ],
    summary: [
      'Documentez toujours plan d’adressage, matrice de flux et schémas de câblage.',
      'Exécutez systématiquement tests positifs, tests négatifs et tests de bascule.',
    ],
    applicationExercises: [
      {
        prompt: 'Citez deux actions de durcissement Layer 2 indispensables sur les ports inutilisés d’un commutateur Cisco.',
        hint: 'Désactivation administrative et VLAN parking.',
        expected: 'Les affecter à un VLAN isolé sans routage (VLAN parking) et exécuter `shutdown`.',
      },
    ],
    quiz: [
      {
        id: 'cpt-e-01-q1',
        question: 'Quel type de test prouve qu’une ACL de protection protège réellement une zone serveur contre le VLAN Invités ?',
        options: ['Un test de débit', 'Un test négatif depuis un poste Invités vers un serveur interne', 'Un `show running-config` seul', 'Un redémarrage du switch'],
        correctIndex: 1,
        explanation: 'Un test négatif vérifie de façon empirique que le trafic interdit est réellement bloqué et que les compteurs `matches` de l’ACL s’incrémentent.',
      },
    ],
    resources: [
      { title: 'Cisco CCNA 200-301 Exam Topics', source: 'Cisco', url: 'https://learningnetwork.cisco.com/s/ccna-exam-topics' },
    ],
  },
  {
    id: 'cpt-i-02',
    specialtyId: 'packet-tracer',
    levelId: 'intermediaire',
    moduleId: 'cpt-m-i2',
    moduleTitle: 'Commutation avancée sous Packet Tracer',
    order: 2,
    title: 'Commutateurs Cisco, VLAN, Trunk 802.1Q et Port Security',
    difficulty: 'Intermédiaire',
    durationMinutes: 55,
    objectives: [
      'Créer et nommer plusieurs VLAN sur un Catalyst 2960 dans Packet Tracer.',
      'Configurer une liaison Trunk IEEE 802.1Q avec VLAN natif dédié et liste autorisée.',
      'Sécuriser les ports d’accès via Port Security (sticky MAC et mode restrict/shutdown).',
      'Diagnostiquer un défaut de connectivité inter-switch avec `show interfaces trunk` et `show port-security`.',
    ],
    prerequisites: ['cpt-f-01', 'cpt-i-01'],
    introduction:
      'Dans Cisco Packet Tracer, la maîtrise des commutateurs Catalyst 2960 constitue le socle de la quasi-totalité des travaux pratiques CCNA. Ce chapitre détaille la segmentation VLAN, le marquage 802.1Q, la prévention du VLAN Hopping et le durcissement des ports d’accès par Port Security.',
    detailedExplanation: [
      {
        heading: 'Création des VLAN et affectation des ports d’accès',
        paragraphs: [
          'Un VLAN isole un domaine de diffusion au niveau 2. Chaque port relié à un poste client doit être explicitement forcé en mode `access` pour désactiver la négociation dynamique DTP (`switchport nonegotiate` sur les ports trunk).',
          'Il est recommandé de créer un VLAN de parking (ex. VLAN 999) pour tous les ports inutilisés, puis de les désactiver administrativement (`shutdown`).',
        ],
      },
      {
        heading: 'Trunking 802.1Q et VLAN natif sécurisé',
        paragraphs: [
          'Une liaison Trunk transporte simultanément le trafic de plusieurs VLAN entre deux commutateurs ou vers un routeur (Router-on-a-Stick) en insérant une étiquette 802.1Q de 4 octets dans l’en-tête Ethernet.',
          'Par défaut, le VLAN natif (non étiqueté) est le VLAN 1. Par sécurité, changez-le pour un VLAN inutilisé (ex. VLAN 99) identique des deux côtés et limitez les VLAN autorisés via `switchport trunk allowed vlan`.',
        ],
      },
      {
        heading: 'Port Security contre les branchements non autorisés',
        paragraphs: [
          'Port Security limite le nombre d’adresses MAC autorisées sur un port d’accès. L’option `mac-address sticky` apprend dynamiquement la première MAC légitime et l’inscrit dans la `running-config`. En cas de violation, le mode `shutdown` (défaut) coupe le port, `restrict` rejette les trames et incrémente le compteur de violation, tandis que `protect` rejette silencieusement.',
        ],
      },
    ],
    definitions: [
      { term: 'IEEE 802.1Q', definition: 'Norme insérant une étiquette de 4 octets (TPID, PCP, DEI, VLAN ID 12 bits) dans la trame Ethernet.' },
      { term: 'VLAN natif', definition: 'VLAN dont les trames traversent une liaison Trunk 802.1Q sans étiquette.' },
      { term: 'Sticky MAC', definition: 'Apprentissage automatique d’adresse MAC conservé dans la configuration en cours avec Port Security.' },
    ],
    examples: [
      {
        title: 'Configuration Trunk + Port Security (Catalyst 2960)',
        description: 'Extrait IOS directement applicable dans la CLI d’un switch Packet Tracer.',
        language: 'cisco',
        code: `vlan 10
 name UTILISATEURS
vlan 20
 name SERVEURS
vlan 99
 name NATIF_TRUNK
!
interface GigabitEthernet0/1
 switchport mode trunk
 switchport trunk native vlan 99
 switchport trunk allowed vlan 10,20,99
 switchport nonegotiate
!
interface FastEthernet0/1
 switchport mode access
 switchport access vlan 10
 switchport port-security
 switchport port-security maximum 2
 switchport port-security mac-address sticky
 switchport port-security violation restrict`,
      },
    ],
    caseStudy: {
      title: 'Alerte « Native VLAN mismatch » dans Packet Tracer',
      context: 'Après configuration de deux Catalyst 2960, la console affiche `%CDP-4-NATIVE_VLAN_MISMATCH` et les postes du VLAN 10 ne joignent plus le serveur.',
      solution: 'La commande `show interfaces trunk` révèle un VLAN natif à 99 sur SW1 et encore à 1 sur SW2. L’application de `switchport trunk native vlan 99` sur SW2 rétablit immédiatement la communication.',
    },
    commonErrors: [
      'Oublier de créer le VLAN dans la base (`vlan 10`) avant de le déclarer dans `allowed vlan`.',
      'Activer `switchport port-security` sur un port encore en mode `dynamic auto`.',
      'Oublier `write memory` ou `copy running-config startup-config` après l’apprentissage sticky MAC.',
    ],
    summary: [
      'Forcer les ports en `access` ou `trunk` explicite et éviter le VLAN 1 comme VLAN natif.',
      'Port Security protège l’accès physique contre l’usurpation et le flooding MAC.',
      'Vérifier systématiquement avec `show vlan brief`, `show interfaces trunk` et `show port-security interface`.',
    ],
    applicationExercises: [
      {
        prompt: 'Quelle commande IOS affiche rapidement l’affectation de chaque port d’accès à son VLAN ?',
        hint: 'Commande de consultation concise sur commutateur.',
        expected: 'show vlan brief',
      },
    ],
    quiz: [
      {
        id: 'cpt-i-02-q1',
        question: 'Quel mode de violation Port Security bloque les trames illégitimes et incrémente le compteur sans fermer le port ?',
        options: ['protect', 'restrict', 'shutdown', 'nonegotiate'],
        correctIndex: 1,
        explanation: 'Le mode `restrict` rejette le trafic non autorisé, enregistre un message syslog et incrémente le compteur de violation tout en maintenant le port actif.',
      },
    ],
    resources: [
      { title: 'Cisco — Catalyst 2960 Switch Configuration Guide', source: 'Cisco', url: 'https://www.cisco.com/c/en/us/support/switches/catalyst-2960-series-switches/tsd-products-support-series-home.html' },
    ],
  },
  {
    id: 'cpt-a-02',
    specialtyId: 'packet-tracer',
    levelId: 'avance',
    moduleId: 'cpt-m-a2',
    moduleTitle: 'Routage dynamique et inspection de paquets',
    order: 2,
    title: 'OSPFv2 multi-aires, ACL étendues et diagnostic Simulation',
    difficulty: 'Avancé',
    durationMinutes: 65,
    objectives: [
      'Déployer OSPFv2 avec une aire dorsale (Area 0) et des aires secondaires pour segmenter les LSDB.',
      'Positionner une ACL étendue au plus près de la source et vérifier les compteurs `matches`.',
      'Exploiter le mode Simulation de Packet Tracer pour inspecter les couches OSI 2 à 4 d’un paquet.',
      'Configurer `passive-interface` pour bloquer les paquets Hello OSPF inutiles vers les LAN utilisateurs.',
    ],
    prerequisites: ['cpt-i-02', 'net-a-01'],
    introduction:
      'La combinaison d’OSPFv2 multi-aires et d’ACL étendues permet de bâtir une dorsale routée performante et finement filtrée. Le mode Simulation de Packet Tracer devient alors un microscope indispensable pour observer exactement où et pourquoi une trame est acceptée ou détruite.',
    detailedExplanation: [
      {
        heading: 'OSPFv2 multi-aires et rôle de l’ABR',
        paragraphs: [
          'En OSPFv2 (RFC 2328), chaque aire secondaire doit être raccordée à l’aire dorsale Area 0. Les routeurs de bordure d’aire (ABR) isolent les calculs SPF locaux : une instabilité dans l’Area 10 n’oblige pas les routeurs de l’Area 20 à recalculer toute leur base d’état de liens (LSDB).',
          'Il est de bonne pratique de figer explicitement un `router-id` unique et de déclarer `passive-interface` sur toutes les interfaces vers des utilisateurs finaux.',
        ],
      },
      {
        heading: 'ACL étendues et logique de traitement séquentiel',
        paragraphs: [
          'Les ACL étendues (100–199 ou nommées) filtrent sur l’IP source, l’IP destination, le protocole (TCP/UDP/ICMP) et les ports. Les règles sont lues de haut en bas jusqu’à la première correspondance, avec un `deny ip any any` implicite à la fin.',
          'Pour éviter d’acheminer inutilement du trafic voué à être rejeté, placez les ACL étendues le plus près possible de la source du flux.',
        ],
      },
      {
        heading: 'Méthode de dépannage via le mode Simulation',
        paragraphs: [
          'Basculez en mode Simulation, filtrez les événements (ICMP, OSPF, TCP, ARP) et envoyez un PDU simple. Cliquez sur l’enveloppe à chaque saut pour comparer les onglets Inbound PDU Details et Outbound PDU Details : vous repérez instantanément une passerelle manquante, un masque erroné ou une règle ACL qui rejette le paquet.',
        ],
      },
    ],
    definitions: [
      { term: 'ABR', definition: 'Area Border Router : routeur OSPF possédant au moins une interface dans Area 0 et une autre dans une aire secondaire.' },
      { term: 'passive-interface', definition: 'Option empêchant l’émission de paquets Hello OSPF sur une interface LAN tout en annonçant son préfixe.' },
      { term: 'PDU Details', definition: 'Inspecteur de trames/paquets du mode Simulation de Packet Tracer affichant chaque champ binaire et décodé.' },
    ],
    examples: [
      {
        title: 'OSPFv2 multi-aires + ACL étendue nommée',
        description: 'Autorise HTTPS vers le serveur web et bloque tout accès direct du VLAN Invités vers le LAN Admin.',
        language: 'cisco',
        code: `router ospf 1
 router-id 1.1.1.1
 passive-interface GigabitEthernet0/0
 network 10.0.0.0 0.0.0.3 area 0
 network 192.168.10.0 0.0.0.255 area 10
!
ip access-list extended ACL_INVITES_IN
 permit tcp 192.168.50.0 0.0.0.255 host 172.16.10.10 eq 443
 deny ip 192.168.50.0 0.0.0.255 192.168.10.0 0.0.0.255
 permit ip any any`,
      },
    ],
    caseStudy: {
      title: 'Perte d’adjacence OSPF entre R1 et R2',
      context: 'Après ajout d’une ACL sur la liaison série, `show ip ospf neighbor` reste vide.',
      solution: 'Le mode Simulation montre le paquet OSPF (IP protocole 89, multicast 224.0.0.5) bloqué par le `deny` implicite de l’ACL. Ajout de `permit ospf any any` en tête de liste : l’adjacence passe immédiatement en état FULL.',
    },
    commonErrors: [
      'Oublier de spécifier un masque générique (wildcard) inversé dans les instructions `network` et ACL.',
      'Placer un `deny` global avant un `permit` spécifique plus précis.',
      'Bloquer involontairement le trafic de contrôle OSPF (protocole IP 89) ou ICMP dans une ACL.',
    ],
    summary: [
      'Toute aire OSPF secondaire doit être reliée à Area 0 via un ABR.',
      'Une ACL étendue se place au plus près de la source et se termine par un `deny ip any any` implicite.',
      'Le mode Simulation prouve le cheminement réel couche par couche avant de valider un TP.',
    ],
    applicationExercises: [
      {
        prompt: 'Quel masque générique (wildcard) correspond au réseau 192.168.10.0/26 ?',
        hint: '255.255.255.255 moins 255.255.255.192.',
        expected: '0.0.0.63',
      },
    ],
    quiz: [
      {
        id: 'cpt-a-02-q1',
        question: 'Où recommande-t-on de placer une ACL étendue Cisco ?',
        options: ['Au plus près de la destination', 'Au plus près de la source du trafic', 'Uniquement sur les switches d’accès', 'Sur le serveur DNS'],
        correctIndex: 1,
        explanation: 'Filtrer au plus près de la source évite de consommer de la bande passante pour des paquets qui seront finalement rejetés.',
      },
    ],
    resources: [
      { title: 'RFC 2328 — OSPF Version 2', source: 'IETF', url: 'https://datatracker.ietf.org/doc/html/rfc2328' },
    ],
  },
];

