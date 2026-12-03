'use strict';

const { test, expect } = require('@playwright/test');
const { ACCOUNTS } = require('../support/accounts');
const { signIn } = require('../support/auth');
const { gate, isGet, isWrite } = require('../support/gate');
const { panel } = require('../support/confirm-dialog');
const { chooseFile } = require('../support/import-panel');
const { ADD: ADD_ACCOUNT, openUsers } = require('../support/users-screen');

/**
 * #352 - whether the effect that says a held sentence should drop the read's
 * half of #339's pair, as `load` does since #350. `Users.js` says a sentence
 * `load` held while the add dialog was up when the dialog goes, through
 * `shown?.error && !shown.read ? shown : held.said`.
 *
 * **It should not, and this row is why.** A pair standing when that effect
 * runs was formed under the dialog - the add button clears the banner - and
 * its read's half is always newer than the held read. Measured on
 * 3 December 2569:
 * - the read refused **before** the held read lands: its own `finally` clears
 *   the sentence that was waiting (#205), so nothing is held and the effect
 *   says nothing - this file's first version, which then reads as a reload
 *   with no sentence, #350's open question and not this ticket;
 * - the pair formed **before** the dialog opened, behind the import's cover:
 *   the add button clears it (this file's second version);
 * - the read refused **after** the held read lands, which is row 1: that
 *   refusal is owed, and the ticket's line would drop it. So the pair stays
 *   whole, and the ticket's proposal made to run is its mutant (#48).
 *
 * **And the review that day found the order the three missed** (row 2): a
 * second read of the same key landing under the dialog after the refusal.
 * `load`'s held branch only re-held the sentence, so the half it should have
 * ended was still on the banner when the dialog went. The fix is in `load` -
 * every landing under the cover drops the half, as the landing outside it
 * does since #350 - and the effect keeps no line, row 1 being why. Two
 * imports give the two reads: each hands its sentence to a reload of page
 * one, and the second re-keys the same read.
 *
 * `Offerings.js`' copy carries the same two lines with no row: the panel's
 * `load` holds and clears the same way.
 *
 * Every write is answered at the route, so nothing reaches the database.
 */

const SETTLE_MS = 250;
const REFUSED = 'ปฏิเสธการลบเพื่อแถว 1 ของ #352';
const READ_REFUSED = 'ปฏิเสธการค้นหาเพื่อแถว 1 ของ #352';
const OUTSIDE = 'บางแถวที่นำเข้าอยู่นอกรายการที่กรองอยู่';
const LIST = /^\/api\/users$/;
const IMPORT = /^\/api\/users\/import$/;

