'use strict';

const { test, expect } = require('@playwright/test');

const { ACCOUNTS } = require('../support/accounts');
const { DEPARTMENTS, PROGRAMS, SUBJECT, PROGRAM, RUBRICS } = require('../../db/seed');
const { createPool } = require('../../db/pool');
const { E2E_SCHEMA } = require('../support/env');
const { signIn } = require('../support/auth');
const { hold } = require('../support/hold');
const { gate, isGet, isWrite } = require('../support/gate');
const { CARD_SCREENS, pencils, bins, boxOf } = require('../support/card-screens');
const { PDF_BYTES, attach, evidencePath } = require('../support/evidence-screen');
const { mySectionIds } = require('../support/enrolment-screen');
const { API: GROUPS_API, openGroups, groupNames } = require('../support/groups-screen');
const departments = require('../support/departments-screen');
const programs = require('../support/programs-screen');
const subjects = require('../support/subjects-screen');
const pairs = require('../support/program-subjects-screen');
const rubrics = require('../support/rubrics-screen');
const plos = require('../support/plos-screen');
const offerings = require('../support/offerings-screen');
const students = require('../support/students-screen');
const users = require('../support/users-screen');

/**
 * #348 - a refusal that landed behind a form dialog, and the save pressed in
 * that dialog. The owner's answers of 2 December 2569, both ก:
 *
 * 1. **On the nine administration screens a read's refusal goes when a later
 *    read lands.** #337 put `shown?.error ? shown : said` in each `load`, so a
 *    refusal nobody had read was not written over by a save's sentence. That
 *    held a **read's** refusal too: the list it said could not be read has
 *    since been read, and the banner went on saying it could not, over a list
 *    drawn whole, instead of saying the save had worked. A read's refusal is
 *    marked `read: true` now and the updater keeps only the others - as the
 *    card screens' press does since #347.
 * 2. **On the card screens a removal's refusal stays until somebody reads it.**
 *    The save's press cleared the banner whole (`setNotice(null)`), which was
 *    #347's answer for a read's refusal and took a removal's with it - a
 *    removal refused behind the cover went unsaid. The press keeps it now, as
 *    `Offerings.js`' `onSection` has since #343. `ActivityEvidence.js` and
 *    `StudentGroups.js` are the same shape in code, which the owner's option
 *    named and the probe of 2 December 2569 measured (refusal 0, said 1 on
 *    both); they are fixed and held here with the five.
 *
 * ## What each row is for
 *
 * One row per screen, because the rule is copied into each screen and not
 * shared (#83), and each row is the way in for its own copy's mutant in
 * `mutation/348-a-refusal-behind-the-cover-and-the-next-save.py` (#191).
 *
 * - **The administration rows** build the read's refusal the way #348's probe
 *   did: a save whose answer is held while the person presses ยกเลิก and opens
 *   the form again, then its reload refused - behind the second opening's
 *   cover, the dialog still up. That opening's save then succeeds and its
 *   reload is answered by the server. What is read: the refusal is gone and
 *   the save's sentence is on the banner.
 * - **The card rows** build the removal's refusal the way #348b's probe did:
 *   ลบ confirmed, ยกเลิก on the confirmation while the removal is out (its
 *   ยกเลิก is never disabled, `ConfirmDialog.js`), a pencil, and the removal
 *   refused behind that form's cover. Its save then succeeds. What is read:
 *   the refusal is still on the banner, and the save's sentence is not - #337's
 *   updater on these screens keeps a refusal standing.
 *
 * ## The settle point
 *
 * Every row waits for the dialog to go and for the reload's answer, then
 * `SETTLE_MS` for the commit (#152's constant; it can decide, #52), and reads
 * the banner once. Both reads are counts taken once at that point and not
 * retrying matchers: the refusal is drawn the moment the dialog closes and the
 * sentence only when the reload lands, so a retrying read could pass in the
 * window between them on the broken screen (#50).
 *
 * ## What this file does not say (#123)
 *
 * - **A write's refusal on the administration screens** - #337's rule, kept, and
 *   `337a`'s rows with `mutation/337`'s re-aimed mutants.
 * - **A read's refusal cleared by the press on the five card screens** -
 *   `347a`'s rows. On `ActivityEvidence.js` and `StudentGroups.js` the mark
 *   their loads gained is held by no row: #347 measured the five.
 * - **`Offerings.js`' `keep` and the `held.said` updater on `Users.js` and
 *   `Offerings.js`** - changed with the rest, no row builds their way in.
 *
 * ## What this file writes
 *
 * The evidence row attaches two files to `teacher.one@`'s first Activity and
 * saves one of them for real; `hold()` takes them out. Every other write is
 * answered at the route.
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

/** The reload's refusal - worded so no screen could say it itself. */
const READ_REFUSED = 'เรียกรายการใหม่ไม่ได้ เพื่อการทดสอบ #348';
/** The removal's refusal, the same way. */
const REMOVAL_REFUSED = 'ลบไม่ได้ เพื่อการทดสอบ #348';
const SETTLE_MS = 250;
const SAVED = 'บันทึกข้อมูลเรียบร้อยแล้ว';
const OUTCOME = 'PLO-1';

