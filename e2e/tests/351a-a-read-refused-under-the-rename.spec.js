'use strict';

const { test, expect } = require('@playwright/test');

const { ACCOUNTS } = require('../support/accounts');
const { signIn } = require('../support/auth');
const { gate } = require('../support/gate');
const { openOfferings, offeringRow, sectionCard } = require('../support/offerings-screen');

/**
 * #351 - on การเปิดรายวิชาในภาคการศึกษา the section-number dialog's save kept
 * every refusal on the banner (`keep`, #343), a list read's refusal included,
 * where the card screens drop a read's (`shown?.error && !shown.read`, #348).
 *
 * The way in, found by the review of 3 December 2569 after a first reading
 * had dated it unreachable: `openSections`' `catch` reads the list again
 * whether or not its own press is still the one the screen is on, and the
 * row's กลุ่มเรียนและผู้สอน carries no `disabled`. So a panel read held, the
 * same button pressed again and its panel opened meanwhile, its rename dialog
 * opened, and then the first press's refusal starts a list read under the
 * cover - which, refused, writes `read: true` on the banner the dialog hides.
 * The same row twice, because `asked` compares presses and not rows (#139)
 * and the seed opens one Offering this term for this account.
 *
 * ## What this file does not say (#123)
 *
 * - **A refusal of the terms read** (`listTerms`, through `report`) under the
 *   dialog - unmarked, so `keep` keeps it in either shape; the question of
 *   what counts as a read's refusal is #348's and not this line's.
 *
 * Every write is answered at the route, so nothing is written and the file
 * needs no teardown. The seed opens `01076105` this term with two sections
 * (`23a`'s `SEEDED`), which the row asserts.
 */

const SEEDED = '01076105';
const OPENS = 'กลุ่มเรียนและผู้สอน';
const DETAIL = /^\/api\/offerings\/\d+$/;
const LIST = /^\/api\/offerings$/;
const SECTION = /^\/api\/offerings\/\d+\/sections\/\d+$/;
const method = verb => request => request.method() === verb;

const dialog = page => page.getByRole('dialog', { name: /^แก้ไขเลขกลุ่มเรียน / });

test("row 1: a list read refused under the rename dialog does not outlive the dialog's save", async ({
  page,
}) => {
  const PANEL_REFUSED = 'ปฏิเสธการอ่านแผงเพื่อแถว 1 ของ #351';
  const LIST_REFUSED = 'ปฏิเสธการอ่านรายการเพื่อแถว 1 ของ #351';
  await signIn(page, ACCOUNTS.committee0501);
  await openOfferings(page);

  const opens = offeringRow(page, SEEDED).getByRole('button', { name: OPENS });

  // The first press's panel read, held and later refused.
  const panel = await gate(page, DETAIL, method('GET'), { refusal: PANEL_REFUSED });
  await opens.click();
  await panel.sent;

  // The second press's panel opens meanwhile - its read passes the gate,
  // which holds one.
  await opens.click();
  await expect(page.getByRole('button', { name: 'กลับไปหน้ารายการ' })).toBeVisible();
  const numbers = await page
    .getByRole('listitem', { name: /^กลุ่มเรียน / })
    .evaluateAll(items => items.map(item => item.getAttribute('aria-label').replace('กลุ่มเรียน ', '')));
  expect(numbers.length, `sections of ${SEEDED} this term`).toBeGreaterThanOrEqual(1);

  await sectionCard(page, numbers[0])
    .getByRole('button', { name: 'แก้ไขเลขกลุ่มเรียน', exact: true })
    .click();
  await expect(dialog(page)).toHaveCount(1);

  // The first press's refusal lands under the dialog and reads the list, which is refused.
  const list = await gate(page, LIST, method('GET'), { refusal: LIST_REFUSED });
  panel.open();
  await panel.answered;
  await list.sent;
  list.open();
  await list.answered;

  const submit = dialog(page).getByRole('button', { name: 'บันทึก', exact: true });
  await expect(submit).toBeEnabled();
  const saving = await gate(page, SECTION, method('PUT'), { success: {} });
  await dialog(page).getByLabel('เลขกลุ่มเรียน', { exact: true }).fill(`${numbers[0]}9`);
  await submit.click();
  saving.open();
  await saving.answered;
  await expect(dialog(page)).toHaveCount(0);

  // A success is drawn as `status` and a refusal as `alert` (`Notice.js`).
  await expect(page.getByRole('status')).toHaveText([/แก้ไขเลขกลุ่มเรียนเป็น .* เรียบร้อยแล้ว/]);
  expect(await page.getByText(LIST_REFUSED).count(), "the list read's refusal").toBe(0);
});
