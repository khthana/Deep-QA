'use strict';

const { test, expect } = require('@playwright/test');

const { ACCOUNTS } = require('../support/accounts');
const { createPool } = require('../../db/pool');
const { E2E_SCHEMA } = require('../support/env');
const { signIn } = require('../support/auth');
const { hold } = require('../support/hold');
const { gate, isWrite } = require('../support/gate');
const { CARD_SCREENS, pencils, bins, boxOf } = require('../support/card-screens');
const { PDF_BYTES, attach, evidencePath } = require('../support/evidence-screen');
const { mySectionIds } = require('../support/enrolment-screen');
const { API: GROUPS_API, openGroups, groupNames } = require('../support/groups-screen');
const { openOfferings, openSections, sectionCard } = require('../support/offerings-screen');

/**
 * #349 - a refusal the person has already seen, and the save of a form opened
 * after it. The owner's answer of 3 December 2569, ก: **opening the form clears
 * the banner.** What is on it when the pencil is pressed is in front of the
 * person; only what lands behind the form's cover is kept for them (#348).
 *
 * Before this, #348's press kept every refusal that was not a read's, and
 * #337's updater then kept it over the save's sentence - so a removal refused
 * in plain view, read, and followed by a successful edit left the banner
 * saying the removal had failed, and never said the edit had worked. Measured
 * by #348's review on 2 December 2569; `Offerings.js`' rename (#343) did the
 * same.
 *
 * ## What each row is for
 *
 * One row per screen: the clearing is copied into each opening handler and not
 * shared (#83), and each row is the way in for its own copy's mutant in
 * `mutation/349-opening-the-form-clears-what-was-seen.py` (#191). Every row:
 * a removal refused at the route, the refusal **read on the page** (no cover),
 * then the pencil, then a save that succeeds. What is read: no refusal, and
 * the save's sentence.
 *
 * `348a`'s card rows are the other half of the rule - a refusal that lands
 * **after** the opening, behind the cover, is still kept - and stay green.
 *
 * ## The settle point
 *
 * Each row waits for the dialog to go, then `SETTLE_MS` (#152's constant),
 * and reads the banner once (#50).
 *
 * ## What this file writes
 *
 * The evidence row attaches two files and saves one for real; `hold()` takes
 * them out. Every other write is answered at the route.
 */

const db = createPool({ schema: E2E_SCHEMA });
let release;
test.beforeAll(async () => {
  release = await hold();
});
test.afterAll(async () => {
  await release();
  await db.end();
});

const REMOVAL_REFUSED = 'ลบไม่ได้ เพื่อการทดสอบ #349';
const SETTLE_MS = 250;

const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const dialog = (page) => page.getByRole('dialog');

async function banner(page, saved) {
  return {
    refusal: await page.getByText(REMOVAL_REFUSED).count(),
    saved: await page.getByText(saved).count(),
  };
}

/** The removal refused in plain view and read, then a form opened and saved. */
async function aRemovalSeenThenTheSave(page, { removalPath, startRemoval, confirm, openForm, save }) {
  const removal = await gate(page, removalPath, (r) => r.method() === 'DELETE', {
    refusal: REMOVAL_REFUSED,
  });
  await startRemoval();
  await confirm();
  await removal.sent;
  removal.open();
  await removal.answered;
  // Seen: on the page, with nothing over it.
  await expect(page.getByText(REMOVAL_REFUSED), 'the refusal, in front of the person').toBeVisible();
  await expect(dialog(page)).toHaveCount(0);

  await openForm();
  await expect(dialog(page)).toHaveCount(1);
  await save();
  await expect(dialog(page)).toHaveCount(0);
  await page.waitForTimeout(SETTLE_MS);
}

