export function makeActions({ fail = false } = {}) {
  const calls = [];
  return {
    calls,
    async exportReport(accountId) {
      calls.push(accountId);
      if (fail) throw new Error('synthetic export failure');
      return { exportId: `export-${calls.length}`, accountId };
    },
  };
}
