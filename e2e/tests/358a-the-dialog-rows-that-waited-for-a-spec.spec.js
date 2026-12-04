'use strict';

const { test, expect } = require('@playwright/test');

const { ACCOUNTS } = require('../support/accounts');
const { SUBJECT, PROGRAM } = require('../../db/seed');
const { signIn } = require('../support/auth');
const { gate, isWrite } = require('../support/gate');
const { dismiss, panel } = require('../support/confirm-dialog');
const { CARD_SCREENS, pencils, boxOf } = require('../support/card-screens');
const { PDF_BYTES, evidencePath } = require('../support/evidence-screen');
const { createPool } = require('../../db/pool');
const { E2E_SCHEMA } = require('../support/env');
const pairs = require('../support/program-subjects-screen');
const plos = require('../support/plos-screen');
const rubrics = require('../support/rubrics-screen');
const criteria = require('../support/rubric-criteria-screen');
const students = require('../support/students-screen');

/**
 * #358 - the rows of the form-dialog sheets (322-334) that waited for a spec:
 * `321a` rows 3-5 on the screens that never had them. Their steps columns said
 * *ต้องถือคำตอบของการบันทึกไว้ - คนทำไม่ได้* and *รอแถวอย่าง `321a`*, with no
 * ticket to take them (#119).
 *
 * ## What each row is for
 *
 * One row per screen per claim, because each screen holds its own copy of the
 * lines (#83) and each row is the way in for its own copy's mutant in
 * `mutation/358-the-dialog-rows-that-waited-for-a-spec.py` (#191).
 *
 * - **Escape while this opening's save is out** (#319's rule as #336 left it):
 *   Escape does nothing while the save is out and puts the dialog away once it
 *   has answered.
 * - **Escape in another opening** (#336): the save is held, ยกเลิก (free while
 *   a save is out, #228), the form opened again - a new opening, whose own save
 *   is not out - and Escape puts it away.
 * - **The refusal wins** (#337), on the administration screens: a removal
 *   confirmed, its question put away while its write is out (#204, #217), the
 *   form opened, the removal refused behind the cover, then the form's save
 *   succeeds. The refusal is on the banner and the save's sentence is not. On
 *   the card screens, `ActivityEvidence.js` and `StudentGroups.js` this way in
 *   is `348a`'s card rows, which read the same two counts.
 *
 * ## What this file does not say (#123)
 *
 * - **Whether the dialog looks right** - the walked rows of each sheet.
 * - **The refusal on `Students.js`** - the screen has no removal and no edit,
 *   and a refusal of a save whose opening has gone is said by nobody
 *   (`if (showing.current === sent) refuse(error)`), so there is no refusal to
 *   land behind the cover. Sheet 324 carries the row as a net with that reason.
 *
 * Every write is answered at the route (`gate`), so the file needs no `hold()`.
 */

const SAVED = 'บันทึกข้อมูลเรียบร้อยแล้ว';
const SETTLE_MS = 250;
const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const dialog = (page) => page.getByRole('dialog');

/** Opens a row's own form and waits for บันทึก. */
async function viaPencil(page, row) {
  await row.getByRole('button', { name: /^แก้ไข(?: |$)/ }).click();
  await expect(button(dialog(page), 'บันทึก')).toBeVisible();
}

/**
 * The eleven. `openForm` puts a form up ready to send, `write` matches its
 * save, `submit` names its button. `removal`, on the five administration
 * screens that have one, is the row's bin, the confirmation's button and the
 * removal's path.
 */
