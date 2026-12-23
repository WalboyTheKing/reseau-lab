import { LevelMeta, SpecialtyMeta } from '../types/lms.ts';

export const HERO_IMAGE = '/src/assets/images/hero_reseaulab_network_1798050561281.jpg';

export const SPECIALTIES: SpecialtyMeta[] = [
  {
    id: 'reseaux',
    code: 'NET',
    title: 'Réseaux et Télécommunications',
    shortTitle: 'Réseaux & Télécoms',
    subtitle: 'Fondamentaux TCP/IP, routage, commutation et sécurité',
    description:
      'Maîtrisez les architectures réseau modernes de bout en bout : modèles OSI et TCP/IP, adressage IPv4/IPv6, VLSM, VLAN, OSPF, ACL, NAT/PAT, VPN et conception haute disponibilité.',
    image: '/src/assets/images/track_networks_telecom_1798050563731.jpg',
    standards: ['RFC IETF', 'Cisco Networking Academy', 'IEEE 802.1Q / 802.1D'],
    accentHex: '#2563EB',
    levelCount: 4,
  },
  {
    id: 'packet-tracer',
    code: 'CPT',
    title: 'Cisco Packet Tracer',
    shortTitle: 'Packet Tracer',
    subtitle: 'Topologies progressives, IOS CLI et travaux pratiques guidés',
    description:
      'Apprenez à concevoir, configurer et dépanner des infrastructures Cisco réalistes dans Packet Tracer avec plans d’adressage complets, commandes IOS vérifiées et grilles de contrôle.',
    image: '/src/assets/images/track_packet_tracer_1798050562312.jpg',
    standards: ['Documentation Cisco IOS', 'CCNA 200-301', 'Topologies .pkt'],
    accentHex: '#0891B2',
    levelCount: 4,
  },
  {
    id: 'web',
    code: 'WEB',
    title: 'Développement Web',
    shortTitle: 'Développement Web',
    subtitle: 'Du HTML5/CSS3 jusqu’à l’architecture Full-Stack TypeScript',
    description:
      'Construisez des applications web fiables, accessibles et sécurisées : sémantique HTML5, CSS moderne, JavaScript, TypeScript, React, API REST Node.js/Express, tests et CI/CD.',
    image: '/src/assets/images/track_web_development_1798050562183.jpg',
    standards: ['MDN Web Docs', 'React Official Docs', 'OWASP Top 10'],
    accentHex: '#3B82F6',
    levelCount: 4,
  },
  {
    id: 'mobile',
    code: 'MOB',
    title: 'Développement Mobile',
    shortTitle: 'Développement Mobile',
    subtitle: 'Applications iOS et Android avec React Native et Expo',
    description:
      'Concevez des applications mobiles natives et multiplateformes performantes : ergonomie tactile, navigation, gestion d’état hors ligne, permissions, sécurité et publication sur les stores.',
    image: '/src/assets/images/track_mobile_development_1798050562262.jpg',
    standards: ['React Native Docs', 'Expo SDK', 'Android / iOS Guidelines'],
    accentHex: '#06B6D4',
    levelCount: 4,
  },
];

export const LEVELS: LevelMeta[] = [
  {
    id: 'fondamentaux',
    order: 1,
    title: 'Niveau 1 — Fondamentaux',
    difficulty: 'Débutant',
    summary: 'Notions essentielles, vocabulaire technique, concepts de base et premières manipulations.',
    competencies: ['Comprendre les standards', 'Identifier les composants', 'Exécuter des configurations simples'],
  },
  {
    id: 'intermediaire',
    order: 2,
    title: 'Niveau 2 — Intermédiaire',
    difficulty: 'Intermédiaire',
    summary: 'Configuration opérationnelle, développement de fonctionnalités et résolution de problèmes.',
    competencies: ['Configurer des services clés', 'Diagnostiquer les pannes courantes', 'Structurer un projet guidé'],
  },
  {
    id: 'avance',
    order: 3,
    title: 'Niveau 3 — Avancé',
    difficulty: 'Avancé',
    summary: 'Architectures complexes, optimisation, sécurité, débogage et études de cas réelles.',
    competencies: ['Optimiser et sécuriser', 'Analyser des configurations', 'Conduire un dépannage méthodique'],
  },
  {
    id: 'expert',
    order: 4,
    title: 'Niveau 4 — Expert',
    difficulty: 'Expert',
    summary: 'Conception d’architectures d’entreprise, audit, haute disponibilité et déploiement professionnel.',
    competencies: ['Concevoir des topologies multisites', 'Auditer la sécurité et la résilience', 'Industrialiser et automatiser'],
  },
];

export function getSpecialtyById(id: string): SpecialtyMeta {
  return SPECIALTIES.find((s) => s.id === id) ?? SPECIALTIES[0];
}

export function getLevelById(id: string): LevelMeta {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}