const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const dialog = (page) => page.getByRole('dialog');

/** Opens a row's own form through the read the pencil sends, and waits for บันทึก. */
async function openTheEditor(page, row) {
  await row.getByRole('button', { name: /^แก้ไข(?: |$)/ }).click();
  await expect(button(dialog(page), 'บันทึก')).toBeVisible();
}

/**
 * The nine. `openForm` puts a form up ready to send, `submit` is its button,
 * `success` the body a gated save is answered with (what the handler reads out
 * of it), `saved` the sentence the save says once its reload has drawn.
 */
const ADMIN_SCREENS = [
  {
    file: 'Departments.js',
    account: ACCOUNTS.facultyAdmin,
    open: (page) => departments.openDepartments(page),
    list: /^\/api\/departments$/,
    write: /^\/api\/departments\/[^/]+$/,
    openForm: (page) => openTheEditor(page, departments.departmentRow(page, DEPARTMENTS[0].id)),
  },
  {
    file: 'Programs.js',
    account: ACCOUNTS.departmentAdmin05,
    open: (page) => programs.openPrograms(page),
    list: /^\/api\/programs$/,
    write: /^\/api\/programs\/[^/]+$/,
    openForm: (page) => openTheEditor(page, programs.programRow(page, PROGRAMS[0].id)),
  },
  {
    file: 'Subjects.js',
    account: ACCOUNTS.departmentAdmin05,
    open: (page) => subjects.openSubjects(page),
    list: /^\/api\/subjects$/,
    write: /^\/api\/subjects\/[^/]+$/,
    openForm: (page) => openTheEditor(page, subjects.subjectRow(page, SUBJECT.id)),
  },
  {
    file: 'ProgramSubjects.js',
    account: ACCOUNTS.committee0501,
    open: (page) => pairs.openProgramSubjects(page),
    list: /^\/api\/program-subjects$/,
    write: /^\/api\/program-subjects\/[^/]+\/[^/]+$/,
    openForm: async (page) => {
      await pairs.openEditor(page, SUBJECT.id);
      await expect(button(dialog(page), 'บันทึก')).toBeVisible();
    },
  },
  {
    file: 'Rubrics.js',
    account: ACCOUNTS.committee0501,
    open: (page) => rubrics.openRubrics(page),
    list: /^\/api\/rubrics$/,
    write: /^\/api\/rubrics\/\d+$/,
    openForm: (page) => openTheEditor(page, rubrics.rubricRow(page, RUBRICS[3].code)),
  },
  {
    file: 'Plos.js',
    account: ACCOUNTS.committee0501,
    open: (page) => plos.openPlos(page),
    list: /^\/api\/plos$/,
    write: /^\/api\/plos\/\d+$/,
    openForm: async (page) => {
      await plos.openEditor(page, OUTCOME);
      await expect(button(dialog(page), 'บันทึก')).toBeVisible();
    },
  },
  {
    file: 'Users.js',
    account: ACCOUNTS.facultyAdmin,
    open: async (page) => {
      await users.openUsers(page);
      await users.search(page, 'teacher');
      await expect(users.userRow(page, ACCOUNTS.teacherTwo)).toHaveCount(1);
    },
    list: /^\/api\/users$/,
    // The add, the list's one save (#303). Told from the reload by its method.
    write: /^\/api\/users$/,
    openForm: (page) =>
      users.fillNewAccount(page, { id: 'z348a', email: 'z348a@kmitl.ac.th', first: 'สามสี่แปด' }),
  },
  {
    file: 'Students.js',
    account: ACCOUNTS.departmentAdmin05,
    open: (page) => students.openRegister(page),
    list: /^\/api\/students$/,
    write: /^\/api\/students$/,
    openForm: async (page) => {
      await button(page, 'เพิ่มนักศึกษา').click();
      await page.getByLabel('รหัสนักศึกษา').fill('68348001');
      await page.getByLabel('ชื่อ', { exact: true }).fill('ทดสอบ');
      await page.getByLabel('นามสกุล', { exact: true }).fill('แถวของ #348');
      await dialog(page).getByLabel('หลักสูตร').selectOption(PROGRAM);
    },
    success: students.answerOfAnAddition({
      code: '68348001',
      first: 'ทดสอบ',
      last: 'แถวของ #348',
      program: PROGRAM,
    }),
    saved: 'บันทึกข้อมูลนักศึกษาเรียบร้อยแล้ว',
  },
  {
    file: 'Offerings.js',
    account: ACCOUNTS.committee0501,
    open: (page) => offerings.openOfferings(page),
    list: /^\/api\/offerings$/,
    write: /^\/api\/offerings$/,
    openForm: async (page) => {
      await offerings.openForm(page);
      await expect(
        offerings.subjectPicker(page).locator(`option[value="${SUBJECT.id}"]`),
      ).toHaveCount(1);
      await offerings.subjectPicker(page).selectOption(SUBJECT.id);
    },
    submit: 'เปิดรายวิชา',
    // `save` reads an Offering out of its answer and reads it back, so the
    // answer carries a real one (`203a`'s, for the same reason).
    success: 'offering',
  },
];

