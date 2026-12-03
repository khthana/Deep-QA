'use strict';

const { test, expect } = require('@playwright/test');

const { ACCOUNTS, IDS } = require('../support/accounts');
const { signIn } = require('../support/auth');
const { gate, isGet, isWrite } = require('../support/gate');
const { dismiss, panel } = require('../support/confirm-dialog');
const { chooseFile } = require('../support/import-panel');
const departments = require('../support/departments-screen');
const programs = require('../support/programs-screen');
const {
  ADD: ADD_ACCOUNT,
  CONFIRM_STATUS,
  openUsers,
  search,
  statusPath,
  statusSwitch,
  userRow,
} = require('../support/users-screen');

/**
 * #339 - what #337 left on the three screens it changed.
 *
 * 1. **Two refusals, neither read** (rows 1-3; the owner's answer ก of
 *    3 December 2569). A write is refused behind a form dialog, the dialog's
 *    save then succeeds, and the reload that follows is refused too. `load`'s
 *    `catch` wrote its own refusal over the write's, which nobody had read.
 *    Both are said now, in the one banner, the write's first; a second
 *    refused read replaces the read's half and adds nothing.
 * 2. **The held sentence on `Users.js`** (row 4). The effect that says a
 *    sentence `load` held while the add dialog was up keeps a refusal nobody
 *    has read (#337's rule), and no row came that way. The ticket asked
 *    whether a held sentence and a refusal could land inside one opening; the
 *    probe of 3 December 2569 found the way in: a removal refused behind its
 *    ยกเลิก, an import whose answer has a row outside the role filter - which
 *    hands its sentence to the reload - and the add dialog opened before that
 *    reload lands. `Departments.js` and `Programs.js` have no such effect:
 *    #341 took the hold out on 29 November 2569, a day after the ticket.
 *
 * Every write here is answered at the route (`gate`'s `refusal` and
 * `success`), so nothing reaches the database and nothing is put back.
 *
 * ## The settle point
 *
 * Each row waits for the dialog to go and for the reload's answer, then
 * `SETTLE_MS` (#152's constant), and reads the banner once - a count, not a
 * retrying matcher (#50): on the broken screen the right banner can be drawn
 * on the way to the wrong one.
 *
 * ## What this file does not say (#123)
 *
 * - The other six administration screens, whose `load` writes its refusal the
 *   same way: not measured, named in the sheet. 3 December 2569: measured
 *   and fixed by #350, with the seven card screens, in `350a`.
 * - Which order reads better, or whether the two belong on two lines - the
 *   owner's answer was *both*, and the order is the order they happened.
 */

const SETTLE_MS = 250;
const READ_REFUSED = 'ปฏิเสธการโหลดรายการเพื่อ #339';
const READ_AGAIN = 'ปฏิเสธการโหลดครั้งที่สองเพื่อ #339';
const OUTSIDE = 'บางแถวที่นำเข้าอยู่นอกรายการที่กรองอยู่';

async function bannerAfter(page, reload) {
  await reload;
  await expect(page.getByText('กำลังโหลด…')).toHaveCount(0);
  await page.waitForTimeout(SETTLE_MS);
  return page.getByRole('alert').allTextContents();
}

/** The read's refusal said beside the write's, the write's first. */
function bothSaid(alerts, refused) {
  expect(alerts, 'one banner').toHaveLength(1);
  expect(alerts[0], "the write's refusal and the read's, in that order").toBe(
    `${refused} ${READ_REFUSED}`,
  );
}

/**
 * A second read, refused, after the pair is on the banner: the read's half is
 * replaced and nothing is added (review of 3 December 2569). The search box is
 * the way in on all three screens - a read with nothing to say on success.
 */
async function aSecondReadRefused(page, { list, search }, refused) {
  const again = await gate(page, list, isGet, { refusal: READ_AGAIN });
  await page.getByRole('searchbox', { name: search, exact: true }).fill('ไม่มีคำนี้');
  again.open();
  const alerts = await bannerAfter(page, again.answered);
  expect(alerts, 'one banner, after the second refused read').toHaveLength(1);
  expect(alerts[0], "the write's refusal and the second read's, and nothing else").toBe(
    `${refused} ${READ_AGAIN}`,
  );
}

