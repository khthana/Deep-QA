# -*- coding: utf-8 -*-
"""#358 แถวของใบหน้าต่างลอย 322-334 และ 342 ที่รอ spec — Escape ของฟอร์มนั้นเอง (#336) และคำปฏิเสธที่ชนะ (#337)

    python mutation/358-the-dialog-rows-that-waited-for-a-spec.py save
    python mutation/358-the-dialog-rows-that-waited-for-a-spec.py <mutant>
    python mutation/358-the-dialog-rows-that-waited-for-a-spec.py restore

    cd e2e && npx playwright test tests/358a-the-dialog-rows-that-waited-for-a-spec.spec.js -g "<จอ>" --reporter=line
    cd e2e && npx playwright test tests/348a-a-refusal-behind-the-cover-and-the-next-save.spec.js -g "<จอ>" --reporter=line

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

## มัตแตนต์

จอละตัวต่อข้ออ้าง เพราะโค้ดถูกลอกไม่ได้ใช้ร่วม (#83 #125) ทุกตัวแก้บรรทัดเดียวกับ `336` และ `337`:

- `s358<จอ>pagewide` — `saving` เป็น *มีการบันทึกใดค้างอยู่* (`savingOf !== null`) ไม่ถามว่าของการเปิดนี้หรือไม่
  คือทางเลือกที่เจ้าของงานไม่เลือกใน #336 ทำให้วิ่ง (#48)
- `s358<จอ>nevercleared` — กุญแจไม่ถูกปลดเมื่อการบันทึกตอบ
- `s358<จอ>saysover` — updater ของ #337 ถูกแทนด้วยประโยคสำเร็จตรง ๆ: คำปฏิเสธที่ลงหลังหน้าต่างถูกพูดทับ

`Students.js` ไม่มี `saysover` — ไม่มีทางทำให้คำปฏิเสธลงหลังหน้าต่าง (หัว `358a` §What this file does not say)

## ตารางคำทำนาย (เขียนก่อนกวาด 4 ธ.ค. 2569 และ commit ก่อนการรัน)

แถวของ `358a` ต่อจอ: *R1* = *Escape does nothing while the save is out…* · *R2* = *Escape puts away another opening…* ·
*R3* = *a removal refused behind the dialog outlives the dialog's save*

| มัตแตนต์ | spec | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|---|
| `s358pairspagewide` | `358a` -g ProgramSubjects | R2 | `'Escape in a form whose own save is not out'` — การบันทึกของการเปิดแรกยังค้าง | R1: ระหว่างการบันทึกของการเปิดนั้นเองสองรูปตอบเหมือนกัน และหลังตอบกุญแจลง · R3 ไม่กด Escape |\n| `s358pairsnevercleared` | `358a` -g ProgramSubjects | R1 | `'Escape once it has answered'` | R2: การเปิดที่สองเป็น `showing` ใหม่ กุญแจค้างที่การเปิดแรก · R3 ไม่กด Escape |\n| `s358plospagewide` | `358a` -g Plos | R2 | `'Escape in a form whose own save is not out'` — การบันทึกของการเปิดแรกยังค้าง | R1: ระหว่างการบันทึกของการเปิดนั้นเองสองรูปตอบเหมือนกัน และหลังตอบกุญแจลง · R3 ไม่กด Escape |\n| `s358plosnevercleared` | `358a` -g Plos | R1 | `'Escape once it has answered'` | R2: การเปิดที่สองเป็น `showing` ใหม่ กุญแจค้างที่การเปิดแรก · R3 ไม่กด Escape |\n| `s358studentspagewide` | `358a` -g Students | R2 | `'Escape in a form whose own save is not out'` — การบันทึกของการเปิดแรกยังค้าง | R1: ระหว่างการบันทึกของการเปิดนั้นเองสองรูปตอบเหมือนกัน และหลังตอบกุญแจลง · R3 ไม่กด Escape |\n| `s358studentsnevercleared` | `358a` -g Students | R1 | `'Escape once it has answered'` | R2: การเปิดที่สองเป็น `showing` ใหม่ กุญแจค้างที่การเปิดแรก · R3 ไม่กด Escape |\n| `s358criteriapagewide` | `358a` -g RubricCriteria | R2 | `'Escape in a form whose own save is not out'` — การบันทึกของการเปิดแรกยังค้าง | R1: ระหว่างการบันทึกของการเปิดนั้นเองสองรูปตอบเหมือนกัน และหลังตอบกุญแจลง · R3 ไม่กด Escape |\n| `s358criterianevercleared` | `358a` -g RubricCriteria | R1 | `'Escape once it has answered'` | R2: การเปิดที่สองเป็น `showing` ใหม่ กุญแจค้างที่การเปิดแรก · R3 ไม่กด Escape |\n| `s358rubricspagewide` | `358a` -g Rubrics | R2 | `'Escape in a form whose own save is not out'` — การบันทึกของการเปิดแรกยังค้าง | R1: ระหว่างการบันทึกของการเปิดนั้นเองสองรูปตอบเหมือนกัน และหลังตอบกุญแจลง · R3 ไม่กด Escape |\n| `s358rubricsnevercleared` | `358a` -g Rubrics | R1 | `'Escape once it has answered'` | R2: การเปิดที่สองเป็น `showing` ใหม่ กุญแจค้างที่การเปิดแรก · R3 ไม่กด Escape |\n| `s358clospagewide` | `358a` -g CourseOutcomes | R2 | `'Escape in a form whose own save is not out'` — การบันทึกของการเปิดแรกยังค้าง | R1: ระหว่างการบันทึกของการเปิดนั้นเองสองรูปตอบเหมือนกัน และหลังตอบกุญแจลง · R3 ไม่กด Escape |\n| `s358closnevercleared` | `358a` -g CourseOutcomes | R1 | `'Escape once it has answered'` | R2: การเปิดที่สองเป็น `showing` ใหม่ กุญแจค้างที่การเปิดแรก · R3 ไม่กด Escape |\n| `s358behaviorspagewide` | `358a` -g MeasurableBehaviors | R2 | `'Escape in a form whose own save is not out'` — การบันทึกของการเปิดแรกยังค้าง | R1: ระหว่างการบันทึกของการเปิดนั้นเองสองรูปตอบเหมือนกัน และหลังตอบกุญแจลง · R3 ไม่กด Escape |\n| `s358behaviorsnevercleared` | `358a` -g MeasurableBehaviors | R1 | `'Escape once it has answered'` | R2: การเปิดที่สองเป็น `showing` ใหม่ กุญแจค้างที่การเปิดแรก · R3 ไม่กด Escape |\n| `s358achievementpagewide` | `358a` -g AchievementCriteria | R2 | `'Escape in a form whose own save is not out'` — การบันทึกของการเปิดแรกยังค้าง | R1: ระหว่างการบันทึกของการเปิดนั้นเองสองรูปตอบเหมือนกัน และหลังตอบกุญแจลง · R3 ไม่กด Escape |\n| `s358achievementnevercleared` | `358a` -g AchievementCriteria | R1 | `'Escape once it has answered'` | R2: การเปิดที่สองเป็น `showing` ใหม่ กุญแจค้างที่การเปิดแรก · R3 ไม่กด Escape |\n| `s358activitiespagewide` | `358a` -g LearningActivities | R2 | `'Escape in a form whose own save is not out'` — การบันทึกของการเปิดแรกยังค้าง | R1: ระหว่างการบันทึกของการเปิดนั้นเองสองรูปตอบเหมือนกัน และหลังตอบกุญแจลง · R3 ไม่กด Escape |\n| `s358activitiesnevercleared` | `358a` -g LearningActivities | R1 | `'Escape once it has answered'` | R2: การเปิดที่สองเป็น `showing` ใหม่ กุญแจค้างที่การเปิดแรก · R3 ไม่กด Escape |\n| `s358planpagewide` | `358a` -g TeachingPlan | R2 | `'Escape in a form whose own save is not out'` — การบันทึกของการเปิดแรกยังค้าง | R1: ระหว่างการบันทึกของการเปิดนั้นเองสองรูปตอบเหมือนกัน และหลังตอบกุญแจลง · R3 ไม่กด Escape |\n| `s358plannevercleared` | `358a` -g TeachingPlan | R1 | `'Escape once it has answered'` | R2: การเปิดที่สองเป็น `showing` ใหม่ กุญแจค้างที่การเปิดแรก · R3 ไม่กด Escape |\n| `s358evidencepagewide` | `358a` -g ActivityEvidence | R2 | `'Escape in a form whose own save is not out'` — การบันทึกของการเปิดแรกยังค้าง | R1: ระหว่างการบันทึกของการเปิดนั้นเองสองรูปตอบเหมือนกัน และหลังตอบกุญแจลง · R3 ไม่กด Escape |\n| `s358evidencenevercleared` | `358a` -g ActivityEvidence | R1 | `'Escape once it has answered'` | R2: การเปิดที่สองเป็น `showing` ใหม่ กุญแจค้างที่การเปิดแรก · R3 ไม่กด Escape |\n| `s358pairssaysover` | `358a` -g ProgramSubjects | R3 | *the banner once the save has drawn* — `refusal` 0 | R1 R2 (ไม่มีคำปฏิเสธบนแถบ) |\n| `s358plossaysover` | `358a` -g Plos | R3 | *the banner once the save has drawn* — `refusal` 0 | R1 R2 (ไม่มีคำปฏิเสธบนแถบ) |\n| `s358criteriasaysover` | `358a` -g RubricCriteria | R3 | *the banner once the save has drawn* — `refusal` 0 | R1 R2 (ไม่มีคำปฏิเสธบนแถบ) |\n| `s358rubricssaysover` | `358a` -g Rubrics | R3 | *the banner once the save has drawn* — `refusal` 0 | R1 R2 (ไม่มีคำปฏิเสธบนแถบ) |\n| `s358clossaysover` | `348a` -g CourseOutcomes | *CourseOutcomes.js: the save keeps the removal's refusal* | ข้อยืนยันแถบหลังการบันทึก — คำปฏิเสธ 0 | แถวอื่นของ `348a` ที่ `-g` เลือก (ถ้ามี) |\n| `s358behaviorssaysover` | `348a` -g MeasurableBehaviors | *MeasurableBehaviors.js: the save keeps the removal's refusal* | ข้อยืนยันแถบหลังการบันทึก — คำปฏิเสธ 0 | แถวอื่นของ `348a` ที่ `-g` เลือก (ถ้ามี) |\n| `s358achievementsaysover` | `348a` -g AchievementCriteria | *AchievementCriteria.js: the save keeps the removal's refusal* | ข้อยืนยันแถบหลังการบันทึก — คำปฏิเสธ 0 | แถวอื่นของ `348a` ที่ `-g` เลือก (ถ้ามี) |\n| `s358activitiessaysover` | `348a` -g LearningActivities | *LearningActivities.js: the save keeps the removal's refusal* | ข้อยืนยันแถบหลังการบันทึก — คำปฏิเสธ 0 | แถวอื่นของ `348a` ที่ `-g` เลือก (ถ้ามี) |\n| `s358plansaysover` | `348a` -g TeachingPlan | *TeachingPlan.js: the save keeps the removal's refusal* | ข้อยืนยันแถบหลังการบันทึก — คำปฏิเสธ 0 | แถวอื่นของ `348a` ที่ `-g` เลือก (ถ้ามี) |\n| `s358evidencesaysover` | `348a` -g ActivityEvidence | *ActivityEvidence.js: the save keeps the removal's refusal* | ข้อยืนยันแถบหลังการบันทึก — คำปฏิเสธ 0 | แถวอื่นของ `348a` ที่ `-g` เลือก (ถ้ามี) |\n| `s358groupssaysover` | `348a` -g StudentGroups | *StudentGroups.js: the rename's save keeps the removal's refusal* | *the removal's refusal* — 0 | — |

## การกวาด — บันทึกผล

(เติมหลังกวาด)
"""

