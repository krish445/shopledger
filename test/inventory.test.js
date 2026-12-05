const test = require('node:test');
const assert = require('node:assert/strict');

const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(stock, reserved = 0) {
  return { id: 1, sku: 'SKU-1', name: 'Test Item', hsn: '1006', price: 10, stock, reserved };
}

function orderLine(qty) {
  // Match the line item shape stored by routes/orders.js.
  return { id: 1, sku: 'SKU-1', name: 'Test Item', hsn: '1006', price: 10, qty };
}

test('CURRENT BEHAVIOUR: inventory.check accepts buying exactly one remaining sellable unit', () => {
  assert.deepEqual(inventory.check([product(1)], [orderLine(1)]), { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check rejects buying more than one remaining sellable unit', () => {
  const result = inventory.check([product(1)], [orderLine(2)]);
  assert.deepEqual(result, { ok: false, msg: 'Test Item is out of stock (1 sellable available)' });
});

test('CURRENT BEHAVIOUR: inventory.check accepts a zero quantity', () => {
  assert.deepEqual(inventory.check([product(1)], [orderLine(0)]), { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check subtracts reserved units and allows all remaining sellable units', () => {
  const item = product(4, 3);
  assert.equal(inventory.getSellableStock(item), 1);
  assert.deepEqual(inventory.check([item], [orderLine(1)]), { ok: true });
});

test('CURRENT BEHAVIOUR: cancelling a pending order restores stock once and preserves reserved units', () => {
  const db = {
    products: [product(5, 2)],
    orders: [{
      id: 1001,
      date: '15/03/2022',
      customer: 'Walk-in',
      paymentMode: 'cash',
      status: 'pending',
      items: [orderLine(2)],
      total: 20
    }]
  };
  const item = db.products[0];
  const before = { stock: item.stock, reserved: item.reserved };

  inventory.reserve(db.products, db.orders[0].items);
  const afterReserve = { stock: item.stock, reserved: item.reserved };
  const cancelled = orders.cancel(db, 1001, 'test cancellation');
  const afterCancel = { stock: item.stock, reserved: item.reserved };
  const repeated = orders.cancel(db, 1001, 'repeat cancellation');

  assert.deepEqual(before, { stock: 5, reserved: 2 });
  assert.deepEqual(afterReserve, { stock: 3, reserved: 2 });
  assert.equal(cancelled.ok, true);
  assert.deepEqual(afterCancel, { stock: 5, reserved: 2 });
  assert.equal(repeated.ok, false);
  assert.deepEqual({ stock: item.stock, reserved: item.reserved }, afterCancel);
});

test('inventory.check accepts exactly the remaining sellable quantity and rejects more', () => {
  assert.deepEqual(inventory.check([product(1)], [orderLine(1)]), { ok: true });
  assert.deepEqual(inventory.check([product(1)], [orderLine(2)]), {
    ok: false,
    msg: 'Test Item is out of stock (1 sellable available)'
  });
});

test('cancelling a reserved pending order restores stock exactly once', () => {
  const db = {
    products: [product(5, 2)],
    orders: [{
      id: 1001,
      date: '15/03/2022',
      customer: 'Walk-in',
      paymentMode: 'cash',
      status: 'pending',
      items: [orderLine(2)],
      total: 20
    }]
  };
  const item = db.products[0];

  inventory.reserve(db.products, db.orders[0].items);
  assert.deepEqual({ stock: item.stock, reserved: item.reserved }, { stock: 3, reserved: 2 });
  assert.equal(orders.cancel(db, 1001, 'correct behaviour test').ok, true);
  assert.deepEqual({ stock: item.stock, reserved: item.reserved }, { stock: 5, reserved: 2 });
  assert.equal(orders.cancel(db, 1001, 'repeat').ok, false);
  assert.deepEqual({ stock: item.stock, reserved: item.reserved }, { stock: 5, reserved: 2 });
});
