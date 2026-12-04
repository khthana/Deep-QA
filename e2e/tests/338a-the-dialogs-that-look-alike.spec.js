'use strict';

const { test, expect } = require('@playwright/test');

const { ACCOUNTS } = require('../support/accounts');
const { signIn } = require('../support/auth');
const departments = require('../support/departments-screen');
const users = require('../support/users-screen');

/**
 * #338 - two findings from #336's walk (28 November 2569) about the dialogs
 * #319 made look alike, measured on 3 December 2569 before anything was
 * changed:
 *
 * - **ข้อ 2.** ยกเลิก on เพิ่มผู้ใช้งาน left the focus on `BODY`, where
 *   เพิ่มภาควิชา's dialog (`FormDialog`) hands it back to the button that opened
 *   it. `AddUserDialog` now does what `FormDialog` does.
 * - **The small item.** Opening เพิ่มภาควิชา moved the card behind the cover
 *   24 px down (the ticket's *about 6 px* was the walk's eye): the cover was
 *   the card's first child, so the title after it gained `space-y-6`'s margin.
 *   Ten screens write the dialog first that way. Both dialogs are now drawn
 *   into `document.body`, which this file reads on one screen each -
 *   ข้อมูลภาควิชา for `FormDialog` and ข้อมูลผู้ใช้งาน for `AddUserDialog`. The other
 *   eight screens that moved are `FormDialog` too, and every one of its
 *   seventeen mounts is now drawn into `body`; they are not rows here, since no
 *   mutant at a call site could tell them apart (#191).
 *
 * The card's position is read the moment the dialog is drawn: a sibling's
 * margin moves in the same commit that mounts the cover, so there is nothing
 * later to wait for (#170). The reading *before* is what waits: the card comes
 * in with `ContentMotionDIV`'s own entrance, and the first clean run read it a
 * fraction of a pixel short of where it settled (273.87 against 274), red on
 * the fixed code at two of three repeats - so `settled` reads until two
 * readings a poll apart agree.
 *
 * ## What this file does not say (#123)
 *
 * - ข้อ 1 (the criteria table overflowing at 1536) did not reproduce on the
 *   first rubric at 1536 or 1920; ข้อ 4 and ข้อ 5 are the owner's questions;
 *   ข้อ 3 was #344's. The sheet says each.
 */

const top = locator => locator.evaluate(node => node.getBoundingClientRect().top);

/** Where the list is once the card's entrance has finished moving it. */
async function settled(locator) {
  let last = null;
  await expect
    .poll(
      async () => {
        const now = await top(locator);
        const still = now === last;
        last = now;
        return still;
      },
      { message: 'the list has stopped moving before the dialog opens' },
    )
    .toBe(true);
  return last;
}

test('row 1: ยกเลิก on เพิ่มผู้ใช้งาน hands the focus back to the button', async ({ page }) => {
  await signIn(page, ACCOUNTS.systemAdmin);
  await users.openUsers(page);
  const opener = page.getByRole('button', { name: users.ADD, exact: true });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: users.ADD, exact: true });
  await expect(dialog).toHaveCount(1);
  await dialog.getByRole('button', { name: 'ยกเลิก', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(opener, 'the focus is back on เพิ่มผู้ใช้งาน after ยกเลิก').toBeFocused();
});

test('row 2: Escape on เพิ่มผู้ใช้งาน hands the focus back to the button', async ({ page }) => {
  await signIn(page, ACCOUNTS.systemAdmin);
  await users.openUsers(page);
  const opener = page.getByRole('button', { name: users.ADD, exact: true });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: users.ADD, exact: true });
  await expect(dialog).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener, 'the focus is back on เพิ่มผู้ใช้งาน after Escape').toBeFocused();
});

test('row 3: opening เพิ่มภาควิชา does not move the list behind the cover', async ({ page }) => {
  await signIn(page, ACCOUNTS.facultyAdmin);
  await departments.openDepartments(page);
  const list = departments.listTable(page);
  const before = await settled(list);
  await page.getByRole('button', { name: 'เพิ่มภาควิชา', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'เพิ่มภาควิชา', exact: true })).toHaveCount(1);
  expect(await top(list), 'the department list where it was before the dialog opened').toBe(before);
});

test('row 4: opening เพิ่มผู้ใช้งาน does not move the list behind the cover', async ({ page }) => {
  await signIn(page, ACCOUNTS.systemAdmin);
  await users.openUsers(page);
  const list = users.listTable(page);
  const before = await settled(list);
  await page.getByRole('button', { name: users.ADD, exact: true }).click();
  await expect(page.getByRole('dialog', { name: users.ADD, exact: true })).toHaveCount(1);
  expect(await top(list), 'the user list where it was before the dialog opened').toBe(before);
});
