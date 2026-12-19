// SPDX-License-Identifier: Apache-2.0
// Local evidence-body checks. No network, telemetry, dependencies or redaction.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const prohibited = new Set([
  'token', 'jwt', 'rawjwt', 'rawtoken', 'bearer', 'authorization', 'authorizationheader',
  'accesstoken', 'refreshtoken', 'idtoken', 'sessiontoken', 'sessionid', 'sessionkey',
  'cookie', 'cookies', 'setcookie', 'password', 'passwd', 'pwd', 'clientsecret',
  'apikey', 'xapikey', 'authtoken', 'xauthtoken', 'secret', 'secrets', 'credential',
  'credentials', 'signingsecret', 'signingkey', 'privatekey', 'sshprivatekey',
  'webhooksecret', 'databasecredentials', 'databasepassword', 'cloudcredentials',
  'awsaccesskeyid', 'awssecretaccesskey', 'awssessiontoken', 'secretaccesskey',
]);

const credentialDerivativeField =
  /^(?:raw)?(?:jwt|token|bearer|authorization|authorizationheader|accesstoken|refreshtoken|idtoken|authtoken|xauthtoken|sessiontoken|sessionid|sessionkey|cookie|setcookie|credential|credentials|apikey|xapikey|clientsecret|signingsecret|signingkey|privatekey|sshprivatekey|webhooksecret|databasecredentials|databasepassword|cloudcredentials|awsaccesskeyid|awssecretaccesskey|awssessiontoken|secretaccesskey)(?:value|material|header)?(?:hash|digest|fingerprint|encoded|encoding|base64|sha1|sha224|sha256|sha384|sha512|md5|encrypted|encryption|ciphertext)$/;

const normalize = (key) => key.toLowerCase().replace(/[^a-z0-9]/g, '');
const hasMaterial = (v) => v !== null && typeof v !== 'boolean'
  && v !== '' && !(Array.isArray(v) && v.length === 0)
  && !(typeof v === 'object' && Object.keys(v).length === 0);

function prohibitedFieldCode(key) {
  const normalized = normalize(key);
  if (prohibited.has(normalized)) return 'PROHIBITED_FIELD';
  if (credentialDerivativeField.test(normalized)) return 'CREDENTIAL_DERIVATION_FIELD';
  return null;
}

function valueCodes(value) {
  const codes = [];
  if (/(?:^|\s)(?:Bearer|Basic)\s+\S+/i.test(value)) codes.push('AUTHORIZATION_VALUE');
  if (/-----BEGIN (?:(?:RSA|EC|DSA|OPENSSH|ENCRYPTED) )?PRIVATE KEY-----/.test(value)) codes.push('PRIVATE_KEY');
  if (/[a-z][a-z0-9+.-]*:\/\/[^\s/:@]+:[^\s/@]+@/i.test(value)
      || /(?:^|[;\s])(?:password|pwd|client_secret|access_token)\s*=\s*[^;\s]+/i.test(value)) codes.push('CREDENTIAL_CONNECTION_VALUE');
  if (/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/.test(value)) codes.push('CLOUD_ACCESS_KEY');
  for (const match of value.matchAll(/\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g)) {
    try {
      const [h,p] = match[0].split('.');
      const header = JSON.parse(Buffer.from(h,'base64url').toString('utf8'));
      const payload = JSON.parse(Buffer.from(p,'base64url').toString('utf8'));
      if (header && typeof header.alg === 'string' && payload && typeof payload === 'object') {
        codes.push('JWT_VALUE'); break;
      }
    } catch { /* Three dotted identifiers alone are not enough to flag a JWT. */ }
  }
  return codes;
}

export function validateEvidence(value) {
  const findings = [], stack = [{ value, path: '$' }], seen = new WeakSet();
  let nodes = 0;
  while (stack.length) {
    const { value: v, path } = stack.pop();
    if (++nodes > 100000) { findings.push({path:'$',code:'INPUT_TOO_COMPLEX'}); break; }
    if (typeof v === 'string') {
      for (const code of valueCodes(v)) findings.push({path,code});
    } else if (v !== null && typeof v === 'object') {
      if (seen.has(v)) { findings.push({path,code:'NON_JSON_REFERENCE'}); continue; }
      seen.add(v);
      if (!Array.isArray(v) && ![Object.prototype,null].includes(Object.getPrototypeOf(v))) {
        findings.push({path,code:'NON_JSON_OBJECT'}); continue;
      }
      for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(v))) {
        if (!descriptor.enumerable) continue;
        const keyCodes = valueCodes(key);
        const part = keyCodes.length ? '[redacted-key]' : JSON.stringify(key);
        const childPath = path+'['+part+']';
        for (const code of keyCodes) findings.push({path:childPath,code});
        if (!Object.hasOwn(descriptor,'value')) { findings.push({path:childPath,code:'NON_JSON_ACCESSOR'}); continue; }
        const child = descriptor.value;
        const fieldCode = prohibitedFieldCode(key);
        if (fieldCode && hasMaterial(child)) findings.push({path:childPath,code:fieldCode});
        stack.push({value:child,path:childPath});
      }
    } else if (!(v === null || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)))) {
      findings.push({path,code:'NON_JSON_VALUE'});
    }
  }
  return { valid: findings.length === 0, findings };
}

export class UnsafeEvidenceError extends Error {
  constructor(findings) { super('Evidence validation failed; do not submit'); this.name='UnsafeEvidenceError'; this.findings=findings; }
}
export function assertSafeEvidence(value) {
  const result = validateEvidence(value);
  if (!result.valid) throw new UnsafeEvidenceError(result.findings);
  return value;
}
export function assertSafeEvidenceJson(serializedBody) {
  let value;
  try { if (typeof serializedBody !== 'string') throw new Error(); value=JSON.parse(serializedBody); }
  catch { throw new UnsafeEvidenceError([{path:'$',code:'INVALID_JSON'}]); }
  assertSafeEvidence(value);
  return serializedBody; // The checked bytes, not a second serialization.
}
export function serializeValidatedEvidence(candidate) {
  let body;
  try {
    body = JSON.stringify(candidate, (_key,value) => {
      if (['undefined','function','symbol','bigint'].includes(typeof value)
          || (typeof value === 'number' && !Number.isFinite(value))) throw new Error();
      return value;
    });
  } catch { throw new UnsafeEvidenceError([{path:'$',code:'INVALID_JSON'}]); }
  return assertSafeEvidenceJson(body);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    if (process.argv.length !== 3) throw new Error();
    const body = readFileSync(process.argv[2] === '-' ? 0 : process.argv[2],'utf8');
    if (Buffer.byteLength(body)>4194304) throw new Error();
    const result=validateEvidence(JSON.parse(body));
    process.stdout.write(JSON.stringify(result)+'\n');
    process.exitCode=result.valid?0:1;
  } catch {
    process.stdout.write(JSON.stringify({valid:false,findings:[{path:'$',code:'INVALID_OR_UNREADABLE_JSON'}]})+'\n');
    process.exitCode=2;
  }
}
