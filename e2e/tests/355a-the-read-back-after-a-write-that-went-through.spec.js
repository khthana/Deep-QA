'use strict';

const { test, expect } = require('@playwright/test');

const { ACCOUNTS } = require('../support/accounts');
const { signIn } = require('../support/auth');
const { gate } = require('../support/gate');
const {
  openForm,
  openOfferings,
  openSections,
  sectionCard,
  subjectPicker,
} = require('../support/offerings-screen');

/**
 * #355 - on การเปิดรายวิชาในภาคการศึกษา a section write that went through
 * reads the panel back inside the write's own `try`, so a refusal of that read
 * fell into the write's `catch` and was said as the write's refusal: the add
 * field kept its number, the rename dialog stayed open saying the rename had
 * failed, and the panel was read a second time.
 *
 * The owner's answer of 3 December 2569, ข: the read's refusal alone, marked
 * `panel` (#354), and the caller told the write went through - the field
 * empties, the dialog closes. No success sentence: those are the signal.
 *
 * Row 3 is the removal's: its `catch` read the panel a second time, so a
 * refusal that stood said itself twice - found by the review of that day,
 * after a first reading had dated the site as showing the same either way
 * (a single-shot gate lets the second read through).
 *
 * ## What this file does not say (#123)
 *
 * - The save's read-back (`save`): before the fix it already said the read's
 *   refusal alone, which is answer ข, and the fix adds the `panel` mark and
 *   the Offering's name - no row.
 * - The `asked.current === ask` clause at the removal - a refusal of a panel
 *   the person has moved on from (#139). Untested: the panel is drawn in
 *   place of the list while the removal's read-back is out, so the way in is
 *   กลับไปหน้ารายการ pressed meanwhile, and no row builds it (the sheet). The save's clause has row 4: there the list is on
 *   the screen while the read-back is out.
 *
 * Every write is answered at the route, so nothing is written and the file
 * needs no teardown. The seed opens `01076105` this term with two sections
 * (`23a`'s `SEEDED`), which the rows assert.
 */

const SEEDED = '01076105';
const DETAIL = /^\/api\/offerings\/\d+$/;
const SECTIONS = /^\/api\/offerings\/\d+\/sections$/;
const SECTION = /^\/api\/offerings\/\d+\/sections\/\d+$/;
const method = verb => request => request.method() === verb;
const dialog = page => page.getByRole('dialog', { name: /^แก้ไขเลขกลุ่มเรียน / });

/** A value as a pattern's text, not as its syntax (#231). */
const literally = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The read's refusal alone, named for its Offering (`aboutOffering`). */
const theReadAlone = refused => new RegExp(`^${literally(refused)} \\(รายวิชา [^()]*\\)$`);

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

test('row 1: a section added and its read-back refused: the field empties and the read is what is said', async ({
  page,
}) => {
  const READ_REFUSED = 'ปฏิเสธการอ่านแผงเพื่อแถว 1 ของ #355';
  await sectionsOf(page, 1);

  const adding = await gate(page, SECTIONS, method('POST'), { success: {} });
  const readBack = await gate(page, DETAIL, method('GET'), { refusal: READ_REFUSED });
  const field = page.getByLabel('เลขกลุ่มเรียน', { exact: true });
  await field.fill('355');
  await page.getByRole('button', { name: 'เพิ่มกลุ่มเรียน', exact: true }).click();
  adding.open();
  await adding.answered;
  readBack.open();
  await readBack.answered;

  // The claim first (#233): the add went through, so the field empties.
  await expect(field, 'the add field, emptied by a write that went through').toHaveValue('');
  await expect(page.getByRole('alert'), "the read-back's refusal alone").toHaveText([
    theReadAlone(READ_REFUSED),
  ]);
  expect(await page.getByRole('status').count(), 'no success sentence over it').toBe(0);
});

