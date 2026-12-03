# -*- coding: utf-8 -*-
"""#352 คู่ของ #339 กับประโยคที่ฝากไว้ — effect ของ `pages/Users.js`

    python mutation/352-the-pair-and-the-held-sentence.py save
    python mutation/352-the-pair-and-the-held-sentence.py <mutant>
    python mutation/352-the-pair-and-the-held-sentence.py restore

ใบรับงาน `docs/acceptance/352-the-pair-and-the-held-sentence.md`

    cd e2e && npx playwright test tests/352a-the-pair-and-the-held-sentence.spec.js tests/339a-two-refusals-and-the-held-sentence.spec.js --reporter=line

พอร์ตอ่านจากย่อหน้า **Ports** ของ `e2e/README.md` (#237)

## มัตแตนต์

- `s352usersdropshalf` — ข้อเสนอของตั๋วทำให้วิ่งได้ (#48): บรรทัดของ #350 ก่อน updater ของประโยคที่ฝากไว้ · ครึ่งของการโหลดที่ยังอยู่บนแถบตอน effect นี้วิ่งถูกปฏิเสธหลังการโหลดที่ลงครั้งสุดท้าย จึงค้างจ่าย และบรรทัดนั้นจะทิ้งมัน
- `s352usersheldkeepshalf` — โค้ดก่อน #352 ทำให้วิ่งได้ (#115): กิ่งที่ฝากของ `load` ไม่ตัดครึ่งของการโหลด · ผู้ตรวจ 3 ธ.ค. 2569 พบทางเข้า

สำเนาใน `Offerings.js` ไม่มีแถว จึงไม่มีมัตแตนต์

## ตารางคำทำนาย (เขียนก่อนกวาด 3 ธ.ค. 2569)

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `s352usersdropshalf` | `352a` *row 1* | `'the pair whole: the search was refused after the held read landed'` — แถบเหลือคำปฏิเสธของการลบอย่างเดียว | `339a` ทั้งสี่แถว: row 4 ผ่าน effect นี้แต่แถบไม่มีคู่ (ไม่มี `wrote`) บรรทัดนั้นไม่ทำอะไร · row 1–3 อยู่บนจอที่ไม่มี effect นี้ หรือไม่ฝากประโยค · `352a` row 2: บรรทัดของ `load` ตัดครึ่งไปก่อน effect วิ่งแล้ว แถบไม่มี `wrote` ให้บรรทัดนี้ทำ |
| `s352usersheldkeepshalf` | `352a` *row 2* | `"the write's refusal alone: a read landed after the search was refused"` — แถบยังเป็นคู่ | `352a` row 1: การโหลดที่ลงใต้หน้าต่างลงก่อนคู่เกิด บรรทัดไม่มีอะไรให้ตัด · `339a` ทั้งสี่แถว: ไม่มีคู่ใต้หน้าต่าง |
"""

from harness import main

FILES = {
    'users': 'frontend/src/pages/Users.js',
}

MUTANTS = {
    # The code before #352: the held branch re-holds and leaves the half.
    's352usersheldkeepshalf': ('users',
        '            waiting.current = { ...waiting.current, held: true }\n'
        '            setNotice(shown => (shown?.wrote ? { error: true, message: shown.wrote } : shown))\n',
        '            waiting.current = { ...waiting.current, held: true }\n'),
    # The ticket's proposal: #350's line before the held sentence's updater.
    's352usersdropshalf': ('users',
        '      setNotice(shown => (shown?.error && !shown.read ? shown : held.said))\n',
        '      setNotice(shown => (shown?.wrote ? { error: true, message: shown.wrote } : shown))\n'
        '      setNotice(shown => (shown?.error && !shown.read ? shown : held.said))\n'),
}

if __name__ == '__main__':
    main(FILES, MUTANTS)
