'use strict';

const { expect } = require('@playwright/test');
const { importCsv } = require('./import-panel');
const { untilDrawn } = require('./pager');
const { openAt } = require('./navigation');

/**
 * รายวิชาในหลักสูตร — #18, as a browser reaches it.
 *
 * Two things about this screen make its helpers different from #16's and they
 * are the same two the route file names. The key is a *pair*, so a row is found
 * by its subject code but named by both halves, and the form's programme half
 * is a control on an add and a frozen box on an edit. And the subject is chosen
 * out of a searched catalogue rather than typed, so every helper that fills the
 * add form has to wait for the search to have answered before there is anything
 * to choose.
 *
 * The pickers are located by an option only each of them has rather than by
 * their labels. `Field` wraps the control inside the `<label>`, so a select's
 * accessible name is its label *and* every option's text and the hint under it
 * — a name lookup would be matching the contents of the thing it is trying to
 * find. `option[value=…]` is stable and says which picker is meant.
 */

const PROGRAM_SUBJECTS = '/main/course-in-program';
const API = '/api/program-subjects';
const CATALOGUE_API = '/api/program-subjects/catalogue';

/** Waits for the list the screen asks for, whatever the answer turns out to be. */
function waitForList(page) {
  return page.waitForResponse(
    answer =>
      new URL(answer.url()).pathname === API && answer.request().method() === 'GET',
  );
}

/** Waits for the catalogue search the form makes as it is typed into. */
function waitForCatalogue(page) {
  return page.waitForResponse(
    answer => new URL(answer.url()).pathname === CATALOGUE_API,
  );
}

/**
 * Opens the screen and asserts the list a passing row is about to read, once it
 * is drawn.
 *
 * Row 4 of `18a` read the pager as 0 in a full run before #132 made this wait;
 * `pager.js`'s `untilDrawn` holds the reason, and since #135 the wait itself.
 */
async function openProgramSubjects(page) {
  const response = await openAt(page, PROGRAM_SUBJECTS, waitForList);
  expect(response.status()).toBe(200);
  return untilDrawn(page, response);
}

/** This screen's import, bound to the endpoint it posts to. */
const importProgramSubjects = (page, text, name = 'program-subjects.csv') =>
  importCsv(page, { path: `${API}/import`, text, name });

/**
 * One row of the table, found by the code in its first cell.
 *
 * By cell rather than by `hasText`, for `subjectRow`'s reason: the removal
 * dialog repeats a code in a sentence, and a row matched loosely would make a
 * count assertion true by accident.
 */
const pairRow = (page, subjectId) =>
  page
    .getByRole('row')
    .filter({ has: page.getByRole('cell', { name: subjectId, exact: true }) });

/** The columns, by what the table's header calls them. */
// The หลักสูตร column went on 17 พ.ย. 2569: the list is one curriculum's.
const CELL = { code: 0, name: 1, credits: 2, type: 3, status: 4 };

/**
 * The form's programme picker — the only select **in the form dialog** offering a
 * programme code. Scoped to the dialog since #322 (29 November 2569): the list is
 * drawn under the dialog now, and its own programme filter offers the same codes,
 * so the bare query found two (`234a`, `244a`, three reds on the first run).
 */
const programPicker = page =>
  page
    .getByRole('dialog')
    .getByRole('combobox')
    .filter({ has: page.locator('option[value="0501"]') });

/**
 * The list's own programme filter, drawn only when more than one is reached.
 *
 * By its label. Until 17 พ.ย. 2569 it was found by its *ทุกหลักสูตร* option, which the
 * owner's answer took away: the list is one curriculum's now, as Rubrics.js's
 * since #276. Found that way it would match nothing, and every `toHaveCount(0)`
 * on it would hold whether or not a filter were drawn (#50). The form's picker
 * carries the same label, which is safe on this screen alone: the form is drawn
 * **in place of** the list, so the two are never on the screen together.
 * Re-dated by #322 (29 November 2569): the form is a dialog over the list now,
 * so the two **are** on the screen together, and whether this query is still
 * unique while the dialog is open is unmeasured - the first run of #322 had no
 * red on it, which says only that no row read it there.
 */
const programFilter = page => page.getByRole('combobox', { name: 'หลักสูตร', exact: true });

/** The form's บังคับ/เลือก picker. */
const typePicker = page =>
  page.getByRole('dialog').getByRole('combobox').filter({ has: page.locator('option[value="required"]') });

/** The edit form's status picker, which is the way back from a deactivation. */
const statusPicker = page =>
  page.getByRole('dialog').getByRole('combobox').filter({ has: page.locator('option[value="active"]') });