/** One Offering of the seed, for the crafted answer `Offerings.save` reads. */
async function anOffering() {
  const { rows } = await db.query(
    `SELECT o.id, o.subject_id, s.subject_name_th, o.academic_year, o.semester
       FROM semester_courses o
       JOIN subjects s ON s.subject_id = o.subject_id
      WHERE o.program_id = $1
      ORDER BY o.id ASC
      LIMIT 1`,
    [PROGRAM],
  );
  expect(rows, 'the seed should open at least one รายวิชา for this curriculum').toHaveLength(1);
  return rows[0];
}

/**
 * The banner, read once: how many times each sentence is on it. The saved
 * sentence is read as a substring, because `Users.js` and `Offerings.js` end it
 * with #247's *แถวนี้อยู่นอกรายการที่กรองอยู่* where the row saved is outside the
 * filter - the first run of 2 December 2569 read 0 on both with the right
 * sentence on the screen.
 */
async function banner(page, refusal, saved) {
  return {
    refusal: await page.getByText(refusal).count(),
    saved: await page.getByText(saved).count(),
  };
}

test.describe('the nine administration screens: a read refused behind the cover, then a save', () => {
  for (const screen of ADMIN_SCREENS) {
    test(`${screen.file}: the save that lands drops the read's refusal and says it saved`, async ({
      page,
    }) => {
      await signIn(page, screen.account);
      await screen.open(page);
      let success = screen.success ?? {};
      let saved = screen.saved ?? SAVED;
      if (success === 'offering') {
        const existing = await anOffering();
        success = { offering: existing };
        saved = `เปิดรายวิชา ${existing.subject_id} ${existing.subject_name_th}`;
      }
      const submit = screen.submit ?? 'บันทึก';

      // The first opening's save, held; ยกเลิก; the form again; then its
      // reload refused, behind the second opening's cover.
      await screen.openForm(page);
      const first = await gate(page, screen.write, isWrite, { success });
      const reload = await gate(page, screen.list, isGet, { refusal: READ_REFUSED });
      await button(dialog(page), submit).click();
      await first.sent;
      await button(dialog(page), 'ยกเลิก').click();
      await expect(dialog(page)).toHaveCount(0);
      await screen.openForm(page);
      first.open();
      await reload.sent;
      reload.open();
      await reload.answered;
      await page.waitForTimeout(SETTLE_MS);
      await expect(dialog(page), 'the second opening, still up').toHaveCount(1);

      // The second opening's save; its reload goes to the server.
      const second = await gate(page, screen.write, isWrite, { success });
      const reread = page.waitForResponse(
        (a) => screen.list.test(new URL(a.url()).pathname) && a.request().method() === 'GET',
      );
      await button(dialog(page), submit).click();
      await second.sent;
      second.open();
      await second.answered;
      expect((await reread).ok(), "the second save's reload").toBe(true);
      await expect(dialog(page)).toHaveCount(0);
      await page.waitForTimeout(SETTLE_MS);

      expect(await banner(page, READ_REFUSED, saved), 'the banner once the save has drawn').toEqual({
        refusal: 0,
        saved: 1,
      });
    });
  }
});

