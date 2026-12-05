const test = require('node:test');
const assert = require('node:assert/strict');

const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function orderDb() {
  return {
    orders: [
      { id: 1008, date: '15/03/2022', customer: 'March' },
      { id: 1004, date: '30/01/2022', customer: 'January' },
      { id: 1001, date: '28/12/2021', customer: 'December' }
    ]
  };
}

function customerDb() {
  return {
    customers: [{
      id: 1,
      name: 'Demo Customer',
      openingBalance: 0,
      totalBilled: 2432.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('CURRENT BEHAVIOUR: normalizeDateKey converts picker dates to DD/MM/YYYY without validating them', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 30/01/2022 '), '30/01/2022');
  assert.equal(dates.normalizeDateKey('2022-02-31'), '31/02/2022');
});

test('CURRENT BEHAVIOUR: orders.list sorts mixed DD/MM/YYYY dates newest first by calendar date', () => {
  const result = orders.list(orderDb());
  assert.deepEqual(result.map((order) => order.date), [
    '15/03/2022',
    '30/01/2022',
    '28/12/2021'
  ]);
});

test('CURRENT BEHAVIOUR: orders.list from filter includes dates on or after the picker date', () => {
  const result = orders.list(orderDb(), { from: '2022-02-01' });
  assert.deepEqual(result.map((order) => order.date), ['15/03/2022']);
});

test('CURRENT BEHAVIOUR: orders.list to filter includes dates on or before the picker date', () => {
  const result = orders.list(orderDb(), { to: '2022-02-01' });
  assert.deepEqual(result.map((order) => order.date), ['30/01/2022', '28/12/2021']);
});

test('CURRENT BEHAVIOUR: numeric settlement of 500 reduces the demo balance to ₹732.01', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, 500, 'cash', 'payment');

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: recordSettlement normalizes numeric string amounts before updating the ledger', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'JSON amount');

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero and negative settlement amounts are rejected', () => {
  const db = customerDb();

  assert.deepEqual(ledger.recordSettlement(db, 1, 0), {
    ok: false,
    error: 'Settlement amount must be greater than zero'
  });
  assert.deepEqual(ledger.recordSettlement(db, 1, -10), {
    ok: false,
    error: 'Settlement amount must be greater than zero'
  });
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.settlements.length, 0);
});

test('CURRENT BEHAVIOUR: recordSettlement rejects non-numeric amounts without changing the ledger', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, 'five', 'upi', 'invalid amount');

  assert.equal(result.ok, false);
  assert.equal(result.error, 'Settlement amount must be greater than zero');
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('order history sorts newest first and filters picker dates by real calendar day', () => {
  const db = orderDb();

  assert.deepEqual(orders.list(db).map((order) => order.date), [
    '15/03/2022',
    '30/01/2022',
    '28/12/2021'
  ]);
  assert.deepEqual(orders.list(db, { from: '2022-02-01' }).map((order) => order.date), [
    '15/03/2022'
  ]);
  assert.deepEqual(orders.list(db, { to: '2022-02-01' }).map((order) => order.date), [
    '30/01/2022',
    '28/12/2021'
  ]);
  assert.deepEqual(orders.list(db, { from: '2022-01-01', to: '2022-03-15' }).map((order) => order.date), [
    '15/03/2022',
    '30/01/2022'
  ]);
});

test('settlement accepts numeric JSON strings, computes Meera balance, and rejects invalid amounts', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 1, '500', 'upi', 'JSON amount');

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(result.settlement.amount, 500);

  for (const amount of [0, -10, '', 'five']) {
    const invalidDb = customerDb();
    const invalid = ledger.recordSettlement(invalidDb, 1, amount);
    assert.equal(invalid.ok, false, `amount ${JSON.stringify(amount)} should be rejected`);
    assert.equal(invalidDb.customers[0].totalSettled, 1200);
    assert.equal(invalidDb.customers[0].balance, 1232.01);
    assert.equal(invalidDb.settlements.length, 0);
  }
});
