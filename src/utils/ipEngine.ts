/**
 * Moteur fiable de calcul d'adressage IPv4, CIDR, VLSM et sous-réseaux.
 * Conforme RFC 791, RFC 1918, RFC 3021 (/31 point-à-point) et RFC 4632 (CIDR).
 */

export interface IPv4Calculation {
  input: string;
  ip: string;
  cidr: number;
  subnetMask: string;
  wildcardMask: string;
  networkAddress: string;
  broadcastAddress: string;
  firstUsable: string;
  lastUsable: string;
  totalAddresses: number;
  usableHosts: number;
  ipClass: 'A' | 'B' | 'C' | 'D' | 'E';
  scope: string;
  binaryIp: string;
  binaryMask: string;
  binaryNetwork: string;
}

export interface VLSMRequest {
  name: string;
  hostsNeeded: number;
}

export interface VLSMAllocation {
  name: string;
  hostsNeeded: number;
  cidr: number;
  subnetMask: string;
  networkAddress: string;
  broadcastAddress: string;
  firstUsable: string;
  lastUsable: string;
  usableHosts: number;
  wastedHosts: number;
}

export function isValidIPv4(ip: string): boolean {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false;
    if (part.length > 1 && part.startsWith('0')) return false;
    const n = Number(part);
    return n >= 0 && n <= 255;
  });
}

export function ipToInt(ip: string): number {
  if (!isValidIPv4(ip)) {
    throw new Error(`Adresse IPv4 invalide : "${ip}"`);
  }
  const [a, b, c, d] = ip.trim().split('.').map(Number);
  return (((a << 24) | (b << 16) | (c << 8) | d) >>> 0);
}

export function intToIp(num: number): string {
  const n = num >>> 0;
  return [
    (n >>> 24) & 255,
    (n >>> 16) & 255,
    (n >>> 8) & 255,
    n & 255,
  ].join('.');
}

export function cidrToMaskInt(cidr: number): number {
  if (!Number.isInteger(cidr) || cidr < 0 || cidr > 32) {
    throw new Error(`Préfixe CIDR invalide : /${cidr} (attendu : 0 à 32)`);
  }
  if (cidr === 0) return 0;
  return ((0xffffffff << (32 - cidr)) >>> 0);
}

export function maskToCidr(mask: string): number {
  const maskInt = ipToInt(mask);
  const bin = maskInt.toString(2).padStart(32, '0');
  if (!/^1*0*$/.test(bin)) {
    throw new Error(`Masque de sous-réseau non contigu : "${mask}"`);
  }
  return bin.indexOf('0') === -1 ? 32 : bin.indexOf('0');
}

export function intToBinaryDotted(num: number): string {
  const n = num >>> 0;
  return [
    ((n >>> 24) & 255).toString(2).padStart(8, '0'),
    ((n >>> 16) & 255).toString(2).padStart(8, '0'),
    ((n >>> 8) & 255).toString(2).padStart(8, '0'),
    (n & 255).toString(2).padStart(8, '0'),
  ].join('.');
}

export function getIpClass(firstOctet: number): 'A' | 'B' | 'C' | 'D' | 'E' {
  if (firstOctet <= 127) return 'A';
  if (firstOctet <= 191) return 'B';
  if (firstOctet <= 223) return 'C';
  if (firstOctet <= 239) return 'D';
  return 'E';
}

export function getIpScope(ipInt: number): string {
  const a = (ipInt >>> 24) & 255;
  const b = (ipInt >>> 16) & 255;
  if (a === 10) return 'Privée (RFC 1918)';
  if (a === 172 && b >= 16 && b <= 31) return 'Privée (RFC 1918)';
  if (a === 192 && b === 168) return 'Privée (RFC 1918)';
  if (a === 127) return 'Bouclage local (Loopback)';
  if (a === 169 && b === 254) return 'Lien local APIPA (RFC 3927)';
  if (a >= 224 && a <= 239) return 'Multicast (RFC 5771)';
  if (a >= 240) return 'Réservée / Expérimentale';
  return 'Publique (Routable Internet)';
}

export function parseIPv4Input(input: string): { ip: string; cidr: number } {
  const trimmed = input.trim();
  if (!trimmed.includes('/')) {
    if (!isValidIPv4(trimmed)) {
      throw new Error('Format attendu : 192.168.10.1/24 ou 10.0.0.5/16');
    }
    const first = Number(trimmed.split('.')[0]);
    const defaultCidr = first <= 127 ? 8 : first <= 191 ? 16 : 24;
    return { ip: trimmed, cidr: defaultCidr };
  }
  const [ipPart, maskPart] = trimmed.split('/').map((s) => s.trim());
  if (!isValidIPv4(ipPart)) {
    throw new Error(`Adresse IPv4 invalide : "${ipPart}"`);
  }
  if (/^\d{1,2}$/.test(maskPart)) {
    const cidr = Number(maskPart);
    if (cidr < 0 || cidr > 32) {
      throw new Error(`CIDR hors plage (0–32) : /${maskPart}`);
    }
    return { ip: ipPart, cidr };
  }
  if (isValidIPv4(maskPart)) {
    return { ip: ipPart, cidr: maskToCidr(maskPart) };
  }
  throw new Error(`Masque ou CIDR invalide : "${maskPart}"`);
}

