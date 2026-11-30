'use strict';

const { test, expect } = require('@playwright/test');

const { ACCOUNTS } = require('../support/accounts');
const { CURRENT_YEAR, SEMESTER, PROGRAM } = require('../../db/seed');
const { createPool } = require('../../db/pool');
const { E2E_SCHEMA } = require('../support/env');
const { signIn } = require('../support/auth');
const { gate, isWrite } = require('../support/gate');
const { dismiss, panel } = require('../support/confirm-dialog');
const {
  API,
  openOfferings,
  openForm,
  subjectPicker,
  oneOfferableSubjectCode,
  listTable,
  startRemoval,
  waitForDetail,
} = require('../support/offerings-screen');

/**
 * #325 - การเปิดรายวิชาในภาคการศึกษา's form is a dialog over the list
 * (`docs/ui-consistency.md` rule 8, the owner's answer of 27 November 2569),
 * in #319's shape as it stands after #336, #337 and #341: `FormDialog.js`, the
 * page banner behind the cover while it is open, Escape inert only while this
 * opening's own save is out, and a refusal that landed behind the cover not
 * written over by the save's sentence.
 *
 * The component's own behaviours are written once in `FormDialog.js` and their
 * mutants are `mutation/319-the-department-form-in-a-dialog.py`'s. What this
 * file adds is that this screen's way in reaches them (#191), and the rows for
 * the lines this screen holds its own copy of (#83) - which is what #324 left
 * as ☐ on ข้อมูลนักศึกษา for want of a file like this one.
 *
 * ## What each row is for
 *
 * 1. เปิดรายวิชา opens a dialog over a list that is still drawn, titled with
 *    the term it opens in (#279); Escape puts it away and hands the focus back;
 * 2. Escape does nothing while the save is out, the save's refusal is drawn
 *    inside the dialog, once, and Escape works again once it has answered;
 * 3. Escape puts away a form whose own save is not out while another
 *    opening's save still is (#336);
 * 4. a ยกเลิกการเปิด refused behind the dialog outlives that dialog's
 *    successful save, on the sections panel the save takes the person to
 *    (#337's rule, which the owner gave to #319-#334).
 *
 * ## What this file does not say (#123)
 *
 * - **Whether the dialog looks right.** The walked row of
 *   `docs/acceptance/325-offering-form-dialog.md`.
 * - **The late answers** - `146a`'s Offerings rows, through `showing`.
 *
 * Every row refuses or answers at the route, so nothing is written and the
 * file needs no teardown beyond its pool.
 */

const OPEN = 'เปิดรายวิชา';
const FORM = /^เปิดรายวิชาในภาคการศึกษา \d\/\d{4}$/;
const dialog = page => page.getByRole('dialog', { name: FORM });
const submit = page => dialog(page).getByRole('button', { name: OPEN, exact: true });

const db = createPool({ schema: E2E_SCHEMA });

test.afterAll(async () => {
  await db.end();
});

/** A body the save's success path can read all the way through - `146a`'s. */
async function craftedOffering() {
  const { rows } = await db.query(
    `SELECT sc.id, sc.program_id, sc.subject_id, s.subject_name_th, sc.academic_year, sc.semester
       FROM semester_courses sc
       JOIN subjects s ON s.subject_id = sc.subject_id
      WHERE sc.program_id = $3 AND sc.academic_year = $1 AND sc.semester = $2
      ORDER BY sc.id ASC
      LIMIT 1`,
    [CURRENT_YEAR, SEMESTER, PROGRAM],
  );
  expect(rows, 'the seed should have opened a subject').toHaveLength(1);
  return { offering: rows[0] };
}

/** Opens the form and chooses a subject, so its submit can be pressed. */
async function fill(page) {
  await openForm(page);
  await subjectPicker(page).selectOption(await oneOfferableSubjectCode(page));
}

