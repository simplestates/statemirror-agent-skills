import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validateEvidence, assertSafeEvidenceJson, serializeValidatedEvidence, UnsafeEvidenceError } from '../skills/instrument-decision-evidence/scripts/validate-evidence.mjs';
const encoded = (v) => Buffer.from(JSON.stringify(v)).toString('base64url');
const syntheticJwt = `${encoded({alg:'HS256',typ:'JWT'})}.${encoded({sub:'user-test',role:'admin'})}.${'a'.repeat(32)}`;
const wrap = (v) => ({state_payload:{inputs:v,assessment:{granted:false}}});

for (const key of ['jwt','token','authorization','Access-Token','refresh_token','idToken','session_id','session_token','Cookie','Set-Cookie','password','client_secret','apiKey','x-api-key','signing_secret','private_key','ssh_private_key','webhook_secret','database_credentials','cloud_credentials','aws_secret_access_key']) {
  test(`rejects raw material in ${key}`,()=>assert.equal(validateEvidence(wrap({[key]:'synthetic-not-a-real-credential'})).valid,false));
}
for (const [label,value] of [
  ['misnamed JWT',syntheticJwt],['embedded JWT',`context ${syntheticJwt} observed`],
  ['Bearer value','Bearer synthetic-secret'],['Basic value','Basic c3ludGhldGljOnRlc3Q='],
  ['private key','-----BEGIN OPENSSH PRIVATE KEY-----\nsynthetic\n-----END OPENSSH PRIVATE KEY-----'],
  ['database URI','postgres://synthetic:synthetic@localhost/db'],
  ['connection parameters','Server=localhost;Password=synthetic;Database=db'],
  ['cloud access key','AKIA'+'A'.repeat(16)],
]) test(`rejects ${label} under an innocuous key`,()=>assert.equal(validateEvidence(wrap({context:value})).valid,false));

test('rejects credential-derived fingerprint and encoding field names',()=>{
  for(const [key,value] of [['token_hash','synthetic-derived-material'],['token_fingerprint',`sha256:${'a'.repeat(64)}`],['jwtHash','synthetic-derived-material'],['raw_jwt_sha256','synthetic-derived-material'],['authorization_fingerprint','synthetic-derived-material'],['credential_digest','synthetic-derived-material'],['access_token_base64','synthetic-derived-material'],['refreshTokenEncoded','synthetic-derived-material'],['session_token_ciphertext','synthetic-derived-material'],['bearer_encrypted','synthetic-derived-material']]) {
    const result=validateEvidence(wrap({credential:{[key]:value}}));
    assert.equal(result.valid,false,key);
    assert.ok(result.findings.some((finding)=>finding.code==='CREDENTIAL_DERIVATION_FIELD'),key);
  }
});

test('detects deeply nested material and arrays',()=>{
  let value={context:syntheticJwt};for(let i=0;i<120;i++)value={level:[value]};
  assert.equal(validateEvidence(wrap(value)).valid,false);
});
test('retains legitimate identity, derived claims, metadata, outcomes and versions',()=>{
  const value=wrap({user_id:'usr_abc123',tenant_id:'tenant-1',plan_id:'plan-7',role:'admin',scope:['export'],issuer:'internal-idp',auth_method:'jwt',token_version:2,authentication_result:true,token_validated:true,expires_at:'2030-01-01T00:00:00Z',denial_reason:'not_permitted',software_version:'release.2026.alpha'});
  assert.equal(validateEvidence(value).valid,true);
  assert.deepEqual(JSON.parse(serializeValidatedEvidence(value)),value);
});
test('null/boolean markers contain no raw authentication material',()=>assert.equal(validateEvidence({jwt:null,password:false}).valid,true));
test('safe credential-free database URL is eligible; misleading context name does not escape value detection',()=>{
  assert.equal(validateEvidence({database_url:'postgres://localhost/db'}).valid,true);
  assert.equal(validateEvidence({credential_context:syntheticJwt}).valid,false);
});
test('rejects exact serialized body, including envelope metadata',()=>{
  assert.throws(()=>assertSafeEvidenceJson(JSON.stringify({state_payload:{role:'admin'},correlation_id:syntheticJwt})),UnsafeEvidenceError);
});
test('validates after toJSON transformation and retains checked bytes',()=>{
  assert.throws(()=>serializeValidatedEvidence({toJSON(){return {context:syntheticJwt};}}),UnsafeEvidenceError);
  assert.equal(assertSafeEvidenceJson('{"state_payload":{"role":"admin"}}'),'{"state_payload":{"role":"admin"}}');
});
test('mutation after serialization cannot alter checked evidence',()=>{
  const input=wrap({role:'admin'}),body=serializeValidatedEvidence(input);
  input.state_payload.inputs.jwt=syntheticJwt;
  assert.equal(JSON.parse(body).state_payload.inputs.jwt,undefined);
});
test('rejects circular, nonfinite and unsupported data without echoing input',()=>{
  const circular={};circular.self=circular;
  for(const value of [circular,{a:undefined},{a:Infinity},{a:2n}])assert.throws(()=>serializeValidatedEvidence(value),UnsafeEvidenceError);
});
test('diagnostics never echo detected values or detected secret-bearing keys',()=>{
  const result=validateEvidence({[syntheticJwt]:'irrelevant',context:syntheticJwt});
  assert.equal(result.valid,false);assert.equal(JSON.stringify(result).includes(syntheticJwt),false);
});
test('CLI exit status is blocking and diagnostic output excludes raw input',()=>{
  const script=fileURLToPath(new URL('../skills/instrument-decision-evidence/scripts/validate-evidence.mjs',import.meta.url));
  for(const [input,status] of [[JSON.stringify(wrap({role:'admin'})),0],[JSON.stringify(wrap({jwt:syntheticJwt})),1],['{broken',2]]) {
    const r=spawnSync(process.execPath,[script,'-'],{input,encoding:'utf8'});
    assert.equal(r.status,status);assert.equal(JSON.parse(r.stdout).valid,status===0);assert.equal(r.stdout.includes(syntheticJwt),false);
  }
});
