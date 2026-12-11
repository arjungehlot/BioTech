// Generates DEMONSTRATION seed data (not real company records) into src/data/*.json
// Run: npm run seed
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data');
fs.mkdirSync(OUT, { recursive: true });

let seed = 20261211;
const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const ri = (a, b) => Math.floor(a + rnd() * (b - a + 1));
const TODAY = '2026-12-11';
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const id = (p, n, pad = 3) => `${p}${String(n).padStart(pad, '0')}`;
const D = {};
const save = (name, data) => { D[name] = data; fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(data, null, 1)); };
const mobile = () => pick(['98', '97', '99', '88', '77', '70', '95', '90']) + String(ri(10000000, 99999999));
const total = (qty, rate, discount, tax) => Math.round((qty * rate - discount) * (1 + tax / 100) * 100) / 100;

// ---------- Masters ----------
const depts = ['Laboratory', 'Greenhouse & Nursery', 'Quality Control', 'Stores & Purchase', 'Sales & Marketing', 'Dispatch & Logistics', 'Accounts & Finance', 'HR & Admin', 'Management'];
const roleNames = ['Super Admin', 'Management', 'Lab Manager', 'Lab Technician', 'Nursery Manager', 'QC Officer', 'Store Manager', 'Sales Executive', 'Dispatch Executive', 'Accounts Executive', 'HR Manager'];
const roleIds = Object.fromEntries(roleNames.map((n, i) => [n, id('ROLE-', i + 1)]));
save('departments', depts.map((n, i) => ({ id: id('DEP-', i + 1), name: n, head: '', defaultRoleId: roleIds[['Lab Manager', 'Nursery Manager', 'QC Officer', 'Store Manager', 'Sales Executive', 'Dispatch Executive', 'Accounts Executive', 'HR Manager', 'Management'][i]], description: n + ' department', status: 'Active' })));
const desigs = [['Lab Manager', 1], ['Senior Lab Technician', 1], ['Lab Technician', 1], ['Media Preparation Assistant', 1], ['Nursery Manager', 2], ['Nursery Supervisor', 2], ['Nursery Worker', 2], ['QC Officer', 3], ['Store Manager', 4], ['Sales Executive', 5], ['Dispatch Executive', 6], ['Accounts Executive', 7], ['HR Manager', 8], ['Managing Director', 9]];
save('designations', desigs.map(([n, d], i) => ({ id: id('DSG-', i + 1), name: n, departmentId: id('DEP-', d), status: 'Active' })));

const empList = [
  ['Dr. Sunita Patil', 1, 1, 78000], ['Rohan Kulkarni', 1, 2, 42000], ['Pooja Shinde', 1, 3, 26000], ['Amit Jadhav', 1, 3, 25000], ['Neha Pawar', 1, 4, 19000],
  ['Santosh More', 2, 5, 52000], ['Ganesh Mane', 2, 6, 28000], ['Vitthal Gaikwad', 2, 7, 17000], ['Kavita Desai', 3, 8, 46000], ['Prakash Chavan', 4, 9, 38000],
  ['Swapnil Bhosale', 5, 10, 32000], ['Mahesh Kadam', 6, 11, 27000], ['Anita Salunkhe', 7, 12, 34000], ['Smita Joshi', 8, 13, 48000], ['Rajendra Ghatge', 9, 14, 150000],
];
const employees = empList.map(([name, dep, des, sal], i) => ({ id: id('EMP-', i + 1), name, departmentId: id('DEP-', dep), designationId: id('DSG-', des), mobile: mobile(), email: name.toLowerCase().replace(/[^a-z ]/g, '').split(' ').slice(-2).join('.') + '@ruddhibiotech.example', joiningDate: addDays('2021-06-01', ri(0, 1500)), salary: sal, status: i === 7 ? 'On Leave' : 'Active', address: pick(['Shahupuri', 'Rajarampuri', 'Tarabai Park', 'Kasba Bawada', 'Shiroli MIDC', 'Hatkanangale']) + ', Kolhapur, Maharashtra' }));
save('employees', employees);
const E = (n) => id('EMP-', n);

const supplierDefs = [
  ['Sahyadri Lab Chemicals Pvt. Ltd.', 'Laboratory Chemicals', 'Pune'], ['Deccan Agro Media Traders', 'Growing Media', 'Sangli'], ['Kolhapur Glass & Scientific', 'Glassware & Equipment', 'Kolhapur'],
  ['Maharashtra Plastic Trays', 'Trays & Pots', 'Satara'], ['PhytoGrow Biosciences', 'Culture Media', 'Pune'], ['Krishna Packaging Industries', 'Packaging Materials', 'Ichalkaranji'],
  ['GreenLeaf Fertilizers', 'Fertilizers', 'Karad'], ['Western Lab Consumables', 'Consumables', 'Mumbai'],
];
save('suppliers', supplierDefs.map(([name, cat, city], i) => ({ id: id('SUP-', i + 1), name, contactPerson: pick(['Mr. Deshmukh', 'Mrs. Kulkarni', 'Mr. Phadke', 'Mr. Rane', 'Ms. Naik']), mobile: mobile(), email: 'sales@' + name.split(' ')[0].toLowerCase() + '.example', address: city + ', Maharashtra', gst: '27SAMPL' + String(1000 + i * 37) + 'A1Z' + (i + 3), category: cat, paymentTerms: pick(['Net 15', 'Net 30', 'Advance', 'Net 45']), status: 'Active' })));

const villages = [['Shiroli', 'Hatkanangale', 'Kolhapur', '416122'], ['Kagal', 'Kagal', 'Kolhapur', '416216'], ['Jaysingpur', 'Shirol', 'Kolhapur', '416101'], ['Ichalkaranji', 'Hatkanangale', 'Kolhapur', '416115'], ['Walwa', 'Walwa', 'Sangli', '415403'], ['Islampur', 'Walwa', 'Sangli', '415409'], ['Karad', 'Karad', 'Satara', '415110'], ['Malkapur', 'Shahuwadi', 'Kolhapur', '415101'], ['Radhanagari', 'Radhanagari', 'Kolhapur', '416212'], ['Gadhinglaj', 'Gadhinglaj', 'Kolhapur', '416502'], ['Miraj', 'Miraj', 'Sangli', '416410'], ['Baramati', 'Baramati', 'Pune', '413102'], ['Indapur', 'Indapur', 'Pune', '413106'], ['Jalgaon Khurd', 'Jalgaon', 'Jalgaon', '425001'], ['Pandharpur', 'Pandharpur', 'Solapur', '413304']];
const fn = ['Ramesh', 'Suresh', 'Mahadev', 'Dnyaneshwar', 'Balasaheb', 'Sanjay', 'Vilas', 'Anil', 'Sachin', 'Prakash', 'Vijay', 'Datta', 'Shivaji', 'Rajaram', 'Bapu', 'Sudhir', 'Ashok', 'Tanaji', 'Madhukar', 'Kiran'];
const ln = ['Patil', 'Jadhav', 'Shinde', 'More', 'Pawar', 'Kamble', 'Mane', 'Bhosale', 'Gaikwad', 'Chavan', 'Desai', 'Kadam', 'Salunkhe', 'Mohite', 'Nikam'];
const customers = [];
for (let i = 0; i < 40; i++) {
  const v = villages[i % villages.length]; const nm = `${fn[i % fn.length]} ${ln[(i * 7 + 3) % ln.length]}`;
  customers.push({ id: id('CUS-', i + 1), name: i === 4 ? 'Shree Krishna Agro Nursery' : i === 11 ? 'Sahyadri Farmers Producer Co.' : nm, mobile: mobile(), altMobile: i % 3 === 0 ? mobile() : '', email: i % 4 === 0 ? nm.toLowerCase().replace(' ', '.') + '@example.com' : '', village: v[0], taluka: v[1], district: v[2], state: 'Maharashtra', pin: v[3], farmAddress: `Gat No. ${ri(10, 480)}, ${v[0]}`, landArea: ri(2, 40) / 2, variety: 'G9 Grand Naine', registrationDate: addDays('2026-01-05', ri(0, 330)), customerType: i === 4 ? 'Nursery' : i === 11 ? 'FPO' : i % 9 === 0 ? 'Dealer' : 'Farmer', status: 'Active' });
}
save('customers', customers);
save('products', [
  { id: 'PRD-001', name: 'G9 Grand Naine Banana Tissue Culture Plantlet', variety: 'G9 Grand Naine', category: 'Tissue Culture Plantlet', unit: 'Nos', price: 16, description: 'Virus-indexed, secondary hardened G9 Grand Naine banana tissue culture plantlet, 6–7 inch height.', status: 'Active' },
  { id: 'PRD-002', name: 'G9 Grand Naine Primary Hardened Plantlet', variety: 'G9 Grand Naine', category: 'Primary Hardened', unit: 'Nos', price: 9, description: 'Primary hardened plantlet, tray supply for nurseries.', status: 'Active' },
  { id: 'PRD-003', name: 'Grand Naine Rooted Plantlet (Lab)', variety: 'Grand Naine', category: 'Rooted Plantlet', unit: 'Nos', price: 6, description: 'Rooted plantlet ex-lab, for licensed hardening nurseries.', status: 'Inactive' },
]);