from harness import main

FILES = {
    'pairs': 'frontend/src/pages/ProgramSubjects.js',
    'plos': 'frontend/src/pages/Plos.js',
    'students': 'frontend/src/pages/Students.js',
    'criteria': 'frontend/src/pages/RubricCriteria.js',
    'rubrics': 'frontend/src/pages/Rubrics.js',
    'clos': 'frontend/src/pages/CourseOutcomes.js',
    'behaviors': 'frontend/src/pages/MeasurableBehaviors.js',
    'achievement': 'frontend/src/pages/AchievementCriteria.js',
    'activities': 'frontend/src/pages/LearningActivities.js',
    'plan': 'frontend/src/pages/TeachingPlan.js',
    'evidence': 'frontend/src/pages/ActivityEvidence.js',
    'groups': 'frontend/src/pages/StudentGroups.js',
}

ADMIN_SAVING = ('          saving={savingOf !== null && savingOf === showing.current}\n',
                '          saving={savingOf !== null}\n')
CARD_SAVING = ('              saving={savingOf !== null && savingOf === showing.current}\n',
               '              saving={savingOf !== null}\n')
CLEARED = ('      setSavingOf(of => (of === sent ? null : of))\n',
           '      void setSavingOf\n')
SAYS_OVER_READ = ('setNotice(shown => (shown?.error && !shown.read ? shown : said))',
                  'setNotice(said)')
