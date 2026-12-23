/**
 * Moteur d'analyse, d'expansion et de compression IPv6 conforme RFC 4291, RFC 5952 et RFC 8200.
 */

export interface IPv6Analysis {
  input: string;
  prefix: number | null;
  expanded: string;
  compressed: string;
  scope: string;
  interfaceIdNote: string;
  binaryPrefixBits: string;
  hextets: string[];
}

export function expandIPv6(addressInput: string): string {
  const raw = addressInput.trim().toLowerCase().split('/')[0].trim();
  if (!raw) {
    throw new Error('Veuillez saisir une adresse IPv6 (ex. 2001:db8::1/64 ou fe80::1).');
  }
  if (!/^[0-9a-f:]+$/.test(raw)) {
    throw new Error(`Caractères invalides dans l’adresse IPv6 : "${raw}"`);
  }

  const doubleColonParts = raw.split('::');
  if (doubleColonParts.length > 2) {
    throw new Error('Une adresse IPv6 valide ne peut contenir `::` qu’une seule fois (RFC 4291).');
  }

  let hextets: string[];
  if (doubleColonParts.length === 2) {
    const left = doubleColonParts[0] ? doubleColonParts[0].split(':') : [];
    const right = doubleColonParts[1] ? doubleColonParts[1].split(':') : [];
    const missing = 8 - (left.length + right.length);
    if (missing < 1) {
      throw new Error('Trop de groupes hextets pour une compression `::`.');
    }
    hextets = [...left, ...Array.from({ length: missing }, () => '0'), ...right];
  } else {
    hextets = raw.split(':');
    if (hextets.length !== 8) {
      throw new Error(`8 groupes hexadécimaux attendus sans \`::\` (${hextets.length} trouvés).`);
    }
  }

  for (const h of hextets) {
    if (!/^[0-9a-f]{1,4}$/.test(h)) {
      throw new Error(`Hextet invalide : "${h}" (1 à 4 chiffres hexadécimaux attendus).`);
    }
  }

  return hextets.map((h) => h.padStart(4, '0')).join(':');
}

export function compressIPv6(addressInput: string): string {
  const expanded = expandIPv6(addressInput);
  const parts = expanded.split(':').map((h) => h.replace(/^0+/, '') || '0');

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

  // RFC 5952 §4.2.2 : ne pas compresser un bloc nul isolé
  if (bestLen < 2) {
    return parts.join(':');
  }

  const left = parts.slice(0, bestStart).join(':');
  const right = parts.slice(bestStart + bestLen).join(':');
  return `${left}::${right}`;
}

export function getIPv6Scope(expanded: string): string {
  const h = expanded.split(':').map((x) => parseInt(x, 16));
  if (h.every((v) => v === 0)) return 'Non spécifiée (::/128, RFC 4291)';
  if (h.slice(0, 7).every((v) => v === 0) && h[7] === 1) return 'Bouclage local (Loopback ::1/128)';
  if ((h[0] & 0xffc0) === 0xfe80) return 'Lien local (Link-Local fe80::/10)';
  if ((h[0] & 0xfe00) === 0xfc00) return 'Locale unique privée (ULA fc00::/7, RFC 4193)';
  if ((h[0] & 0xff00) === 0xff00) return 'Multicast (ff00::/8)';
  if ((h[0] & 0xe000) === 0x2000) {
    if (h[0] === 0x2001 && h[1] === 0x0db8) {
      return 'Documentation (2001:db8::/32, RFC 3849)';
    }
    return 'Globale unicast routable Internet (2000::/3)';
  }
  return 'Réservée / Spéciale (IANA)';
}

export function analyzeIPv6(input: string): IPv6Analysis {
  const trimmed = input.trim();
  const [addrPart, prefixPart] = trimmed.split('/').map((s) => s.trim());

  let prefix: number | null = null;
  if (prefixPart !== undefined && prefixPart !== '') {
    if (!/^\d{1,3}$/.test(prefixPart)) {
      throw new Error(`Préfixe IPv6 invalide : "/${prefixPart}"`);
    }
    const n = Number(prefixPart);
    if (n < 0 || n > 128) {
      throw new Error(`Préfixe IPv6 hors plage (0–128) : /${n}`);
    }
    prefix = n;
  }

  const expanded = expandIPv6(addrPart);
  const compressed = compressIPv6(expanded);
  const hextets = expanded.split(':');
  const firstTwoHex = `${hextets[0]}:${hextets[1]}`;
  const binaryPrefixBits =
    `${parseInt(hextets[0], 16).toString(2).padStart(16, '0')} ${parseInt(hextets[1], 16).toString(2).padStart(16, '0')} (${firstTwoHex})`;

  const interfaceIdNote =
    prefix === 64
      ? 'Préfixe LAN standard (/64) : 64 bits réseau + 64 bits d’identifiant d’interface (SLAAC compatible).'
      : prefix === 127
      ? 'Liaison point-à-point entre routeurs (/127, RFC 6164).'
      : prefix === 128
      ? 'Adresse d’hôte unique (/128, ex. Loopback0).'
      : prefix !== null && prefix < 64
      ? `Bloc d’agrégation : contient ${Math.pow(2, 64 - prefix).toLocaleString('fr-FR')} sous-réseaux /64.`
      : prefix === null
      ? 'Ajoutez un préfixe (ex. /64) pour voir le découpage réseau / interface.'
      : `Préfixe spécifique /${prefix} (${128 - prefix} bits d’hôte).`;

  return {
    input: prefix !== null ? `${addrPart}/${prefix}` : addrPart,
    prefix,
    expanded,
    compressed,
    scope: getIPv6Scope(expanded),
    interfaceIdNote,
    binaryPrefixBits,
    hextets,
  };
}