test.describe('a refusal already seen, then a form opened and saved', () => {
  for (const screen of CARD_SCREENS) {
    test(`${screen.file}: the save says it saved`, async ({ page }) => {
      await signIn(page, ACCOUNTS.teacherOne);
      await screen.open(page);
      await expect(pencils(page).nth(1)).toBeVisible();

      await aRemovalSeenThenTheSave(page, {
        removalPath: screen.api,
        startRemoval: () => bins(page).nth(0).click(),
        confirm: () => button(page, 'ลบ').click(),
        openForm: async () => {
          await pencils(page).nth(1).click();
          await expect(boxOf(page, screen.field)).toBeVisible();
        },
        save: async () => {
          const second = await gate(page, screen.api, isWrite, { success: {} });
          await button(page, 'บันทึก').click();
          await second.sent;
          second.open();
          await second.answered;
        },
      });

      expect(await banner(page, screen.saved), 'the banner after the save').toEqual({
        refusal: 0,
        saved: 1,
      });
    });
  }

  // The add button's opening, read through ยกเลิก: the add forms want every
  // field filled before บันทึก is enabled, and what this site does is clear
  // the banner as the form opens - so the form is put away untouched and the
  // banner read. Left uncleared, the refusal is drawn again the moment the
  // dialog goes (`{!editing && <Notice/>}`, #340).
  async function aRemovalSeenThenTheAddFormPutAway(page, { removalPath, startRemoval, add = /^เพิ่ม/ }) {
    const removal = await gate(page, removalPath, (r) => r.method() === 'DELETE', {
      refusal: REMOVAL_REFUSED,
    });
    await startRemoval();
    await button(page, 'ลบ').click();
    await removal.sent;
    removal.open();
    await removal.answered;
    await expect(page.getByText(REMOVAL_REFUSED), 'the refusal, in front of the person').toBeVisible();
    await expect(dialog(page)).toHaveCount(0);

    await page.getByRole('button', { name: add }).first().click();
    await expect(dialog(page)).toHaveCount(1);
    await button(dialog(page), 'ยกเลิก').click();
    await expect(dialog(page)).toHaveCount(0);
    await page.waitForTimeout(SETTLE_MS);
    expect(await page.getByText(REMOVAL_REFUSED).count(), 'the refusal, once the add form is put away').toBe(0);
  }

  for (const screen of CARD_SCREENS) {
    test(`${screen.file}: opening the add form clears what was seen`, async ({ page }) => {
      await signIn(page, ACCOUNTS.teacherOne);
      await screen.open(page);
      await expect(pencils(page).nth(1)).toBeVisible();
      await aRemovalSeenThenTheAddFormPutAway(page, {
        removalPath: screen.api,
        startRemoval: () => bins(page).nth(0).click(),
      });
    });
  }

  test('ActivityEvidence.js: the save says it saved', async ({ page }) => {
    await signIn(page, ACCOUNTS.teacherOne);
    const { rows } = await db.query(
      `SELECT a.id, a.section_id
         FROM activities a
         JOIN course_sections_teacher cst ON cst.section_id = a.section_id
         JOIN users u ON u.user_id = cst.user_id
        WHERE u.email = $1
        ORDER BY a.id ASC
        LIMIT 1`,
      [ACCOUNTS.teacherOne],
    );
    expect(rows, 'the seed should give teacher.one an Activity').toHaveLength(1);
    await page.goto(evidencePath(rows[0].section_id, rows[0].id));
    const names = ['หนึ่ง-349a.pdf', 'สอง-349a.pdf'];
    for (const name of names) {
      await attach(page, { bytes: PDF_BYTES, name, type: 'good', description: name });
      await expect(button(page, `แก้ไขหลักฐาน ${name}`)).toBeVisible();
    }

    await aRemovalSeenThenTheSave(page, {
      removalPath: /\/evidence\/\d+$/,
      startRemoval: () => button(page, `ลบหลักฐาน ${names[0]}`).click(),
      confirm: () => button(page, 'ลบ').click(),
      openForm: () => button(page, `แก้ไขหลักฐาน ${names[1]}`).click(),
      save: () => button(dialog(page), 'บันทึก').click(),
    });

    expect(await banner(page, 'บันทึกหลักฐานการประเมินแล้ว'), 'the banner after the save').toEqual({
      refusal: 0,
      saved: 1,
    });
  });

  test('ActivityEvidence.js: opening the add form clears what was seen', async ({ page }) => {
    await signIn(page, ACCOUNTS.teacherOne);
    const { rows } = await db.query(
      `SELECT a.id, a.section_id
         FROM activities a
         JOIN course_sections_teacher cst ON cst.section_id = a.section_id
         JOIN users u ON u.user_id = cst.user_id
        WHERE u.email = $1
        ORDER BY a.id ASC
        LIMIT 1`,
      [ACCOUNTS.teacherOne],
    );
    await page.goto(evidencePath(rows[0].section_id, rows[0].id));
    const name = 'สาม-349a.pdf';
    await attach(page, { bytes: PDF_BYTES, name, type: 'good', description: name });
    await expect(button(page, `แก้ไขหลักฐาน ${name}`)).toBeVisible();
    await aRemovalSeenThenTheAddFormPutAway(page, {
      removalPath: /\/evidence\/\d+$/,
      startRemoval: () => button(page, `ลบหลักฐาน ${name}`).click(),
      add: /^แนบหลักฐาน$/,
    });
  });

  test("StudentGroups.js: the rename's save says it saved", async ({ page }) => {
    await signIn(page, ACCOUNTS.teacherOne);
    const [sectionId] = await mySectionIds(page);
    await openGroups(page, sectionId);
    const names = await groupNames(page);
    expect(names.length, "groups on this term's กลุ่มเรียน").toBeGreaterThanOrEqual(2);
    const one = new RegExp(`^${GROUPS_API(sectionId)}/\\d+$`);

    await aRemovalSeenThenTheSave(page, {
      removalPath: one,
      startRemoval: () => button(page, `ลบ ${names[0]}`).click(),
      confirm: () => button(page, 'ลบกลุ่ม').click(),
      openForm: () => button(page, `เปลี่ยนชื่อ ${names[1]}`).click(),
      save: async () => {
        const rename = await gate(page, one, isWrite, { success: {} });
        await button(dialog(page), 'บันทึกชื่อ').click();
        await rename.sent;
        rename.open();
        await rename.answered;
      },
    });

    expect(await banner(page, /^เปลี่ยนชื่อกลุ่มเป็น /), 'the banner after the rename').toEqual({
      refusal: 0,
      saved: 1,
    });
  });

  test("Offerings.js: the section rename's save says it saved", async ({ page }) => {
    const SEEDED = '01076105';
    const SECTION = /^\/api\/offerings\/\d+\/sections\/\d+$/;
    await signIn(page, ACCOUNTS.committee0501);
    await openOfferings(page);
    await openSections(page, SEEDED);
    const numbers = await page
      .getByRole('listitem', { name: /^กลุ่มเรียน / })
      .evaluateAll((items) => items.map((item) => item.getAttribute('aria-label').replace('กลุ่มเรียน ', '')));
    expect(numbers.length, `sections of ${SEEDED} this term`).toBeGreaterThanOrEqual(2);
    const renameBox = () => page.getByRole('dialog', { name: /^แก้ไขเลขกลุ่มเรียน / });

    await aRemovalSeenThenTheSave(page, {
      removalPath: SECTION,
      startRemoval: () => button(sectionCard(page, numbers[1]), 'ลบกลุ่มเรียน').click(),
      confirm: () => page.getByRole('button', { name: 'ลบกลุ่มเรียน', exact: true }).last().click(),
      openForm: () => button(sectionCard(page, numbers[0]), 'แก้ไขเลขกลุ่มเรียน').click(),
      save: async () => {
        const saving = await gate(page, SECTION, (r) => r.method() === 'PUT', { success: {} });
        await renameBox().getByLabel('เลขกลุ่มเรียน', { exact: true }).fill(`${numbers[0]}9`);
        await button(renameBox(), 'บันทึก').click();
        saving.open();
        await saving.answered;
      },
    });

    expect(
      await banner(page, /แก้ไขเลขกลุ่มเรียนเป็น .* เรียบร้อยแล้ว/),
      'the banner after the rename',
    ).toEqual({ refusal: 0, saved: 1 });
  });
});
