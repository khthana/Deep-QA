# -*- coding: utf-8 -*-
"""#343 การแก้เลขกลุ่มเรียนเป็นหน้าต่างลอย — ยามของ `components/offerings/SectionsPanel.js` และ `pages/Offerings.js`

    python mutation/343-the-section-number-in-a-dialog.py save
    python mutation/343-the-section-number-in-a-dialog.py <mutant>
    python mutation/343-the-section-number-in-a-dialog.py restore

คำตอบของเจ้าของงานบน #335 (1 ธ.ค. 2569 · `docs/ui-consistency.md` ข้อ 8) · ใบรับงาน `docs/acceptance/343-section-number-dialog.md`

    cd e2e && npx playwright test tests/343a-the-section-number-in-a-dialog.spec.js --reporter=line

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

## มัตแตนต์

ยามที่ใบ `343` §สิ่งที่ยังค้าง เขียนไว้ว่ายังไม่มีแถวและมัตแตนต์เมื่อ 2 ธ.ค. 2569 · `FormDialog.js` เป็นของแฟ้ม `319`

## ตารางคำทำนาย (เขียนก่อนกวาด 2 ธ.ค. 2569)

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `s343refusalonpage` | `343a` *row 2* | `dialog(page).getByRole('alert')).toHaveText(REFUSED)` — `refuse` ตอบ `false` คำปฏิเสธไปที่แบนเนอร์ใต้ผ้าคลุม | row 3 ปิดหน้าต่างก่อนคำปฏิเสธตอบ · row 4 คำปฏิเสธเป็นของการลบ ซึ่งไม่ส่ง `refuse` · row 1 ไม่บันทึก |
| `s343pagewide` | `343a` *row 3* | *Escape in a dialog whose own save is not out* | row 2: ระหว่างการบันทึกของการเปิดนั้นเอง `busy` กับกุญแจตอบเหมือนกัน · row 4 ไม่กด Escape |
| `s343fieldpagewide` | `343a` *row 3* | *this opening's field while another's save is out* | row 2 ไม่อ่านช่องระหว่างค้าง · row 4 เติมช่องหลังการลบตอบ เมื่อ `busy` ลงแล้ว |
| `s343nevercleared` | `343a` *row 2* | *Escape once it has answered* | row 3 เปิดใหม่เป็นการเปิดใหม่ · row 4 ไม่กด Escape |
| `s343pressclears` | `343a` *row 4* | `page.getByRole('alert')).toHaveText([...REFUSED])` — การกดล้างคำปฏิเสธของการลบ | row 2 row 3: แบนเนอร์ว่างอยู่แล้วตอนกด |
| `s343saysover` | `343a` *row 4* | `page.getByRole('alert')).toHaveText([...REFUSED])` — ประโยคสำเร็จเขียนทับคำปฏิเสธ | row 2 row 3 จบด้วยคำปฏิเสธ ไม่มีประโยคสำเร็จ |
"""

from harness import main

FILES = {
    'panel': 'frontend/src/components/offerings/SectionsPanel.js',
    'offerings': 'frontend/src/pages/Offerings.js',
}

MUTANTS = {
    # The dialog's refusal goes to the page's banner, which is behind the cover.
    's343refusalonpage': ('panel',
        '        if (error.expired || !formShown.current || showing.current !== opening) return false\n',
        '        if (true || error.expired || !formShown.current || showing.current !== opening) return false\n'),
    # #336's mistake: Escape inert while any write on the page is out.
    's343pagewide': ('panel',
        '        saving={opened}\n',
        '        saving={busy}\n'),
    # #336's mistake in the field: locked by a save another opening left out.
    's343fieldpagewide': ('panel',
        '              disabled={opened}\n',
        '              disabled={busy}\n'),
    # #336's other: the key is never put down once the save has answered.
    's343nevercleared': ('panel',
        '      setSavingOf(of => (of === opening ? null : of))\n',
        '      setSavingOf(of => of)\n'),
    # The review of #343's finding: the press clears a refusal nobody read.
    's343pressclears': ('offerings',
        '    setNotice(refuse ? keep(null) : null)\n',
        '    setNotice(null)\n'),
    # #337's mistake: the save's sentence written over a refusal nobody read.
    's343saysover': ('offerings',
        '        setNotice(refuse ? keep(said) : said)\n',
        '        setNotice(said)\n'),
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