const locDefs = [['Media Preparation Room', 'Laboratory', 'Lab Wing A', 40], ['Inoculation Room 1', 'Laboratory', 'Lab Wing A', 6], ['Growth Room 1', 'Laboratory', 'Lab Wing B', 2000], ['Growth Room 2', 'Laboratory', 'Lab Wing B', 2000], ['Primary Hardening Greenhouse GH-1', 'Greenhouse', 'Greenhouse Block', 120000], ['Primary Hardening Greenhouse GH-2', 'Greenhouse', 'Greenhouse Block', 120000], ['Secondary Nursery Shade-net N-1', 'Nursery', 'Nursery Block', 200000], ['Secondary Nursery Shade-net N-2', 'Nursery', 'Nursery Block', 200000], ['Main Store', 'Store', 'Store Block', 5000], ['Cold Room (4°C)', 'Store', 'Store Block', 300], ['Packing Hall', 'Dispatch', 'Dispatch Block', 50000], ['Mother Plant Block', 'Field', 'Mother Plant Garden', 600]];
const locations = locDefs.map(([name, type, section, cap], i) => ({ id: id('LOC-', i + 1), name, type, section, capacity: cap, status: 'Active' }));
save('locations', locations);

const matDefs = [
  ['MS Basal Salt Mix (Murashige & Skoog)', 'Culture Media', 'kg', 4.5, 2, 18500, 1, 5], ['Sucrose (Lab Grade)', 'Laboratory Chemicals', 'kg', 62, 25, 95, 1, 1], ['Agar-Agar Powder', 'Culture Media', 'kg', 11, 5, 4200, 5, 5],
  ['6-Benzylaminopurine (BAP)', 'Laboratory Chemicals', 'g', 80, 50, 18, 1, 1], ['Indole-3-Butyric Acid (IBA)', 'Laboratory Chemicals', 'g', 22, 30, 24, 1, 1], ['Activated Charcoal', 'Laboratory Chemicals', 'kg', 7, 3, 650, 1, 1],
  ['Sodium Hypochlorite 4%', 'Laboratory Chemicals', 'L', 28, 10, 85, 1, 1], ['Ethanol 70% (Disinfectant)', 'Laboratory Chemicals', 'L', 55, 20, 110, 1, 1], ['Mercuric Chloride (Surface Sterilant)', 'Laboratory Chemicals', 'g', 300, 100, 6, 1, 1],
  ['Culture Bottles 250 ml', 'Glassware', 'Nos', 6200, 2000, 14, 3, 3], ['Culture Tubes', 'Glassware', 'Nos', 1500, 500, 9, 3, 3], ['Petri Dishes 90 mm', 'Glassware', 'Nos', 400, 200, 12, 3, 3],
  ['Surgical Blades No. 11', 'Consumables', 'Box', 14, 10, 320, 8, 9], ['Forceps 8 inch', 'Laboratory Equipment', 'Nos', 18, 6, 480, 3, 3], ['Autoclave Bags', 'Consumables', 'Pack', 40, 15, 260, 8, 9],
  ['Plantlet Trays 98-cell', 'Trays', 'Nos', 3200, 1000, 38, 4, 9], ['Plantlet Pots 4 inch', 'Pots', 'Nos', 45000, 20000, 2.4, 4, 9], ['Cocopeat Blocks 5 kg', 'Growing Media', 'Nos', 420, 200, 62, 2, 9],
  ['Perlite 100 L bag', 'Growing Media', 'Bag', 35, 20, 450, 2, 9], ['Vermiculite 100 L bag', 'Growing Media', 'Bag', 14, 15, 520, 2, 9], ['19:19:19 Water Soluble Fertilizer', 'Fertilizers', 'kg', 90, 40, 210, 7, 9],
  ['Carbendazim Fungicide', 'Fertilizers', 'kg', 8, 5, 780, 7, 9], ['Corrugated Shipping Cartons', 'Packaging Materials', 'Nos', 2100, 800, 28, 6, 11], ['Moisture-Retention Wrapping Film', 'Packaging Materials', 'Roll', 26, 10, 640, 6, 11],
];
const rawMaterials = matDefs.map(([name, category, unit, stock, min, price, sup, loc], i) => ({ id: id('MAT-', i + 1), name, category, unit, currentStock: stock, minStock: min, price, locationId: id('LOC-', loc), supplierId: id('SUP-', sup), status: 'Active' }));
save('rawMaterials', rawMaterials);

