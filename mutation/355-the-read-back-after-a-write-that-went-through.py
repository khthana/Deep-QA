# -*- coding: utf-8 -*-
"""#355 การอ่านแผงกลับหลังการเขียนที่สำเร็จ — `onSection` ใน `pages/Offerings.js`

    python mutation/355-the-read-back-after-a-write-that-went-through.py save
    python mutation/355-the-read-back-after-a-write-that-went-through.py <mutant>
    python mutation/355-the-read-back-after-a-write-that-went-through.py restore

ใบรับงาน `docs/acceptance/355-the-read-back-after-a-write-that-went-through.md` · คำตอบของเจ้าของงาน 3 ธ.ค. 2569: ข คำของการอ่านอย่างเดียว

    cd e2e && npx playwright test tests/355a-the-read-back-after-a-write-that-went-through.spec.js tests/354a-the-panel-read-back-refused.spec.js tests/343a-the-section-number-in-a-dialog.spec.js --reporter=line

`s355saveanypanel` ผ่าน `save` จึงกวาดกับ `23a-offerings` และ `140a-superseded-handler-reload` ด้วย

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

## มัตแตนต์

- `s355readaswrite` — โค้ดก่อน #355 ทำให้วิ่งได้ (#115): การอ่านกลับอยู่ใน `try` ของการเขียน คำปฏิเสธของมันตกไปที่ `catch` ของการเขียน
- `s355saysthesentence` — ประโยคสำเร็จขึ้นทับคำของการอ่าน — ตัวเลือก ค ที่คำตอบไม่เลือก ทำให้วิ่งได้ (#48)
- `s355removalreadaswrite` — โค้ดก่อน #355 ที่ `confirmRemoval`: การอ่านกลับอยู่ใน `try` ของการลบ `catch` อ่านซ้ำ คำที่ยืนอยู่จึงขึ้นสองครั้ง · เพิ่มหลังการตรวจ 3 ธ.ค. 2569 ซึ่งหักล้างคำว่า*เห็นเหมือนกันทั้งสองฝั่ง*
- `s355removalunnamed` — คำของการอ่านกลับหลังการลบไม่บอกรายวิชา
- `s355saveanypanel` — การอ่านกลับหลังการบันทึกพูดคำปฏิเสธโดยไม่ถามว่าแผงนั้นยังเป็นแผงที่ถาม (#139) · เพิ่มเมื่อ `guards-with-no-mutant.js` แดงที่บรรทัดนั้น 3 ธ.ค. 2569

## ตารางคำทำนาย (เขียนก่อนกวาด 3 ธ.ค. 2569)

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `s355readaswrite` | `355a` *row 1*, *row 2* | row 1: `'the add field, emptied by a write that went through'` — `onSection` ตอบ `false` ช่องจึงคงเลขไว้ · row 2: `'the dialog, closed by a rename that went through'` — `refuse` รับคำของการอ่านเข้าหน้าต่าง หน้าต่างค้าง | `354a` ทุกแถว (การเขียนในแถวเหล่านั้นถูกปฏิเสธ ไม่ผ่านกิ่งนี้) · `343a` ทุกแถว |
| `s355saysthesentence` | `355a` *row 1*, *row 2* | `"the read-back's refusal alone"` — แถบเป็นประโยคสำเร็จ (`status`) ไม่มี `alert` | `355a` row 3 (การลบพูดประโยคของมันก่อนการอ่าน ไม่ผ่านบรรทัดนี้) · `354a` `343a` ทุกแถว (การอ่านกลับไม่ถูกปฏิเสธหลังการเขียนที่สำเร็จ) |
| `s355removalreadaswrite` (เขียนหลังรอบแรก ก่อนกวาดตัวเอง) | `355a` *row 3* | `"the read-back's refusal, once"` — แถบเป็นคำเดียวกันสองครั้ง · ถ้าผ่านบรรทัดนั้นไปได้ `'the panel read once'` ได้ 2 | row 1 row 2 · `354a` (row 2 ที่การลบถูกปฏิเสธ ไม่ผ่านกิ่งนี้) · `343a` |
| `s355removalunnamed` (เขียนหลังรอบแรก ก่อนกวาดตัวเอง) | `355a` *row 3* | `"the read-back's refusal, once"` — ไม่มี *(รายวิชา …)* | row 1 row 2 · `354a` `343a` |
| `s355saveanypanel` (เขียนหลังรอบที่สอง ก่อนกวาดตัวเอง) | `355a` *row 4* | `'no refusal of the panel the person left'` — คำของแผงที่บันทึกขึ้นบนแผงของรายวิชาอื่น | row 1 row 2 row 3 (ไม่ผ่าน `save`) · `354a` `343a` · `23a` `140a` (การอ่านกลับหลังการบันทึกไม่ถูกปฏิเสธ) |
"""

from harness import main

FILES = {
    'screen': 'frontend/src/pages/Offerings.js',
}

MUTANTS = {
    # The code before #355: the read-back inside the write's `try`.
    's355readaswrite': ('screen',
        '      const drawn = await refresh(offering.id, ask).then(\n'
        '        () => true,\n'
        '        refused => {\n'
        "          if (!refused.expired) setNotice(saidBesideAWrite('panel', aboutOffering(offering, refused.message)))\n"
        '          return false\n'
        '        }\n'
        '      )\n',
        '      await refresh(offering.id, ask)\n'
        '      const drawn = true\n'),
    # The code before #355 at the removal: the read-back in the removal's
    # `try`, so its `catch` says it and reads again (review of 3 December 2569).
    's355removalreadaswrite': ('screen',
        '        const removedFrom = viewing\n'
        '        await refresh(removedFrom.id, ask).catch(refused => {\n'
        '          if (!refused.expired && asked.current === ask) {\n'
        "            setNotice(saidBesideAWrite('panel', aboutOffering(removedFrom, refused.message)))\n"
        '          }\n'
        '        })\n',
        '        await refresh(viewing.id, ask)\n'),
    # The removal's read-back unnamed - `report`'s bare message.
    's355removalunnamed': ('screen',
        "            setNotice(saidBesideAWrite('panel', aboutOffering(removedFrom, refused.message)))\n",
        "            setNotice(saidBesideAWrite('panel', refused.message || removedFrom.id))\n"),
    # The save's read-back said without asking whether its panel is still the
    # one asked for (#139) - added when `guards-with-no-mutant.js` went red here.
    's355saveanypanel': ('screen',
        '          if (!unopened.expired && asked.current === ask) {\n',
        '          if (!unopened.expired) {\n'),
    # Answer ค made to run: the sentence said whether or not the read drew.
    's355saysthesentence': ('screen',
        '      if (message && drawn) {\n',
        '      if (message) {\n'),
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
