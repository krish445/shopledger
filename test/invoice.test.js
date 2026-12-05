const test = require('node:test');
const assert = require('node:assert/strict');

const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function makeOrder(id, items, coupon) {
  return { id, items, coupon };
}

function line(name, hsn, price, qty = 1, gstRate = undefined) {
  return { name, sku: name.toUpperCase(), hsn, price, qty, gstRate };
}

const cases = [
  {
    name: 'CURRENT BEHAVIOUR: checkout applies the 5% and 12% HSN slabs on #1001',
    order: makeOrder(1001, [
      line('Rice', '1006', 640),
      line('Ghee', '0405', 450)
    ], ''),
    checkoutExpected: { subtotal: 1090, discount: 0, tax: 86, total: 1176 }
  },
  {
    name: 'CURRENT BEHAVIOUR: checkout applies SAVE10 to the #1002 subtotal before tax',
    order: makeOrder(1002, [
      line('Rice', '1006', 300),
      line('Ghee', '0405', 300)
    ], 'SAVE10'),
    checkoutExpected: { subtotal: 600, discount: 60, tax: 45.9, total: 585.9 }
  },
  {
    name: 'CURRENT BEHAVIOUR: checkout caps SAVE10 at ₹150 for #1004 subtotal ₹2,240',
    order: makeOrder(1004, [
      line('Groundnut Oil', '1508', 1120),
      line('Groundnut Oil', '1508', 1120)
    ], 'SAVE10'),
    checkoutExpected: { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 }
  },
  {
    name: 'CURRENT BEHAVIOUR: checkout taxes #1008 all-18% items without a coupon at 18%',
    order: makeOrder(1008, [
      line('Tea', '0902', 140),
      line('Coffee', '0901', 310)
    ], ''),
    checkoutExpected: { subtotal: 450, discount: 0, tax: 81, total: 531 }
  }
];

test('invoice matches checkout HSN tax, capped coupon discount, and totals', () => {
  for (const scenario of cases) {
    const invoiceFigures = invoice.computeInvoiceFigures(scenario.order);
    const checkoutFigures = pricing.computeTotals(scenario.order.items, scenario.order.coupon);

    assert.deepEqual({
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      cgst: invoiceFigures.cgst,
      sgst: invoiceFigures.sgst,
      total: invoiceFigures.total,
      lines: invoiceFigures.rows.map((row) => ({ gstPercent: row.gstPercent, tax: row.lineTax }))
    }, {
      subtotal: checkoutFigures.subtotal,
      discount: checkoutFigures.discount,
      tax: checkoutFigures.tax,
      cgst: checkoutFigures.cgst,
      sgst: checkoutFigures.sgst,
      total: checkoutFigures.total,
      lines: checkoutFigures.lines.map((item) => ({ gstPercent: item.gstPercent, tax: item.tax }))
    }, `order #${scenario.order.id}`);
  }
});

for (const scenario of cases) {
  test(scenario.name, () => {
    const checkoutFigures = pricing.computeTotals(scenario.order.items, scenario.order.coupon);

    assert.deepEqual({
      subtotal: checkoutFigures.subtotal,
      discount: checkoutFigures.discount,
      tax: checkoutFigures.tax,
      total: checkoutFigures.total
    }, scenario.checkoutExpected);
  });
}
