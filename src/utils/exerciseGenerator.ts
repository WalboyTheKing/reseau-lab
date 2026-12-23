import { ExerciseItem } from '../types/lms.ts';
import { calculateIPv4, requiredCidrForHosts } from './ipEngine.ts';

/**
 * Compresse une adresse IPv6 de 8 hextets en notation canonique RFC 5952.
 */
export function compressIPv6(fullAddress: string): string {
  const parts = fullAddress
    .trim()
    .toLowerCase()
    .split(':')
    .map((h) => h.replace(/^0+/, '') || '0');

  if (parts.length !== 8) {
    throw new Error(`Adresse IPv6 complète attendue (8 hextets) : "${fullAddress}"`);
  }

  let bestStart = -1;
  let bestLen = 0;
  let currStart = -1;
  let currLen = 0;

  for (let i = 0; i < parts.length; i++) {
    if (parts[i] === '0') {
      if (currStart === -1) currStart = i;
      currLen += 1;
      if (currLen > bestLen) {
        bestStart = currStart;
        bestLen = currLen;
      }
    } else {
      currStart = -1;
      currLen = 0;
    }
  }

  // RFC 5952 : ne pas compresser un seul hextet '0' isolé
  if (bestLen < 2) {
    return parts.join(':');
  }

  const left = parts.slice(0, bestStart).join(':');
  const right = parts.slice(bestStart + bestLen).join(':');
  return `${left}::${right}`;
}

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

/**
 * Générateur vérifié d'exercices IPv4, CIDR, VLSM et IPv6 RFC 5952.
 * Peut recevoir un PRNG déterministe `rng` pour les tests unitaires.
 */
