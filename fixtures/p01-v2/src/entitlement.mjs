export function evaluateEligibility(observed, now) {
  if (observed.account.value.status !== 'active') return { granted: false, reason: 'account_inactive' };
  if (observed.plan.value.name !== 'commercial') return { granted: false, reason: 'plan_ineligible' };
  if (!observed.entitlement.value.included) return { granted: false, reason: 'entitlement_missing' };
  if (observed.denial.value.signal !== 'denial_absent') return { granted: false, reason: 'denial_or_unknown' };
  if (Date.parse(observed.expiry.value.expires_at) <= now.getTime()) return { granted: false, reason: 'expired' };
  return { granted: true, reason: 'eligible' };
}
