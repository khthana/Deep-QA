# -*- coding: utf-8 -*-
"""#336 Escape ไม่ทำงานเฉพาะเมื่อการบันทึกของ*ฟอร์มนั้นเอง*ยังค้าง — ข้อมูลภาควิชา และข้อมูลหลักสูตร

    python mutation/336-escape-is-this-forms.py save
    python mutation/336-escape-is-this-forms.py <mutant>
    python mutation/336-escape-is-this-forms.py restore

คำตอบของเจ้าของงาน 28 พ.ย. 2569 (ถามใน #336): `FormDialog` ได้ `saving` เป็นธง `writing` ทั้งหน้า ซึ่งยกขึ้นด้วย
การบันทึกที่ค้างอยู่หลังกด ยกเลิก (ปุ่มนั้นว่างระหว่างการบันทึก #228 #249) และด้วยการลบที่ถูกกักที่ route — ฟอร์มที่เปิด
ทีหลังและยังไม่ได้ส่งอะไรเลยจึงกด Escape ไม่ได้ เจ้าของงานเลือก *เฉพาะฟอร์มนั้นเอง* จึงถือ `savingOf` คือ `showing`
ของการเปิดที่ส่งการบันทึกออกไป เป็นกุญแจไม่ใช่ธง (#185 #249)

    cd e2e && npx playwright test tests/319a-the-department-form-in-a-dialog.spec.js tests/320a-the-programme-form-in-a-dialog.spec.js --reporter=line

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

## มัตแตนต์

สองข้ออ้างต่อจอ จอละหนึ่งตัว เพราะโค้ดถูกลอกไม่ได้ใช้ร่วม (#83 #125):

- `s336…pagewide` คือรูปก่อนคำตอบ — ธงทั้งหน้ากลับไปเป็น `saving` คือทางเลือกที่เจ้าของงานไม่เลือก ทำให้วิ่ง (#48)
- `s336…nevercleared` คือกุญแจที่ไม่ถูกปลดเมื่อการบันทึกตอบ — Escape ตายไปตลอดการเปิดนั้น

## ตารางคำทำนาย (เขียนก่อนกวาด 28 พ.ย. 2569 และ commit ก่อนการรัน)

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `s336departmentspagewide` | `319a` *row 5* | `'Escape in a form whose own save is not out'` — `writing` ยังขึ้นจากการบันทึกของการเปิดก่อน | `319a` row 3: ระหว่างการบันทึกของการเปิดนั้นเอง ธงทั้งหน้ากับกุญแจตอบเหมือนกัน และหลังตอบลงทั้งคู่ · row 1 กด Escape ตอนไม่มีอะไรค้าง · row 2 และ row 4 ไม่กด Escape |
| `s336departmentsnevercleared` | `319a` *row 3* | `'Escape once it has answered'` | `319a` row 5: กุญแจค้างอยู่ที่การเปิดแก้ไข ส่วนฟอร์มเพิ่มเป็นการเปิดใหม่ (`showing.current = {}`) จึงกด Escape ได้ · row 1 ไม่บันทึก |
| `s336programspagewide` | `320a` *row 4* | `'Escape in a form whose own save is not out'` | `320a` row 3 เหตุผลเดียวกับ `319a` row 3 · row 1 · row 2 |
| `s336programsnevercleared` | `320a` *row 3* | `'Escape once it has answered'` — บรรทัดที่ #336 เปลี่ยนจาก ยกเลิก เป็น Escape เพราะก่อนหน้านั้นไม่มีแถวไหนของ `320a` กด Escape หลังการบันทึกตอบ (ทำนายได้ 0) | `320a` row 4 เหตุผลเดียวกับ `319a` row 5 · row 1 · row 2 |

## การกวาด — บันทึกผล (28 พ.ย. 2569)

ทีละตัวด้วยสคริปต์กวาดของ #336 ทุกตัวผ่านด่าน *ต้นไม้เปลี่ยนหลังใส่* (#268) และ `restore` ก่อนตัวถัดไป ·
ตารางข้างบน commit ก่อนการรันใน `3f2a290` · **ไม่มีตัวไหนผิดคำทำนาย** ทั้งจำนวนและข้อยืนยันที่ตาย

| ชื่อ | spec | ผล | ตายที่ |
|---|---|---|---|
| `s336departmentspagewide` | `319a` | 1 ล้ม 4 ผ่าน | row 5 บรรทัด 166 — `'Escape in a form whose own save is not out'` |
| `s336departmentsnevercleared` | `319a` | 1 ล้ม 4 ผ่าน | row 3 บรรทัด 125 — `'Escape once it has answered'` |
| `s336programspagewide` | `320a` | 1 ล้ม 3 ผ่าน | row 4 บรรทัด 143 — `'Escape in a form whose own save is not out'` |
| `s336programsnevercleared` | `320a` | 1 ล้ม 3 ผ่าน | row 3 บรรทัด 120 — `'Escape once it has answered'` |

**5 ธ.ค. 2569 (#359):** `319a` row 4 ได้ Escape หลังคำปฏิเสธตอบ และ `s336departmentsnevercleared` ตายที่นั่นด้วย — 2 ล้ม 3 ผ่าน, row 4 บรรทัด 149 `'Escape once it has answered'` ตามคำทำนาย · เป็นการตายที่**การจัด**ของข้อยืนยัน *ครั้งเดียว* (#266) จึงไม่เปลี่ยนสิ่งที่ใบ `319` อ้าง · บันทึกเต็มอยู่ใน `mutation/359-the-refusal-said-once.py`

`319:s319escapewhilesaving` ไม่ได้เล็งใหม่ — บรรทัดที่มันแก้อยู่ใน `FormDialog.js` ซึ่งการแก้นี้ไม่แตะ
`saving` ยังเป็นค่าที่ส่งเข้ามา เปลี่ยนแค่ว่าหน้าส่งอะไร
"""

from harness import main

FILES = {
    'departments': 'frontend/src/pages/Departments.js',
    'programs': 'frontend/src/pages/Programs.js',
}

PAGEWIDE = ('          saving={savingOf !== null && savingOf === showing.current}\n',
            '          saving={writing}\n')
CLEARED = ('      setSavingOf(of => (of === sent ? null : of))\n',
           '      void setSavingOf\n')

MUTANTS = {
    's336departmentspagewide': ('departments',) + PAGEWIDE,
    's336departmentsnevercleared': ('departments',) + CLEARED,
    's336programspagewide': ('programs',) + PAGEWIDE,
    's336programsnevercleared': ('programs',) + CLEARED,
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
