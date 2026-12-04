# -*- coding: utf-8 -*-
"""#356 จอที่อ่านระเบียนตาม id ใน URL — ระเบียนที่ไม่มีอยู่เป็นแถบแดงกับปุ่มกลับทุกจอ

    python mutation/356-a-record-that-is-not-there.py save
    python mutation/356-a-record-that-is-not-there.py <mutant>
    python mutation/356-a-record-that-is-not-there.py restore

ใบรับงาน `docs/acceptance/356-a-record-that-is-not-there.md`

    cd e2e && npx playwright test tests/356a-a-record-that-is-not-there.spec.js --reporter=line

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

## มัตแตนต์

ทุกตัวคือโค้ดก่อนแก้ของจอหนึ่ง ทำให้วิ่งได้ (#115) · ปุ่มของสิบสามจอกลุ่มเรียนเป็นคอมโพเนนต์เดียว `BackToTeaching` ซึ่งเป็นสมมติฐานของแถว (#104) มัตแตนต์จึงอยู่ที่จอ จอละตัว และยังอ้างชื่อคอมโพเนนต์ไว้ (`false &&`) ให้ import ไม่ค้างเปล่า (#101)

- `s356<จอ>` สิบสามตัว — จอกลุ่มเรียนไม่วาดปุ่มกลับหลังการอ่านแรกที่ไม่ได้วาดอะไร
- `s356behaviors` `s356criteria` `s356evidence` — จอลูกไม่วาดลิงก์กลับเมื่อไม่มีข้อมูล
- `s356edituserhidden` — `EditUser` ไม่ได้ถูกแก้ ปุ่มรายชื่อบนหัวนับเป็นปุ่มกลับตามคำตอบ ก · มัตแตนต์ซ่อนมันเฉพาะตอนที่ไม่มีบัญชีวาดอยู่ ซึ่งเป็นสถานะของแถว ถ้าซ่อนทุกสถานะ จะฆ่าทุกแถวที่ใช้ปุ่มนี้เป็นการจัด (`backToList` ที่ `openAccount` เรียก)
- `s356rubricbox` — เกณฑ์ rubric วาดกล่องเทาที่มีลิงก์อยู่ข้างใน แทนแถบแดงกับปุ่มข้างใต้ (โค้ดก่อนแก้ทั้งก้อน)

## ตารางคำทำนาย (เขียนก่อนกวาด 4 ธ.ค. 2569)

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `s356subjectStudents` `s356studentGroups` `s356courseOutcomes` `s356gradingWeights` `s356teachingPlan` `s356learningActivities` `s356activityScores` `s356learningDetails` `s356outcomeActivityMapping` `s356AssessmentCLO` `s356ContinuousImprove` | `356a` แถวของจอนั้น | `'a back button under the refusal'` | อีกสิบหกแถวของ `356a` · ไม่ได้รันสเปกอื่น: ไม่มีสเปกเก่าแถวไหนอ่านปุ่มนี้ (ค้นด้วยคำ *กลับไปที่รายวิชาที่สอน* พบแต่ `24a` `116a` ซึ่งอยู่ที่ `TeacherSection`) |
| `s356courseResults` `s356studentResults` | `356a` แถวของจอนั้น | `'a back button under the refusal'` | อีกสิบหกแถว |
| `s356behaviors` `s356criteria` `s356evidence` | `356a` แถวของจอนั้น | `'a back button under the refusal'` | อีกสิบหกแถว · `28a` `29a` `33a` ไม่ได้รัน — ลิงก์ในสาขาที่มีข้อมูลไม่ถูกแก้ |
| `s356edituserhidden` (เขียนหลังรอบแรก 4 ธ.ค. 2569 ก่อนกวาดตัวนี้) | `356a` *edit user* | `'a back button under the refusal'` | อีกสิบเจ็ดแถว · `303a` ทุกแถว (row 11 กดปุ่มหลังบัญชีวาดแล้ว) · `12a` ทุกแถว (row 1 เช่นเดียวกัน) |
| `s356rubricbox` | `356a` *rubric criteria* | `'the refusal said in red'` — กล่องเทาไม่มี `role="alert"` | อีกสิบหกแถว · `22a` ทุกแถว (อ่านคำปฏิเสธด้วย `getByText` ซึ่งกล่องเทาก็มี) |

## ปลายทาง — คำทำนาย (เขียนก่อนกวาด 4 ธ.ค. 2569 หลังการตรวจ)

ผู้ตรวจชี้ว่าแถว ⚙ อ้างสามอย่าง — แถบแดง ปุ่ม และที่ที่ปุ่มพาไป — แต่มัตแตนต์ข้างบนฆ่าแค่ที่ปุ่ม (#66) · ปลายทางได้มัตแตนต์ของตัวเอง ห้าตัว แต่ละตัวพาไปที่ที่มีอยู่จริงแต่ผิด ให้ตายที่ `waitForURL` ของแถว ไม่ใช่ที่จอที่หยุดวาด

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `s356teachingto` | `356a` สิบสามแถวของจอกลุ่มเรียน — คอมโพเนนต์เดียว จึงเป็นข้ออ้างว่าไปถึงสิบสามข้อ ไม่ใช่ข้อเดียวนับสิบสามครั้ง (#191) | `waitForURL` | อีกห้าแถว · `24a` `116a` ไม่ได้รัน — ปุ่มของ `TeacherSection` เขียนเองในไฟล์นั้น ไม่ได้ใช้คอมโพเนนต์นี้ |
| `s356behaviorsto` `s356criteriato` | `356a` แถวของจอนั้น | `waitForURL` | อีกสิบเจ็ดแถว |
| `s356evidenceto` | `356a` *evidence* | `waitForURL` | อีกสิบเจ็ดแถว |
| `s356rubricto` | `356a` *rubric criteria* | `waitForURL` | อีกสิบเจ็ดแถว · `22a` ไม่ได้รัน |
| `s356editusergoes` (เขียนหลังกวาดห้าตัวข้างบน ก่อนกวาดตัวนี้) | `356a` *edit user* | `waitForURL` | อีกสิบเจ็ดแถว · `303a` `12a` ทุกแถว — ผิดเฉพาะตอนไม่มีบัญชีวาดอยู่ |

ผลกวาด 4 ธ.ค. 2569: โค้ดสะอาดผ่าน 18 · `s356behaviorsto` `s356criteriato` `s356evidenceto` **ล้ม 1 ผ่าน 17** แถวของจอตัวเองที่ `waitForURL` ตามทำนาย · `s356teachingto` `s356rubricto` รอบแรก **ผ่าน 18** ผิดคำทำนาย: ที่หมายผิดคือ `/main` ซึ่งเชลล์ส่งต่อไปหน้าแรกของบทบาท — ของอาจารย์คือรายวิชาที่สอน ของกรรมการคือ rubric กลาง ซึ่งเป็นคำตอบที่ถูก มัตแตนต์จึงไม่ได้เปลี่ยนอะไร (#268) · แก้ที่หมายเป็น route ที่มีจริงและไม่ถูกส่งต่อ (`/teacher/teacherDashboard/1`, `/main/rubrics/1/criteria`) แล้วกวาดใหม่: `s356teachingto` **ล้ม 13 ผ่าน 5** สิบสามแถวของจอกลุ่มเรียน · `s356rubricto` **ล้ม 1 ผ่าน 17** — ทั้งคู่ที่ `waitForURL` ตามทำนาย · `s356editusergoes` กับ `356a` `303a` `12a` **ล้ม 1 ผ่าน 48** แถว *edit user* ที่ `waitForURL` ตามทำนาย · ทุกตัวผ่านประตูที่ถามต้นไม้

## มัตแตนต์เก่าที่ `356a` ไปถึง — คำทำนาย (เขียนก่อนกวาด 4 ธ.ค. 2569)

ประชากร: มัตแตนต์ใน `mutation/` ที่แก้ไฟล์ใดในสิบเจ็ดจอ หรือ `BackButton.js` `Notice.js` มี 369 ตัว · ถามเฉพาะตัวที่บรรทัด FROM แตะทางของการปฏิเสธ (`setLoading(false)`, `<Notice`, `refusal`, บรรทัดกำลังโหลด, `if (!data)`) — สิบสี่ตัว นับด้วย `anchors._module` ไม่ใช่ด้วยมือ · **อีก 355 ตัวไม่ได้ถาม และข้ออ้างว่าพวกมันไปไม่ถึง `356a` ยังไม่ได้วัด** — ตัวที่ทำให้ `setNotice` ของ catch เงียบจะฆ่าที่บรรทัดแถบแดง ซึ่งไม่ใช่สิ่งที่ตั๋วนี้เปลี่ยน

| มัตแตนต์ | `356a` ที่ควรตาย | ตายที่ | หมายเหตุ |
|---|---|---|---|
| `36:refusalkeepsloading` | *courseResults* | `'a back button under the refusal'` | `loading` ไม่ลงเมื่อถูกปฏิเสธ ปุ่มที่รอ `!loading` จึงไม่ขึ้น — ข้ออ้างของแถวเอง |
| `37:refusalkeepsloading` | *studentResults* | เช่นเดียวกัน | |
| `39:refusalkeepsloading` | *outcomeActivityMapping* | เช่นเดียวกัน | |
| `40:refusalkeepsloading` | *AssessmentCLO* | เช่นเดียวกัน | |
| `22:refusalasemptytable` | *rubric criteria* | `'the refusal said in red'` | การปฏิเสธกลายเป็นตารางว่าง |
| `34:gridopensempty` | *activityScores* | `'the refusal said in red'` — **หยุดทั้งจอ** | `useMemo` อ่าน `data` ที่เป็น null ระหว่างวาด · การฆ่าไม่ได้พิสูจน์อะไรของแถว |
| `141:rubriccriteriastalewins` | ไม่มี | — | ไม่มีการกระโดด |
| `149:closloadingline` `criterialoadingline` `behaviorsloadingline` `planloadingline` `activitiesloadingline` `evidenceloadingline` `improvementloadingline` | ไม่มี | — | บรรทัดกำลังโหลดขึ้นตลอดระหว่างโหลด ปุ่มรอ `!loading` ซึ่งไม่เปลี่ยน |

## ผลกวาด 4 ธ.ค. 2569

ทุกตัวผ่านประตูที่ถามต้นไม้ (#268) · โค้ดสะอาด `356a` ผ่าน 17 แล้วผ่าน 18 หลังเพิ่มแถว *edit user*

- มัตแตนต์ใหม่สิบหกตัวของจอกลุ่มเรียนและจอลูก — **ล้ม 1 ผ่าน 16** แต่ละตัวที่แถวของจอตัวเอง ที่ `'a back button under the refusal'` ตามทำนาย
- `s356rubricbox` กับ `356a` และ `22a` — **ล้ม 1 ผ่าน 26** แถว *rubric criteria* ที่ `'the refusal said in red'` · `22a` ผ่านทั้งสิบแถว ตามทำนาย
- `s356edituserhidden` กับ `356a` `303a` `12a` — รอบแรก **ผ่าน 49** ผิดคำทำนาย: มัตแตนต์ใช้ attribute `hidden` ซึ่ง class `flex` ของปุ่มทับ `display` ไว้ ปุ่มจึงยังขึ้น — มัตแตนต์ผิด ไม่ใช่แถว · แก้เป็น `style` แล้ว **ล้ม 1 ผ่าน 48** แถว *edit user* ที่ `'a back button under the refusal'` ตามทำนาย
- มัตแตนต์เก่าสิบสี่ตัว — ตรงตามทำนายทุกตัว: `36:` `37:` `39:` `40:refusalkeepsloading` ล้ม 1 ที่ `'a back button under the refusal'` (ข้ออ้างของแถวเอง) · `22:refusalasemptytable` ล้ม 1 ที่ `'the refusal said in red'` · `34:gridopensempty` ล้ม 1 ที่ `'the refusal said in red'` ซึ่งเป็นการหยุดทั้งจอ ไม่ได้พิสูจน์อะไร · `141:rubriccriteriastalewins` และ `149:` เจ็ดตัว ผ่าน 17
"""