export function calculateIPv4(ipOrCidr: string, explicitCidr?: number): IPv4Calculation {
  const parsed =
    explicitCidr !== undefined
      ? { ip: ipOrCidr.trim(), cidr: explicitCidr }
      : parseIPv4Input(ipOrCidr);

  const ipInt = ipToInt(parsed.ip);
  const maskInt = cidrToMaskInt(parsed.cidr);
  const wildcardInt = (~maskInt) >>> 0;
  const networkInt = (ipInt & maskInt) >>> 0;
  const broadcastInt = (networkInt | wildcardInt) >>> 0;
  const totalAddresses = Math.pow(2, 32 - parsed.cidr);

  let usableHosts: number;
  let firstUsableInt: number;
  let lastUsableInt: number;

  if (parsed.cidr === 32) {
    usableHosts = 1;
    firstUsableInt = networkInt;
    lastUsableInt = networkInt;
  } else if (parsed.cidr === 31) {
    // RFC 3021 point-à-point
    usableHosts = 2;
    firstUsableInt = networkInt;
    lastUsableInt = broadcastInt;
  } else {
    usableHosts = Math.max(0, totalAddresses - 2);
    firstUsableInt = (networkInt + 1) >>> 0;
    lastUsableInt = (broadcastInt - 1) >>> 0;
  }

  const firstOctet = (ipInt >>> 24) & 255;

  return {
    input: `${parsed.ip}/${parsed.cidr}`,
    ip: parsed.ip,
    cidr: parsed.cidr,
    subnetMask: intToIp(maskInt),
    wildcardMask: intToIp(wildcardInt),
    networkAddress: intToIp(networkInt),
    broadcastAddress: intToIp(broadcastInt),
    firstUsable: intToIp(firstUsableInt),
    lastUsable: intToIp(lastUsableInt),
    totalAddresses,
    usableHosts,
    ipClass: getIpClass(firstOctet),
    scope: getIpScope(ipInt),
    binaryIp: intToBinaryDotted(ipInt),
    binaryMask: intToBinaryDotted(maskInt),
    binaryNetwork: intToBinaryDotted(networkInt),
  };
}

export function splitIntoSubnets(baseCidrInput: string, newCidr: number, maxResults = 32): IPv4Calculation[] {
  const base = calculateIPv4(baseCidrInput);
  if (newCidr < base.cidr || newCidr > 32) {
    throw new Error(`Le nouveau préfixe /${newCidr} doit être compris entre /${base.cidr} et /32.`);
  }
  const subnetCount = Math.pow(2, newCidr - base.cidr);
  const blockSize = Math.pow(2, 32 - newCidr);
  const startInt = ipToInt(base.networkAddress);
  const results: IPv4Calculation[] = [];

  for (let i = 0; i < Math.min(subnetCount, maxResults); i++) {
    const netInt = (startInt + i * blockSize) >>> 0;
    results.push(calculateIPv4(intToIp(netInt), newCidr));
  }
  return results;
}

export function requiredCidrForHosts(hostsNeeded: number): number {
  if (!Number.isInteger(hostsNeeded) || hostsNeeded < 1) {
    throw new Error('Le nombre d’hôtes doit être un entier positif.');
  }
  if (hostsNeeded === 1) return 32;
  if (hostsNeeded === 2) return 30; // Standard LAN avec réseau et broadcast
  let hostBits = 2;
  while (Math.pow(2, hostBits) - 2 < hostsNeeded && hostBits < 32) {
    hostBits++;
  }
  return 32 - hostBits;
}

export function calculateVLSM(
  baseCidrInput: string,
  requests: VLSMRequest[]
): { allocations: VLSMAllocation[]; remainingAddresses: number; baseNetwork: IPv4Calculation } {
  const baseNetwork = calculateIPv4(baseCidrInput);
  const baseStart = ipToInt(baseNetwork.networkAddress);
  const baseEnd = ipToInt(baseNetwork.broadcastAddress);

  const sorted = [...requests]
    .filter((r) => r.name.trim().length > 0 && r.hostsNeeded > 0)
    .sort((a, b) => b.hostsNeeded - a.hostsNeeded);

  let cursor = baseStart;
  const allocations: VLSMAllocation[] = [];

  for (const req of sorted) {
    const cidr = requiredCidrForHosts(req.hostsNeeded);
    const blockSize = Math.pow(2, 32 - cidr);
    // Align cursor to block boundary
    if (cursor % blockSize !== 0) {
      cursor = cursor + (blockSize - (cursor % blockSize));
    }
    if (cursor + blockSize - 1 > baseEnd) {
      throw new Error(
        `Espace insuffisant dans ${baseNetwork.networkAddress}/${baseNetwork.cidr} pour allouer "${req.name}" (${req.hostsNeeded} hôtes).`
      );
    }
    const calc = calculateIPv4(intToIp(cursor), cidr);
    allocations.push({
      name: req.name.trim(),
      hostsNeeded: req.hostsNeeded,
      cidr,
      subnetMask: calc.subnetMask,
      networkAddress: calc.networkAddress,
      broadcastAddress: calc.broadcastAddress,
      firstUsable: calc.firstUsable,
      lastUsable: calc.lastUsable,
      usableHosts: calc.usableHosts,
      wastedHosts: calc.usableHosts - req.hostsNeeded,
    });
    cursor += blockSize;
  }

  const remainingAddresses = Math.max(0, baseEnd - cursor + 1);
  return { allocations, remainingAddresses, baseNetwork };
}

export function isIpInSubnet(ip: string, cidrInput: string): boolean {
  const subnet = calculateIPv4(cidrInput);
  const target = ipToInt(ip);
  const net = ipToInt(subnet.networkAddress);
  const bcast = ipToInt(subnet.broadcastAddress);
  return target >= net && target <= bcast;
}

export function normalizeIpAnswer(value: string): string {
  return value.trim().replace(/\s+/g, '');
}
