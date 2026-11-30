# -*- coding: utf-8 -*-
"""#146 - คำตอบของการบันทึกปิดฟอร์มที่มันถูกส่งมาจาก ไม่ใช่ฟอร์มที่มันเจอ

`save` ของสิบสามจอจบด้วย `setEditing(null)` (หรือ `setAdding(false)` หรือ `setOpening(false)`) กับประโยคสำเร็จ
โดยไม่ถามอะไรเลย การเขียนไม่มีอะไรมารื้อมันทิ้ง คำตอบจึงมาถึงหน้าจอที่ขยับไปแล้วได้ - ยกเลิก
กดได้ระหว่างการเขียนยังไม่กลับ ตารางที่มันกลับไปไม่ปิดปุ่มไหนเลย และ แก้ไข หรือ เพิ่ม… เปิดฟอร์ม
ที่สอง คำตอบของการบันทึกครั้งแรกจึงเอาฟอร์มที่สองออกไปพร้อมสิ่งที่พิมพ์ค้างไว้ แล้ววางประโยค
ของตัวเองไว้เหนือตาราง ในที่ที่มันอ่านได้ว่าเป็นเรื่องของรายการที่คนกำลังมอง

นี่คือกฎของ #133 ที่ปลายอีกข้าง - *คำตอบของการบันทึกคือการอ่าน* มันจึงถามคำถามเดียวกับที่
#139 ให้การอ่านถาม: *หน้าจอยังอยู่ที่เดิมกับตอนที่ฉันถูกส่งไปไหม* ถามด้วย ref ด้วยเหตุผลเดียวกัน
คือไม่มีอะไรรื้อ handler ทิ้ง ทุกตัวควบคุมที่เปลี่ยนว่าฟอร์มไหนอยู่บนหน้าจอเขียน `showing`
และคำตอบที่เจอฟอร์มอื่นไม่ปิดอะไรและไม่พูดอะไร ทั้งประโยคสำเร็จและคำปฏิเสธ
แถวอยู่ใน `e2e/tests/146a-save-closes-a-later-form.spec.js`

## สองรูปร่าง ไม่ใช่รูปร่างเดียว

**จอรายการ** (ภาควิชา หลักสูตร รายวิชา ผู้ใช้งาน) วางประโยคไว้*ก่อน*การโหลดใหม่ guard จึงเป็น
`if (showing.current === sent)` ก้อนเดียวครอบทั้งการปิดและประโยค

**จอที่วาดฟอร์มไว้เหนือรายการ** (เจ็ดจอของผู้สอน) วางประโยคไว้*หลัง*การโหลดใหม่ จึงต้องมี
`const mine` ถือคำตอบไว้ข้าม await และที่นั่นไม่ต้องมี ยกเลิก เป็นทางเข้า - ดินสอของการ์ดอื่น
มาแทนฟอร์มได้ทันทีตอนการเขียนยังไม่กลับ

**การเปิดรายวิชา** มีฟอร์มเดียวและไม่มี แก้ไข ทางเข้าคือการกด เปิดรายวิชา ซ้ำ - ทางที่ #139
ต้องตั้งชื่อเหมือนกัน และ guard ที่นั่นครอบ `asked.current = ask` กับ `refresh` ด้วย เพราะ
คำตอบที่มาช้าไม่ควรลากคนไปที่แผงของรายวิชาที่เขาเลิกมองแล้ว

**ข้อมูลนักศึกษากลาง** เป็นรูปร่างของจอรายการทุกอย่าง แต่ทางเข้าสั้นกว่าหนึ่งตัวควบคุม ไม่มี แก้ไข
จึงเป็น ยกเลิก แล้ว เพิ่มนักศึกษา อีกครั้ง มันไม่ได้อยู่ในรายการสิบสองจอของตั๋ว เพราะรายการนั้นคือ
การ grep `setEditing(null)` และจอนี้ถือ `adding` ใบเดียว - *รายการไฟล์ของตั๋วคือ grep ที่คนอื่นรันไว้*
(#133) มันถูกเจอด้วยคำถามอีกคำถามหนึ่ง คือจอไหนมี `save` แต่ไม่มี `showing`

## หกจอที่ตอบด้วยตัวเอง

คำถามเดียวกันนั้นคืนมาเจ็ดจอ หกจอในนั้นตอบเองแล้ว **ผลการเรียนรู้ระดับหลักสูตร รายวิชาของหลักสูตร
เกณฑ์การให้คะแนน และเกณฑ์ย่อย** วาดฟอร์ม*แทน*รายการ และปิด ยกเลิก ระหว่างการเขียน (#142 วัดไว้)
ตอนการบันทึกยังไม่กลับจึงไม่มีตัวควบคุมไหนบนจอที่จะมาแทนฟอร์มได้ - **โครงสร้างไปไม่ถึง** (#102)
**สัดส่วนคะแนน** ไม่มีฟอร์มให้ปิด และความเห็นในไฟล์ของมันเองบอกอยู่แล้วว่าไม่มีอะไรที่นั่นเปลี่ยน
สิ่งที่การโหลดถามได้ (#83) **คะแนนกิจกรรม** guard ตารางไว้แล้ว และประโยคของมันอ่านชื่อกิจกรรมจาก
closure ของ handler เอง ไม่ใช่จาก state ประโยคจึงตั้งชื่อสิ่งที่มันบันทึกไป ไม่ว่าตัวเลือกจะขยับไปไกลแค่ไหน

## ครึ่งหลังที่ไม่มีอะไรไปถึง - วัดแล้ว ไม่ได้เถียง

ร่างแรกของเจ็ดจอนั้นถามซ้ำหลังการโหลด (`mine && showing.current === null`) ด้วยเหตุผลว่า
การโหลดใหม่คือโอกาสที่สองที่หน้าจอจะขยับ **แถวที่เขียนขึ้นมาเพื่อสร้างช่วงนั้นหมดเวลาไปกับ
การหาปุ่ม** ทั้งเจ็ดจอวาด `{!loading && data && …}` รายการ ฟอร์ม และปุ่มทุกปุ่มจึงหายไป
จากหน้าจอตลอดความยาวของการโหลด ไม่มีอะไรเหลือให้กด ข้อที่ไม่มีการกดไหนไปถึงไม่ใช่ระยะ
ปลอดภัย (#97) จึงถอดออก - **โครงสร้างไปไม่ถึง ไม่ใช่ยังไม่ได้ทดสอบ** (#102)

**หมดอายุเมื่อ 21 ก.ย. 2569** - #149 ยกประตูนั้นออก รายการถูกวาดอยู่ระหว่างการโหลด และประตูนี้
ก็เปิด ประโยคของการบันทึกทั้งเจ็ดจอจึงถาม `showing.current === sent` หลังการโหลดแล้ว และ `remove`
ถามเหมือนกัน แถวและมัตแตนต์อยู่ใน `149-reload-keeps-the-open-form.py` - *ข้อบกพร่องที่ไปไม่ถึงวันนี้
มีวันที่ติดอยู่ และสิ่งที่เลื่อนวันมักเป็นการแก้ของอีกตั๋ว* (#131) ซึ่งหัวข้อนี้เขียนไว้เองว่ามันคือ
*โครงสร้างไปไม่ถึง* ไม่ใช่ *ไปไม่ถึงตลอดไป*

## ทำไม `!== null` ไม่ใช่การถอดเงื่อนไขทิ้ง

มัตแตนต์เปลี่ยนการเทียบเป็น *ทางเลือกอื่น* ไม่ใช่เป็น *ไม่เลือก* (#102) - `!== null` คือ guard
ที่จำว่า *มีฟอร์มเปิดอยู่ไหม* แทนที่จะจำว่า *ฟอร์มไหน* ซึ่งเป็นความผิดที่คนเขียนจริง ๆ จะเขียน
และมันยังทิ้งคำตอบที่มาหลัง ยกเลิก เปล่า ๆ ตามเดิม จึงไม่ได้หยุดแอปพลิเคชัน

## สิ่งที่ #146 ไม่ได้เปลี่ยน

สิ่งที่หน้าจอปิดการใช้งาน ยกเลิก ยังกดได้ระหว่างการบันทึก เพราะการปิดมันคือการเปลี่ยนหน้าจอ
ซึ่งเป็นคำถาม ไม่ใช่การแก้ (#142, `docs/06` §Out of Scope) และการโหลดรายการใหม่ทำเสมอ
ไม่ว่าการเทียบจะออกทางไหน (#131)

## สิ่งที่แถวของตั๋วนี้เจอ แต่ไม่ใช่ของตั๋วนี้

* #147 - `EvidenceForm` ไม่เติมค่าใหม่เมื่อกดดินสอของแฟ้มอื่นขณะฟอร์มเปิดอยู่ - state ของมัน
  ตั้งต้นครั้งเดียว แถวที่นี่จึงอ่านว่าฟอร์ม*ยังอยู่ไหม* ไม่ใช่ว่าในฟอร์มมีอะไร
  แก้แล้วเมื่อ 21 ก.ย. 2569 - หน้าให้ฟอร์มหนึ่งฟอร์มต่อแฟ้มด้วย `key` แถวอยู่ใน `147a`
* #148 - `EntrySection` ตั้ง draft ใหม่ทุกครั้งที่ `entry` เปลี่ยนตัว การโหลดใหม่จึงล้างสิ่งที่พิมพ์
  ค้างไว้ในช่องของอีกหัวข้อ - ซึ่ง #146 เป็นคนทำให้ไปถึงได้ เพราะก่อนหน้านี้ไม่มีทางที่
  ฟอร์มจะยังเปิดอยู่ตอนรายการโหลดใหม่
  แก้แล้วเมื่อ 21 ก.ย. 2569 พร้อม #149 - การวัดเจอว่ามันเป็นชั้นที่สอง ใต้ประตู `loading`
  ที่ถอดฟอร์มทิ้งก่อน effect จะได้ทำงาน

## การกวาด - 20 ก.ย. 2569

กวาดทั้งยี่สิบเจ็ดตัวด้วย `npx playwright test 146a` ทีละตัว (`E2E_FRONTEND_PORT=5300`)
ยี่สิบห้าตัวแรกกวาดบนฐาน **ยี่สิบแปดแถว** ซึ่งเป็นจำนวนแถวของไฟล์ในตอนนั้น อีกสามแถว - คำปฏิเสธ
ของแผนพัฒนาต่อเนื่อง และสองแถวของทะเบียน - ถูกเขียนทีหลัง และกวาดบนฐานสามสิบเอ็ด
ทุกฐานผ่านหมด ทุกตัวฆ่าแถวที่ตัวเองอ้าง และไม่ฆ่าตัวอื่น:

* `<จอรายการ>closewins` ฆ่าสองแถว - ทางเข้าทั้งสองของจอนั้น (แก้ไข และ เพิ่ม…) เป็นข้อเดียวกัน
* `<จอรายการ>refusalwins` ฆ่าแถวคำปฏิเสธของจอนั้นแถวเดียว
* เจ็ดจอที่วาดฟอร์มเหนือรายการ กับ การเปิดรายวิชา ฆ่าแถวละหนึ่งทั้ง `closewins` และ `refusalwins`
* `improvementpickerkeepsshowing` ฆ่าแถวของตัวเลือกผลการเรียนรู้แถวเดียว
* `students…` ทั้งสองตัวฆ่าแถวละหนึ่ง - ทะเบียนมีทางเข้าทางเดียว ไม่ใช่สอง

**สองจำนวนในนั้นไม่ใช่สิ่งที่มันดูเหมือน** `behaviorsclosewins` กับ `criteriaclosewins` รายงาน
สองล้ม แต่ชื่อบอกว่าแถวที่สองเป็นแถวของแผนพัฒนาต่อเนื่อง ไม่ใช่ของจอตัวเอง - เป็นแถวที่ล้มเป็น
ครั้งคราว ไม่ใช่การฆ่า สองรันนั้นใช้ 2.6 นาที เทียบกับ 1.6 ของตัวอื่น ซึ่งคือหกสิบวินาทีที่หมดไป
กับการรอ *ก่อนจะอ่านจำนวนที่ดูเหมือนทั้งชุด ให้อ่านชื่อ* (#52) กลไกอยู่ในหัวข้อข้างล่าง

**`improvementrefusalwins` รอดในการกวาดรอบแรก** ยี่สิบแปดจากยี่สิบแปด - แผนพัฒนาต่อเนื่องเป็นจอเดียว
ที่ยังไม่มีแถวคำปฏิเสธ ซึ่งเป็นการอ้างเกินที่มีแต่การกวาดเท่านั้นที่เห็น (#97) แถวถูกเขียนเพิ่ม
แล้ว **วัดซ้ำบนฐานสามสิบเอ็ด - ล้ม 1 ผ่าน 30** ที่แถวคำปฏิเสธนั้น ตอนแรกหัวข้อนี้เขียนไว้ว่า
*มัตแตนต์ตัวเดิมจึงฆ่ามันได้* โดยยังไม่ได้รัน ซึ่งเป็น ⚙ ที่ไม่มีใครได้มา - การเขียนแถวไม่ใช่
หลักฐานว่ามัตแตนต์ฆ่ามันได้ การรันเป็นหลักฐาน

## แถวที่ล้มเป็นครั้งคราว - กลไกของมัน (20 ก.ย. 2569)

สามแถวของ **แผนพัฒนาต่อเนื่อง** ล้มสามครั้งในยี่สิบหกรอบของการกวาดรอบแรก ทุกครั้งที่หกสิบวินาที
และไม่เคยล้มตอนรัน describe เดี่ยว ๆ ห้ารอบสะอาดของทั้งไฟล์ก็สร้างมันขึ้นมาใหม่ไม่ได้
**ภายใต้ตัวเรนเดอร์ที่ถูกหน่วงหกเท่า ทั้งสามล้มพร้อมกัน** และล้มที่บรรทัดเดียวกัน คือการอ่านว่า
ปุ่มไหนอยู่ตรงนั้นระหว่าง เขียน… กับ แก้ไข… - `openPlan` รอคำตอบ ไม่ได้รอการวาด (#132) และ
`count()` ไม่ retry การอ่านจึงมาถึงก่อนที่ปุ่มไหนจะมีอยู่ เลือกทางที่สอง แล้วรอดินสอที่ไม่มีวันถูกวาด
จนหมดเวลา *การแข่งกันระหว่างคำตอบกับการวาดของมัน วัดด้วยการหน่วงตัวเรนเดอร์ ไม่ใช่ด้วยการรันซ้ำ*
(#136) แก้ด้วยการรอปุ่มใดปุ่มหนึ่งก่อนอ่าน ทั้งในแถวของ #146 และใน `support/improvement-screen.js`
ซึ่งเป็นที่ที่ #146 ลอกมา

## การกวาดทั้งใบ หลังคำตอบของอาจารย์ที่ปรึกษา - 20 ก.ย. 2569

คำตอบเปลี่ยน*ความหมาย*ของ `showing` ไม่ใช่รูปของการเทียบ ยี่สิบหกตัวข้างบนจึงเกาะที่เดิมทั้งหมด
แต่สมอที่ยังอยู่ไม่ได้แปลว่ายังพิสูจน์อะไรได้ มีแต่การกวาดที่บอกได้ (#107) และไฟล์โตจากสามสิบเอ็ด
เป็นสี่สิบเก้าแถว จึงกวาดใหม่ทั้งใบ สี่สิบสองตัว ทีละตัว - baseline **49 ผ่านทั้ง 49**
ทุกตัวฆ่าเฉพาะแถวของตัวเอง ไม่มีตัวรอด ไม่มี MISS และทุกรัน ล้ม + ผ่าน = 49 พอดี

* `<จอรายการที่อ่านกลับ>closewins` (ภาควิชา หลักสูตร รายวิชา) ฆ่า **สาม** ไม่ใช่สอง - แถวที่สาม
  คือหน้าต่างการอ่านที่คำตอบเพิ่งทำให้ไปถึงได้
* `usersclosewins` ฆ่าสอง - ผู้ใช้งานเปิดฟอร์มด้วย `setEditing(user)` จากแถวที่ถืออยู่
  ไม่มีการอ่านกลับ จึงไม่มีหน้าต่างให้เป็นแถวที่สาม · **28 พ.ย. 2569 (#336): ฆ่า *หนึ่ง*** - ตั้งแต่ #303
  บัญชีถูกแก้ที่หน้าของมันเอง แถว *แก้ไข* จึงไม่รันบนจอนี้แล้ว (บันทึกใต้ตาราง *จอผู้ใช้งานใน `146a`*)
* `<จอ>cancelclears` สิบสองตัว ใส่ `showing.current = null` กลับเข้าไปใน ยกเลิก ซึ่งคือร่างแรก
  ก่อนคำตอบ - ตัวละหนึ่งแถว ยกเว้นสามจอที่ถือแถวคำปฏิเสธของทรงตัวเองไว้ด้วย (ภาควิชา
  ผลการเรียนรู้รายวิชา แผนพัฒนาต่อเนื่อง) ซึ่งฆ่าสอง
* `<จอ>showingatthelanding` สามตัว ย้ายการเขียน ref กลับไปไว้ตรงที่การอ่านลง - ฆ่าแถวหน้าต่าง
  แถวเดียว ซึ่งเป็นการแยกที่ `closewins` ทำไม่ได้ ตัวหนึ่งบอกว่ามีคนอ่าน ref อีกตัวบอกว่าอ่าน*ตอนกด*
* หลักฐานการประเมิน ไม่มี `cancelclears` เพราะ ยกเลิก ของมันถือ `disabled={busy}` ไว้ -
  โครงสร้างไปไม่ถึง ไม่ใช่ยังไม่ได้ทดสอบ (#102) · **ลงวันที่ใหม่ 31 ต.ค. 2569 (#253)**:
  ธงถูกถอดออก และตัวนั้นมีแล้วในชื่อ `253:evidencecancelmoves` ที่แฟ้มของ #253 คนละชื่อ
  คนละแฟ้ม จึงไม่ชนกันในสารบัญ (#185) ย่อหน้านี้ไม่ถูกลบ เพราะมันบอกว่าทำไมใบนี้ถึงมี
  สิบสองตัวไม่ใช่สิบสาม (#54)

**หน่วยของเวลาขยับไปพร้อมไฟล์** รอบก่อน 2.6 นาทีคือสัญญาณของการรอ เทียบกับ 1.6 ของตัวปกติ
รอบนี้ 2.6-3.0 คือความยาวของ baseline เอง สี่สิบเก้าแถวใช้เวลาเท่านั้น สิ่งที่อ่านได้จึงเป็น
*ส่วนต่าง*จาก baseline ของวันที่รัน ไม่ใช่ตัวเลขดิบ รอบนี้ไม่มีตัวไหนต่างจาก baseline เกินครึ่งนาที
และแถวที่เคยล้มเป็นครั้งคราวไม่กลับมาเลยในสี่สิบสามรัน

## หลัง #149 - 21 ก.ย. 2569

#149 แยกประโยคของการบันทึกบนเจ็ดจอของผู้สอนออกจาก `mine` (มันถามซ้ำหลังการโหลด) `closewins`
ของเจ็ดจอนั้นจึงเห็นแค่การปิด กวาดซ้ำกับ `146a` (49 แถว) พร้อม `cancelclears` หกตัวและ
`improvementpickerkeepsshowing` - ทุกตัวฆ่าแถวเดิม แต่ `improvementclosewins` **ล้ม 1 ไม่ใช่ 2**
(แถวตัวเลือกเคยตายที่ประโยค) และครึ่งประโยคของแถว *a save that lands after …* ไม่มีใครฆ่า -
`149:<จอ>savebannerunguarded` ฆ่ามัน ผลอยู่ใน `149-reload-keeps-the-open-form.py`

## วิธีรัน

    python mutation/146-save-closes-a-later-form.py save
    python mutation/146-save-closes-a-later-form.py <mutant>
    python mutation/146-save-closes-a-later-form.py restore

ผลการกวาดอยู่ใน `docs/acceptance/` ของแต่ละจอ และในหัวข้อของ #146 ใน `docs/lessons.md`

## ตารางมัตแตนต์ — บันทึกย้อนหลัง ไม่ใช่คำทำนาย (#259 · 1 พ.ย. 2569)

แถวข้างล่างเขียน**หลัง**การกวาด กฎ *เขียนตารางก่อนรันมัตแตนต์ตัวแรก* (#255) ผูกตั้งแต่ใบที่ลง
หลัง `258` เป็นต้นไป สิ่งที่แถวเหล่านี้เป็นจึงเป็นการ**จด**ว่าอะไรตายไปแล้ว ไม่ใช่คำทำนาย
(#54 — ลงวันที่ ไม่ใช่ลบ) ที่มาของทุกแถวอ้างไว้ในแถวเอง คือตารางมัตแตนต์และแถว ⚙ ของ
`docs/acceptance/` ไม่ใช่ความจำ **สิ่งที่แถวพวกนี้ไม่ได้บอก**คือจำนวนข้อที่ตายทั้งการกวาด
เว้นที่ใบรับงานจดไว้ และคำที่คัดมาเป็นคำของวันที่กวาด ไม่ใช่ของวันนี้ (#173)

| ชื่อ | สิ่งที่มันทำ | ข้อยืนยันที่มันฆ่า (บันทึกย้อนหลัง) |
|---|---|---|
| `departmentsclosewins` | ภาควิชา: ฟอร์มที่เปิดทีหลังถูกปิดโดยคำตอบของการบันทึกครั้งก่อน — เติมท้าย `CLOSED` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that lands after แก้ไข leaves the form it found open* · *a save that lands after เพิ่ม leaves what was typed where it was* · ที่มา `docs/acceptance/14-departments.md:484` `docs/acceptance/14-departments.md:485` |
| `departmentsrefusalwins` | ภาควิชา: คำปฏิเสธของการบันทึกที่ถูกแซง มาขึ้นเหนือฟอร์มใหม่ — เติมท้าย `REPORTED` ด้วย `_ANY` · **เล็งใหม่ #319 (27 พ.ย. 2569)** ไปที่ `USERS_REPORTED` เพราะ `catch` เรียก `refuse` แล้ว — ความผิดเดิม ยังไม่กวาดซ้ำ รอ #336 | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save refused after the screen moved on says nothing over the new form* · ที่มา `docs/acceptance/14-departments.md:486` |
| `departmentssavesaysanyway` | **ทำอะไร** `if (reloaded && showing.current === sent) setNotice(said)` เป็น `if (reloaded) setNotice(said)` คือลืม clause ที่สองของ guard ไม่ใช่ถอดเงื่อนไขทิ้งทั้งอัน (#102) — เขียนขึ้นที่ #203 เพราะการแยก `if` ของประโยคทำให้ `departmentsclosewins` เลิกค้ำแถวที่สาม | **ฆ่าที่** **ล้ม 3 ผ่าน 46** (12 ต.ค. 2569 · baseline 49 ผ่านทั้ง 49) — *a save that lands after แก้ไข leaves the form it found open* · *…after เพิ่ม leaves what was typed where it was* · *a save that lands while the next row is being read says nothing* สองแถวแรกล้มที่ assertion ของ**แบนเนอร์** ไม่ใช่ของฟอร์ม (#201) แถวที่สามล้มที่ข้ออ้างของตัวเอง ซึ่งไม่มีอะไรค้ำอยู่ก่อนมัตแตนต์ตัวนี้ · ที่มา `docs/acceptance/14-departments.md:886` |
| `programsclosewins` | หลักสูตร — เติมท้าย `CLOSED` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that lands after แก้ไข leaves the form it found open* · *a save that lands after เพิ่ม leaves what was typed where it was* · ที่มา `docs/acceptance/15-programs.md:543` `docs/acceptance/15-programs.md:544` |
| `programsrefusalwins` | `programs` — เติมท้าย `REPORTED` ด้วย `_ANY` · **เล็งใหม่ #320 (27 พ.ย. 2569)** ไปที่ `USERS_REPORTED` — ความผิดเดิม ยังไม่กวาดซ้ำ รอ #336 | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save refused after the screen moved on says nothing over the new form* · ที่มา `docs/acceptance/15-programs.md:545` |
| `programssavesaysanyway` | **ทำอะไร** จอหลักสูตร เรื่องเดียวกับตัวข้างบน — ลืม clause ที่สองของ guard ของประโยค (สมอกินบรรทัด `const reloaded = await load(...)` ข้างบนด้วย เพราะย่อหน้าหกช่องเป็น substring ของแปดช่อง) | **ฆ่าที่** **ล้ม 3 ผ่าน 46** (12 ต.ค. 2569 · baseline 49 ผ่านทั้ง 49) — สามแถวของ *ข้อมูลหลักสูตร (Programs.js)* ชุดเดียวกับจอภาควิชา · ที่มา `docs/acceptance/15-programs.md:854` `docs/acceptance/15-programs.md:845` · **#320 (27 พ.ย. 2569):** สามแถวนั้นอ่านแบนเนอร์ขณะฟอร์มเปิด ซึ่งตอนนี้อยู่หลังผ้าคลุมและไม่ถูกวาด จึงฆ่าไม่ได้แล้ว · แถวต่อท้ายให้อ่านอีกครั้งหลังปิดฟอร์ม (`screen.dialog`) · ตัวเลขนี้ต้องกวาดซ้ำ รอ #336 |
| `subjectsclosewins` | รายวิชา — เติมท้าย `CLOSED` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that lands after แก้ไข leaves the form it found open* · *a save that lands after เพิ่ม leaves what was typed where it was* · ที่มา `docs/acceptance/16-subjects.md:436` `docs/acceptance/16-subjects.md:437` |
| `subjectsrefusalwins` | `subjects` — เติมท้าย `REPORTED` ด้วย `_ANY` · **เล็งใหม่ #321 (28 พ.ย. 2569)** ไปที่ `USERS_REPORTED` — ความผิดเดิม กวาดซ้ำใน #321 ได้ 1 | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save refused after the screen moved on says nothing over the new form* · ที่มา `docs/acceptance/16-subjects.md:438` |
| `subjectssavesaysanyway` | **ทำอะไร** จอรายวิชา เรื่องเดียวกัน — ลืม clause ที่สองของ guard ของประโยค โดยที่ `readOf` ของจอนี้ถือภาควิชาไว้ด้วย | **ฆ่าที่** **ล้ม 3 ผ่าน 46** (12 ต.ค. 2569 · baseline 49 ผ่านทั้ง 49) — สามแถวของ *ข้อมูลรายวิชา* ชุดเดียวกับจอภาควิชา · ที่มา `docs/acceptance/16-subjects.md:646` `docs/acceptance/16-subjects.md:637` |
| `usersclosewins` | ผู้ใช้งาน — เติมท้าย `CLOSED` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that lands after แก้ไข leaves the form it found open* · *a save that lands after เพิ่ม leaves what was typed where it was* · ที่มา `docs/acceptance/11-user-accounts.md:1237` `docs/acceptance/11-user-accounts.md:1238` · **28 พ.ย. 2569 (#336): แถว *แก้ไข* ไม่รันบนจอนี้ตั้งแต่ #303 การกวาดของ #336 ได้ 1** |
| `usersrefusalwins` | `users` — เติมท้าย `REPORTED` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save refused after the screen moved on says nothing over the new form* · ที่มา `docs/acceptance/11-user-accounts.md:1239` |
| `offeringsclosewins` | การเปิดรายวิชา: ฟอร์มที่เปิดขึ้นใหม่ถูกปิด และแผงของรายวิชาที่เพิ่งสร้างแย่งหน้าจอไป — เติมท้าย `MINE` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that lands after the form was opened again leaves what was typed where it was* · ที่มา `docs/acceptance/23-offerings.md:613` |
| `offeringsrefusalwins` | `offerings` — เติมท้าย `REPORTED` ด้วย `_ANY` · **เล็งใหม่ #325 (30 พ.ย. 2569)** ไปที่ `USERS_REPORTED` เพราะ `catch` เรียก `refuse` แล้ว — ความผิดเดิม กวาดซ้ำใน #325 | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save refused after the screen moved on says nothing over the new form* · ที่มา `docs/acceptance/23-offerings.md:614` |
| `closclosewins` | ผลการเรียนรู้รายวิชา: ดินสอของการ์ดอื่นเปิดฟอร์มที่สอง แล้วคำตอบเก่าปิดมัน — เติมท้าย `MINE` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that lands after another card's แก้ไข leaves that form open* · ที่มา `docs/acceptance/27-course-learning-outcomes.md:467` |
| `closrefusalwins` | `clos` — เติมท้าย `NOTICED` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save refused after the screen moved on says nothing over the new form* · ที่มา `docs/acceptance/27-course-learning-outcomes.md:468` |
| `criteriaclosewins` | เกณฑ์การบรรลุผล — เติมท้าย `MINE` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that lands after another card's แก้ไข leaves that form open* · ที่มา `docs/acceptance/29-achievement-criteria.md:323` |
| `criteriarefusalwins` | `criteria` — เติมท้าย `NOTICED` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save refused after the screen moved on says nothing over the new form* · ที่มา `docs/acceptance/29-achievement-criteria.md:324` |
| `behaviorsclosewins` | พฤติกรรมบ่งชี้ — เติมท้าย `MINE` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that lands after another card's แก้ไข leaves that form open* · ที่มา `docs/acceptance/28-measurable-behaviors.md:323` |
| `behaviorsrefusalwins` | `behaviors` — เติมท้าย `NOTICED` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save refused after the screen moved on says nothing over the new form* · ที่มา `docs/acceptance/28-measurable-behaviors.md:324` |
| `planclosewins` | แผนการสอน — เติมท้าย `MINE` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that lands after another card's แก้ไข leaves that form open* · ที่มา `docs/acceptance/31-teaching-plan.md:330` |
| `planrefusalwins` | `plan` — เติมท้าย `NOTICED` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save refused after the screen moved on says nothing over the new form* · ที่มา `docs/acceptance/31-teaching-plan.md:331` |
| `activitiesclosewins` | กิจกรรมการเรียนรู้ — เติมท้าย `MINE` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that lands after another card's แก้ไข leaves that form open* · ที่มา `docs/acceptance/33-activity-editor.md:331` |
| `activitiesrefusalwins` | `activities` — เติมท้าย `NOTICED` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save refused after the screen moved on says nothing over the new form* · ที่มา `docs/acceptance/33-activity-editor.md:332` |
| `evidenceclosewins` | หลักฐานการประเมิน - จอเดียวที่ ยกเลิก ถูกปิดอยู่แล้ว ทางเข้าจึงมีแต่ดินสอของอีกแฟ้ม — เติมท้าย `MINE` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that lands after another file's pencil leaves that form open* · ที่มา `docs/acceptance/35-assessment-evidence.md:309` |
| `evidencerefusalwins` | `evidence` — เติมท้าย `NOTICED` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save refused after the screen moved on says nothing over the new form* · ที่มา `docs/acceptance/35-assessment-evidence.md:310` |
| `improvementclosewins` | แผนพัฒนาต่อเนื่อง — เติมท้าย `MINE` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that lands after another section's เขียน leaves that form open* · ที่มา `docs/acceptance/41-continuous-improvement-plan.md:377` |
| `improvementrefusalwins` | `improvement` — เติมท้าย `NOTICED` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save refused after the screen moved on says nothing over the new form* · ที่มา `docs/acceptance/41-continuous-improvement-plan.md:379` |
| `studentsclosewins` | ข้อมูลนักศึกษากลาง: ฟอร์มเดียว ไม่มี แก้ไข ทางเข้าคือ ยกเลิก แล้ว เพิ่มนักศึกษา อีกครั้ง — เติมท้าย `CLOSED_ADDING` ด้วย `_ANY` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that lands after the form was opened again leaves what was typed where it was* · ที่มา `docs/acceptance/17-students.md:360` |
| `studentsrefusalwins` | `students` — เติมท้าย `REPORTED` ด้วย `_ANY` · **เล็งใหม่ #324 (29 พ.ย. 2569)** ไปที่ `USERS_REPORTED` เพราะ `catch` เรียก `refuse` แล้ว — ความผิดเดิม กวาดซ้ำใน #324 | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save refused after the screen moved on says nothing over the new form* · ที่มา `docs/acceptance/17-students.md:361` |
| `improvementpickerkeepsshowing` | แผนพัฒนาต่อเนื่อง: ตัวเลือกผลการเรียนรู้ปิดฟอร์มโดยไม่ได้เป็นตัวควบคุมของฟอร์ม ถ้ามันไม่เขียน ref ประโยคของหัวข้อที่เพิ่งเขียนไป จะมาขึ้นใต้ผลการเรียนรู้ที่ไม่มีใครเขียนถึงเลย `closewins` วัดแถวนี้ไม่ได้ เพราะตอนนั้น `showing.current` เป็น `null` อยู่แล้ว · `showing.current = {} setCloId(event.target.value)` → `setCloId(event.target.value)` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that lands after the outcome picker moved says nothing about the one now shown* · ที่มา `docs/acceptance/41-continuous-improvement-plan.md:378` |
| `departmentscancelclears` | ยกเลิก writes `null` again: a save nothing overtook goes quiet, which is what the code said before the advisor answered the question #146 parked. · `setNotice(null) setEditing(null) }}` → `showing.current = null setNotice(null) setEditing(null) }}` · **เล็งใหม่ #319 (27 พ.ย. 2569)** ยกเลิกไม่มี `setNotice(null)` แล้ว ยึด `setEditing(null) }} />` แทน — ความผิดเดิม ยังไม่กวาดซ้ำ รอ #336 | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that nothing took the place of says what it did* · *a refusal that nothing took the place of is still said* · ที่มา `docs/acceptance/14-departments.md:487` `docs/acceptance/14-departments.md:488` |
| `programscancelclears` | `programs` — `setNotice(null) setEditing(null) }}` → `showing.current = null setNotice(null) setEditing(null) }}` · **เล็งใหม่ #320 (27 พ.ย. 2569)** ยึด `setEditing(null) }} />` — ความผิดเดิม ยังไม่กวาดซ้ำ รอ #336 | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that nothing took the place of says what it did* · ที่มา `docs/acceptance/15-programs.md:546` |
| `subjectscancelclears` | `subjects` — `setNotice(null) setEditing(null) }}` → `showing.current = null setNotice(null) setEditing(null) }}` · **เล็งใหม่ #321 (28 พ.ย. 2569)** ยึด `setEditing(null) }} />` — ความผิดเดิม กวาดซ้ำใน #321 ได้ 1 | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that nothing took the place of says what it did* · ที่มา `docs/acceptance/16-subjects.md:439` |
| `userscancelclears` | `users` — `setNotice(null) setEditing(null) }}` → `showing.current = null setNotice(null) setEditing(null) }}` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that nothing took the place of says what it did* · ที่มา `docs/acceptance/11-user-accounts.md:1240` |
| `studentscancelclears` | `students` — `setNotice(null) setAdding(false) }}` → `showing.current = null setNotice(null) setAdding(false) }}` · **เล็งใหม่ #324 (29 พ.ย. 2569)** ยึด `setAdding(false) }} />` — ความผิดเดิม กวาดซ้ำใน #324 | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that nothing took the place of says what it did* · ที่มา `docs/acceptance/17-students.md:362` |
| `offeringscancelclears` | `offerings` — `setNotice(null) setOpening(false) }}` → `showing.current = null setNotice(null) setOpening(false) }}` · **เล็งใหม่ #325 (30 พ.ย. 2569)** ยึด `setOpening(false) }} />` — ความผิดเดิม กวาดซ้ำใน #325 | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that nothing took the place of says what it did* · ที่มา `docs/acceptance/23-offerings.md:615` |
| `closcancelclears` | `clos` — `setEditing(null) }}` → `showing.current = null setEditing(null) }}` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that nothing took the place of says what it did* · *a refusal that nothing took the place of is still said* · ที่มา `docs/acceptance/27-course-learning-outcomes.md:469` `docs/acceptance/27-course-learning-outcomes.md:470` |
| `criteriacancelclears` | `criteria` — `setEditing(null) }}` → `showing.current = null setEditing(null) }}` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that nothing took the place of says what it did* · ที่มา `docs/acceptance/29-achievement-criteria.md:325` |
| `behaviorscancelclears` | `behaviors` — `setEditing(null) }}` → `showing.current = null setEditing(null) }}` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that nothing took the place of says what it did* · ที่มา `docs/acceptance/28-measurable-behaviors.md:325` |
| `plancancelclears` | `plan` — `setEditing(null) }}` → `showing.current = null setEditing(null) }}` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that nothing took the place of says what it did* · ที่มา `docs/acceptance/31-teaching-plan.md:332` |
| `activitiescancelclears` | `activities` — `setEditing(null) }}` → `showing.current = null setEditing(null) }}` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that nothing took the place of says what it did* · ที่มา `docs/acceptance/33-activity-editor.md:333` |
| `improvementcancelclears` | `improvement` — `setEditing(null) }}` → `showing.current = null setEditing(null) }}` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that nothing took the place of says what it did* · *a refusal that nothing took the place of is still said* · ที่มา `docs/acceptance/41-continuous-improvement-plan.md:380` `docs/acceptance/41-continuous-improvement-plan.md:381` |
| `departmentsshowingatthelanding` | The ref written where the read lands, as it was until ยกเลิก stopped writing it: the window between pressing แก้ไข and the form it opens. · บล็อกที่ถูกแทน ท้ายของมัน `if (asked.current === ask) setEditing(current)` → `}` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that lands while the next row is being read says nothing* · ที่มา `docs/acceptance/14-departments.md:489` |
| `programsshowingatthelanding` | `programs` — บล็อกที่ถูกแทน ท้ายของมัน `if (asked.current === ask) setEditing(current)` → `}` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that lands while the next row is being read says nothing* · ที่มา `docs/acceptance/15-programs.md:547` |
| `subjectsshowingatthelanding` | `subjects` — บล็อกที่ถูกแทน ท้ายของมัน `if (asked.current === ask) setEditing(current)` → `}` | แถวที่ใบรับงานบอกว่ามันค้ำไว้ *a save that lands while the next row is being read says nothing* · ที่มา `docs/acceptance/16-subjects.md:440` |

## กวาดซ้ำใน #336 (27–28 พ.ย. 2569)

ทีละตัวด้วยสคริปต์กวาดของรอบนั้น ทุกตัวผ่านด่าน *ต้นไม้เปลี่ยนหลังใส่* (#268) และ `restore` ก่อนตัวถัดไป · baseline คือชุดเต็มที่ `3d4b95e` · ตัวที่ตารางของแฟ้มนี้ทำนายไว้ ตายที่ข้อยืนยันที่ทำนาย เว้นที่เขียนกำกับ

| ชื่อ | spec | ผล | ตายที่ |
|---|---|---|---|
| `departmentsrefusalwins` | `146a` | 1 ล้ม 47 ผ่าน | `146a` *a save refused after the screen moved on says nothing over the new for* บรรทัด 377 |
| `departmentscancelclears` | `146a` | 2 ล้ม 46 ผ่าน | `146a` *a save that nothing took the place of says what it did* บรรทัด 404 · `146a` *a refusal that nothing took the place of is still said* บรรทัด 420 |
| `departmentssavesaysanyway` | `146a` | 2 ล้ม 46 ผ่าน | `146a` *a save that lands after แก้ไข leaves the form it found open* บรรทัด 325 · `146a` *a save that lands after เพิ่ม leaves what was typed where it was* บรรทัด 355 · รอบแรกของ #336 ได้ **2** (แถวที่สาม *…while the next row is being read* อ่านแบนเนอร์ขณะฟอร์มเปิด ซึ่งอยู่หลังผ้าคลุม จึงผ่านได้ทุกกรณี) · แถวนั้นต่อท้ายให้อ่านอีกครั้งหลังปิดฟอร์ม แล้วกวาดซ้ำได้ **3** เท่าบันทึกเดิม |
| `programsrefusalwins` | `146a` | 1 ล้ม 47 ผ่าน | `146a` *a save refused after the screen moved on says nothing over the new for* บรรทัด 377 |
| `programscancelclears` | `146a` | 1 ล้ม 47 ผ่าน | `146a` *a save that nothing took the place of says what it did* บรรทัด 404 |
| `programssavesaysanyway` | `146a` | 3 ล้ม 45 ผ่าน | `146a` *a save that lands after แก้ไข leaves the form it found open* บรรทัด 325 · `146a` *a save that lands after เพิ่ม leaves what was typed where it was* บรรทัด 355 · `146a` *a save that lands while the next row is being read says nothing* บรรทัด 463 · เหมือนตัวข้างบน — 2 ก่อนต่อท้ายแถวที่สาม 3 หลัง |

### จอรายวิชาใน `146a` (#321 · 28 พ.ย. 2569)

`Subjects.js` เป็นหน้าต่างลอยตั้งแต่ #321 จึงได้ `dialog: true` เหมือนสองจอของ #319 และ #320 · กวาดด้วย `-g Subjects.js` ทีละตัว
ผ่านด่านเดียวกัน · baseline ห้าแถวของจอนี้ผ่านสะอาดวันเดียวกัน · คำทำนายเขียนในแฟ้ม `321` ก่อนกวาด และตรงทั้งสามตัว:

| ชื่อ | ผล | ตายที่ |
|---|---|---|
| `subjectsrefusalwins` | 1 ล้ม 4 ผ่าน | *a save refused after the screen moved on…* บรรทัด 386 — `'the overtaken refusal'` |
| `subjectscancelclears` | 1 ล้ม 4 ผ่าน | *a save that nothing took the place of…* บรรทัด 413 |
| `subjectssavesaysanyway` | 3 ล้ม 2 ผ่าน | *…after แก้ไข…* บรรทัด 334 · *…after เพิ่ม…* บรรทัด 364 · *…while the next row is being read…* บรรทัด 472 — ทั้งสามที่ข้อยืนยัน *with the form put away* ที่ธงเปิดให้ · เท่าบันทึกเดิม (*ล้ม 3*) |

### จอผู้ใช้งานใน `146a` (28 พ.ย. 2569)

`Users.js` เป็นหน้าต่างลอยมาตั้งแต่ #304 จึงได้ `dialog: true` ใน #336 เหมือนสองจอของ #319 และ #320 · สามแถวของจอนี้ผ่านสะอาด
และกวาดสามตัวของจอนี้ด้วย `-g ผู้ใช้งาน` · **ตารางนี้เป็นบันทึกย้อนหลัง** เขียนหลังการกวาด อ่านจากผลของรันใน #336 (สคริปต์กวาด
ในหน้าต่างทำงานของรอบนั้น ไม่ได้เก็บในคลัง) ไม่ใช่คำทำนาย (#259):

| ชื่อ | ผล | ตายที่ |
|---|---|---|
| `usersclosewins` | 1 ล้ม 2 ผ่าน | *a save that lands after เพิ่ม…* บรรทัด 349 (ฟอร์มถูกปิด) |
| `usersrefusalwins` | 1 ล้ม 2 ผ่าน | *a save refused after the screen moved on…* บรรทัด 381 — บรรทัดเดิม ไม่ใช่บรรทัดที่ต่อท้าย เพราะคำปฏิเสธลงในหน้าต่างที่ยังเปิดอยู่ |
| `userscancelclears` | 1 ล้ม 2 ผ่าน | *a save that nothing took the place of…* บรรทัด 408 |

ไม่มีมัตแตนต์ของจอนี้ที่ตายที่บรรทัดที่ต่อท้าย (*…with the form put away*) — ไฟล์นี้ไม่มีตัว `userssavesaysanyway` ·
บรรทัดเหล่านั้นจึงเป็นตาข่ายบนจอนี้ ไม่ใช่ข้ออ้างที่พิสูจน์แล้ว

**รีวิวของ 28 พ.ย. 2569 ชี้ช่องนั้น จึงเขียน `userssavesaysanyway`** — ลืม clause `showing.current === sent` ของ guard ของประโยค
ใน `save` ของ `Users.js` เหมือนสองตัวของภาควิชาและหลักสูตร · คำทำนาย (เขียนก่อนรัน):

| มัตแตนต์ | แถวที่ควรตาย | ตายที่ | แถวที่ควรรอด |
|---|---|---|---|
| `userssavesaysanyway` | `146a` ข้อมูลผู้ใช้งาน *a save that lands after เพิ่ม leaves what was typed where it was* | `"the first save's banner with the form put away"` — การบันทึกที่ถูกแซงฝากประโยคไว้ `load` พูดมันขณะฟอร์มเพิ่มเปิด แบนเนอร์ไม่ถูกวาด แล้วโผล่เมื่อปิดฟอร์ม | *a save refused after the screen moved on…*: ถูกปฏิเสธจึงไม่ฝากอะไร · *a save that nothing took the place of…*: ไม่มีอะไรแซง clause จึงจริงอยู่แล้ว |

แถว *refused* และ *nothing took the place of* ไม่มีมัตแตนต์ใดของจอนี้ฆ่าที่บรรทัดที่ต่อท้าย บรรทัดนั้นของสองแถวนี้จึงยังเป็นตาข่าย

กวาดแล้ว 28 พ.ย. 2569 หลัง commit คำทำนาย (`db406e9`) ด้วย `-g ผู้ใช้งาน`: **1 ล้ม 2 ผ่าน** — *a save that lands after เพิ่ม…* บรรทัด 359 `"the first save's banner with the form put away"` ตรงคำทำนาย
"""
from harness import main

