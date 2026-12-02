# -*- coding: utf-8 -*-
"""#347 การบันทึกล้างคำปฏิเสธของการโหลดที่ค้างอยู่หลังผ้าคลุม — ห้าจอการ์ดของผู้สอน

    python mutation/347-a-save-clears-a-held-read-refusal.py save
    python mutation/347-a-save-clears-a-held-read-refusal.py <mutant>
    python mutation/347-a-save-clears-a-held-read-refusal.py restore

คำตอบของเจ้าของงาน 2 ธ.ค. 2569 บน #347 คือ **ก. ล้างได้** · ใบรับงาน `docs/acceptance/347-a-save-clears-a-held-read-refusal.md`

    cd e2e && npx playwright test tests/347a-a-save-clears-a-held-read-refusal.spec.js --reporter=line

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

## มัตแตนต์

ทั้งห้าตัวคือตัวเลือกที่เจ้าของงานไม่เลือก ทำให้วิ่งได้ (#48): `save` ไม่ล้างคำปฏิเสธที่ยังค้าง · บรรทัดลอกกันห้าจอ ไม่ได้ใช้ร่วม จึงห้าตัว (#83)

ตัวกลายกว้างกว่าตัวเลือกเล็กน้อย: มันเก็บคำปฏิเสธ**ทุกคำ**ที่แถบถืออยู่ตอนกด รวมคำที่คนอ่านไปแล้วก่อนเปิดดินสอ เพราะการเปิดฟอร์มไม่ล้างแถบ · แถวของแฟ้มนี้ไม่มีคำแบบนั้น จึงไม่ต่างกันที่นี่

## ตารางคำทำนาย (เขียนก่อนกวาด 2 ธ.ค. 2569 · เติม *the ticket's way in* ก่อนกวาดรอบสอง วันเดียวกัน)

แถวของแต่ละจอมีสองแถว *the ticket's way in* กับ *151a's way in* · ตัวกลายแต่ละตัวควรฆ่าทั้งสองแถวของจอตัวเอง ที่จุดเดียวกัน

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `s347keepsclos` | `347a` *ผลการเรียนรู้รายวิชา (CourseOutcomes.js)* ทั้งสองแถว | *the first reload's refusal* — updater ของ #337 เก็บคำปฏิเสธไว้แทนประโยคสำเร็จ | แถวของอีกสี่จอ · `27a` และแถว `CourseOutcomes.js` ของ `146a 149a 151a 152a`: ไม่มีแถวใดกดบันทึกขณะแถบถือคำปฏิเสธ |
| `s347keepscriteria` | `347a` *เกณฑ์การบรรลุผล (AchievementCriteria.js)* ทั้งสองแถว | เหมือนข้างบน | เหมือนข้างบน กับ `29a` |
| `s347keepsbehaviors` | `347a` *พฤติกรรมบ่งชี้ (MeasurableBehaviors.js)* ทั้งสองแถว | เหมือนข้างบน | เหมือนข้างบน กับ `28a` |
| `s347keepsplan` | `347a` *แผนการสอน (TeachingPlan.js)* ทั้งสองแถว | เหมือนข้างบน | เหมือนข้างบน กับ `31a` |
| `s347keepsactivities` | `347a` *กิจกรรมการเรียนรู้ (LearningActivities.js)* ทั้งสองแถว | เหมือนข้างบน | เหมือนข้างบน กับ `32a 33a` |
"""

from harness import main

FILES = {
    'clos': 'frontend/src/pages/CourseOutcomes.js',
    'criteria': 'frontend/src/pages/AchievementCriteria.js',
    'behaviors': 'frontend/src/pages/MeasurableBehaviors.js',
    'plan': 'frontend/src/pages/TeachingPlan.js',
    'activities': 'frontend/src/pages/LearningActivities.js',
}

# Re-aimed 2 ธ.ค. 2569 (#348): the press now keeps a removal's refusal and clears a read's,
# so the line quoted is #348's; the mistake is the same - a read's refusal kept too.
FROM = '    setNotice(shown => (shown?.error && !shown.read ? shown : null))\n'
TO = '    setNotice(shown => (shown?.error ? shown : null))\n'

MUTANTS = {
    # The declined option: the press keeps a refusal nobody has read.
    's347keepsclos': ('clos', FROM, TO),
    's347keepscriteria': ('criteria', FROM, TO),
    's347keepsbehaviors': ('behaviors', FROM, TO),
    's347keepsplan': ('plan', FROM, TO),
    's347keepsactivities': ('activities', FROM, TO),
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
