"""#140 - รายการที่ handler โหลดใหม่ถูกวาดก็ต่อเมื่อยังเป็นรายการที่หน้าจออยู่

ทุกจอรายการโหลดรายการใหม่หลังบันทึก ลบ นำเข้า หรือหลังคำปฏิเสธ (#131) และ handler เรียก
`load()` เฉย ๆ ซึ่งรับค่าเริ่มต้น `isCurrent = () => true` ไป effect ถามได้ว่า render ของมันยังอยู่ไหม
แต่ไม่มีอะไรรื้อ handler ทิ้ง **ถ้าตัวเปลี่ยนหน้าหรือตัวกรองขยับระหว่างที่การโหลดนั้นยังไม่กลับ
คำตอบเก่าที่มาถึงทีหลังจะวาดหน้าหนึ่งไว้ใต้ตัวเปลี่ยนหน้าที่อยู่หน้าสอง**

ตอนนี้ทุก handler ส่ง `() => onScreen.current === load` - `onScreen` เป็น ref ที่ effect เขียน
`load` ตัวล่าสุดลงไป และ `load` ถูกสร้างใหม่พอดีเมื่อสิ่งที่รายการขอเปลี่ยน ค่าเริ่มต้นถูกเอาออก
ทุกจอ ผู้เรียกที่ลืมส่งธงจึงล้มดัง ไม่ใช่วาดรายการที่ไม่มีใครอยู่แล้วเงียบ ๆ

**ราคาคือแถวต่อจุด ไม่ใช่บรรทัดต่อจุด** เก้าจอมีตัวควบคุมอยู่ข้าง handler รวมสามสิบเอ็ดจุด
แต่ละจุดมีแถวของตัวเองใน `e2e/tests/140a-superseded-handler-reload.spec.js` และมัตแตนต์
ของตัวเองที่นี่ ซึ่งเปลี่ยนธงของจุดนั้นจุดเดียวเป็น `drawing(() => true)` - รูปเดียวกับ
`ploshandlerstalewins` ของ #133 `enrolmentreloadstalewins` เป็นจุดเดียวที่มีผู้เรียกสองทาง
(เพิ่มนักศึกษา และการนำเข้าซึ่งส่ง `reload` ไปทั้งตัว) จึงต้องล้มสองแถว

อีกสิบจอ - `AchievementCriteria` `ActivityEvidence` `ContinuousImprovement` `CourseOutcomes`
`GradingWeights` `LearningActivities` `MeasurableBehaviors` `RubricCriteria` `StudentGroups`
`TeachingPlan` - ขอสิ่งที่ route บอกและไม่มีอะไรบนจอเปลี่ยนมันได้ระหว่างที่การโหลดยังไม่กลับ
จึงมี guard แต่ไม่มีแถวและไม่มีมัตแตนต์ ใบของมันเขียน *ยังไม่ได้ทดสอบ* พร้อมเหตุผลและวันที่
ไม่ใช่ *ไม่ต้องมี* (#141 ติดตามอยู่)

## ผลการกวาด

กวาดเมื่อ 17 ก.ย. 2569 **ทีละจอ ไม่ใช่ทั้งชุด** แต่ละกลุ่มรันแถวของจอนั้นใน
`140a-superseded-handler-reload.spec.js` (ตัดของจออื่นด้วย `--grep-invert` บนชื่อไฟล์ในวงเล็บ) รวมกับ
spec เดิมของจอ มี baseline สะอาดคั่นหน้าทุกกลุ่ม และตรวจ checksum ของสิบเก้าไฟล์หลัง `restore` ทุกตัว
เพราะหน้าจอยังไม่ได้ commit — ไม่มีครั้งไหนที่ checksum ไม่กลับ ทุกตัวล้มที่ `toEqual` ของแถวตัวเอง
ไม่ใช่ที่ timeout 57 นาที รวมการกวาดซ้ำของมัตแตนต์ตั๋วอื่นข้างล่าง

| กลุ่ม | spec เดิมที่รันด้วย | baseline | แต่ละมัตแตนต์ |
|---|---|---|---|
| `students` | `17a` `17b` `17c` | 16 ผ่าน | 1 ล้ม 15 ผ่าน (2 ตัว) |
| `users` | `11a-users` `11b` `11c` `84a` | 18 ผ่าน | 1 ล้ม 17 ผ่าน (3 ตัว) |
| `departments` | `14a` `14b` `14c` `57a` | 24 ผ่าน | 1 ล้ม 23 ผ่าน (4 ตัว) |
| `programs` | `55a` `57a` | 16 ผ่าน | 1 ล้ม 15 ผ่าน (4 ตัว) |
| `subjects` | `16a` | 12 ผ่าน | 1 ล้ม 11 ผ่าน (4 ตัว) |
| `pairs` | `18a` `18b` `18c` | 22 ผ่าน | 1 ล้ม 21 ผ่าน (4 ตัว) |
| `rubrics` | `21a-rubrics` | 14 ผ่าน | 1 ล้ม 13 ผ่าน (3 ตัว) |
| `offerings` | `23a` `23b` | 17 ผ่าน | 1 ล้ม 16 ผ่าน (5 ตัว) |
| `enrolment` | `25a` | 17 ผ่าน | `reload` 2 ล้ม 15 ผ่าน · `remove` 1 ล้ม 16 ผ่าน |

**ชื่อ spec ในคอลัมน์ที่สองเขียนเต็มเมื่อ 24 ก.ย. 2569 (#158)** `11a` กับ `21a` เคยเขียนสั้น ซึ่ง
Playwright จับ `111a` (5 แถว) กับ `121a` (1 แถว) ด้วย **baseline ไม่ได้รวมสองไฟล์นั้น**: users
18 = 15 แถวของสี่ spec บวก 3 แถวของกลุ่มเอง และ rubrics 14 = 11 บวก 3 ถ้าไฟล์ที่ชนได้รันด้วย
จะเป็น 23 กับ 15 ตรวจเมื่อ 24 ก.ย. 2569 ด้วยการบวกจำนวนแถว ไม่ได้กวาดใหม่

มัตแตนต์ของตั๋วอื่นที่การเปลี่ยนนี้ย้าย anchor ไป เล็งใหม่แล้วกวาดกับ spec ของตัวเอง:
`16:M9` 1 ล้ม 1 ไม่ได้รัน (row 89) · `21:staleafterasave` 1 ล้ม 5 ไม่ได้รัน · `23:nolanding` 1 ล้ม 5 ไม่ได้รัน ·
`27:savenoreload` 2 ล้ม (แถว 4 · 8) · `28` และ `29:savenoreload` 3 ล้ม (แถว 3 · 4 · 5) ·
`31:savenoreload` 3 ล้ม (แถว 2 · 3 · 4) — แถวที่ตายตรงกับใบของมันทั้งเจ็ด (สาม spec แรกเป็น `serial` จึงไม่ได้รันแถวหลังแถวที่ตาย) และ `30:savenoreload` 2 ล้ม
(แถว 3 · 5) ซึ่ง**น้อยกว่า**ที่ใบ `30` บันทึกไว้ ใบนั้นเขียนทั้งสองวัน

และอีกสองตัวที่ anchor ไม่ขยับ แต่*สิ่งที่แทนเข้าไป*เรียก `load()` เฉย ๆ ซึ่งตอนนี้โยน error:
`25:addstaysonpage` 1 ล้ม (แถว 2) · `25:importstaysonpage` 1 ล้ม (แถว 7) หลังส่งธงให้ ทั้งคู่ที่ `shown === 1`
ได้ 2 ตามใบ `25` หลัง code review เปลี่ยน `unroute` ของ `140a` ให้ได้ฟังก์ชันเดียวกับ `route` กวาด
`offeringssavestalewins` กับ `departmentssavestalewins` ซ้ำ ยังล้มแถวของตัวเองแถวเดียว

**กวาดซ้ำเมื่อ 18 ก.ย. 2569 (#144)** กับแถวตัวกรองของ `144a` ที่เพิ่มเข้ามา ตัวที่แถวตัวกรองกดจุดของมันด้วยล้มแถวเหล่านั้นด้วย -
`userssavestalewins` และ `offeringsrefusalstalewins` 4 ตัวละ `subjectsrefusalstalewins` `pairsrefusalstalewins`
`rubricsrefusalstalewins` และ `studentssavestalewins` 2 ตัวละ ตัวเลขของแต่ละตัวอยู่ใน `mutation/144-superseded-reload-by-filter.py`

## วิธีรัน

    python mutation/140-superseded-handler-reload.py save
    python mutation/140-superseded-handler-reload.py <mutant>
    python mutation/140-superseded-handler-reload.py restore

## สิบสองตัวของแฟ้มนี้รอดการกวาดเมื่อ 19 ต.ค. 2569 และหนี้เป็นของ #210

*(หนี้นั้นจ่ายแล้วเมื่อ 20 ต.ค. 2569 — หัวข้อข้างล่างบอกว่าอ่านหัวข้อนี้ต่างไปอย่างไร)*

กวาดซ้ำทั้งสิบสามตัวตอนปิด #209 (สมอของสิบสองตัวถูกเล็งใหม่วันนั้น): **สิบสองตัวรอด 32 ผ่าน 32**
มีแต่ `offeringssavestalewins` ที่ยัง **ล้ม 1 ผ่าน 31** กลไกไม่ได้อยู่ที่ตัวมัตแตนต์และไม่ได้อยู่ที่ #209:
`busy` ของจอเหล่านี้คือ `writing || reading` และการบันทึกกับการลบถือ `writing` ไว้จนกว่าการอ่านใหม่ที่มัน
`await` จะตอบ #210 ให้ตัวแบ่งหน้าของหกจอฝ่ายบริหาร `disabled={busy}` เมื่อ 19 ต.ค. 2569 ปุ่ม *ถัดไป*
จึงกดไม่ได้อยู่ตลอดช่วงที่แถวของ `140a` กักการอ่านไว้ และ `supersede` ของไฟล์นั้นกดปุ่มหลัง
`await expect(next(page)).toBeEnabled()` ซึ่งเป็นการ**รอ**ที่ลองใหม่เรื่อย ๆ ไม่ใช่การยืนยัน — มันจึงไม่แดง
มันเลื่อนการกดไปอยู่หลังคำตอบที่ถูกกักลงจอแล้ว การแซงที่แถวสร้างขึ้นมาเพื่อวัดจึงไม่เกิดขึ้นเลย

ตัวที่ยังฆ่าได้คือตัวยืนยันเรื่องนี้: แถวของ `offeringssavestalewins` เป็นแถวเดียวที่ #210 ให้ทางแซงที่ไม่ติด
`busy` (ตัวกรองปีการศึกษา) สำมะโนของ #210 ถามว่า*แถวไหนที่ `busy` ยังขึ้นอยู่ตอนกดตัวแซง* และตอบว่า
แถวเดียว คำถามที่ตัดสินคือ *แถวไหนที่รอให้ตัวแซงกดได้* เพราะการรอที่ลองใหม่เลื่อนการกด ไม่ทำให้แถวล้ม
ไม่มีเครื่องมือไหนรายงาน เพราะแถวไม่แดง มันผ่านด้วยเหตุผลที่ผิด มีแต่การกวาดที่พูด (#107, #68)

สิบสองตัวจึงอยู่ที่เดิมและไม่ถูกถอน: มันยังทำซ้ำข้อบกพร่องจริงได้ ที่หายไปคือความสามารถของแถวที่จะเห็นมัน
ทางแก้คือให้สิบสองแถวนั้นมีตัวแซงที่ไม่ติด `busy` อย่างที่แถวของ `Offerings.js` ได้ไป ซึ่งเป็นงานของตั๋ว
ไม่ใช่ของแฟ้มนี้ และเป็นราคาของการปิดทางเข้าที่ #217 ว่าไว้ ตั๋วนั้นคือ #223 ยื่นเมื่อ 20 ต.ค. 2569
จนกว่ามันจะปิด ช่องของสิบสองตัวนี้บนใบเกณฑ์เป็นตัวเลขของวันที่วัด ไม่ใช่ของวันนี้

## กวาดซ้ำเมื่อ 20 ต.ค. 2569 (#223) — ทั้งสามสิบเอ็ดตัวฆ่าได้ ที่แถวของตัวเอง

หัวข้อข้างบนเป็นบันทึกลงวันที่ ไม่ได้ลบ สิ่งที่อ่านต่างไปวันนี้มีสองอย่าง หนึ่ง — *สิบสอง* เป็นสิบสอง
ของสิบสามตัวที่ #209 เล็งใหม่ ไม่ใช่ของแฟ้มนี้ #223 กวาดทั้งสามสิบเอ็ดตัวและพบว่า **สิบห้าตัว**
รอด: อีกห้าตัวเป็นของจอที่ตัวแบ่งหน้ายังไม่ถูกปิด (`users` กับ `students` ซึ่งเป็นคำถามของ #221)
และสิบเอ็ดตัวยังฆ่าได้อยู่แล้ว ด้วยแถวตัวกรองของ `144a` ด้วยแผงนำเข้าซึ่งถือธงของตัวเอง หรือด้วย
`onBack` ที่ปล่อย `busy` ลงก่อนสั่งโหลดใหม่ สอง — *สิบสองแถวนั้นต้องได้ตัวแซงที่ไม่ติด `busy`* ทำแล้ว

สิบเก้าแถวถูกเล็งใหม่: สิบสองแถวแซงด้วยแผงนำเข้า (ไปหน้าสองก่อน แล้วการนำเข้าพากลับหน้าหนึ่ง)
สี่แถวแซงด้วยตัวกรอง สองแถวแซงด้วยการกระโดดข้ามตอนเรียนของ `141b` และอีกแถวหนึ่งคือ
`เปิดรายวิชา` ของ `Offerings.js` ที่ #210 ย้ายไปที่ตัวกรองแล้วแต่ไม่ได้แก้ช่อง *ทำอะไร* บนใบ `23`
และ **สองแถวเหลือเป็นตาข่าย** — คำปฏิเสธของ `Rubrics.js` กับของ `Offerings.js` ไม่มีตัวควบคุมที่
ไม่ติด `busy` เหลืออยู่เลย มัตแตนต์ของสองตัวนั้น**ไม่ถูกถอน** เพราะยังล้มแถวตัวกรองของ `144a`
(หนึ่งแถวและสามแถว) ใบของมันเขียน ☐ พร้อมเงื่อนไขที่จะทำให้ข้ออ้างวัดได้อีกครั้ง

กวาดทีละตัว คืนโค้ดทุกครั้ง อ่าน `git status` หลัง `apply` และหลัง `restore` แต่ละตัวรันแถวของจอ
ตัวเองใน `140a` กับ `144a` (`--grep` ชื่อไฟล์ในวงเล็บ) รวม 31 รอบ **19.5 นาที** ทุกตัวล้มแถวที่มัน
ถูกเขียนขึ้นมาเพื่อ ยกเว้นสองตัวคำปฏิเสธข้างบนที่ล้มแถวตัวกรองแทน ไม่มีตัวไหนย้ายไปตายที่แถวอื่น
หรือที่ fixture และ baseline ของ `140a` ทั้งไฟล์วันเดียวกันคือ **32 ผ่านทั้ง 32** (2.8 นาที)
ตัวเลขของแต่ละตัวอยู่บนใบของจอนั้น

## ตารางมัตแตนต์ — บันทึกย้อนหลัง ไม่ใช่คำทำนาย (#259 · 1 พ.ย. 2569)

แถวข้างล่างเขียน**หลัง**การกวาด กฎ *เขียนตารางก่อนรันมัตแตนต์ตัวแรก* (#255) ผูกตั้งแต่ใบที่ลง
หลัง `258` เป็นต้นไป สิ่งที่แถวเหล่านี้เป็นจึงเป็นการ**จด**ว่าอะไรตายไปแล้ว ไม่ใช่คำทำนาย
(#54 — ลงวันที่ ไม่ใช่ลบ) ที่มาของทุกแถวอ้างไว้ในแถวเอง คือตารางมัตแตนต์และแถว ⚙ ของ
`docs/acceptance/` ไม่ใช่ความจำ **สิ่งที่แถวพวกนี้ไม่ได้บอก**คือจำนวนข้อที่ตายทั้งการกวาด
เว้นที่ใบรับงานจดไว้ และคำที่คัดมาเป็นคำของวันที่กวาด ไม่ใช่ของวันนี้ (#173)

| ชื่อ | สิ่งที่มันทำ | ข้อยืนยันที่มันฆ่า (บันทึกย้อนหลัง) |
|---|---|---|
| `studentssavestalewins` | ข้อมูลนักศึกษา: บันทึก — `await drawing(() => onScreen.current === drawing)` → `await drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list บันทึก reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/17-students.md:262` |
| `studentsimportstalewins` | ข้อมูลนักศึกษา: การนำเข้า — บล็อกที่ถูกแทน ท้ายของมัน `if (page === 1) drawing(() => onScreen.current === drawing)` → `if (page === 1) drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list an import reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/17-students.md:263` |
| `userssavestalewins` | ข้อมูลผู้ใช้งาน: บันทึก — `…rent await drawing(() => onScreen.current === drawing) } catch (error) { if (showing.curre…` → `…rent await drawing(() => true) } catch (error) { if (showing.current === sent) report(erro…` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list บันทึก reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/11-user-accounts.md:1099` |
| `userstogglestalewins` | ข้อมูลผู้ใช้งาน: ระงับ — `…rent await drawing(() => onScreen.current === drawing) } catch (error) { setSwitching(null…` → `…rent await drawing(() => true) } catch (error) { setSwitching(null) report(error)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list ระงับ reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/11-user-accounts.md:1100` |
| `usersimportstalewins` | ข้อมูลผู้ใช้งาน: การนำเข้า — บล็อกที่ถูกแทน ท้ายของมัน `if (page === 1) drawing(() => onScreen.current === drawing)` → `if (page === 1) drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list an import reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/11-user-accounts.md:1101` |
| `departmentsrefusalstalewins` | ข้อมูลภาควิชา: แก้ไข ที่ถูกปฏิเสธ — บล็อกที่ถูกแทน ท้ายของมัน `await drawing(() => onScreen.current === drawing)` → `await drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list a refused แก้ไข reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/14-departments.md:338` |
| `departmentssavestalewins` | ข้อมูลภาควิชา: บันทึก — บล็อกที่ถูกแทน ท้ายของมัน `await drawing(() => onScreen.current === drawing)` → `await drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list บันทึก reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/14-departments.md:339` |
| `departmentsremovestalewins` | ข้อมูลภาควิชา: ลบ / นำออก — บล็อกที่ถูกแทน ท้ายของมัน `await reader(() => onScreen.current === reader)` → `await reader(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list ลบ reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/14-departments.md:340` |
| `departmentsimportstalewins` | ข้อมูลภาควิชา: การนำเข้า — บล็อกที่ถูกแทน ท้ายของมัน `if (page === 1) drawing(() => onScreen.current === drawing)` → `if (page === 1) drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list an import reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/14-departments.md:341` |
| `programsrefusalstalewins` | ข้อมูลหลักสูตร: แก้ไข ที่ถูกปฏิเสธ — บล็อกที่ถูกแทน ท้ายของมัน `await drawing(() => onScreen.current === drawing)` → `await drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list a refused แก้ไข reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/15-programs.md:397` |
| `programssavestalewins` | ข้อมูลหลักสูตร: บันทึก — บล็อกที่ถูกแทน ท้ายของมัน `await drawing(() => onScreen.current === drawing)` → `await drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list บันทึก reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/15-programs.md:398` |
| `programsremovestalewins` | ข้อมูลหลักสูตร: ลบ / นำออก — บล็อกที่ถูกแทน ท้ายของมัน `await reader(() => onScreen.current === reader)` → `await reader(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list ลบ reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/15-programs.md:399` |
| `programsimportstalewins` | ข้อมูลหลักสูตร: การนำเข้า — บล็อกที่ถูกแทน ท้ายของมัน `if (page === 1) drawing(() => onScreen.current === drawing)` → `if (page === 1) drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list an import reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/15-programs.md:400` |
| `subjectsrefusalstalewins` | ข้อมูลรายวิชา: แก้ไข ที่ถูกปฏิเสธ — บล็อกที่ถูกแทน ท้ายของมัน `await drawing(() => onScreen.current === drawing)` → `await drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list a refused แก้ไข reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/16-subjects.md:255` |
| `subjectssavestalewins` | ข้อมูลรายวิชา: บันทึก — บล็อกที่ถูกแทน ท้ายของมัน `await drawing(() => onScreen.current === drawing)` → `await drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list บันทึก reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/16-subjects.md:256` |
| `subjectsremovestalewins` | ข้อมูลรายวิชา: ลบ / นำออก — บล็อกที่ถูกแทน ท้ายของมัน `await reader(() => onScreen.current === reader)` → `await reader(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list ลบ reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/16-subjects.md:257` |
| `subjectsimportstalewins` | ข้อมูลรายวิชา: การนำเข้า — บล็อกที่ถูกแทน ท้ายของมัน `if (page === 1) drawing(() => onScreen.current === drawing)` → `if (page === 1) drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list an import reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/16-subjects.md:258` |
| `pairsrefusalstalewins` | รายวิชาในหลักสูตร: แก้ไข ที่ถูกปฏิเสธ — บล็อกที่ถูกแทน ท้ายของมัน `await drawing(() => onScreen.current === drawing)` → `await drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list a refused แก้ไข reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/18-program-subjects.md:234` |
| `pairssavestalewins` | รายวิชาในหลักสูตร: บันทึก — บล็อกที่ถูกแทน ท้ายของมัน `await drawing(() => onScreen.current === drawing)` → `await drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list บันทึก reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/18-program-subjects.md:235` |
| `pairsremovestalewins` | รายวิชาในหลักสูตร: ลบ / นำออก — บล็อกที่ถูกแทน ท้ายของมัน `await reader(() => onScreen.current === reader)` → `await reader(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list นำออก reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/18-program-subjects.md:236` |
| `pairsimportstalewins` | รายวิชาในหลักสูตร: การนำเข้า — บล็อกที่ถูกแทน ท้ายของมัน `if (page === 1) drawing(() => onScreen.current === drawing)` → `if (page === 1) drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list an import reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/18-program-subjects.md:237` |
| `rubricsrefusalstalewins` | Rubric: แก้ไข ที่ถูกปฏิเสธ — บล็อกที่ถูกแทน ท้ายของมัน `await drawing(() => onScreen.current === drawing)` → `await drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list a refused แก้ไข reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/21-rubrics.md:222` |
| `rubricssavestalewins` | Rubric: บันทึก — บล็อกที่ถูกแทน ท้ายของมัน `await drawing(() => onScreen.current === drawing)` → `await drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list บันทึก reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/21-rubrics.md:223` |
| `rubricsremovestalewins` | Rubric: ลบ / นำออก — บล็อกที่ถูกแทน ท้ายของมัน `await reader(() => onScreen.current === reader)` → `await reader(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list ลบ reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/21-rubrics.md:224` |
| `offeringsrefusalstalewins` | ข้อมูลการเปิดรายวิชา: ตอนเรียนและผู้สอน ที่ถูกปฏิเสธ — บล็อกที่ถูกแทน ท้ายของมัน `await drawing(() => onScreen.current === drawing)` → `await drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list a refused ตอนเรียนและผู้สอน reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/23-offerings.md:438` |
| `offeringssavestalewins` | ข้อมูลการเปิดรายวิชา: เปิดรายวิชา — `…rent await drawing(() => onScreen.current === drawing) if (mine) await refresh(offering.id…` → `…rent await drawing(() => true) if (mine) await refresh(offering.id, ask)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list เปิดรายวิชา reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/14-departments.md:2171` `docs/acceptance/23-offerings.md:440` |
| `offeringscopystalewins` | ข้อมูลการเปิดรายวิชา: คัดลอก — `await drawing(() => onScreen.current === drawing)` → `await drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list คัดลอก reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/23-offerings.md:441` |
| `offeringsremovestalewins` | ข้อมูลการเปิดรายวิชา: ยกเลิกการเปิด — บล็อกที่ถูกแทน ท้ายของมัน `await reader(() => onScreen.current === reader)` → `await reader(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list ยกเลิกการเปิด reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/23-offerings.md:442` |
| `offeringsbackstalewins` | ข้อมูลการเปิดรายวิชา: กลับไปหน้ารายการ — บล็อกที่ถูกแทน ท้ายของมัน `drawing(() => onScreen.current === drawing)` → `drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list กลับไปหน้ารายการ reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/23-offerings.md:439` |
| `enrolmentreloadstalewins` | รายชื่อนักศึกษาของรายวิชา: reload (เพิ่มนักศึกษา และการนำเข้า) — `return drawing(() => onScreen.current === drawing)` → `return drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list เพิ่มนักศึกษา reloads does not land on the page the pager has left* · *the list an import reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/25-section-enrolment.md:257` `docs/acceptance/25-section-enrolment.md:258` |
| `enrolmentremovestalewins` | รายชื่อนักศึกษาของรายวิชา: นำออก — บล็อกที่ถูกแทน ท้ายของมัน `await drawing(() => onScreen.current === drawing)` → `await drawing(() => true)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *the list นำออก reloads does not land on the page the pager has left* · ที่มา `docs/acceptance/25-section-enrolment.md:259` |
| `usersbusypager` | **ตอนการรอยังอยู่** 3 ผ่านทั้ง 3 | **ตอนอ่านครั้งเดียว** **ล้ม 2 ผ่าน 1** · ที่มา `docs/acceptance/11-user-accounts.md:1129` |
| `studentsbusypager` | **ตอนการรอยังอยู่** 2 ผ่านทั้ง 2 | **ตอนอ่านครั้งเดียว** **ล้ม 1 ผ่าน 1** · ที่มา `docs/acceptance/17-students.md:288` |
"""
from harness import main

