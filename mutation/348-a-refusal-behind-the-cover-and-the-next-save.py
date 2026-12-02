# -*- coding: utf-8 -*-
"""#348 คำปฏิเสธที่ค้างหลังผ้าคลุม กับการบันทึกครั้งถัดไป — เก้าจอผู้ดูแล และเจ็ดจอแบบการ์ด

    python mutation/348-a-refusal-behind-the-cover-and-the-next-save.py save
    python mutation/348-a-refusal-behind-the-cover-and-the-next-save.py <mutant>
    python mutation/348-a-refusal-behind-the-cover-and-the-next-save.py restore

คำตอบของเจ้าของงาน 2 ธ.ค. 2569 บน #348 คือ **ก.** ทั้งสองข้อ · ใบรับงาน `docs/acceptance/348-a-refusal-behind-the-cover-and-the-next-save.md`

    cd e2e && npx playwright test tests/348a-a-refusal-behind-the-cover-and-the-next-save.spec.js --reporter=line

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

## มัตแตนต์

ทั้งสิบหกตัวคือตัวเลือกที่เจ้าของงานไม่เลือก ทำให้วิ่งได้ (#48) · บรรทัดลอกกันทุกจอ ไม่ได้ใช้ร่วม จึงจอละตัว (#83)

- **`s348<จอ>keepsread`** เก้าตัว ข้อ 1 ตัวเลือก ข.: updater ของ #337 ใน `load` เก็บคำปฏิเสธ**ทุกคำ** รวมคำของการอ่าน เหมือนก่อน #348 · ยึดบรรทัด `said` บรรทัดเดียว ส่วน `held.said` ของ `Users.js` กับ `Offerings.js` ไม่มีแถวใดสร้างทางเข้า จึงไม่มีตัวกลาย
- **`s348<จอ>clearsremoval`** เจ็ดตัว ข้อ 2 ตัวเลือก ข.: การกดบันทึกล้างแถบทั้งแถบ (`setNotice(null)`) เหมือนก่อน #348 · ห้าจอการ์ด กับ `ActivityEvidence.js` และ `StudentGroups.js` ซึ่งรูปเดียวกันในโค้ด

## ตารางคำทำนาย (เขียนก่อนกวาด 2 ธ.ค. 2569)

กวาดกับ `348a` และแฟ้มที่อ่านบรรทัดเดียวกัน: `203a 337a 347a 151a 238a` · แถวของ `348a` ตายที่ `expect(await banner(...)).toEqual(...)` ทุกแถว ยกเว้น `StudentGroups.js` ที่ตายที่ *the removal's refusal*

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `s348departmentskeepsread` | `348a` *Departments.js: the save that lands drops the read's refusal* | *the banner once the save has drawn* — `{ refusal: 1, saved: 0 }` | แถวอื่นของ `348a` · `203a` (การอ่านที่ถูกปฏิเสธไม่ถึง updater) · `337a` (คำปฏิเสธของการเขียนถูกเก็บทั้งสองทาง) · `151a 238a` (ไม่มีแถวใดถือคำปฏิเสธของการอ่านไว้ตอนที่การอ่านถัดไปลง) |
| `s348programskeepsread` | `348a` *Programs.js: …* | เหมือนข้างบน | เหมือนข้างบน |
| `s348subjectskeepsread` | `348a` *Subjects.js: …* | เหมือนข้างบน | เหมือนข้างบน |
| `s348pairskeepsread` | `348a` *ProgramSubjects.js: …* | เหมือนข้างบน | เหมือนข้างบน |
| `s348rubricskeepsread` | `348a` *Rubrics.js: …* | เหมือนข้างบน | เหมือนข้างบน |
| `s348ploskeepsread` | `348a` *Plos.js: …* | เหมือนข้างบน | เหมือนข้างบน |
| `s348userskeepsread` | `348a` *Users.js: …* | เหมือนข้างบน | เหมือนข้างบน |
| `s348studentskeepsread` | `348a` *Students.js: …* | เหมือนข้างบน | เหมือนข้างบน |
| `s348offeringskeepsread` | `348a` *Offerings.js: …* | เหมือนข้างบน | เหมือนข้างบน |
| `s348closclearsremoval` | `348a` *CourseOutcomes.js: the save keeps the removal's refusal* | *the banner after the save* — `{ refusal: 0, saved: 1 }`: แถบว่างตอนกด updater ของ #337 จึงพูดประโยคสำเร็จ | แถวอื่นของ `348a` · `347a` (ตัวกลายล้างคำปฏิเสธของการอ่านเหมือนโค้ด) · `151a` |
| `s348criteriaclearsremoval` | `348a` *AchievementCriteria.js: …* | เหมือนข้างบน | เหมือนข้างบน |
| `s348behaviorsclearsremoval` | `348a` *MeasurableBehaviors.js: …* | เหมือนข้างบน | เหมือนข้างบน |
| `s348planclearsremoval` | `348a` *TeachingPlan.js: …* | เหมือนข้างบน | เหมือนข้างบน |
| `s348activitiesclearsremoval` | `348a` *LearningActivities.js: …* | เหมือนข้างบน | เหมือนข้างบน |
| `s348evidenceclearsremoval` | `348a` *ActivityEvidence.js: …* | เหมือนข้างบน | แถวอื่นของ `348a` · `151a` |
| `s348groupsclearsremoval` | `348a` *StudentGroups.js: the rename's save keeps the removal's refusal* | *the removal's refusal* — 0 | แถวอื่นของ `348a` |
"""

