'use strict';

const { test, expect } = require('@playwright/test');

const { ACCOUNTS } = require('../support/accounts');
const { signIn } = require('../support/auth');
const { mySectionIds } = require('../support/enrolment-screen');
const { DASHBOARD } = require('../support/teaching-screen');
const { EDIT } = require('../support/users-screen');

/**
 * #356 - a screen that reads its record by the id in the address, opened on an
 * id that names nothing, draws a red bar with the server's sentence and a back
 * button below it: `TeacherSection`'s shape, which the owner chose for every
 * such screen on 3 December 2569 (#338 ข้อ 4, ก).
 *
 * Where each back button goes is the owner's answer of 4 December 2569 and the
 * sheet's per-screen table:
 *
 * - the thirteen class screens whose only id is `:sectionId` go to the teaching
 *   dashboard, as `TeacherSection` does (answer ก) - the refusal is about the
 *   class, and the class's own page would refuse the same way;
 * - the three screens one level further down go to the list they hang from,
 *   which is where the back button they draw over their data already goes;
 * - the rubric's criteria go to the rubrics, as before - what changed there is
 *   the grey box around the sentence;
 * - `EditUser`'s header list button counts as its back button (answer ก), so
 *   nothing on that screen changed; its row is here because no row read that
 *   button in the refusal state, and the answer is held by the row and not by
 *   the code staying as it was.
 *
 * Each row asks three things in the order a person meets them: the sentence is
 * said as a refusal, the back button is there, and pressing it arrives where
 * the table says. No row asks *where* on the screen the button sits; that is
 * the sheet's walked row.
 */

const NOWHERE = 99999999;

const CLASS_SCREENS = [
  'subjectStudents',
  'studentGroups',
  'courseOutcomes',
  'gradingWeights',
  'teachingPlan',
  'learningActivities',
  'activityScores',
  'learningDetails',
  'courseResults',
  'studentResults',
  'outcomeActivityMapping',
  'AssessmentCLO',
  'ContinuousImprove',
];

const TO_TEACHING = 'กลับไปที่รายวิชาที่สอน';

/**
 * A link of the screen's own, not the menu's or the breadcrumb's: inside a
 * class both of those carry a link named for the list a child screen hangs
 * from (#109), and both are a `<nav>`.
 */
const ownLink = (page, name) =>
  page.getByRole('link', { name, exact: true }).and(page.locator('a:not(nav a)'));

/** The refusal, the button, the press and the arrival. */
async function backFromNowhere(page, url, back, arrival) {
  await page.goto(url);
  await expect(page.getByRole('alert'), 'the refusal said in red').toBeVisible();
  await expect(back, 'a back button under the refusal').toBeVisible();
  await back.click();
  await page.waitForURL(arrival);
}

for (const segment of CLASS_SCREENS) {
  test(`${segment}: a class that is not there goes back to the classes taught`, async ({ page }) => {
    await signIn(page, ACCOUNTS.teacherOne);
    await backFromNowhere(
      page,
      `${DASHBOARD}/${NOWHERE}/${segment}`,
      page.getByRole('button', { name: TO_TEACHING, exact: true }),
      url => url.pathname === DASHBOARD,
    );
  });
}

const CHILD_SCREENS = [
  { name: 'behaviors', below: 'courseOutcomes', tail: `courseOutcomes/${NOWHERE}/behaviors`, back: 'ผลการเรียนรู้รายวิชา' },
  { name: 'criteria', below: 'courseOutcomes', tail: `courseOutcomes/${NOWHERE}/criteria`, back: 'ผลการเรียนรู้รายวิชา' },
  { name: 'evidence', below: 'learningActivities', tail: `learningActivities/${NOWHERE}/evidence`, back: 'กิจกรรมการเรียนรู้ในรายวิชา' },
];

for (const screen of CHILD_SCREENS) {
  test(`${screen.name}: a record that is not there goes back to ${screen.below}`, async ({ page }) => {
    await signIn(page, ACCOUNTS.teacherOne);
    const [section] = await mySectionIds(page);
    await backFromNowhere(
      page,
      `${DASHBOARD}/${section}/${screen.tail}`,
      ownLink(page, screen.back),
      url => url.pathname === `${DASHBOARD}/${section}/${screen.below}`,
    );
  });
}

test('rubric criteria: a rubric that is not there goes back to the rubrics', async ({ page }) => {
  await signIn(page, ACCOUNTS.committee0501);
  await backFromNowhere(
    page,
    `/main/rubrics/${NOWHERE}/criteria`,
    ownLink(page, 'กลับไปหน้าข้อมูล Rubric กลาง'),
    url => url.pathname === '/main/rubrics',
  );
});

test('edit user: an account that is not there goes back to the list', async ({ page }) => {
  await signIn(page, ACCOUNTS.systemAdmin);
  await backFromNowhere(
    page,
    `${EDIT}nobody356`,
    page.getByRole('button', { name: 'แสดงรายชื่อผู้ใช้งานทั้งหมด', exact: true }),
    url => url.pathname === '/main/users',
  );
});
