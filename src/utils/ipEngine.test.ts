import assert from 'node:assert/strict';
import {
  calculateIPv4,
  calculateVLSM,
  isIpInSubnet,
  isValidIPv4,
  maskToCidr,
  requiredCidrForHosts,
  splitIntoSubnets,
} from './ipEngine.ts';
import { checkExerciseAnswer, evaluateExam, formatExerciseAnswer } from './examEngine.ts';
import { compressIPv6, generateIpIpv6Series } from './exerciseGenerator.ts';
import { analyzeIPv6, expandIPv6, getIPv6Scope } from './ipv6Engine.ts';

// 1. Validation IPv4
assert.equal(isValidIPv4('192.168.1.1'), true);
assert.equal(isValidIPv4('10.0.0.0'), true);
assert.equal(isValidIPv4('255.255.255.255'), true);
assert.equal(isValidIPv4('256.0.0.1'), false);
assert.equal(isValidIPv4('192.168.01.1'), false);
assert.equal(isValidIPv4('192.168.1'), false);

// 2. Conversion masque -> CIDR
assert.equal(maskToCidr('255.255.255.0'), 24);
assert.equal(maskToCidr('255.255.255.192'), 26);
assert.equal(maskToCidr('255.255.240.0'), 20);
assert.equal(maskToCidr('255.255.255.252'), 30);
assert.throws(() => maskToCidr('255.0.255.0'));

// 3. Calcul IPv4 / CIDR classique
const c24 = calculateIPv4('192.168.10.42/24');
assert.equal(c24.networkAddress, '192.168.10.0');
assert.equal(c24.broadcastAddress, '192.168.10.255');
assert.equal(c24.subnetMask, '255.255.255.0');
assert.equal(c24.wildcardMask, '0.0.0.255');
assert.equal(c24.firstUsable, '192.168.10.1');
assert.equal(c24.lastUsable, '192.168.10.254');
assert.equal(c24.usableHosts, 254);
assert.equal(c24.scope, 'Privée (RFC 1918)');

// 4. Calcul /26
const c26 = calculateIPv4('172.16.4.130/26');
assert.equal(c26.networkAddress, '172.16.4.128');
assert.equal(c26.broadcastAddress, '172.16.4.191');
assert.equal(c26.firstUsable, '172.16.4.129');
assert.equal(c26.lastUsable, '172.16.4.190');
assert.equal(c26.usableHosts, 62);
assert.equal(c26.subnetMask, '255.255.255.192');

// 5. Cas RFC 3021 (/31 point-à-point) et /32
const c31 = calculateIPv4('10.255.255.0/31');
assert.equal(c31.usableHosts, 2);
assert.equal(c31.firstUsable, '10.255.255.0');
assert.equal(c31.lastUsable, '10.255.255.1');

const c32 = calculateIPv4('1.1.1.1/32');
assert.equal(c32.usableHosts, 1);
assert.equal(c32.networkAddress, '1.1.1.1');
assert.equal(c32.broadcastAddress, '1.1.1.1');

// 6. Découpage en sous-réseaux
const subs = splitIntoSubnets('192.168.1.0/24', 26);
assert.equal(subs.length, 4);
assert.equal(subs[0].networkAddress, '192.168.1.0');
assert.equal(subs[1].networkAddress, '192.168.1.64');
assert.equal(subs[2].networkAddress, '192.168.1.128');
assert.equal(subs[3].networkAddress, '192.168.1.192');

// 7. VLSM
assert.equal(requiredCidrForHosts(100), 25);
assert.equal(requiredCidrForHosts(50), 26);
assert.equal(requiredCidrForHosts(2), 30);

const vlsm = calculateVLSM('192.168.100.0/24', [
  { name: 'Point-à-point R1-R2', hostsNeeded: 2 },
  { name: 'LAN Administration', hostsNeeded: 100 },
  { name: 'LAN Techniciens', hostsNeeded: 50 },
  { name: 'LAN Serveurs', hostsNeeded: 25 },
]);
assert.equal(vlsm.allocations[0].name, 'LAN Administration');
assert.equal(vlsm.allocations[0].cidr, 25);
assert.equal(vlsm.allocations[0].networkAddress, '192.168.100.0');
assert.equal(vlsm.allocations[1].networkAddress, '192.168.100.128');
assert.equal(vlsm.allocations[1].cidr, 26);
assert.equal(vlsm.allocations[2].networkAddress, '192.168.100.192');
assert.equal(vlsm.allocations[2].cidr, 27);
assert.equal(vlsm.allocations[3].networkAddress, '192.168.100.224');
assert.equal(vlsm.allocations[3].cidr, 30);
assert.equal(vlsm.remainingAddresses, 28);

// 8. Appartenance sous-réseau
assert.equal(isIpInSubnet('192.168.10.120', '192.168.10.0/25'), true);
assert.equal(isIpInSubnet('192.168.10.130', '192.168.10.0/25'), false);