const SCREENS = [
  {
    sheet: 322,
    file: 'ProgramSubjects.js',
    account: ACCOUNTS.committee0501,
    open: (page) => pairs.openProgramSubjects(page),
    openForm: async (page) => {
      await pairs.openEditor(page, SUBJECT.id);
      await expect(button(dialog(page), 'บันทึก')).toBeVisible();
    },
    write: /^\/api\/program-subjects\/[^/]+\/[^/]+$/,
    removal: (page) => pairs.pairRow(page, SUBJECT.id).getByRole('button', { name: 'นำออก' }),
    confirm: 'นำออกจากหลักสูตร',
  },
  {
    sheet: 323,
    file: 'Plos.js',
    account: ACCOUNTS.committee0501,
    open: (page) => plos.openPlos(page),
    openForm: async (page) => {
      await plos.openEditor(page, 'PLO-1');
      await expect(button(dialog(page), 'บันทึก')).toBeVisible();
    },
    write: /^\/api\/plos\/\d+$/,
    removal: (page) => plos.ploRow(page, 'PLO-1').getByRole('button', { name: /^ลบ/ }),
  },
  {
    sheet: 324,
    file: 'Students.js',
    account: ACCOUNTS.departmentAdmin05,
    open: (page) => students.openRegister(page),
    openForm: async (page) => {
      await button(page, 'เพิ่มนักศึกษา').click();
      await page.getByLabel('รหัสนักศึกษา').fill('68358001');
      await page.getByLabel('ชื่อ', { exact: true }).fill('ทดสอบ');
      await page.getByLabel('นามสกุล', { exact: true }).fill('แถวของ #358');
      await dialog(page).getByLabel('หลักสูตร').selectOption(PROGRAM);
    },
    write: /^\/api\/students$/,
  },
  {
    sheet: 327,
    file: 'RubricCriteria.js',
    account: ACCOUNTS.committee0501,
    open: async (page) => {
      await rubrics.openRubrics(page);
      await criteria.openCriteriaVia(page, rubrics.rubricRow(page, 'RUB-01'));
    },
    openForm: (page) => viaPencil(page, page.locator('table tbody tr').first()),
    write: /^\/api\/rubrics\/\d+\/criteria\/\d+$/,
    removal: (page) => page.locator('table tbody tr').first().getByRole('button', { name: /^ลบ/ }),
  },
  {
    sheet: 328,
    file: 'Rubrics.js',
    account: ACCOUNTS.committee0501,
    open: (page) => rubrics.openRubrics(page),
    openForm: (page) => viaPencil(page, rubrics.rubricRow(page, 'RUB-04')),
    write: /^\/api\/rubrics\/\d+$/,
    removal: (page) => rubrics.rubricRow(page, 'RUB-04').getByRole('button', { name: /^ลบ/ }),
  },
  ...CARD_SCREENS.map((screen) => ({
    sheet: { 'CourseOutcomes.js': 329, 'MeasurableBehaviors.js': 330, 'AchievementCriteria.js': 331, 'LearningActivities.js': 332, 'TeachingPlan.js': 333 }[screen.file],
    file: screen.file,
    account: ACCOUNTS.teacherOne,
    open: async (page) => {
      await screen.open(page);
      await expect(pencils(page).nth(0)).toBeVisible();
    },
    openForm: async (page) => {
      await pencils(page).nth(0).click();
      await expect(boxOf(page, screen.field)).toBeVisible();
    },
    write: screen.api,
  })),
  {
    sheet: 334,
    file: 'ActivityEvidence.js',
    account: ACCOUNTS.teacherOne,
    open: async (page) => {
      const { section_id: sectionId, id } = await firstActivity();
      await page.goto(evidencePath(sectionId, id));
      await expect(button(page, 'แนบหลักฐาน')).toBeVisible();
    },
    openForm: async (page) => {
      await button(page, 'แนบหลักฐาน').click();
      await dialog(page).locator('input[type="file"]').setInputFiles({
        name: 'แถว-358a.pdf',
        mimeType: 'application/pdf',
        buffer: PDF_BYTES,
      });
    },
    write: /\/evidence$/,
    submit: 'แนบหลักฐาน',
  },
];

const db = createPool({ schema: E2E_SCHEMA });
test.afterAll(async () => {
  await db.end();
});

/** teacher.one's first Activity, asked as `348a` asks it. */
async function firstActivity() {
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
  return rows[0];
}

for (const screen of SCREENS) {
  test.describe(`${screen.file} (sheet ${screen.sheet})`, () => {
    test.beforeEach(async ({ page }) => {
      await signIn(page, screen.account);
      await screen.open(page);
    });

    test('Escape does nothing while the save is out, and puts the dialog away once it has answered', async ({
      page,
    }) => {
      const submit = screen.submit ?? 'บันทึก';
      await screen.openForm(page);
      const write = await gate(page, screen.write, isWrite, { refusal: `ปฏิเสธเพื่อ #358 ${screen.file}` });
      await button(dialog(page), submit).click();
      await write.sent;

      await page.keyboard.press('Escape');
      await page.waitForTimeout(SETTLE_MS);
      await expect(dialog(page), 'Escape while the save is out').toHaveCount(1);

      write.open();
      await write.answered;
      await expect(button(dialog(page), 'ยกเลิก')).toBeEnabled();
      await page.keyboard.press('Escape');
      await expect(dialog(page), 'Escape once it has answered').toHaveCount(0);
    });

    test("Escape puts away another opening while the first opening's save is out", async ({ page }) => {
      const submit = screen.submit ?? 'บันทึก';
      await screen.openForm(page);
      const write = await gate(page, screen.write, isWrite, { refusal: `ปฏิเสธเพื่อ #358 ${screen.file}` });
      await button(dialog(page), submit).click();
      await write.sent;
      await button(dialog(page), 'ยกเลิก').click();
      await expect(dialog(page)).toHaveCount(0);

      await screen.openForm(page);
      await page.keyboard.press('Escape');
      await expect(dialog(page), 'Escape in a form whose own save is not out').toHaveCount(0);

      write.open();
      await write.answered;
    });

    if (screen.removal) {
      test("a removal refused behind the dialog outlives the dialog's save", async ({ page }) => {
        const REFUSED = `ลบไม่ได้ เพื่อ #358 ${screen.file}`;
        await screen.removal(page).click();
        const removal = await gate(page, screen.write, (r) => r.method() === 'DELETE', { refusal: REFUSED });
        await panel(page).getByRole('button', { name: screen.confirm ?? /^ลบ/ }).click();
        await removal.sent;
        await dismiss(page);
        await screen.openForm(page);
        removal.open();
        await removal.answered;
        await page.waitForTimeout(SETTLE_MS);
        await expect(dialog(page), 'the form, still up over the refusal').toHaveCount(1);

        const saving = await gate(page, screen.write, (r) => r.method() === 'PUT', { success: {} });
        await button(dialog(page), 'บันทึก').click();
        await saving.sent;
        saving.open();
        await saving.answered;
        await expect(dialog(page)).toHaveCount(0);
        await expect(page.getByText('กำลังโหลด…')).toHaveCount(0);
        await page.waitForTimeout(SETTLE_MS);

        // Read once, at the settle point, both counts (#50).
        expect(
          {
            refusal: await page.getByText(REFUSED).count(),
            saved: await page.getByText(SAVED).count(),
          },
          'the banner once the save has drawn',
        ).toEqual({ refusal: 1, saved: 0 });
      });
    }
  });
}
