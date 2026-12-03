'use strict';

const { test, expect } = require('@playwright/test');

const { ACCOUNTS } = require('../support/accounts');
const { signIn } = require('../support/auth');
const { gate } = require('../support/gate');
const { dismiss } = require('../support/confirm-dialog');
const {
  openOfferings,
  openSections,
  sectionCard,
  openCopy,
  closeCopy,
  copyDialog,
  copySource,
} = require('../support/offerings-screen');

/**
 * #353 - on การเปิดรายวิชาในภาคการศึกษา the read of a programme's terms
 * (`listTerms`) said its refusal through `report`, unmarked, so the section-
 * number dialog's `keep` (#343, #351) kept it past a save as if it were a
 * write's. The owner's two answers of 3 December 2569:
 *
 * - **ก, it counts** as a read's refusal under #348's answer ก, so a write
 *   ends it (rows 1 and 4);
 * - **ข, a list read that lands does not end it** (row 3) - asked after the
 *   review found that marking it `read` let the clock choose: after a copy the
 *   terms read and the list read are out together, and a list read landing
 *   after the refusal said the copy's sentence over it, while one landing
 *   before was written over. No list read reads the terms again.
 *
 * And said beside a write's refusal nobody has read rather than over it,
 * `load`'s `catch`'s shape (#339) - row 2 sees both when the dialog goes
 * unsaved, row 4 the write's alone after the save.
 *
 * The way in, read from the code by #351's review: a copy that opened
 * something bumps `termsAsked`, and the terms are read again; `runCopy` does
 * not wait for that read and `termsRead` stays true while it is out, so the
 * copy's popup closes on its own read, the rows are drawn, the panel opens,
 * its rename dialog opens - which clears the banner - and only then is the
 * terms read refused, behind the cover.
 *
 * ## What this file does not say (#123)
 *
 * - The refusal of the programmes read (`listReachablePrograms`), which says
 *   its refusal through `report` too but runs once, as the screen opens,
 *   before there is a row to open the panel from.
 * - A list read refused while the terms read's refusal is on the banner,
 *   which replaces it (`load`'s `catch`, #353's comment there) - no row.
 *
 * The copy and the section writes are answered at the route, so nothing is
 * written and the file needs no teardown. The seed opens `01076105` this term
 * with two sections, and a term before it to copy from, which the rows assert.
 */

const SEEDED = '01076105';
const TERMS_REFUSED = 'ปฏิเสธการอ่านภาคการศึกษาเพื่อ #353';
const COPY = /^\/api\/offerings\/copy$/;
const TERMS = /^\/api\/offerings\/terms$/;
const LIST = /^\/api\/offerings$/;
const SECTION = /^\/api\/offerings\/\d+\/sections\/\d+$/;
const method = verb => request => request.method() === verb;
const dialog = page => page.getByRole('dialog', { name: /^แก้ไขเลขกลุ่มเรียน / });
const COPIED = /^คัดลอกเรียบร้อยแล้ว/;

/**
 * Signs in and copies at the route, the terms read that copy asks for held -
 * for the row to refuse when it chooses. `holdList` holds the copy's list
 * read too and leaves the popup open; otherwise the popup is closed.
 */
async function copiedWithTheTermsReadHeld(page, { holdList = false } = {}) {
  await signIn(page, ACCOUNTS.committee0501);
  await openOfferings(page);

  const copied = await gate(page, COPY, method('POST'), {
    success: {
      created: ['00353001'],
      sections: 1,
      skipped_existing: [],
      skipped_unplaced: [],
      skipped_closed: [],
      dropped_teachers: [],
    },
  });
  const terms = await gate(page, TERMS, method('GET'), { refusal: TERMS_REFUSED });
  const list = holdList ? await gate(page, LIST, method('GET')) : null;
  await openCopy(page);
  const sources = await copySource(page).locator('option').evaluateAll(options =>
    options.map(option => option.value).filter(Boolean),
  );
  // The precondition, asserted where it is used (#51).
  expect(sources.length, 'a term before this one to copy from').toBeGreaterThanOrEqual(1);
  await copySource(page).selectOption(sources[0]);
  copied.open();
  await copyDialog(page).getByRole('button', { name: 'คัดลอก', exact: true }).click();
  await copied.answered;
  await terms.sent;
  if (list) await list.sent;
  else await closeCopy(page);
  return { terms, list };
}

/** The panel of the seeded Offering, and its sections' numbers. */
async function sectionsOf(page, least) {
  await openSections(page, SEEDED);
  const numbers = await page
    .getByRole('listitem', { name: /^กลุ่มเรียน / })
    .evaluateAll(items => items.map(item => item.getAttribute('aria-label').replace('กลุ่มเรียน ', '')));
  expect(numbers.length, `sections of ${SEEDED} this term`).toBeGreaterThanOrEqual(least);
  return numbers;
}

/** The rename dialog on a section. */
async function openRename(page, number) {
  await sectionCard(page, number)
    .getByRole('button', { name: 'แก้ไขเลขกลุ่มเรียน', exact: true })
    .click();
  await expect(dialog(page)).toHaveCount(1);
}

