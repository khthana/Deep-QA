# -*- coding: utf-8 -*-
"""#152 - คำปฏิเสธของการโหลดใหม่ชนะประโยคว่าบันทึกแล้ว

#152 เป็นตั๋ว `question`: บันทึกสำเร็จแต่การอ่านรายการใหม่ถูกปฏิเสธ จอบอกว่าบันทึกแล้ว และไม่พูด
ถึงการโหลดเลย เพราะ `load` จับความล้มเหลวของตัวเองแล้วคืนค่าปกติ `save` จึงเดินต่อไปตั้งประโยค
สำเร็จทับคำปฏิเสธ เจ้าของงานเลือกข้อ 1 (10 ต.ค. 2569) - **คำปฏิเสธชนะ** และให้สิบแปดจุดตามอีก
สิบแฟ้มที่ทำอย่างนั้นอยู่แล้ว

ที่วัดได้ไม่ใช่เจ็ดจอเจ็ดจุดอย่างที่ตั๋วเขียน แต่เป็น **สิบแฟ้ม สิบแปดจุด** - นับด้วยกลไก
(*handler คอยสิ่งที่โยนไม่ได้ แล้วบอกว่าสำเร็จ*) ไม่ใช่ด้วยคำว่าจอของผู้สอน (#174)

ทางแก้ไม่ใช่การสลับลำดับ: วัดแล้ว `149a` **ล้ม 14** เพราะประโยคที่ขึ้นก่อนการโหลดขึ้นเหนือฟอร์มที่
เพิ่งเปิด `load` จึงคืนค่าว่าวาดสำเร็จหรือไม่ (`return true` ท้าย `try` `return false` ท้าย `catch`)
และทุก handler ถามสองคำถาม

## มัตแตนต์

ยี่สิบเอ็ดตัว สิบแปดตัวของรอบแรก ตัวละหนึ่งจุด — แต่ละตัวเอา `reloaded` ออกจากเงื่อนไข คือโค้ดก่อน #152
เป๊ะ ๆ ควรฆ่าแถวของจุดตัวเองใน `152a` แถวเดียว และไม่แตะแถวอื่น

* `<จอ>saveanyway` - ครึ่งบันทึก เจ็ดจอ
* `<จอ>removalanyway` - ครึ่งลบ เจ็ดจอ
* `weightssaveanyway` `groupsafteranyway` `enrolmentaddanyway` `enrolmentremovalanyway` - สี่จุด
  ที่ไม่มี `showing.current` คุมอยู่เลย ข้อยกเว้นที่ตั๋วเขียนไว้จึงไม่เคยใช้กับมัน

อีกสามตัวเป็นของครึ่งหลัง (11 ต.ค. 2569) ที่ `SubjectStudents.js` ซึ่งมีสองทางที่ไม่ได้เรียก `load`
เลย แต่ขอให้ effect อ่านด้วยการย้ายหน้า:

* `enrolmentmovedanyway` - `reload` ย้ายไปหน้าแรกแล้ว `return true` คือโค้ดของรอบแรกเป๊ะ ๆ
* `enrolmentmovedremovalanyway` - การนำออกคนสุดท้ายของหน้า ถอยหน้าแล้วพูดประโยคเอง
* `enrolmentdrewunsaid` - ลบบรรทัดที่ `load` พูดประโยคที่ฝากไว้ใน `waiting`

สองตัวแรก **อ่านที่จุดสงบไม่เจอ**: คำปฏิเสธที่มาทีหลังทับประโยคสำเร็จ จุดสงบจึงเห็นแต่คำปฏิเสธ
สองแถวนั้นจึงนับทุกเฟรมที่วาด (#164) และมัตแตนต์ตายที่ `expect(seen.saying)` ไม่ใช่ที่
`onlyTheRefusal`

`return true` ของทางที่ถอยกลับไปหน้าแรกใน `SubjectStudents.js` ไม่มีมัตแตนต์ในรอบแรก เพราะ
คอมเมนต์บอกว่าไม่มีอะไรถูกปฏิเสธในทางนั้น — ครึ่งหลังวัดแล้วว่าสิ่งที่ถูกปฏิเสธคือการอ่านที่ทางนั้น
เพิ่งขอมาเอง และคอมเมนต์นั้นเป็นข้ออ้าง ไม่ใช่การวัด

## สิ่งที่ไฟล์นี้ชนกับใบอื่น

`FILES` คือสิบจอ จึงชนกับ `140` `146` `149` `151` และใบของแต่ละจอ (`25` `27` `28` `29` `30` `31`
`33` `35` `41`) **ห้ามกวาดใบนี้พร้อมกับใบไหนในนั้น**

#152 ทำให้สามสิบหกตัวในแปดแฟ้มหลุดสมอ เพราะมันยกสองบรรทัดที่สมอเล็งอยู่ - `149` ยี่สิบแปดตัว
(หกค่าคงที่) `140:enrolmentreloadstalewins` `140:enrolmentremovestalewins` `25:addstaysonpage`
และ `savenoreload` ของ `27` `28` `29` `30` `31` เล็งใหม่ด้วยการเติม `reloaded` อย่างเดียวกัน
ยกเว้นห้าตัวที่ *ลบ* การโหลดทิ้ง ซึ่งจะทำให้ `reloaded` ไม่มีตัวตนและแอปหยุดทั้งตัว ห้าตัวนั้นใส่
`const reloaded = true` แทน - ข้ออ้างเดิม (ไม่มีการอ่านใหม่) ในโค้ดที่ยังรันได้ และกวาดซ้ำบนใบ
ของตัวเอง

## การกวาด

กวาด 10 ต.ค. 2569 ทีละตัวด้วย `152a` ทั้งไฟล์ — baseline **18 ผ่านทั้ง 18** (1.0 นาที)
และทั้งสิบแปดตัว **ล้ม 1 ผ่าน 17** ตัวละแถวของตัวเองแถวเดียว อ่านจากชื่อแถวในล็อก
ไม่ใช่จากจำนวน (#52 #146)

สามสิบสามตัวที่เล็งใหม่ถูกกวาดซ้ำครบทั้งสามสิบสาม (10-11 ต.ค. 2569): `savenoreload` ทั้งห้า
(`27a` แถว 4 กับ 8 · `28a` และ `29a` แถว 3 · 4 · 5 · `30a` แถว 3 กับ 5 · `31a` แถว 2 · 3 · 4)
และยี่สิบแปดตัวของ `149` ที่ **ล้ม 1 ผ่าน 28** ตัวละแถวของจอตัวเอง `31:savenoreload` ล้มน้อยกว่า
ที่ตารางของใบ 31 บันทึก เพราะมัตแตนต์ที่แทนค่ายังเรียกการโหลดอยู่ การเก็บกวาดของแถว 2-4
จึงครบและแถว 5 · 6 · 8 ไม่ปนเปื้อน สี่ตัวของ `ContinuousImprovement.js` ตกไปในรอบแรก
(เบราว์เซอร์ล้มกลางรันตัวหนึ่ง อีกสามตัวถูกตัดกลางคัน) จึงกวาดใหม่ทั้งชุด 11 ต.ค. จาก
baseline **29 ผ่านทั้ง 29**

กวาดครึ่งหลัง 11 ต.ค. 2569 ด้วย `152a` ทั้งไฟล์ — baseline **21 ผ่านทั้ง 21** และสามตัว
**ล้ม 1 ผ่าน 20** ตัวละแถวของตัวเอง (`enrolmentmovedanyway` ตายด้วย 19 เฟรม
`enrolmentmovedremovalanyway` ด้วย 18 เฟรม) สองตัวแรกรอดในรอบที่แถวยังอ่านที่จุดสงบ (21 ผ่าน
ทั้ง 21) ซึ่งเป็นผู้รอดชีวิตที่บอกว่า**แถวอ่านผิดเวลา** ไม่ใช่ว่าข้ออ้างไม่เคยถูกเสี่ยง

ครึ่งหลังทำให้สี่ตัวหลุดสมออีก — `140:enrolmentreloadstalewins` `140:enrolmentremovestalewins`
`25:addstaysonpage` `25:importstaysonpage` — เล็งใหม่และกวาดซ้ำครบทั้งสี่วันเดียวกัน
(**2 ผ่าน 30** · **1 ผ่าน 31** · **1 ผ่าน 14** · **1 ผ่าน 14**) ตรงกับตัวเลขของตารางเดิมทุกตัว

## วิธีรัน

    python mutation/152-the-refusal-wins.py save
    python mutation/152-the-refusal-wins.py <mutant>
    python mutation/152-the-refusal-wins.py restore

แถวอยู่ใน `e2e/tests/152a-the-refusal-wins.spec.js`

## ตารางมัตแตนต์ — บันทึกย้อนหลัง ไม่ใช่คำทำนาย (#259 · 1 พ.ย. 2569)

แถวข้างล่างเขียน**หลัง**การกวาด กฎ *เขียนตารางก่อนรันมัตแตนต์ตัวแรก* (#255) ผูกตั้งแต่ใบที่ลง
หลัง `258` เป็นต้นไป สิ่งที่แถวเหล่านี้เป็นจึงเป็นการ**จด**ว่าอะไรตายไปแล้ว ไม่ใช่คำทำนาย
(#54 — ลงวันที่ ไม่ใช่ลบ) ที่มาของทุกแถวอ้างไว้ในแถวเอง คือตารางมัตแตนต์และแถว ⚙ ของ
`docs/acceptance/` ไม่ใช่ความจำ **สิ่งที่แถวพวกนี้ไม่ได้บอก**คือจำนวนข้อที่ตายทั้งการกวาด
เว้นที่ใบรับงานจดไว้ และคำที่คัดมาเป็นคำของวันที่กวาด ไม่ใช่ของวันนี้ (#173)

| ชื่อ | สิ่งที่มันทำ | ข้อยืนยันที่มันฆ่า (บันทึกย้อนหลัง) |
|---|---|---|
| `clossaveanyway` | `clos` — `SAVE_READS` → `SAVE_ANYWAY` · **เล็งใหม่ #329 (1 ธ.ค. 2569)** เพิ่ม `CLOS_SAYS_OVER_READS` → `CLOS_SAYS_OVER` เพราะบรรทัดพูดเป็น updater ของ #337 ซึ่งเก็บคำปฏิเสธไว้เอง ตัวเดิมจึงรอด — ความผิดเดิม | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save whose reload is refused says the refusal and not that it saved* · ที่มา `docs/acceptance/27-course-learning-outcomes.md:596` |
| `closremovalanyway` | `clos` — `REMOVE_READS` → `REMOVE_ANYWAY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a removal whose reload is refused says the refusal and not that it removed* · ที่มา `docs/acceptance/27-course-learning-outcomes.md:597` |
| `criteriasaveanyway` | `criteria` — `SAVE_READS` → `SAVE_ANYWAY` · **เล็งใหม่ #331 (1 ธ.ค. 2569)** เพิ่ม `CLOS_SAYS_OVER_READS` → `CLOS_SAYS_OVER` ด้วยเหตุของ `behaviorssaveanyway` — ความผิดเดิม · **ยังไม่ได้กวาด** ทั้งตัวเดิมและตัวใหม่ (เจ้าของงานสั่งไม่รัน e2e ในตั๋วนี้) | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save whose reload is refused says the refusal and not that it saved* · ที่มา `docs/acceptance/29-achievement-criteria.md:465` (เดิม `:454` ซึ่งเลื่อนไปก่อน #331 — แก้ 1 ธ.ค. 2569) |
| `criteriaremovalanyway` | `criteria` — `REMOVE_READS` → `REMOVE_ANYWAY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a removal whose reload is refused says the refusal and not that it removed* · ที่มา `docs/acceptance/29-achievement-criteria.md:466` (เดิม `:455` ซึ่งเลื่อนไปก่อน #331 — แก้ 1 ธ.ค. 2569) |
| `behaviorssaveanyway` | `behaviors` — `SAVE_READS` → `SAVE_ANYWAY` · **เล็งใหม่ #330 (1 ธ.ค. 2569)** ก่อนกวาด เพิ่ม `CLOS_SAYS_OVER_READS` → `CLOS_SAYS_OVER` ด้วยเหตุของ `clossaveanyway` — ความผิดเดิม · ตัวเดิมรันครั้งเดียวที่ `152a` แล้ว **รอด** (ผ่าน 2) | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save whose reload is refused says the refusal and not that it saved* · ที่มา `docs/acceptance/28-measurable-behaviors.md:469` (เดิม `:454` ซึ่งเลื่อนไปก่อน #330 — แก้ 1 ธ.ค. 2569) |
| `behaviorsremovalanyway` | `behaviors` — `REMOVE_READS` → `REMOVE_ANYWAY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a removal whose reload is refused says the refusal and not that it removed* · ที่มา `docs/acceptance/28-measurable-behaviors.md:455` |
| `plansaveanyway` | `plan` — `SAVE_READS` → `SAVE_ANYWAY` · **เล็งใหม่ #333 (1 ธ.ค. 2569)** เพิ่ม `CLOS_SAYS_OVER_READS` → `CLOS_SAYS_OVER` ด้วยเหตุของ `behaviorssaveanyway` — ความผิดเดิม · **ยังไม่ได้กวาด** ทั้งตัวเดิมและตัวใหม่ (เจ้าของงานสั่งไม่รัน e2e ในตั๋วนี้) | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save whose reload is refused says the refusal and not that it saved* · ที่มา `docs/acceptance/31-teaching-plan.md:466` (เดิม `:457` ซึ่งเลื่อนไปก่อน #333 — แก้ 1 ธ.ค. 2569) |
| `planremovalanyway` | `plan` — `REMOVE_READS` → `REMOVE_ANYWAY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a removal whose reload is refused says the refusal and not that it removed* · ที่มา `docs/acceptance/31-teaching-plan.md:467` (เดิม `:458` ซึ่งเลื่อนไปก่อน #333 — แก้ 1 ธ.ค. 2569) |
| `activitiessaveanyway` | `activities` — `SAVE_READS` → `SAVE_ANYWAY` · **เล็งใหม่ #332 (1 ธ.ค. 2569)** เพิ่ม `CLOS_SAYS_OVER_READS` → `CLOS_SAYS_OVER` ด้วยเหตุของ `behaviorssaveanyway` — ความผิดเดิม · **ยังไม่ได้กวาด** ทั้งตัวเดิมและตัวใหม่ (เจ้าของงานสั่งไม่รัน e2e ในตั๋วนี้) | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save whose reload is refused says the refusal and not that it saved* · ที่มา `docs/acceptance/33-activity-editor.md:458` |
| `activitiesremovalanyway` | `activities` — `REMOVE_READS` → `REMOVE_ANYWAY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a removal whose reload is refused says the refusal and not that it removed* · ที่มา `docs/acceptance/33-activity-editor.md:459` |
| `evidencesaveanyway` | `evidence` — `SAVE_READS` → `SAVE_ANYWAY` · **เล็งใหม่ #334 (1 ธ.ค. 2569)** เพิ่ม `CLOS_SAYS_OVER_READS` → `CLOS_SAYS_OVER` ด้วยเหตุของ `behaviorssaveanyway` — ความผิดเดิม · **ยังไม่ได้กวาด** ทั้งตัวเดิมและตัวใหม่ (เจ้าของงานสั่งไม่รัน e2e ในตั๋วนี้) | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save whose reload is refused says the refusal and not that it saved* · ที่มา `docs/acceptance/35-assessment-evidence.md:486` (เดิม `:475` ซึ่งเลื่อนไปก่อน #334 — แก้ 1 ธ.ค. 2569) |
| `evidenceremovalanyway` | `evidence` — `REMOVE_READS` → `REMOVE_ANYWAY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a removal whose reload is refused says the refusal and not that it removed* · ที่มา `docs/acceptance/35-assessment-evidence.md:487` (เดิม `:476` ซึ่งเลื่อนไปก่อน #334 — แก้ 1 ธ.ค. 2569) |
| `improvementsaveanyway` | `improvement` — `SAVE_READS` → `SAVE_ANYWAY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save whose reload is refused says the refusal and not that it saved* · ที่มา `docs/acceptance/41-continuous-improvement-plan.md:613` |
| `improvementremovalanyway` | `improvement` — `REMOVE_READS` → `REMOVE_ANYWAY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a removal whose reload is refused says the refusal and not that it removed* · ที่มา `docs/acceptance/41-continuous-improvement-plan.md:614` |
| `weightssaveanyway` | `weights` — `WEIGHTS_READS` → `WEIGHTS_ANYWAY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save whose reload is refused says the refusal and not that it saved* · ที่มา `docs/acceptance/30-weighting-scheme.md:429` |
| `groupsafteranyway` | `groups` — `GROUPS_READS` → `GROUPS_ANYWAY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a write whose reload is refused says the refusal and not that it wrote* · ที่มา `docs/acceptance/26-work-groups.md:335` |
| `enrolmentaddanyway` | `enrolment` — `ADD_READS` → `ADD_ANYWAY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *an enrolment whose reload is refused says the refusal and not that it enrolled* · ที่มา `docs/acceptance/25-section-enrolment.md:341` |
| `enrolmentremovalanyway` | `enrolment` — บล็อกที่ถูกแทน ท้ายของมัน `await drawing(() => onScreen.current === drawing)` → `if (onScreen.current === sent) setNotice(said)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a removal whose reload is refused says the refusal and not that it removed* · ที่มา `docs/acceptance/14-departments.md:2169` `docs/acceptance/25-section-enrolment.md:342` |
| `enrolmentmovedanyway` | `enrolment` — `MOVED_READS` → `MOVED_ANYWAY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *an enrolment from another page says the refusal of the first page and not that it enrolled* · ที่มา `docs/acceptance/25-section-enrolment.md:343` |
| `enrolmentmovedremovalanyway` | `enrolment` — `if (onScreen.current === sent) { waiting.current = { of: readOf(sectionId, onPage.current)…` → `setNotice(said) const drawing = onScreen.current await drawing(() => onScreen.current === …` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a removal that empties a page says the refusal of the read of the page it is on and not that it removed* · ที่มา `docs/acceptance/14-departments.md:2170` `docs/acceptance/25-section-enrolment.md:345` |
| `enrolmentdrewunsaid` | `enrolment` — `DREW_READS` → `DREW_UNSAID` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *an enrolment from another page says it enrolled once the first page is drawn* · ที่มา `docs/acceptance/25-section-enrolment.md:344` |
"""
from harness import main