from harness import main

FILES = {
    'students': 'frontend/src/pages/SubjectStudents.js',
    'groups': 'frontend/src/pages/StudentGroups.js',
    'clos': 'frontend/src/pages/CourseOutcomes.js',
    'weights': 'frontend/src/pages/GradingWeights.js',
    'plan': 'frontend/src/pages/TeachingPlan.js',
    'activities': 'frontend/src/pages/LearningActivities.js',
    'scores': 'frontend/src/pages/ActivityScores.js',
    'details': 'frontend/src/pages/LearningDetails.js',
    'mapping': 'frontend/src/pages/OutcomeActivityMapping.js',
    'assessment': 'frontend/src/pages/CloAssessment.js',
    'improvement': 'frontend/src/pages/ContinuousImprovement.js',
    'results': 'frontend/src/pages/SectionResults.js',
    'student': 'frontend/src/pages/StudentResults.js',
    'behaviors': 'frontend/src/pages/MeasurableBehaviors.js',
    'criteria': 'frontend/src/pages/AchievementCriteria.js',
    'evidence': 'frontend/src/pages/ActivityEvidence.js',
    'rubric': 'frontend/src/pages/RubricCriteria.js',
    'edituser': 'frontend/src/pages/EditUser.js',
    'back': 'frontend/src/components/BackButton.js',
}

