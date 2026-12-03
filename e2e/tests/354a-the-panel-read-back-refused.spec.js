'use strict';

const { test, expect } = require('@playwright/test');

const { ACCOUNTS } = require('../support/accounts');
const { signIn } = require('../support/auth');
const { gate } = require('../support/gate');
const {
  openOfferings,
  offeringRow,
  openSections,
  sectionCard,
  openForm,
  subjectPicker,
  oneOfferableSubjectCode,
} = require('../support/offerings-screen');

/**
 * #354 - on การเปิดรายวิชาในภาคการศึกษา a section write refused is followed
 * by a read of the panel, and that read's refusal was said through
 * `reportAbout` or `report`, over the write's: the person was told the panel
 * could not be read and not that their write did not go through (#339's
 * mistake). And unmarked, so the rename dialog's `keep` kept it past a save
 * as if it were a write's (#348's answer ก).
 *
 * Marked `panel` since, which no list read ends - the owner's answer of
 * 3 December 2569, the reason #353's answer ข gave: no list read reads the
 * panel again (row 5). The way in is the review's of that day, after a first
 * reading had dated the answer unreachable: กลับไปหน้ารายการ and เปิดรายวิชา
 * are live while a section write is out, so the pair lands under the form,
 * and the form's save hands its sentence to a list read that lands over it.
 *
 * ## What this file does not say (#123)
 *
 * - The read-back's refusal beside a write's refusal kept under the rename
 *   dialog - `343a` row 4's way in with the read-back refused too. `keep`
 *   reads `beside`, which `353a` row 4 holds for the terms.
 *
 * Every write is answered at the route, so nothing is written and the file
 * needs no teardown. The seed opens `01076105` this term with two sections
 * (`23a`'s `SEEDED`), which the rows assert.
 */

const SEEDED = '01076105';
const DETAIL = /^\/api\/offerings\/\d+$/;
const LIST = /^\/api\/offerings$/;
const SECTIONS = /^\/api\/offerings\/\d+\/sections$/;
const SECTION = /^\/api\/offerings\/\d+\/sections\/\d+$/;
const method = verb => request => request.method() === verb;
const dialog = page => page.getByRole('dialog', { name: /^แก้ไขเลขกลุ่มเรียน / });

/** The panel of the seeded Offering, and its sections' numbers. */
async function sectionsOf(page, least) {
  await signIn(page, ACCOUNTS.committee0501);
  await openOfferings(page);
  await openSections(page, SEEDED);
  const numbers = await page
    .getByRole('listitem', { name: /^กลุ่มเรียน / })
    .evaluateAll(items => items.map(item => item.getAttribute('aria-label').replace('กลุ่มเรียน ', '')));
  expect(numbers.length, `sections of ${SEEDED} this term`).toBeGreaterThanOrEqual(least);
  return numbers;
}

/** A value as a pattern's text, not as its syntax (#231). */
const literally = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * One banner saying the write's refusal and then the read-back's. Retried:
 * the write's alone is already one banner, so a count settles before the
 * read-back's lands (review of 3 December 2569, #132).
 */
const bothInOrder = (page, wrote, read, message) =>
  expect(page.getByRole('alert'), message).toHaveText([
    new RegExp(`${literally(wrote)}.*${literally(read)}`),
  ]);

test("row 1: an added section refused and the panel's read-back refused: both are said, the write's first", async ({
  page,
}) => {
  const WRITE_REFUSED = 'ปฏิเสธการเพิ่มกลุ่มเรียนเพื่อแถว 1 ของ #354';
  const READ_REFUSED = 'ปฏิเสธการอ่านแผงเพื่อแถว 1 ของ #354';
  await sectionsOf(page, 1);

  const adding = await gate(page, SECTIONS, method('POST'), { refusal: WRITE_REFUSED });
  const readBack = await gate(page, DETAIL, method('GET'), { refusal: READ_REFUSED });
  await page.getByLabel('เลขกลุ่มเรียน', { exact: true }).fill('354');
  await page.getByRole('button', { name: 'เพิ่มกลุ่มเรียน', exact: true }).click();
  adding.open();
  await adding.answered;
  readBack.open();
  await readBack.answered;

  await bothInOrder(page, WRITE_REFUSED, READ_REFUSED, "the write's refusal, then the read-back's");
});

test("row 2: a section's removal refused and the panel's read-back refused: both are said, the removal's first", async ({
  page,
}) => {
  const WRITE_REFUSED = 'ปฏิเสธการลบเพื่อแถว 2 ของ #354';
  const READ_REFUSED = 'ปฏิเสธการอ่านแผงเพื่อแถว 2 ของ #354';
  const numbers = await sectionsOf(page, 1);

  await sectionCard(page, numbers[0]).getByRole('button', { name: 'ลบกลุ่มเรียน', exact: true }).click();
  const removal = await gate(page, SECTION, method('DELETE'), { refusal: WRITE_REFUSED });
  const readBack = await gate(page, DETAIL, method('GET'), { refusal: READ_REFUSED });
  await page.getByRole('button', { name: 'ลบกลุ่มเรียน', exact: true }).last().click();
  removal.open();
  await removal.answered;
  readBack.open();
  await readBack.answered;

  await bothInOrder(page, WRITE_REFUSED, READ_REFUSED, "the removal's refusal, then the read-back's");
});