SAYS_OVER = ('setNotice(shown => (shown?.error ? shown : said))', 'setNotice(said)')
CARD_SAYS_OVER = ('          shown?.error ? shown : { error: false, message:',
                  '          { error: false, message:')

MUTANTS = {
    's358pairspagewide': ('pairs',) + ADMIN_SAVING,
    's358pairsnevercleared': ('pairs',) + CLEARED,
    's358plospagewide': ('plos',) + ADMIN_SAVING,
    's358plosnevercleared': ('plos',) + CLEARED,
    's358studentspagewide': ('students',) + ADMIN_SAVING,
    's358studentsnevercleared': ('students',) + CLEARED,
    's358criteriapagewide': ('criteria',) + ADMIN_SAVING,
    's358criterianevercleared': ('criteria',) + CLEARED,
    's358rubricspagewide': ('rubrics', '          saving={sending}\n', '          saving={sendingFor !== null}\n'),
    's358rubricsnevercleared': ('rubrics', '      setSendingFor(of => (of === sent ? null : of))\n', '      void setSendingFor\n'),
    's358clospagewide': ('clos',) + CARD_SAVING,
    's358closnevercleared': ('clos',) + CLEARED,
    's358behaviorspagewide': ('behaviors',) + CARD_SAVING,
    's358behaviorsnevercleared': ('behaviors',) + CLEARED,
    's358achievementpagewide': ('achievement',) + CARD_SAVING,
    's358achievementnevercleared': ('achievement',) + CLEARED,
    's358activitiespagewide': ('activities',) + CARD_SAVING,
    's358activitiesnevercleared': ('activities',) + CLEARED,
    's358planpagewide': ('plan',) + CARD_SAVING,
    's358plannevercleared': ('plan',) + CLEARED,
    's358evidencepagewide': ('evidence',) + CARD_SAVING,
    's358evidencenevercleared': ('evidence',) + CLEARED,
    's358pairssaysover': ('pairs',) + SAYS_OVER_READ,
    's358plossaysover': ('plos',) + SAYS_OVER_READ,
    's358rubricssaysover': ('rubrics',) + SAYS_OVER_READ,
    's358criteriasaysover': ('criteria',) + SAYS_OVER,
    's358clossaysover': ('clos',) + CARD_SAYS_OVER,
    's358behaviorssaysover': ('behaviors',) + CARD_SAYS_OVER,
    's358achievementsaysover': ('achievement',) + CARD_SAYS_OVER,
    's358activitiessaysover': ('activities',) + CARD_SAYS_OVER,
    's358plansaysover': ('plan',) + CARD_SAYS_OVER,
    's358evidencesaysover': ('evidence',) + CARD_SAYS_OVER,
    's358groupssaysover': ('groups',) + SAYS_OVER,
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
