import test from 'node:test';
import assert from 'node:assert/strict';
import { selectFirebaseClientConfig } from '../src/lib/firebaseClientConfig.ts';
const production = {apiKey:'public-key',projectId:'production-project',authDomain:'production.example',appId:'web-app',firestoreDatabaseId:'(default)'};
const preview = {apiKey:'preview-public-key',projectId:'staging-project',authDomain:'staging.example',appId:'preview-app'};
test('existing production build keeps its original Firebase configuration',()=>assert.equal(selectFirebaseClientConfig(production,undefined),production));
test('preview requires a separately configured project',()=>{
  assert.throws(()=>selectFirebaseClientConfig(production,undefined,true),/requires separate/);
  assert.throws(()=>selectFirebaseClientConfig(production,JSON.stringify(production),true),/different Firebase project/);
  assert.equal(selectFirebaseClientConfig(production,JSON.stringify(preview),true).projectId,'staging-project');
  assert.equal(selectFirebaseClientConfig(production,JSON.stringify(preview),true).firestoreDatabaseId,'(default)');
});
test('malformed or service-account JSON is rejected without falling back to production',()=>{
  assert.throws(()=>selectFirebaseClientConfig(production,'{',true),/Invalid Firebase/);
  assert.throws(()=>selectFirebaseClientConfig(production,JSON.stringify({...preview,private_key:'not-a-real-secret'}),true),/public web configuration/);
});