// 9. Moteur d'évaluation d'examens (qcm-multi + matching)
const sampleQ = {
  id: 'q1',
  specialtyId: 'reseaux' as const,
  levelId: 'fondamentaux' as const,
  type: 'qcm-multi' as const,
  difficulty: 'Débutant' as const,
  points: 4,
  title: 'Couches OSI',
  prompt: 'Quelles couches ?',
  options: ['A', 'B', 'C', 'D'],
  correctAnswer: '0,2',
  correctMulti: [0, 2],
  explanation: 'Test',
};
assert.equal(checkExerciseAnswer(sampleQ, '2,0'), true);
assert.equal(checkExerciseAnswer(sampleQ, '0,1'), false);

const matchingQ = {
  id: 'm1',
  specialtyId: 'reseaux' as const,
  levelId: 'fondamentaux' as const,
  type: 'matching' as const,
  difficulty: 'Débutant' as const,
  points: 4,
  title: 'OSI PDU',
  prompt: 'Associez.',
  matchingPairs: [
    { left: 'L1', right: 'Bit' },
    { left: 'L2', right: 'Trame' },
    { left: 'L3', right: 'Paquet' },
  ],
  correctAnswer: '0:0,1:1,2:2',
  explanation: 'Test matching',
};
assert.equal(checkExerciseAnswer(matchingQ, '2:2,0:0,1:1'), true);
assert.equal(checkExerciseAnswer(matchingQ, '0:1,1:0,2:2'), false);
assert.equal(checkExerciseAnswer(matchingQ, '0:0,1:1'), false);
assert.equal(formatExerciseAnswer(matchingQ, '0:0,1:1'), 'L1 -> Bit · L2 -> Trame');

const summary = evaluateExam([sampleQ, matchingQ], { q1: '0,2', m1: '1:1,0:0,2:2' }, ['q1'], 70);
assert.equal(summary.passed, true);
assert.equal(summary.percentage, 100);
assert.equal(summary.flaggedCount, 1);

// 10. Compression IPv6 RFC 5952
assert.equal(compressIPv6('2001:0db8:0000:0000:0000:0000:00a0:0001'), '2001:db8::a0:1');
assert.equal(compressIPv6('2001:0db8:0000:0010:0000:0000:0000:0025'), '2001:db8:0:10::25');
assert.equal(compressIPv6('2001:0db8:0001:0002:0000:0000:0000:0000'), '2001:db8:1:2::');
assert.equal(compressIPv6('2001:0db8:0000:0001:0002:0003:0004:0005'), '2001:db8:0:1:2:3:4:5');

// 11. Générateur IP / IPv6 / VLSM (déterministe via LCG)
let seed = 42;
const lcg = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 0x100000000;
};
const generated = generateIpIpv6Series('test', lcg);
assert.equal(generated.length, 6);
for (const item of generated) {
  assert.equal(checkExerciseAnswer(item, item.correctAnswer), true);
  assert.ok(item.prompt.length > 10);
  assert.ok(item.explanation.length > 10);
}
const netPromptMatch = generated[0].prompt.match(/(\d+\.\d+\.\d+\.\d+\/\d+)/);
assert.ok(netPromptMatch, 'Adresse IP/CIDR présente dans la question réseau');
assert.equal(generated[0].correctAnswer, calculateIPv4(netPromptMatch[1]).networkAddress);

const bcastPromptMatch = generated[1].prompt.match(/(\d+\.\d+\.\d+\.\d+\/\d+)/);
assert.ok(bcastPromptMatch, 'Adresse IP/CIDR présente dans la question broadcast');
assert.equal(generated[1].correctAnswer, calculateIPv4(bcastPromptMatch[1]).broadcastAddress);

// 12. Expansion, portée et validation IPv6 (RFC 4291 / 5952)
assert.equal(expandIPv6('2001:db8::1'), '2001:0db8:0000:0000:0000:0000:0000:0001');
assert.equal(expandIPv6('fe80::1'), 'fe80:0000:0000:0000:0000:0000:0000:0001');
assert.equal(expandIPv6('::1'), '0000:0000:0000:0000:0000:0000:0000:0001');
assert.equal(expandIPv6('::'), '0000:0000:0000:0000:0000:0000:0000:0000');
assert.throws(() => expandIPv6('2001::db8::1'));
assert.throws(() => expandIPv6('2001:db8:zzzz::1'));
assert.equal(getIPv6Scope(expandIPv6('fe80::1')), 'Lien local (Link-Local fe80::/10)');
assert.equal(getIPv6Scope(expandIPv6('fd00::1')), 'Locale unique privée (ULA fc00::/7, RFC 4193)');
assert.equal(getIPv6Scope(expandIPv6('ff02::5')), 'Multicast (ff00::/8)');
assert.equal(getIPv6Scope(expandIPv6('2001:db8::1')), 'Documentation (2001:db8::/32, RFC 3849)');
assert.equal(getIPv6Scope(expandIPv6('2606:4700:4700::1111')), 'Globale unicast routable Internet (2000::/3)');

const v6Info = analyzeIPv6('2001:0db8:0010:0000:0000:0000:0000:0025/64');
assert.equal(v6Info.compressed, '2001:db8:10::25');
assert.equal(v6Info.prefix, 64);
assert.equal(v6Info.hextets.length, 8);
assert.throws(() => analyzeIPv6('2001:db8::1/129'));

console.log('Tous les tests IPv4, CIDR, VLSM, IPv6, matching, générateur et examEngine ont réussi (100%).');
