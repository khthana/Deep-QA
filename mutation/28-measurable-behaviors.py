# -*- coding: utf-8 -*-
"""
#28 พฤติกรรมที่วัดผลได้ตาม CLO - what is inside one CLO.

Thirteen mutants. The pair worth reading first are `removeslast` and
`silentdelete`: both leave every status code correct and differ only in what
actually happened to the rows - one removes the wrong one, the other removes
nothing - which is exactly the difference between "the screen agreed" and "it
happened" that a row asserting on the response would never see.

One mutant steps outside the ticket's files. `anysection` breaks `offeringOf`
in `backend/routes/clos.js`, because that is where the teaching register's
join lives - #28 imports the question rather than asking it again, so the only
honest way to break "a Section that is somebody else's is refused" is to break
it where it is decided. `23:firstrole` set the precedent, and the acceptance
document carries the reason.

The row this file has no mutant for is the shared list (row 2). A behaviour
carries a `clo_id` and nothing else - no Section, no owner - so there is no
column a mutant could filter by to give two ตอนเรียน two copies. The closest
lie, `ORDER BY random()`, flakes on a two-row list rather than proves
anything. That gap is recorded in the acceptance document rather than papered
over, as #25 recorded `noinsert`.

    python mutation/28-measurable-behaviors.py save
    python mutation/28-measurable-behaviors.py <mutant>
    python mutation/28-measurable-behaviors.py restore

Killing them:

    cd e2e && npx playwright test tests/28a-measurable-behaviors.spec.js

## ตารางมัตแตนต์ — บันทึกย้อนหลัง ไม่ใช่คำทำนาย (#259 · 1 พ.ย. 2569)

แถวข้างล่างเขียน**หลัง**การกวาด กฎ *เขียนตารางก่อนรันมัตแตนต์ตัวแรก* (#255) ผูกตั้งแต่ใบที่ลง
หลัง `258` เป็นต้นไป สิ่งที่แถวเหล่านี้เป็นจึงเป็นการ**จด**ว่าอะไรตายไปแล้ว ไม่ใช่คำทำนาย
(#54 — ลงวันที่ ไม่ใช่ลบ) ที่มาของทุกแถวอ้างไว้ในแถวเอง คือตารางมัตแตนต์และแถว ⚙ ของ
`docs/acceptance/` ไม่ใช่ความจำ **สิ่งที่แถวพวกนี้ไม่ได้บอก**คือจำนวนข้อที่ตายทั้งการกวาด
เว้นที่ใบรับงานจดไว้ และคำที่คัดมาเป็นคำของวันที่กวาด ไม่ใช่ของวันนี้ (#173)

| ชื่อ | สิ่งที่มันทำ | ข้อยืนยันที่มันฆ่า (บันทึกย้อนหลัง) |
|---|---|---|
| `linkdropsclo` | **แตะอะไร** การ์ด #27 · **ทำอะไร** ลิงก์ทิ้ง clo id | **แถวที่มันค้ำ · ตายที่** แถว 1 · บรรทัด 73 — GET ที่รอไม่มีวันมา · **แถวอื่นที่ตายไปด้วย** ไม่มี · ที่มา `docs/acceptance/28-measurable-behaviors.md:154` |
| `orderbyid` | **แตะอะไร** route · **ทำอะไร** รายการเรียงตาม id ใหม่ก่อน | **แถวที่มันค้ำ · ตายที่** แถว 1 · บรรทัด 88 `[1, 2]` ได้ `[2, 1]` · **แถวอื่นที่ตายไปด้วย** 4 (148), 5 (189), 6 (208) — ลำดับผิดตัวเดียวกันถูกอ่านทุกที่ **แถว 2 รอด** เพราะสองจอวาดลำดับผิดเหมือนกัน ซึ่งบอกว่าแถว 2 ไม่เคยพูดเรื่องลำดับ · ที่มา `docs/acceptance/28-measurable-behaviors.md:155` |
| `noupdate` | **แตะอะไร** route · **ทำอะไร** การแก้ตอบ 200 แต่ไม่เขียน (`COALESCE` — พารามิเตอร์ยังผูกครบ ตามบทเรียน `27:nodetail`) | **แถวที่มันค้ำ · ตายที่** แถว 3 · บรรทัด 128 · **แถวอื่นที่ตายไปด้วย** ไม่มี · ที่มา `docs/acceptance/28-measurable-behaviors.md:156` |
| `nextnumber` | **แตะอะไร** route · **ทำอะไร** เลขถัดไปข้ามหนึ่ง | **แถวที่มันค้ำ · ตายที่** แถว 4 · บรรทัด 162 `behaviorCard(3)` · **แถวอื่นที่ตายไปด้วย** 5 (189) — การปนเปื้อน: แถว 4 ตายก่อนเก็บกวาดของตัวเอง CLO-9 จึงมีข้อค้าง ไม่ใช่หลักฐานของแถว 5 · ที่มา `docs/acceptance/28-measurable-behaviors.md:157` |
| `savenoreload` | **แตะอะไร** หน้าจอ · **ทำอะไร** บันทึกแล้วไม่โหลดรายการใหม่ | **แถวที่มันค้ำ · ตายที่** แถว 4 · บรรทัด 162 · **แถวอื่นที่ตายไปด้วย** 3 (128) — การแก้ที่ไม่ถูกวาดคือความพังเดียวกันคนละกริยา · 5 (189) — การปนเปื้อนแบบเดียวกับ `nextnumber` · ที่มา `docs/acceptance/28-measurable-behaviors.md:158` |
| `taglabelraw` | **แตะอะไร** หน้าจอ · **ทำอะไร** แถวแสดงค่า enum ดิบแทนคำไทย | **แถวที่มันค้ำ · ตายที่** แถว 4 · บรรทัด 163 `getByText('ประเมินค่า')` · **แถวอื่นที่ตายไปด้วย** 5 (189) — การปนเปื้อนแบบเดียวกัน · ที่มา `docs/acceptance/28-measurable-behaviors.md:159` `docs/acceptance/28-measurable-behaviors.md:89` |
| `norenumber` | **แตะอะไร** route · **ทำอะไร** ลบแล้วไม่จัดเลขใหม่ | **แถวที่มันค้ำ · ตายที่** แถว 5 · บรรทัด 192 `[1, 2, 3]` ได้ `[1, 2, 4]` · **แถวอื่นที่ตายไปด้วย** ไม่มี · ที่มา `docs/acceptance/28-measurable-behaviors.md:160` |
| `removeslast` | **แตะอะไร** route · **ทำอะไร** DELETE เมินแถวที่ถูกขอ ไปเอาแถวท้ายสุด — เลขทุกตัวถูกหมดหลังจากนั้น | **แถวที่มันค้ำ · ตายที่** แถว 5 · บรรทัด 193 — assertion เรื่อง**เนื้อหา**เป็นตัวเดียวที่เห็น · **แถวอื่นที่ตายไปด้วย** ไม่มี — แถว 4 ลบแถวท้ายอยู่แล้วจึงรอด ซึ่งคือเหตุผลที่แถว 5 ต้องลบจากกลาง · ที่มา `docs/acceptance/28-measurable-behaviors.md:161` |
| `silentdelete` | **แตะอะไร** route · **ทำอะไร** DELETE ไม่ลบอะไรแต่ตอบ 204 | **แถวที่มันค้ำ · ตายที่** แถว 4 · บรรทัด 168 poll เก็บกวาดที่ไม่ยอมกลับเป็น `[1, 2]` · **แถวอื่นที่ตายไปด้วย** 5 (189) — รายการที่ควรหดไม่หด · ที่มา `docs/acceptance/28-measurable-behaviors.md:162` |
| `cancelremoves` | **แตะอะไร** หน้าจอ · **ทำอะไร** ปุ่ม *ยกเลิก* ต่อสายไปที่การลบ | **แถวที่มันค้ำ · ตายที่** แถว 6 · บรรทัด 206 `toEqual([])` · **แถวอื่นที่ตายไปด้วย** ไม่มี · ที่มา `docs/acceptance/28-measurable-behaviors.md:163` |
| `anysection` | **แตะอะไร** **`clos.js`** · **ทำอะไร** ทะเบียนผู้สอนหลุดจาก WHERE ของ `offeringOf` | **แถวที่มันค้ำ · ตายที่** แถว 7 · บรรทัด 227 — 404 กลายเป็น 200 · **แถวอื่นที่ตายไปด้วย** ไม่มี · ที่มา `docs/acceptance/28-measurable-behaviors.md:164` |
| `swallowrefusal` | **แตะอะไร** หน้าจอ · **ทำอะไร** จอกลืนคำปฏิเสธตอนโหลด — เล็งใหม่ 22 ก.ย. 2569 เพราะ #151 ลบบรรทัด `setData(null)` ที่มันยก กวาดซ้ำแล้ว ฆ่าแถวเดิม | **แถวที่มันค้ำ · ตายที่** แถว 7 · บรรทัด 228 — แถบไม่ขึ้น · **แถวอื่นที่ตายไปด้วย** 8 (242) — การกลืนเดียวกัน คนละประโยคข้างใน · ที่มา `docs/acceptance/28-measurable-behaviors.md:165` |
| `wrongsentence` | **แตะอะไร** route · **ทำอะไร** CLO ที่ไม่พบตอบประโยคของตอนเรียน | **แถวที่มันค้ำ · ตายที่** แถว 8 · บรรทัด 242 `getByText(cloNotFound)` · **แถวอื่นที่ตายไปด้วย** ไม่มี — แถว 7 ยังยืน ซึ่งคือสิ่งที่แยกข้ออ้างของสองแถวออกจากกัน · ที่มา `docs/acceptance/28-measurable-behaviors.md:166` |

## `savenoreload` ได้แถวเพิ่มหนึ่งแถวเมื่อ 4 พ.ย. 2569 (#266)

`e2e/tests/266a-the-list-a-handler-reloads-across-a-history-jump.spec.js` กด *บันทึก* ของ
`MeasurableBehaviors` แล้วรอให้การโหลดใหม่ **ถูกส่ง** ก่อนกระโดด มัตแตนต์ตัวนี้ทำให้ไม่มีการโหลดใหม่
ถูกส่งเลย จำนวนของมันจึงหมดอายุ **โดยไม่มีอะไรรายงาน** — สมอยังตรงและโค้ดที่มันแก้ไม่ถูกแตะ
มีแต่การรันใหม่ที่พูดได้ (#248, #257) ตารางคำทำนายเขียนก่อนรัน อยู่ใน
`mutation/266-the-list-a-handler-reloads-across-a-history-jump.py` และบันทึกดิบอยู่ที่
`_local/sweep266-results.txt` ซึ่งอยู่ใน `_local/` จึงไม่ถูกคอมมิต

**ล้ม 1 ผ่าน 8 จาก 9** แถว *บันทึก* ของ `MeasurableBehaviors` แถวเดียว และตายที่ **timeout ของ
`page.waitForResponse`** ซึ่งรอคำขอที่ไม่มีใครส่ง ไม่ใช่ที่ `toEqual` — *การอ่านของที่มัตแตนต์
ทำให้ไม่มีอยู่คือการรอ ไม่ใช่ข้อยืนยัน* (#139) ที่แถวนั้นได้จากมันจึงเป็นข้ออ้างเรื่อง
**การไปถึง**: การกดนั้นสั่งโหลดรายการใหม่จริง ส่วนข้ออ้างว่ารายการที่โหลดมาไม่วาดทับหน้าจอ
ที่คนย้ายไปแล้ว ถือด้วยมัตแตนต์ของ #266 (#191)

## #301 — คำทำนายก่อนกวาดซ้ำ (22 พ.ย. 2569)

#301 ให้จุดรอแก่แถวแก้ไขที่อ่านฟอร์มดิบหลังกดดินสอ: `27a` แถว 3 และแถว 4, `28a` แถว 3, `29a` แถว 3
และแถว *a save that lands after แก้ไข* ของ `146a` · `original` มาจากระเบียนในคำตอบที่จอวาด และแถว
รอจนช่องถือค่านั้น (`toHaveValue`) — ก่อนการกด *บันทึก* ครั้งแรก · มัตแตนต์ที่ตายในแถวเหล่านี้ล้วนแก้
สิ่งที่เกิด**หลัง**การกดนั้น จึงทำนายว่าไม่มีตัวไหนย้ายไปตายที่จุดรอใหม่ (#266):

| แฟ้ม | มัตแตนต์ | แถว | ทำนายว่าตายที่ |
|---|---|---|---|
| `28` | `noupdate` | `28a` แถว 3 | `behaviorCard(page, 1).getByText(detail)` หลังบันทึกครั้งแรก |
| `28` | `savenoreload` | `28a` แถว 3 | ที่เดียวกัน |
| `29` | `noupdate` | `29a` แถว 3 | `criterionCard(page, 1).getByText(detail)` หลังบันทึกครั้งแรก |
| `29` | `savenoreload` | `29a` แถว 3 | ที่เดียวกัน |
| `27` | `nodetail` | `27a` แถว 3 | `theirs.getByText(detail)` ในบริบทที่สอง |
| `27` | `noeditor` | `27a` แถว 4 | `แก้ไขล่าสุดโดย.*กิตติ` หลังบันทึก |

แถวที่ทำนายว่ารอดคือแถวอื่นของแต่ละแฟ้ม ตามตารางของมัตแตนต์นั้นเอง · `146a` ไม่อยู่ในตาราง เพราะ
มัตแตนต์ของ `146` แก้คำตอบของการบันทึกที่ถูกถือไว้ ซึ่งเกิดหลังจุดรอทั้งหมด

**ผล (22 พ.ย. 2569) — หกตัวตรงคำทำนายทุกตัว ทั้งบรรทัดตายและแถวที่ต้องรอด ไม่มีตัวไหนตายที่จุดรอใหม่หรือที่
`toBeDefined`** · ทุกตัว
ผ่านประตู *มัตแตนต์อยู่ในต้นไม้จริง* และต้นไม้คืนครบ (#268) · บรรทัดตายอ้างด้วยข้อความ (#173):

- `28:noupdate` ล้ม 1 ผ่าน 7 · `28a` แถว 3 ที่ `behaviorCard(page, 1).getByText(detail)`
- `28:savenoreload` ล้ม 3 ผ่าน 5 · แถว 3 ที่เดียวกัน · แถว 4 และแถว 5 ด้วย
- `29:noupdate` ล้ม 1 ผ่าน 7 · `29a` แถว 3 ที่ `criterionCard(page, 1).getByText(detail)`
- `29:savenoreload` ล้ม 3 ผ่าน 5 · แถว 3 ที่เดียวกัน · แถว 4 และแถว 5 ด้วย
- `27:nodetail` ล้ม 1 ผ่าน 8 · `27a` แถว 3 ที่ `theirs.getByText(detail)`
- `27:noeditor` ล้ม 1 ผ่าน 8 · `27a` แถว 4 ที่ `แก้ไขล่าสุดโดย.*กิตติ`

แถว 5 ที่ตายใต้ `savenoreload` ทั้งใน `28a` และ `29a` (ที่ `numbersOnScreen(page)` หลังการเพิ่มสองครั้ง) อยู่ในช่อง
*แถวอื่นที่ตายไปด้วย* ของตารางของมันเองแล้ว — `5 (189)` ที่นี่ และ `5 (198)` ใน `29-achievement-criteria.py` ·
ร่างแรกของบันทึกนี้อ่านคอมเมนต์เหนือมัตแตนต์ ซึ่งเอ่ยแค่แถว 4 กับแถว 3 แทนตาราง แล้วจดว่าคำทำนายผิดสองช่อง ·
ผู้ตรวจจับได้ก่อนคอมมิต (#255: อ่านการกวาดเทียบกับตารางที่เขียนไว้จริง)
"""