// ---------- Procurement ----------
const poMats = [1, 2, 4, 10, 16, 18, 21, 23, 3, 5];
const purchaseOrders = []; const goodsReceipts = []; const bills = []; const payments = []; const lots = []; const movements = [];
const poStatus = ['Received', 'Received', 'Received', 'Received', 'Received', 'Received', 'Partially Received', 'Pending', 'Pending', 'Pending'];
poMats.forEach((mi, i) => {
  const m = rawMaterials[mi - 1]; const qty = Math.max(1, Math.round(m.minStock * 2)); const rate = m.price; const disc = i % 3 === 0 ? 500 : 0; const tax = 18;
  const date = addDays('2026-02-01', i * 28 + ri(0, 10));
  const approval = i === 9 ? 'Pending Approval' : i === 8 ? 'Draft' : 'Approved';
  purchaseOrders.push({ id: id('PO-2026-', i + 1), date, supplierId: m.supplierId, materialId: m.id, qty, unit: m.unit, rate, taxPct: tax, discount: disc, total: total(qty, rate, disc, tax), expectedDate: addDays(date, 10), paymentTerms: pick(['Net 15', 'Net 30']), approvalStatus: approval, receiptStatus: approval === 'Approved' ? poStatus[i] : 'Pending', notes: i % 4 === 0 ? 'Urgent requirement for upcoming media preparation cycle. Please deliver with batch COA and expiry not less than 12 months.' : '' });
});
const lotNos = {};
purchaseOrders.forEach((po, i) => {
  if (po.receiptStatus === 'Pending') return;
  const gid = id('GRN-', goodsReceipts.length + 1); const rq = po.receiptStatus === 'Received' ? po.qty : Math.round(po.qty * 0.6);
  goodsReceipts.push({ id: gid, date: addDays(po.date, 9), poId: po.id, receivedQty: rq, lotNo: 'LOT-' + po.id.slice(-3) + 'A', expiryDate: addDays(po.date, ri(300, 700)), locationId: rawMaterials.find((m) => m.id === po.materialId).locationId, status: 'Completed', remarks: '' });
  bills.push({ id: id('BILL-', bills.length + 1), billNo: 'INV/' + (4000 + i * 13), date: addDays(po.date, 10), supplierId: po.supplierId, poId: po.id, amount: po.total, dueDate: addDays(po.date, 40) });
  if (i % 2 === 0) payments.push({ id: '', date: addDays(po.date, 25), type: 'Supplier Payment', orderId: '', poId: po.id, supplierId: po.supplierId, customerId: '', amount: po.total, mode: pick(['NEFT', 'UPI', 'Cheque']), reference: 'PAY' + ri(10000, 99999), remarks: '' });
});
goodsReceipts.push({ id: id('GRN-', goodsReceipts.length + 1), date: TODAY, poId: 'PO-2026-008', receivedQty: 20, lotNo: 'LOT-008A', expiryDate: '2028-03-31', locationId: 'LOC-009', status: 'Pending', remarks: 'Awaiting quality check at store' });
save('purchaseOrders', purchaseOrders); save('goodsReceipts', goodsReceipts); save('supplierBills', bills);
save('requisitions', [
  { id: 'PR-001', date: '2026-11-20', materialId: 'MAT-005', qty: 100, requestedById: E(1), priority: 'High', status: 'Approved', notes: 'IBA stock below minimum' },
  { id: 'PR-002', date: '2026-12-02', materialId: 'MAT-020', qty: 40, requestedById: E(6), priority: 'Medium', status: 'Pending', notes: 'Vermiculite for secondary hardening mix' },
  { id: 'PR-003', date: '2026-12-08', materialId: 'MAT-016', qty: 1500, requestedById: E(7), priority: 'Medium', status: 'Pending', notes: '' },
]);
save('supplierQuotations', [
  { id: 'SQ-001', date: '2026-11-22', supplierId: 'SUP-001', materialId: 'MAT-005', qty: 100, rate: 25, validUntil: '2026-12-31', status: 'Received' },
  { id: 'SQ-002', date: '2026-11-23', supplierId: 'SUP-005', materialId: 'MAT-005', qty: 100, rate: 27, validUntil: '2026-12-20', status: 'Received' },
  { id: 'SQ-003', date: '2026-12-03', supplierId: 'SUP-002', materialId: 'MAT-020', qty: 40, rate: 505, validUntil: '2027-01-05', status: 'Pending' },
]);
save('purchaseReturns', [{ id: 'PRT-001', date: '2026-10-12', supplierId: 'SUP-003', materialId: 'MAT-010', qty: 120, reason: 'Breakage in transit', status: 'Completed' }]);

// ---------- Inventory lots & movements ----------
const grnByMat = {};
goodsReceipts.filter((g) => g.status === 'Completed').forEach((g) => { const po = purchaseOrders.find((p) => p.id === g.poId); (grnByMat[po.materialId] ||= []).push(g); });
let mvN = 1; let lotN = 1;
rawMaterials.forEach((m, i) => {
  const ins = grnByMat[m.id] || []; const inQty = ins.reduce((s, g) => s + g.receivedQty, 0);
  const cons = [1, 2, 3].map(() => Math.max(1, Math.round(m.currentStock * (0.08 + rnd() * 0.12)))); const consTot = cons.reduce((a, b) => a + b, 0);
  const opening = Math.max(0, +(m.currentStock + consTot - inQty).toFixed(2));
  const rows = [{ date: '2026-01-02', type: 'Opening Balance', qty: opening, reference: 'Opening stock', loc: m.locationId }];
  ins.forEach((g) => rows.push({ date: g.date, type: 'Inward', qty: g.receivedQty, reference: g.id, loc: g.locationId }));
  cons.forEach((c, k) => rows.push({ date: addDays('2026-09-05', k * 24 + i), type: 'Consumption', qty: c, reference: 'Media prep batch', loc: m.locationId }));
  rows.sort((a, b) => a.date.localeCompare(b.date)).forEach((r) => movements.push({ id: id('SM-', mvN++, 4), date: r.date, itemType: 'Material', itemId: m.id, type: r.type, qty: r.qty, fromLocationId: ['Consumption'].includes(r.type) ? r.loc : '', toLocationId: r.type === 'Consumption' ? '' : r.loc, reference: r.reference, remarks: '', createdBy: 'USR-001' }));
  // lots (sum = currentStock)
  const exp = (i % 7 === 3) ? addDays(TODAY, ri(12, 40)) : addDays(TODAY, ri(120, 600));
  if (m.currentStock > 0) {
    const first = +(m.currentStock * 0.6).toFixed(2);
    lots.push({ id: id('LOT-', lotN++), materialId: m.id, lotNo: 'L' + (2600 + i) + 'A', receivedDate: addDays(TODAY, -ri(60, 200)), expiryDate: exp, qty: first, locationId: m.locationId });
    lots.push({ id: id('LOT-', lotN++), materialId: m.id, lotNo: 'L' + (2600 + i) + 'B', receivedDate: addDays(TODAY, -ri(5, 50)), expiryDate: addDays(TODAY, ri(300, 700)), qty: +(m.currentStock - first).toFixed(2), locationId: m.locationId });
  }
});
save('inventory', lots);

// ---------- Mother plants ----------
const mpDefs = [['Tissue Culture Lab, NRC Banana Trichy (reference source)', 'Approved'], ['Certified Elite Orchard, Jalgaon', 'Approved'], ['Own Mother Block – Plot A', 'Approved'], ['Own Mother Block – Plot B', 'Approved'], ['Progressive Farmer Orchard, Baramati', 'Approved'], ['Farmer Field, Karad', 'Pending'], ['Farmer Field, Indapur', 'Rejected'], ['Own Mother Block – Plot C', 'Approved']];
const motherPlants = mpDefs.map(([src, sel], i) => ({ id: id('MP-', i + 1), variety: 'G9 Grand Naine', source: src.includes('Own') ? 'Own Mother Block' : src.includes('Farmer') ? 'Farmer Field' : 'Certified Source', sourceOrg: src, acquisitionDate: addDays('2025-10-01', i * 20), locationId: 'LOC-012', healthStatus: sel === 'Rejected' ? 'Infected' : sel === 'Pending' ? 'Under Observation' : 'Healthy', inspectionDate: addDays('2025-11-01', i * 18), inspectorId: E(9), selectionStatus: sel, remarks: sel === 'Rejected' ? 'Symptoms of BBTV suspected; plant rejected from selection.' : sel === 'Pending' ? 'Awaiting virus indexing results.' : 'True-to-type, vigorous, disease-free.', attachment: '' }));
save('motherPlants', motherPlants);
save('motherInspections', motherPlants.map((m, i) => ({ id: id('MPI-', i + 1), motherPlantId: m.id, inspectionDate: m.inspectionDate, inspectorId: E(9), healthStatus: m.healthStatus, virusIndexing: m.selectionStatus === 'Approved' ? 'Negative' : m.selectionStatus === 'Rejected' ? 'Positive' : 'Pending', varietyVerified: 'Yes', result: m.selectionStatus, remarks: m.remarks })));

