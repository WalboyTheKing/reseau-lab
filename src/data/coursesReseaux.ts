import { Chapter } from '../types/lms.ts';

export const COURSES_RESEAUX: Chapter[] = [
  {
    id: 'net-f-01',
    specialtyId: 'reseaux',
    levelId: 'fondamentaux',
    moduleId: 'net-m1',
    moduleTitle: 'Module 1 · Architecture et modèles de référence',
    order: 1,
    title: 'Introduction aux réseaux informatiques et topologies',
    difficulty: 'Débutant',
    durationMinutes: 35,
    objectives: [
      'Distinguer les portées PAN, LAN, MAN et WAN selon leur couverture géographique et leur débit.',
      'Identifier le rôle des équipements d’interconnexion : commutateur, routeur, point d’accès et pare-feu.',
      'Comparer les supports cuivre (paire torsadée), fibre optique et liaisons radio Wi-Fi.',
    ],
    prerequisites: ['Connaissances générales d’un poste informatique et d’un système d’exploitation.'],
    introduction:
      'Un réseau informatique relie des terminaux autonomes afin d’échanger des données de manière fiable, mesurable et sécurisée. Comprendre son périmètre physique et logique constitue le socle indispensable avant toute configuration d’équipement.',
    detailedExplanation: [
      {
        heading: '1. Classification par portée géographique',
        paragraphs: [
          'Les ingénieurs réseau classent les infrastructures selon leur étendue et leur autorité d’administration. Un PAN (Personal Area Network) relie des périphériques personnels sur quelques mètres (Bluetooth, USB). Un LAN (Local Area Network) dessert un bureau, une salle de classe ou un bâtiment sous administration unique.',
          'À l’échelle urbaine, un MAN (Metropolitan Area Network) interconnecte plusieurs sites d’une même ville. Enfin, un WAN (Wide Area Network) couvre des régions ou des pays en s’appuyant généralement sur des opérateurs de télécommunications (MPLS, fibre noire, VPN IPsec sur Internet).',
        ],
        bullets: [
          'PAN : 1 à 10 mètres — faible latence, consommation réduite.',
          'LAN : bâtiment / campus — Ethernet IEEE 802.3 (1 Gbit/s à 100 Gbit/s) et Wi-Fi IEEE 802.11.',
          'MAN : métropole — boucle optique opérateur ou Metro Ethernet.',
          'WAN : interconnexion longue distance — routage inter-sites et redondance opérateur.',
        ],
      },
      {
        heading: '2. Supports de transmission et contraintes physiques',
        paragraphs: [
          'Le choix du média dépend de la distance maximale, de la bande passante requise et de la sensibilité aux interférences électromagnétiques (EMI). La paire torsadée blindée ou non blindée (Cat6 / Cat6A) reste le standard d’accès LAN jusqu’à 100 mètres.',
          'La fibre optique transporte des impulsions lumineuses : multimode (OM3/OM4) pour les liaisons courtes entre baies jusqu’à quelques centaines de mètres, et monomode (OS2) pour les artères longue distance de plusieurs dizaines de kilomètres.',
        ],
      },
    ],
    definitions: [
      { term: 'Bande passante', definition: 'Capacité théorique maximale de transfert de données d’un lien, exprimée en bit/s, Mbit/s ou Gbit/s.' },
      { term: 'Latence', definition: 'Temps écoulé entre l’émission d’un bit ou d’un paquet par la source et sa réception par la destination.' },
      { term: 'Commutateur (Switch)', definition: 'Équipement de couche 2 qui achemine les trames Ethernet en fonction des adresses MAC apprises.' },
      { term: 'Routeur', definition: 'Équipement de couche 3 qui interconnecte des réseaux IP distincts à l’aide d’une table de routage.' },
    ],
    diagram: {
      title: 'Topologie campus hiérarchique simple',
      caption: 'Organisation type reliant les postes utilisateurs (LAN) à un site distant ou Internet (WAN).',
      nodes: [
        { id: 'pc1', label: 'PC Bureau', sublabel: '192.168.10.10', type: 'pc', x: 80, y: 120 },
        { id: 'pc2', label: 'Poste Admin', sublabel: '192.168.10.20', type: 'pc', x: 80, y: 220 },
        { id: 'sw1', label: 'Switch Accès', sublabel: 'Catalyst 2960', type: 'switch', x: 260, y: 170 },
        { id: 'fw1', label: 'Pare-feu', sublabel: 'Filtrage L3/L4', type: 'firewall', x: 430, y: 170 },
        { id: 'r1', label: 'Routeur Bordure', sublabel: 'ISR 4321', type: 'router', x: 590, y: 170 },
        { id: 'wan', label: 'Réseau WAN', sublabel: 'Opérateur / Internet', type: 'cloud', x: 740, y: 170 },
      ],
      links: [
        { from: 'pc1', to: 'sw1', label: 'Cat6 1G' },
        { from: 'pc2', to: 'sw1', label: 'Cat6 1G' },
        { from: 'sw1', to: 'fw1', label: 'Trunk', highlight: true },
        { from: 'fw1', to: 'r1', label: 'DMZ/Transit' },
        { from: 'r1', to: 'wan', label: 'Fibre OS2', dashed: true },
      ],
    },
    examples: [
      {
        title: 'Vérifier la connectivité et l’interface sur un poste client',
        description: 'Commandes natives sous Windows et Linux pour inspecter son adresse IP, son masque et sa passerelle.',
        code: `# Linux / macOS\nip addr show\nip route show\nping -c 4 192.168.10.1\n\n# Windows (PowerShell / CMD)\nipconfig /all\nping -n 4 192.168.10.1`,
        language: 'bash',
      },
    ],
    caseStudy: {
      title: 'Relier deux bâtiments distants de 450 mètres',
      context:
        'Une PME possède un bâtiment administratif et un atelier séparés de 450 mètres en extérieur. L’équipe envisage initialement un câble RJ45 Cat6.',
      solution:
        'La norme IEEE 802.3 limite la paire torsadée cuivre à 100 m pour garantir le débit nominal. La solution conforme consiste à déployer une liaison fibre optique monomode OS2 ou multimode OM4 (selon le débit visé) avec des modules SFP adaptés et une protection mécanique en fourreau enterré.',
    },
    commonErrors: [
      'Confondre un commutateur (couche 2, adresses MAC) avec un routeur (couche 3, adresses IP).',
      'Dépasser les 100 m sur un câblage cuivre Ethernet, entraînant pertes de trames et erreurs CRC.',
      'Confondre débit binaire (Mbit/s) et taux de transfert en octets (Mo/s = Mbit/s ÷ 8).',
    ],
    summary: [
      'PAN, LAN, MAN et WAN décrivent le périmètre géographique d’un réseau.',
      'Le commutateur segmente localement les collisions et apprend les adresses MAC.',
      'Le routeur assure la communication entre réseaux IP différents.',
      'La fibre optique s’impose dès que la distance dépasse 100 m ou en présence d’interférences.',
    ],
    applicationExercises: [
      {
        prompt: 'Quel débit maximal théorique en Mo/s correspond à un lien Ethernet 1 Gbit/s (sans surcharge protocolaire) ?',
        hint: '1 octet = 8 bits.',
        expected: '125 Mo/s (1000 ÷ 8).',
      },
    ],
    quiz: [
      {
        id: 'net-f-01-q1',
        question: 'Quelle est la distance maximale normalisée d’un segment Ethernet en paire torsadée Cat6 ?',
        options: ['50 mètres', '100 mètres', '300 mètres', '550 mètres'],
        correctIndex: 1,
        explanation: 'La norme IEEE 802.3 fixe la longueur maximale d’un lien cuivre à paire torsadée à 100 m (90 m de câble permanent + 10 m de cordons).',
      },
      {
        id: 'net-f-01-q2',
        question: 'Quel équipement est indispensable pour acheminer des paquets entre deux réseaux IP distincts ?',
        options: ['Répéteur', 'Concentrateur (Hub)', 'Commutateur L2', 'Routeur'],
        correctIndex: 3,
        explanation: 'Le routeur opère à la couche 3 (Réseau) et utilise une table de routage pour interconnecter des sous-réseaux IP différents.',
      },
    ],
    resources: [
      { title: 'IEEE 802.3 Ethernet Working Group', source: 'IEEE Standards', url: 'https://www.ieee802.org/3/' },
      { title: 'Cisco Networking Basics Documentation', source: 'Cisco', url: 'https://www.cisco.com/c/en/us/solutions/small-business/resource-center/networking.html' },
    ],
  },
  {
    id: 'net-f-02',
    specialtyId: 'reseaux',
    levelId: 'fondamentaux',
    moduleId: 'net-m1',
    moduleTitle: 'Module 1 · Architecture et modèles de référence',
    order: 2,
    title: 'Modèles OSI (7 couches) et TCP/IP (4 couches)',
    difficulty: 'Débutant',
    durationMinutes: 45,
    objectives: [
      'Nommer et ordonner les 7 couches du modèle OSI et leurs correspondances TCP/IP.',
      'Associer chaque unité de données de protocole (PDU) à sa couche : bit, trame, paquet, segment, donnée.',
      'Expliquer le mécanisme d’encapsulation et de désencapsulation lors d’un échange client-serveur.',
    ],
    prerequisites: ['Introduction aux réseaux informatiques.'],
    introduction:
      'Les modèles en couches découpent une communication complexe en fonctions indépendantes et normalisées. Le modèle OSI sert de référence pédagogique et de diagnostic, tandis que la pile TCP/IP structure concrètement Internet.',
    detailedExplanation: [
      {
        heading: '1. Correspondance entre OSI et TCP/IP',
        paragraphs: [
          'Le modèle OSI (ISO/IEC 7498-1) comporte 7 couches : Physique (1), Liaison de données (2), Réseau (3), Transport (4), Session (5), Présentation (6) et Application (7). La pile TCP/IP (RFC 1122) regroupe les couches 5–7 dans la couche Application et les couches 1–2 dans Accès réseau.',
          'Lors du diagnostic d’une panne, les techniciens adoptent souvent une approche ascendante (de la couche 1 vers la couche 7) : vérification du câble et du lien lumineux, puis adresse MAC/VLAN, adresse IP/passerelle, port TCP/UDP et enfin service applicatif (DNS, HTTP, TLS).',
        ],
      },
      {
        heading: '2. Encapsulation et Unités de Données (PDU)',
        paragraphs: [
          'Lorsqu’une application envoie une requête HTTP, les données descendent la pile. Chaque couche ajoute son propre en-tête (header) : la couche Transport forme un segment (TCP) ou datagramme (UDP) avec les ports source/destination ; la couche Réseau ajoute les adresses IP pour former un paquet ; la couche Liaison encapsule le tout dans une trame Ethernet avec adresses MAC et contrôle FCS (CRC).',
        ],
      },
    ],
    definitions: [
      { term: 'PDU (Protocol Data Unit)', definition: 'Nom donné aux données à une couche donnée : bit (L1), trame (L2), paquet (L3), segment/datagramme (L4).' },
      { term: 'Encapsulation', definition: 'Processus d’ajout d’en-têtes (et parfois d’une fin de trame) à mesure que les données descendent les couches.' },
      { term: 'TCP vs UDP', definition: 'TCP est orienté connexion et fiable (poignée de main en 3 étapes). UDP est sans connexion, léger et rapide.' },
    ],
    diagram: {
      title: 'Correspondance OSI et TCP/IP avec PDU',
      caption: 'Flux d’encapsulation descendant à l’émission et ascendant à la réception.',
      nodes: [
        { id: 'l7', label: 'L7–L5 Application', sublabel: 'HTTP, DNS, SSH · Données', type: 'layer', x: 180, y: 60 },
        { id: 'l4', label: 'L4 Transport', sublabel: 'TCP / UDP · Segment', type: 'layer', x: 180, y: 125 },
        { id: 'l3', label: 'L3 Réseau', sublabel: 'IPv4 / IPv6 · Paquet', type: 'layer', x: 180, y: 190 },
        { id: 'l2', label: 'L2 Liaison', sublabel: 'Ethernet / MAC · Trame', type: 'layer', x: 180, y: 255 },
        { id: 'l1', label: 'L1 Physique', sublabel: 'Signaux · Bits', type: 'layer', x: 180, y: 320 },
        { id: 'tcp_app', label: 'TCP/IP : Application', sublabel: 'Couches OSI 5, 6, 7', type: 'server', x: 560, y: 60 },
        { id: 'tcp_tr', label: 'TCP/IP : Transport', sublabel: 'Couche OSI 4', type: 'api', x: 560, y: 125 },
        { id: 'tcp_net', label: 'TCP/IP : Internet', sublabel: 'Couche OSI 3', type: 'router', x: 560, y: 190 },
        { id: 'tcp_acc', label: 'TCP/IP : Accès réseau', sublabel: 'Couches OSI 1 et 2', type: 'switch', x: 560, y: 288 },
      ],
      links: [
        { from: 'l7', to: 'l4' },
        { from: 'l4', to: 'l3' },
        { from: 'l3', to: 'l2' },
        { from: 'l2', to: 'l1' },
        { from: 'l7', to: 'tcp_app', dashed: true },
        { from: 'l4', to: 'tcp_tr', dashed: true },
        { from: 'l3', to: 'tcp_net', dashed: true },
        { from: 'l2', to: 'tcp_acc', dashed: true },
      ],
    },
    examples: [
      {
        title: 'Ports standards à connaître impérativement',
        description: 'Référence rapide pour les diagnostics pare-feu et les captures de paquets.',
        code: `20 / 21  TCP   FTP (données / contrôle)\n22       TCP   SSH (administration chiffrée)\n53       UDP/TCP DNS (résolution de noms)\n67 / 68  UDP   DHCP (serveur / client)\n80       TCP   HTTP\n443      TCP   HTTPS (TLS)\n123      UDP   NTP (synchronisation horaire)\n161 / 162 UDP  SNMP (supervision)`,
        language: 'text',
      },
    ],
    caseStudy: {
      title: 'Diagnostic d’un site web inaccessible par nom de domaine',
      context:
        'Un utilisateur peut pinger 1.1.1.1 mais le navigateur affiche une erreur lors de la saisie d’un nom de domaine.',
      solution:
        'Les couches 1, 2 et 3 sont opérationnelles puisque l’ICMP vers l’adresse IP répond. La panne se situe à la couche Application (DNS, port 53 UDP/TCP). Vérifier le serveur DNS attribué par DHCP et tester la résolution via nslookup ou dig.',
    },
    commonErrors: [
      'Associer l’adresse MAC à la couche 3 ou l’adresse IP à la couche 2.',
      'Oublier que le champ TTL (IPv4) protège le réseau contre les boucles de routage en couche 3.',
      'Croire que HTTPS fonctionne sans TCP ni résolution DNS préalable.',
    ],
    summary: [
      'OSI définit 7 couches normalisées ; TCP/IP en regroupe les fonctions en 4 couches opérationnelles.',
      'Chaque couche dialogue logiquement avec la couche homologue du pair distant.',
      'La méthode ascendante OSI structure efficacement tout dépannage réseau.',
    ],
    applicationExercises: [
      {
        prompt: 'Citez la PDU exacte manipulée par un routeur et par un commutateur Ethernet standard.',
        hint: 'Routeur = L3, commutateur = L2.',
        expected: 'Paquet (L3) pour le routeur, Trame (L2) pour le commutateur.',
      },
    ],
    quiz: [
      {
        id: 'net-f-02-q1',
        question: 'À quelle couche du modèle OSI appartient le protocole UDP ?',
        options: ['Couche 2 (Liaison)', 'Couche 3 (Réseau)', 'Couche 4 (Transport)', 'Couche 7 (Application)'],
        correctIndex: 2,
        explanation: 'UDP et TCP sont les deux protocoles majeurs de la couche 4 (Transport).',
      },
      {
        id: 'net-f-02-q2',
        question: 'Quel est l’ordre correct des PDU de la couche Application vers la couche Physique ?',
        options: [
          'Données → Paquet → Segment → Trame → Bits',
          'Données → Segment → Paquet → Trame → Bits',
          'Bits → Trame → Paquet → Segment → Données',
          'Segment → Données → Trame → Paquet → Bits',
        ],
        correctIndex: 1,
        explanation: 'À l’émission (encapsulation descendante) : Données, puis Segment (L4), Paquet (L3), Trame (L2) et Bits (L1).',
      },
    ],
    resources: [
      { title: 'RFC 1122 — Requirements for Internet Hosts', source: 'IETF', url: 'https://datatracker.ietf.org/doc/html/rfc1122' },
    ],
  },
  {
    id: 'net-f-03',
    specialtyId: 'reseaux',
    levelId: 'fondamentaux',
    moduleId: 'net-m2',
    moduleTitle: 'Module 2 · Adressage IPv4, IPv6 et masques',
    order: 1,
    title: 'Adressage IPv4, CIDR et calcul des sous-réseaux',
    difficulty: 'Débutant',
    durationMinutes: 50,
    objectives: [
      'Décomposer une adresse IPv4 en 4 octets (32 bits) et identifier la partie réseau et la partie hôte.',
      'Calculer l’adresse réseau, l’adresse de diffusion (broadcast) et la plage d’hôtes utilisables.',
      'Reconnaître les plages privées RFC 1918 et les adresses réservées.',
    ],
    prerequisites: ['Notation binaire de base (puissances de 2 de 2⁰ à 2⁷).'],
    introduction:
      'Toute communication IP repose sur l’identification sans ambiguïté de la source et de la destination. L’adressage sans classe (CIDR, RFC 4632) permet de découper l’espace IPv4 de façon précise et économe.',
    detailedExplanation: [
      {
        heading: '1. Structure binaire et masque CIDR',
        paragraphs: [
          'Une adresse IPv4 comprend 32 bits répartis en 4 octets (ex. 192.168.10.25). Le masque de sous-réseau indique par des bits à 1 la partie réseau et par des bits à 0 la partie hôte. La notation /24 signifie que les 24 premiers bits identifient le réseau (255.255.255.0).',
          'Pour obtenir l’adresse réseau, on applique une opération ET logique bit à bit entre l’adresse IP et le masque. Pour obtenir l’adresse de diffusion, on passe tous les bits de la partie hôte à 1.',
        ],
      },
      {
        heading: '2. Plages d’adresses privées (RFC 1918)',
        paragraphs: [
          'Les adresses privées ne sont pas routables sur l’Internet public et nécessitent une traduction d’adresses (NAT/PAT) pour sortir vers le WAN.',
        ],
        bullets: [
          '10.0.0.0/8 (10.0.0.0 à 10.255.255.255) — grands réseaux d’entreprise.',
          '172.16.0.0/12 (172.16.0.0 à 172.31.255.255) — réseaux intermédiaires et Docker/VPN.',
          '192.168.0.0/16 (192.168.0.0 à 192.168.255.255) — PME, agences et réseaux domestiques.',
        ],
      },
    ],
    definitions: [
      { term: 'Adresse réseau', definition: 'Première adresse du bloc (tous les bits hôtes à 0). Non assignable à un hôte.' },
      { term: 'Adresse de broadcast', definition: 'Dernière adresse du bloc (tous les bits hôtes à 1). Diffuse vers tout le sous-réseau.' },
      { term: 'Masque générique (Wildcard)', definition: 'Inverse binaire du masque de sous-réseau, utilisé dans les ACL Cisco et OSPF.' },
    ],
    examples: [
      {
        title: 'Calcul complet pour 192.168.10.130/26',
        description: 'En /26, il reste 6 bits hôtes (pas de 2⁶ = 64 adresses par bloc).',
        code: `IP        : 192.168.10.130   (octet 4 = 10000010)\nMasque    : 255.255.255.192  (octet 4 = 11000000)\nRéseau    : 192.168.10.128   (130 ET 192 = 128)\n1er hôte  : 192.168.10.129\nDernier   : 192.168.10.190\nBroadcast : 192.168.10.191\nHôtes ut. : 2^6 - 2 = 62`,
        language: 'text',
      },
    ],
    caseStudy: {
      title: 'Choix du masque pour une salle de 50 postes',
      context: 'Vous devez dimensionner un sous-réseau pour 50 ordinateurs et une passerelle routeur (51 adresses IP requises).',
      solution:
        'Un /27 ne fournit que 30 hôtes utilisables (insuffisant). Un /26 fournit 62 hôtes utilisables (2⁶ - 2), ce qui couvre les 51 besoins tout en laissant 11 adresses de marge pour l’extension.',
    },
    commonErrors: [
      'Oublier de soustraire les 2 adresses réservées (réseau et broadcast) lors du dimensionnement d’un LAN.',
      'Attribuer l’adresse .128 ou .191 d’un /26 à une carte réseau hôte.',
      'Utiliser une adresse publique appartenant à un tiers pour un réseau interne au lieu d’une plage RFC 1918.',
    ],
    summary: [
      'Formule du nombre d’hôtes utilisables : 2^(32 - CIDR) - 2 (sauf /31 RFC 3021 et /32).',
      'La taille de bloc dans l’octet critique vaut 256 moins la valeur décimale du masque dans cet octet.',
      'Utilisez le Calculateur IP intégré à RéseauLab pour vérifier vos découpages et allocations VLSM.',
    ],
    applicationExercises: [
      {
        prompt: 'Déterminez l’adresse réseau et le broadcast de 172.16.45.200/27.',
        hint: 'Un /27 avance par pas de 32.',
        expected: 'Réseau : 172.16.45.192 · Broadcast : 172.16.45.223 (6 × 32 = 192).',
      },
    ],
    quiz: [
      {
        id: 'net-f-03-q1',
        question: 'Combien d’adresses IP utilisables offre un sous-réseau /28 ?',
        options: ['8', '14', '16', '30'],
        correctIndex: 1,
        explanation: '32 - 28 = 4 bits hôtes. 2⁴ = 16 adresses totales, moins 2 (réseau et broadcast) = 14 hôtes utilisables.',
      },
    ],
    resources: [
      { title: 'RFC 1918 — Address Allocation for Private Internets', source: 'IETF', url: 'https://datatracker.ietf.org/doc/html/rfc1918' },
      { title: 'RFC 4632 — Classless Inter-domain Routing (CIDR)', source: 'IETF', url: 'https://datatracker.ietf.org/doc/html/rfc4632' },
    ],
  },
  {
    id: 'net-i-01',
    specialtyId: 'reseaux',
    levelId: 'intermediaire',
    moduleId: 'net-m3',
    moduleTitle: 'Module 3 · Segmentation VLAN, VLSM et services',
    order: 1,
    title: 'VLAN, Trunking 802.1Q et routage inter-VLAN',
    difficulty: 'Intermédiaire',
    durationMinutes: 55,
    objectives: [
      'Segmenter un domaine de diffusion unique en plusieurs VLAN logiques indépendants.',
      'Différencier un port access d’un port trunk IEEE 802.1Q et comprendre le VLAN natif.',
      'Choisir entre Router-on-a-Stick et commutation multicouche (SVI) selon la charge.',
    ],
    prerequisites: ['Adressage IPv4 et fonctionnement d’un commutateur couche 2.'],
    introduction:
      'Sans segmentation, tous les postes d’un commutateur partagent le même domaine de diffusion, ce qui expose le trafic et dégrade les performances. Les VLAN (IEEE 802.1Q) isolent logiquement chaque service (Admin, VoIP, Invités, Serveurs).',
    detailedExplanation: [
      {
        heading: '1. Ports access vs ports trunk 802.1Q',
        paragraphs: [
          'Un port en mode access transporte un seul VLAN vers un terminal (PC, imprimante). Les trames y circulent non étiquetées. Un port en mode trunk transporte simultanément plusieurs VLAN entre deux commutateurs ou vers un routeur en insérant une étiquette (tag) de 4 octets contenant l’identifiant VLAN (12 bits).',
          'Le VLAN natif d’un trunk n’est pas étiqueté : par bonne pratique de sécurité, il doit être identique des deux côtés du lien et déplacé hors du VLAN 1 par défaut.',
        ],
      },
      {
        heading: '2. Communication inter-VLAN',
        paragraphs: [
          'Deux hôtes placés dans des VLAN différents ne peuvent pas communiquer directement en couche 2. Il faut traverser un équipement de couche 3 : soit un routeur externe configuré en sous-interfaces (Router-on-a-Stick), soit un commutateur multicouche utilisant des interfaces virtuelles SVI (Switch Virtual Interface).',
        ],
      },
    ],
    definitions: [
      { term: 'VLAN', definition: 'Réseau local virtuel créant un domaine de diffusion distinct au sein d’une infrastructure commutée.' },
      { term: 'IEEE 802.1Q', definition: 'Standard d’étiquetage ajoutant un tag de 4 octets dans l’en-tête Ethernet sur les liaisons trunk.' },
      { term: 'SVI', definition: 'Interface virtuelle commutée (interface vlan X) jouant le rôle de passerelle par défaut sur un switch L3.' },
    ],
    diagram: {
      title: 'Architecture VLAN segmentée avec Trunk 802.1Q',
      caption: 'Seules les trames des VLAN autorisés traversent le lien trunk vers la passerelle inter-VLAN.',
      nodes: [
        { id: 'v10', label: 'VLAN 10 · RH', sublabel: '192.168.10.0/24', type: 'pc', x: 90, y: 100 },
        { id: 'v20', label: 'VLAN 20 · IT', sublabel: '192.168.20.0/24', type: 'pc', x: 90, y: 240 },
        { id: 'sw', label: 'Switch L2', sublabel: 'Access + Trunk', type: 'switch', x: 340, y: 170 },
        { id: 'rtr', label: 'Routeur / L3', sublabel: 'Sub-if .10 & .20', type: 'router', x: 630, y: 170 },
      ],
      links: [
        { from: 'v10', to: 'sw', label: 'Access 10' },
        { from: 'v20', to: 'sw', label: 'Access 20' },
        { from: 'sw', to: 'rtr', label: 'Trunk 802.1Q (10,20)', highlight: true },
      ],
    },
    examples: [
      {
        title: 'Configuration VLAN et Trunk sur Cisco IOS',
        description: 'Création de deux VLAN, affectation d’un port access et sécurisation du lien trunk.',
        code: `Switch(config)# vlan 10\nSwitch(config-vlan)# name RH\nSwitch(config-vlan)# vlan 20\nSwitch(config-vlan)# name IT\nSwitch(config)# interface fa0/1\nSwitch(config-if)# switchport mode access\nSwitch(config-if)# switchport access vlan 10\nSwitch(config)# interface g0/1\nSwitch(config-if)# switchport mode trunk\nSwitch(config-if)# switchport trunk allowed vlan 10,20\nSwitch(config-if)# switchport trunk native vlan 99`,
        language: 'ios',
      },
    ],
    caseStudy: {
      title: 'Échec de communication entre deux VLAN identiques sur deux switches',
      context: 'Le PC1 (VLAN 10) sur SW1 ne joint pas le PC2 (VLAN 10) sur SW2 malgré un adressage correct.',
      solution:
        'Vérifier avec `show interfaces trunk` que le lien inter-switches est bien en mode trunk et que le VLAN 10 est présent dans la liste `allowed vlan` ainsi que dans la base VLAN (`show vlan brief`) des deux équipements.',
    },
    commonErrors: [
      'Oublier de créer le VLAN dans la base VLAN du commutateur avant de l’assigner à un port.',
      'Laisser un mismatch de VLAN natif entre deux switches connectés en trunk.',
      'Oublier la commande `encapsulation dot1q <id>` sur les sous-interfaces du routeur.',
    ],
    summary: [
      'Un VLAN = un sous-réseau IP = un domaine de diffusion.',
      'Le trunk 802.1Q transporte plusieurs VLAN grâce à l’étiquetage 4 octets.',
      'Le routage inter-VLAN passe par Router-on-a-Stick ou SVI sur switch multicouche.',
    ],
    applicationExercises: [
      {
        prompt: 'Quelle commande IOS affiche uniquement les interfaces actives en mode trunk ?',
        hint: 'Commande de vérification en mode privilégié.',
        expected: 'show interfaces trunk',
      },
    ],
    quiz: [
      {
        id: 'net-i-01-q1',
        question: 'Quelle est la taille de l’étiquette IEEE 802.1Q insérée dans une trame Ethernet sur un trunk ?',
        options: ['2 octets', '4 octets', '8 octets', '16 octets'],
        correctIndex: 1,
        explanation: 'Le tag IEEE 802.1Q ajoute exactement 4 octets (TPID 0x8100, PCP, DEI et VLAN ID sur 12 bits).',
      },
    ],
    resources: [
      { title: 'Cisco — Configuring VLANs and Trunking', source: 'Cisco Documentation', url: 'https://www.cisco.com/c/en/us/support/docs/lan-switching/vlan/10023-3.html' },
    ],
  },
  {
    id: 'net-a-01',
    specialtyId: 'reseaux',
    levelId: 'avance',
    moduleId: 'net-m4',
    moduleTitle: 'Module 4 · Routage dynamique avancé et sécurité',
    order: 1,
    title: 'OSPFv2, ACL étendues et sécurisation périmétrique',
    difficulty: 'Avancé',
    durationMinutes: 65,
    objectives: [
      'Comprendre le fonctionnement d’OSPF à état de lien (états de voisinage, DR/BDR, coût).',
      'Concevoir et placer correctement des ACL IPv4 standard et étendues.',
      'Diagnostiquer une absence de voisinage OSPF ou un filtrage ACL bloquant.',
    ],
    prerequisites: ['Routage statique, VLSM, masques wildcard et CLI Cisco IOS.'],
    introduction:
      'OSPF (Open Shortest Path First, RFC 2328) est un protocole de routage dynamique intérieur (IGP) standardisé, rapide à converger et extensible via le découpage en aires (Area 0 backbone). Combiné à des ACL bien positionnées, il forme le cœur des réseaux d’entreprise.',
    detailedExplanation: [
      {
        heading: '1. Mécanismes clés d’OSPFv2',
        paragraphs: [
          'OSPF maintient une base de données topologique (LSDB) synchronisée entre routeurs d’une même aire, puis exécute l’algorithme de Dijkstra (SPF) pour calculer l’arbre des plus courts chemins. La métrique (coût) dépend de la bande passante de référence (100 Mbit/s par défaut sur Cisco, à ajuster via `auto-cost reference-bandwidth` pour les liens Gigabit/10G).',
          'Pour établir une adjacence (`FULL`), les voisins doivent partager : le numéro d’aire, le masque de sous-réseau du lien, les timers Hello/Dead, le mot de passe d’authentification éventuel et le même drapeau stub.',
        ],
      },
      {
        heading: '2. Règle de placement des ACL Cisco',
        paragraphs: [
          'Une ACL standard (1–99) filtre uniquement l’adresse IP source : elle se place au plus près de la destination pour éviter de bloquer du trafic légitime vers d’autres réseaux. Une ACL étendue (100–199 ou nommée) filtre source, destination, protocole et port : elle se place au plus près de la source afin d’économiser la bande passante.',
          'Toute ACL se termine par un `deny ip any any` implicite : il faut toujours prévoir une règle `permit` explicite pour le trafic autorisé.',
        ],
      },
    ],
    definitions: [
      { term: 'Area 0 (Backbone)', definition: 'Aire centrale obligatoire à laquelle toutes les autres aires OSPF doivent se raccorder.' },
      { term: 'Router ID (RID)', definition: 'Identifiant 32 bits unique d’un routeur OSPF (configuré manuellement, sinon plus haute loopback, sinon plus haute IP active).' },
      { term: 'ACL étendue', definition: 'Liste de contrôle d’accès filtrant L3 (IP source/dest) et L4 (protocole, ports TCP/UDP).' },
    ],
    examples: [
      {
        title: 'OSPFv2 mono-aire et ACL nommée bloquant SSH vers un serveur',
        description: 'Notez l’ajustement de référence de bande passante pour différencier 100M, 1G et 10G.',
        code: `R1(config)# router ospf 1\nR1(config-router)# router-id 1.1.1.1\nR1(config-router)# auto-cost reference-bandwidth 10000\nR1(config-router)# passive-interface GigabitEthernet0/1\nR1(config-router)# network 10.0.12.0 0.0.0.3 area 0\nR1(config-router)# network 192.168.10.0 0.0.0.255 area 0\n\nR1(config)# ip access-list extended BLOCK_SSH_GUEST\nR1(config-ext-nacl)# deny tcp 192.168.50.0 0.0.0.255 host 192.168.10.10 eq 22\nR1(config-ext-nacl)# permit ip any any\nR1(config)# interface GigabitEthernet0/2\nR1(config-if)# ip access-group BLOCK_SSH_GUEST in`,
        language: 'ios',
      },
    ],
    caseStudy: {
      title: 'Voisinage OSPF bloqué à l’état EXSTART',
      context: 'Deux routeurs R1 et R2 s’échangent des paquets Hello mais ne passent jamais à l’état FULL.',
      solution:
        'Un blocage prolongé en EXSTART/EXCHANGE révèle généralement un décalage de MTU entre les deux interfaces IP. Alignez le MTU des deux extrémités (`ip mtu 1500`) et vérifiez avec `show ip ospf neighbor`.',
    },
    commonErrors: [
      'Oublier le `permit ip any any` final dans une ACL et couper tout le trafic.',
      'Placer une ACL standard trop près de la source et isoler accidentellement le sous-réseau entier.',
      'Utiliser un masque de sous-réseau classique au lieu du wildcard mask dans la commande `network`.',
    ],
    summary: [
      'OSPF utilise l’algorithme SPF sur une base LSDB synchronisée.',
      'Le wildcard mask est l’inverse bit à bit du masque de sous-réseau.',
      'ACL étendue près de la source ; ACL standard près de la destination.',
    ],
    applicationExercises: [
      {
        prompt: 'Quel wildcard mask correspond à un sous-réseau /30 (255.255.255.252) ?',
        hint: 'Soustrayez 255.255.255.252 de 255.255.255.255.',
        expected: '0.0.0.3',
      },
    ],
    quiz: [
      {
        id: 'net-a-01-q1',
        question: 'Où doit-on idéalement placer une ACL IPv4 étendue ?',
        options: ['Au plus près de la destination', 'Au plus près de la source', 'Toujours sur le lien WAN en sortie', 'Uniquement sur les switches L2'],
        correctIndex: 1,
        explanation: 'Une ACL étendue étant précise (IP source/dest, port), elle se place au plus près de la source afin d’écarter le trafic indésirable avant qu’il ne consomme de la bande passante.',
      },
    ],
    resources: [
      { title: 'RFC 2328 — OSPF Version 2', source: 'IETF', url: 'https://datatracker.ietf.org/doc/html/rfc2328' },
    ],
  },
  {
    id: 'net-e-01',
    specialtyId: 'reseaux',
    levelId: 'expert',
    moduleId: 'net-m5',
    moduleTitle: 'Module 5 · Architecture d’entreprise et haute disponibilité',
    order: 1,
    title: 'Haute disponibilité HSRP, QoS et conception multisites',
    difficulty: 'Expert',
    durationMinutes: 75,
    objectives: [
      'Éliminer les points de défaillance uniques (SPOF) avec HSRP/VRRP, STP Rapid-PVST+ et LACP.',
      'Prioriser les flux temps réel (VoIP, visio) par marquage DSCP et files d’attente QoS.',
      'Structurer un audit complet d’infrastructure réseau multisite.',
    ],
    prerequisites: ['OSPF, VLAN, ACL, NAT et STP.'],
    introduction:
      'En production, la panne d’un seul routeur de passerelle ou la saturation d’un lien WAN peut paralyser toute une organisation. L’ingénierie de niveau expert combine redondance matérielle/protocolaire, contrôle strict de la QoS et segmentation zero-trust.',
    detailedExplanation: [
      {
        heading: '1. Redondance de passerelle par premier saut (FHRP / HSRP)',
        paragraphs: [
          'HSRP (Hot Standby Router Protocol, propriétaire Cisco) ou VRRP (standard IETF RFC 5798) associent deux routeurs autour d’une adresse IP virtuelle et d’une adresse MAC virtuelle partagées. En cas de perte du routeur actif, le routeur de secours reprend le relais en quelques secondes (ou millisecondes avec BFD).',
          'Il est recommandé d’aligner le routeur HSRP actif avec le pont racine STP (Root Bridge) pour le même VLAN afin d’éviter des chemins sous-optimaux.',
        ],
      },
      {
        heading: '2. Qualité de Service (QoS) en 4 étapes',
        paragraphs: [
          'Une politique QoS cohérente repose sur la classification du trafic (ACL, NBAR), le marquage DiffServ (EF pour la voix, AF41 pour la vidéo, AF21 pour les données critiques), la mise en file d’attente (LLQ / CBWFQ) et la régulation/lissage (policing/shaping) en sortie WAN.',
        ],
      },
    ],
    definitions: [
      { term: 'SPOF', definition: 'Single Point of Failure : composant unique dont la défaillance provoque l’arrêt total du service.' },
      { term: 'DSCP EF (46)', definition: 'Expedited Forwarding : marquage DiffServ dédié au trafic voix temps réel exigeant une latence et gigue minimales.' },
      { term: 'LACP (802.3ad)', definition: 'Protocole standard d’agrégation de liens physiques (EtherChannel) doublant la bande passante et la tolérance aux pannes.' },
    ],
    examples: [
      {
        title: 'Configuration HSRP version 2 avec suivi de lien montant',
        description: 'Si l’interface WAN échoue, la priorité baisse de 30 points pour déclencher la bascule propre.',
        code: `R1(config)# track 1 interface GigabitEthernet0/0 line-protocol\nR1(config)# interface GigabitEthernet0/1.10\nR1(config-subif)# encapsulation dot1q 10\nR1(config-subif)# ip address 192.168.10.2 255.255.255.0\nR1(config-subif)# standby version 2\nR1(config-subif)# standby 10 ip 192.168.10.1\nR1(config-subif)# standby 10 priority 110\nR1(config-subif)# standby 10 preempt\nR1(config-subif)# standby 10 track 1 decrement 30`,
        language: 'ios',
      },
    ],
    caseStudy: {
      title: 'Audit d’une coupure VoIP lors des sauvegardes horaires',
      context: 'Les appels téléphoniques deviennent hachés chaque heure lorsque le serveur de sauvegarde réplique 20 Go vers le siège.',
      solution:
        'Le lien WAN est saturé par un trafic de fond sans priorisation. Déployer une file LLQ (Priority Queue) réservant la bande passante nécessaire aux paquets marqués DSCP EF (VoIP) et limiter la réplication hors heures ouvrées par shaping/ACL.',
    },
    commonErrors: [
      'Oublier la commande `preempt` en HSRP lorsque le retour à l’actif nominal est attendu après reprise.',
      'Déployer des liaisons redondantes sans aligner le Root Bridge STP et le routeur actif HSRP.',
      'Activer la QoS uniquement sur un sens de communication au lieu d’adapter les deux extrémités du goulot WAN.',
    ],
    summary: [
      'HSRP/VRRP garantit la continuité de la passerelle par défaut.',
      'Alignez toujours Root Bridge STP et passerelle HSRP active par VLAN.',
      'Une QoS efficace marque en bordure de confiance et priorise sur le goulot d’étranglement WAN.',
    ],
    applicationExercises: [
      {
        prompt: 'Pourquoi la valeur de priorité 110 avec décrément de 30 provoque-t-elle la bascule vers un routeur de secours laissé à la priorité par défaut (100) ?',
        hint: 'Calculez 110 - 30.',
        expected: 'La priorité chute à 80 (< 100), ce qui rend le routeur de secours prioritaire avec preempt.',
      },
    ],
    quiz: [
      {
        id: 'net-e-01-q1',
        question: 'Quel marquage DSCP est recommandé par les standards RFC pour la voix sur IP (VoIP) ?',
        options: ['Best Effort (0)', 'AF11 (10)', 'AF21 (18)', 'EF (46)'],
        correctIndex: 3,
        explanation: 'Expedited Forwarding (DSCP EF, valeur décimale 46) est dédié aux flux voix temps réel à faible latence et faible gigue.',
      },
    ],
    resources: [
      { title: 'RFC 5798 — VRRP Version 3', source: 'IETF', url: 'https://datatracker.ietf.org/doc/html/rfc5798' },
      { title: 'Cisco Enterprise Campus Architecture Guide', source: 'Cisco Validated Design', url: 'https://www.cisco.com/c/en/us/solutions/enterprise/design-zone-campus/index.html' },
    ],
  },
  {
    id: 'net-f-04',
    specialtyId: 'reseaux',
    levelId: 'fondamentaux',
    moduleId: 'net-m2',
    moduleTitle: 'Module 2 · Adressage IPv4, IPv6 et masques',
    order: 2,
    title: 'Adressage IPv6, abréviation hexadécimale et Dual-Stack',
    difficulty: 'Débutant',
    durationMinutes: 40,
    objectives: [
      'Lire et compresser correctement une adresse IPv6 de 128 bits selon la RFC 5952.',
      'Distinguer les adresses GUA (2000::/3), Link-Local (fe80::/10) et ULA (fc00::/7).',
      'Expliquer le principe de cohabitation IPv4/IPv6 en mode Dual-Stack.',
    ],
    prerequisites: ['Adressage IPv4 et bases hexadécimales (0–9, A–F).'],
    introduction:
      'Face à l’épuisement des adresses IPv4 publiques, IPv6 (RFC 8200) étend l’espace d’adressage à 128 bits tout en simplifiant l’en-tête IP et en supprimant le besoin de broadcast au profit du multicast.',
    detailedExplanation: [
      {
        heading: '1. Règles d’abréviation canonique (RFC 5952)',
        paragraphs: [
          'Une adresse IPv6 se compose de 8 groupes (hextets) de 4 chiffres hexadécimaux séparés par deux-points. Deux règles permettent de la raccourcir : (1) omettre les zéros non significatifs au début de chaque groupe, et (2) remplacer UNE SEULE suite contiguë de groupes entièrement nuls par `::`.',
        ],
        bullets: [
          '2001:0db8:0000:0000:0000:0000:0000:0001 → 2001:db8::1',
          'fe80::/10 : adresse Lien-Local obligatoire, générée automatiquement sur chaque interface IPv6.',
          '2000::/3 : adresses Unicast Globales (routables sur Internet).',
          'fc00::/7 (souvent fd00::/8) : adresses locales uniques (équivalent privé RFC 1918).',
        ],
      },
      {
        heading: '2. Transition IPv4 vers IPv6 : Dual-Stack',
        paragraphs: [
          'La méthode la plus fiable consiste à activer simultanément IPv4 et IPv6 sur les mêmes routeurs, serveurs et postes clients (Dual-Stack). Les applications modernes privilégient IPv6 lorsque le DNS retourne un enregistrement `AAAA` joignable.',
        ],
      },
    ],
    definitions: [
      { term: 'SLAAC', definition: 'Stateless Address Autoconfiguration : mécanisme permettant à un hôte IPv6 de construire son adresse via les messages Router Advertisement (ICMPv6).' },
      { term: 'Enregistrement AAAA', definition: 'Entrée DNS associant un nom de domaine à une adresse IPv6 (équivalent de A pour IPv4).' },
    ],
    examples: [
      {
        title: 'Activation Dual-Stack IPv6 sur un routeur Cisco IOS',
        description: 'La commande `ipv6 unicast-routing` active le routage IPv6 sur tout l’équipement.',
        code: `R1(config)# ipv6 unicast-routing\nR1(config)# interface GigabitEthernet0/0\nR1(config-if)# ip address 192.168.10.1 255.255.255.0\nR1(config-if)# ipv6 address 2001:db8:acad:10::1/64\nR1(config-if)# ipv6 address fe80::1 link-local\nR1(config-if)# no shutdown`,
        language: 'ios',
      },
    ],
    caseStudy: {
      title: 'Hôtes ne recevant pas de préfixe IPv6 depuis le routeur',
      context: 'L’interface G0/0 possède bien une adresse 2001:db8:acad:10::1/64 mais les PC restent uniquement en fe80::.',
      solution:
        'La commande globale `ipv6 unicast-routing` n’a pas été saisie : sans elle, le routeur n’émet pas les paquets ICMPv6 Router Advertisement (RA) nécessaires à SLAAC.',
    },
    commonErrors: [
      'Utiliser deux fois `::` dans la même adresse IPv6 (ambiguïté interdite).',
      'Omettre la commande globale `ipv6 unicast-routing` sur un routeur Cisco.',
      'Confondre la taille d’un préfixe LAN IPv6 standard (/64) avec /24 en IPv4.',
    ],
    summary: [
      'IPv6 code les adresses sur 128 bits (8 hextets de 16 bits).',
      'Une seule occurrence de `::` est autorisée par adresse.',
      'Un sous-réseau LAN IPv6 utilise quasi systématiquement le préfixe /64.',
    ],
    applicationExercises: [
      {
        prompt: 'Compressez selon la RFC 5952 : 2001:0db8:0010:0000:0000:0000:0000:0025',
        hint: 'Retirez les zéros en tête de chaque bloc puis remplacez les 4 blocs nuls par `::`.',
        expected: '2001:db8:10::25',
      },
    ],
    quiz: [
      {
        id: 'net-f-04-q1',
        question: 'Quel préfixe identifie une adresse IPv6 Link-Local obligatoire sur une interface ?',
        options: ['2000::/3', 'fc00::/7', 'fe80::/10', 'ff00::/8'],
        correctIndex: 2,
        explanation: 'La plage fe80::/10 est réservée aux adresses Link-Local non routables hors du segment local.',
      },
      {
        id: 'net-f-04-q2',
        question: 'Combien de fois le raccourci `::` peut-il apparaître dans une même adresse IPv6 valide ?',
        options: ['Une seule fois au maximum', 'Deux fois', 'Trois fois', 'Autant que nécessaire'],
        correctIndex: 0,
        explanation: 'Utiliser `::` deux fois créerait une ambiguïté mathématique sur le nombre de groupes de zéros remplacés.',
      },
    ],
    resources: [
      { title: 'RFC 8200 — Internet Protocol, Version 6 (IPv6)', source: 'IETF', url: 'https://datatracker.ietf.org/doc/html/rfc8200' },
      { title: 'RFC 5952 — IPv6 Address Text Representation', source: 'IETF', url: 'https://datatracker.ietf.org/doc/html/rfc5952' },
    ],
  },
  {
    id: 'net-i-02',
    specialtyId: 'reseaux',
    levelId: 'intermediaire',
    moduleId: 'net-m-i2',
    moduleTitle: 'Services réseau et traduction d’adresses',
    order: 2,
    title: 'VLSM avancé, DHCP, DNS et NAT/PAT',
    difficulty: 'Intermédiaire',
    durationMinutes: 60,
    objectives: [
      'Dimensionner un plan d’adressage VLSM sans gaspillage ni chevauchement.',
      'Décrire le cycle complet DORA du protocole DHCP et le rôle du relais (`ip helper-address`).',
      'Expliquer la résolution DNS récursive/itérative et les enregistrements clés (A, AAAA, CNAME, MX, PTR).',
      'Différencier NAT statique, NAT dynamique et PAT (overload) en entreprise.',
    ],
    prerequisites: ['net-f-03', 'net-i-01'],
    introduction:
      'Une infrastructure d’entreprise viable ne se limite pas au routage IP : elle s’appuie sur un découpage VLSM rigoureux, l’attribution dynamique des paramètres IP via DHCP, la résolution nominative DNS et la traduction d’adresses NAT/PAT pour accéder à Internet tout en préservant l’espace IPv4 public.',
    detailedExplanation: [
      {
        heading: 'Méthode VLSM déterministe',
        paragraphs: [
          'Le VLSM (Variable Length Subnet Masking) consiste à découper un bloc parent en sous-réseaux de tailles adaptées aux besoins réels de chaque segment. La règle absolue est de toujours trier les besoins par ordre décroissant du nombre d’hôtes.',
          'Chaque sous-réseau doit commencer sur une adresse alignée sur un multiple de sa taille de bloc (ex. /26 aligné sur 0, 64, 128, 192). On inclut généralement la passerelle par défaut et une marge de croissance de 20 % avant de choisir le préfixe.',
        ],
        bullets: [
          'LAN 100 hôtes -> /25 (126 hôtes utilisables, bloc de 128).',
          'LAN 50 hôtes -> /26 (62 hôtes utilisables, bloc de 64).',
          'LAN 25 hôtes -> /27 (30 hôtes utilisables, bloc de 32).',
          'Liaison point-à-point -> /30 (2 hôtes) ou /31 (RFC 3021 sur routeurs récents).',
        ],
      },
      {
        heading: 'DHCP (cycle DORA) et agent relais',
        paragraphs: [
          'Le protocole DHCP (RFC 2131, UDP ports 67 serveur / 68 client) automatise la distribution de l’adresse IP, du masque, de la passerelle et des serveurs DNS via quatre échanges : Discover, Offer, Request, Acknowledge.',
          'Comme les requêtes Discover sont émises en diffusion (255.255.255.255), un routeur les bloque par défaut. Sur un LAN distant du serveur DHCP central, on configure un relais (`ip helper-address`) sur l’interface passerelle du client pour transformer la diffusion en unicast vers le serveur.',
        ],
      },
      {
        heading: 'DNS et hiérarchie de résolution',
        paragraphs: [
          'Le DNS (RFC 1035, UDP/TCP 53) traduit les noms de domaine en adresses IP et inversement. Un résolveur local interroge successivement les serveurs racine, TLD puis autoritaires en mode itératif avant de mettre la réponse en cache selon son TTL.',
          'Les enregistrements fondamentaux à maîtriser sont A (nom vers IPv4), AAAA (nom vers IPv6), CNAME (alias), MX (serveurs de messagerie avec priorité) et PTR (résolution inverse).',
        ],
      },
      {
        heading: 'NAT statique, dynamique et PAT',
        paragraphs: [
          'Les adresses RFC 1918 (10/8, 172.16/12, 192.168/16) ne sont pas routables sur Internet. Le NAT statique associe de façon permanente une IP privée à une IP publique (utile pour un serveur exposé en DMZ). Le PAT (Port Address Translation, ou NAT overload) multiplexe des centaines d’hôtes privés derrière une seule IP publique en traduisant les ports TCP/UDP sources.',
        ],
      },
    ],
    definitions: [
      { term: 'DORA', definition: 'Séquence DHCP Discover, Offer, Request, Acknowledge attribuant un bail IP temporaire.' },
      { term: 'ip helper-address', definition: 'Commande Cisco transformant une diffusion DHCP locale en requête unicast vers un serveur distant.' },
      { term: 'TTL (DNS)', definition: 'Durée en secondes pendant laquelle un enregistrement DNS peut rester en cache.' },
      { term: 'PAT (Overload)', definition: 'Traduction d’adresses et de ports permettant à de nombreux hôtes privés de partager une seule IP publique.' },
    ],
    examples: [
      {
        title: 'DHCP + relais + PAT sur routeur Cisco IOS',
        description: 'Pool DHCP excluant les adresses statiques et traduction PAT vers l’interface WAN.',
        language: 'cisco',
        code: `ip dhcp excluded-address 192.168.10.1 192.168.10.20
ip dhcp pool LAN_ADMIN
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
 dns-server 192.168.50.10
!
access-list 10 permit 192.168.10.0 0.0.0.255
ip nat inside source list 10 interface GigabitEthernet0/1 overload
interface GigabitEthernet0/0
 ip nat inside
interface GigabitEthernet0/1
 ip nat outside`,
      },
    ],
    caseStudy: {
      title: 'Fusion de 3 agences dans 172.16.40.0/23',
      context: 'Trois LAN nécessitent 210, 90 et 28 hôtes plus deux liaisons WAN point-à-point.',
      solution: 'Allocation décroissante : Agence A 172.16.40.0/24 (254 hôtes), Agence B 172.16.41.0/25 (126 hôtes), Agence C 172.16.41.128/27 (30 hôtes), WAN1 172.16.41.160/30, WAN2 172.16.41.164/30. Reste 88 adresses libres pour la croissance.',
    },
    commonErrors: [
      'Allouer un /30 avant un /25 en VLSM, provoquant un désalignement et un chevauchement d’adresses.',
      'Oublier `ip nat inside` / `ip nat outside` sur les interfaces du routeur de bordure.',
      'Oublier d’exclure la passerelle et les imprimantes du pool DHCP (conflits IP garantis).',
    ],
    summary: [
      'VLSM trie toujours les besoins du plus grand au plus petit bloc.',
      'DHCP s’appuie sur le cycle DORA (UDP 67/68) et requiert un relais inter-VLAN.',
      'PAT économise les IPv4 publiques grâce au suivi des numéros de ports.',
    ],
    applicationExercises: [
      {
        prompt: 'Quel préfixe CIDR minimal allouez-vous pour un VLAN comprenant 58 postes et 1 passerelle (59 adresses) ?',
        hint: 'Calculez 2^h - 2 >= 59.',
        expected: '/26 (62 hôtes utilisables, masque 255.255.255.192).',
      },
    ],
    quiz: [
      {
        id: 'net-i-02-q1',
        question: 'Quels ports UDP sont utilisés par le protocole DHCP IPv4 ?',
        options: ['53 et 54', '67 (serveur) et 68 (client)', '80 et 443', '161 et 162'],
        correctIndex: 1,
        explanation: 'DHCP écoute sur le port UDP 67 côté serveur et répond vers le port UDP 68 côté client.',
      },
      {
        id: 'net-i-02-q2',
        question: 'Quel type d’enregistrement DNS associe un nom de domaine à une adresse IPv6 ?',
        options: ['A', 'AAAA', 'PTR', 'MX'],
        correctIndex: 1,
        explanation: 'A correspond à IPv4 (32 bits) et AAAA (Quad-A) correspond à IPv6 (128 bits).',
      },
    ],
    resources: [
      { title: 'RFC 2131 — Dynamic Host Configuration Protocol', source: 'IETF', url: 'https://datatracker.ietf.org/doc/html/rfc2131' },
      { title: 'RFC 1035 — Domain Names Implementation and Specification', source: 'IETF', url: 'https://datatracker.ietf.org/doc/html/rfc1035' },
    ],
  },
  {
    id: 'net-a-02',
    specialtyId: 'reseaux',
    levelId: 'avance',
    moduleId: 'net-m-a2',
    moduleTitle: 'Résilience couche 2 et chiffrement WAN',
    order: 2,
    title: 'STP (Rapid-PVST+), EtherChannel LACP et VPN IPsec',
    difficulty: 'Avancé',
    durationMinutes: 65,
    objectives: [
      'Comprendre l’élection du Root Bridge et les rôles de ports dans Rapid-PVST+ (IEEE 802.1w).',
      'Agréger plusieurs liens physiques en un canal logique résilient avec LACP (IEEE 802.3ad).',
      'Expliquer les phases IKEv2 / IPsec et la différence entre mode tunnel et mode transport.',
      'Identifier les erreurs critiques provoquant des boucles L2 ou un échec de négociation LACP/IPsec.',
    ],
    prerequisites: ['net-i-01', 'net-a-01'],
    introduction:
      'La haute disponibilité d’un réseau d’entreprise exige la redondance physique des liaisons. Sans mécanisme de contrôle, cette redondance crée des boucles de commutation fatales. STP les neutralise logiquement, EtherChannel les combine en débit cumulé, et IPsec sécurise les interconnexions WAN sur Internet.',
    detailedExplanation: [
      {
        heading: 'Spanning Tree Protocol (RSTP / Rapid-PVST+)',
        paragraphs: [
          'Les trames Ethernet ne possèdent pas de champ TTL : une seule boucle physique provoque une tempête de broadcast qui sature les commutateurs en quelques secondes. RSTP (IEEE 802.1w) converge en moins d’une seconde grâce aux rôles Root, Designated, Alternate et Backup.',
          'Le commutateur ayant la plus faible Bridge ID (Priorité par pas de 4096 + VLAN ID + adresse MAC) est élu Root Bridge. En production, on force explicitement les commutateurs cœur avec `spanning-tree vlan X root primary` et `root secondary`, et on active `portfast` + `bpduguard` sur les ports d’accès.',
        ],
      },
      {
        heading: 'EtherChannel et protocole LACP (IEEE 802.3ad)',
        paragraphs: [
          'Plutôt que de laisser STP bloquer un câble redondant sur deux, EtherChannel agrège jusqu’à 8 liens physiques identiques (même vitesse, duplex, VLAN natif et liste autorisée) en un seul lien logique `Port-channel` perçu comme unique par STP.',
          'LACP (standard ouvert) fonctionne en mode `active` (initie la négociation) ou `passive` (répond uniquement). Le couple `passive / passive` ne forme jamais d’agrégat ; préférez systématiquement `active / active`.',
        ],
      },
      {
        heading: 'VPN site-à-site IPsec (IKEv2 + ESP)',
        paragraphs: [
          'IPsec chiffre et authentifie le trafic IP entre deux passerelles distantes. La phase 1 (IKE) établit un canal sécurisé d’administration (SA bidirectionnel) via échange Diffie-Hellman et clés pré-partagées ou certificats X.509. La phase 2 négocie les associations de sécurité ESP (Encapsulating Security Payload) pour chiffrer les paquets utiles.',
          'En site-à-site entre deux routeurs, on emploie le mode Tunnel (encapsulation complète du paquet IP d’origine dans un nouvel en-tête IP public).',
        ],
      },
    ],
    definitions: [
      { term: 'BPDU Guard', definition: 'Protection désactivant immédiatement (`err-disable`) un port d’accès qui reçoit une trame BPDU.' },
      { term: 'LACP', definition: 'Link Aggregation Control Protocol (IEEE 802.3ad), protocole ouvert d’agrégation de liens Ethernet.' },
      { term: 'ESP (IPsec)', definition: 'Protocole IP 50 assurant confidentialité (AES-GCM), intégrité et authentification des données.' },
      { term: 'Mode Tunnel', definition: 'Mode IPsec encapsulant intégralement le paquet IP privé d’origine entre deux passerelles VPN.' },
    ],
    examples: [
      {
        title: 'Durcissement STP + LACP sur commutateur Cisco',
        description: 'Priorisation Root, PortFast/BPDU Guard et agrégat LACP actif.',
        language: 'cisco',
        code: `spanning-tree mode rapid-pvst
spanning-tree vlan 10,20,30 root primary
!
interface range GigabitEthernet0/1 - 2
 switchport mode trunk
 channel-group 1 mode active
!
interface Port-channel1
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30
!
interface GigabitEthernet0/10
 switchport mode access
 spanning-tree portfast
 spanning-tree bpduguard enable`,
      },
    ],
    caseStudy: {
      title: 'Câblage redondant entre deux switches d’étage',
      context: 'Deux liens 1 Gbps relient SW-ACC-1 au cœur, mais l’agrégat reste à l’état `down` (I - stand-alone).',
      solution: 'Vérification via `show etherchannel summary` : un côté était configuré en `passive` et l’autre également en `passive`, avec un VLAN natif divergent. Passage des deux côtés en `mode active` et alignement du VLAN natif sur 999.',
    },
    commonErrors: [
      'Laisser l’élection Root Bridge au hasard (un vieux switch d’accès avec une faible MAC devient racine).',
      'Configurer les deux extrémités LACP en `passive`.',
      'Bloquer UDP 500/4500 (IKE / NAT-T) ou le protocole IP 50 (ESP) sur le pare-feu WAN.',
    ],
    summary: [
      'Forcez toujours la priorité STP sur le cœur de réseau et activez BPDU Guard en accès.',
      'LACP agrège jusqu’à 8 liens physiques compatibles (mode `active` recommandé).',
      'IPsec site-à-site repose sur IKE + ESP en mode Tunnel.',
    ],
    applicationExercises: [
      {
        prompt: 'Quelle combinaison de modes LACP empêche la négociation d’un EtherChannel ?',
        hint: 'Au moins un côté doit initier l’échange.',
        expected: 'passive / passive (aucun des deux switches n’envoie de LACPDU en premier).',
      },
    ],
    quiz: [
      {
        id: 'net-a-02-q1',
        question: 'Quel mécanisme met un port d’accès en état `err-disable` s’il reçoit un BPDU d’un switch pirate ?',
        options: ['PortFast', 'BPDU Guard', 'LACP', 'NAT Overload'],
        correctIndex: 1,
        explanation: 'BPDU Guard protège la topologie STP en coupant immédiatement tout port accès recevant une trame BPDU.',
      },
      {
        id: 'net-a-02-q2',
        question: 'Quel numéro de protocole IP est utilisé par IPsec ESP ?',
        options: ['TCP 443', 'UDP 53', 'Protocole IP 50', 'TCP 22'],
        correctIndex: 2,
        explanation: 'ESP (Encapsulating Security Payload) est encapsulé directement au-dessus d’IP avec le numéro de protocole 50.',
      },
    ],
    resources: [
      { title: 'RFC 4303 — IP Encapsulating Security Payload (ESP)', source: 'IETF', url: 'https://datatracker.ietf.org/doc/html/rfc4303' },
      { title: 'Cisco — Configuring Rapid-PVST+ and EtherChannel', source: 'Cisco Docs', url: 'https://www.cisco.com/c/en/us/support/docs/lan-switching/spanning-tree-protocol/' },
    ],
  },
];