async function fillTheOpenDialog(page, { id, email, first }) {
  await page.getByLabel('รหัสผู้ใช้', { exact: true }).fill(id);
  await page.getByLabel('อีเมล', { exact: true }).fill(email);
  await page.getByLabel('ชื่อ (ไทย)', { exact: true }).fill(first);
  await page.getByLabel('นามสกุล (ไทย)', { exact: true }).fill('ผู้ทดสอบ');
  await page.getByRole('combobox', { name: 'ภาควิชา', exact: true }).selectOption('05');
  await page.locator('select:has(option:text-is("— เลือกบทบาท —"))').selectOption('TEACHER');
  const scopes = page.locator('select:has(option:text-is("— เลือกขอบเขต —"))');
  await expect(scopes.locator('option[value="05"]')).toHaveCount(1);
  await scopes.selectOption('05');
}

test('row 1: ข้อมูลภาควิชา - a removal refused behind the dialog, then the reload refused: both are said', async ({
  page,
}) => {
  const REFUSED = 'ปฏิเสธการลบเพื่อแถว 1 ของ #339';
  await signIn(page, ACCOUNTS.facultyAdmin);
  await departments.openDepartments(page);

  const removal = await departments.askToRemove(page, '05', { answer: { refusal: REFUSED } });
  await dismiss(page);
  await departments.openEditor(page, '05');
  removal.open();
  await removal.answered;
  const dialog = page.getByRole('dialog', { name: 'แก้ไขภาควิชา', exact: true });
  await expect(dialog.getByRole('button', { name: 'บันทึก', exact: true })).toBeEnabled();

  const saving = await gate(page, /^\/api\/departments\/05$/, isWrite, { success: {} });
  const reload = await gate(page, /^\/api\/departments$/, isGet, { refusal: READ_REFUSED });
  await dialog.getByRole('button', { name: 'บันทึก', exact: true }).click();
  saving.open();
  await saving.answered;
  reload.open();
  await expect(dialog).toHaveCount(0);

  bothSaid(await bannerAfter(page, reload.answered), REFUSED);
  await aSecondReadRefused(page, { list: /^\/api\/departments$/, search: 'ค้นหาภาควิชา' }, REFUSED);
});

test('row 2: ข้อมูลหลักสูตร - a removal refused behind the dialog, then the reload refused: both are said', async ({
  page,
}) => {
  const REFUSED = 'ปฏิเสธการลบเพื่อแถว 2 ของ #339';
  await signIn(page, ACCOUNTS.departmentAdmin05);
  await programs.openPrograms(page);

  await programs.programRow(page, '0501').getByRole('button', { name: 'ลบ' }).click();
  const removal = await gate(page, /^\/api\/programs\/0501$/, isWrite, { refusal: REFUSED });
  await panel(page).getByRole('button', { name: 'ลบหลักสูตร' }).click();
  await removal.sent;
  await dismiss(page);
  await programs.openEditor(page, '0501');
  removal.open();
  await removal.answered;
  const dialog = page.getByRole('dialog', { name: 'แก้ไขหลักสูตร', exact: true });
  await expect(dialog.getByRole('button', { name: 'บันทึก', exact: true })).toBeEnabled();

  const saving = await gate(page, /^\/api\/programs\/0501$/, isWrite, { success: {} });
  const reload = await gate(page, /^\/api\/programs$/, isGet, { refusal: READ_REFUSED });
  await dialog.getByRole('button', { name: 'บันทึก', exact: true }).click();
  saving.open();
  await saving.answered;
  reload.open();
  await expect(dialog).toHaveCount(0);

  bothSaid(await bannerAfter(page, reload.answered), REFUSED);
  await aSecondReadRefused(page, { list: /^\/api\/programs$/, search: 'ค้นหาหลักสูตร' }, REFUSED);
});