FILES = {
    'departments': 'frontend/src/pages/Departments.js',
    'programs': 'frontend/src/pages/Programs.js',
    'subjects': 'frontend/src/pages/Subjects.js',
    'users': 'frontend/src/pages/Users.js',
    'offerings': 'frontend/src/pages/Offerings.js',
    'clos': 'frontend/src/pages/CourseOutcomes.js',
    'criteria': 'frontend/src/pages/AchievementCriteria.js',
    'behaviors': 'frontend/src/pages/MeasurableBehaviors.js',
    'plan': 'frontend/src/pages/TeachingPlan.js',
    'activities': 'frontend/src/pages/LearningActivities.js',
    'evidence': 'frontend/src/pages/ActivityEvidence.js',
    'improvement': 'frontend/src/pages/ContinuousImprovement.js',
    'students': 'frontend/src/pages/Students.js',
}

# จอรายการ: การปิดกับประโยคอยู่ในก้อนเดียว ก่อนการโหลดใหม่
#
# บรรทัดที่สองอยู่ในสมอเพราะ #202 (11 ต.ค. 2569) - `confirmRemoval` ของจอเดียวกันถาม
# คำถามเดียวกันที่ย่อหน้าเท่ากัน สมอบรรทัดเดียวจึงเจอสองที่ และสิ่งที่แยกมันออกคือ
# สิ่งที่อยู่ในก้อน: `save` ปิดฟอร์ม การลบไม่มีฟอร์มจะปิด
CLOSED = '      if (showing.current === sent) setEditing(null)\n'
CLOSED_ANY = '      if (showing.current !== null) setEditing(null)\n'