test.beforeEach(async ({ page }) => {
  await signIn(page, ACCOUNTS.committee0501);
  await openOfferings(page);
});

test('row 1: เปิดรายวิชา opens a dialog over the list, and Escape hands the focus back', async ({
  page,
}) => {
  const opener = page.getByRole('button', { name: OPEN, exact: true });
  await opener.click();
  await expect(dialog(page)).toHaveAttribute('aria-modal', 'true');
  await expect(listTable(page)).toBeVisible();
  await expect(listTable(page).locator('tbody tr').first()).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(opener, 'the focus is back where the dialog came from').toBeFocused();
});

test('row 2: Escape does nothing while the save is out, and the refusal is drawn in the dialog once', async ({
  page,
}) => {
  const REFUSED = 'ปฏิเสธเพื่อแถว 2 ของ #325';
  await fill(page);

  const write = await gate(page, new RegExp(`^${API}$`), isWrite, { refusal: REFUSED });
  await submit(page).click();
  await write.sent;

  await page.keyboard.press('Escape');
  await expect(dialog(page), 'Escape while the save is out').toHaveCount(1);

  write.open();
  await write.answered;
  await expect(dialog(page).getByRole('alert')).toHaveText(REFUSED);
  expect(await page.getByRole('alert').count(), 'alerts on the page').toBe(1);

  // Once: the page's banner is not drawn while the dialog is open, so a copy
  // written there too would only show once the dialog goes - read it then.
  await page.keyboard.press('Escape');
  await expect(dialog(page), 'Escape once it has answered').toHaveCount(0);
  expect(await page.getByText(REFUSED).count(), 'the refusal on the page once the dialog has gone').toBe(0);
});

test("row 3: Escape puts away a form whose own save is not out, while another opening's save still is", async ({
  page,
}) => {
  const REFUSED = 'ปฏิเสธเพื่อแถว 3 ของ #325';
  await fill(page);

  const write = await gate(page, new RegExp(`^${API}$`), isWrite, { refusal: REFUSED });
  await submit(page).click();
  await write.sent;
  await dialog(page).getByRole('button', { name: 'ยกเลิก', exact: true }).click();
  await expect(dialog(page)).toHaveCount(0);

  await openForm(page);
  await page.keyboard.press('Escape');
  await expect(dialog(page), 'Escape in a form whose own save is not out').toHaveCount(0);

  write.open();
  await write.answered;
});

test('row 4: a ยกเลิกการเปิด refused behind the dialog outlives its save', async ({ page }) => {
  // #337's way in, as `321a` row 5: the question goes while its write is out
  // (#204, #217), the form is opened, the write is refused behind the cover,
  // and then the dialog's save succeeds and takes the person to the panel.
  const REFUSED = 'ปฏิเสธการยกเลิกเพื่อแถว 4 ของ #325';
  await startRemoval(page, 'ยกเลิกการเปิด');
  const removal = await gate(page, new RegExp(`^${API}/\\d+$`), isWrite, { refusal: REFUSED });
  await panel(page).getByRole('button', { name: 'ยกเลิกการเปิดรายวิชา', exact: true }).click();
  await removal.sent;
  await dismiss(page);
  await fill(page);
  removal.open();
  await removal.answered;
  await expect(submit(page)).toBeEnabled();

  const saving = await gate(page, new RegExp(`^${API}$`), isWrite, { success: await craftedOffering() });
  const detail = waitForDetail(page);
  await submit(page).click();
  saving.open();
  await saving.answered;
  await detail;
  await expect(dialog(page)).toHaveCount(0);

  // The panel's banner, once the panel the save took the person to is drawn.
  await expect(page.getByRole('alert')).toHaveText([REFUSED]);
  expect(
    await page.getByRole('status').filter({ hasText: 'ขั้นต่อไปคือเพิ่มกลุ่มเรียน' }).count(),
    "the save's sentence over it",
  ).toBe(0);
});
