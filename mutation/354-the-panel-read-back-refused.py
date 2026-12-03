# -*- coding: utf-8 -*-
"""#354 คำปฏิเสธของการอ่านแผงกลับ — `onSection` `confirmRemoval` และ `openSections` ใน `pages/Offerings.js`

    python mutation/354-the-panel-read-back-refused.py save
    python mutation/354-the-panel-read-back-refused.py <mutant>
    python mutation/354-the-panel-read-back-refused.py restore

ใบรับงาน `docs/acceptance/354-the-panel-read-back-refused.md` · คำตอบของเจ้าของงาน 3 ธ.ค. 2569: การอ่านรายการที่ลงไม่จบครึ่งของการอ่านแผง

    cd e2e && npx playwright test tests/354a-the-panel-read-back-refused.spec.js tests/353a-the-terms-read-refused.spec.js tests/351a-a-read-refused-under-the-rename.spec.js tests/343a-the-section-number-in-a-dialog.spec.js --reporter=line

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

## มัตแตนต์

- `s354readbackover` — โค้ดก่อน #354 ที่ `onSection` ทำให้วิ่งได้ (#115): `reportAbout` ทับคำปฏิเสธของการเขียน ไม่มีเครื่องหมาย
- `s354removalreadbackover` — โค้ดก่อน #354 ที่ `confirmRemoval`: `report` ทับคำปฏิเสธของการลบ
- `s354opensunmarked` — คำปฏิเสธของ `openSections` ไม่มีเครื่องหมาย: `catch` ของ `load` จับคู่มันเป็นคำของการเขียน
- `s354listpairspanel` — `catch` ของ `load` ไม่อ่าน `panel`: ผลเดียวกันจากอีกฝั่ง
- `s354keepkeepspanel` — `keep` ไม่มีกิ่งของ `panel`: การบันทึกไม่จบมัน — #348 ก ที่ไม่ได้ใช้ ทำให้วิ่งได้ (#48)
- `s354listendspanel` — คู่ที่มี `wrote` แทน `beside` และ `read` เมื่ออยู่ลำพัง: การอ่านรายการที่ลงจบครึ่งของแผง — ตัวเลือกที่คำตอบของเจ้าของงานไม่เลือก ทำให้วิ่งได้ (#48) · เพิ่มหลังการตรวจ 3 ธ.ค. 2569 ซึ่งหักล้างคำว่า*ไปไม่ถึง*ของรอบแรก

## ตารางคำทำนาย (เขียนก่อนกวาด 3 ธ.ค. 2569)

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `s354readbackover` | `354a` *row 1*, *row 3* (และ *row 5* ซึ่งเพิ่มหลังการกวาดรอบแรก ที่ `"the write's refusal, then the read-back's, after the save"`) | row 1: `"the write's refusal, in: ..."` — แถบเป็นคำของการอ่านกลับอย่างเดียว · row 3: `page.getByRole('status')).toHaveText(...)` — `keep` เก็บคำที่ไม่มีเครื่องหมาย | row 2 row 4 · `353a` `351a` `343a` ทุกแถว |
| `s354removalreadbackover` | `354a` *row 2* | `"the removal's refusal, in: ..."` | row 1 row 3 row 4 · `353a` `351a` `343a` |
| `s354opensunmarked` | `354a` *row 4* | `toHaveText([LIST_REFUSED])` — แถบเป็นคู่ของสองการอ่าน | row 1 ถึง 3 · `353a` `351a` `343a` |
| `s354listpairspanel` | `354a` *row 4* | `toHaveText([LIST_REFUSED])` | row 1 ถึง 3 · `353a` (ไม่มีแถวไหนให้การอ่านรายการถูกปฏิเสธหลังคำของภาค) · `351a` (คำของแผงที่ถูกแทนที่ไม่ใช่ของการกดล่าสุด จึงไม่ได้พูด) · `343a` |
| `s354keepkeepspanel` | `354a` *row 3* | `page.getByRole('status')).toHaveText(...)` | row 1 row 2 row 4 · `353a` (กิ่งของ `terms` คงอยู่) · `351a` `343a` |
| `s354listendspanel` (เขียนหลังรอบแรก ก่อนกวาดตัวเอง) | `354a` *row 5* | `"the write's refusal, then the read-back's, after the save"` — การลงของรายการทิ้งครึ่งของแผง เหลือคำของการเขียน | row 1: ข้อความของคู่เท่าเดิม · row 3: ลำพังเป็น `read` `keep` จบมันเหมือนกัน · row 2 row 4 · `353a` `351a` `343a` |
"""

from harness import main

FILES = {
    'screen': 'frontend/src/pages/Offerings.js',
}

MUTANTS = {
    # The code before #354 at `onSection`: over the write's refusal, unmarked.
    's354readbackover': ('screen',
        "        if (!again.expired) setNotice(saidBesideAWrite('panel', aboutOffering(offering, again.message)))\n",
        '        reportAbout(offering, again)\n'),
    # The code before #354 at `confirmRemoval`.
    's354removalreadbackover': ('screen',
        "          if (!again.expired) setNotice(saidBesideAWrite('panel', again.message))\n",
        '          report(again)\n'),
    # `openSections`' refusal unmarked, which `load`'s `catch` pairs with.
    's354opensunmarked': ('screen',
        "        setNotice(saidBesideAWrite('panel', error.message))\n",
        '        setNotice({ error: true, message: error.message })\n'),
    # `load`'s `catch` reading only the terms' mark.
    's354listpairspanel': ('screen',
        '          if (!shown?.error || shown.read || (outlivesTheList(shown) && !shown.beside)) {\n',
        '          if (!shown?.error || shown.read || (shown.terms && !shown.beside)) {\n'),
    # `keep` without its `panel` branch: a write does not end the read-back's
    # refusal - #348's answer ก not applied (#48).
    's354keepkeepspanel': ('screen',
        '      outlivesTheList(shown)\n',
        '      shown?.terms\n'),
    # The owner's declined option: the read-back's half a list read ends -
    # `wrote` beside the write's, `read` alone, #339's and #348's shapes.
    's354listendspanel': ('screen',
        "        if (!again.expired) setNotice(saidBesideAWrite('panel', aboutOffering(offering, again.message)))\n",
        '        if (!again.expired) setNotice(shown => (shown?.error && !shown.read ? { error: true, message: `${shown.message} ${aboutOffering(offering, again.message)}`, wrote: shown.message } : { error: true, message: aboutOffering(offering, again.message), read: true }))\n'),
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