# ข้อมูลนักศึกษากลาง ถือ `adding` ใบเดียว ไม่ใช่ฟอร์มต่อแถว
CLOSED_ADDING = '      if (showing.current === sent) setAdding(false)\n'
CLOSED_ADDING_ANY = '      if (showing.current !== null) setAdding(false)\n'

# คำปฏิเสธของจอที่ส่งผ่าน `report`
REPORTED = '      if (showing.current === sent) report(error)\n'
REPORTED_ANY = '      if (showing.current !== null) report(error)\n'
# #307 (25 พ.ย. 2569) เล็งใหม่: `catch` ของ `save` เรียก `refuse` แทน `report` — ความผิดคงเดิม เปลี่ยนแค่ชื่อที่เรียก
USERS_REPORTED = '      if (showing.current === sent) refuse(error)\n'
USERS_REPORTED_ANY = '      if (showing.current !== null) refuse(error)\n'

# จอที่พูดหลังการโหลดใหม่: คำตอบถูกถือข้าม await ไว้ใน `mine`
MINE = '      const mine = showing.current === sent\n'
MINE_ANY = '      const mine = showing.current !== null\n'

# คำปฏิเสธของจอเดียวกันนั้น ซึ่งเขียนประโยคเองแทนที่จะเรียก `report`
NOTICED = '      if (showing.current === sent && !error.expired)\n'
NOTICED_ANY = '      if (showing.current !== null && !error.expired)\n'