FILES = {
    'clos': 'frontend/src/pages/CourseOutcomes.js',
    'criteria': 'frontend/src/pages/AchievementCriteria.js',
    'behaviors': 'frontend/src/pages/MeasurableBehaviors.js',
    'plan': 'frontend/src/pages/TeachingPlan.js',
    'activities': 'frontend/src/pages/LearningActivities.js',
    'evidence': 'frontend/src/pages/ActivityEvidence.js',
    'improvement': 'frontend/src/pages/ContinuousImprovement.js',
    'weights': 'frontend/src/pages/GradingWeights.js',
    'groups': 'frontend/src/pages/StudentGroups.js',
    'enrolment': 'frontend/src/pages/SubjectStudents.js',
}

# เจ็ดจอรูปเดียวกัน - `setEditing(null)` ข้างบนแยกครึ่งบันทึกออกจากครึ่งลบ ซึ่งมี
# `setRemoving(null)` สมอจึงไม่กำกวมในแฟ้มเดียวกัน (harness ยืนยันว่าเจอครั้งเดียว)
SAVE_READS = ("        setEditing(null)\n"
              "      }\n"
              "      const drawing = onScreen.current\n      const reloaded = await drawing(() => onScreen.current === drawing)\n"
              "      if (reloaded && showing.current === sent)\n")