from harness import main

FILES = {
    "route": "backend/routes/behaviors.js",
    "clos": "backend/routes/clos.js",
    "screen": "frontend/src/pages/MeasurableBehaviors.js",
    "entry": "frontend/src/pages/CourseOutcomes.js",
}

MUTANTS = {
    # The card link loses the CLO id, so it points at a path no route matches
    # and the screen it lands on never asks the server for behaviours. Kills
    # row 1 at the Promise.all waiting for the GET that will not come - the
    # link's mechanics, which 24a's token row does not cover for this label.
    "linkdropsclo": ("entry",
                     "courseOutcomes/${clo.clo_id}/behaviors",
                     "courseOutcomes/behaviors"),
    # The list arrives newest-first instead of numbered. Kills row 1 at
    # `numbersOnScreen [1, 2]` - the seed's pair comes back [2, 1] - and row 4
    # dies with it for the same wrong order. Row 2 survives, which is the
    # point of reading the kill list: both screens draw the same wrong order,
    # so "one list" was never what this mutant broke.
    # Bound to listOf's SELECT whole, because the renumbering loop's SELECT
    # ends in the same ORDER BY - the first draft matched both and the harness
    # refused it, which is the harness doing its job.
    "orderbyid": ("route",
                  "        `SELECT ${RETURNED} FROM subject_clo_measurable_behavior\n"
                  "          WHERE clo_id = $1 ORDER BY behavior_no ASC`,",
                  "        `SELECT ${RETURNED} FROM subject_clo_measurable_behavior\n"
                  "          WHERE clo_id = $1 ORDER BY id DESC`,"),
    # The edit answers 200 and writes nothing - COALESCE keeps the old detail
    # because the column is NOT NULL, and every parameter stays bound, which is
    # what 27's `nodetail` taught: a mutant that breaks the statement kills
    # every row with a 500 and proves nothing. Kills row 3 where the page
    # reads its own edit back.
    "noupdate": ("route",
                 "              SET behavior_detail = $3, learning_activity = $4, cognitive_level = $5,",
                 "              SET behavior_detail = COALESCE(behavior_detail, $3), learning_activity = $4, cognitive_level = $5,"),
    # The next number skips one. Kills row 4 at `behaviorCard(3)` - the row the
    # server just numbered 4 is not the row the screen was told to expect.
    "nextnumber": ("route",
                   "             SELECT $1, COALESCE(MAX(behavior_no), 0) + 1, $2, $3, $4",
                   "             SELECT $1, COALESCE(MAX(behavior_no), 0) + 2, $2, $3, $4"),
    # A successful save no longer reloads the list. Kills row 4 at the card
    # that never appears; row 3 dies with it, because an edit that is not
    # redrawn is the same failure wearing a different verb.
    "savenoreload": ("screen",
                     "        setEditing(null)\n      }\n      const drawing = onScreen.current\n      const reloaded = await drawing(() => onScreen.current === drawing)\n",
                     "        setEditing(null)\n      }\n      const reloaded = true\n"),
    # The card shows the enum value instead of the Thai label. Kills row 4 at
    # `getByText('ประเมินค่า')` - the wire value is correct, and what a person
    # reads is not.
    "taglabelraw": ("screen",
                    "{cognitiveLevelName(behavior.cognitive_level)}",
                    "{behavior.cognitive_level}"),
    # The renumbering loop is disarmed, so a removal leaves a gap. Kills row 5
    # at the poll expecting [1, 2, 3] and getting [1, 2, 4].
    "norenumber": ("route",
                   "            if (row.behavior_no !== index + 1) {",
                   "            if (false) {"),
    # The DELETE ignores which row was asked for and takes the last one. Every
    # number is right afterwards - the renumbering has nothing to close - so
    # the only assertion that can see it is the one about substance: what was
    # ข้อ 4 must now be ข้อ 3 still saying what it said. Kills row 5 there and
    # only there; row 4 removes the last row anyway and passes.
    "removeslast": ("route",
                    "            `DELETE FROM subject_clo_measurable_behavior WHERE id = $1 AND clo_id = $2`,",
                    "            `DELETE FROM subject_clo_measurable_behavior WHERE clo_id = $2 AND $1::int > 0"
                    " AND behavior_no = (SELECT MAX(behavior_no) FROM subject_clo_measurable_behavior WHERE clo_id = $2)`,"),
    # The DELETE matches nothing and the route still answers 204. Kills row 4
    # at the cleanup poll - the list that was supposed to shrink back reads
    # [1, 2, 3] - and row 5 at its first poll for the same reason. The shape of
    # a removal that did not remove, which a row reading only the status calls
    # a pass.
    "silentdelete": ("route",
                     "            `DELETE FROM subject_clo_measurable_behavior WHERE id = $1 AND clo_id = $2`,",
                     "            `DELETE FROM subject_clo_measurable_behavior WHERE id = $1 AND clo_id = $2 AND false`,"),
    # The dialog's ยกเลิก is wired to the removal. Kills row 6 at
    # `toEqual([])` - the list of DELETEs sent while cancelling, which is the
    # only honest way to assert a cancel, for `removeClo`'s reason.
    "cancelremoves": ("screen",
                      "        onConfirm={remove}\n        onCancel={() => setRemoving(null)}",
                      "        onConfirm={remove}\n        onCancel={remove}"),
    # The teaching register leaves the WHERE clause of `offeringOf` - in
    # clos.js, where #28 imports it from - so anybody's กลุ่มเรียน resolves.
    # Kills row 7 at the 404 that answers 200. `$2::text IS NOT NULL` keeps the
    # parameter bound and typed, 25:anysection's lesson.
    # Re-aimed 29 Sep 2569 (#104): the register's WHERE clause is one
    # constant in `lib/register.js` now, so this aims at the call site that
    # interpolates it - in clos.js, as before. Aiming at the constant
    # instead would have put all eleven on one line, six of them the same
    # edit, and no sheet's claim could be told from another's. Re-proved
    # against 28a.
    "anysection": ("clos",
                   "      ${THIS_ACCOUNTS_SECTION}`,",
                   "      WHERE cs.section_id = $1 AND $2::text IS NOT NULL`,"),
    # The screen swallows the refusal a failed load carries. Kills row 7 at the
    # banner that never appears; row 8 dies with it, being the same swallow
    # with a different sentence inside.
    # Re-aimed 22 Sep 2569 (#151): the failed load no longer clears `data`,
    # so the line this quoted is gone; the notice is what it swallows.
    "swallowrefusal": ("screen",
                       "        if (!error.expired) {\n          setNotice(shown => {\n            if (!shown?.error || shown.read) {\n              return { error: true, message: error.message, read: true }\n            }\n            const wrote = shown.wrote ?? shown.message\n            return { error: true, message: `${wrote} ${error.message}`, wrote }\n          })\n        }",
                       ""),
    # The unknown-CLO refusal answers with the wrong sentence - the Section's
    # instead of the CLO's. Kills row 8 at `getByText(cloNotFound)` and leaves
    # row 7 standing, which is what separates the two rows' claims.
    "wrongsentence": ("route",
                      "      res.status(404).json({ message: REFUSALS.cloNotFound });",
                      "      res.status(404).json({ message: REFUSALS.sectionNotFound });"),
}

if __name__ == "__main__":
    main(FILES, MUTANTS)