# ประโยคของการบันทึก ซึ่งแยกออกมาจาก `CLOSED` ตอน #203 (12 ต.ค. 2569)
#
# ก่อนนั้นการปิดฟอร์มกับการพูดประโยคอยู่ใน guard ก้อนเดียวกัน `*closewins` จึงฆ่าสามแถวบนสามจอ
# ที่มีแถว *a save that lands while the next row is being read says nothing* (#139) — แถวนั้นอ่าน
# แต่ว่าประโยคไม่ขึ้น #203 ให้ประโยคมี guard ของตัวเอง `*closewins` จึงเหลือสองแถว และแถวที่สาม
# ไม่มีมัตแตนต์ค้ำอีก ซึ่งการกวาดซ้ำเป็นตัวบอก ไม่ใช่การตรวจสมอ (#107 #68) สามตัวข้างล่างคือแถวนั้น
# รูปของมันเป็นรูปเดียวกับ `enrolment*saysanyway` ของ `202`: ลืม clause ที่สอง ไม่ใช่ถอดเงื่อนไขทิ้ง
SAID = ('\n      const drawing = onScreen.current\n      const reloaded = await drawing(() => onScreen.current === drawing)\n'
        '      if (reloaded && showing.current === sent) setNotice(said)\n')
SAID_ANY = ('\n      const drawing = onScreen.current\n      const reloaded = await drawing(() => onScreen.current === drawing)\n'
            '      if (reloaded) setNotice(said)\n')