from harness import main

FILES = {
    'departments': 'frontend/src/pages/Departments.js',
    'programs': 'frontend/src/pages/Programs.js',
    'subjects': 'frontend/src/pages/Subjects.js',
    'pairs': 'frontend/src/pages/ProgramSubjects.js',
    'rubrics': 'frontend/src/pages/Rubrics.js',
    'plos': 'frontend/src/pages/Plos.js',
    'users': 'frontend/src/pages/Users.js',
    'students': 'frontend/src/pages/Students.js',
    'offerings': 'frontend/src/pages/Offerings.js',
    'clos': 'frontend/src/pages/CourseOutcomes.js',
    'criteria': 'frontend/src/pages/AchievementCriteria.js',
    'behaviors': 'frontend/src/pages/MeasurableBehaviors.js',
    'plan': 'frontend/src/pages/TeachingPlan.js',
    'activities': 'frontend/src/pages/LearningActivities.js',
    'evidence': 'frontend/src/pages/ActivityEvidence.js',
    'groups': 'frontend/src/pages/StudentGroups.js',
}

# Half 1's declined option: #337's updater keeps every refusal, a read's too.
KEEPS = 'setNotice(shown => (shown?.error && !shown.read ? shown : said))'
KEEPS_ALL = 'setNotice(shown => (shown?.error ? shown : said))'

# Half 2's declined option: the press clears the banner whole.
CLEARS = '    setNotice(shown => (shown?.error && !shown.read ? shown : null))\n'
CLEARS_ALL = '    setNotice(null)\n'

MUTANTS = {
    's348departmentskeepsread': ('departments', KEEPS, KEEPS_ALL),
    's348programskeepsread': ('programs', KEEPS, KEEPS_ALL),
    's348subjectskeepsread': ('subjects', KEEPS, KEEPS_ALL),
    's348pairskeepsread': ('pairs', KEEPS, KEEPS_ALL),
    's348rubricskeepsread': ('rubrics', KEEPS, KEEPS_ALL),
    's348ploskeepsread': ('plos', KEEPS, KEEPS_ALL),
    's348userskeepsread': ('users', KEEPS, KEEPS_ALL),
    's348studentskeepsread': ('students', KEEPS, KEEPS_ALL),
    's348offeringskeepsread': ('offerings', KEEPS, KEEPS_ALL),
    's348closclearsremoval': ('clos', CLEARS, CLEARS_ALL),
    's348criteriaclearsremoval': ('criteria', CLEARS, CLEARS_ALL),
    's348behaviorsclearsremoval': ('behaviors', CLEARS, CLEARS_ALL),
    's348planclearsremoval': ('plan', CLEARS, CLEARS_ALL),
    's348activitiesclearsremoval': ('activities', CLEARS, CLEARS_ALL),
    's348evidenceclearsremoval': ('evidence', CLEARS, CLEARS_ALL),
    # Only the rename's branch: every other write already clears the banner whole.
    's348groupsclearsremoval': ('groups',
        '    else setNotice(shown => (shown?.error && !shown.read ? shown : null))\n',
        '    else setNotice(null)\n'),
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