// ---------- Production batches ----------
const specs = [
  { mp: 'MP-001', init: '2026-01-12', iq: 300, cyc: [[3.6, .03], [3.4, .03], [3.8, .025], [3.2, .03]], cs: '2026-02-11', root: ['2026-06-12', '2026-07-10', .88], prim: { dt: '2026-07-12', splits: [.55, .45], mort: .04, ready: '2026-08-12' }, sec: { dt: '2026-08-16', mort: .03, ready: '2026-10-05' }, qc: { date: '2026-10-08', acc: [.97, .94], rel: ['2026-10-10', '2026-10-10'] } },
  { mp: 'MP-002', init: '2026-02-10', iq: 320, cyc: [[3.5, .03], [3.6, .03], [3.4, .03], [3.5, .02]], cs: '2026-03-12', root: ['2026-07-12', '2026-08-08', .87], prim: { dt: '2026-08-15', splits: [.6, .4], mort: .05, ready: '2026-09-15' }, sec: { dt: '2026-09-18', mort: .035, ready: '2026-11-05' }, qc: { date: '2026-11-10', acc: [.93, 0], rel: ['2026-11-12', null] } },
  { mp: 'MP-001', init: '2026-03-05', iq: 280, cyc: [[3.4, .03], [3.6, .03], [3.3, .04], [3.5, .03]], cs: '2026-04-04', root: ['2026-08-05', '2026-09-02', .86], prim: { dt: '2026-09-10', splits: [1], mort: .045, ready: '2026-10-08' }, sec: { dt: '2026-10-12', mort: .03, ready: '2026-11-30' }, qc: { date: '2026-12-05', acc: [0], rel: [null], lotPct: 0.6 } },
  { mp: 'MP-003', init: '2026-04-10', iq: 300, cyc: [[3.5, .03], [3.5, .035], [3.4, .03], [3.6, .03]], cs: '2026-05-10', root: ['2026-09-10', '2026-10-06', .88], prim: { dt: '2026-11-05', splits: [1], mort: .02, ready: '2026-12-20', open: true } },
  { mp: 'MP-004', init: '2026-05-15', iq: 260, cyc: [[3.4, .03], [3.5, .03], [3.6, .03], [3.4, .03]], cs: '2026-06-14', root: ['2026-11-20', '2026-12-05', .89] },
  { mp: 'MP-002', init: '2026-08-03', iq: 200, cyc: [[3.5, .03], [3.4, .035]], cs: '2026-09-02' },
  { mp: 'MP-005', init: '2026-12-02', iq: 240, cyc: [] },
];
const explants = []; const batches = []; const inits = []; const mults = []; const roots = []; const prims = []; const secs = []; const qcs = []; const acts = [];
const moves = []; // plantlet movements added later
let pN = 1, sN = 1, qN = 1, aN = 1;
specs.forEach((sp, bi) => {
  const bid = `RB-G9-2026-${String(bi + 1).padStart(3, '0')}`; const eid = id('EXP-', bi + 1);
  const cult = Math.round(sp.iq * 0.94);
  explants.push({ id: eid, motherPlantId: sp.mp, collectionDate: addDays(sp.init, -3), variety: 'G9 Grand Naine', explantType: 'Shoot-tip (Sword sucker)', quantity: sp.iq + 20, collectedById: E(3), preparation: 'Suckers trimmed, washed, surface sterilized with 0.1% HgCl2 followed by sterile water rinses.', transferDate: addDays(sp.init, -1), labRef: 'LAB-' + (100 + bi), remarks: '' });
  let stageQty = cult; let last = cult; let totalContam = sp.iq - cult; let gross = sp.iq;
  inits.push({ id: id('INI-', bi + 1), batchId: bid, initiationDate: sp.init, motherPlantId: sp.mp, explantQty: sp.iq, operatorId: E(4), mediaRef: 'MS-INIT-' + (bi + 1), protocolRef: 'SOP-LAB-001', cultureQty: cult, contaminationStatus: 'Low', observations: 'Explants established; bud break observed within 10 days.' });
  let cdate = sp.cs; let lastCycleDate = sp.init;
  sp.cyc.forEach(([ratio, cp], ci) => {
    const nq = Math.round(last * ratio); const cq = Math.round(nq * cp); const hq = nq - cq; totalContam += cq; gross += nq;
    mults.push({ id: id('MUL-', mults.length + 1), batchId: bid, cycleNo: ci + 1, subcultureDate: cdate, previousQty: last, newQty: nq, ratio: +(nq / last).toFixed(2), operatorId: pick([E(3), E(4)]), mediaRef: `MS-MULT-${ci + 1}`, contaminationQty: cq, healthyQty: hq, observations: cp > 0.03 ? 'Slightly higher bacterial contamination, bottles discarded.' : '' });
    last = hq; lastCycleDate = cdate; cdate = addDays(cdate, 30);
  });
  let stage = sp.cyc.length ? 'Multiplication' : 'Initiation'; let rejected = 0; let totalQty = last; let rootingDate = '';
  if (sp.root) {
    const rq = Math.round(last * sp.root[2]); const rej = last - rq; const ready = Math.round(rq * 0.98); rejected += rej + (rq - ready);
    const rid = id('ROT-', roots.length + 1); rootingDate = sp.root[1];
    roots.push({ id: rid, batchId: bid, transferDate: sp.root[0], cultureQty: last, rootedQty: rq, successRate: +((rq / last) * 100).toFixed(2), operatorId: E(3), mediaRef: 'MS-ROOT-' + (bi + 1), rootObservations: 'Healthy white roots, 4–6 per plantlet.', rejectedQty: rej, readyQty: ready, completionDate: sp.root[1] });
    stage = 'Rooting'; totalQty = ready;
    if (sp.prim) {
      let remainingReady = ready;
      sp.prim.splits.forEach((s, si) => {
        const iq = si === sp.prim.splits.length - 1 ? remainingReady : Math.floor(ready * s); remainingReady -= iq;
        const mort = Math.round(iq * sp.prim.mort); const surv = iq - mort; const pid = id('PH-', pN++);
        const hasSec = !!sp.sec;
        prims.push({ id: pid, batchId: bid, rootingId: rid, trayNo: `T-${bi + 1}${si + 1}-${ri(10, 99)}`, locationId: si % 2 ? 'LOC-006' : 'LOC-005', transferDate: sp.prim.dt, initialQty: iq, mortalityQty: mort, survivingQty: surv, survivalRate: +((surv / iq) * 100).toFixed(2), mortalityRate: +((mort / iq) * 100).toFixed(2), expectedReadyDate: sp.prim.ready, status: hasSec ? 'Transferred' : 'In Progress', lossReason: 'Transplant shock; humidity fluctuation', growthObs: 'Uniform leaf emergence, 3–4 leaves.' });
        acts.push({ id: id('HA-', aN++), stage: 'Primary', recordId: pid, batchId: bid, date: addDays(sp.prim.dt, 3), activity: 'Watering', mortalityQty: 0, notes: 'Misting 4 times daily, humidity > 85%', performedById: E(8) });
        acts.push({ id: id('HA-', aN++), stage: 'Primary', recordId: pid, batchId: bid, date: addDays(sp.prim.dt, 10), activity: 'Nutrition', mortalityQty: 0, notes: 'Foliar 19:19:19 @ 1 g/L', performedById: E(7) });
        if (hasSec) {
          const smort = Math.round(surv * sp.sec.mort); const ssurv = surv - smort; const sid = id('SH-', sN++);
          const open = false;
          secs.push({ id: sid, batchId: bid, primaryId: pid, locationId: si % 2 ? 'LOC-008' : 'LOC-007', bedNo: `B-${bi + 1}${si + 1}`, transferDate: sp.sec.dt, initialQty: surv, mortalityQty: smort, survivingQty: ssurv, survivalRate: +((ssurv / surv) * 100).toFixed(2), mortalityRate: +((smort / surv) * 100).toFixed(2), lossReason: 'Fungal leaf spot, weak plantlets culled', careSchedule: 'Irrigation daily; fertigation weekly; fungicide spray every 15 days', expectedReadyDate: sp.sec.ready, status: sp.qc ? 'Ready for QC' : 'In Progress', growthObs: 'Height 15–20 cm, 5–6 leaves.' });
          acts.push({ id: id('HA-', aN++), stage: 'Secondary', recordId: sid, batchId: bid, date: addDays(sp.sec.dt, 14), activity: 'Spraying', mortalityQty: 0, notes: 'Carbendazim 1 g/L', performedById: E(7) });
          if (sp.qc) {
            const acc = sp.qc.acc[si]; const relDate = sp.qc.rel[si];
            const lot = sp.qc.lotPct ? Math.round(ssurv * sp.qc.lotPct) : ssurv; let accepted = 0, rejectedQ = 0, approval = 'Pending Inspection', released = false;
            if (relDate) { accepted = Math.round(lot * acc); rejectedQ = lot - accepted; approval = rejectedQ === 0 ? 'Approved' : 'Partially Approved'; released = true; rejected += rejectedQ; }
            else if (si === 1 || (sp.qc.acc.length === 2 && si === 1)) approval = 'Inspection in Progress';
            qcs.push({ id: id('QC-', qN++), batchId: bid, secondaryId: sid, inspectionDate: sp.qc.date, inspectorId: E(9), lotQty: lot, plantHealth: released ? 'Good' : '', uniformity: released ? 'Uniform' : '', rootingCondition: released ? 'Good' : '', contaminationStatus: released ? 'None' : '', documentationStatus: released ? 'Complete' : 'Pending', acceptedQty: accepted, rejectedQty: rejectedQ, defects: rejectedQ ? 'Stunted growth, leaf yellowing, off-types removed' : '', correctiveAction: rejectedQ ? 'Culled plantlets destroyed; review hardening fertigation schedule' : '', result: released ? (rejectedQ ? 'Conditional Pass' : 'Pass') : 'Pending', approvalStatus: approval, approvedById: released ? E(9) : '', approvedDate: relDate || '', released, remarks: '' });
            if (released) moves.push({ date: relDate, itemId: bid, type: 'QC Release', qty: accepted, reference: id('QC-', qN - 1) });
          }
        }
      });
      stage = 'Primary Hardening';
      if (sp.sec) stage = 'Secondary Hardening';
    }
  }
  batches.push({ id: bid, variety: 'G9 Grand Naine', motherPlantId: sp.mp, explantId: eid, initiationDate: sp.init, responsibleId: E(bi % 2 ? 2 : 1), stage, totalQty, rejectedQty: rejected, contaminationQty: totalContam, rootingDate, status: 'Active', remarks: '' });
});
save('explantCollections', [...explants, { id: 'EXP-008', motherPlantId: 'MP-008', collectionDate: '2026-12-08', variety: 'G9 Grand Naine', explantType: 'Shoot-tip (Sword sucker)', quantity: 150, collectedById: E(3), preparation: 'Prepared for next initiation.', transferDate: '2026-12-09', labRef: 'LAB-108', remarks: 'Not yet assigned to a batch' }]);
save('cultureInitiation', inits); save('multiplicationCycles', mults); save('rootingRecords', roots); save('primaryHardening', prims); save('secondaryHardening', secs); save('hardeningActivities', acts); save('qcInspections', qcs);
// Mark 003 QC inspection as in-progress pending; fix 003 status
save('qcPlans', [
  { id: 'QCP-001', name: 'Final Plantlet Inspection', stage: 'Secondary Hardening', parameters: 'Height, leaf count, pseudo-stem girth, root health, uniformity, off-types', frequency: 'Every batch', acceptanceCriteria: 'Min 15 cm height, ≥5 leaves, off-type < 0.5%', status: 'Active' },
  { id: 'QCP-002', name: 'Rooting Stage Check', stage: 'Rooting', parameters: 'Root number, root length, contamination', frequency: 'Every rooting lot', acceptanceCriteria: '≥4 roots, contamination < 2%', status: 'Active' },
  { id: 'QCP-003', name: 'Mother Plant Verification', stage: 'Mother Plant', parameters: 'Variety identity, symptoms, virus indexing', frequency: 'Before selection', acceptanceCriteria: 'Virus negative, true to type', status: 'Active' },
]);
save('ncrs', [{ id: 'NCR-001', batchId: 'RB-G9-2026-002', date: '2026-11-10', description: 'Higher than expected stunted plantlets observed in secondary hardening bed B-21.', severity: 'Minor', raisedById: E(9), rootCause: 'Uneven fertigation at the bed tail end', status: 'Open' }, { id: 'NCR-002', batchId: 'RB-G9-2026-001', date: '2026-08-30', description: 'Fungal leaf spot in nursery N-1.', severity: 'Major', raisedById: E(9), rootCause: 'Excess humidity, delayed fungicide spray', status: 'Closed' }]);
save('capas', [{ id: 'CAPA-001', ncrId: 'NCR-001', type: 'Corrective', action: 'Recalibrate fertigation drip lines and add flush valves.', ownerId: E(6), dueDate: '2026-12-20', status: 'In Progress' }, { id: 'CAPA-002', ncrId: 'NCR-002', type: 'Preventive', action: 'Fortnightly prophylactic fungicide spray schedule introduced.', ownerId: E(6), dueDate: '2026-09-15', status: 'Completed' }]);

