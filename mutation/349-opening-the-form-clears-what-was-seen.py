# -*- coding: utf-8 -*-
"""#349 การเปิดฟอร์มล้างแถบ — คำปฏิเสธที่คนเห็นแล้วไม่ค้างผ่านการบันทึกครั้งถัดไป

    python mutation/349-opening-the-form-clears-what-was-seen.py save
    python mutation/349-opening-the-form-clears-what-was-seen.py <mutant>
    python mutation/349-opening-the-form-clears-what-was-seen.py restore

คำตอบของเจ้าของงาน 3 ธ.ค. 2569 บน #348 คือ **ก. ล้างเมื่อเปิดฟอร์ม** ทำใน #349 · ใบรับงาน `docs/acceptance/349-opening-the-form-clears-what-was-seen.md`

    cd e2e && npx playwright test tests/349a-opening-the-form-clears-what-was-seen.spec.js --reporter=line

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

## มัตแตนต์

ทั้งสิบสี่ตัวคือตัวเลือก ข. ของเจ้าของงาน (คงไว้แบบก่อน #349) ทำให้วิ่งได้ (#48): ตัวจัดการที่เปิดฟอร์มไม่ล้างแถบ · บรรทัดลอกกันทุกจุดเปิด ไม่ได้ใช้ร่วม จึงจุดละตัว (#83)

- **`s349<จอ>editkeeps`** ดินสอของหกจอ · **`s349groupsrenamekeeps`** การเปลี่ยนชื่อกลุ่ม · **`s349offeringsrenamekeeps`** การเปลี่ยนเลขกลุ่มเรียน (`onSectionDialog`)
- **`s349<จอ>addkeeps`** ปุ่มเพิ่มของหกจอ — แถวอ่านผ่าน ยกเลิก ไม่ใช่ผ่านการบันทึก เพราะฟอร์มเพิ่มเปิด บันทึก เมื่อกรอกครบทุกช่องเท่านั้น

## ตารางคำทำนาย (เขียนก่อนกวาด 3 ธ.ค. 2569)

กวาดกับ `349a 348a 347a` และ `343a` สำหรับตัวของ `Offerings.js`

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `s349closaddkeeps` | `349a` *CourseOutcomes.js: opening the add form clears what was seen* | *the refusal, once the add form is put away* — 1 | แถวอื่นของ `349a` · `348a 347a` (ไม่มีแถวใดมีคำปฏิเสธบนแถบตอนเปิดฟอร์ม) |
| `s349closeditkeeps` | `349a` *CourseOutcomes.js: the save says it saved* | *the banner after the save* — `{ refusal: 1, saved: 0 }`: แถบเก็บคำปฏิเสธไว้ updater ของ #337 จึงไม่พูดประโยคสำเร็จ | แถวอื่นของ `349a` · `348a 347a` (ไม่มีแถวใดมีคำปฏิเสธบนแถบตอนเปิดฟอร์ม) |
| `s349criteriaaddkeeps` | `349a` *AchievementCriteria.js: opening the add form clears what was seen* | *the refusal, once the add form is put away* — 1 | แถวอื่นของ `349a` · `348a 347a` (ไม่มีแถวใดมีคำปฏิเสธบนแถบตอนเปิดฟอร์ม) |
| `s349criteriaeditkeeps` | `349a` *AchievementCriteria.js: the save says it saved* | *the banner after the save* — `{ refusal: 1, saved: 0 }`: แถบเก็บคำปฏิเสธไว้ updater ของ #337 จึงไม่พูดประโยคสำเร็จ | แถวอื่นของ `349a` · `348a 347a` (ไม่มีแถวใดมีคำปฏิเสธบนแถบตอนเปิดฟอร์ม) |
| `s349behaviorsaddkeeps` | `349a` *MeasurableBehaviors.js: opening the add form clears what was seen* | *the refusal, once the add form is put away* — 1 | แถวอื่นของ `349a` · `348a 347a` (ไม่มีแถวใดมีคำปฏิเสธบนแถบตอนเปิดฟอร์ม) |
| `s349behaviorseditkeeps` | `349a` *MeasurableBehaviors.js: the save says it saved* | *the banner after the save* — `{ refusal: 1, saved: 0 }`: แถบเก็บคำปฏิเสธไว้ updater ของ #337 จึงไม่พูดประโยคสำเร็จ | แถวอื่นของ `349a` · `348a 347a` (ไม่มีแถวใดมีคำปฏิเสธบนแถบตอนเปิดฟอร์ม) |
| `s349planaddkeeps` | `349a` *TeachingPlan.js: opening the add form clears what was seen* | *the refusal, once the add form is put away* — 1 | แถวอื่นของ `349a` · `348a 347a` (ไม่มีแถวใดมีคำปฏิเสธบนแถบตอนเปิดฟอร์ม) |
| `s349planeditkeeps` | `349a` *TeachingPlan.js: the save says it saved* | *the banner after the save* — `{ refusal: 1, saved: 0 }`: แถบเก็บคำปฏิเสธไว้ updater ของ #337 จึงไม่พูดประโยคสำเร็จ | แถวอื่นของ `349a` · `348a 347a` (ไม่มีแถวใดมีคำปฏิเสธบนแถบตอนเปิดฟอร์ม) |
| `s349activitiesaddkeeps` | `349a` *LearningActivities.js: opening the add form clears what was seen* | *the refusal, once the add form is put away* — 1 | แถวอื่นของ `349a` · `348a 347a` (ไม่มีแถวใดมีคำปฏิเสธบนแถบตอนเปิดฟอร์ม) |
| `s349activitieseditkeeps` | `349a` *LearningActivities.js: the save says it saved* | *the banner after the save* — `{ refusal: 1, saved: 0 }`: แถบเก็บคำปฏิเสธไว้ updater ของ #337 จึงไม่พูดประโยคสำเร็จ | แถวอื่นของ `349a` · `348a 347a` (ไม่มีแถวใดมีคำปฏิเสธบนแถบตอนเปิดฟอร์ม) |
| `s349evidenceaddkeeps` | `349a` *ActivityEvidence.js: opening the add form clears what was seen* | *the refusal, once the add form is put away* — 1 | แถวอื่นของ `349a` · `348a 347a` (ไม่มีแถวใดมีคำปฏิเสธบนแถบตอนเปิดฟอร์ม) |
| `s349evidenceeditkeeps` | `349a` *ActivityEvidence.js: the save says it saved* | *the banner after the save* — `{ refusal: 1, saved: 0 }`: แถบเก็บคำปฏิเสธไว้ updater ของ #337 จึงไม่พูดประโยคสำเร็จ | แถวอื่นของ `349a` · `348a 347a` (ไม่มีแถวใดมีคำปฏิเสธบนแถบตอนเปิดฟอร์ม) |
| `s349groupsrenamekeeps` | `349a` *StudentGroups.js: the rename's save says it saved* | *the banner after the rename* — `{ refusal: 1, saved: 0 }` | แถวอื่นของ `349a` · `348a 347a` (ไม่มีแถวใดมีคำปฏิเสธบนแถบตอนเปิดฟอร์ม) |
| `s349offeringsrenamekeeps` | `349a` *Offerings.js: the section rename's save says it saved* | *the banner after the rename* — `{ refusal: 1, saved: 0 }` | แถวอื่นของ `349a` · `343a` (แถว 4 เปิดฟอร์มก่อนคำปฏิเสธมาถึง) · `348a 347a` |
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
    'offerings': 'frontend/src/pages/Offerings.js',
}

MUTANTS = {
    's349closaddkeeps': ('clos',
        "              setNotice(null)\n              setEditing('new')\n",
        "              setEditing('new')\n"),
    's349closeditkeeps': ('clos',
        '                        setNotice(null)\n                        setEditing(clo)\n',
        '                        setEditing(clo)\n'),
    's349criteriaaddkeeps': ('criteria',
        "              setNotice(null)\n              setEditing('new')\n",
        "              setEditing('new')\n"),
    's349criteriaeditkeeps': ('criteria',
        '                        setNotice(null)\n                        setEditing(criterion)\n',
        '                        setEditing(criterion)\n'),
    's349behaviorsaddkeeps': ('behaviors',
        "              setNotice(null)\n              setEditing('new')\n",
        "              setEditing('new')\n"),
    's349behaviorseditkeeps': ('behaviors',
        '                        setNotice(null)\n                        setEditing(behavior)\n',
        '                        setEditing(behavior)\n'),
    's349planaddkeeps': ('plan',
        "              setNotice(null)\n              setEditing('new')\n",
        "              setEditing('new')\n"),
    's349planeditkeeps': ('plan',
        '                        setNotice(null)\n                        setEditing(week)\n',
        '                        setEditing(week)\n'),
    's349activitiesaddkeeps': ('activities',
        "              setNotice(null)\n              setEditing('new')\n",
        "              setEditing('new')\n"),
    's349activitieseditkeeps': ('activities',
        '                                setNotice(null)\n                                setEditing(activity)\n',
        '                                setEditing(activity)\n'),
    's349evidenceaddkeeps': ('evidence',
        "              setNotice(null)\n              setEditing('new')\n",
        "              setEditing('new')\n"),
    's349evidenceeditkeeps': ('evidence',
        '                        setNotice(null)\n                        setEditing(file)\n',
        '                        setEditing(file)\n'),
    's349groupsrenamekeeps': ('groups',
        '                        setNotice(null)\n                        setRenaming({\n',
        '                        setRenaming({\n'),
    's349offeringsrenamekeeps': ('offerings',
        '    if (open) setNotice(null)\n',
        ''),
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
