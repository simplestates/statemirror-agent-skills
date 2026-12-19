import { evaluateEligibility } from './entitlement.mjs';
import { assertExportOperationRecord } from './export-operation.mjs';

export async function handleExport(request, { exportOperation, stores, actions, clock = () => new Date() }) {
  // Upstream application setup loaded this record before entering the decision flow.
  // Identity validation does not change or evaluate the eligibility predicate.
  assertExportOperationRecord(exportOperation);
  const observed = {
    account: await stores.readAccount(),
    plan: await stores.readPlan(),
    entitlement: await stores.readEntitlement(),
    denial: await stores.readDenial(),
    expiry: await stores.readExpiry(),
  };
  const evaluatedAt = clock();
  const assessment = evaluateEligibility(observed, evaluatedAt);
  if (!assessment.granted) return { status: 403, decision: assessment };
  const action = await actions.exportReport(observed.account.value.id);
  return { status: 200, decision: assessment, action };
}