SAVE_ANYWAY = ("        setEditing(null)\n"
               "      }\n"
               "      const drawing = onScreen.current\n      await drawing(() => onScreen.current === drawing)\n"
               "      if (showing.current === sent)\n")

REMOVE_READS = ("      setRemoving(null)\n"
                "      const drawing = onScreen.current\n      const reloaded = await drawing(() => onScreen.current === drawing)\n"
                "      if (reloaded && showing.current === sent)\n")
REMOVE_ANYWAY = ("      setRemoving(null)\n"
                 "      const drawing = onScreen.current\n      await drawing(() => onScreen.current === drawing)\n"
                 "      if (showing.current === sent)\n")

# สามจอที่เหลือเขียนประโยคของตัวเองคนละรูป และสมอตัดก่อนประโยคภาษาไทยทุกตัว - สิ่งที่สมอต้องการ
# คือบรรทัดที่เปลี่ยน ไม่ใช่ข้อความที่คนอ่าน
WEIGHTS_READS = "      const drawing = onScreen.current\n      const reloaded = await drawing(() => onScreen.current === drawing)\n"
WEIGHTS_ANYWAY = "      const drawing = onScreen.current\n      const reloaded = (await drawing(() => onScreen.current === drawing)) || true\n"

# `setWrites` อยู่ที่เดิม: มันไม่ใช่ประโยค และ #152 เป็นเรื่องของประโยค
GROUPS_READS = "    const drawing = onScreen.current\n    const reloaded = await drawing(() => onScreen.current === drawing)\n"
GROUPS_ANYWAY = "    const drawing = onScreen.current\n    const reloaded = (await drawing(() => onScreen.current === drawing)) || true\n"

