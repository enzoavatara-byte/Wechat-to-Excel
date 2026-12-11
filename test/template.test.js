/**
 * Test menu "Buat sheet baru" (src/Template.gs) dengan mock Sheets.
 * Yang diuji: isi & struktur sama dengan file manajer, rute kode proyek, dan pengaman.
 * Tampilan sebenarnya (font, warna di layar) tetap harus dicek mata di Google Sheets.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGas, plain, readFixture } = require('./helpers');
const { MockSheet, MockSpreadsheet, managerSpreadsheet, services } = require('./mock-sheets');

const FILES = ['Config.gs', 'Parser.gs', 'Translate.gs', 'Sheet.gs', 'Edit.gs', 'Template.gs', 'Complete.gs', 'Dashboard.gs', 'Ui.gs'];
const SAMPLE = readFixture('sample.txt');

function load(ss) {
  return loadGas(FILES, services(ss));
}

function l7Report(start, end) {
  return SAMPLE.split('\n\n')[0]
    .replace('Nama proyek: E245', 'Nama proyek: L-7')
    .replace('Change over', 'Mesin')
    .replace('2026.10.20/18:05', '2026.10.20/' + start)
    .replace('2026.10.20/ 18:23', '2026.10.20/' + (end || '18:23'))
    .replace('18 menit', '');
}

test('struktur: format manajer diperluas ke 13 kolom (Start, Downtime, Pelapor) dan 5 Discipline', () => {
  const ss = managerSpreadsheet();
  const gas = load(ss);
  const res = plain(gas.createIssueSheet({ sheetName: 'L7 list', projectName: 'Limo 7', projectCode: 'L7' }));
  assert.deepEqual(res, { sheet: 'L7 list', projectName: 'Limo 7', code: 'L7', createdRevision: false, dataRows: '9–35' });
  const sh = ss.getSheetByName('L7 list');
  assert.equal(ss.getSheets().at(-1), sh); // ditaruh paling akhir

  const row = (r, from, to) => Array.from({ length: to - from + 1 }, (_, i) => sh.cell(r, from + i).v);
  assert.deepEqual(row(8, 2, 14), ['No.序号', 'Machine', 'Issue Description \n问题描述', 'Root Cause\n原因分析',
    'Solution\n解决方案\n', 'Start Time\n开始时间', 'End Time\n解决时间', 'Downtime (min)\n停机时间(分钟)', 'Discipline\n范围',
    'Responsibility处理人', 'Reporter\n报告人', 'Date', 'Notes']);
  assert.deepEqual([1, 2, 3, 4, 5].map((r) => sh.cell(r, 1).v), ['R', 'R', 'Y', 'G', 'N/A']);
  assert.equal(sh.get('I1'), 'Status Overview');
  assert.equal(sh.get('B2'), ' NAME:');
  assert.equal(sh.get('B3'), 'PROJECT NAME ATPU');
  assert.equal(sh.get('B4'), 'Limo 7');
  assert.deepEqual([1, 2, 3, 4, 5].map((r) => row(r, 10, 11)), [
    ['Machine', '=COUNTIF(J9:J,"Machine")'],
    ['Operation', '=COUNTIF(J9:J,"Operation")'],
    ['PE', '=COUNTIF(J9:J,"PE")'],
    ['Product Item', '=COUNTIF(J9:J,"Product Item")'],
    ['Others', '=COUNTIF(J9:J,"Others")']
  ]);
  assert.equal(sh.get('D5'), 'Total tasks:');
  assert.equal(sh.get('F5'), '=SUMPRODUCT(--(LEN(C9:C&D9:D)>0))'); // hanya baris yang berisi
  assert.equal(sh.fmt('F5'), '0');
  assert.equal(sh.get('B6'), '="ASSEMBLY & UPFIT PALLET PRE-ACCEPTANCE CHECKLIST - REV "&MAX(Revision_History!B5:B30)');
  assert.deepEqual(sh.merges, ['B6:I6']);
  assert.deepEqual(Array.from({ length: 27 }, (_, i) => sh.cell(9 + i, 2).v),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].concat(new Array(13).fill(undefined)));

  assert.deepEqual(sh.props, { hiddenGridlines: true, tabColor: '#4F6228', frozenRows: 8 });
  assert.deepEqual(sh.colWidths, { 1: 19, 2: 64, 3: 113, 4: 179, 5: 165, 6: 165, 7: 80, 8: 80, 9: 80, 10: 99,
    11: 110, 12: 110, 13: 97, 14: 172 });
  assert.equal(sh.bg('B8'), '#00B050');
  assert.equal(sh.bg('N8'), '#00B050');
  assert.equal(sh.bg('B6'), '#7F7F7F');
  assert.deepEqual(['J1', 'J2', 'J3', 'J4', 'J5'].map((a) => [sh.bg(a), sh.styleOf(a).color]),
    [['#FF0000', '#FFFFFF'], ['#FFFF00', '#000000'], ['#FFC000', '#000000'], ['#92D050', '#FFFFFF'], ['#00B0F0', '#000000']]);
  assert.deepEqual(sh.styleOf('A1'), { font: 'Arial', size: 10, color: '#FFFFFF', h: 'center' });
  assert.deepEqual(sh.styleOf('D20'), { font: 'SimSun', size: 10, v: 'middle', h: 'left', wrap: true });
  assert.deepEqual(['G35', 'H35', 'I35', 'M35'].map((a) => sh.fmt(a)), ['h:mm', 'h:mm', '0', 'm"月"d"日"']);
  assert.ok(sh.borders.some(([a, s]) => a === 'B9:N35' && s.every((x) => x === true)));

  // Dropdown Discipline J9:J35 dari label Status Overview J1:J5; conditional format sisa template.
  assert.deepEqual(Array.from(gas.dropdownValues_(sh)), ['Machine', 'Operation', 'PE', 'Product Item', 'Others']);
  assert.equal(sh.getRange('J35').getDataValidation().allowInvalid, false);
  assert.equal(sh.getRange('J36').getDataValidation(), null);
  assert.deepEqual(Array.from(sh.cfRules, (r) => [r.text, r.bg, r.ranges[0]]), [
    ['N/A', '#00B0F0', 'J9:J35'], ['G', '#92D050', 'J9:J35'], ['Y', '#FFFF00', 'J9:J35'], ['R', '#FF0000', 'J9:J35']
  ]);
  assert.ok(gas.isIssueSheet_(sh));
  const L = plain(gas.layout_(sh));
  assert.deepEqual([L.START_TIME, L.END_TIME, L.DOWNTIME, L.DISCIPLINE, L.PIC, L.REPORTER, L.DATE, L.NOTES, L.missing],
    [7, 8, 9, 10, 11, 12, 13, 14, []]);
});

test('Revision_History dibuat bila belum ada, hanya header (riwayat manajer tidak disalin)', () => {
  const ss = new MockSpreadsheet('Baru', [new MockSheet('Sheet1', 1)], 0);
  const gas = load(ss);
  const res = plain(gas.createIssueSheet({ sheetName: 'E245 list' }));
  assert.equal(res.createdRevision, true);
  assert.equal(res.projectName, 'E245 list'); // B4 default = nama sheet
  assert.deepEqual(ss.getSheets().map((s) => s.name), ['Revision_History', 'Sheet1', 'E245 list']);
  const rev = ss.getSheetByName('Revision_History');
  assert.deepEqual([2, 3, 4, 5].map((c) => rev.cell(4, c).v), ['Revision No.', 'Date', 'Revised By', 'Revision Comments']);
  assert.equal(rev.get('B5'), undefined);
  assert.equal(rev.get('D5'), undefined);
  // Sheet kedua tidak membuat Revision_History lagi.
  assert.equal(gas.createIssueSheet({ sheetName: 'Lain' }).createdRevision, false);
});

test('kode proyek: laporan ②Nama proyek: L-7 otomatis masuk sheet baru, mulai baris 9 nomor 1', () => {
  const ss = managerSpreadsheet();
  const gas = load(ss);
  gas.createIssueSheet({ sheetName: 'L7 list', projectName: 'Limo 7', projectCode: 'l 7' });
  const init = plain(gas.getInitData());
  assert.deepEqual(init.projectSheets, [
    { project: 'L7', sheet: 'L7 list', ok: true },
    { project: 'E245', sheet: 'Geely E245', ok: true },
    { project: 'E22H', sheet: 'Geely E22H', ok: false },
    { project: 'DJ2518', sheet: 'Limo list (2)', ok: false }
  ]);
  assert.ok(init.sheets.includes('L7 list'));

  const text = l7Report('18:05', '18:23') + '\n\n' + l7Report('19:00', '19:10');
  const p = plain(gas.previewWeChat(text, 'LImo 7 list'));
  assert.deepEqual(p.records.map((r) => [r.sheet, r.include]), [['L7 list', true], ['L7 list', true]]);
  assert.deepEqual(p.sheets, [{ name: 'L7 list', nextRow: 9, error: '' }]);
  const res = plain(gas.importWeChat(text, 'LImo 7 list', p.records.map((r) => ({ id: r.id }))));
  assert.deepEqual(res.written.map((w) => [w.sheet, w.row, w.no]), [['L7 list', 9, 1], ['L7 list', 10, 2]]);
  const sh = ss.getSheetByName('L7 list');
  assert.equal(sh.get('C9'), 'L-7精加工\n(L-7 Finishing)');
  // Format baru: Start (G), End (H), Downtime (I) punya kolom sendiri; Notes (N) kosong karena tidak ada info lain.
  assert.deepEqual(['G9', 'H9', 'I9', 'J9', 'M9', 'N9'].map((a) => sh.get(a)),
    [(18 * 60 + 5) / 1440, (18 * 60 + 23) / 1440, 18, 'Machine', 46315, '']);
  assert.equal(sh.fmt('M9'), 'm"月"d"日"');
  assert.ok(sh.note('N9').startsWith('Asli (ID): Level: L1'));
});

test('rute tetap jalan setelah sheet di-rename; hilang setelah sheet dihapus', () => {
  const ss = managerSpreadsheet();
  const gas = load(ss);
  gas.createIssueSheet({ sheetName: 'L7 list', projectCode: 'L7' });
  ss.getSheetByName('L7 list').name = 'Limo 7 (Okt)';
  assert.equal(plain(gas.previewWeChat(l7Report('18:05'), 'LImo 7 list')).records[0].sheet, 'Limo 7 (Okt)');
  ss.deleteSheet(ss.getSheetByName('Limo 7 (Okt)'));
  assert.equal(plain(gas.previewWeChat(l7Report('18:05'), 'LImo 7 list')).records[0].sheet, 'LImo 7 list');
  // Kode bebas lagi, boleh dipakai sheet baru.
  assert.equal(gas.createIssueSheet({ sheetName: 'L7 baru', projectCode: 'L7' }).code, 'L7');
});

test('pengaman: nama kosong/sudah ada, kode sudah dipakai -> ditolak tanpa membuat apa pun', () => {
  const ss = managerSpreadsheet();
  const gas = load(ss);
  const before = ss.getSheets().length;
  assert.throws(() => gas.createIssueSheet({ sheetName: '  ' }), /Nama sheet wajib diisi/);
  assert.throws(() => gas.createIssueSheet({ sheetName: 'Geely E245' }), /sudah ada/);
  assert.throws(() => gas.createIssueSheet({ sheetName: 'X', projectCode: 'e-245' }), /Kode proyek E245 sudah dipakai sheet "Geely E245"/);
  gas.createIssueSheet({ sheetName: 'L7 list', projectCode: 'L7' });
  assert.throws(() => gas.createIssueSheet({ sheetName: 'L7 lagi', projectCode: 'L7' }), /Kode proyek L7 sudah dipakai sheet "L7 list"/);
  assert.equal(ss.getSheets().length, before + 1);
});

test('spreadsheet baru: sheet E245 dari menu menggantikan "Geely E245" yang tidak ada', () => {
  const ss = new MockSpreadsheet('Baru', [new MockSheet('Sheet1', 1)], 0);
  const gas = load(ss);
  gas.createIssueSheet({ sheetName: 'L7 list', projectCode: 'L7' });
  let out = gas.setup();
  assert.equal(out.split('\n')[0], '3 masalah ditemukan.');
  assert.match(out, /✗ Proyek E245 → "Geely E245" tidak ditemukan .*Buat sheet baru" dengan kode E245/);

  assert.equal(gas.createIssueSheet({ sheetName: 'E245 list', projectCode: 'E245' }).code, 'E245');
  gas.createIssueSheet({ sheetName: 'DJ2518 list', projectCode: 'DJ2518' });
  gas.createIssueSheet({ sheetName: 'E22H list', projectCode: 'E22H' });
  out = gas.setup();
  assert.equal(out.split('\n')[0], 'Setup OK. Reload spreadsheet, lalu pakai menu WeChat Import.');
  assert.match(out, /✓ Proyek L7 → "L7 list"/);
  assert.match(out, /✓ Proyek E245 → "E245 list"/);
  assert.match(out, /✓ Proyek E22H → "E22H list"/);
  assert.match(out, /✓ Proyek DJ2518 → "DJ2518 list"/);
  assert.match(out, /✓ "E245 list": baris berikutnya 9, dropdown J cocok/);
  const p = plain(gas.previewWeChat(SAMPLE, 'L7 list'));
  assert.ok(p.records.every((r) => r.sheet === 'E245 list'));
});