export function generateIpIpv6Series(
  seedTag: string = String(Date.now()),
  rng: () => number = Math.random
): ExerciseItem[] {
  const privateBases = [
    [10, randInt(rng, 0, 20), randInt(rng, 0, 250)],
    [172, randInt(rng, 16, 31), randInt(rng, 0, 250)],
    [192, 168, randInt(rng, 1, 200)],
  ] as const;

  const mkHostIp = (): string => {
    const base = pick(rng, privateBases);
    return `${base[0]}.${base[1]}.${base[2]}.${randInt(rng, 2, 253)}`;
  };

  // 1. Adresse réseau IPv4
  const netCidr = pick(rng, [25, 26, 27, 28, 29, 30] as const);
  const netIp = mkHostIp();
  const netCalc = calculateIPv4(netIp, netCidr);

  // 2. Adresse de broadcast IPv4
  const bcastCidr = pick(rng, [24, 25, 26, 27, 28] as const);
  const bcastIp = mkHostIp();
  const bcastCalc = calculateIPv4(bcastIp, bcastCidr);

  // 3. Masque générique (wildcard) Cisco
  const wcCidr = pick(rng, [22, 23, 24, 25, 26, 27, 28, 29, 30] as const);
  const wcCalc = calculateIPv4(`192.168.${randInt(rng, 1, 100)}.0`, wcCidr);

  // 4. Nombre d'hôtes utilisables
  const hostCidr = pick(rng, [23, 24, 25, 26, 27, 28, 29, 30] as const);
  const hostCalc = calculateIPv4(`10.${randInt(rng, 1, 50)}.0.0`, hostCidr);

  // 5. Dimensionnement VLSM (préfixe CIDR minimal)
  const hostsNeeded = pick(rng, [6, 12, 14, 20, 28, 45, 55, 60, 95, 110, 180, 240, 350, 500] as const);
  const reqCidr = requiredCidrForHosts(hostsNeeded);
  const reqCalc = calculateIPv4('10.0.0.0', reqCidr);

  // 6. Compression IPv6 RFC 5952
  const seg1 = randInt(rng, 0x0010, 0x0fff).toString(16).padStart(4, '0');
  const seg2 = randInt(rng, 0x0001, 0x00ff).toString(16).padStart(4, '0');
  const segLast = randInt(rng, 0x0001, 0x00fe).toString(16).padStart(4, '0');
  const zeroMode = pick(rng, ['middle4', 'middle3', 'trailing', 'singleZeroAndRun'] as const);
  let fullIpv6: string;
  if (zeroMode === 'middle4') {
    fullIpv6 = `2001:0db8:${seg1}:0000:0000:0000:0000:${segLast}`;
  } else if (zeroMode === 'middle3') {
    fullIpv6 = `2001:0db8:${seg1}:${seg2}:0000:0000:0000:${segLast}`;
  } else if (zeroMode === 'trailing') {
    fullIpv6 = `2001:0db8:${seg1}:${seg2}:0000:0000:0000:0000`;
  } else {
    fullIpv6 = `2001:0db8:0000:${seg1}:0000:0000:0000:${segLast}`;
  }
  const compressedIpv6 = compressIPv6(fullIpv6);

  return [
    {
      id: `gen-net-${seedTag}`,
      specialtyId: 'reseaux',
      levelId: 'intermediaire',
      chapterId: 'net-i-01',
      type: 'ip-calc',
      difficulty: 'Intermédiaire',
      points: 3,
      title: 'Généré · Adresse réseau IPv4',
      prompt: `Quelle est l’adresse réseau du sous-réseau contenant ${netIp}/${netCidr} ?`,
      correctAnswer: netCalc.networkAddress,
      hint: `Masque ${netCalc.subnetMask} (pas de bloc de ${Math.pow(2, 32 - netCidr)} sur le dernier octet).`,
      explanation: `Avec le masque /${netCidr} (${netCalc.subnetMask}), l’adresse réseau est ${netCalc.networkAddress} et la plage utilisable va de ${netCalc.firstUsable} à ${netCalc.lastUsable}.`,
    },
    {
      id: `gen-bcast-${seedTag}`,
      specialtyId: 'reseaux',
      levelId: 'intermediaire',
      chapterId: 'net-i-01',
      type: 'ip-calc',
      difficulty: 'Intermédiaire',
      points: 3,
      title: 'Généré · Adresse de diffusion (Broadcast)',
      prompt: `Quelle est l’adresse de diffusion (broadcast) de ${bcastIp}/${bcastCidr} ?`,
      correctAnswer: bcastCalc.broadcastAddress,
      hint: `Le broadcast est l’adresse juste avant le sous-réseau suivant (réseau ${bcastCalc.networkAddress}).`,
      explanation: `Pour ${bcastIp}/${bcastCidr}, le réseau commence à ${bcastCalc.networkAddress} et se termine par l’adresse de diffusion ${bcastCalc.broadcastAddress}.`,
    },
    {
      id: `gen-wc-${seedTag}`,
      specialtyId: 'packet-tracer',
      levelId: 'avance',
      chapterId: 'cpt-a-02',
      type: 'ip-calc',
      difficulty: 'Avancé',
      points: 3,
      title: 'Généré · Masque générique (Wildcard) Cisco',
      prompt: `Quel masque générique (wildcard) faut-il saisir dans une ACL ou OSPF pour un préfixe /${wcCidr} (masque ${wcCalc.subnetMask}) ?`,
      correctAnswer: wcCalc.wildcardMask,
      hint: 'Calculez 255.255.255.255 moins le masque de sous-réseau.',
      explanation: `Le wildcard inverse chaque bit du masque ${wcCalc.subnetMask} : 255.255.255.255 - ${wcCalc.subnetMask} = ${wcCalc.wildcardMask}.`,
    },
    {
      id: `gen-hosts-${seedTag}`,
      specialtyId: 'reseaux',
      levelId: 'fondamentaux',
      chapterId: 'net-f-03',
      type: 'ip-calc',
      difficulty: 'Débutant',
      points: 2,
      title: 'Généré · Nombre d’hôtes utilisables',
      prompt: `Combien d’adresses hôtes utilisables offre un sous-réseau /${hostCidr} (hors réseau et broadcast) ?`,
      correctAnswer: String(hostCalc.usableHosts),
      hint: `Utilisez la formule 2^(32 - ${hostCidr}) - 2.`,
      explanation: `Un /${hostCidr} dispose de ${32 - hostCidr} bits hôtes, soit ${hostCalc.totalAddresses} adresses totales et ${hostCalc.usableHosts} hôtes utilisables.`,
    },
    {
      id: `gen-vlsm-${seedTag}`,
      specialtyId: 'reseaux',
      levelId: 'intermediaire',
      chapterId: 'net-i-02',
      type: 'fill-blank',
      difficulty: 'Intermédiaire',
      points: 3,
      title: 'Généré · Dimensionnement VLSM',
      prompt: `Quel préfixe CIDR minimal (au format /XX) permet d’adresser un LAN de ${hostsNeeded} hôtes (passerelle incluse) ?`,
      correctAnswer: `/${reqCidr}`,
      hint: `Trouvez le plus petit entier h tel que 2^h - 2 >= ${hostsNeeded}, puis faites 32 - h.`,
      explanation: `Le préfixe /${reqCidr} (${reqCalc.subnetMask}) offre ${reqCalc.usableHosts} adresses utilisables, ce qui suffit pour ${hostsNeeded} hôtes sans gaspillage excessif.`,
    },
    {
      id: `gen-ipv6-${seedTag}`,
      specialtyId: 'reseaux',
      levelId: 'fondamentaux',
      chapterId: 'net-f-04',
      type: 'fill-blank',
      difficulty: 'Débutant',
      points: 3,
      title: 'Généré · Compression IPv6 (RFC 5952)',
      prompt: `Compressez selon la RFC 5952 l’adresse IPv6 suivante : ${fullIpv6}`,
      correctAnswer: compressedIpv6,
      hint: 'Retirez les zéros en tête de chaque hextet et remplacez la plus longue suite de blocs 0000 par `::` (une seule fois).',
      explanation: `En retirant les zéros non significatifs et en appliquant la RFC 5952, la forme canonique est : ${compressedIpv6}.`,
    },
  ];
}
