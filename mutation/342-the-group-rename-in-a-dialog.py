# -*- coding: utf-8 -*-
"""#342 การเปลี่ยนชื่อกลุ่มงานเป็นหน้าต่างลอย — ยามที่ `pages/StudentGroups.js` ถือสำเนาของตัวเอง

    python mutation/342-the-group-rename-in-a-dialog.py save
    python mutation/342-the-group-rename-in-a-dialog.py <mutant>
    python mutation/342-the-group-rename-in-a-dialog.py restore

คำตอบของเจ้าของงานบน #335 (1 ธ.ค. 2569 · `docs/ui-consistency.md` ข้อ 8) · ใบรับงาน `docs/acceptance/342-group-rename-dialog.md`

    cd e2e && npx playwright test tests/342a-the-group-rename-in-a-dialog.spec.js --reporter=line

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

## มัตแตนต์

ยามที่ใบ `342` §สิ่งที่ยังค้าง เขียนไว้ว่ายังไม่มีแถวและมัตแตนต์เมื่อ 2 ธ.ค. 2569 · พฤติกรรมของ `FormDialog.js` (Escape
และโฟกัส) เป็นของร่วม มัตแตนต์ของมันอยู่ที่แฟ้ม `319` · แฟ้มใหม่แทนการต่อท้ายแฟ้ม `273` หรือ `266` เพราะแถวของมันอยู่ใน
`342a` ซึ่งเป็นแฟ้มใหม่ (#266)

## ตารางคำทำนาย (เขียนก่อนกวาด 2 ธ.ค. 2569)

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `s342refusalonpage` | `342a` *row 2* | `dialog(page).getByRole('alert')).toHaveText(REFUSED)` — คำปฏิเสธไปที่แบนเนอร์ใต้ผ้าคลุม | row 3 ไม่อ่านคำปฏิเสธ และปิดหน้าต่างก่อนมันตอบ · row 1 row 4 row 5 ไม่มีคำปฏิเสธ |
| `s342pagewide` | `342a` *row 3* | *Escape in a dialog whose own save is not out* | row 2: ระหว่างการบันทึกของการเปิดนั้นเอง `busy` กับกุญแจตอบเหมือนกัน · row 4 ไม่กด Escape · row 1 row 5 ไม่บันทึก |
| `s342fieldpagewide` | `342a` *row 3* | *this opening's field while another's save is out* | row 2 ไม่อ่านช่อง · row 4 ไม่อ่านช่องระหว่างค้าง |
| `s342nevercleared` | `342a` *row 2* | *Escape once it has answered* | row 3: หน้าต่างที่เปิดใหม่เป็นการเปิดใหม่ กุญแจค้างอยู่ที่การเปิดก่อน · row 4 ไม่กด Escape |
| `s342closesanother` | `342a` *row 4* | *the dialog the save was not sent from* | row 2 row 3 จบด้วยคำปฏิเสธ ซึ่งไม่ผ่านกิ่งที่ปิด |
| `s342staysacrossjump` | `342a` *row 5* | *the dialog of a group on the other กลุ่มเรียน's cards* | row 1–4 ไม่กระโดด |
"""

from harness import main

FILES = {
    'groups': 'frontend/src/pages/StudentGroups.js',
}

MUTANTS = {
    # The rename's refusal goes to the page's banner, which is behind the cover.
    's342refusalonpage': ('groups',
        '    if (formShown.current) setRefused(said)\n',
        '    if (false) setRefused(said)\n'),
    # #336's mistake: Escape inert while any write on the page is out.
    's342pagewide': ('groups',
        '          saving={savingOf !== null && savingOf === showing.current}\n',
        '          saving={busy}\n'),
    # #336's mistake in the field: locked by a save another opening left out.
    's342fieldpagewide': ('groups',
        '                disabled={savingOf !== null && savingOf === showing.current}\n',
        '                disabled={busy}\n'),
    # #336's other: the key is never put down once the save has answered.
    's342nevercleared': ('groups',
        '    setSavingOf(of => (of === opening ? null : of))\n',
        '    setSavingOf(of => of)\n'),
    # #146's mistake: a save closes whatever dialog is open when it answers.
    's342closesanother': ('groups',
        '        if (showing.current === opening) setRenaming(null)\n',
        '        setRenaming(null)\n'),
    # Before the review of #342: the dialog outlives a jump to another Section.
    's342staysacrossjump': ('groups',
        '  useEffect(() => {\n    setRenaming(null)\n  }, [sectionId])\n',
        '  useEffect(() => {\n  }, [sectionId])\n'),
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
