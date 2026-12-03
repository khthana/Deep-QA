# -*- coding: utf-8 -*-
"""#339 คำปฏิเสธสองคำ และประโยคที่พักไว้ของจอผู้ใช้งาน — สามจอที่ #337 แก้

    python mutation/339-two-refusals-and-the-held-sentence.py save
    python mutation/339-two-refusals-and-the-held-sentence.py <mutant>
    python mutation/339-two-refusals-and-the-held-sentence.py restore

คำตอบของเจ้าของงาน 3 ธ.ค. 2569 บน #339 ข้อ 2 คือ **ก. แสดงทั้งสองคำ** · ใบรับงาน `docs/acceptance/339-two-refusals-and-the-held-sentence.md`

    cd e2e && npx playwright test tests/339a-two-refusals-and-the-held-sentence.spec.js --reporter=line

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

## มัตแตนต์

- **`s339<จอ>readover`** สามตัว ข้อ 2 ตัวเลือก ค. (วันนี้ก่อนแก้): คำปฏิเสธของการโหลดเขียนทับคำปฏิเสธของการเขียนที่ยังไม่มีใครอ่าน · บรรทัดลอกกันสามจอ จึงจอละตัว (#83)
- **`s339<จอ>keepswrite`** สามตัว ข้อ 2 ตัวเลือก ข.: เก็บคำปฏิเสธของการเขียน ไม่พูดคำของการโหลด (#48 — เพิ่มหลังผู้ตรวจ 3 ธ.ค. 2569 ซึ่งชี้ว่าคำทำนายว่าแถวเดียวกันจับได้ไม่ใช่การฆ่า #51)
- **`s339<จอ>grows`** สามตัว ข้อค้นพบของผู้ตรวจ 3 ธ.ค. 2569 ทำให้วิ่งได้: คู่ไม่เก็บ `wrote` จึงต่อคำของการโหลดเพิ่มทุกครั้งที่การโหลดถูกปฏิเสธ
- **`s339usersheldsaysover`** ข้อ 1: effect ที่พูดประโยคที่พักไว้ของ `Users.js` พูดทับทุกอย่าง — updater ก่อน #337 · ทางเข้าคือแถว 4 ซึ่งหัววัด 3 ธ.ค. 2569 พบ

## ตารางคำทำนาย (เขียนก่อนกวาด 3 ธ.ค. 2569)

กวาดกับ `339a` และแฟ้มที่อ่านบรรทัดเดียวกัน: `337a 348a 203a 238a` · แถว 1–3 มีสองข้ออ้างตามลำดับ: คู่แรก (*the write's refusal and the read's, in that order*) แล้วการโหลดครั้งที่สอง (*the write's refusal and the second read's, and nothing else*) — `grows` ไม่แตะคู่แรก จึงตายที่ข้ออ้างที่สอง (#88)

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `s339departmentsreadover` | `339a` *row 1: ข้อมูลภาควิชา …* | *the write's refusal and the read's, in that order* — ได้คำของการโหลดคำเดียว | แถวอื่นของ `339a` · `337a` `348a` (การโหลดสำเร็จ ไม่ถึง `catch`) · `203a 238a` (ไม่มีแถวใดถือคำปฏิเสธของการเขียนไว้ตอนที่การโหลดถูกปฏิเสธ) |
| `s339programsreadover` | `339a` *row 2: ข้อมูลหลักสูตร …* | เหมือนข้างบน | เหมือนข้างบน |
| `s339usersreadover` | `339a` *row 3: ข้อมูลผู้ใช้งาน …* | เหมือนข้างบน | เหมือนข้างบน |
| `s339departmentskeepswrite` | `339a` *row 1: ข้อมูลภาควิชา …* | *the write's refusal and the read's, in that order* — ได้คำของการเขียนคำเดียว | แถวอื่นของ `339a` · `337a 348a 203a 238a` |
| `s339departmentsgrows` | `339a` *row 1: ข้อมูลภาควิชา …* | *the write's refusal and the second read's, and nothing else* — ได้สามประโยค | แถวอื่นของ `339a` · `337a 348a 203a 238a` (ไม่มีแถวใดปฏิเสธการโหลดสองครั้ง) |
| `s339programskeepswrite` | `339a` *row 2: ข้อมูลหลักสูตร …* | *the write's refusal and the read's, in that order* — ได้คำของการเขียนคำเดียว | แถวอื่นของ `339a` · `337a 348a 203a 238a` |
| `s339programsgrows` | `339a` *row 2: ข้อมูลหลักสูตร …* | *the write's refusal and the second read's, and nothing else* — ได้สามประโยค | แถวอื่นของ `339a` · `337a 348a 203a 238a` (ไม่มีแถวใดปฏิเสธการโหลดสองครั้ง) |
| `s339userskeepswrite` | `339a` *row 3: ข้อมูลผู้ใช้งาน …* | *the write's refusal and the read's, in that order* — ได้คำของการเขียนคำเดียว | แถวอื่นของ `339a` · `337a 348a 203a 238a` |
| `s339usersgrows` | `339a` *row 3: ข้อมูลผู้ใช้งาน …* | *the write's refusal and the second read's, and nothing else* — ได้สามประโยค | แถวอื่นของ `339a` · `337a 348a 203a 238a` (ไม่มีแถวใดปฏิเสธการโหลดสองครั้ง) |
| `s339usersheldsaysover` | `339a` *row 4: ข้อมูลผู้ใช้งาน - a held import sentence …* | *the refusal, and not the held sentence over it* — `{ refusal: 0, outside: 1 }` | แถวอื่นของ `339a` · `337a 348a 203a 238a` (ไม่มีแถวใดพักประโยคไว้ขณะมีคำปฏิเสธบนแถบ) |
"""
from harness import main

FILES = {
    'departments': 'frontend/src/pages/Departments.js',
    'programs': 'frontend/src/pages/Programs.js',
    'users': 'frontend/src/pages/Users.js',
}

# Half 2's declined option ค, as it was before #339: the read's refusal over the write's.
OVER_FROM = (
    '          if (!shown?.error || shown.read) {\n'
)
OVER_TO = (
    '          if (true) {\n'
)
# Half 2's declined option ข: the write's refusal kept, the read's not said.
KEEP_FROM = "          return { error: true, message: `${wrote} ${error.message}`, wrote }\n"
KEEP_TO = '          return { error: true, message: wrote, wrote }\n'
# The review's finding, made to run: the pair grows with each refused read.
GROW_FROM = '          const wrote = shown.wrote ?? shown.message\n'
GROW_TO = '          const wrote = shown.message\n'

MUTANTS = {
    's339departmentsreadover': ('departments', OVER_FROM, OVER_TO),
    's339departmentskeepswrite': ('departments', KEEP_FROM, KEEP_TO),
    's339departmentsgrows': ('departments', GROW_FROM, GROW_TO),
    's339programsreadover': ('programs', OVER_FROM, OVER_TO),
    's339programskeepswrite': ('programs', KEEP_FROM, KEEP_TO),
    's339programsgrows': ('programs', GROW_FROM, GROW_TO),
    's339usersreadover': ('users', OVER_FROM, OVER_TO),
    's339userskeepswrite': ('users', KEEP_FROM, KEEP_TO),
    's339usersgrows': ('users', GROW_FROM, GROW_TO),
    's339usersheldsaysover': ('users',
        '      setNotice(shown => (shown?.error && !shown.read ? shown : held.said))\n',
        '      setNotice(held.said)\n'),
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
