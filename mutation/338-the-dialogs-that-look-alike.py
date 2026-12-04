# -*- coding: utf-8 -*-
"""#338 สองหน้าต่างที่ #319 ทำให้หน้าตาเหมือนกัน — `components/FormDialog.js` และ `components/users/AddUserDialog.js`

    python mutation/338-the-dialogs-that-look-alike.py save
    python mutation/338-the-dialogs-that-look-alike.py <mutant>
    python mutation/338-the-dialogs-that-look-alike.py restore

ใบรับงาน `docs/acceptance/338-the-dialogs-that-look-alike.md` · ข้อ 2 และข้อเล็กของ #338

    cd e2e && npx playwright test tests/338a-the-dialogs-that-look-alike.spec.js tests/319a-the-department-form-in-a-dialog.spec.js tests/304a-adding-an-account-in-a-dialog.spec.js --reporter=line

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

## มัตแตนต์

- `s338nofocusback` — `AddUserDialog` อ่านปุ่มที่เปิดมันแล้วไม่คืนโฟกัส คือข้อ 2 ก่อนแก้ ทำให้วิ่งได้ (#115)
- `s338formdialoginline` — `FormDialog` วาดในการ์ดตรงที่หน้าเขียนมัน ไม่ใช่ใน `document.body` คือข้อเล็กก่อนแก้
- `s338adduserinline` — `AddUserDialog` วาดในการ์ดเช่นกัน

## ตารางคำทำนาย (เขียนก่อนกวาด 3 ธ.ค. 2569)

รอบแรกโค้ดสะอาดแดงที่ row 3 row 4 สองในสามรอบ: ค่า *ก่อน* อ่านขณะการ์ดยังเข้ามาไม่สุด ต่างกันเศษพิกเซล (273.87 กับ 274) · มัตแตนต์จึงฆ่าแถวของตัวเองที่ 24 px จริง และฆ่าแถวของอีกตัวที่เศษนั้น ซึ่งไม่ได้พิสูจน์อะไร (#209) · แก้แถวให้รอตำแหน่งนิ่ง แล้วกวาดใหม่ทั้งหมดกับตารางเดิม

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `s338nofocusback` | `338a` *row 1*, *row 2* | row 1 ที่ `'the focus is back on เพิ่มผู้ใช้งาน after ยกเลิก'` · row 2 ที่ `'the focus is back on เพิ่มผู้ใช้งาน after Escape'` — โฟกัสอยู่ที่ `BODY` | `338a` row 3 row 4 (ไม่อ่านโฟกัส) · `304a` ทุกแถว (อ่านโฟกัสตอนหน้าต่างเปิดเท่านั้น) · `319a` ทุกแถว (`FormDialog` ไม่ถูกแก้) |
| `s338formdialoginline` | `338a` *row 3* | `'the department list where it was before the dialog opened'` — ตารางเลื่อนลง 24 px | `338a` row 1 row 2 row 4 (`AddUserDialog`) · `319a` ทุกแถว (ตารางยังวาดอยู่ และ `listTable` ไม่นับตารางในหน้าต่าง) · `304a` ทุกแถว |
| `s338adduserinline` | `338a` *row 4* | `'the user list where it was before the dialog opened'` | `338a` row 1 row 2 (โฟกัสไม่ขึ้นกับที่วาด) row 3 · `304a` ทุกแถว · `319a` ทุกแถว |

## มัตแตนต์เก่าที่ `338a` ไปถึง — คำทำนาย (เขียนก่อนกวาด 3 ธ.ค. 2569 หลังการตรวจ)

ผู้ตรวจของวันนั้นชี้ว่าตารางข้างบนถามแค่มัตแตนต์ใหม่กับสเปกเก่า ไม่ได้ถามกลับ (#248, #257) · ประชากรนับจาก `FILES` ของทุกไฟล์ใน `mutation/`: ทุกมัตแตนต์ที่แก้ `FormDialog.js` `AddUserDialog.js` หรือ `useModalFocus.js` (สิบเอ็ดตัว) และสองตัวที่ทำให้รายการไม่ถูกวาดขณะหน้าต่างเปิด ซึ่งเป็นสิ่งที่แถว 3 แถว 4 อ่าน · มัตแตนต์อื่นของ `Users.js` และ `Departments.js` ไม่ได้ถาม — **ข้ออ้างว่าพวกมันไปไม่ถึง `338a` ยังไม่ได้วัด**

| มัตแตนต์ | `338a` ที่ควรตาย | ตายที่ | หมายเหตุ |
|---|---|---|---|
| `204:nofocusonopen` | ไม่มี | — | ยกเลิกกดแล้วปุ่มนั้นรับโฟกัส Escape ฟังที่ `window` ปุ่มที่เปิดยังได้โฟกัสคืน |
| `204:noescape` | *row 2* | `await expect(dialog).toHaveCount(0)` — **ที่การจัด** (#266) | Escape ไม่ปิด แถวรอหน้าต่างหายจนหมดเวลา ข้อยืนยันของแถวไม่ได้ถูกอ่าน |
| `204:notrap` | ไม่มี | — | |
| `304:notmodal` | ไม่มี | — | `338a` ไม่อ่าน `aria-modal` |
| `304:focusstaysout` | *row 2* | `await expect(dialog).toHaveCount(0)` — ที่การจัด | `useModalFocus` ปิด จึงไม่มี Escape · row 1 รอด |
| `304:escapeignored` | *row 2* | `await expect(dialog).toHaveCount(0)` — ที่การจัด | |
| `304:nomaxheight` · `304:noscroll` | ไม่มี | — | |
| `304:formreplaceslist` | *row 1* *row 2* *row 4* | row 1 row 2 ที่ข้อยืนยันโฟกัส — ปุ่มที่เปิดอยู่ในส่วนที่ถูกถอด ปุ่มหลังปิดเป็นโหนดใหม่ โฟกัสจึงไปไม่ถึง · row 4 ที่บรรทัดข้อยืนยัน แต่ด้วยการรอ `top(list)` จนหมดเวลา เพราะตารางไม่มีให้อ่าน (#139) | การฆ่าของ row 1 row 2 เป็นข้อเท็จจริงของโค้ดนั้น ไม่ใช่ของแถว |
| `319:s319escapewhilesaving` · `319:s319nofocusback` · `321:s321notmodal` | ไม่มี | — | `338a` ไม่อ่าน Escape หรือโฟกัสของ `FormDialog` |
| `319:s319listreplaced` | *row 3* | บรรทัดข้อยืนยันของ row 3 ด้วยการรอ `top(list)` จนหมดเวลา (#139) | |

**ผลกวาด 3 ธ.ค. 2569** (โค้ดสะอาด `338a` ผ่าน 4 · ทุกตัวผ่านประตูที่ถามต้นไม้ #268) — ตรงตามทำนาย **สิบเอ็ดจากสิบสาม**

- `204:noescape` `304:focusstaysout` `304:escapeignored` — **ล้ม 1 ผ่าน 3** row 2 ที่ `await expect(dialog).toHaveCount(0)` ที่การจัด ตามทำนาย
- `304:formreplaceslist` — **ล้ม 3 ผ่าน 1** row 1 row 2 ที่ข้อยืนยันโฟกัส · row 4 ที่ `locator.evaluate` หมดเวลา ตามทำนาย
- `319:s319listreplaced` — **ล้ม 1 ผ่าน 3** row 3 ที่ `locator.evaluate` หมดเวลา ตามทำนาย
- `204:nofocusonopen` `204:notrap` `304:notmodal` `319:s319escapewhilesaving` `319:s319nofocusback` `321:s321notmodal` — **ผ่าน 4** ตามทำนาย
- **`304:nomaxheight` `304:noscroll` — ผิดคำทำนาย: ล้ม 1 ผ่าน 3** row 1 ที่ `dialog.getByRole('button', { name: 'ยกเลิก' }).click()` หมดเวลา — ที่การจัด · หน้าต่างที่ไม่มีเพดานหรือไม่เลื่อนภายในวางปุ่ม *ยกเลิก* ไว้นอกจอ 720 px ของ Playwright · คำทำนายถามว่าแถวอ่านความสูงหรือไม่ ไม่ได้ถามว่าแถวกดอะไรที่อยู่ในหน้าต่าง (#258: คำทำนายเป็นข้ออ้างต่อทุกบรรทัดของแถว) · row 2 ออกด้วย Escape จึงรอด · การฆ่าทั้งสองไม่ได้พิสูจน์อะไรของ `338a` และไม่ได้อ้างในใบรับงาน
"""

from harness import main

FILES = {
    'form': 'frontend/src/components/FormDialog.js',
    'add': 'frontend/src/components/users/AddUserDialog.js',
}

MUTANTS = {
    # ข้อ 2 before the fix: the opener read and never handed the focus back.
    's338nofocusback': ('add',
        '      if (opener && opener !== document.body && opener.isConnected) opener.focus()\n',
        '      if (opener && opener !== document.body && opener.isConnected) opener.blur()\n'),
    # The small item before the fix: the cover drawn where the page writes it.
    's338formdialoginline': [
        ('form',
            '  return createPortal(\n',
            '  return (\n'),
        ('form',
            '    </ContentMotionDIV>,\n    document.body,\n  )\n',
            '    </ContentMotionDIV>\n  )\n'),
    ],
    's338adduserinline': [
        ('add',
            '  return createPortal(\n',
            '  return (\n'),
        ('add',
            '    </ContentMotionDIV>,\n    document.body,\n  )\n',
            '    </ContentMotionDIV>\n  )\n'),
    ],
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
