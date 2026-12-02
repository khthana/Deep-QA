'use strict';

const { test, expect } = require('@playwright/test');

const { ACCOUNTS } = require('../support/accounts');
const { signIn } = require('../support/auth');
const { gate, isGet, isWrite } = require('../support/gate');
const { CARD_SCREENS, pencils, boxOf } = require('../support/card-screens');

/**
 * #347 - a save clears a reload's refusal that was held behind the form's cover.
 *
 * The five ผู้สอน card screens hide their banner while the form's dialog is up
 * (#307's answer, carried by #329-#333), so a sentence that lands meanwhile is
 * read once the dialog closes. Their `save` begins with `setNotice(null)`, so
 * a sentence held that way is gone if the person presses บันทึก instead.
 *
 * Two ways in, a row each (#66), both ending in the same second save:
 *
 * - **the ticket's** - the first save is answered, its dialog closes itself,
 *   the second card's form is opened while the reload is still out, and the
 *   reload is refused behind the cover. The form's บันทึก stays disabled until
 *   that reload ends (`busy`), so the press comes after it.
 * - **`151a`'s form row** - ยกเลิก while the first save is out, the second
 *   card's form opened, the save answered and its reload refused.
 *
 * Measured on 2 December 2569 on all five screens (the second way in first):
 * the refusal was gone and the banner said the second save's sentence.
 *
 * Neither row can read the refusal arriving: the banner is not drawn while the
 * dialog is up. What says it arrived is the mutant, which keeps it and goes
 * red at the claim with one match (#139's question asked the other way).
 *
 * **The owner's answer of 2 December 2569 is ก: clearing it is right.** The
 * refusal was about a read, and the second save's own reload has since read
 * the same list and succeeded, so what it said is no longer true of the screen.
 * The declined option - the press keeps an unread refusal - is the mutant made
 * to run (#48), one per screen because the line is copied and not shared (#83).
 * `Offerings.js` answers the other way for a removal's refusal (#343's
 * `s343pressclears`), which is a write's and does not go stale.
 *
 * Both writes are answered by `gate` with a crafted 200, so nothing here
 * writes to the database; the second save's reload is the one request that
 * reaches the server, and it reads.
 */

const REFUSED = 'การโหลดของแถว #347 ถูกปฏิเสธ';
const TYPED = 'ข้อความที่พิมพ์ค้างไว้ของแถว #347';
const SETTLE_MS = 250;

const button = (scope, name) => scope.getByRole('button', { name, exact: true });

// The second save, whose own reload is not gated, and the claim after it.
const secondSaveClears = async (page, screen) => {
  const second = await gate(page, screen.api, isWrite, { success: {} });
  const reread = page.waitForResponse(
    (answer) =>
      screen.api.test(new URL(answer.url()).pathname) && answer.request().method() === 'GET',
  );
  await button(page, 'บันทึก').click();
  await second.sent;
  second.open();
  await second.answered;
  expect((await reread).ok(), 'the second reload').toBe(true);
  await expect(boxOf(page, screen.field)).toBeHidden();
  await page.waitForTimeout(SETTLE_MS);

  // The claim first (#88, #233): the held refusal is not said once the
  // dialog has gone, read once at the settle point (#50).
  expect(await page.getByText(REFUSED).count(), "the first reload's refusal").toBe(0);
  await expect(page.getByText(screen.saved, { exact: true }), "the second save's sentence").toBeVisible();
};

const overTheHeldRefusal = async (page, screen) => {
  await page.waitForTimeout(SETTLE_MS);
  expect(await boxOf(page, screen.field).isVisible(), 'the second form, over the held refusal').toBe(
    true,
  );
};

for (const screen of CARD_SCREENS) {
  test(`${screen.name} (${screen.file}): a save clears a read's refusal held behind the cover - the ticket's way in`, async ({
    page,
  }) => {
    await signIn(page, ACCOUNTS.teacherOne);
    await screen.open(page);
    await expect(pencils(page).nth(1), 'a second card to press แก้ไข on').toBeVisible();

    // The first save answered, its dialog closed, the reload held.
    await pencils(page).nth(0).click();
    const write = await gate(page, screen.api, isWrite, { success: {} });
    const reload = await gate(page, screen.api, isGet, { refusal: REFUSED });
    await button(page, 'บันทึก').click();
    await write.sent;
    write.open();
    await write.answered;
    await expect(boxOf(page, screen.field), 'the first dialog, closed by its save').toBeHidden();
    await reload.sent;

    // The second card's form opened while that reload is out, then the refusal.
    await pencils(page).nth(1).click();
    await boxOf(page, screen.field).fill(TYPED);
    reload.open();
    await reload.answered;
    await overTheHeldRefusal(page, screen);

    await secondSaveClears(page, screen);
  });

  test(`${screen.name} (${screen.file}): a save clears a read's refusal held behind the cover - 151a's way in`, async ({
    page,
  }) => {
    await signIn(page, ACCOUNTS.teacherOne);
    await screen.open(page);
    await expect(pencils(page).nth(1), 'a second card to press แก้ไข on').toBeVisible();

    // 151a's way in: the first save out, ยกเลิก, the second card's form open.
    await pencils(page).nth(0).click();
    const write = await gate(page, screen.api, isWrite, { success: {} });
    const reload = await gate(page, screen.api, isGet, { refusal: REFUSED });
    await button(page, 'บันทึก').click();
    await write.sent;
    await button(page, 'ยกเลิก').click();
    await pencils(page).nth(1).click();
    await boxOf(page, screen.field).fill(TYPED);
    write.open();
    await reload.sent;
    reload.open();
    await reload.answered;
    await overTheHeldRefusal(page, screen);

    await secondSaveClears(page, screen);
  });
}
