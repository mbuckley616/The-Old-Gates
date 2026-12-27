import { layQuarter, standing, watchQuarters, REGISTERS } from './coast-kit-quarter.js';
import { plan } from './coast-kit-house.js';
const FROM = { avenue: 'avenue', hill: 'hill', old: 'old', basins: 'basins', port: 'port', hamlets: 'farm' };
export function lay(g, zone, def) {
  const D = layQuarter({ ...def, look: def.look || FROM[def.id.replace(/^grey-/, '')] || 'avenue', id: 'coast-' + def.id }); D.add(g, zone); watchQuarters(g, [D]); return D;
}
export const KIT = { id: 'kit', order: 1 };