test("row 2: a section renamed and its read-back refused: the dialog closes and the read's refusal is on the banner", async ({
  page,
}) => {
  const READ_REFUSED = 'ปฏิเสธการอ่านแผงเพื่อแถว 2 ของ #355';
  const numbers = await sectionsOf(page, 1);
  await sectionCard(page, numbers[0])
    .getByRole('button', { name: 'แก้ไขเลขกลุ่มเรียน', exact: true })
    .click();
  await expect(dialog(page)).toHaveCount(1);
  await dialog(page).getByLabel('เลขกลุ่มเรียน', { exact: true }).fill(`${numbers[0]}9`);

  const saving = await gate(page, SECTION, method('PUT'), { success: {} });
  const readBack = await gate(page, DETAIL, method('GET'), { refusal: READ_REFUSED });
  await dialog(page).getByRole('button', { name: 'บันทึก', exact: true }).click();
  saving.open();
  await saving.answered;
  readBack.open();
  await readBack.answered;

  await expect(dialog(page), 'the dialog, closed by a rename that went through').toHaveCount(0);
  await expect(page.getByRole('alert'), "the read-back's refusal alone").toHaveText([
    theReadAlone(READ_REFUSED),
  ]);
  expect(await page.getByRole('status').count(), 'no success sentence over it').toBe(0);
});

test("row 3: a section removed and every read of the panel refused: the read's refusal is said once", async ({
  page,
}) => {
  const READ_REFUSED = 'ปฏิเสธการอ่านแผงเพื่อแถว 3 ของ #355';
  const numbers = await sectionsOf(page, 1);

  await sectionCard(page, numbers[0]).getByRole('button', { name: 'ลบกลุ่มเรียน', exact: true }).click();
  const removal = await gate(page, SECTION, method('DELETE'), { success: {} });
  // Every read of the panel from here on - a refusal that stands, not one
  // read (`gate` holds one, and the one after it would pass).
  let reads = 0;
  await page.route(
    url => DETAIL.test(url.pathname),
    (route, request) => {
      if (request.method() !== 'GET') return route.fallback();
      reads += 1;
      return route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: JSON.stringify({ message: READ_REFUSED }),
      });
    },
  );
  await page.getByRole('button', { name: 'ลบกลุ่มเรียน', exact: true }).last().click();
  removal.open();
  await removal.answered;

  await expect(page.getByRole('alert'), "the read-back's refusal, once").toHaveText([theReadAlone(READ_REFUSED)]);
  expect(reads, 'the panel read once').toBe(1);
  expect(await page.getByRole('status').count(), 'no success sentence over it').toBe(0);
});

test("row 4: an Offering saved, another's panel opened while its read-back is out, and that read refused: nothing is said on the panel in front", async ({
  page,
}) => {
  const READ_REFUSED = 'ปฏิเสธการอ่านแผงเพื่อแถว 4 ของ #355';
  // What the save answers with: an Offering nobody wrote (the route answers),
  // whose panel read is the one held. Its terms are not this list's; that
  // moves only the success sentence, which the next press clears.
  const SAVED = {
    id: 990355,
    subject_id: '90355355',
    subject_name_th: 'รายวิชาของแถว 4',
    program_id: null,
    academic_year: 2569,
    semester: 1,
  };
  await signIn(page, ACCOUNTS.committee0501);
  await openOfferings(page);

  const saving = await gate(page, /^\/api\/offerings$/, method('POST'), { success: { offering: SAVED } });
  const readBack = await gate(page, DETAIL, method('GET'), { refusal: READ_REFUSED });
  await openForm(page);
  const choices = subjectPicker(page).locator('option:not([value=""])');
  await expect(choices, 'a subject the form offers').not.toHaveCount(0);
  await subjectPicker(page).selectOption((await choices.first().getAttribute('value')) || '');
  await page.getByRole('dialog').getByRole('button', { name: 'เปิดรายวิชา', exact: true }).click();
  saving.open();
  await saving.answered;
  // The list is read again and only then the saved Offering's panel: once
  // that read is at the route the list is drawn, and its rows can be pressed.
  expect((await readBack.sent).url(), "the saved Offering's panel read, held").toContain(`/${SAVED.id}`);
  await openSections(page, SEEDED);
  readBack.open();
  await readBack.answered;
  // Settle point: a frame and a task after the refusal reached the page, so
  // its `catch` has run (#170 - the probe goes behind the read it is about).
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => setTimeout(done, 0))));

  expect(await page.getByRole('alert').count(), 'no refusal of the panel the person left').toBe(0);
  await expect(
    page.getByRole('listitem', { name: /^กลุ่มเรียน / }).first(),
    `${SEEDED}'s panel, the one in front`,
  ).toBeVisible();
});
