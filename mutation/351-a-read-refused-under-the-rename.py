# -*- coding: utf-8 -*-
"""#351 คำปฏิเสธของการอ่านใต้หน้าต่างเปลี่ยนเลขกลุ่มเรียน — `keep` ของ `pages/Offerings.js`

    python mutation/351-a-read-refused-under-the-rename.py save
    python mutation/351-a-read-refused-under-the-rename.py <mutant>
    python mutation/351-a-read-refused-under-the-rename.py restore

ใบรับงาน `docs/acceptance/351-a-read-refused-under-the-rename.md`

    cd e2e && npx playwright test tests/351a-a-read-refused-under-the-rename.spec.js tests/343a-the-section-number-in-a-dialog.spec.js --reporter=line

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

## มัตแตนต์

โค้ดก่อน #351 ทำให้วิ่งได้ (#115): `keep` เก็บทุกคำปฏิเสธ คำปฏิเสธของการอ่านด้วย

## ตารางคำทำนาย (เขียนก่อนกวาด 3 ธ.ค. 2569)

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `s351keepsread` | `351a` *row 1* | `page.getByRole('status')).toHaveText([/แก้ไขเลขกลุ่มเรียนเป็น .* เรียบร้อยแล้ว/])` — คำปฏิเสธของการอ่านรายการค้างแทนประโยค | `343a` ทั้งสี่แถว: row 4 เก็บคำปฏิเสธของการลบ ซึ่งไม่มี `read` ทั้งสองรูปเก็บเหมือนกัน · row 1–3 ไม่มีคำปฏิเสธบนแถบตอนบันทึก |
"""

from harness import main

FILES = {
    'offerings': 'frontend/src/pages/Offerings.js',
}

MUTANTS = {
    # The code before #351: every refusal kept, a read's included.
    # #353 (3 ธ.ค. 2569): `keep` มีกิ่งของ `terms` ก่อน เล็งใหม่ที่กิ่งเดิม ความผิดคงเดิม กวาดซ้ำใน #353
    's351keepsread': ('offerings',
        '        : shown?.error && !shown.read\n',
        '        : shown?.error\n'),
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