/** Saves a new number at the route, and waits for the dialog to go. */
async function saveRename(page, number) {
  const submit = dialog(page).getByRole('button', { name: 'บันทึก', exact: true });
  await expect(submit).toBeEnabled();
  const saving = await gate(page, SECTION, method('PUT'), { success: {} });
  await dialog(page).getByLabel('เลขกลุ่มเรียน', { exact: true }).fill(`${number}9`);
  await submit.click();
  saving.open();
  await saving.answered;
  await expect(dialog(page)).toHaveCount(0);
}

/**
 * A section's removal refused behind the rename dialog (`343a` row 4's way
 * in: the removal's ยกเลิก is live while it is out), and then the terms read
 * refused behind it.
 */
async function bothRefusedBehindTheDialog(page, removalRefused) {
  const { terms } = await copiedWithTheTermsReadHeld(page);
  const numbers = await sectionsOf(page, 2);
  await sectionCard(page, numbers[1]).getByRole('button', { name: 'ลบกลุ่มเรียน', exact: true }).click();
  const removal = await gate(page, SECTION, method('DELETE'), { refusal: removalRefused });
  await page.getByRole('button', { name: 'ลบกลุ่มเรียน', exact: true }).last().click();
  await removal.sent;
  await dismiss(page);

  await openRename(page, numbers[0]);
  removal.open();
  await removal.answered;
  terms.open();
  await terms.answered;
  return numbers;
}

test("row 1: the terms read refused under the rename dialog does not outlive the dialog's save", async ({
  page,
}) => {
  const { terms } = await copiedWithTheTermsReadHeld(page);
  const numbers = await sectionsOf(page, 1);
  await openRename(page, numbers[0]);
  terms.open();
  await terms.answered;
  await saveRename(page, numbers[0]);

  // A success is drawn as `status` and a refusal as `alert` (`Notice.js`).
  await expect(page.getByRole('status')).toHaveText([/แก้ไขเลขกลุ่มเรียนเป็น .* เรียบร้อยแล้ว/]);
  expect(await page.getByText(TERMS_REFUSED).count(), "the terms read's refusal").toBe(0);
});

test('row 2: a removal refused behind the dialog, then the terms read refused: both are said', async ({
  page,
}) => {
  const REMOVAL_REFUSED = 'ปฏิเสธการลบเพื่อแถว 2 ของ #353';
  await bothRefusedBehindTheDialog(page, REMOVAL_REFUSED);
  await dialog(page).getByRole('button', { name: 'ยกเลิก', exact: true }).click();
  await expect(dialog(page)).toHaveCount(0);

  // The banner comes back a render after the dialog goes (`onDialog`), so the
  // count is waited for before it is read - a single read here was red under
  // three mutants that do not touch this row, on 3 December 2569 (#49).
  await expect(page.getByRole('alert'), 'one banner').toHaveCount(1);
  const alerts = await page.getByRole('alert').allTextContents();
  expect(alerts[0].endsWith(` ${TERMS_REFUSED}`), `the terms read's refusal last, in: ${alerts[0]}`).toBe(true);
  expect(alerts[0].includes(REMOVAL_REFUSED), `the removal's refusal first, in: ${alerts[0]}`).toBe(true);
});

test("row 3: the copy's list read landing after the terms read is refused does not end the refusal", async ({
  page,
}) => {
  const { terms, list } = await copiedWithTheTermsReadHeld(page, { holdList: true });
  terms.open();
  await terms.answered;
  list.open();
  await list.answered;
  await closeCopy(page);
  await expect(page.getByText('กำลังโหลด…')).toHaveCount(0);

  expect(
    {
      alerts: await page.getByRole('alert').allTextContents(),
      copied: await page.getByText(COPIED).count(),
    },
    "the terms read's refusal, and not the copy's sentence over it",
  ).toEqual({ alerts: [TERMS_REFUSED], copied: 0 });
});

test("row 4: the dialog's save ends the terms read's half and keeps the removal's", async ({ page }) => {
  const REMOVAL_REFUSED = 'ปฏิเสธการลบเพื่อแถว 4 ของ #353';
  const numbers = await bothRefusedBehindTheDialog(page, REMOVAL_REFUSED);
  await saveRename(page, numbers[0]);

  // The banner comes back a render after the dialog goes (`onDialog`), so the
  // count is waited for before it is read - a single read here was red under
  // three mutants that do not touch this row, on 3 December 2569 (#49).
  await expect(page.getByRole('alert'), 'one banner').toHaveCount(1);
  const alerts = await page.getByRole('alert').allTextContents();
  expect(alerts[0].includes(REMOVAL_REFUSED), `the removal's refusal, in: ${alerts[0]}`).toBe(true);
  expect(alerts[0].includes(TERMS_REFUSED), `the terms read's refusal, in: ${alerts[0]}`).toBe(false);
  expect(await page.getByText(/แก้ไขเลขกลุ่มเรียนเป็น .* เรียบร้อยแล้ว/).count(), "the save's sentence over it").toBe(0);
});
