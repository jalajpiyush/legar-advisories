import test from 'node:test';
import assert from 'node:assert/strict';
import { PAYU_FORM_FIELDS, parsePayUOrder, paymentMatchesProfile, requireMatchingQuote } from '../src/lib/payuCheckout.ts';
const origin='https://delalpha.example', uid='test-user';
const params={ key:'mock',txnid:'TEST1',amount:'499.00',productinfo:'Plan',firstname:'Test',email:'test@example.test',phone:'',surl:origin+'/api/payu/success',furl:origin+'/api/payu/failure',udf1:uid,udf2:'individual',udf3:'monthly',udf4:'plan_individual',udf5:'',hash:'a'.repeat(128) };
const response={success:true,action:'https://test.payu.in/_payment',params};
test('signed checkout response retains all UDF fields and empty coupon',()=>{
  const order=parsePayUOrder(response,uid,origin,true);
  assert.deepEqual(PAYU_FORM_FIELDS.map(k=>order[k]),PAYU_FORM_FIELDS.map(k=>params[k]));
  assert.equal(order.udf5,'');
});
test('checkout rejects wrong account, wrong callback, missing field and arbitrary gateway',()=>{
  assert.throws(()=>parsePayUOrder(response,'other',origin),/does not match/);
  assert.throws(()=>parsePayUOrder({...response,params:{...params,surl:'https://another.example/api/payu/success'}},uid,origin),/does not match/);
  const {udf5,...incomplete}=params;
  assert.throws(()=>parsePayUOrder({...response,params:incomplete},uid,origin),/incomplete/);
  assert.throws(()=>parsePayUOrder({...response,action:'https://another.example/_payment'},uid,origin),/unsafe/);
});
test('guarded preview rejects production payment gateway',()=>{
  const live={...response,action:'https://secure.payu.in/_payment'};
  assert.throws(()=>parsePayUOrder(live,uid,origin,true),/unsafe/);
  assert.equal(parsePayUOrder(live,uid,origin,false).action,live.action);
});
test('only current matching server confirmation activates success receipt',()=>{
  const pending={uid,txnid:'TEST1'}, active={lastPaymentTxnId:'TEST1',subscriptionStatus:'active',subscriptionExpiry:Date.now()+100000};
  assert.equal(paymentMatchesProfile(pending,uid,active),true);
  assert.equal(paymentMatchesProfile(pending,'other',active),false);
  assert.equal(paymentMatchesProfile(pending,uid,{...active,lastPaymentTxnId:'earlier'}),false);
  assert.equal(paymentMatchesProfile(pending,uid,{...active,subscriptionExpiry:Date.now()-1}),false);
  assert.equal(paymentMatchesProfile(null,uid,active),false);
});

test('a changed server price does not initiate checkout',()=>{
  const order=parsePayUOrder(response,uid,origin,true);
  assert.equal(requireMatchingQuote(order,499),order);
  assert.throws(()=>requireMatchingQuote(order,99),/price changed/);
});
