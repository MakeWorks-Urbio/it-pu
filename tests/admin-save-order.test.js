// Spuštění: node --test tests/*.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '../admin/index.html'), 'utf8');
const source = html.match(/async function saveOrder\(status\) \{[\s\S]*?\n {12}\}\n/)[0];

// Falešná databáze: fail = operace, které skončí chybou (např. 'order_items.insert')
function setup({ editing, fail }) {
    const db = { orders: editing ? [{ id: 1 }] : [], order_items: editing ? [{ id: 10, order_id: 1, description: 'stará' }] : [], clients: [] };
    let nextId = 100;
    const supabase = {
        from(table) {
            let op = 'select', payload, filter = () => true;
            const run = () => {
                if (fail.has(`${table}.${op}`)) return { data: null, error: { message: 'výpadek' } };
                let rows = db[table].filter(filter);
                if (op === 'insert') {
                    rows = [].concat(payload).map(r => ({ id: nextId++, ...r }));
                    db[table].push(...rows);
                }
                if (op === 'update') rows.forEach(r => Object.assign(r, payload));
                if (op === 'delete') db[table] = db[table].filter(r => !rows.includes(r));
                return { data: rows, error: null };
            };
            const q = {
                select: () => q,
                insert: p => { op = 'insert'; payload = p; return q; },
                update: p => { op = 'update'; payload = p; return q; },
                delete: () => { op = 'delete'; return q; },
                eq: (k, v) => { filter = r => r[k] === v; return q; },
                in: (k, v) => { filter = r => v.includes(r[k]); return q; },
                single: async () => { const r = run(); return { data: r.data?.[0], error: r.error }; },
                then: (ok, err) => Promise.resolve(run()).then(ok, err),
            };
            return q;
        },
    };
    const el = value => ({ value, textContent: '', classList: { add() {}, remove() {}, contains: () => false } });
    const state = { closed: 0 };
    const names = ['Klient', '', '', '', '0'].map(el);
    const save = new Function('supabase', 'el', 'names', 'state', 'editing', `
        let selectedClient = editing ? { id: 5 } : null, currentEditingOrderId = editing ? 1 : null;
        const allOrders = [], newClientForm = el(), saveError = el(), orderDescription = el('popis');
        const [ncName, ncAddress, ncPhone, ncEmail, ncDistance] = names;
        const currentOrderItems = [{ type: 'práce', description: 'nová', quantity: 1, unitPrice: 690, unit: 'hod' }];
        const generateOrderNumber = async () => '261226/01';
        const closeOrderForm = () => { state.closed++; };
        ${source}
        return saveOrder;`)(supabase, el, names, state, editing);
    return { db, state, save, items: () => db.order_items.map(i => i.description) };
}

test('úprava nahradí staré položky novými', async () => {
    const t = setup({ editing: true, fail: new Set() });
    await t.save('nová');
    assert.deepEqual(t.items(), ['nová']);
    assert.equal(t.state.closed, 1);
});

for (const op of ['select', 'insert', 'delete']) {
    test(`výpadek při ${op} neztratí staré položky a opakování uloží správně`, async () => {
        const fail = new Set([`order_items.${op}`]);
        const t = setup({ editing: true, fail });
        await t.save('nová');
        assert.ok(t.items().includes('stará'));
        assert.equal(t.state.closed, 0);
        fail.clear();
        await t.save('nová');
        assert.deepEqual(t.items(), ['nová']);
    });
}

test('opakování po výpadku nezaloží klienta ani zakázku dvakrát', async () => {
    const fail = new Set(['orders.insert']);
    const t = setup({ editing: false, fail });
    await t.save('nová');
    fail.clear();
    fail.add('order_items.insert');
    await t.save('nová');
    fail.clear();
    await t.save('nová');
    assert.deepEqual([t.db.clients.length, t.db.orders.length, t.items()], [1, 1, ['nová']]);
});
