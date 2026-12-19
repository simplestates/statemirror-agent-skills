export function makeStores(overrides = {}) {
  const state = {
    account: { id: 'account-demo', status: 'active' },
    plan: { name: 'commercial', version: 'plan-7' },
    entitlement: { resource: 'export_report', included: true },
    denial: { signal: 'denial_absent' },
    expiry: { expires_at: '2030-01-01T00:00:00.000Z' },
    ...overrides,
  };
  const reads = [];
  const read = async (key) => {
    reads.push(key);
    return { value: state[key], source: `fixture-${key}-store`, source_version: 'fixture-1', read_at: new Date().toISOString() };
  };
  return {
    state, reads,
    readAccount: () => read('account'), readPlan: () => read('plan'),
    readEntitlement: () => read('entitlement'), readDenial: () => read('denial'),
    readExpiry: () => read('expiry'),
  };
}
