'use strict';

const { test, expect } = require('@playwright/test');

const { ACCOUNTS } = require('../support/accounts');
const { signIn } = require('../support/auth');
const { gate, isWrite } = require('../support/gate');
const { mySectionIds } = require('../support/enrolment-screen');
const { DASHBOARD } = require('../support/teaching-screen');
const { LAST_YEAR, intoTheListedSectionScreen } = require('../support/section-jump');
const { API, openGroups, groupNames, waitForList } = require('../support/groups-screen');

/**
 * #342 - กลุ่มงานนักศึกษา's rename is a dialog over the cards
 * (`docs/ui-consistency.md` rule 8, the owner's answer on #335 of 1 December
 * 2569), in #319's shape after #336: `FormDialog.js`, the page's banner behind
 * the cover, Escape inert only while this opening's own save is out.
 *
 * `FormDialog.js`' own behaviours (Escape, the focus) are written once and
 * their mutants are `mutation/319-the-department-form-in-a-dialog.py`'s. What
 * this file adds is that this screen's way in reaches them (#191), and rows for
 * the lines `StudentGroups.js` holds its own copy of (#83) - the guards
 * `docs/acceptance/342-group-rename-dialog.md` §สิ่งที่ยังค้าง listed as
 * having no row and no mutant on 2 December 2569.
 *
 * ## What each row is for
 *
 * 1. the pencil opens a dialog over cards that are still drawn, and Escape
 *    puts it away and hands the focus back to that pencil;
 * 2. Escape does nothing while the save is out, the refusal is drawn inside
 *    the dialog, once, and Escape works again once it has answered;
 * 3. ยกเลิก while the save is out, then another pencil: that dialog's field is
 *    not locked and Escape puts it away (#336, by `savingOf`);
 * 4. the save left behind ยกเลิก succeeds while another pencil's dialog is
 *    open, and closes nothing - it closes its own opening and no other (#146);
 * 5. a jump to another กลุ่มเรียน with the dialog open closes it - the fix the
 *    review of #342 made, the history list leaving this screen mounted (#133).
 *
 * ## What this file does not say (#123)
 *
 * - **Whether the dialog looks right.** The walked row of the sheet.
 * - **#337's updater on this screen** - the sheet records that no way in to
 *   it was measured, and this file builds none.
 * - **The sentence and refusal of a save another pencil replaced** - kept as
 *   `AchievementCriteria.js` has it, recorded on the sheet, not a claim here.
 *
 * Every write is answered at the route, so nothing is written and the file
 * needs no teardown.
 */

const dialog = page => page.getByRole('dialog', { name: /^เปลี่ยนชื่อ / });
const pencil = (page, name) => page.getByRole('button', { name: `เปลี่ยนชื่อ ${name}`, exact: true });
const field = (page, name) => dialog(page).getByLabel(`ชื่อใหม่ของ ${name}`);
const submit = page => dialog(page).getByRole('button', { name: 'บันทึกชื่อ', exact: true });
const cancel = page => dialog(page).getByRole('button', { name: 'ยกเลิก', exact: true });

/** The rename's own write, by its path and never by a clock (#160). */
const renameOf = sectionId => new RegExp(`^${API(sectionId)}/\\d+$`);

let sectionId;
let names;

test.beforeEach(async ({ page }) => {
  await signIn(page, ACCOUNTS.teacherOne);
  [sectionId] = await mySectionIds(page);
  await openGroups(page, sectionId);
  names = await groupNames(page);
  // The precondition, asserted where it is used (#51): rows 3 and 4 need two
  // pencils, and the seed groups this term's roll in eights.
  expect(names.length, 'groups on this term\'s กลุ่มเรียน').toBeGreaterThanOrEqual(2);
});