test("row 1: ข้อมูลผู้ใช้งาน - a read refused after the held read keeps its half of the pair", async ({
  page,
}) => {
  await signIn(page, ACCOUNTS.systemAdmin);
  await openUsers(page);
  // A role filter, so an imported row of another role is outside it (#252).
  const filtered = page.waitForResponse(
    answer =>
      new URL(answer.url()).pathname === '/api/users' &&
      new URL(answer.url()).searchParams.get('role') === 'TEACHER',
  );
  await page.locator('select').filter({ hasText: 'ทุกบทบาท' }).selectOption('TEACHER');
  await filtered;
  await expect(page.getByText('กำลังโหลด…')).toHaveCount(0);

  // A removal, refused at the route, and ยกเลิก while it is out.
  const removal = await gate(page, /^\/api\/users\/[^/]+$/, r => r.method() === 'DELETE', {
    refusal: REFUSED,
  });
  await page.getByRole('button', { name: /^ลบ / }).and(page.locator(':enabled')).first().click();
  await panel(page).getByRole('button', { name: 'ลบผู้ใช้งาน', exact: true }).click();
  await removal.sent;
  await panel(page).getByRole('button', { name: 'ยกเลิก' }).click();
  await expect(panel(page)).toHaveCount(0);

  // A search, its read held and later refused.
  const searched = await gate(page, LIST, isGet, { refusal: READ_REFUSED });
  await page
    .getByRole('searchbox', { name: 'ค้นหาชื่อ อีเมล หรือรหัสผู้ใช้', exact: true })
    .fill('ไม่มีคำนี้ 352');
  await searched.sent;

  // An import answered with a row outside the filter; its reload held.
  const imported = await gate(page, IMPORT, isWrite, {
    success: { created: 1, users: [{ user_id: 'z352a', status: 'active', roles: [{ role_id: 'EXT_ASSESSOR' }] }] },
  });
  const reload = await gate(page, LIST, isGet);
  imported.open();
  await chooseFile(page, { text: 'a,b\n1,2\n', name: 'z352a.csv' });
  await imported.answered;
  await reload.sent;

  // The add dialog; under it the removal refused, the reload landing - which
  // holds the import's sentence - and only then the search's read refused.
  await page.getByRole('button', { name: ADD_ACCOUNT, exact: true }).click();
  const dialog = page.getByRole('dialog', { name: ADD_ACCOUNT, exact: true });
  await expect(dialog).toBeVisible();
  removal.open();
  await removal.answered;
  reload.open();
  await reload.answered;
  searched.open();
  await searched.answered;
  await page.waitForTimeout(SETTLE_MS);

  await dialog.getByRole('button', { name: 'ยกเลิก', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.waitForTimeout(SETTLE_MS);
  expect(
    {
      alerts: await page.getByRole('alert').allTextContents(),
      outside: await page.getByText(OUTSIDE).count(),
    },
    'the pair whole: the search was refused after the held read landed',
  ).toEqual({ alerts: [`${REFUSED} ${READ_REFUSED}`], outside: 0 });
});

test("row 2: ข้อมูลผู้ใช้งาน - a read landing under the dialog after the refusal ends the read's half", async ({
  page,
}) => {
  await signIn(page, ACCOUNTS.systemAdmin);
  await openUsers(page);
  const filtered = page.waitForResponse(
    answer =>
      new URL(answer.url()).pathname === '/api/users' &&
      new URL(answer.url()).searchParams.get('role') === 'TEACHER',
  );
  await page.locator('select').filter({ hasText: 'ทุกบทบาท' }).selectOption('TEACHER');
  await filtered;
  await expect(page.getByText('กำลังโหลด…')).toHaveCount(0);

  const removal = await gate(page, /^\/api\/users\/[^/]+$/, r => r.method() === 'DELETE', {
    refusal: REFUSED,
  });
  await page.getByRole('button', { name: /^ลบ / }).and(page.locator(':enabled')).first().click();
  await panel(page).getByRole('button', { name: 'ลบผู้ใช้งาน', exact: true }).click();
  await removal.sent;
  await panel(page).getByRole('button', { name: 'ยกเลิก' }).click();
  await expect(panel(page)).toHaveCount(0);

  const searched = await gate(page, LIST, isGet, { refusal: READ_REFUSED });
  await page
    .getByRole('searchbox', { name: 'ค้นหาชื่อ อีเมล หรือรหัสผู้ใช้', exact: true })
    .fill('ไม่มีคำนี้ 352');
  await searched.sent;

  // Two imports, each with a row outside the filter, each reload held.
  const reloads = [];
  for (const id of ['z352b', 'z352c']) {
    const imported = await gate(page, IMPORT, isWrite, {
      success: { created: 1, users: [{ user_id: id, status: 'active', roles: [{ role_id: 'EXT_ASSESSOR' }] }] },
    });
    const reload = await gate(page, LIST, isGet);
    imported.open();
    await chooseFile(page, { text: 'a,b\n1,2\n', name: `${id}.csv` });
    await imported.answered;
    await reload.sent;
    reloads.push(reload);
  }

  // Under the dialog: the removal refused, the first reload landing (held),
  // the search refused - the pair - and then the second reload landing.
  await page.getByRole('button', { name: ADD_ACCOUNT, exact: true }).click();
  const dialog = page.getByRole('dialog', { name: ADD_ACCOUNT, exact: true });
  await expect(dialog).toBeVisible();
  removal.open();
  await removal.answered;
  reloads[0].open();
  await reloads[0].answered;
  searched.open();
  await searched.answered;
  reloads[1].open();
  await reloads[1].answered;
  await page.waitForTimeout(SETTLE_MS);

  await dialog.getByRole('button', { name: 'ยกเลิก', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.waitForTimeout(SETTLE_MS);
  expect(
    {
      alerts: await page.getByRole('alert').allTextContents(),
      outside: await page.getByText(OUTSIDE).count(),
    },
    "the write's refusal alone: a read landed after the search was refused",
  ).toEqual({ alerts: [REFUSED], outside: 0 });
});
