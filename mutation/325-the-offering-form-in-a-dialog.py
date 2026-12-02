# -*- coding: utf-8 -*-
"""#325 ฟอร์มเปิดรายวิชาเป็นหน้าต่างลอย — `pages/Offerings.js` ในรูปของ #319 หลัง #336 #337 และ #341

    python mutation/325-the-offering-form-in-a-dialog.py save
    python mutation/325-the-offering-form-in-a-dialog.py <mutant>
    python mutation/325-the-offering-form-in-a-dialog.py restore

คำตอบของเจ้าของงาน 27 พ.ย. 2569 (`docs/ui-consistency.md` ข้อ 8) · ใบรับงาน `docs/acceptance/325-offering-form-dialog.md`

    cd e2e && npx playwright test tests/325a-the-offering-form-in-a-dialog.spec.js --reporter=line

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

## มัตแตนต์

ห้าตัวของ `321` เขียนซ้ำที่หน้านี้ เพราะโค้ดถูกลอกไม่ได้ใช้ร่วม (#83) · พฤติกรรมของ `FormDialog.js` (Escape และโฟกัส)
เป็นของร่วม มัตแตนต์ของมันอยู่ที่แฟ้ม `319` ที่เดียว · แฟ้มใหม่แทนที่จะต่อท้ายแฟ้ม `321` ด้วยเหตุผลของแฟ้มนั้น (#266)

## ตารางคำทำนาย (เขียนก่อนกวาด 30 พ.ย. 2569)

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `s325listreplaced` | `325a` *row 1* | `await expect(listTable(page)).toBeVisible()` — ตารางไม่ถูกวาดระหว่างที่ฟอร์มเปิด | row 2 row 3 ไม่อ่านตาราง · row 4 กด *ยกเลิกการเปิด* ก่อนเปิดฟอร์ม และอ่านแผงตอนเรียนหลังปิด ซึ่งไม่ใช่ตาราง |
| `s325refusalonpage` | `325a` *row 2* | `await expect(dialog(page).getByRole('alert')).toHaveText(REFUSED)` | row 3: คำปฏิเสธตอบหลังฟอร์มที่ส่งถูกปิด จึงไปที่แบนเนอร์ทั้งก่อนและหลัง · row 4: คำปฏิเสธเป็นของการยกเลิก ซึ่งเรียก `report` ไม่ใช่ `refuse` · row 1 ไม่บันทึก |
| `s325pagewide` | `325a` *row 3* | `'Escape in a form whose own save is not out'` | row 2: ระหว่างการบันทึกของการเปิดนั้นเอง ธงทั้งหน้ากับกุญแจตอบเหมือนกัน · row 1 row 4 ไม่กด Escape ระหว่างการบันทึก |
| `s325nevercleared` | `325a` *row 2* | `'Escape once it has answered'` | row 3: ฟอร์มที่เปิดใหม่เป็นการเปิดใหม่ กุญแจค้างอยู่ที่การเปิดก่อน · row 1 row 4 ไม่กด Escape หลังการบันทึก |
| `s325saysover` | `325a` *row 4* | `await expect(page.getByRole('alert')).toHaveText([REFUSED])` — ประโยคสำเร็จเขียนทับคำปฏิเสธ ไม่มี `alert` เหลือ | row 1–3: ไม่มีคำปฏิเสธค้างในแบนเนอร์ตอนประโยคสำเร็จถูกพูด |
"""

from harness import main

FILES = {
    'offerings': 'frontend/src/pages/Offerings.js',
}

MUTANTS = {
    # The form takes the list's place again, the shape before this ticket.
    's325listreplaced': [
        ('offerings',
         '          block still find it (#189). */}\n'
         '        <>\n',
         '          block still find it (#189). */}\n'
         '        {!opening && <>\n'),
        ('offerings',
         '        </>\n'
         '\n'
         '      {term && (\n',
         '        </>}\n'
         '\n'
         '      {term && (\n'),
    ],
    # The save's refusal goes to the page's banner, which is behind the cover.
    's325refusalonpage': ('offerings',
        '    if (!formShown.current) return report(error)\n',
        '    return report(error)\n'),
    # #336's mistake: Escape inert while any save on the page is out.
    's325pagewide': ('offerings',
        '          saving={savingOf !== null && savingOf === showing.current}\n',
        '          saving={busy}\n'),
    # #336's other: the key is never put down once the save has answered.
    's325nevercleared': ('offerings',
        '      setSavingOf(of => (of === sent ? null : of))\n',
        '      void setSavingOf\n'),
    # #337's mistake: the save's sentence written over a refusal nobody read.
    's325saysover': ('offerings',
        '            setNotice(shown => (shown?.error && !shown.read ? shown : said))\n',
        '            setNotice(said)\n'),
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