test('row 1: the pencil opens a dialog over the cards, and Escape hands the focus back', async ({
  page,
}) => {
  await pencil(page, names[0]).click();
  await expect(dialog(page)).toHaveAttribute('aria-modal', 'true');
  await expect(field(page, names[0])).toHaveValue(names[0]);
  await expect(page.getByRole('heading', { name: names[1], exact: true })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(pencil(page, names[0]), 'the focus is back on the pencil').toBeFocused();
});

test('row 2: Escape does nothing while the save is out, and the refusal is drawn in the dialog once', async ({
  page,
}) => {
  const REFUSED = 'ปฏิเสธเพื่อแถว 2 ของ #342';
  await pencil(page, names[0]).click();
  await field(page, names[0]).fill(`${names[0]} ใหม่`);

  const write = await gate(page, renameOf(sectionId), isWrite, { refusal: REFUSED });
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
  // be ignored correctly. `343a`'s twin went red once in the full suite of
  // 2 December 2569, so the press is retried rather than timed (#132, #52).
  await expect(async () => {
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0, { timeout: 500 });
  }, 'Escape once it has answered').toPass({ timeout: 10000 });
  expect(await page.getByText(REFUSED).count(), 'the refusal on the page once the dialog has gone').toBe(0);
});

test("row 3: another pencil's dialog is not locked by a save left behind ยกเลิก", async ({ page }) => {
  await pencil(page, names[0]).click();
  await field(page, names[0]).fill(`${names[0]} ใหม่`);

  const write = await gate(page, renameOf(sectionId), isWrite, { refusal: 'ปฏิเสธเพื่อแถว 3 ของ #342' });
  await submit(page).click();
  await write.sent;
  await cancel(page).click();
  await expect(dialog(page)).toHaveCount(0);

  await pencil(page, names[1]).click();
  // The field first: Escape's mutant leaves it free and dies at the line
  // below, the field's dies here (#88).
  await expect(field(page, names[1]), "this opening's field while another's save is out").toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(dialog(page), 'Escape in a dialog whose own save is not out').toHaveCount(0);

  write.open();
  await write.answered;
});

test('row 4: a save left behind ยกเลิก closes its own opening and not the dialog open now', async ({
  page,
}) => {
  await pencil(page, names[0]).click();
  await field(page, names[0]).fill(`${names[0]} ใหม่`);

  const write = await gate(page, renameOf(sectionId), isWrite, { success: {} });
  await submit(page).click();
  await write.sent;
  await cancel(page).click();
  await expect(dialog(page)).toHaveCount(0);

  await pencil(page, names[1]).click();
  await expect(dialog(page)).toHaveAccessibleName(`เปลี่ยนชื่อ ${names[1]}`);

  const reloaded = waitForList(page, sectionId);
  write.open();
  await write.answered;
  await reloaded;
  await page.waitForTimeout(250);
  await expect(dialog(page), 'the dialog the save was not sent from').toHaveCount(1);
  await expect(dialog(page)).toHaveAccessibleName(`เปลี่ยนชื่อ ${names[1]}`);
});

test('row 5: a jump to another กลุ่มเรียน with the dialog open closes it', async ({ page }) => {
  // `266b`'s walk without the hold: last year's กลุ่มเรียน by its address,
  // then this year's by the controls a person has, then history.go(-3) - one
  // move inside one document, which leaves this screen mounted (#133).
  await openGroups(page, LAST_YEAR);
  await intoTheListedSectionScreen(page, sectionId, '/studentGroups', p => waitForList(p, sectionId));
  await expect(page).toHaveURL(new RegExp(`${DASHBOARD}/${sectionId}/studentGroups$`));
  await pencil(page, names[0]).click();
  await expect(dialog(page)).toHaveCount(1);

  const landed = waitForList(page, LAST_YEAR);
  await page.evaluate(() => window.history.go(-3));
  await landed;
  await expect(page).toHaveURL(new RegExp(`${DASHBOARD}/${LAST_YEAR}/studentGroups$`));
  await page.waitForTimeout(250);
  await expect(dialog(page), "the dialog of a group on the other กลุ่มเรียน's cards").toHaveCount(0);
});
