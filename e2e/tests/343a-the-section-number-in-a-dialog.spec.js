'use strict';

const { test, expect } = require('@playwright/test');

const { ACCOUNTS } = require('../support/accounts');
const { signIn } = require('../support/auth');
const { gate } = require('../support/gate');
const { dismiss } = require('../support/confirm-dialog');
const { openOfferings, openSections, sectionCard } = require('../support/offerings-screen');

/**
 * #343 - the section-number edit on การเปิดรายวิชาในภาคการศึกษา's sections panel
 * is a dialog over the panel (`docs/ui-consistency.md` rule 8, the owner's
 * answer on #335 of 1 December 2569), in #319's shape after #336 and #337:
 * `FormDialog.js` drawn by `components/offerings/SectionsPanel.js`, the page's
 * banner behind the cover through `onDialog`, Escape inert only while this
 * opening's own save is out, and a refusal that landed behind the cover not
 * cleared by the press nor written over by the save's sentence.
 *
 * `FormDialog.js`' own behaviours are `mutation/319-...`'s. What this file adds
 * is that this panel's way in reaches them (#191), and rows for the lines the
 * panel and `Offerings.js` hold their own copy of (#83) - the guards
 * `docs/acceptance/343-section-number-dialog.md` §สิ่งที่ยังค้าง listed as
 * having no row and no mutant on 2 December 2569.
 *
 * ## What each row is for
 *
 * 1. the pencil opens a dialog over a panel whose cards are still drawn, and
 *    Escape puts it away and hands the focus back to that pencil;
 * 2. Escape does nothing while the save is out, the refusal is drawn inside
 *    the dialog, once, the page's banner says nothing, and Escape works again
 *    once it has answered;
 * 3. ยกเลิก while the save is out, then the other section's pencil: that
 *    dialog's field is not locked and Escape puts it away (#336);
 * 4. a removal refused behind the dialog outlives the dialog's successful save
 *    - the finding the review of #343 fixed with #337's updater: the press
 *    does not clear it and the sentence does not write over it.
 *
 * ## What this file does not say (#123)
 *
 * - **Whether the dialog looks right.** The walked row of the sheet.
 * - **A refusal after the dialog has gone** - on the page, which is
 *   `#325`'s `refuse` on the same page; not a claim here.
 *
 * Every write is answered at the route, so nothing is written and the file
 * needs no teardown. The seed opens `01076105` this term with two sections
 * (`23a`'s `SEEDED`), which rows 3 and 4 need and assert.
 */

const SEEDED = '01076105';
const dialog = page => page.getByRole('dialog', { name: /^แก้ไขเลขกลุ่มเรียน / });
const pencil = (page, number) =>
  sectionCard(page, number).getByRole('button', { name: 'แก้ไขเลขกลุ่มเรียน', exact: true });
const field = page => dialog(page).getByLabel('เลขกลุ่มเรียน', { exact: true });
const submit = page => dialog(page).getByRole('button', { name: 'บันทึก', exact: true });
const cancel = page => dialog(page).getByRole('button', { name: 'ยกเลิก', exact: true });

const SECTION = /^\/api\/offerings\/\d+\/sections\/\d+$/;
const method = verb => request => request.method() === verb;

let numbers;

test.beforeEach(async ({ page }) => {
  await signIn(page, ACCOUNTS.committee0501);
  await openOfferings(page);
  await openSections(page, SEEDED);
  numbers = await page
    .getByRole('listitem', { name: /^กลุ่มเรียน / })
    .evaluateAll(items => items.map(item => item.getAttribute('aria-label').replace('กลุ่มเรียน ', '')));
  // The precondition, asserted where it is used (#51).
  expect(numbers.length, `sections of ${SEEDED} this term`).toBeGreaterThanOrEqual(2);
});