MUTANTS = {
    # ภาควิชา: ฟอร์มที่เปิดทีหลังถูกปิดโดยคำตอบของการบันทึกครั้งก่อน
    'departmentsclosewins': ('departments', CLOSED, CLOSED_ANY),
    # ภาควิชา: คำปฏิเสธของการบันทึกที่ถูกแซง มาขึ้นเหนือฟอร์มใหม่
    # #319 (27 พ.ย. 2569) เล็งใหม่: ฟอร์มเป็นหน้าต่างลอย และ `catch` ของ `save` เรียก `refuse`
    # แทน `report` อย่างจอผู้ใช้งานหลัง #307 — ความผิดคงเดิม เปลี่ยนแค่ชื่อที่เรียก
    'departmentsrefusalwins': ('departments', USERS_REPORTED, USERS_REPORTED_ANY),
    # ภาควิชา: ประโยคของการบันทึกขึ้นทับฟอร์มที่แถวถัดไปกำลังถูกอ่านเพื่อเปิด
    'departmentssavesaysanyway': ('departments',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => onScreen.current === drawing)\n',
        '      waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => onScreen.current === drawing)\n'),
    # หลักสูตร
    'programsclosewins': ('programs', CLOSED, CLOSED_ANY),
    # #320 (27 พ.ย. 2569) เล็งใหม่: ฟอร์มเป็นหน้าต่างลอย `catch` เรียก `refuse` (รูปของ #319)
    'programsrefusalwins': ('programs', USERS_REPORTED, USERS_REPORTED_ANY),
    'programssavesaysanyway': ('programs',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => onScreen.current === drawing)\n',
        '      waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => onScreen.current === drawing)\n'),
    # รายวิชา
    'subjectsclosewins': ('subjects', CLOSED, CLOSED_ANY),
    'subjectsrefusalwins': ('subjects', USERS_REPORTED, USERS_REPORTED_ANY),
    'subjectssavesaysanyway': ('subjects',
        '      if (showing.current === sent) {\n'
        '        waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => onScreen.current === drawing)\n',
        '      waiting.current = { of: readOf(onPage.current, q), said }\n'
        '      const drawing = onScreen.current\n'
        '      await drawing(() => onScreen.current === drawing)\n'),
    # ผู้ใช้งาน
    'usersclosewins': ('users', CLOSED, CLOSED_ANY),
    'usersrefusalwins': ('users', USERS_REPORTED, USERS_REPORTED_ANY),
    # #336 (28 พ.ย. 2569) จากรีวิว: ลืม clause ที่สองของ guard ของประโยค
    'userssavesaysanyway': ('users',
        '      // hands to, so the hand-on above needs nothing here.\n'
        '      if (showing.current === sent) waiting.current = { of: readOf(page, filters), said }\n',
        '      // hands to, so the hand-on above needs nothing here.\n'
        '      waiting.current = { of: readOf(page, filters), said }\n'),
    # การเปิดรายวิชา: ฟอร์มที่เปิดขึ้นใหม่ถูกปิด และแผงของรายวิชาที่เพิ่งสร้างแย่งหน้าจอไป
    'offeringsclosewins': ('offerings', MINE, MINE_ANY),
    # #325 (30 พ.ย. 2569) เล็งใหม่ อย่าง `departmentsrefusalwins` ของ #319: `catch` เรียก `refuse`
    'offeringsrefusalwins': ('offerings', USERS_REPORTED, USERS_REPORTED_ANY),
    # ผลการเรียนรู้รายวิชา: ดินสอของการ์ดอื่นเปิดฟอร์มที่สอง แล้วคำตอบเก่าปิดมัน
    'closclosewins': ('clos', MINE, MINE_ANY),
    'closrefusalwins': ('clos', NOTICED, NOTICED_ANY),
    # เกณฑ์การบรรลุผล
    'criteriaclosewins': ('criteria', MINE, MINE_ANY),
    'criteriarefusalwins': ('criteria', NOTICED, NOTICED_ANY),
    # พฤติกรรมบ่งชี้
    'behaviorsclosewins': ('behaviors', MINE, MINE_ANY),
    'behaviorsrefusalwins': ('behaviors', NOTICED, NOTICED_ANY),
    # แผนการสอน
    'planclosewins': ('plan', MINE, MINE_ANY),
    'planrefusalwins': ('plan', NOTICED, NOTICED_ANY),
    # กิจกรรมการเรียนรู้
    'activitiesclosewins': ('activities', MINE, MINE_ANY),
    'activitiesrefusalwins': ('activities', NOTICED, NOTICED_ANY),
    # หลักฐานการประเมิน - จอเดียวที่ ยกเลิก ถูกปิดอยู่แล้ว ทางเข้าจึงมีแต่ดินสอของอีกแฟ้ม
    'evidenceclosewins': ('evidence', MINE, MINE_ANY),
    'evidencerefusalwins': ('evidence', NOTICED, NOTICED_ANY),
    # แผนพัฒนาต่อเนื่อง
    'improvementclosewins': ('improvement', MINE, MINE_ANY),
    'improvementrefusalwins': ('improvement', NOTICED, NOTICED_ANY),
    # ข้อมูลนักศึกษากลาง: ฟอร์มเดียว ไม่มี แก้ไข ทางเข้าคือ ยกเลิก แล้ว เพิ่มนักศึกษา อีกครั้ง
    # รูปร่างเหมือนจอรายการทุกอย่าง เพราะประโยคอยู่ก่อนการกลับไปหน้าแรก
    'studentsclosewins': ('students', CLOSED_ADDING, CLOSED_ADDING_ANY),
    # #324 (29 พ.ย. 2569) เล็งใหม่ อย่าง `departmentsrefusalwins` ของ #319: `catch` เรียก `refuse`
    'studentsrefusalwins': ('students', USERS_REPORTED, USERS_REPORTED_ANY),
    # แผนพัฒนาต่อเนื่อง: ตัวเลือกผลการเรียนรู้ปิดฟอร์มโดยไม่ได้เป็นตัวควบคุมของฟอร์ม ถ้ามันไม่เขียน
    # ref ประโยคของหัวข้อที่เพิ่งเขียนไป จะมาขึ้นใต้ผลการเรียนรู้ที่ไม่มีใครเขียนถึงเลย
    # `closewins` วัดแถวนี้ไม่ได้ เพราะตอนนั้น `showing.current` เป็น `null` อยู่แล้ว
    'improvementpickerkeepsshowing': ('improvement',
        '                    showing.current = {}\n'
        '                    setCloId(event.target.value)\n',
        '                    setCloId(event.target.value)\n'),

    # ยกเลิก writes `null` again: a save nothing overtook goes quiet, which
    # is what the code said before the advisor answered the question #146
    # parked. หลักฐานการประเมิน is not here - its ยกเลิก is disabled while a
    # write is out, so nothing can be pressed to reach the row.
    # **Dated 31 ตุลาคม 2569 (#253).** The flag is off that button, so the
    # row is reachable there now and the mutant exists, as
    # `253:evidencecancelmoves` in that ticket's own file - a different name
    # in a different file, so the catalogue sees two mutants and not one
    # cited twice (#185). This comment stays as the record of why this file
    # holds twelve and not thirteen (#54).
    # #319 (27 พ.ย. 2569) เล็งใหม่: ยกเลิกเลิกล้างแบนเนอร์ (คำตอบ #307 ของจอผู้ใช้งาน) จึงไม่มี
    # `setNotice(null)` ให้ยึด - ความผิดคงเดิม คือยกเลิกเขียน `null` อีกครั้ง ยึดท้าย `onCancel`
    # ของฟอร์มด้วย `/>` ซึ่ง `onCancel` บรรทัดเดียวของ `FormDialog` ไม่มี
    'departmentscancelclears': ('departments',
        '            setEditing(null)\n'
        '          }}\n'
        '        />\n',
        '            showing.current = null\n'
        '            setEditing(null)\n'
        '          }}\n'
        '        />\n'),
    # #320 (27 พ.ย. 2569) เล็งใหม่ อย่าง `departmentscancelclears` ของ #319
    'programscancelclears': ('programs',
        '            setEditing(null)\n'
        '          }}\n'
        '        />\n',
        '            showing.current = null\n'
        '            setEditing(null)\n'
        '          }}\n'
        '        />\n'),
    # #321 (28 พ.ย. 2569) เล็งใหม่ อย่าง `departmentscancelclears` ของ #319
    'subjectscancelclears': ('subjects',
        '            setEditing(null)\n'
        '          }}\n'
        '        />\n',
        '            showing.current = null\n'
        '            setEditing(null)\n'
        '          }}\n'
        '        />\n'),
    # Re-aimed by #304 (24 November 2569): the add moved into AddUserDialog's
    # onCancel, two levels shallower; the mistake is the same line.
    # #307 (25 พ.ย. 2569) เล็งใหม่: `ยกเลิก` ไม่ล้างประกาศของหน้าแล้ว จึงยึดกับ `busy` ที่ตามมาแทน
    'userscancelclears': ('users',
        '            setEditing(null)\n'
        '          }}\n'
        '          busy={busy}\n',
        '            showing.current = null\n'
        '            setEditing(null)\n'
        '          }}\n'
        '          busy={busy}\n'),
    # #324 (29 พ.ย. 2569) เล็งใหม่ อย่าง `departmentscancelclears` ของ #319: ยกเลิกไม่มี
    # `setNotice(null)` แล้ว ความผิดคงเดิม คือยกเลิกเขียน `null` อีกครั้ง ยึดท้าย `onCancel` ด้วย `/>`
    'studentscancelclears': ('students',
        '            setAdding(false)\n'
        '          }}\n'
        '        />\n',
        '            showing.current = null\n'
        '            setAdding(false)\n'
        '          }}\n'
        '        />\n'),
    # #325 (30 พ.ย. 2569) เล็งใหม่ อย่าง `studentscancelclears` ของ #324: ยกเลิกไม่มี
    # `setNotice(null)` แล้ว ความผิดคงเดิม คือยกเลิกเขียน `null` อีกครั้ง ยึดท้าย `onCancel` ด้วย `/>`
    'offeringscancelclears': ('offerings',
        '            setOpening(false)\n'
        '          }}\n'
        '        />\n',
        '            showing.current = null\n'
        '            setOpening(false)\n'
        '          }}\n'
        '        />\n'),
    'closcancelclears': ('clos',
        '                setEditing(null)\n'
        '              }}\n',
        '                showing.current = null\n'
        '                setEditing(null)\n'
        '              }}\n'),
    'criteriacancelclears': ('criteria',
        '                setEditing(null)\n'
        '              }}\n',
        '                showing.current = null\n'
        '                setEditing(null)\n'
        '              }}\n'),
    'behaviorscancelclears': ('behaviors',
        '                setEditing(null)\n'
        '              }}\n',
        '                showing.current = null\n'
        '                setEditing(null)\n'
        '              }}\n'),
    'plancancelclears': ('plan',
        '                setEditing(null)\n'
        '              }}\n',
        '                showing.current = null\n'
        '                setEditing(null)\n'
        '              }}\n'),
    'activitiescancelclears': ('activities',
        '                setEditing(null)\n'
        '              }}\n',
        '                showing.current = null\n'
        '                setEditing(null)\n'
        '              }}\n'),
    'improvementcancelclears': ('improvement',
        '                        setEditing(null)\n'
        '                      }}\n',
        '                        showing.current = null\n'
        '                        setEditing(null)\n'
        '                      }}\n'),
    # The ref written where the read lands, as it was until ยกเลิก stopped
    # writing it: the window between pressing แก้ไข and the form it opens.
    'departmentsshowingatthelanding': ('departments',
        '    showing.current = ask\n'
        '    setNotice(null)\n'
        '    setReading(true)\n'
        '    try {\n'
        '      const { department: current } = await getDepartment(department.department_id)\n'
        '      if (asked.current === ask) setEditing(current)\n',
        '    setNotice(null)\n'
        '    setReading(true)\n'
        '    try {\n'
        '      const { department: current } = await getDepartment(department.department_id)\n'
        '      if (asked.current === ask) {\n'
        '        showing.current = ask\n'
        '        setEditing(current)\n'
        '      }\n'),
    'programsshowingatthelanding': ('programs',
        '    showing.current = ask\n'
        '    setNotice(null)\n'
        '    setReading(true)\n'
        '    try {\n'
        '      const { program: current } = await getProgram(program.program_id)\n'
        '      if (asked.current === ask) setEditing(current)\n',
        '    setNotice(null)\n'
        '    setReading(true)\n'
        '    try {\n'
        '      const { program: current } = await getProgram(program.program_id)\n'
        '      if (asked.current === ask) {\n'
        '        showing.current = ask\n'
        '        setEditing(current)\n'
        '      }\n'),
    'subjectsshowingatthelanding': ('subjects',
        '    showing.current = ask\n'
        '    setNotice(null)\n'
        '    setReading(true)\n'
        '    try {\n'
        '      const { subject: current } = await getSubject(subject.subject_id)\n'
        '      if (asked.current === ask) setEditing(current)\n',
        '    setNotice(null)\n'
        '    setReading(true)\n'
        '    try {\n'
        '      const { subject: current } = await getSubject(subject.subject_id)\n'
        '      if (asked.current === ask) {\n'
        '        showing.current = ask\n'
        '        setEditing(current)\n'
        '      }\n'),
}

main(FILES, MUTANTS)
