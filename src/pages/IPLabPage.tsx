import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  VLSMRequest,
  calculateIPv4,
  calculateVLSM,
  splitIntoSubnets,
} from '../utils/ipEngine.ts';

export function IPLabPage() {
  const [tab, setTab] = useState<'cidr' | 'subnet' | 'vlsm'>('cidr');
  const [ipInput, setIpInput] = useState('192.168.10.130/26');
  const [targetCidr, setTargetCidr] = useState(26);
  const [subnetBase, setSubnetBase] = useState('192.168.1.0/24');

  const [vlsmBase, setVlsmBase] = useState('172.16.0.0/22');
  const [vlsmRequests, setVlsmRequests] = useState<VLSMRequest[]>([
    { name: 'Amphithéâtre', hostsNeeded: 240 },
    { name: 'Labo Réseau', hostsNeeded: 110 },
    { name: 'Administration', hostsNeeded: 55 },
    { name: 'Serveurs DMZ', hostsNeeded: 22 },
    { name: 'Lien WAN R1-R2', hostsNeeded: 2 },
  ]);

  const cidrResult = useMemo(() => {
    try {
      return { data: calculateIPv4(ipInput), error: null };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : 'Entrée invalide' };
    }
  }, [ipInput]);

  const subnetResult = useMemo(() => {
    try {
      return { data: splitIntoSubnets(subnetBase, targetCidr, 32), error: null };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : 'Découpage impossible' };
    }
  }, [subnetBase, targetCidr]);

  const vlsmResult = useMemo(() => {
    try {
      return { data: calculateVLSM(vlsmBase, vlsmRequests), error: null };
    } catch (err) {
      return { data: null, error: err instanceof Error ? err.message : 'Allocation impossible' };
    }
  }, [vlsmBase, vlsmRequests]);

  const updateVlsmRow = (idx: number, field: keyof VLSMRequest, val: string) => {
    setVlsmRequests((prev) =>
      prev.map((row, i) =>
        i === idx
          ? { ...row, [field]: field === 'hostsNeeded' ? Math.max(0, Number(val) || 0) : val }
          : row
      )
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
            Calculateur IPv4, CIDR et VLSM
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Moteur mathématique conforme RFC 1918, RFC 3021 (/31) et RFC 4632 (CIDR), validé par tests unitaires automatisés.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
          {[
            { id: 'cidr', label: 'Analyse CIDR' },
            { id: 'subnet', label: 'Sous-réseaux' },
            { id: 'vlsm', label: 'Plan VLSM' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as 'cidr' | 'subnet' | 'vlsm')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'cidr' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-4">
            <label htmlFor="cidr-input" className="block text-sm font-medium text-slate-900 dark:text-white">
              Adresse IPv4 / préfixe CIDR (ou masque décimal)
            </label>
            <div className="flex flex-wrap gap-3">
              <input
                id="cidr-input"
                type="text"
                value={ipInput}
                onChange={(e) => setIpInput(e.target.value)}
                placeholder="192.168.10.130/26 ou 10.0.0.5/255.255.252.0"
                className="flex-1 min-w-[240px] max-w-md px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {['10.10.4.25/22', '172.16.0.1/30', '192.168.50.200/27', '10.255.255.0/31'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setIpInput(preset)}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 font-mono text-xs text-slate-600 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
            {cidrResult.error && (
              <p className="text-sm text-red-600 dark:text-red-400">{cidrResult.error}</p>
            )}
          </div>

          {cidrResult.data && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Adresse réseau', value: `${cidrResult.data.networkAddress}/${cidrResult.data.cidr}` },
                  { label: 'Adresse de broadcast', value: cidrResult.data.broadcastAddress },
                  { label: 'Masque de sous-réseau', value: cidrResult.data.subnetMask },
                  { label: 'Masque générique (Wildcard)', value: cidrResult.data.wildcardMask },
                  { label: 'Première IP utilisable', value: cidrResult.data.firstUsable },
                  { label: 'Dernière IP utilisable', value: cidrResult.data.lastUsable },
                  { label: 'Hôtes utilisables', value: cidrResult.data.usableHosts.toLocaleString('fr-FR') },
                  { label: 'Portée / Classe', value: `${cidrResult.data.scope} · Cl. ${cidrResult.data.ipClass}` },
                ].map((metric) => (
                  <div key={metric.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-4 space-y-1">
                    <div className="text-xs text-slate-500 dark:text-slate-400">{metric.label}</div>
                    <div className="font-mono text-sm sm:text-base font-semibold text-slate-900 dark:text-white tabular-nums break-all">
                      {metric.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#080E1A] p-5 overflow-x-auto space-y-2 font-mono text-xs sm:text-sm">
                <div className="text-slate-400 text-xs pb-1">Décomposition binaire (ET logique bit à bit)</div>
                <div className="flex items-center gap-4 min-w-[480px]">
                  <span className="w-20 text-slate-400 shrink-0">IPv4</span>
                  <span className="text-cyan-300 tabular-nums">{cidrResult.data.binaryIp}</span>
                </div>
                <div className="flex items-center gap-4 min-w-[480px]">
                  <span className="w-20 text-slate-400 shrink-0">Masque</span>
                  <span className="text-blue-400 tabular-nums">{cidrResult.data.binaryMask}</span>
                </div>
                <div className="h-px bg-slate-800 my-1 min-w-[480px]" />
                <div className="flex items-center gap-4 min-w-[480px]">
                  <span className="w-20 text-slate-400 shrink-0">Réseau</span>
                  <span className="text-emerald-400 tabular-nums">{cidrResult.data.binaryNetwork}</span>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'subnet' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 flex flex-wrap items-end gap-4">
            <div className="space-y-1.5">
              <label htmlFor="sub-base" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Réseau parent
              </label>
              <input
                id="sub-base"
                type="text"
                value={subnetBase}
                onChange={(e) => setSubnetBase(e.target.value)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] font-mono text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="sub-cidr" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Nouveau préfixe : /{targetCidr}
              </label>
              <input
                id="sub-cidr"
                type="range"
                min={16}
                max={30}
                value={targetCidr}
                onChange={(e) => setTargetCidr(Number(e.target.value))}
                className="w-48"
              />
            </div>
          </div>

          {subnetResult.error ? (
            <p className="text-sm text-red-600 dark:text-red-400">{subnetResult.error}</p>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">#</th>
                    <th className="px-4 py-3 font-medium">Réseau</th>
                    <th className="px-4 py-3 font-medium">Plage utilisable</th>
                    <th className="px-4 py-3 font-medium">Broadcast</th>
                    <th className="px-4 py-3 font-medium text-right">Hôtes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono text-xs tabular-nums">
                  {subnetResult.data?.map((s, idx) => (
                    <tr key={s.networkAddress} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 text-slate-400">{idx + 1}</td>
                      <td className="px-4 py-2.5 text-slate-900 dark:text-white">{s.networkAddress}/{s.cidr}</td>
                      <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">{s.firstUsable} — {s.lastUsable}</td>
                      <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">{s.broadcastAddress}</td>
                      <td className="px-4 py-2.5 text-right text-blue-600 dark:text-cyan-400">{s.usableHosts}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'vlsm' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1.5">
                <label htmlFor="vlsm-base" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Bloc réseau parent (CIDR)
                </label>
                <input
                  id="vlsm-base"
                  type="text"
                  value={vlsmBase}
                  onChange={(e) => setVlsmBase(e.target.value)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] font-mono text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() => setVlsmRequests((prev) => [...prev, { name: `Sous-réseau ${prev.length + 1}`, hostsNeeded: 10 }])}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Ajouter un besoin
              </button>
            </div>

            <div className="space-y-2.5">
              {vlsmRequests.map((row, idx) => (
                <div key={idx} className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    value={row.name}
                    onChange={(e) => updateVlsmRow(idx, 'name', e.target.value)}
                    className="flex-1 min-w-[180px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] text-sm"
                    placeholder="Nom du département / VLAN"
                  />
                  <input
                    type="number"
                    min={1}
                    value={row.hostsNeeded}
                    onChange={(e) => updateVlsmRow(idx, 'hostsNeeded', e.target.value)}
                    className="w-32 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080E1A] font-mono text-sm tabular-nums"
                    placeholder="Hôtes"
                  />
                  <button
                    type="button"
                    onClick={() => setVlsmRequests((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                    aria-label="Supprimer la ligne"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {vlsmResult.error ? (
            <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-sm text-red-700 dark:text-red-300">
              {vlsmResult.error}
            </div>
          ) : (
            vlsmResult.data && (
              <div className="space-y-3">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Tri automatique décroissant appliqué · Adresses libres restantes dans {vlsmResult.data.baseNetwork.networkAddress}/{vlsmResult.data.baseNetwork.cidr} : <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">{vlsmResult.data.remainingAddresses}</span>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="px-4 py-3 font-medium">Sous-réseau</th>
                        <th className="px-4 py-3 font-medium text-right">Requis</th>
                        <th className="px-4 py-3 font-medium">Réseau / CIDR</th>
                        <th className="px-4 py-3 font-medium">Masque</th>
                        <th className="px-4 py-3 font-medium">Plage utilisable</th>
                        <th className="px-4 py-3 font-medium">Broadcast</th>
                        <th className="px-4 py-3 font-medium text-right">Marge</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono text-xs tabular-nums">
                      {vlsmResult.data.allocations.map((a) => (
                        <tr key={a.networkAddress} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="px-4 py-3 font-sans font-medium text-slate-900 dark:text-white">{a.name}</td>
                          <td className="px-4 py-3 text-right">{a.hostsNeeded}</td>
                          <td className="px-4 py-3 text-blue-600 dark:text-cyan-400">{a.networkAddress}/{a.cidr}</td>
                          <td className="px-4 py-3">{a.subnetMask}</td>
                          <td className="px-4 py-3">{a.firstUsable} — {a.lastUsable}</td>
                          <td className="px-4 py-3">{a.broadcastAddress}</td>
                          <td className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400">+{a.wastedHosts}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