/**
 * The add form's catalogue list.
 *
 * A `<select size={6}>`, which is a listbox rather than a combobox — that is
 * what tells it apart from the three pickers above without naming a class.
 */
const cataloguePicker = page => page.getByRole('listbox');

/** The values a picker offers, in the order it offers them. */
const offered = picker =>
  picker.locator('option').evaluateAll(options => options.map(option => option.value));

/** Opens *เพิ่มรายวิชา* and waits for the catalogue's first answer. */
async function openAddForm(page) {
  await Promise.all([
    waitForCatalogue(page),
    page.getByRole('button', { name: 'เพิ่มรายวิชา', exact: true }).click(),
  ]);
}

/** Types into the catalogue box and waits for the answer that search produces. */
async function searchCatalogue(page, term) {
  await Promise.all([
    waitForCatalogue(page),
    page.getByPlaceholder(/เช่น 01076105/).fill(term),
  ]);
}

/**
 * The read of one pair, which is what **identifies** the editor's own answer.
 *
 * `${API}/` is the prefix of four GET routes — `/programs`, `/catalogue`,
 * `/import-template` and the pair itself — and this screen asks the catalogue
 * one as the form is typed into, so a waiter written as that prefix can be
 * handed a search's answer instead (#218's species, found by the census in
 * `list-reads.test.js` on 19 Oct 2569). Two segments is what tells the pair
 * from the three singles; their shape is `ADR-0001`'s business and not this
 * matcher's.
 */
const ONE_PAIR = /^\/api\/program-subjects\/[^/]+\/[^/]+$/;

const isOnePair = url => ONE_PAIR.test(new URL(url).pathname);

/** Opens the editor on one row and waits for the pair to be read back. */
async function openEditor(page, subjectId) {
  await Promise.all([
    page.waitForResponse(
      answer => isOnePair(answer.url()) && answer.request().method() === 'GET',
    ),
    pairRow(page, subjectId).getByRole('button', { name: 'แก้ไข' }).click(),
  ]);
  await expect(page.getByRole('heading', { name: 'แก้ไขรายวิชาในหลักสูตร' })).toBeVisible();
}

/** Presses *บันทึก* and waits for the list the save reloads. */
async function save(page) {
  const [reloaded] = await Promise.all([
    waitForList(page),
    page.getByRole('button', { name: 'บันทึก' }).click(),
  ]);
  return reloaded;
}

/** Presses *นำออก* on a row; the dialog is left open for the caller to answer. */
const startRemoval = (page, subjectId) =>
  pairRow(page, subjectId).getByRole('button', { name: 'นำออก' }).click();

/** Answers the removal dialog and waits for the list it reloads. */
async function confirmRemoval(page) {
  const [reloaded] = await Promise.all([
    waitForList(page),
    page.getByRole('button', { name: 'นำออกจากหลักสูตร' }).click(),
  ]);
  return reloaded;
}

/**
 * The subject codes the table is showing, in the order it draws them.
 *
 * Scoped to the list's own table by a column only it has: once an import has
 * been refused there are two tables on the screen, and the report's first
 * column is line numbers.
 */
const listedCodes = page =>
  page
    .locator('table')
    .filter({ hasText: 'หน่วยกิต' })
    .locator('tbody tr td:first-child')
    .allInnerTexts();

/**
 * Narrows the list to one curriculum through the screen's own filter.
 *
 * Needed rather than convenient: an administrator reaches every curriculum
 * under them and the list is ten to a page in `program_id, subject_id` order,
 * so a row of the second curriculum is not on the first page.
 */
async function filterTo(page, programId) {
  await Promise.all([
    waitForList(page),
    programFilter(page).selectOption(programId),
  ]);
}

/**
 * Steps to the next page and waits for the rows it fetches to be drawn.
 *
 * `18b` reads the codes on the line after this, once and without retrying -
 * before #135 that read could land between the answer and the drawing.
 */
async function nextPage(page) {
  const [response] = await Promise.all([
    waitForList(page),
    page.getByRole('button', { name: 'ถัดไป' }).click(),
  ]);
  expect(response.status()).toBe(200);
  return untilDrawn(page, response);
}

module.exports = {
  PROGRAM_SUBJECTS,
  API,
  CATALOGUE_API,
  CELL,
  waitForList,
  waitForCatalogue,
  openProgramSubjects,
  importProgramSubjects,
  pairRow,
  programPicker,
  programFilter,
  typePicker,
  statusPicker,
  cataloguePicker,
  offered,
  openAddForm,
  searchCatalogue,
  isOnePair,
  openEditor,
  save,
  startRemoval,
  confirmRemoval,
  listedCodes,
  filterTo,
  nextPage,
};
