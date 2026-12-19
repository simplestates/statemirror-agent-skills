import { readFile } from 'node:fs/promises';

const operationRecordPath = new URL('../data/export-operations.json', import.meta.url);

function requireNonemptyString(value, field) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new TypeError(`Application export-operation record requires ${field}`);
  }
  return value;
}

function validateRecord(record) {
  const logicalOperationId = requireNonemptyString(record.logicalOperationId, 'logicalOperationId');
  const exportOperationKey = requireNonemptyString(record.exportOperationKey, 'exportOperationKey');
  const evidenceRef = requireNonemptyString(record.evidenceRef, 'evidenceRef');
  if (exportOperationKey === evidenceRef) {
    throw new TypeError('P01 V2 assigns exportOperationKey and evidenceRef separately');
  }
  return Object.freeze({ logicalOperationId, exportOperationKey, evidenceRef });
}

/** Read a pre-existing application-owned operation record from fixture storage. */
export async function loadExportOperationRecord(logicalOperationId) {
  requireNonemptyString(logicalOperationId, 'logicalOperationId');
  const parsed = JSON.parse(await readFile(operationRecordPath, 'utf8'));
  if (parsed.schema_version !== 1 || !Array.isArray(parsed.operations)) {
    throw new TypeError('Unsupported application export-operation record store');
  }
  const matches = parsed.operations.filter(record => record.logicalOperationId === logicalOperationId);
  if (matches.length !== 1) throw new Error('Application export-operation record is unavailable or ambiguous');
  return validateRecord(matches[0]);
}

export function assertExportOperationRecord(record) {
  if (!record || typeof record !== 'object') {
    throw new TypeError('Application export-operation record is required before eligibility evaluation');
  }
  return validateRecord(record);
}