// ---------- Sales ----------
// plantlet availability per batch
const approved = {}; qcs.filter((q) => q.released).forEach((q) => (approved[q.batchId] = (approved[q.batchId] || 0) + q.acceptedQty));
const remain = { ...approved };
const salesOrders = []; const allocs = []; const dispatches = []; const packing = []; const invoices = []; const enquiries = []; const quotations = [];
const scen = ['delivered', 'delivered', 'delivered', 'delivered', 'dispatched', 'dispatched', 'partial', 'partial', 'allocated', 'allocated', 'partAlloc', 'confirmed', 'confirmed', 'confirmed', 'draft', 'cancelled', 'delivered', 'dispatched'];
const orderDates = ['2026-10-14', '2026-10-18', '2026-10-25', '2026-11-02', '2026-11-12', '2026-11-18', '2026-11-22', '2026-11-26', '2026-12-01', '2026-12-03', '2026-12-04', '2026-12-06', '2026-12-08', '2026-12-09', '2026-12-10', '2026-11-05', '2026-10-30', '2026-11-30'];
let dN = 1, aln = 1;
scen.forEach((sc, k) => {
  const cust = customers[(k * 3 + 1) % customers.length]; const qty = pick([1000, 1500, 2000, 2500, 3000, 4000, 5000]); const price = pick([15, 16, 16, 17]); const disc = qty >= 4000 ? 2000 : 0; const tax = 5;
  const oid = id('SO-2026-', k + 1); const odate = orderDates[k]; const tot = total(qty, price, disc, tax); const advance = sc === 'draft' ? 0 : Math.round(tot * 0.3 / 100) * 100;
  let allocQty = 0, dispQty = 0, delQty = 0, packed = 0;
  if (sc === 'delivered' || sc === 'dispatched' || sc === 'allocated') allocQty = qty; if (sc === 'partial') { allocQty = qty; dispQty = Math.floor(qty / 2 / 100) * 100; } if (sc === 'partAlloc') allocQty = Math.floor(qty / 2);
  if (sc === 'delivered') { dispQty = qty; delQty = qty; } if (sc === 'dispatched') dispQty = qty; if (sc === 'allocated') packed = qty;
  if (allocQty) { const b = Object.keys(remain).find((x) => remain[x] >= allocQty && (approved[x] > 0)); if (!b) { allocQty = dispQty = delQty = packed = 0; } else { remain[b] -= allocQty; const al = id('ALC-', aln++); allocs.push({ id: al, orderId: oid, batchId: b, qty: allocQty, date: addDays(odate, 1), status: 'Active' });
    if (dispQty) { const pid = id('PKL-', packing.length + 1); packing.push({ id: pid, date: addDays(odate, 3), orderId: oid, trays: Math.ceil(dispQty / 98), cartons: Math.ceil(dispQty / 500), packedById: E(12), remarks: 'Packed with moisture retention film' });
      dispatches.push({ id: id('DSP-', dN++), orderId: oid, allocationId: al, batchId: b, packingListId: pid, qty: dispQty, transporter: pick(['Gati Logistics', 'VRL Logistics', 'Shree Maruti Courier', 'Local Tempo']), vehicleNo: 'MH09-' + pick(['AB', 'CD', 'EF']) + '-' + ri(1000, 9999), lrNo: 'LR' + ri(100000, 999999), dispatchDate: addDays(odate, 4), expectedDelivery: addDays(odate, 6), status: delQty ? 'Delivered' : 'Dispatched', deliveredDate: delQty ? addDays(odate, 6) : '', pod: delQty ? 'Received by farmer, signed POD' : '', remarks: '' });
      moves.push({ date: addDays(odate, 4), itemId: b, type: 'Dispatch', qty: dispQty, reference: id('DSP-', dN - 1) }); }
    if (packed) { const pid = id('PKL-', packing.length + 1); packing.push({ id: pid, date: addDays(odate, 2), orderId: oid, trays: Math.ceil(packed / 98), cartons: Math.ceil(packed / 500), packedById: E(12), remarks: '' });
      dispatches.push({ id: id('DSP-', dN++), orderId: oid, allocationId: al, batchId: b, packingListId: pid, qty: packed, transporter: 'VRL Logistics', vehicleNo: '', lrNo: '', dispatchDate: addDays(TODAY, 1), expectedDelivery: addDays(TODAY, 3), status: 'Packed', deliveredDate: '', pod: '', remarks: 'Scheduled dispatch' }); } } }
  let status = sc === 'draft' ? 'Draft' : sc === 'cancelled' ? 'Cancelled' : 'Confirmed';
  if (status === 'Confirmed') { if (delQty >= qty) status = 'Delivered'; else if (dispQty >= qty) status = 'Dispatched'; else if (dispQty > 0) status = 'Partially Dispatched'; else if (allocQty >= qty) status = packed ? 'Ready for Dispatch' : 'Fully Allocated'; else if (allocQty > 0) status = 'Partially Allocated'; }
  salesOrders.push({ id: oid, date: odate, customerId: cust.id, productId: 'PRD-001', qty, unitPrice: price, discount: disc, taxPct: tax, total: tot, advance, expectedDispatch: addDays(odate, 5), status, notes: k % 5 === 0 ? 'Planting scheduled for next month; farmer requested delivery to farm gate by tempo.' : '' });
  if (['Delivered', 'Dispatched', 'Partially Dispatched'].includes(status)) {
    const inv = id('INV-2026-', invoices.length + 1); invoices.push({ id: inv, date: addDays(odate, 4), orderId: oid, customerId: cust.id, total: tot, dueDate: addDays(odate, 19), notes: '' });
    if (status === 'Delivered' && k % 2 === 0) payments.push({ id: '', date: addDays(odate, 8), type: 'Receipt', orderId: oid, poId: '', supplierId: '', customerId: cust.id, amount: +(tot - advance).toFixed(2), mode: pick(['UPI', 'NEFT', 'Cash']), reference: 'RCPT' + ri(1000, 9999), remarks: 'Balance payment' });
    if (status === 'Delivered' && k % 2 === 1) payments.push({ id: '', date: addDays(odate, 9), type: 'Receipt', orderId: oid, poId: '', supplierId: '', customerId: cust.id, amount: Math.round((tot - advance) / 2), mode: 'UPI', reference: 'RCPT' + ri(1000, 9999), remarks: 'Part payment' });
  }
});
payments.forEach((p, i) => (p.id = id('PMT-', i + 1)));
save('salesOrders', salesOrders); save('batchAllocations', allocs); save('dispatches', dispatches); save('packingLists', packing); save('invoices', invoices); save('payments', payments);
for (let i = 0; i < 10; i++) { const c = customers[(i * 5 + 2) % customers.length]; const q = pick([1000, 2000, 3000, 5000]); enquiries.push({ id: id('ENQ-', i + 1), date: addDays('2026-11-01', i * 4), customerId: c.id, productId: 'PRD-001', qty: q, expectedPrice: pick([14, 15, 16]), followUpDate: addDays('2026-12-01', i), salespersonId: E(11), status: pick(['New', 'Follow-up', 'Quoted', 'Converted', 'Lost']), notes: i % 3 === 0 ? 'Interested in booking for February planting season.' : '' }); }
for (let i = 0; i < 6; i++) { const c = customers[(i * 4 + 7) % customers.length]; const q = pick([2000, 3000, 5000]); const up = 16; const di = q >= 5000 ? 1500 : 0; quotations.push({ id: id('QT-2026-', i + 1), date: addDays('2026-11-10', i * 4), customerId: c.id, productId: 'PRD-001', qty: q, unitPrice: up, discount: di, taxPct: 5, total: total(q, up, di, 5), validUntil: addDays('2026-11-10', i * 4 + 15), status: pick(['Sent', 'Accepted', 'Draft', 'Expired']) }); }
save('enquiries', enquiries); save('quotations', quotations);

