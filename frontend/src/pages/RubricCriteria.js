import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import ConfirmDialog from '../components/ConfirmDialog'
import FormDialog from '../components/FormDialog'
import { BackArrow, BACK_BUTTON } from '../components/BackButton'
import Notice from '../components/Notice'
import PageHeader from '../components/PageHeader'
import RowAction, { RowActions } from '../components/RowAction'
import CriterionForm, { BANDS } from '../components/rubrics/CriterionForm'
import {
  createCriterion,
  deleteCriterion,
  getCriterion,
  listCriteria,
  updateCriterion,
} from '../api/rubricCriteria'
import { FaBook } from 'react-icons/fa'
import ContentTitle, { CARD } from '../components/ContentTitle'
import { TABLE_HEAD } from '../lib/tableHead'

/** The delivered screen's title icon (#309). */
const TITLE_ICON = FaBook

/**
 * เกณฑ์การให้คะแนนของ Rubric — ticket #22.
 *
 * What one Rubric scores on: the criteria, their weights, and what work looks
 * like at each of the four bands. #21 keeps the list of rubrics and opens the
 * door here; this screen is what is behind that door.
 *
 * Four things about it are decisions rather than habit.
 *
 * *The rubric is the address, and this screen never asks which one.* ADR-0004's
 * shape one tier down: `/main/rubrics/:rubricId/criteria`. There is no picker,
 * no หลักสูตร dropdown and no filter, because there is nothing to choose — a
 * criterion belongs to exactly one rubric and the rubric belongs to exactly one
 * curriculum. The server reads that rubric to decide whether to answer at all
 * and hands it back with the list, which is what the heading names.
 *
 * *A rubric this account may not open reads as a refusal, not as an empty
 * table.* The list answers 404 for the rubric that was never made and for the
 * one in another curriculum alike, and this screen shows the server's sentence.
 * An empty table would say "this rubric has no criteria", which is a different
 * and false statement — and is what a person typing another curriculum's id
 * into the address bar must not be told.
 *
 * *The four bands are four columns, wide.* A criterion's descriptions are
 * sentences and the marker reads across them; putting them behind a click would
 * make the one thing this screen exists to show the one thing it does not.
 * The table scrolls sideways rather than wrapping them into unreadable
 * columns.
 *
 * *There is no paging.* A rubric is a page of guidance somebody reads while
 * marking; a scoring guide split across pages is worse than a long one. The
 * count is stated instead, so that a rubric with nothing in it says so.
 */