ADD_READS = "      const reloaded = await reload(said)\n"
ADD_ANYWAY = "      const reloaded = (await reload(said)) || true\n"

REMOVE_ENROL_READS = "        const drawing = onScreen.current\n        const reloaded = await drawing(() => onScreen.current === drawing)\n"
REMOVE_ENROL_ANYWAY = (
    "        const drawing = onScreen.current\n        const reloaded = (await drawing(() => onScreen.current === drawing)) || true\n"
)

# สามตัวของครึ่งหลัง (11 ต.ค. 2569) - บนหน้าอื่นที่ไม่ใช่หน้าแรก `reload` ย้ายหน้าแทนที่จะอ่าน
# ประโยคจึงถูกฝากไว้ที่ `waiting` ให้การอ่านที่วาดสำเร็จเป็นคนพูด
# #205 - the handover is written with the key of the read it is for, and the
# page move is the last thing `reload` does. What this still does is claim the
# move drew, so the caller says its sentence over the refusal on its way.
MOVED_READS = ("      setPage(1)\n"
               "      return false\n")
MOVED_ANYWAY = ("      setPage(1)\n"
                "      return true\n")

# #205 - the handover carries the key of the page being stepped back to.
MOVED_REMOVAL_READS = ("        const target = readOf(sectionId, page - 1)\n"
                       "        waiting.current = { of: target, said }\n"
                       "        setPage(page - 1)\n")
