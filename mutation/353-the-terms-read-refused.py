# -*- coding: utf-8 -*-
"""#353 คำปฏิเสธของการอ่านภาคการศึกษา — `catch` ของ effect ที่อ่านภาคใน `pages/Offerings.js`

    python mutation/353-the-terms-read-refused.py save
    python mutation/353-the-terms-read-refused.py <mutant>
    python mutation/353-the-terms-read-refused.py restore

ใบรับงาน `docs/acceptance/353-the-terms-read-refused.md` · คำตอบของเจ้าของงาน 3 ธ.ค. 2569: นับเป็นคำปฏิเสธของการอ่าน

    cd e2e && npx playwright test tests/353a-the-terms-read-refused.spec.js tests/279a-the-term-picker.spec.js tests/343a-the-section-number-in-a-dialog.spec.js --reporter=line

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

## มัตแตนต์

- `s353termsunmarked` — โค้ดก่อน #353 ทำให้วิ่งได้ (#115): `report(error)` ไม่มีเครื่องหมาย ทับคำปฏิเสธของการเขียนด้วย
- `s353termsoverwrite` — มีเครื่องหมายแต่ไม่มีคู่ (#339): เขียนทับคำปฏิเสธของการเขียนที่ยังไม่มีใครอ่าน
- `s353listendsterms` — คำตอบ ก อย่างเดียว: เครื่องหมาย `read` ซึ่งการอ่านรายการที่ลงจบมัน — ตัวเลือกที่คำตอบ ข ไม่เลือก ทำให้วิ่งได้ (#48)
- `s353keepkeepsterms` — `keep` ไม่มีกิ่งของ `terms`: การเขียนไม่จบมัน — ตัวเลือกที่คำตอบ ก ไม่เลือก ทำให้วิ่งได้ (#48)

## ตารางคำทำนาย (เขียนก่อนกวาด 3 ธ.ค. 2569 · รอบแรกของตารางนี้มีสองแถวและแถว 2 ของ `353a` ที่อ่านการบันทึก ก่อนคำตอบ ข · ใบรับงานบันทึกผลรอบนั้น)

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `s353termsunmarked` | `353a` *row 1*, *row 2*, *row 4* | row 1: `page.getByRole('status')).toHaveText(...)` · row 2: `"the terms read's refusal last, in: ..."` — แถบเป็นคำของการอ่านภาคอย่างเดียว · row 4: `"the removal's refusal, in: ..."` — การบันทึกเก็บคำของการอ่านภาคซึ่งทับคำของการลบไปแล้ว | row 3: ไม่มีเครื่องหมาย การอ่านรายการที่ลงเก็บมันไว้เหมือนกัน · `279a` `343a` ทุกแถว |
| `s353termsoverwrite` | `353a` *row 2*, *row 4* | row 2: `"the terms read's refusal last, in: ..."` · row 4: `'one banner'` — คำของการลบถูกทับ การบันทึกจบคำของการอ่านภาคแล้วพูดประโยค (`status`) | row 1 row 3: ไม่มีคำปฏิเสธของการเขียน สองรูปเท่ากัน · `279a` `343a` |
| `s353listendsterms` | `353a` *row 3* | `"the terms read's refusal, and not the copy's sentence over it"` — ประโยคของการคัดลอกขึ้นทับ | row 1: `read` ก็จบด้วยการบันทึก · row 2 row 4: กิ่งของคู่ไม่เปลี่ยน · `279a` `343a` |
| `s353keepkeepsterms` | `353a` *row 1*, *row 4* | row 1: `page.getByRole('status')).toHaveText(...)` · row 4: `"the terms read's refusal, in: ..."` — การบันทึกเก็บทั้งคู่ | row 2 row 3: ไม่บันทึก · `279a` `343a` |
"""

from harness import main

FILES = {
    'screen': 'frontend/src/pages/Offerings.js',
}

MUTANTS = {
    # The code before #353: unmarked, through `report`.
    's353termsunmarked': ('screen',
        '        if (!error.expired) {\n'
        '          setNotice(shown => {\n'
        '            if (!shown?.error || shown.read || (shown.terms && !shown.beside)) {\n'
        '              return { error: true, message: error.message, terms: true }\n'
        '            }\n'
        '            const beside = shown.beside ?? shown.wrote ?? shown.message\n'
        '            return { error: true, message: `${beside} ${error.message}`, terms: true, beside }\n'
        '          })\n'
        '        }\n'
        '      })\n'
        '    return () => {\n',
        '        report(error)\n'
        '      })\n'
        '    return () => {\n'),
    # Marked, but written over an unread write's refusal - #339's mistake.
    's353termsoverwrite': ('screen',
        '        if (!error.expired) {\n'
        '          setNotice(shown => {\n'
        '            if (!shown?.error || shown.read || (shown.terms && !shown.beside)) {\n'
        '              return { error: true, message: error.message, terms: true }\n'
        '            }\n'
        '            const beside = shown.beside ?? shown.wrote ?? shown.message\n'
        '            return { error: true, message: `${beside} ${error.message}`, terms: true, beside }\n'
        '          })\n'
        '        }\n'
        '      })\n'
        '    return () => {\n',
        '        if (!error.expired) {\n'
        '          setNotice({ error: true, message: error.message, terms: true })\n'
        '        }\n'
        '      })\n'
        '    return () => {\n'),
    # Answer ก alone - marked `read`, which a list read that lands ends: the
    # fork the review found, and answer ข's declined option made to run (#48).
    's353listendsterms': ('screen',
        '              return { error: true, message: error.message, terms: true }\n',
        '              return { error: true, message: error.message, read: true }\n'),
    # `keep` without its `terms` branch: a write does not end the terms read's
    # refusal - answer ก's declined option made to run (#48).
    's353keepkeepsterms': ('screen',
        '      shown?.terms\n',
        '      false\n'),
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