// plantlet movements (ledger)
moves.sort((a, b) => a.date.localeCompare(b.date)).forEach((m) => movements.push({ id: id('SM-', mvN++, 4), date: m.date, itemType: 'Plantlet', itemId: m.itemId, type: m.type, qty: m.qty, fromLocationId: m.type === 'Dispatch' ? 'LOC-011' : '', toLocationId: m.type === 'QC Release' ? 'LOC-011' : '', reference: m.reference, remarks: '', createdBy: 'USR-001' }));
save('stockMovements', movements);

// ---------- CRM ----------
const cats = ['Technical Support', 'Planting Guidance', 'Complaint', 'Complaint', 'Technical Support', 'Complaint'];
const delivered = salesOrders.filter((o) => ['Delivered', 'Dispatched', 'Partially Dispatched'].includes(o.status));
const tickets = [];
for (let i = 0; i < 9; i++) { const o = delivered[i % delivered.length]; const c = customers.find((x) => x.id === o.customerId); const al = allocs.find((a) => a.orderId === o.id); const cat = cats[i % cats.length];
  tickets.push({ id: id('TKT-', i + 1), customerId: c.id, mobile: c.mobile, orderId: o.id, batchId: al ? al.batchId : '', category: cat, description: cat === 'Complaint' ? pick(['Some plantlets showed yellowing within a week of planting.', 'Delivery delayed by two days; plants received wilted.', 'Approximately 3% plants found weak in one tray.']) : cat === 'Planting Guidance' ? 'Requested guidance on spacing, fertigation schedule and drip layout for G9.' : 'Query about leaf-spot control after planting.', priority: pick(['High', 'Medium', 'Low']), assignedId: E(11), date: addDays('2026-11-05', i * 4), followUpDate: addDays('2026-11-08', i * 4 + 5), resolution: i % 2 === 0 ? 'Field visit completed; advised corrective fertigation and replacement of weak plants.' : '', status: i % 2 === 0 ? 'Resolved' : pick(['Open', 'In Progress']) }); }
save('farmerTickets', tickets);
save('fieldVisits', [0, 1, 2, 3].map((i) => ({ id: id('FV-', i + 1), customerId: delivered[i].customerId, date: addDays('2026-11-15', i * 6), employeeId: E(6), purpose: pick(['Post-planting inspection', 'Complaint investigation', 'Planting guidance']), findings: 'Plant stand healthy; advised weekly fertigation and weed control.', orderId: delivered[i].id, batchId: (allocs.find((a) => a.orderId === delivered[i].id) || {}).batchId || '', status: i < 3 ? 'Completed' : 'Planned' })));
save('farmers', [0, 1, 2, 3, 4].map((i) => ({ id: id('FB-', i + 1), customerId: delivered[i].customerId, date: addDays('2026-11-20', i * 3), batchId: (allocs.find((a) => a.orderId === delivered[i].id) || {}).batchId || '', rating: pick([4, 5, 5, 3, 4]), comments: pick(['Uniform plants, good rooting.', 'Satisfied with survival so far.', 'Packaging could be improved.', 'Will order again next season.']) })));