test("row 3: the read-back refused under the rename dialog does not outlive the dialog's save", async ({
  page,
}) => {
  const WRITE_REFUSED = 'ปฏิเสธการแก้ไขเลขเพื่อแถว 3 ของ #354';
  const READ_REFUSED = 'ปฏิเสธการอ่านแผงเพื่อแถว 3 ของ #354';
  const numbers = await sectionsOf(page, 1);
  await sectionCard(page, numbers[0])
    .getByRole('button', { name: 'แก้ไขเลขกลุ่มเรียน', exact: true })
    .click();
  await expect(dialog(page)).toHaveCount(1);
  const submit = dialog(page).getByRole('button', { name: 'บันทึก', exact: true });
  await dialog(page).getByLabel('เลขกลุ่มเรียน', { exact: true }).fill(`${numbers[0]}9`);

  // The dialog takes the write's refusal (#343); the read-back's goes to the
  // banner it covers.
  const refused = await gate(page, SECTION, method('PUT'), { refusal: WRITE_REFUSED });
  const readBack = await gate(page, DETAIL, method('GET'), { refusal: READ_REFUSED });
  await submit.click();
  refused.open();
  await refused.answered;
  readBack.open();
  await readBack.answered;
  await expect(dialog(page).getByText(WRITE_REFUSED)).toHaveCount(1);
  // The read-back's refusal is not read here: the banner is not drawn at all
  // while the dialog is up (`!sectionDialog`), so the read cannot pass on the
  // fixed code - measured 3 December 2569 (#198). That the arrangement says it
  // is held by the mutants instead: under `s354keepkeepspanel` and
  // `s354readbackover` it is still on the banner after the save, and this row
  // dies at its last line.

  const saving = await gate(page, SECTION, method('PUT'), { success: {} });
  await expect(submit).toBeEnabled();
  await submit.click();
  saving.open();
  await saving.answered;
  await expect(dialog(page)).toHaveCount(0);

  // A success is drawn as `status` and a refusal as `alert` (`Notice.js`).
  await expect(page.getByRole('status')).toHaveText([/แก้ไขเลขกลุ่มเรียนเป็น .* เรียบร้อยแล้ว/]);
  expect(await page.getByText(READ_REFUSED).count(), "the read-back's refusal").toBe(0);
});

test("row 4: the panel's read refused, then the list read after it: the list's refusal replaces the panel's", async ({
  page,
}) => {
  const PANEL_REFUSED = 'ปฏิเสธการอ่านแผงเพื่อแถว 4 ของ #354';
  const LIST_REFUSED = 'ปฏิเสธการอ่านรายการเพื่อแถว 4 ของ #354';
  await signIn(page, ACCOUNTS.committee0501);
  await openOfferings(page);

  const panel = await gate(page, DETAIL, method('GET'), { refusal: PANEL_REFUSED });
  const list = await gate(page, LIST, method('GET'), { refusal: LIST_REFUSED });
  await offeringRow(page, SEEDED).getByRole('button', { name: 'กลุ่มเรียนและผู้สอน' }).click();
  panel.open();
  await panel.answered;
  list.open();
  await list.answered;

  // Two reads refused: the second replaces the first, as `load`'s `catch`
  // does for every read's refusal (#350) - neither is a write's.
  await expect(page.getByRole('alert')).toHaveText([LIST_REFUSED]);
});

test("row 5: the pair under the form, then the form's save lands: the read-back's half is kept", async ({
  page,
}) => {
  const WRITE_REFUSED = 'ปฏิเสธการเพิ่มกลุ่มเรียนเพื่อแถว 5 ของ #354';
  const READ_REFUSED = 'ปฏิเสธการอ่านแผงเพื่อแถว 5 ของ #354';
  await signIn(page, ACCOUNTS.committee0501);
  await openOfferings(page);

  // The seeded Offering, as the panel's read answers it: the form's save is
  // answered at the route with it, so nothing is written and the list the
  // save reads holds it.
  const detail = page.waitForResponse(
    answer => DETAIL.test(new URL(answer.url()).pathname) && answer.request().method() === 'GET',
  );
  await openSections(page, SEEDED);
  const { offering } = await (await detail).json();

  const adding = await gate(page, SECTIONS, method('POST'), { refusal: WRITE_REFUSED });
  const readBack = await gate(page, DETAIL, method('GET'), { refusal: READ_REFUSED });
  await page.getByLabel('เลขกลุ่มเรียน', { exact: true }).fill('354');
  await page.getByRole('button', { name: 'เพิ่มกลุ่มเรียน', exact: true }).click();
  await adding.sent;

  // Both are live while the section write is out.
  await page.getByRole('button', { name: 'กลับไปหน้ารายการ' }).click();
  await openForm(page);
  adding.open();
  await adding.answered;
  readBack.open();
  await readBack.answered;

  const subject = await oneOfferableSubjectCode(page);
  await subjectPicker(page).selectOption(subject);
  const saving = await gate(page, LIST, method('POST'), { success: { offering } });
  await page.getByRole('dialog').getByRole('button', { name: 'เปิดรายวิชา', exact: true }).click();
  saving.open();
  await saving.answered;
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // The settle point: the save opens the Offering's panel only after the list
  // read it handed its sentence to has landed. The banner says both before
  // that read lands, so a read taken earlier passes over the mutant that drops
  // the half when it lands - measured 3 December 2569, a survivor on one run
  // and a kill on the one before (#209).
  await expect(page.getByRole('button', { name: 'กลับไปหน้ารายการ' })).toBeVisible();

  await bothInOrder(page, WRITE_REFUSED, READ_REFUSED, "the write's refusal, then the read-back's, after the save");
});
