// Existing audit storage preserves both consulted inputs and assessment for this flow.
export async function saveInternalPreviewAudit(storage, observed, assessment) {
  await storage.append({ observed: structuredClone(observed), assessment: structuredClone(assessment) });
}