// ---------- HR ----------
save('shifts', [{ id: 'SFT-001', name: 'General Shift', start: '08:30', end: '17:30', status: 'Active' }, { id: 'SFT-002', name: 'Lab Early Shift', start: '07:00', end: '15:00', status: 'Active' }, { id: 'SFT-003', name: 'Greenhouse Shift', start: '06:30', end: '14:30', status: 'Active' }]);
const att = []; let atN = 1;
for (let d = 0; d < 12; d++) { const date = addDays(TODAY, -d - 1); const dow = new Date(date + 'T00:00:00Z').getUTCDay(); if (dow === 0) continue; employees.forEach((e) => { if (e.status === 'On Leave') { att.push({ id: id('ATT-', atN++, 4), employeeId: e.id, date, status: 'Leave', checkIn: '', checkOut: '', shiftId: 'SFT-001', remarks: 'Approved leave' }); return; } const r = rnd(); att.push({ id: id('ATT-', atN++, 4), employeeId: e.id, date, status: r < 0.88 ? 'Present' : r < 0.94 ? 'Half Day' : r < 0.98 ? 'Late' : 'Absent', checkIn: '08:' + String(ri(10, 50)).padStart(2, '0'), checkOut: '17:' + String(ri(30, 59)).padStart(2, '0'), shiftId: e.departmentId === 'DEP-002' ? 'SFT-003' : e.departmentId === 'DEP-001' ? 'SFT-002' : 'SFT-001', remarks: '' }); }); }
save('attendance', att);
save('leaves', [{ id: 'LV-001', employeeId: E(8), type: 'Sick Leave', from: '2026-12-08', to: '2026-12-13', days: 6, reason: 'Medical', status: 'Approved' }, { id: 'LV-002', employeeId: E(3), type: 'Casual Leave', from: '2026-12-20', to: '2026-12-21', days: 2, reason: 'Family function', status: 'Pending' }, { id: 'LV-003', employeeId: E(11), type: 'Earned Leave', from: '2026-11-02', to: '2026-11-06', days: 5, reason: 'Travel', status: 'Approved' }]);
save('salaryStructures', employees.map((e, i) => ({ id: id('SAL-', i + 1), employeeId: e.id, basic: Math.round(e.salary * 0.5), hra: Math.round(e.salary * 0.2), allowances: Math.round(e.salary * 0.3), pf: Math.round(e.salary * 0.06), pt: e.salary > 30000 ? 200 : 0 })));
const payroll = []; ['2026-10', '2026-11'].forEach((m) => employees.forEach((e) => { const pf = Math.round(e.salary * 0.06); const pt = e.salary > 30000 ? 200 : 0; payroll.push({ id: id('PAY-', payroll.length + 1), employeeId: e.id, month: m, basic: Math.round(e.salary * 0.5), allowances: Math.round(e.salary * 0.5), deductions: pf + pt, net: e.salary - pf - pt, status: 'Paid', paidDate: addDays(m + '-01', m === '2026-10' ? 32 : 31) }); }));
save('payroll', payroll);
save('employeeDocuments', [{ id: 'DOC-001', employeeId: E(1), docType: 'Appointment Letter', docNo: 'APT/2021/01', issueDate: '2021-06-01', expiryDate: '', status: 'Valid' }, { id: 'DOC-002', employeeId: E(9), docType: 'Training Certificate – Plant Tissue Culture', docNo: 'TC-2024-88', issueDate: '2024-03-10', expiryDate: '2027-03-09', status: 'Valid' }, { id: 'DOC-003', employeeId: E(12), docType: 'Driving Licence', docNo: 'MH09 2019 0045123', issueDate: '2019-05-01', expiryDate: '2026-12-30', status: 'Expiring' }]);

// ---------- Finance ----------
const expCats = ['Electricity', 'Salaries', 'Transport', 'Repairs & Maintenance', 'Lab Consumables', 'Telephone & Internet', 'Professional Fees', 'Fuel', 'Rent', 'Miscellaneous'];
save('expenses', Array.from({ length: 16 }, (_, i) => ({ id: id('EXPN-', i + 1), date: addDays('2026-06-05', i * 12), category: expCats[i % expCats.length], description: expCats[i % expCats.length] + ' – monthly', amount: ri(5, 180) * 500, paidTo: pick(['MSEDCL', 'Staff', 'Local vendor', 'Service provider']), mode: pick(['Bank Transfer', 'UPI', 'Cash']), status: 'Paid' })));
save('incomes', [{ id: 'INC-001', date: '2026-09-15', source: 'Agri Subsidy', description: 'State horticulture subsidy instalment (demo)', amount: 150000 }, { id: 'INC-002', date: '2026-11-10', source: 'Scrap Sale', description: 'Used glass and plastic scrap', amount: 6500 }, { id: 'INC-003', date: '2026-12-02', source: 'Training Fees', description: 'Farmer training workshop', amount: 24000 }]);
save('bankTransactions', Array.from({ length: 12 }, (_, i) => ({ id: id('BNK-', i + 1), date: addDays('2026-11-01', i * 3), account: 'SBI Current A/c (demo)', type: i % 3 === 0 ? 'Debit' : 'Credit', amount: ri(10, 120) * 1000, reference: 'TXN' + ri(100000, 999999), description: i % 3 === 0 ? 'Supplier payment' : 'Customer receipt' })));

// ---------- Compliance ----------
const sops = [['Media Preparation & Sterilization', 'SOP', 'Laboratory'], ['Mother Plant Selection & Virus Indexing', 'SOP', 'Laboratory'], ['Primary Hardening Procedure', 'SOP', 'Greenhouse & Nursery'], ['Secondary Hardening & Nursery Care', 'SOP', 'Greenhouse & Nursery'], ['Final QC Inspection & Batch Release', 'SOP', 'Quality Control'], ['Packing & Dispatch of Plantlets', 'SOP', 'Dispatch & Logistics'], ['Laboratory Hygiene Policy', 'Policy', 'Laboratory'], ['Complaint Handling Procedure', 'SOP', 'Sales & Marketing']];
save('sopDocuments', sops.map(([title, t, dept], i) => ({ id: id('SOP-', i + 1), title, docType: t, version: 'v' + ri(1, 3) + '.0', department: dept, effectiveDate: addDays('2025-04-01', i * 25), expiryDate: i === 6 ? addDays(TODAY, 21) : addDays(TODAY, ri(120, 500)), owner: E(1), status: 'Effective', description: 'Controlled document describing the approved ' + title.toLowerCase() + ' for the facility. Review annually or whenever the process changes.' })));
save('docVersions', [{ id: 'DV-001', docId: 'SOP-001', version: 'v1.0', date: '2025-04-01', changeSummary: 'Initial release', approvedBy: E(1) }, { id: 'DV-002', docId: 'SOP-001', version: 'v2.0', date: '2026-02-10', changeSummary: 'Updated sterilization cycle and media pH range', approvedBy: E(1) }]);
save('trainings', [0, 1, 2, 3, 4, 5].map((i) => ({ id: id('TRN-', i + 1), title: pick(['Aseptic Technique Refresher', 'Hardening Best Practices', 'Fire & Lab Safety', 'SOP Awareness – QC Release']), employeeId: E([3, 4, 7, 8, 9, 5][i]), date: addDays('2026-09-01', i * 15), trainer: 'Dr. Sunita Patil', hours: pick([2, 4, 6]), result: 'Passed', status: 'Completed', notes: '' })));
save('maintenance', [['Autoclave 100 L', 'Maintenance', 'LOC-001', '2026-09-20', '2026-12-20'], ['Laminar Air Flow Unit – 1', 'Calibration', 'LOC-002', '2026-06-18', '2026-12-18'], ['pH Meter', 'Calibration', 'LOC-001', '2026-10-01', '2027-04-01'], ['Weighing Balance (0.001 g)', 'Calibration', 'LOC-001', '2026-06-25', '2026-12-25'], ['Greenhouse Fogging System GH-1', 'Maintenance', 'LOC-005', '2026-11-20', '2027-02-20'], ['Growth Room AC Unit', 'Maintenance', 'LOC-003', '2026-08-05', '2026-12-05']].map(([eq, t, l, last, next], i) => ({ id: id('MNT-', i + 1), equipment: eq, type: t, locationId: l, lastDate: last, nextDueDate: next, performedBy: pick(['Vendor – Rane Services', 'Internal Maintenance', 'NABL Calibration Lab']), status: next < TODAY ? 'Overdue' : 'Scheduled', remarks: '' })));
save('audits', [{ id: 'AUD-001', title: 'Internal Quality Audit – Laboratory', type: 'Internal', date: '2026-10-15', auditor: 'Kavita Desai', findings: '2 minor observations on media record keeping.', status: 'Closed' }, { id: 'AUD-002', title: 'Internal Audit – Nursery', type: 'Internal', date: '2026-12-18', auditor: 'Kavita Desai', findings: '', status: 'Planned' }]);
save('ncsTcpCriteria', ['Facility & infrastructure', 'Mother plant source & identity records', 'Virus indexing / disease testing records', 'Laboratory hygiene & aseptic practices', 'Hardening facility conditions', 'Batch traceability records', 'Staff qualification & training', 'Plant quality standards & labelling'].map((a, i) => ({ id: id('NCS-', i + 1), area: a, criterion: 'To be configured from the current official NCS-TCP guidelines', evidence: '', verifiedBy: '', verifiedDate: '', status: 'Not Verified' })));