test('row 1: the pencil opens a dialog over the panel, and Escape hands the focus back', async ({
  page,
}) => {
  await pencil(page, numbers[0]).click();
  await expect(dialog(page)).toHaveAttribute('aria-modal', 'true');
  await expect(field(page)).toHaveValue(numbers[0]);
  await expect(sectionCard(page, numbers[1])).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(pencil(page, numbers[0]), 'the focus is back on the pencil').toBeFocused();
});

test('row 2: Escape does nothing while the save is out, and the refusal is drawn in the dialog once', async ({
  page,
}) => {
  const REFUSED = 'ปฏิเสธเพื่อแถว 2 ของ #343';
  await pencil(page, numbers[0]).click();
  await field(page).fill(`${numbers[0]}9`);

  const write = await gate(page, SECTION, method('PUT'), { refusal: REFUSED });
  await submit(page).click();
  await write.sent;

  await page.keyboard.press('Escape');
  await expect(dialog(page), 'Escape while the save is out').toHaveCount(1);

  write.open();
  await write.answered;
  await expect(dialog(page).getByRole('alert')).toHaveText(REFUSED);
  expect(await page.getByRole('alert').count(), 'alerts on the page').toBe(1);

  // The refusal is drawn from inside the call and `savingOf` is put down in
  // its `finally`, a turn later: a single press can land between the two and
  // be ignored correctly. Red once in the full suite of 2 December 2569, so
  // the press is retried rather than timed (#132, #52).
  await expect(async () => {
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0, { timeout: 500 });
  }, 'Escape once it has answered').toPass({ timeout: 10000 });
  expect(await page.getByText(REFUSED).count(), 'the refusal on the page once the dialog has gone').toBe(0);
});

test("row 3: the other section's dialog is not locked by a save left behind ยกเลิก", async ({ page }) => {
  await pencil(page, numbers[0]).click();
  await field(page).fill(`${numbers[0]}9`);

  const write = await gate(page, SECTION, method('PUT'), { refusal: 'ปฏิเสธเพื่อแถว 3 ของ #343' });
  await submit(page).click();
  await write.sent;
  await cancel(page).click();
  await expect(dialog(page)).toHaveCount(0);

  await pencil(page, numbers[1]).click();
  // The field first: Escape's mutant leaves it free and dies at the line
  // below, the field's dies here (#88).
  await expect(field(page), "this opening's field while another's save is out").toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(dialog(page), 'Escape in a dialog whose own save is not out').toHaveCount(0);

  write.open();
  await write.answered;
});

test('row 4: a removal refused behind the dialog outlives its save', async ({ page }) => {
  // The review of #343's way in: the confirmation's ยกเลิก is live while the
  // DELETE is out and the pencil is not disabled, so the refusal lands in the
  // banner the dialog's cover hides.
  const REFUSED = 'ปฏิเสธการลบเพื่อแถว 4 ของ #343';
  await sectionCard(page, numbers[1]).getByRole('button', { name: 'ลบกลุ่มเรียน', exact: true }).click();
  const removal = await gate(page, SECTION, method('DELETE'), { refusal: REFUSED });
  await page.getByRole('button', { name: 'ลบกลุ่มเรียน', exact: true }).last().click();
  await removal.sent;
  await dismiss(page);

  await pencil(page, numbers[0]).click();
  await expect(dialog(page)).toHaveCount(1);
  removal.open();
  await removal.answered;
  await expect(submit(page)).toBeEnabled();

  const saving = await gate(page, SECTION, method('PUT'), { success: {} });
  await field(page).fill(`${numbers[0]}9`);
  await submit(page).click();
  saving.open();
  await saving.answered;
  await expect(dialog(page)).toHaveCount(0);

  await expect(page.getByRole('alert')).toHaveText([new RegExp(REFUSED)]);
  expect(
    await page.getByText(/แก้ไขเลขกลุ่มเรียนเป็น .* เรียบร้อยแล้ว/).count(),
    "the save's sentence over it",
  ).toBe(0);
});