/** The removal refused behind the cover, then that form's own save. */
async function aRemovalHeldThenTheSave(page, { removalPath, startRemoval, confirm, openForm, save }) {
  const removal = await gate(page, removalPath, (r) => r.method() === 'DELETE', {
    refusal: REMOVAL_REFUSED,
  });
  await startRemoval();
  await button(page, confirm).click();
  await removal.sent;
  await button(page, 'ยกเลิก').click();
  await openForm();
  await expect(dialog(page)).toHaveCount(1);
  removal.open();
  await removal.answered;
  await page.waitForTimeout(SETTLE_MS);
  await expect(dialog(page), 'the form, still up over the refusal').toHaveCount(1);
  await save();
  await expect(dialog(page)).toHaveCount(0);
  await page.waitForTimeout(SETTLE_MS);
}

test.describe('the card screens: a removal refused behind the cover, then a save', () => {
  for (const screen of CARD_SCREENS) {
    test(`${screen.file}: the save keeps the removal's refusal`, async ({ page }) => {
      await signIn(page, ACCOUNTS.teacherOne);
      await screen.open(page);
      await expect(pencils(page).nth(1)).toBeVisible();

      await aRemovalHeldThenTheSave(page, {
        removalPath: screen.api,
        startRemoval: () => bins(page).nth(0).click(),
        confirm: 'ลบ',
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

      expect(await banner(page, REMOVAL_REFUSED, screen.saved), 'the banner after the save').toEqual({
        refusal: 1,
        saved: 0,
      });
    });
  }

  test("ActivityEvidence.js: the save keeps the removal's refusal", async ({ page }) => {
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
    const names = ['หนึ่ง-348a.pdf', 'สอง-348a.pdf'];
    for (const name of names) {
      await attach(page, { bytes: PDF_BYTES, name, type: 'good', description: name });
      await expect(button(page, `แก้ไขหลักฐาน ${name}`)).toBeVisible();
    }

    await aRemovalHeldThenTheSave(page, {
      removalPath: /\/evidence\/\d+$/,
      startRemoval: () => button(page, `ลบหลักฐาน ${names[0]}`).click(),
      confirm: 'ลบ',
      openForm: () => button(page, `แก้ไขหลักฐาน ${names[1]}`).click(),
      // A real save: the multipart write is what the form sends, and `hold()`
      // takes the file out again.
      save: () => button(dialog(page), 'บันทึก').click(),
    });

    expect(
      await banner(page, REMOVAL_REFUSED, 'บันทึกหลักฐานการประเมินแล้ว'),
      'the banner after the save',
    ).toEqual({ refusal: 1, saved: 0 });
  });

  test("StudentGroups.js: the rename's save keeps the removal's refusal", async ({ page }) => {
    await signIn(page, ACCOUNTS.teacherOne);
    const [sectionId] = await mySectionIds(page);
    await openGroups(page, sectionId);
    const names = await groupNames(page);
    // The precondition, asserted where it is used (#51): a group to remove and
    // another to rename.
    expect(names.length, "groups on this term's กลุ่มเรียน").toBeGreaterThanOrEqual(2);
    const one = new RegExp(`^${GROUPS_API(sectionId)}/\\d+$`);

    await aRemovalHeldThenTheSave(page, {
      removalPath: one,
      startRemoval: () => button(page, `ลบ ${names[0]}`).click(),
      confirm: 'ลบกลุ่ม',
      openForm: () => button(page, `เปลี่ยนชื่อ ${names[1]}`).click(),
      save: async () => {
        const rename = await gate(page, one, isWrite, { success: {} });
        await button(dialog(page), 'บันทึกชื่อ').click();
        await rename.sent;
        rename.open();
        await rename.answered;
      },
    });

    expect(await page.getByText(REMOVAL_REFUSED).count(), "the removal's refusal").toBe(1);
    expect(
      await page.getByText(/^เปลี่ยนชื่อกลุ่มเป็น /).count(),
      "the rename's sentence",
    ).toBe(0);
  });
});
