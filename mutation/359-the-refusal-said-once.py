# -*- coding: utf-8 -*-
"""#359 แถว 4 ของใบ 319–321: ครึ่ง *ครั้งเดียว* ของคำปฏิเสธในหน้าต่าง

    python mutation/359-the-refusal-said-once.py save
    python mutation/359-the-refusal-said-once.py <mutant>
    python mutation/359-the-refusal-said-once.py restore

    cd e2e && npx playwright test tests/319a-the-department-form-in-a-dialog.spec.js tests/320a-the-programme-form-in-a-dialog.spec.js tests/321a-the-subject-form-in-a-dialog.spec.js --reporter=line

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

ทั้งสามจอเขียน `refuse` เหมือนกัน: ขณะหน้าต่างเปิด คำปฏิเสธไปที่ `setRefused` ของหน้าต่างเท่านั้น
มัตแตนต์แต่ละตัวคือคำปฏิเสธที่พูด**สองที่** — ในหน้าต่างและในแบนเนอร์ของหน้าด้วย (`report(error)` หลัง `setRefused`)
แบนเนอร์ของหน้าวาดใต้ `{!editing && <Notice/>}` จึงไม่ถูกวาดขณะหน้าต่างเปิด สำเนาที่สองจึงเห็นได้ก็ต่อเมื่อหน้าต่างปิดแล้ว

## ตารางทำนาย — เขียนและ commit ก่อนการรันครั้งแรก (5 ธ.ค. 2569)

| มัตแตนต์ | spec | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|---|
| `s359departmentstwice` | `319a` | **ไม่มี — ทำนายว่ารอด** | — `319a` row 4 อ่าน `'alerts on the page'` ขณะหน้าต่างเปิด ซึ่งแบนเนอร์ไม่ถูกวาด และไม่อ่านหลังปิด | row 3: คำปฏิเสธของมันตอบแล้ว Escape ปิด แต่ row 3 ไม่อ่านข้อความบนหน้า · row อื่นไม่มีคำปฏิเสธของการบันทึก |
| `s359programstwice` | `320a` | row 3 | `'the refusal on the page once the dialog has gone'` | `'alerts on the page'` ผ่าน (แบนเนอร์ไม่ถูกวาดขณะหน้าต่างเปิด) · row อื่นไม่มีคำปฏิเสธของการบันทึกที่ตอบขณะหน้าต่างเปิด |
| `s359subjectstwice` | `321a` | row 3 | `'the refusal on the page once the dialog has gone'` | เหมือน `s359programstwice` |

ถ้า `s359departmentstwice` รอดตามคำทำนาย `319a` row 4 ได้ข้อยืนยันหลังปิดหน้าต่างแบบ `320a` row 3 แล้วรันมันอีกครั้ง (#118)

## การกวาด — บันทึกผล

รอบแรก 5 ธ.ค. 2569 (`_local/sweep359.txt`) ตรงคำทำนายทั้งสามตัว:

| มัตแตนต์ | spec | ผล | ตายที่ |
|---|---|---|---|
| `s359departmentstwice` | `319a` | 5 ผ่าน — **รอดตามคำทำนาย** | — |
| `s359programstwice` | `320a` | 1 ล้ม 3 ผ่าน | row 3 บรรทัด 121 `'the refusal on the page once the dialog has gone'` |
| `s359subjectstwice` | `321a` | 1 ล้ม 4 ผ่าน | row 3 บรรทัด 122 `'the refusal on the page once the dialog has gone'` |

แล้ว `319a` row 4 ได้ Escape และข้อยืนยันเดียวกันหลังปิดหน้าต่าง รอบที่สองวันเดียวกัน (`_local/sweep359b.txt`): `319a` สะอาด 5 ผ่าน · `s359departmentstwice` 1 ล้ม 4 ผ่าน — row 4 บรรทัด 150 `'the refusal on the page once the dialog has gone'`

## กวาดซ้ำมัตแตนต์ของแฟ้มอื่นที่รัน `319a` — ทำนายก่อนรัน (5 ธ.ค. 2569)

`319a` row 4 ได้ Escape หลังคำปฏิเสธตอบ และข้อยืนยันหลังหน้าต่างปิด ซึ่งมัตแตนต์ที่ไม่มีใครเล็งใหม่อาจไปถึง (#248, #257) · ประชากรคือทุกมัตแตนต์ที่บันทึกการกวาดของแฟ้มมันรัน `319a` (สิบตัว ในแฟ้ม `319` `321` `336` `338`) · รันกับ `319a` อย่างเดียว เพราะ spec อื่นไม่เปลี่ยน · บรรทัดอ้างตาม `319a` ของวันนี้

| มัตแตนต์ | `319a` ที่ควรตาย | ตายที่ | row 4 |
|---|---|---|---|
| `319:s319listreplaced` | row 1 · row 2 | `listTable(page)).toBeVisible()` บรรทัด 76 · 94 | ผ่าน — หลัง Escape ฟอร์มปิด ตารางกลับมา และไม่มีคำปฏิเสธบนหน้า |
| `319:s319escapewhilesaving` | row 3 | `toHaveValue('05')` บรรทัด 117 | ผ่าน — Escape ของ row 4 กดหลังการบันทึกตอบ ปิดเหมือนเดิม |
| `319:s319nofocusback` | row 1 · row 2 | `toBeFocused()` ของแถวเอง | ผ่าน — row 4 ไม่อ่านโฟกัส |
| `319:s319refusalonpage` | row 3 · row 4 | row 3 บรรทัด 122 · row 4 บรรทัด 140 — `getByRole('alert')).toHaveText(REFUSED)` | ตายที่บรรทัด 140 ก่อนถึงบรรทัดใหม่ |
| `321:s321notmodal` | row 1 | `toHaveAttribute('aria-modal', 'true')` | ผ่าน — บทบาทและหัวยังอยู่ Escape ยังปิด |
| `336:s336departmentspagewide` | row 5 | `'Escape in a form whose own save is not out'` บรรทัด 172 | ผ่าน — ธงทั้งหน้าลงเมื่อการบันทึกตอบ |
| `336:s336departmentsnevercleared` | row 3 · **row 4 (ใหม่)** | row 3 บรรทัด 125 · row 4 บรรทัด 149 — `'Escape once it has answered'` | **ตาย** — กุญแจของการเปิดไม่ถูกล้าง หน้าต่างยังคิดว่ากำลังบันทึก Escape จึงไม่ปิด · ตายที่**การจัด**ของข้อยืนยัน *ครั้งเดียว* ไม่ใช่ที่ข้อยืนยันเอง (#266) จึงไม่เพิ่มอะไรให้แถว 4 ของใบ `319` |
| `338:s338nofocusback` | ไม่มี | — | ผ่าน — แก้ `AddUserDialog.js` ไม่ถึงจอนี้ |
| `338:s338formdialoginline` | ไม่มี | — | ผ่าน — หน้าต่างวาดในหน้าแทน portal Escape ยังปิด |
| `338:s338adduserinline` | ไม่มี | — | ผ่าน — เหมือน `s338nofocusback` |

ผล 5 ธ.ค. 2569 (`_local/sweep359c.txt`): **ตรงคำทำนายทั้งสิบตัว** และ tree สะอาดหลังทุกตัว · `s319listreplaced` 2 ล้ม (76 · 94) · `s319escapewhilesaving` 1 ล้ม (117) · `s319nofocusback` 2 ล้ม (85 · 101) · `s319refusalonpage` 2 ล้ม (122 · 140) · `s321notmodal` 1 ล้ม (74) · `s336departmentspagewide` 1 ล้ม (172) · `s336departmentsnevercleared` **2 ล้ม** (125 · 149 — ตัวที่ตายเพิ่ม ที่การจัดของ row 4) · `s338nofocusback` `s338formdialoginline` `s338adduserinline` 5 ผ่าน
"""

from harness import main

FILES = {
    'departments': 'frontend/src/pages/Departments.js',
    'programs': 'frontend/src/pages/Programs.js',
    'subjects': 'frontend/src/pages/Subjects.js',
}

REFUSED_IN_DIALOG = '    if (!error.expired) setRefused({ error: true, message: error.message })\n  }\n'
SAID_TWICE = ('    if (!error.expired) setRefused({ error: true, message: error.message })\n'
              '    report(error)\n  }\n')

MUTANTS = {
    # The refusal said in the dialog and on the page's banner too.
    's359departmentstwice': ('departments', REFUSED_IN_DIALOG, SAID_TWICE),
    's359programstwice': ('programs', REFUSED_IN_DIALOG, SAID_TWICE),
    's359subjectstwice': ('subjects', REFUSED_IN_DIALOG, SAID_TWICE),
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
