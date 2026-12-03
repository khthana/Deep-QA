# -*- coding: utf-8 -*-
"""#350 คู่ของ #339 บนทุกจอ และครึ่งของการโหลดหลังการโหลดที่ลง

    python mutation/350-the-pair-on-every-screen.py save
    python mutation/350-the-pair-on-every-screen.py <mutant>
    python mutation/350-the-pair-on-every-screen.py restore

ใบรับงาน `docs/acceptance/350-the-pair-on-every-screen.md`

    cd e2e && npx playwright test tests/350a-the-pair-on-every-screen.spec.js --reporter=line

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

## มัตแตนต์

- **`s350<จอ>readover`** สิบสามตัว — `catch` ของ `load` เขียนคำปฏิเสธของการโหลดทับทุกอย่างบนแถบ คือโค้ดก่อน #350 ทำให้วิ่งได้ (#115) จอละตัว เพราะบรรทัดลอกกันไม่ได้ใช้ร่วม (#83)
- **`s350<จอ>pairstays`** เจ็ดตัว — ไม่มีบรรทัดที่ตัดครึ่งของการโหลดออกจากคู่เมื่อการโหลดลงพร้อมประโยค (ข้อ 2 ของตั๋ว) · `Rubrics.js` ไม่มีตัวนี้: ทางเข้าปิด (เหตุผลอยู่ข้างบรรทัดนั้น 3 ธ.ค. 2569)

## ตารางคำทำนาย (เขียนก่อนกวาด 3 ธ.ค. 2569)

กวาดกับ `350a` เท่านั้น: มัตแตนต์ทุกตัวคือโค้ดของ `HEAD` ก่อน #350 ที่จุดเดียว และ spec อื่นทุกไฟล์เขียวบนโค้ดนั้น จึงไม่มีแถวของไฟล์อื่นที่มันฆ่าได้

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `s350closreadover` | `350a` *CourseOutcomes.js: both refusals are said* | *the write's refusal and the read's, in that order* — คำของการโหลดเขียนทับคำของการเขียน | แถวอื่นของ `350a` |
| `s350criteriareadover` | `350a` *AchievementCriteria.js: both refusals are said* | *the write's refusal and the read's, in that order* — คำของการโหลดเขียนทับคำของการเขียน | แถวอื่นของ `350a` |
| `s350behaviorsreadover` | `350a` *MeasurableBehaviors.js: both refusals are said* | *the write's refusal and the read's, in that order* — คำของการโหลดเขียนทับคำของการเขียน | แถวอื่นของ `350a` |
| `s350planreadover` | `350a` *TeachingPlan.js: both refusals are said* | *the write's refusal and the read's, in that order* — คำของการโหลดเขียนทับคำของการเขียน | แถวอื่นของ `350a` |
| `s350activitiesreadover` | `350a` *LearningActivities.js: both refusals are said* | *the write's refusal and the read's, in that order* — คำของการโหลดเขียนทับคำของการเขียน | แถวอื่นของ `350a` |
| `s350evidencereadover` | `350a` *ActivityEvidence.js: both refusals are said* | *the write's refusal and the read's, in that order* — คำของการโหลดเขียนทับคำของการเขียน | แถวอื่นของ `350a` |
| `s350groupsreadover` | `350a` *StudentGroups.js: both refusals are said* | *the write's refusal and the read's, in that order* — คำของการโหลดเขียนทับคำของการเขียน | แถวอื่นของ `350a` |
| `s350subjectsreadover` | `350a` *Subjects.js: both refusals are said* · และ *Subjects.js: the read's half goes, the write's stays* ที่ *the write's refusal alone* — ไม่มีคู่ คำของการโหลดถูกทำเครื่องหมาย `read` การโหลดที่ลงจึงพูดประโยคทับ | *the write's refusal and the read's, in that order* — คำของการโหลดเขียนทับคำของการเขียน | แถวอื่นของ `350a` |
| `s350pairsreadover` | `350a` *ProgramSubjects.js: both refusals are said* · และ *ProgramSubjects.js: the read's half goes, the write's stays* ที่ *the write's refusal alone* — ไม่มีคู่ คำของการโหลดถูกทำเครื่องหมาย `read` การโหลดที่ลงจึงพูดประโยคทับ | *the write's refusal and the read's, in that order* — คำของการโหลดเขียนทับคำของการเขียน | แถวอื่นของ `350a` |
| `s350rubricsreadover` | `350a` *Rubrics.js: both refusals are said* | *the write's refusal and the read's, in that order* — คำของการโหลดเขียนทับคำของการเขียน | แถวอื่นของ `350a` |
| `s350plosreadover` | `350a` *Plos.js: both refusals are said* · และ *Plos.js: the read's half goes, the write's stays* ที่ *the write's refusal alone* — ไม่มีคู่ คำของการโหลดถูกทำเครื่องหมาย `read` การโหลดที่ลงจึงพูดประโยคทับ | *the write's refusal and the read's, in that order* — คำของการโหลดเขียนทับคำของการเขียน | แถวอื่นของ `350a` |
| `s350studentsreadover` | `350a` *Students.js: a save refused after ยกเลิก, then the filter refused: both are said* | *the write's refusal and the read's, in that order* — คำของการโหลดเขียนทับคำของการเขียน | แถวอื่นของ `350a` |
| `s350offeringsreadover` | `350a` *Offerings.js: both refusals are said* · และ *Offerings.js: the read's half goes, the write's stays* ที่ *the write's refusal alone* — ไม่มีคู่ คำของการโหลดถูกทำเครื่องหมาย `read` การโหลดที่ลงจึงพูดประโยคทับ | *the write's refusal and the read's, in that order* — คำของการโหลดเขียนทับคำของการเขียน | แถวอื่นของ `350a` |
| `s350departmentspairstays` | `350a` *Departments.js: the read's half goes, the write's stays* | *the write's refusal alone, once the read has landed* — แถบยังพูดทั้งคู่ | แถวอื่นของ `350a` |
| `s350programspairstays` | `350a` *Programs.js: the read's half goes, the write's stays* | *the write's refusal alone, once the read has landed* — แถบยังพูดทั้งคู่ | แถวอื่นของ `350a` |
| `s350subjectspairstays` | `350a` *Subjects.js: the read's half goes, the write's stays* | *the write's refusal alone, once the read has landed* — แถบยังพูดทั้งคู่ | แถวอื่นของ `350a` |
| `s350pairspairstays` | `350a` *ProgramSubjects.js: the read's half goes, the write's stays* | *the write's refusal alone, once the read has landed* — แถบยังพูดทั้งคู่ | แถวอื่นของ `350a` |
| `s350plospairstays` | `350a` *Plos.js: the read's half goes, the write's stays* | *the write's refusal alone, once the read has landed* — แถบยังพูดทั้งคู่ | แถวอื่นของ `350a` |
| `s350userspairstays` | `350a` *Users.js: the read's half goes, the write's stays* | *the write's refusal alone, once the read has landed* — แถบยังพูดทั้งคู่ | แถวอื่นของ `350a` |
| `s350offeringspairstays` | `350a` *Offerings.js: the read's half goes, the write's stays* | *the write's refusal alone, once the read has landed* — แถบยังพูดทั้งคู่ | แถวอื่นของ `350a` |
"""
from harness import main