FILES = {
    'students': 'frontend/src/pages/Students.js',
    'users': 'frontend/src/pages/Users.js',
    'departments': 'frontend/src/pages/Departments.js',
    'programs': 'frontend/src/pages/Programs.js',
    'subjects': 'frontend/src/pages/Subjects.js',
    'pairs': 'frontend/src/pages/ProgramSubjects.js',
    'rubrics': 'frontend/src/pages/Rubrics.js',
    'offerings': 'frontend/src/pages/Offerings.js',
    'enrolment': 'frontend/src/pages/SubjectStudents.js',
}

MUTANTS = {
    # ข้อมูลนักศึกษา: บันทึก
    # #205 - the branch now reads through `onScreen.current` and hands its
    # sentence over, so the guard this drops is the one on that read.
    'studentssavestalewins': ('students',
        '        await drawing(() => onScreen.current === drawing)\n',
        '        await drawing(() => true)\n'),
    # ข้อมูลนักศึกษา: การนำเข้า
    'studentsimportstalewins': ('students',
        '              const drawing = onScreen.current\n              if (page === 1) drawing(() => onScreen.current === drawing)\n',
        '              const drawing = onScreen.current\n              if (page === 1) drawing(() => true)\n'),
    # ข้อมูลผู้ใช้งาน: บันทึก
    # #239 - the sentence it quotes is three lines since 28 ต.ค. 2569: the handler
    # hands its sentence over to the read `load` names when the page asked for
    # has gone. The mistake is unchanged and so is the row it kills (140a ล้ม 1 ผ่าน 31).
    # #238 - เล็งใหม่ในวันเดียวกัน หลังคำตอบของเจ้าของงาน: ผู้เรียกไม่อ่านคำตอบของ `load`
    # อีกแล้ว มันส่งประโยคต่อก่อนการอ่าน ฉะนั้นข้อที่มัตแตนต์นี้ถืออยู่เหลือสามบรรทัด และ
    # ความผิดคงเดิมคือยามของการอ่าน (`isCurrent` จริงตลอด) · ส่วน `catch` ยังเป็นสิ่งที่
    # แยกจุดนี้ออกจากสวิตช์สถานะ (#202)
    # #307 (25 พ.ย. 2569) เล็งใหม่: `catch` ของ `save` เรียก `refuse` แทน `report` — ความผิดคงเดิม เปลี่ยนแค่ชื่อที่เรียก
    'userssavestalewins': ('users',
        '      if (showing.current === sent) waiting.current = { of: readOf(page, filters), said }\n'
        '      const drawing = onScreen.current\n      await drawing(() => onScreen.current === drawing)\n'
        '    } catch (error) {\n'
        '      if (showing.current === sent) refuse(error)\n',
        '      if (showing.current === sent) waiting.current = { of: readOf(page, filters), said }\n'
        '      const drawing = onScreen.current\n      await drawing(() => true)\n'
        '    } catch (error) {\n'
        '      if (showing.current === sent) refuse(error)\n'),
    # ข้อมูลผู้ใช้งาน: ระงับ
    # #202 wrapped this handler's sentence in a guard, so the line above the
    # reload is now the guard's `}` and `save` carries the same pair. The tail
    # tells them apart: `toggle` has no `finally`.
    # #239 - the sentence it quotes is three lines since 28 ต.ค. 2569: the handler
    # hands its sentence over to the read `load` names when the page asked for
    # has gone. The mistake is unchanged and so is the row it kills (140a ล้ม 1 ผ่าน 31).
    # #238 - เล็งใหม่ในวันเดียวกัน เหมือนตัวข้างบน
    'userstogglestalewins': ('users',
        '      if (showing.current === sent) waiting.current = { of: readOf(page, filters), said }\n'
        '      const drawing = onScreen.current\n      await drawing(() => onScreen.current === drawing)\n'
        '    } catch (error) {\n'
        '      setSwitching(null)\n'
        '      report(error)\n',
        '      if (showing.current === sent) waiting.current = { of: readOf(page, filters), said }\n'
        '      const drawing = onScreen.current\n      await drawing(() => true)\n'
        '    } catch (error) {\n'
        '      setSwitching(null)\n'
        '      report(error)\n'),
    # ข้อมูลผู้ใช้งาน: การนำเข้า
    'usersimportstalewins': ('users',
        '              const drawing = onScreen.current\n              if (page === 1) drawing(() => onScreen.current === drawing)\n',
        '              const drawing = onScreen.current\n              if (page === 1) drawing(() => true)\n'),
    # ข้อมูลภาควิชา: แก้ไข ที่ถูกปฏิเสธ
    'departmentsrefusalstalewins': ('departments',
        '      if (asked.current === ask) report(error)\n      const drawing = onScreen.current\n      await drawing(() => onScreen.current === drawing)\n',
        '      if (asked.current === ask) report(error)\n      const drawing = onScreen.current\n      await drawing(() => true)\n'),
    # ข้อมูลภาควิชา: บันทึก
    'departmentssavestalewins': ('departments',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => onScreen.current === drawing)\n',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => true)\n'),
    # ข้อมูลภาควิชา: ลบ / นำออก
    'departmentsremovestalewins': ('departments',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      }\n'
        '      const reader = onScreen.current\n'
        '      await reader(() => onScreen.current === reader)\n',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      }\n'
        '      const reader = onScreen.current\n'
        '      await reader(() => true)\n'),
    # ข้อมูลภาควิชา: การนำเข้า
    'departmentsimportstalewins': ('departments',
        '              const drawing = onScreen.current\n              if (page === 1) drawing(() => onScreen.current === drawing)\n',
        '              const drawing = onScreen.current\n              if (page === 1) drawing(() => true)\n'),
    # ข้อมูลหลักสูตร: แก้ไข ที่ถูกปฏิเสธ
    'programsrefusalstalewins': ('programs',
        '      if (asked.current === ask) report(error)\n      const drawing = onScreen.current\n      await drawing(() => onScreen.current === drawing)\n',
        '      if (asked.current === ask) report(error)\n      const drawing = onScreen.current\n      await drawing(() => true)\n'),
    # ข้อมูลหลักสูตร: บันทึก
    'programssavestalewins': ('programs',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => onScreen.current === drawing)\n',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => true)\n'),
    # ข้อมูลหลักสูตร: ลบ / นำออก
    'programsremovestalewins': ('programs',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      }\n'
        '      const reader = onScreen.current\n'
        '      await reader(() => onScreen.current === reader)\n',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      }\n'
        '      const reader = onScreen.current\n'
        '      await reader(() => true)\n'),
    # ข้อมูลหลักสูตร: การนำเข้า
    'programsimportstalewins': ('programs',
        '              const drawing = onScreen.current\n              if (page === 1) drawing(() => onScreen.current === drawing)\n',
        '              const drawing = onScreen.current\n              if (page === 1) drawing(() => true)\n'),
    # ข้อมูลรายวิชา: แก้ไข ที่ถูกปฏิเสธ
    'subjectsrefusalstalewins': ('subjects',
        '      if (asked.current === ask) report(error)\n      const drawing = onScreen.current\n      await drawing(() => onScreen.current === drawing)\n',
        '      if (asked.current === ask) report(error)\n      const drawing = onScreen.current\n      await drawing(() => true)\n'),
    # ข้อมูลรายวิชา: บันทึก
    'subjectssavestalewins': ('subjects',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => onScreen.current === drawing)\n',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => true)\n'),
    # ข้อมูลรายวิชา: ลบ / นำออก
    'subjectsremovestalewins': ('subjects',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      }\n'
        '      const reader = onScreen.current\n'
        '      await reader(() => onScreen.current === reader)\n',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      }\n'
        '      const reader = onScreen.current\n'
        '      await reader(() => true)\n'),
    # ข้อมูลรายวิชา: การนำเข้า
    'subjectsimportstalewins': ('subjects',
        '              const drawing = onScreen.current\n              if (page === 1) drawing(() => onScreen.current === drawing)\n',
        '              const drawing = onScreen.current\n              if (page === 1) drawing(() => true)\n'),
    # รายวิชาในหลักสูตร: แก้ไข ที่ถูกปฏิเสธ
    'pairsrefusalstalewins': ('pairs',
        '      if (asked.current === ask) report(error)\n      const drawing = onScreen.current\n      await drawing(() => onScreen.current === drawing)\n',
        '      if (asked.current === ask) report(error)\n      const drawing = onScreen.current\n      await drawing(() => true)\n'),
    # รายวิชาในหลักสูตร: บันทึก
    # Re-aimed by #242 on 28 October 2569 - the hand-over is inside
    # `showing.current === sent` now, and what this mutant is for is the
    # comparison below it (#203).
    'pairssavestalewins': ('pairs',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, program), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => onScreen.current === drawing)\n',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, program), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => true)\n'),
    # รายวิชาในหลักสูตร: ลบ / นำออก
    'pairsremovestalewins': ('pairs',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, program), said }\n'
        '      }\n'
        '      const reader = onScreen.current\n'
        '      await reader(() => onScreen.current === reader)\n',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, program), said }\n'
        '      }\n'
        '      const reader = onScreen.current\n'
        '      await reader(() => true)\n'),
    # รายวิชาในหลักสูตร: การนำเข้า
    'pairsimportstalewins': ('pairs',
        '              const drawing = onScreen.current\n              if (page === 1) drawing(() => onScreen.current === drawing)\n',
        '              const drawing = onScreen.current\n              if (page === 1) drawing(() => true)\n'),
    # Rubric: แก้ไข ที่ถูกปฏิเสธ
    'rubricsrefusalstalewins': ('rubrics',
        '      if (asked.current === ask) report(error)\n      const drawing = onScreen.current\n      await drawing(() => onScreen.current === drawing)\n',
        '      if (asked.current === ask) report(error)\n      const drawing = onScreen.current\n      await drawing(() => true)\n'),
    # Rubric: บันทึก
    # Re-aimed by #242 on 28 October 2569 - the hand-over is inside
    # `showing.current === sent` now, and what this mutant is for is the
    # comparison below it (#203).
    'rubricssavestalewins': ('rubrics',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, program), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => onScreen.current === drawing)\n',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, program), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => true)\n'),
    # Rubric: ลบ / นำออก
    'rubricsremovestalewins': ('rubrics',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, program), said }\n'
        '      }\n'
        '      const reader = onScreen.current\n'
        '      await reader(() => onScreen.current === reader)\n',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, program), said }\n'
        '      }\n'
        '      const reader = onScreen.current\n'
        '      await reader(() => true)\n'),
    # ข้อมูลการเปิดรายวิชา: กลุ่มเรียนและผู้สอน ที่ถูกปฏิเสธ
    # #354 (3 December 2569): re-aimed on the line the refusal is said with
    # since; the comparison it mutates is unchanged.
    'offeringsrefusalstalewins': ('offerings',
        "        setNotice(saidBesideAWrite('panel', error.message))\n      }\n      const drawing = onScreen.current\n      await drawing(() => onScreen.current === drawing)\n",
        "        setNotice(saidBesideAWrite('panel', error.message))\n      }\n      const drawing = onScreen.current\n      await drawing(() => true)\n"),
    # ข้อมูลการเปิดรายวิชา: เปิดรายวิชา
    # #355 (3 December 2569): re-aimed without the panel read's line, which
    # #355 turned into a block; the comparison it mutates is unchanged.
    'offeringssavestalewins': ('offerings',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, program, year, semester), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => onScreen.current === drawing)\n',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, program, year, semester), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => true)\n'),
    # ข้อมูลการเปิดรายวิชา: คัดลอก
    # #205 - as `studentssavestalewins`, the same branch one screen along.
    'offeringscopystalewins': ('offerings',
        '        await drawing(() => onScreen.current === drawing)\n',
        '        await drawing(() => true)\n'),
    # ข้อมูลการเปิดรายวิชา: ยกเลิกการเปิด
    'offeringsremovestalewins': ('offerings',
        '        if (showing.current === sent) {\n'
        '          waiting.current = { of: readOf(onPage.current, program, year, semester), said }\n'
        '        }\n'
        '        const reader = onScreen.current\n'
        '        await reader(() => onScreen.current === reader)\n',
        '        if (showing.current === sent) {\n'
        '          waiting.current = { of: readOf(onPage.current, program, year, semester), said }\n'
        '        }\n'
        '        const reader = onScreen.current\n'
        '        await reader(() => true)\n'),
    # ข้อมูลการเปิดรายวิชา: กลับไปหน้ารายการ
    'offeringsbackstalewins': ('offerings',
        '            setViewing(null)\n            const drawing = onScreen.current\n            drawing(() => onScreen.current === drawing)\n',
        '            setViewing(null)\n            const drawing = onScreen.current\n            drawing(() => true)\n'),
    # รายชื่อนักศึกษาของรายวิชา: reload (เพิ่มนักศึกษา และการนำเข้า)
    # #205 - `reload` asks the live page and reads through `onScreen.current`.
    'enrolmentreloadstalewins': ('enrolment',
        '        return drawing(() => onScreen.current === drawing)\n',
        '        return drawing(() => true)\n'),
    # รายชื่อนักศึกษาของรายวิชา: นำออก
    'enrolmentremovestalewins': ('enrolment',
        '      if (onScreen.current === sent) {\n'
        '        waiting.current = { of: readOf(sectionId, onPage.current, q), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => onScreen.current === drawing)\n',
        '      if (onScreen.current === sent) {\n'
        '        waiting.current = { of: readOf(sectionId, onPage.current, q), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => true)\n'),
    # --- #225 ---------------------------------------------------------------
    # Not #140 claims. These two are #221's proposal made to run: they hand the
    # two screens whose `<Pager>` takes no `busy` the flag the screen already
    # holds, which is what #210 did to the other six on 19 ต.ค. 2569. What they
    # put at risk is `140a`'s own press - `supersede` read the control instead
    # of waiting for it from #225 (20 ต.ค. 2569), so a row whose pager has gone
    # dead fails at the press. Measured on both sides that day, which is the
    # four cells a fix owes (#203):
    #
    #                         with the wait in   with the read in
    #   usersbusypager        3 passed           2 red, 1 passed
    #   studentsbusypager     2 passed           1 red, 1 passed
    #
    # Five of five passed blind with the wait in - that is the defect #225 was
    # filed for - and **three** go red with it out, not the five the ticket
    # predicted. The two that still pass are the **import** rows: `ImportPanel`
    # keeps its own flag and never raises the screen's, so a `<Pager>` handed
    # `busy` is live through an import anyway. The three reds are
    # ข้อมูลผู้ใช้งาน's บันทึก and ระงับ and ข้อมูลนักศึกษา's บันทึก.
    #
    # What no mutant here builds: the other eight rows press ถัดไป on a
    # control the handler leaves live - seven imports, whose panel keeps its own
    # flag, and `onBack`, which lets `busy` down before it reloads. Blinding the
    # seven needs a panel that raises the screen's flag, which no code does
    # today (#123 - write down what the instrument cannot measure).
    #
    # If #221 is answered *do not disable those two pagers*, these two stay:
    # a declined proposal made to run is what keeps *we chose otherwise* a claim
    # the suite holds (#48), and they would then be the only thing measuring that
    # the two screens' pagers are live on purpose rather than by omission.
    'usersbusypager': ('users',
        '            onPage={setPage}\n          />\n',
        '            onPage={setPage}\n            busy={busy}\n          />\n'),
    'studentsbusypager': ('students',
        '            onPage={setPage}\n          />\n',
        '            onPage={setPage}\n            busy={busy}\n          />\n'),
}

main(FILES, MUTANTS)