DATA_BACK = '      {!loading && !data && <BackToTeaching />}\n'
DATA_NONE = '      {false && <BackToTeaching />}\n'
EARLY_BACK = '        {!loading && <BackToTeaching />}\n'
EARLY_NONE = '        {false && <BackToTeaching />}\n'
CHILD_BACK = '      {!loading && !data && (\n        <Link\n'
CHILD_NONE = '      {false && (\n        <Link\n'

MUTANTS = {
    's356subjectStudents': ('students', DATA_BACK, DATA_NONE),
    's356studentGroups': ('groups', DATA_BACK, DATA_NONE),
    's356courseOutcomes': ('clos', DATA_BACK, DATA_NONE),
    's356gradingWeights': ('weights', DATA_BACK, DATA_NONE),
    's356teachingPlan': ('plan', DATA_BACK, DATA_NONE),
    's356learningActivities': ('activities', DATA_BACK, DATA_NONE),
    's356activityScores': ('scores',
        '      {!loading && !list && <BackToTeaching />}\n',
        '      {false && <BackToTeaching />}\n'),
    's356learningDetails': ('details', DATA_BACK, DATA_NONE),
    's356outcomeActivityMapping': ('mapping', DATA_BACK, DATA_NONE),
    's356AssessmentCLO': ('assessment', DATA_BACK, DATA_NONE),
    's356ContinuousImprove': ('improvement', DATA_BACK, DATA_NONE),
    's356courseResults': ('results', EARLY_BACK, EARLY_NONE),
    's356studentResults': ('student', EARLY_BACK, EARLY_NONE),
    's356behaviors': ('behaviors', CHILD_BACK, CHILD_NONE),
    's356criteria': ('criteria', CHILD_BACK, CHILD_NONE),
    's356evidence': ('evidence', CHILD_BACK, CHILD_NONE),
    # Where each button lands is a claim of its row too (review, 4 December
    # 2569): a destination that is wrong but real, so the row dies at its
    # `waitForURL` and not at a page that stopped drawing. Not `/main`: the
    # shell hands that to the role's first page, which for a teacher is the
    # classes taught and for the committee the rubrics - the right answer, and
    # the first sweep of both passed every row (#268).
    's356teachingto': ('back',
        "      onClick={() => navigate('/teacher/teacherDashboard')}\n",
        "      onClick={() => navigate('/teacher/teacherDashboard/1')}\n"),
    's356behaviorsto': ('behaviors',
        '      {!loading && !data && (\n        <Link\n'
        '          to={`/teacher/teacherDashboard/${sectionId}/courseOutcomes`}\n',
        '      {!loading && !data && (\n        <Link\n'
        '          to={`/teacher/teacherDashboard/${sectionId}/learningActivities`}\n'),
    's356criteriato': ('criteria',
        '      {!loading && !data && (\n        <Link\n'
        '          to={`/teacher/teacherDashboard/${sectionId}/courseOutcomes`}\n',
        '      {!loading && !data && (\n        <Link\n'
        '          to={`/teacher/teacherDashboard/${sectionId}/learningActivities`}\n'),
    's356evidenceto': ('evidence',
        '      {!loading && !data && (\n        <Link\n'
        '          to={`/teacher/teacherDashboard/${sectionId}/learningActivities`}\n',
        '      {!loading && !data && (\n        <Link\n'
        '          to={`/teacher/teacherDashboard/${sectionId}/courseOutcomes`}\n'),
    's356rubricto': ('rubric',
        '        <Link\n'
        '          to="/main/rubrics"\n'
        '          className={BACK_BUTTON}\n'
        '        >\n',
        '        <Link\n'
        '          to="/main/rubrics/1/criteria"\n'
        '          className={BACK_BUTTON}\n'
        '        >\n'),
    # `EditUser`'s list button, sent somewhere real and wrong only while no
    # account is drawn, for `s356edituserhidden`'s reason.
    's356editusergoes': ('edituser',
        '          onClick={() => navigate(`${USERS}${listQuery(page, filters)}`)}\n',
        '          onClick={() => navigate(account ? `${USERS}${listQuery(page, filters)}` : "/main/programs")}\n'),
    's356rubricbox': ('rubric',
        '        <Notice notice={{ error: true, message: refusal }} />\n'
        '        <Link\n'
        '          to="/main/rubrics"\n'
        '          className={BACK_BUTTON}\n'
        '        >\n'
        '          <BackArrow />\n'
        '          กลับไปหน้าข้อมูล Rubric กลาง\n'
        '        </Link>\n',
        '        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">\n'
        '          <p className="text-sm text-slate-600">{refusal}</p>\n'
        '          <Link\n'
        '            to="/main/rubrics"\n'
        '            className={`mt-4 ${BACK_BUTTON}`}\n'
        '          >\n'
        '            <BackArrow />\n'
        '            กลับไปหน้าข้อมูล Rubric กลาง\n'
        '          </Link>\n'
        '        </div>\n'),
    # `EditUser` was not changed: the list button in its header is its back button
    # by the owner's answer, and was always drawn. Hiding it everywhere would also
    # stop every row that uses it to arrange something (`backToList`, which
    # `openAccount` calls from an account's page), so the mutant hides it only
    # while no account is drawn - the state this row is about.
    # A `hidden` attribute is not enough: the button's `flex` class sets
    # `display` over it, and the first sweep of this mutant passed every row.
    's356edituserhidden': ('edituser',
        '          type="button"\n'
        '          onClick={() => navigate(`${USERS}${listQuery(page, filters)}`)}\n',
        '          type="button"\n'
        '          style={account ? undefined : { display: "none" }}\n'
        '          onClick={() => navigate(`${USERS}${listQuery(page, filters)}`)}\n'),
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