export default function RubricCriteria() {
  const { rubricId } = useParams()
  const [data, setData] = useState({ rubric: null, criteria: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [refusal, setRefusal] = useState(null)
  const [notice, setNotice] = useState(null)
  const [editing, setEditing] = useState(null)
  /**
   * The save's own refusal, drawn inside the form's dialog - #327, in #319's
   * shape (`Departments.js` carries the reasons). Every other sentence that
   * lands while the dialog is open goes to `notice`, which is not drawn until
   * it closes. Cleared by the effect beside `formShown` when the dialog goes.
   */
  const [refused, setRefused] = useState(null)
  const [removing, setRemoving] = useState(null)
  /**
   * A write holds `writing` and a read holds `reading`, and a read puts down
   * only its own - #142. `Departments.js` carries the reasons.
   */
  const [writing, setWriting] = useState(false)
  const [reading, setReading] = useState(false)
  const busy = writing || reading
  /**
   * Which opening of the form has its own save out - the owner's answer of
   * 28 November 2569 (#336): Escape is inert only while *this* dialog's save
   * is out. Holds the `showing` opening the save was sent from, so it is a
   * key and not a flag (#185, #249). `Departments.js` carries the reasons.
   */
  const [savingOf, setSavingOf] = useState(null)

  const report = useCallback(error => {
    // A 401 already raises the shell's dialog; saying it again here would put a
    // banner behind that dialog.
    if (!error.expired) setNotice({ error: true, message: error.message })
  }, [])

  // #133 - what is drawn is the answer to the request the screen still wants.
  // `rubricId` comes from the route and the way to another rubric is the list
  // above, which unmounts this screen - but the history list behind the back
  // button travels however many entries away an entry is in one move, so a
  // reader who opens one Rubric's criteria, goes up, and opens another's can
  // come back to the first without passing through the list, and this flag is
  // what stops the answer left behind from landing on top (#141). Measured
  // rather than reasoned about:
  // `e2e/tests/141a-superseded-answer-across-a-history-jump.spec.js` holds the
  // row and `141:rubriccriteriastalewins` the mutant that breaks this line.
  const load = useCallback(async isCurrent => {
    setLoading(true)
    try {
      const answer = await listCriteria(rubricId)
      if (isCurrent()) {
        setData(answer)
        setRefusal(null)
      }
      // Whether it drew, for a handler that has a sentence to say - #203. It
      // answers *the read was not refused* and not *the screen is still the one
      // that asked*, which is the caller's own second clause (#202).
      return true
    } catch (error) {
      // The whole screen is about one rubric, so a refusal about that rubric is
      // the state of the screen rather than a banner over a table that would
      // otherwise be there.
      if (error.expired || !isCurrent()) return false
      setRefusal(error.message)
      setData({ rubric: null, criteria: [], total: 0 })
      return false
    } finally {
      if (isCurrent()) setLoading(false)
    }
  }, [rubricId])

  useEffect(() => {
    let current = true
    load(() => current)
    return () => {
      current = false
    }
  }, [load])

  /**
   * #140 - the list a handler reloads is drawn only if it is still the list the
   * screen is on: nothing tears a handler down, so it asks whether `load` is
   * still the one it was sent with. `frontend/src/pages/Students.js` carries the
   * reasons. The history jump described above `load` can change what `load`
   * asks for, but only one taken while a reload after a save or a delete is
   * still out supersedes *this* answer, and no row does that yet (#141, #179),
   * so nothing proves this half and the
   * sheet says ยังไม่ได้ทดสอบ rather than ไม่ต้องมี.
   */
  const onScreen = useRef(load)
  useEffect(() => {
    onScreen.current = load
  }, [load])

  /**
   * Which press of แก้ไข the form was last asked for - #139. แก้ไข makes a new
   * ask, and เพิ่มเกณฑ์ and ลบ say none; a read overtaken by any of them
   * draws neither its form nor its refusal, though the list is still reloaded.
   * `Departments.js` carries the reasons.
   */
  const asked = useRef(null)

  /**
   * The last thing that opened on this screen - #146, arriving here with #202.
   *
   * เพิ่มเกณฑ์ and แก้ไข write it, แก้ไข at the press for #139's reason; ยกเลิก
   * and ลบ do not. What needs it here is `confirmRemoval`: the question
   * `ConfirmDialog` asks trapped no focus until 18 ตุลาคม 2569 (#204, contained by #217
   * that day), so both of those controls answered to Enter from under it while
   * the removal was out, and are an ordinary click after ยกเลิก since. `Plos.js` carries why this
   * screen had no such ref until now, and `Departments.js` the reasons.
   */
  const showing = useRef(null)

  // Whether the form's dialog is up, for `refuse` - #327. This screen never
  // had #246's hold (its save says the sentence after the reload, and the
  // save closes the form first), so this ref has one reader. The dialog's
  // own refusal goes with the dialog (#307's shape).
  const formShown = useRef(false)
  useEffect(() => {
    formShown.current = Boolean(editing)
    if (!editing) setRefused(null)
  }, [editing])

  // The save's refusal, said in the dialog while it is open and on the page
  // once it has gone - a refusal that arrives after ยกเลิก is still owed to
  // the person (#146). #327, `Departments.js`' `refuse`.
  const refuse = error => {
    if (!formShown.current) return report(error)
    if (!error.expired) setRefused({ error: true, message: error.message })
  }

  // Read afresh rather than editing the row the table happens to be holding.
  const openEditor = async criterion => {
    const ask = {}
    asked.current = ask
    showing.current = ask
    setNotice(null)
    setReading(true)
    try {
      const { criterion: current } = await getCriterion(rubricId, criterion.id)
      if (asked.current === ask) setEditing(current)
    } catch (error) {
      if (asked.current === ask) report(error)
      const drawing = onScreen.current
      await drawing(() => onScreen.current === drawing)
    } finally {
      setReading(false)
    }
  }

  /**
   * The same question `confirmRemoval` asks, and since #242 it is asked here
   * too - 28 ตุลาคม 2569. Until this ticket `CriterionForm` gave ยกเลิก
   * `disabled={busy}`, so nothing could take the screen while a save was out
   * and the guard would have been a clause no row could reach (#97, measured
   * 11 October 2569 for #202); the marker that said so stood where the
   * sentence is said below. `Plos.js` carries the reasons and the condition
   * that expired.
   */
  const save = async draft => {
    const sent = showing.current
    setWriting(true)
    setSavingOf(sent)
    try {
      if (editing?.id) await updateCriterion(rubricId, editing.id, draft)
      else await createCriterion(rubricId, draft)
      if (showing.current === sent) setEditing(null)
      const said = { error: false, message: 'บันทึกข้อมูลเรียบร้อยแล้ว' }
      // #203 - the sentence waits for the reload to draw, and #242 - for the
      // screen still being the one that asked. `reloaded` answers *the read
      // was not refused* and never *this form is the one that sent the save*,
      // which is the second clause and not a narrowing of the first (#202).
      // `Departments.js` carries the reasons.
      const drawing = onScreen.current
      const reloaded = await drawing(() => onScreen.current === drawing)
      if (reloaded && showing.current === sent) {
        // #337 (29 November 2569): a refusal that landed while the dialog was
        // up - a removal put away with Escape while its write was out (#204)
        // - was never drawn, and the save's sentence does not write over it.
        setNotice(shown => (shown?.error ? shown : said))
      }
    } catch (error) {
      if (showing.current === sent) refuse(error)
    } finally {
      setWriting(false)
      setSavingOf(of => (of === sent ? null : of))
    }
  }

  // The sentence belongs to the screen that was asked - #202. Only the sentence
  // is asked about: the dialog closes and the list is reloaded whichever way the
  // comparison goes (#131). `Departments.js` carries the reasons.
  const confirmRemoval = async () => {
    const sent = showing.current
    setWriting(true)
    try {
      const answer = await deleteCriterion(rubricId, removing.id)
      setRemoving(null)
      // The name comes from the answer and not from the row the table was
      // holding: what went is what the server removed.
      const said = {
        error: false,
        message: answer?.criteria_name_th
          ? `ลบเกณฑ์ ${answer.criteria_name_th} เรียบร้อยแล้ว`
          : 'ลบเกณฑ์เรียบร้อยแล้ว',
      }
      // #203 - the sentence waits for the reload to draw. `Departments.js`
      // carries the reasons.
      const drawing = onScreen.current
      const reloaded = await drawing(() => onScreen.current === drawing)
      if (reloaded && showing.current === sent) setNotice(said)
    } catch (error) {
      setRemoving(null)
      report(error)
    } finally {
      setWriting(false)
    }
  }

  // #356 (4 December 2569): `TeacherSection`'s shape, the owner's answer ก on
  // #338 ข้อ 4 - the server's sentence in red and the way back below it, where
  // a grey box with the link inside it stood until then.
  if (refusal) {
    return (
      <div className={`space-y-6 ${CARD}`}>
        <Notice notice={{ error: true, message: refusal }} />
        <Link
          to="/main/rubrics"
          className={BACK_BUTTON}
        >
          <BackArrow />
          กลับไปหน้าข้อมูล Rubric กลาง
        </Link>
      </div>
    )
  }

  return (
    <div className={`space-y-6 ${CARD}`}>
      {/* #327: while the form's dialog is open this is behind its cover, so
          the dialog draws its own save's refusal and what lands here
          meanwhile is read once it closes - #307's answer on `Users.js`. */}
      {!editing && <Notice notice={notice} />}

      {/* #327, `docs/ui-consistency.md` rule 8 (27 November 2569): the form is
          a dialog over the list, and no longer drawn in its place. */}
      {editing && (
        <FormDialog
          title={editing.id ? 'แก้ไขเกณฑ์การให้คะแนน' : 'เพิ่มเกณฑ์การให้คะแนน'}
          notice={refused}
          saving={savingOf !== null && savingOf === showing.current}
          onCancel={() => setEditing(null)}
        >
        <CriterionForm
          value={editing}
          rubric={data.rubric}
          busy={busy}
          onSave={save}
          onCancel={() => {
            // #327 - ยกเลิก no longer clears the page's notice, #307's answer
            // on `Users.js`: what is in it landed while the dialog was open
            // and was never drawn, and is read now. The save's own refusal is
            // `refused`, which goes with the dialog.
            setEditing(null)
          }}
        />
        </FormDialog>
      )}

      {/* #327: the list is drawn under the dialog now, not instead of it; the
          fragment and its indentation are kept so the mutants quoting this
          block still find it (#189). */}
        <>
          <PageHeader
            heading={
              <div>
                <ContentTitle icon={TITLE_ICON}>
                  เกณฑ์การให้คะแนนของ Rubric {data.rubric?.rubric_code}
                </ContentTitle>
                <p className="text-sm text-slate-500">
                  {data.rubric?.rubric_name_th}
                  {data.rubric?.rubric_name_en ? ` · ${data.rubric.rubric_name_en}` : ''}
                </p>
              </div>
            }
            addLabel="เพิ่มเกณฑ์"
            onAdd={() => {
              asked.current = null
              showing.current = {}
              setNotice(null)
              setEditing({})
            }}
          >
            <Link
              to="/main/rubrics"
              className={BACK_BUTTON}
            >
              <BackArrow />
              กลับไปหน้าข้อมูล Rubric กลาง
            </Link>
          </PageHeader>

          <p className="text-sm text-slate-500">
            Rubric นี้มีเกณฑ์การให้คะแนน {data.total} ข้อ
            เรียงตามลำดับที่ตั้งไว้ และทุกข้อต้องมีคำอธิบายครบทั้งสี่ระดับ
          </p>

          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className={TABLE_HEAD}>
                <tr>
                  <th className="px-4 py-2">เกณฑ์การประเมิน</th>
                  <th className="px-4 py-2">น้ำหนัก</th>
                  <th className="px-4 py-2">ลำดับ</th>
                  {BANDS.map(band => (
                    <th key={band.key} className="px-4 py-2">
                      {band.label}
                    </th>
                  ))}
                  <th className="px-4 py-2 text-center">ดำเนินการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading && (
                  <tr>
                    <td colSpan={4 + BANDS.length} className="px-4 py-8 text-center text-slate-500">
                      กำลังโหลด…
                    </td>
                  </tr>
                )}
                {!loading && data.criteria.length === 0 && (
                  <tr>
                    <td colSpan={4 + BANDS.length} className="px-4 py-8 text-center text-slate-500">
                      ยังไม่มีเกณฑ์การให้คะแนนใน Rubric นี้
                    </td>
                  </tr>
                )}
                {!loading &&
                  data.criteria.map(criterion => (
                    <tr key={criterion.id}>
                      {/* The Thai name leads the row, as the code does on every
                          screen that has one. A criterion has no code — its
                          name is the only thing a person recognises it by, and
                          ลำดับ could not do that job: two criteria may hold the
                          same one. */}
                      <td className="px-4 py-2 font-bold text-gray-900">
                        {criterion.criteria_name_th}
                        <span className="block text-xs font-normal text-slate-500">
                          {criterion.criteria_name_en}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-slate-500">{criterion.weight}</td>
                      <td className="px-4 py-2 text-slate-500">{criterion.display_order}</td>
                      {BANDS.map(band => (
                        <td key={band.key} className="min-w-48 px-4 py-2 text-slate-600">
                          {criterion[band.key]}
                        </td>
                      ))}
                      <td className="px-4 py-2">
                        <RowActions>
                          <RowAction
                            kind="edit"
                            label="แก้ไข"
                            onClick={() => openEditor(criterion)}
                          />
                          <RowAction
                            kind="remove"
                            label="ลบ"
                            onClick={() => {
                              asked.current = null
                              setNotice(null)
                              setRemoving(criterion)
                            }}
                          />
                        </RowActions>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </>

      <ConfirmDialog
        open={Boolean(removing)}
        title="ยืนยันการลบเกณฑ์การให้คะแนน"
        message={
          removing
            ? `ต้องการลบเกณฑ์ ${removing.criteria_name_th} ออกจาก Rubric นี้ใช่หรือไม่ คำอธิบายทั้งสี่ระดับของเกณฑ์นี้จะถูกลบไปด้วย และการลบนี้ย้อนกลับไม่ได้`
            : ''
        }
        confirmLabel="ลบเกณฑ์"
        busy={busy}
        onConfirm={confirmRemoval}
        onCancel={() => {
          setNotice(null)
          setRemoving(null)
        }}
      />
    </div>
  )
}