FILES = {
    'clos': 'frontend/src/pages/CourseOutcomes.js',
    'criteria': 'frontend/src/pages/AchievementCriteria.js',
    'behaviors': 'frontend/src/pages/MeasurableBehaviors.js',
    'plan': 'frontend/src/pages/TeachingPlan.js',
    'activities': 'frontend/src/pages/LearningActivities.js',
    'evidence': 'frontend/src/pages/ActivityEvidence.js',
    'groups': 'frontend/src/pages/StudentGroups.js',
    'subjects': 'frontend/src/pages/Subjects.js',
    'pairs': 'frontend/src/pages/ProgramSubjects.js',
    'rubrics': 'frontend/src/pages/Rubrics.js',
    'plos': 'frontend/src/pages/Plos.js',
    'students': 'frontend/src/pages/Students.js',
    'offerings': 'frontend/src/pages/Offerings.js',
    'departments': 'frontend/src/pages/Departments.js',
    'programs': 'frontend/src/pages/Programs.js',
    'users': 'frontend/src/pages/Users.js',
}

MUTANTS = {
    's350closreadover': ('clos',
        '        if (!error.expired) {\n          setNotice(shown => {\n            if (!shown?.error || shown.read) {\n              return { error: true, message: error.message, read: true }\n            }\n            const wrote = shown.wrote ?? shown.message\n            return { error: true, message: `${wrote} ${error.message}`, wrote }\n          })\n        }\n',
        '        if (!error.expired) setNotice({ error: true, message: error.message, read: true })\n'),
    's350criteriareadover': ('criteria',
        '        if (!error.expired) {\n          setNotice(shown => {\n            if (!shown?.error || shown.read) {\n              return { error: true, message: error.message, read: true }\n            }\n            const wrote = shown.wrote ?? shown.message\n            return { error: true, message: `${wrote} ${error.message}`, wrote }\n          })\n        }\n',
        '        if (!error.expired) setNotice({ error: true, message: error.message, read: true })\n'),
    's350behaviorsreadover': ('behaviors',
        '        if (!error.expired) {\n          setNotice(shown => {\n            if (!shown?.error || shown.read) {\n              return { error: true, message: error.message, read: true }\n            }\n            const wrote = shown.wrote ?? shown.message\n            return { error: true, message: `${wrote} ${error.message}`, wrote }\n          })\n        }\n',
        '        if (!error.expired) setNotice({ error: true, message: error.message, read: true })\n'),
    's350planreadover': ('plan',
        '        if (!error.expired) {\n          setNotice(shown => {\n            if (!shown?.error || shown.read) {\n              return { error: true, message: error.message, read: true }\n            }\n            const wrote = shown.wrote ?? shown.message\n            return { error: true, message: `${wrote} ${error.message}`, wrote }\n          })\n        }\n',
        '        if (!error.expired) setNotice({ error: true, message: error.message, read: true })\n'),
    's350activitiesreadover': ('activities',
        '        if (!error.expired) {\n          setNotice(shown => {\n            if (!shown?.error || shown.read) {\n              return { error: true, message: error.message, read: true }\n            }\n            const wrote = shown.wrote ?? shown.message\n            return { error: true, message: `${wrote} ${error.message}`, wrote }\n          })\n        }\n',
        '        if (!error.expired) setNotice({ error: true, message: error.message, read: true })\n'),
    's350evidencereadover': ('evidence',
        '        if (!error.expired) {\n          setNotice(shown => {\n            if (!shown?.error || shown.read) {\n              return { error: true, message: error.message, read: true }\n            }\n            const wrote = shown.wrote ?? shown.message\n            return { error: true, message: `${wrote} ${error.message}`, wrote }\n          })\n        }\n',
        '        if (!error.expired) setNotice({ error: true, message: error.message, read: true })\n'),
    's350groupsreadover': ('groups',
        '        if (!error.expired) {\n          setNotice(shown => {\n            if (!shown?.error || shown.read) {\n              return { error: true, message: error.message, read: true }\n            }\n            const wrote = shown.wrote ?? shown.message\n            return { error: true, message: `${wrote} ${error.message}`, wrote }\n          })\n        }\n',
        '        if (!error.expired) setNotice({ error: true, message: error.message, read: true })\n'),
    's350subjectsreadover': ('subjects',
        '      if (isCurrent() && !error.expired) {\n        setNotice(shown => {\n          if (!shown?.error || shown.read) {\n            return { error: true, message: error.message, read: true }\n          }\n          const wrote = shown.wrote ?? shown.message\n          return { error: true, message: `${wrote} ${error.message}`, wrote }\n        })\n      }\n',
        '      if (isCurrent() && !error.expired) setNotice({ error: true, message: error.message, read: true })\n'),
    's350pairsreadover': ('pairs',
        '      if (isCurrent() && !error.expired) {\n        setNotice(shown => {\n          if (!shown?.error || shown.read) {\n            return { error: true, message: error.message, read: true }\n          }\n          const wrote = shown.wrote ?? shown.message\n          return { error: true, message: `${wrote} ${error.message}`, wrote }\n        })\n      }\n',
        '      if (isCurrent() && !error.expired) setNotice({ error: true, message: error.message, read: true })\n'),
    's350rubricsreadover': ('rubrics',
        '      if (isCurrent() && !error.expired) {\n        setNotice(shown => {\n          if (!shown?.error || shown.read) {\n            return { error: true, message: error.message, read: true }\n          }\n          const wrote = shown.wrote ?? shown.message\n          return { error: true, message: `${wrote} ${error.message}`, wrote }\n        })\n      }\n',
        '      if (isCurrent() && !error.expired) setNotice({ error: true, message: error.message, read: true })\n'),
    's350plosreadover': ('plos',
        '      if (isCurrent() && !error.expired) {\n        setNotice(shown => {\n          if (!shown?.error || shown.read) {\n            return { error: true, message: error.message, read: true }\n          }\n          const wrote = shown.wrote ?? shown.message\n          return { error: true, message: `${wrote} ${error.message}`, wrote }\n        })\n      }\n',
        '      if (isCurrent() && !error.expired) setNotice({ error: true, message: error.message, read: true })\n'),
    's350studentsreadover': ('students',
        '      if (isCurrent() && !error.expired) {\n        setNotice(shown => {\n          if (!shown?.error || shown.read) {\n            return { error: true, message: error.message, read: true }\n          }\n          const wrote = shown.wrote ?? shown.message\n          return { error: true, message: `${wrote} ${error.message}`, wrote }\n        })\n      }\n',
        '      if (isCurrent() && !error.expired) setNotice({ error: true, message: error.message, read: true })\n'),
    # #353 (3 ธ.ค. 2569): `catch` ของ `load` อ่าน `terms` และ `beside` ด้วย ใส่ใน FROM ความผิดคงเดิม กวาดซ้ำใน #353
    # #354 (3 December 2569): re-aimed - `load`'s `catch` reads
    # `outlivesTheList` where it read `shown.terms`.
    's350offeringsreadover': ('offerings',
        '      if (isCurrent() && !error.expired) {\n        setNotice(shown => {\n          if (!shown?.error || shown.read || (outlivesTheList(shown) && !shown.beside)) {\n            return { error: true, message: error.message, read: true }\n          }\n          const wrote = shown.wrote ?? shown.beside ?? shown.message\n          return { error: true, message: `${wrote} ${error.message}`, wrote }\n        })\n      }\n',
        '      if (isCurrent() && !error.expired) setNotice({ error: true, message: error.message, read: true })\n'),
    's350departmentspairstays': ('departments',
        '          setNotice(shown => (shown?.wrote ? { error: true, message: shown.wrote } : shown))\n',
        ''),
    's350programspairstays': ('programs',
        '          setNotice(shown => (shown?.wrote ? { error: true, message: shown.wrote } : shown))\n',
        ''),
    's350subjectspairstays': ('subjects',
        '          setNotice(shown => (shown?.wrote ? { error: true, message: shown.wrote } : shown))\n',
        ''),
    's350pairspairstays': ('pairs',
        '          setNotice(shown => (shown?.wrote ? { error: true, message: shown.wrote } : shown))\n',
        ''),
    's350plospairstays': ('plos',
        '          setNotice(shown => (shown?.wrote ? { error: true, message: shown.wrote } : shown))\n',
        ''),
    # #352 (3 ธ.ค. 2569): บรรทัดเดียวกันอยู่ในกิ่งที่ฝากด้วย สมอจึงพาบรรทัดถัดไปของกิ่งที่พูดมา ความผิดคงเดิม
    's350userspairstays': ('users',
        '            setNotice(shown => (shown?.wrote ? { error: true, message: shown.wrote } : shown))\n'
        '            setNotice(shown => (shown?.error && !shown.read ? shown : said))\n',
        '            setNotice(shown => (shown?.error && !shown.read ? shown : said))\n'),
    # #352 (3 ธ.ค. 2569): บรรทัดเดียวกันอยู่ในกิ่งที่ฝากด้วย สมอจึงพาบรรทัดถัดไปของกิ่งที่พูดมา ความผิดคงเดิม
    's350offeringspairstays': ('offerings',
        '            setNotice(shown => (shown?.wrote ? { error: true, message: shown.wrote } : shown))\n'
        '            setNotice(shown => (shown?.error && !shown.read ? shown : said))\n',
        '            setNotice(shown => (shown?.error && !shown.read ? shown : said))\n'),
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