MOVED_REMOVAL_ANYWAY = ("        setPage(page - 1)\n"
                        "        setNotice(said)\n")

# #205 - the sentence is said only by the read it is of.
DREW_READS = ("        setData(answer)\n"
              "        if (waiting.current && waiting.current.of === key) {\n"
              "          setNotice(waiting.current.said)\n"
              "        }\n")
DREW_UNSAID = "        setData(answer)\n"

# #329: CourseOutcomes.js says its save through #337's updater, and since
# #330 MeasurableBehaviors.js does too, in the same text.
CLOS_SAYS_OVER_READS = ("        setNotice(shown =>\n"
                        "          shown?.error ? shown : ")
CLOS_SAYS_OVER = "        setNotice("

# เขียนเป็น dict ตรง ๆ ไม่ใช่ loop - `anchors.py` อ่าน `MUTANTS` จาก AST
MUTANTS = {
    # Re-aimed by #329 (1 December 2569), the mistake kept: the line that says
    # the save is #337's updater now, which keeps a refusal already shown, so
    # dropping `reloaded &&` alone survived the sweep - the claim is held in two
    # places (#97). The mutant says the sentence over everything, as
    # `203:rubricssaveanyway` does since #328.
    'clossaveanyway': [('clos', SAVE_READS, SAVE_ANYWAY),
                       ('clos', CLOS_SAYS_OVER_READS, CLOS_SAYS_OVER)],
    'closremovalanyway': ('clos', REMOVE_READS, REMOVE_ANYWAY),
    # #331 (1 ธ.ค. 2569): re-aimed as behaviorssaveanyway was by #330 - the
    # save's line is #337's updater, which holds the refusal itself (#97).
    # Not swept: the owner asked for no e2e run on this ticket.
    'criteriasaveanyway': [('criteria', SAVE_READS, SAVE_ANYWAY),
                           ('criteria', CLOS_SAYS_OVER_READS, CLOS_SAYS_OVER)],
    'criteriaremovalanyway': ('criteria', REMOVE_READS, REMOVE_ANYWAY),
    # Re-aimed by #330 (1 December 2569) before its sweep, for #329's reason
    # above: the save's line is #337's updater on this screen too.
    'behaviorssaveanyway': [('behaviors', SAVE_READS, SAVE_ANYWAY),
                            ('behaviors', CLOS_SAYS_OVER_READS, CLOS_SAYS_OVER)],
    'behaviorsremovalanyway': ('behaviors', REMOVE_READS, REMOVE_ANYWAY),
    # #333 (1 ธ.ค. 2569): re-aimed as criteriasaveanyway was by #331 - the
    # save's line is #337's updater, which holds the refusal itself (#97).
    # Not swept: the owner asked for no e2e run on this ticket.
    'plansaveanyway': [('plan', SAVE_READS, SAVE_ANYWAY),
                       ('plan', CLOS_SAYS_OVER_READS, CLOS_SAYS_OVER)],
    'planremovalanyway': ('plan', REMOVE_READS, REMOVE_ANYWAY),
    # #332 (1 ธ.ค. 2569): re-aimed as criteriasaveanyway was by #331 - the
    # save's line is #337's updater, which holds the refusal itself (#97).
    # Not swept: the owner asked for no e2e run on this ticket.
    'activitiessaveanyway': [('activities', SAVE_READS, SAVE_ANYWAY),
                             ('activities', CLOS_SAYS_OVER_READS, CLOS_SAYS_OVER)],
    'activitiesremovalanyway': ('activities', REMOVE_READS, REMOVE_ANYWAY),
    # #334 (1 ธ.ค. 2569): re-aimed as plansaveanyway was by #333 - the
    # save's line is #337's updater, which holds the refusal itself (#97).
    # Not swept: the owner asked for no e2e run on this ticket.
    'evidencesaveanyway': [('evidence', SAVE_READS, SAVE_ANYWAY),
                           ('evidence', CLOS_SAYS_OVER_READS, CLOS_SAYS_OVER)],
    'evidenceremovalanyway': ('evidence', REMOVE_READS, REMOVE_ANYWAY),
    'improvementsaveanyway': ('improvement', SAVE_READS, SAVE_ANYWAY),
    'improvementremovalanyway': ('improvement', REMOVE_READS, REMOVE_ANYWAY),
    'weightssaveanyway': ('weights', WEIGHTS_READS, WEIGHTS_ANYWAY),
    'groupsafteranyway': ('groups', GROUPS_READS, GROUPS_ANYWAY),
    'enrolmentaddanyway': ('enrolment', ADD_READS, ADD_ANYWAY),
    'enrolmentremovalanyway': ('enrolment',
        '      if (onScreen.current === sent) {\n'
        '        waiting.current = { of: readOf(sectionId, onPage.current, q), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => onScreen.current === drawing)\n',
        '      const drawing = onScreen.current\n'
        '      await drawing(() => onScreen.current === drawing)\n'
        '      if (onScreen.current === sent) setNotice(said)\n'),
    'enrolmentmovedanyway': ('enrolment', MOVED_READS, MOVED_ANYWAY),
    'enrolmentmovedremovalanyway': ('enrolment',
        '      if (onScreen.current === sent) {\n'
        '        waiting.current = { of: readOf(sectionId, onPage.current, q), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => onScreen.current === drawing)\n',
        '      setNotice(said)\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => onScreen.current === drawing)\n'),
    'enrolmentdrewunsaid': ('enrolment', DREW_READS, DREW_UNSAID),
}

main(FILES, MUTANTS)