test('row 3: ข้อมูลผู้ใช้งาน - a switch refused behind the add dialog, then the reload refused: both are said', async ({
  page,
}) => {
  const REFUSED = 'ปฏิเสธการเปลี่ยนสถานะเพื่อแถว 3 ของ #339';
  await signIn(page, ACCOUNTS.systemAdmin);
  await openUsers(page);
  await search(page, 'teacher');
  await expect(userRow(page, ACCOUNTS.teacherTwo), 'the row the switch is pressed on').toHaveCount(1);

  const write = await gate(page, new RegExp(`^${statusPath(IDS.teacherTwo)}$`), isWrite, {
    refusal: REFUSED,
  });
  await statusSwitch(page, ACCOUNTS.teacherTwo).click();
  await panel(page).getByRole('button', { name: CONFIRM_STATUS, exact: true }).click();
  await write.sent;
  await page.keyboard.press('Escape');
  await panel(page).waitFor({ state: 'detached' });

  await page.getByRole('button', { name: ADD_ACCOUNT, exact: true }).click();
  const dialog = page.getByRole('dialog', { name: ADD_ACCOUNT, exact: true });
  await expect(dialog).toBeVisible();
  write.open();
  await write.answered;
  await expect(dialog.getByRole('button', { name: 'บันทึก', exact: true })).toBeEnabled();
  await fillTheOpenDialog(page, { id: 'z339c', email: 'z339c@kmitl.ac.th', first: 'สามสามเก้า' });

  const saving = await gate(page, /^\/api\/users$/, isWrite, { success: {} });
  const reload = await gate(page, /^\/api\/users$/, isGet, { refusal: READ_REFUSED });
  await dialog.getByRole('button', { name: 'บันทึก', exact: true }).click();
  saving.open();
  await saving.answered;
  reload.open();
  await expect(dialog).toHaveCount(0);

  bothSaid(await bannerAfter(page, reload.answered), REFUSED);
  await aSecondReadRefused(page, { list: /^\/api\/users$/, search: 'ค้นหาชื่อ อีเมล หรือรหัสผู้ใช้' }, REFUSED);
});

test('row 4: ข้อมูลผู้ใช้งาน - a held import sentence does not go over a removal refused in the same opening', async ({
  page,
}) => {
  const REFUSED = 'ปฏิเสธการลบเพื่อแถว 4 ของ #339';
  await signIn(page, ACCOUNTS.systemAdmin);
  await openUsers(page);
  // A role filter, so an imported row of another role is outside it and the
  // import hands its sentence to the reload (#252).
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

  // An import answered at the route with a row outside the filter; its reload held.
  const imported = await gate(page, /^\/api\/users\/import$/, isWrite, {
    success: { created: 1, users: [{ user_id: 'z339d', status: 'active', roles: [{ role_id: 'EXT_ASSESSOR' }] }] },
  });
  const reload = await gate(page, /^\/api\/users$/, isGet);
  imported.open();
  await chooseFile(page, { text: 'a,b\n1,2\n', name: 'z339d.csv' });
  await imported.answered;
  await reload.sent;

  // The add dialog, opened before the reload lands; the removal refused under
  // it, then the reload, which holds the import's sentence for the dialog.
  await page.getByRole('button', { name: ADD_ACCOUNT, exact: true }).click();
  const dialog = page.getByRole('dialog', { name: ADD_ACCOUNT, exact: true });
  await expect(dialog).toBeVisible();
  removal.open();
  await removal.answered;
  reload.open();
  await reload.answered;
  await page.waitForTimeout(SETTLE_MS);

  await dialog.getByRole('button', { name: 'ยกเลิก', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.waitForTimeout(SETTLE_MS);
  expect(
    {
      refusal: await page.getByText(REFUSED).count(),
      outside: await page.getByText(OUTSIDE).count(),
    },
    'the refusal, and not the held sentence over it',
  ).toEqual({ refusal: 1, outside: 0 });
});