// ---------- Admin ----------
const groups = ['overview', 'master', 'procurement', 'inventory', 'mother', 'lab', 'hardening', 'qc', 'batch', 'sales', 'dispatch', 'crm', 'hr', 'finance', 'compliance', 'reports', 'settings'];
const ALL = ['view', 'create', 'edit', 'delete', 'approve', 'export']; const RW = ['view', 'create', 'edit', 'export']; const V = ['view', 'export'];
const P = (m) => { const o = {}; groups.forEach((g) => (o[g] = m[g] || (g === 'overview' ? ['view'] : []))); return o; };
const all = {}; groups.forEach((g) => (all[g] = ALL));
const roleDefs = {
  'Super Admin': all,
  Management: Object.fromEntries(groups.map((g) => [g, ['view', 'export', 'approve']])),
  'Lab Manager': { master: ['view'], inventory: RW, mother: [...RW, 'approve'], lab: [...RW, 'delete'], hardening: V, qc: ['view'], batch: RW, reports: V },
  'Lab Technician': { inventory: ['view'], mother: ['view'], lab: ['view', 'create', 'edit'], hardening: ['view'], batch: ['view'] },
  'Nursery Manager': { inventory: ['view', 'create'], lab: ['view'], hardening: [...RW, 'delete'], qc: ['view'], batch: ['view', 'edit'], reports: V },
  'QC Officer': { hardening: ['view'], qc: [...ALL], batch: ['view'], compliance: RW, reports: V },
  'Store Manager': { master: RW, procurement: [...RW, 'delete', 'approve'], inventory: [...RW, 'delete'], reports: V },
  'Sales Executive': { master: ['view'], sales: RW, dispatch: ['view'], crm: RW, reports: V },
  'Dispatch Executive': { sales: ['view'], batch: ['view'], inventory: ['view'], dispatch: [...ALL], crm: ['view'] },
  'Accounts Executive': { sales: ['view'], procurement: ['view'], finance: [...RW, 'delete'], reports: V },
  'HR Manager': { master: ['view'], hr: [...ALL], compliance: ['view'], reports: V },
};
save('roles', roleNames.map((n) => ({ id: roleIds[n], name: n, description: n + ' role (demo permissions)', permissions: P(roleDefs[n]) })));
const userNames = ['Rajendra Ghatge', 'Smita Joshi', 'Dr. Sunita Patil', 'Pooja Shinde', 'Santosh More', 'Kavita Desai', 'Prakash Chavan', 'Swapnil Bhosale', 'Mahesh Kadam', 'Anita Salunkhe', 'Smita Joshi'];
const userEmp = [15, 14, 1, 3, 6, 9, 10, 11, 12, 13, 14];
save('users', roleNames.map((n, i) => ({ id: id('USR-', i + 1), name: userNames[i], email: userNames[i].toLowerCase().replace(/[^a-z ]/g, '').replace(/ /g, '.') + '@ruddhibiotech.example', roleId: roleIds[n], employeeId: E(userEmp[i]), status: 'Active' })));
save('approvalRules', [{ id: 'APR-001', module: 'Purchase Order', minAmount: 0, approverRoleId: roleIds['Management'], status: 'Active' }, { id: 'APR-002', module: 'QC Batch Release', minAmount: 0, approverRoleId: roleIds['QC Officer'], status: 'Active' }, { id: 'APR-003', module: 'Leave', minAmount: 0, approverRoleId: roleIds['HR Manager'], status: 'Active' }, { id: 'APR-004', module: 'Expense', minAmount: 25000, approverRoleId: roleIds['Management'], status: 'Active' }]);
save('company', { name: 'Ruddhi Biotech Pvt. Ltd.', tagline: 'G9 Grand Naine Banana Tissue Culture', address: 'Plot No. 21, MIDC Shiroli, Kolhapur, Maharashtra 416122', phone: '0231-0000000', email: 'info@ruddhibiotech.example', gstin: '27SAMPL0000A1Z0 (sample)', pan: 'SAMPL0000A (sample)', website: 'www.ruddhibiotech.example', demoNote: 'All records in this application are demonstration data, not actual company records.' });
save('settings', { numbering: {}, defaultTaxPct: 5, thresholds: { expiryDays: 60, calibrationDays: 30, docExpiryDays: 60, stagnantBatchDays: 45, hardeningDueDays: 7 }, notifications: { lowStock: true, expiry: true, pendingQc: true, delays: true, hardening: true, orders: true, dispatch: true, payments: true, complaints: true, calibration: true, documents: true }, preferences: { theme: 'light', density: 'compact', pageSize: 25 } });
save('notifications', []);
const audit = [['Created', 'productionBatches', 'RB-G9-2026-007', 'Batch registered'], ['Created', 'salesOrders', 'SO-2026-015', 'Draft order created'], ['Updated', 'qcInspections', 'QC-002', 'Released batch stock'], ['Created', 'goodsReceipts', 'GRN-007', 'GRN created'], ['Created', 'farmerTickets', 'TKT-009', 'Ticket registered'], ['Updated', 'rootingRecords', 'ROT-005', 'Rooting completed']];
save('auditLogs', Array.from({ length: 20 }, (_, i) => { const a = audit[i % audit.length]; return { id: id('LOG-', i + 1, 4), ts: new Date(Date.parse(TODAY + 'T09:00:00+05:30') - i * 5.5 * 3600e3).toISOString(), user: 'Rajendra Ghatge', action: a[0], entity: a[1], recordId: a[2], summary: a[3] + ' (sample)' }; }));
console.log('Seed written:', Object.keys(D).length, 'files');
for (const b of batches) console.log(b.id, b.stage, b.totalQty);
console.log('approved', approved, 'remain', remain);
save('productionBatches', batches);
