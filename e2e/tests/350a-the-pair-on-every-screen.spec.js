'use strict';

const { test, expect } = require('@playwright/test');

const { ACCOUNTS, IDS } = require('../support/accounts');
const { DEPARTMENTS, PROGRAMS, SUBJECT, PROGRAM, RUBRICS } = require('../../db/seed');
const { createPool } = require('../../db/pool');
const { E2E_SCHEMA } = require('../support/env');
const { signIn } = require('../support/auth');
const { hold } = require('../support/hold');
const { gate, isGet, isWrite } = require('../support/gate');
const { dismiss, panel } = require('../support/confirm-dialog');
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
 * #350 - what #339 left: its pair on the other thirteen screens, and the
 * read's half of it once a read has landed.
 *
 * 1. **A write's refusal, then a read's** (#339's answer ก, carried by the
 *    ticket to every screen whose `load` wrote its refusal over the banner).
 *    The read's refusal is said beside the write's, the write's first.
 * 2. **The pair, then a read that lands with a sentence** (the ticket's
 *    second half). The read's half has expired - #348's rule - and the
 *    write's has not been read, so the banner says the write's alone and the
 *    sentence is not said over it (#337).
 *
 * ## What each row is for
 *
 * One row per screen and half, because the rule is copied into each screen
 * and not shared (#83), and each row is the way in for its own copy's mutant
 * in `mutation/350-the-pair-on-every-screen.py` (#191).
 *
 * - **The card rows** (half 1) take `348a`'s way in - a removal refused behind
 *   the form's cover - and then refuse the reload that follows the form's
 *   save.
 * - **The administration rows, half 1** take `339a`'s way in on the five
 *   screens it did not measure: a removal held and its question put away, the
 *   form opened, the removal refused behind the cover, the form's save and
 *   its reload refused. `Departments.js`, `Programs.js` and `Users.js` have
 *   half 1 in `339a`.
 * - **The administration rows, half 2** need a removal and a read out at
 *   once, opened over by a form: the removal held, the screen's search box or
 *   curriculum filter moved (its read held), then the form - the **add**
 *   form, because a row's แก้ไข is not drawn while a read is out (#250's
 *   window, measured 3 December 2569) and the header's button is. A form
 *   cannot be saved while the removal is out (`busy`), which is why the
 *   read is a navigation and not a save's reload. The removal is refused and
 *   then the read, behind the cover, and the form's save lands with its
 *   sentence.
 * - **`Students.js`** has no removal and refuses a save behind the cover into
 *   the form's own box, so its write's refusal is the save's, said on the page
 *   once the form is put away, and its read is the register's filter.
 *
 * ## The settle point
 *
 * Every row waits for the dialog to go and for the read's answer, then
 * `SETTLE_MS` (#152's constant), and reads the banner once (#50).
 *
 * ## What this file does not say (#123)
 *
 * - **Half 2 on the card screens and `Students.js`** - no way in: a read that
 *   lands with a sentence follows a save, a save follows an opening, and an
 *   opening clears the banner (#349); the pair cannot be on it.
 * - **Half 2 on `Rubrics.js`** - no way in (3 December 2569): a committee
 *   member acts for one curriculum, so no filter is drawn; ถัดไป is disabled
 *   while the removal is out (#221); and no row is drawn while a read is.
 *   The line is copied there with that reason beside it.
 * - **The held sentence** (`Users.js`, `Offerings.js`) - the updater that says
 *   it when the dialog goes is unchanged, and no row builds the pair under it.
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

const READ_REFUSED = 'เรียกรายการใหม่ไม่ได้ เพื่อการทดสอบ #350';
const WRITE_REFUSED = 'ลบไม่ได้ เพื่อการทดสอบ #350';
const SETTLE_MS = 250;
const OUTCOME = 'PLO-1';

const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const dialog = (page) => page.getByRole('dialog');
const alerts = (page) => page.getByRole('alert').allTextContents();

async function settled(page) {
  await expect(dialog(page)).toHaveCount(0);
  await page.waitForTimeout(SETTLE_MS);
  return alerts(page);
}

// ---------------------------------------------------------------------------
// The card screens: half 1.

async function aRemovalBehindTheCoverThenTheReloadRefused(
  page,
  { removalPath, startRemoval, confirm, openForm, save },
) {
  const removal = await gate(page, removalPath, (r) => r.method() === 'DELETE', {
    refusal: WRITE_REFUSED,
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
  return settled(page);
}

function bothSaid(said) {
  expect(said, 'one banner').toHaveLength(1);
  expect(said[0], "the write's refusal and the read's, in that order").toBe(
    `${WRITE_REFUSED} ${READ_REFUSED}`,
  );
}

test.describe('half 1 on the card screens: a removal refused behind the cover, then the reload refused', () => {
  for (const screen of CARD_SCREENS) {
    test(`${screen.file}: both refusals are said`, async ({ page }) => {
      await signIn(page, ACCOUNTS.teacherOne);
      await screen.open(page);
      await expect(pencils(page).nth(1)).toBeVisible();

      const said = await aRemovalBehindTheCoverThenTheReloadRefused(page, {
        removalPath: screen.api,
        startRemoval: () => bins(page).nth(0).click(),
        confirm: 'ลบ',
        openForm: async () => {
          await pencils(page).nth(1).click();
          await expect(boxOf(page, screen.field)).toBeVisible();
        },
        save: async () => {
          const saving = await gate(page, screen.api, isWrite, { success: {} });
          const reload = await gate(page, screen.api, isGet, {
            refusal: READ_REFUSED,
          });
          await button(page, 'บันทึก').click();
          await saving.sent;
          saving.open();
          await saving.answered;
          await reload.sent;
          reload.open();
          await reload.answered;
        },
      });
      bothSaid(said);
    });
  }

  test('ActivityEvidence.js: both refusals are said', async ({ page }) => {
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
    const names = ['หนึ่ง-350a.pdf', 'สอง-350a.pdf'];
    for (const name of names) {
      await attach(page, {
        bytes: PDF_BYTES,
        name,
        type: 'good',
        description: name,
      });
      await expect(button(page, `แก้ไขหลักฐาน ${name}`)).toBeVisible();
    }

    const said = await aRemovalBehindTheCoverThenTheReloadRefused(page, {
      removalPath: /\/evidence\/\d+$/,
      startRemoval: () => button(page, `ลบหลักฐาน ${names[0]}`).click(),
      confirm: 'ลบ',
      openForm: () => button(page, `แก้ไขหลักฐาน ${names[1]}`).click(),
      // A real save - the multipart write is what the form sends, and
      // `hold()` takes the file out again - and its reload refused.
      save: async () => {
        const reload = await gate(page, /\/evidence$/, isGet, {
          refusal: READ_REFUSED,
        });
        await button(dialog(page), 'บันทึก').click();
        await reload.sent;
        reload.open();
        await reload.answered;
      },
    });
    bothSaid(said);
  });

  test('StudentGroups.js: both refusals are said', async ({ page }) => {
    await signIn(page, ACCOUNTS.teacherOne);
    const [sectionId] = await mySectionIds(page);
    await openGroups(page, sectionId);
    const names = await groupNames(page);
    expect(names.length, "groups on this term's กลุ่มเรียน").toBeGreaterThanOrEqual(2);
    const one = new RegExp(`^${GROUPS_API(sectionId)}/\\d+$`);
    const list = new RegExp(`^${GROUPS_API(sectionId)}$`);

    const said = await aRemovalBehindTheCoverThenTheReloadRefused(page, {
      removalPath: one,
      startRemoval: () => button(page, `ลบ ${names[0]}`).click(),
      confirm: 'ลบกลุ่ม',
      openForm: () => button(page, `เปลี่ยนชื่อ ${names[1]}`).click(),
      save: async () => {
        const rename = await gate(page, one, isWrite, { success: {} });
        const reload = await gate(page, list, isGet, { refusal: READ_REFUSED });
        await button(dialog(page), 'บันทึกชื่อ').click();
        await rename.sent;
        rename.open();
        await rename.answered;
        await reload.sent;
        reload.open();
        await reload.answered;
      },
    });
    bothSaid(said);
  });
});

// ---------------------------------------------------------------------------
// The administration screens: the pair built behind the cover.

/** Opens a row's own form through the read the pencil sends, and waits for บันทึก. */
async function openTheEditor(page, row) {
  await row.getByRole('button', { name: /^แก้ไข(?: |$)/ }).click();
  await expect(button(dialog(page), 'บันทึก')).toBeVisible();
}

/** A row's removal pressed and confirmed: the first enabled one on the table. */
function aRemoval(label, confirm) {
  return async (page) => {
    await page
      .getByRole('button', {
        name: new RegExp(`^${label}(?: |$)`),
        disabled: false,
      })
      .first()
      .click();
    await panel(page).getByRole('button', { name: confirm, exact: true }).click();
  };
}

/**
 * `348a`'s nine, with a removal each. `openForm` puts a form up ready to send,
 * `submit` is its button, `success` the body a gated save is answered with.
 */
const ADMIN_SCREENS = [
  {
    file: 'Departments.js',
    account: ACCOUNTS.facultyAdmin,
    open: (page) => departments.openDepartments(page),
    list: /^\/api\/departments$/,
    write: /^\/api\/departments\/[^/]+$/,
    openForm: (page) => openTheEditor(page, departments.departmentRow(page, DEPARTMENTS[0].id)),
    removal: aRemoval('ลบ', 'ลบภาควิชา'),
    removalPath: /^\/api\/departments\/[^/]+$/,
    navigate: searchFor('ค้นหาภาควิชา'),
    // Half 2 opens the add form: a row's แก้ไข is not drawn while the list's
    // read is out, the header's button is (#250's window, measured 3 December
    // 2569).
    add: async (page) => {
      await button(page, 'เพิ่มภาควิชา').click();
      await dialog(page).getByLabel('รหัสภาควิชา', { exact: true }).fill('Z9');
      await dialog(page).getByLabel('ชื่อภาควิชา (ไทย)', { exact: true }).fill('ภาควิชาของแถว #350');
    },
    pairIn339a: true,
  },
  {
    file: 'Programs.js',
    account: ACCOUNTS.departmentAdmin05,
    open: (page) => programs.openPrograms(page),
    list: /^\/api\/programs$/,
    write: /^\/api\/programs\/[^/]+$/,
    openForm: (page) => openTheEditor(page, programs.programRow(page, PROGRAMS[0].id)),
    removal: aRemoval('ลบ', 'ลบหลักสูตร'),
    removalPath: /^\/api\/programs\/[^/]+$/,
    navigate: searchFor('ค้นหาหลักสูตร'),
    add: async (page) => {
      await button(page, 'เพิ่มหลักสูตร').click();
      await dialog(page).getByLabel('รหัสหลักสูตร', { exact: true }).fill('0599');
      await dialog(page).getByLabel('ชื่อหลักสูตร (ไทย)', { exact: true }).fill('หลักสูตรของแถว #350');
    },
    pairIn339a: true,
  },
  {
    file: 'Subjects.js',
    account: ACCOUNTS.departmentAdmin05,
    open: (page) => subjects.openSubjects(page),
    list: /^\/api\/subjects$/,
    write: /^\/api\/subjects\/[^/]+$/,
    openForm: (page) => openTheEditor(page, subjects.subjectRow(page, SUBJECT.id)),
    removal: aRemoval('ลบ', 'ลบรายวิชา'),
    removalPath: /^\/api\/subjects\/[^/]+$/,
    navigate: searchFor('ค้นหารายวิชา'),
    add: (page) =>
      subjects.fillNewSubject(page, {
        subject_id: '01350350',
        subject_name_th: 'วิชาของแถว #350',
        subject_name_en: 'Row 350',
        credits: 3,
      }),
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
    removal: aRemoval('นำออก', 'นำออกจากหลักสูตร'),
    removalPath: /^\/api\/program-subjects\/[^/]+\/[^/]+$/,
    navigate: anotherCurriculum,
    // A curriculum filter is drawn only for more than one curriculum.
    half2Account: ACCOUNTS.departmentAdmin05,
    add: async (page) => {
      await pairs.openAddForm(page);
      const picker = pairs.cataloguePicker(page);
      const first = await picker.evaluate((select) =>
        [...select.options].map((o) => o.value).find((v) => v),
      );
      await picker.selectOption(first);
      await pairs.typePicker(page).selectOption('required');
    },
  },
  {
    file: 'Rubrics.js',
    account: ACCOUNTS.committee0501,
    open: (page) => rubrics.openRubrics(page),
    list: /^\/api\/rubrics$/,
    write: /^\/api\/rubrics\/\d+$/,
    openForm: (page) => openTheEditor(page, rubrics.rubricRow(page, RUBRICS[3].code)),
    removal: aRemoval('ลบ', 'ลบ Rubric'),
    removalPath: /^\/api\/rubrics\/\d+$/,
    // Half 2 has no way in here (3 December 2569): a committee member acts
    // for one curriculum, so no filter is drawn; ถัดไป is disabled while the
    // removal is out (#221); and while a read is out the rows - their ลบ
    // with them - are not drawn. `Rubrics.js` carries the reason.
    navigate: null,
    add: async (page) => {
      await rubrics.openAddForm(page);
      await page.getByPlaceholder(/เช่น RUB-/).fill('RUB-350');
      await page.getByPlaceholder('เช่น การนำเสนอผลงาน').fill('Rubric ของแถว #350');
      await page.getByPlaceholder('เช่น Presentation').fill('Row 350');
      await dialog(page).locator('input[type="number"]').fill('9');
    },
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
    removal: aRemoval('ลบ', 'ลบผลการเรียนรู้'),
    removalPath: /^\/api\/plos\/\d+$/,
    navigate: anotherCurriculum,
    half2Account: ACCOUNTS.departmentAdmin05,
    add: async (page) => {
      await button(page, 'เพิ่มผลการเรียนรู้').click();
      await page.getByPlaceholder(/เช่น PLO-1/).fill('PLO-350');
      await page.getByPlaceholder('สิ่งที่ผู้สำเร็จการศึกษาทำได้').fill('ผลของแถว #350');
      await dialog(page).locator('input[type="number"]').fill('9');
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
    write: /^\/api\/users$/,
    openForm: (page) =>
      users.fillNewAccount(page, {
        id: 'z350a',
        email: 'z350a@kmitl.ac.th',
        first: 'สามห้าศูนย์',
      }),
    // The status switch is this screen's write that answers on the banner;
    // its question is put away with Escape (`339a` row 3).
    removal: async (page) => {
      await users.statusSwitch(page, ACCOUNTS.teacherTwo).click();
      await panel(page).getByRole('button', { name: users.CONFIRM_STATUS, exact: true }).click();
    },
    removalPath: new RegExp(`^${users.statusPath(IDS.teacherTwo)}$`),
    navigate: searchFor('ค้นหาชื่อ อีเมล หรือรหัสผู้ใช้'),
    removalMethod: 'any',
    putAway: async (page) => {
      await page.keyboard.press('Escape');
      await panel(page).waitFor({ state: 'detached' });
    },
    pairIn339a: true,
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
    success: 'offering',
    removal: aRemoval('ยกเลิกการเปิด', 'ยกเลิกการเปิดรายวิชา'),
    removalPath: /^\/api\/offerings\/\d+$/,
    navigate: anotherCurriculum,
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

/** The screen's search box, given a word no row holds. */
function searchFor(label) {
  return (page) => page.getByRole('searchbox', { name: label, exact: true }).fill('ไม่มีคำนี้ 350');
}

/** The curriculum filter, moved to a curriculum other than the one it shows. */
async function anotherCurriculum(page) {
  const filter = page.locator('select').first();
  const other = await filter.evaluate((select) =>
    [...select.options].map((o) => o.value).find((v) => v && v !== select.value),
  );
  expect(other, 'a second หลักสูตร to filter to').toBeTruthy();
  await filter.selectOption(other);
}

/** The removal pressed, held at the route, and its question put away. */
async function aRemovalHeld(page, screen) {
  const removal = await gate(
    page,
    screen.removalPath,
    screen.removalMethod === 'any' ? isWrite : (r) => r.method() === 'DELETE',
    { refusal: WRITE_REFUSED },
  );
  await screen.removal(page);
  await removal.sent;
  if (screen.putAway) await screen.putAway(page);
  else await dismiss(page);
  return removal;
}

async function successOf(screen) {
  const success = screen.success ?? {};
  return success === 'offering' ? { offering: await anOffering() } : success;
}

test.describe('half 1 on the administration screens: a removal refused behind the cover, then the reload refused', () => {
  // `339a`'s rows 1 and 2, on the screens that had none: the form's own save
  // succeeds and its reload is refused.
  for (const screen of ADMIN_SCREENS.filter((s) => !s.pairIn339a)) {
    test(`${screen.file}: both refusals are said`, async ({ page }) => {
      await signIn(page, screen.account);
      await screen.open(page);
      const success = await successOf(screen);
      const removal = await aRemovalHeld(page, screen);
      await screen.openForm(page);
      removal.open();
      await removal.answered;
      await page.waitForTimeout(SETTLE_MS);
      await expect(dialog(page), 'the form, still up over the refusal').toHaveCount(1);

      const saving = await gate(page, screen.write, isWrite, { success });
      const reload = await gate(page, screen.list, isGet, {
        refusal: READ_REFUSED,
      });
      await button(dialog(page), screen.submit ?? 'บันทึก').click();
      await saving.sent;
      saving.open();
      await saving.answered;
      await reload.sent;
      reload.open();
      await reload.answered;
      bothSaid(await settled(page));
    });
  }
});

test.describe('half 2 on the administration screens: the pair behind the cover, then a save that lands', () => {
  // The removal held; a read the screen's own control sends, held; the form
  // opened over both. The removal is refused and then the read, behind the
  // cover - the pair - and the form's save then lands with its sentence.
  for (const screen of ADMIN_SCREENS.filter((s) => s.navigate)) {
    test(`${screen.file}: the read's half goes, the write's stays`, async ({ page }) => {
      await signIn(page, screen.half2Account ?? screen.account);
      await screen.open(page);
      const success = await successOf(screen);
      const removal = await aRemovalHeld(page, screen);
      const read = await gate(page, screen.list, isGet, {
        refusal: READ_REFUSED,
      });
      await screen.navigate(page);
      await read.sent;
      await (screen.add ?? screen.openForm)(page);
      removal.open();
      await removal.answered;
      read.open();
      await read.answered;
      await page.waitForTimeout(SETTLE_MS);
      await expect(dialog(page), 'the form, still up over the pair').toHaveCount(1);

      // The add's write goes to the list's own path; told from its reload by
      // the method.
      const saving = await gate(page, screen.add ? screen.list : screen.write, isWrite, {
        success,
      });
      const reread = page.waitForResponse(
        (a) => screen.list.test(new URL(a.url()).pathname) && a.request().method() === 'GET',
      );
      await button(dialog(page), screen.submit ?? 'บันทึก').click();
      await saving.sent;
      saving.open();
      await saving.answered;
      expect((await reread).ok(), "the save's reload").toBe(true);
      const said = await settled(page);
      expect(said, "the write's refusal alone, once the read has landed").toEqual([WRITE_REFUSED]);
    });
  }
});

// ---------------------------------------------------------------------------
// Students.js: half 1 through the save's own refusal and the filter.

test('Students.js: a save refused after ยกเลิก, then the filter refused: both are said', async ({
  page,
}) => {
  await signIn(page, ACCOUNTS.departmentAdmin05);
  await students.openRegister(page);
  await button(page, 'เพิ่มนักศึกษา').click();
  await page.getByLabel('รหัสนักศึกษา').fill('68350001');
  await page.getByLabel('ชื่อ', { exact: true }).fill('ทดสอบ');
  await page.getByLabel('นามสกุล', { exact: true }).fill('แถวของ #350');
  await dialog(page).getByLabel('หลักสูตร').selectOption(PROGRAM);

  const saving = await gate(page, /^\/api\/students$/, isWrite, {
    refusal: WRITE_REFUSED,
  });
  await button(dialog(page), 'บันทึก').click();
  await saving.sent;
  await button(dialog(page), 'ยกเลิก').click();
  await expect(dialog(page)).toHaveCount(0);
  saving.open();
  await saving.answered;
  await expect(page.getByText(WRITE_REFUSED), "the save's refusal, on the page").toBeVisible();

  const filter = page.getByLabel('หลักสูตร');
  const other = await filter
    .locator('option')
    .evaluateAll(
      (options, mine) => options.map((o) => o.value).find((v) => v && v !== mine),
      PROGRAM,
    );
  expect(other, 'a second หลักสูตร to filter to').toBeTruthy();
  const read = await gate(page, /^\/api\/students$/, isGet, {
    refusal: READ_REFUSED,
  });
  await filter.selectOption(other);
  await read.sent;
  read.open();
  await read.answered;
  bothSaid(await settled(page));
});
