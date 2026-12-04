import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { BackArrow, BACK_BUTTON } from '../components/BackButton'
import BehaviorForm from '../components/behaviors/BehaviorForm'
import { cognitiveLevelName, learningActivityName } from '../components/behaviors/labels'
import ConfirmDialog from '../components/ConfirmDialog'
import ContentMotionDIV from '../components/ContentMotionDIV'
import FormDialog from '../components/FormDialog'
import Notice from '../components/Notice'
import PageHeader from '../components/PageHeader'
import {
  createBehavior,
  deleteBehavior,
  getBehaviors,
  updateBehavior,
} from '../api/behaviors'
import RowAction from '../components/RowAction'
import { FaBookOpen } from 'react-icons/fa'
import ContentTitle, { CARD } from '../components/ContentTitle'
import { EMPTY_BOX } from '../lib/emptyBox'

/** The delivered screen's title icon (#309). */
const TITLE_ICON = FaBookOpen

/**
 * พฤติกรรมที่วัดผลได้ตาม CLO — ticket #28.
 *
 * What a student observably does that evidences one CLO, each behaviour tagged
 * with a ระดับพุทธิพิสัย and the kind of learning activity it is assessed in.
 * Reached from a CLO's card on #27's screen, and inheriting that screen's
 * grain whole: the set belongs to the CLO, the CLO belongs to the Offering,
 * and neither belongs to the กลุ่มเรียน in the address. The heading says so for
 * the reason #27's does — the data is correct either way, and the only place
 * to meet an expectation is before it is formed.
 *
 * ## The numbers are position
 *
 * ข้อ 1..N with no gaps, assigned by the server on add and closed up by the
 * server on delete. The screen never sends a number; a list that let people
 * type numbers would let two people type the same one.
 *
 * ## Removal
 *
 * The confirmation is this screen's, as everywhere. There is no guard on the
 * server because nothing references a behaviour — a behaviour is description,
 * not a thing marks attach to — so the dialog's sentence is the only thing
 * between a slip and a loss, and it names the row.
 */
export default function MeasurableBehaviors() {
  const { sectionId, cloId } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(null)
  /**
   * The save's own refusal, drawn inside the form's dialog - #330, in #319's
   * shape (`Departments.js` carries the reasons). Every other sentence that
   * lands while the dialog is open goes to `notice`, which is not drawn until
   * it closes. Cleared by the effect beside `formShown` when the dialog goes.
   */
  const [refused, setRefused] = useState(null)
  const [removing, setRemoving] = useState(null)
  /**
   * Which opening of the form has its own save out - the owner's answer of
   * 28 November 2569 (#336): Escape is inert only while *this* dialog's save
   * is out. Holds the `showing` opening the save was sent from, so it is a
   * key and not a flag (#185, #249). `Departments.js` carries the reasons.
   */
  const [savingOf, setSavingOf] = useState(null)

  // #133 - what is drawn is the answer to the request the screen still wants:
  // #68's rule, written on `frontend/src/pages/Students.js`. Both parameters come
  // from `useParams` and every link goes up to the list, which unmounts this
  // screen - but the history list behind the back button travels two entries in
  // one move, so a sibling CLO's answer can land here (#141, measured 2 Oct 2569).
  // The row is `e2e/tests/141a-superseded-answer-across-a-history-jump.spec.js`.
  const load = useCallback(async isCurrent => {
    setLoading(true)
    try {
      const answer = await getBehaviors(sectionId, cloId)
      if (isCurrent()) setData(answer)
      return true
    } catch (error) {
      // #151 - a reload that fails keeps what the screen last drew, and the
      // form open on it. `CourseOutcomes.js` carries the reasons.
      if (isCurrent()) {
        // #348 - a read's refusal, marked so that the next save may clear
        // it: that save's own reload reads the same list again (#347).
        // #350 (3 December 2569): #339's pair - a read's refusal said beside a
        // write's that is still on the banner rather than over it, and a second
        // refused read replacing the read's half. `Departments.js` carries the
        // reasons.
        if (!error.expired) {
          setNotice(shown => {
            if (!shown?.error || shown.read) {
              return { error: true, message: error.message, read: true }
            }
            const wrote = shown.wrote ?? shown.message
            return { error: true, message: `${wrote} ${error.message}`, wrote }
          })
        }
      }
      return false
    } finally {
      if (isCurrent()) setLoading(false)
    }
  }, [sectionId, cloId])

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
   * reasons. The history jump described above `load` (#141) can change what
   * `load` asks for while a reload is out, and no row does that yet, so the
   * sheet says ยังไม่ได้ทดสอบ with 2 Oct 2569 on it rather than ไม่ต้องมี.
   */
  const onScreen = useRef(load)
  useEffect(() => {
    onScreen.current = load
  }, [load])

  /**
   * The last thing that opened on this screen - #146.
   *
   * The list under the form is drawn whether or not one is open and disables
   * nothing, so another row's pencil replaces the form while a save is still
   * out - here without even the ยกเลิก the list screens need. Closed unasked,
   * the save's answer took that second form away with whatever had been typed
   * into it, and put its own sentence where it reads as being about the record
   * now on the screen.
   *
   * So the save asks the question a read already asks on the screens that read
   * a row before opening one (#139): *is the screen still where it was when I
   * was sent*. The ref holds the last thing that opened here, written by every
   * control that opens one, and a save whose answer finds a different opening
   * closes nothing and says nothing, neither its banner nor its refusal. ยกเลิก
   * writes nothing and neither does the save that closes its own form: a save
   * that finds nothing in the form's place says what it did, which is the half
   * of #146 the advisor answered. `Departments.js` carries the reasons;
   * `146a-save-closes-a-later-form.spec.js` has the rows.
   *
   * The reload that follows is a second window, and the question is asked
   * again when it lands. Since #149 the list stays drawn while a reload is out
   * - blanking it took down whatever form was open, and what had been typed
   * went with it - so a pencil can be pressed before the answer is back. The
   * banner is set after the reload, and only when nothing has opened since the
   * save was sent; a removal asks the same of its own banner. The rows are in
   * `149a-reload-keeps-the-open-form.spec.js`.
   */
  const showing = useRef(null)

  // Whether the form's dialog is up, for `refuse` - #330. This screen never
  // had #246's hold (its save closes the form before the reload, and the
  // sentence follows the reload), so this ref has one reader. The dialog's
  // own refusal goes with the dialog (#307's shape).
  const formShown = useRef(false)
  useEffect(() => {
    formShown.current = Boolean(editing)
    if (!editing) setRefused(null)
  }, [editing])

  // The save's refusal, said in the dialog while it is open and on the page
  // once it has gone - a refusal that arrives after ยกเลิก is still owed to
  // the person (#146). #330, `Departments.js`' `refuse`; the caller has
  // already asked whether the session expired.
  const refuse = error => {
    const said = { error: true, message: error.message }
    if (formShown.current) setRefused(said)
    else setNotice(said)
  }

  const save = async draft => {
    const sent = showing.current
    setBusy(true)
    setSavingOf(sent)
    // #348 (2 December 2569, the owner's answer ก to both halves): the
    // press clears a read's refusal (#347) and keeps a removal's, which
    // landed behind this dialog's cover and nobody has read - as
    // `Offerings.js` does since #343.
    setNotice(shown => (shown?.error && !shown.read ? shown : null))
    try {
      if (editing === 'new') await createBehavior(sectionId, cloId, draft)
      else await updateBehavior(sectionId, cloId, editing.id, draft)
      const mine = showing.current === sent
      if (mine) {
        setEditing(null)
      }
      const drawing = onScreen.current
      const reloaded = await drawing(() => onScreen.current === drawing)
      if (reloaded && showing.current === sent)
        // #337 (29 November 2569): a refusal that landed while the dialog
        // was up - a removal sent after ยกเลิก while this save was out - is
        // not written over by this save's sentence. Below the `if` so the
        // block the card-screen mutants quote stays whole (#189).
        setNotice(shown =>
          shown?.error ? shown : { error: false, message: 'บันทึกพฤติกรรมบ่งชี้แล้ว' },
        )
    } catch (error) {
      if (showing.current === sent && !error.expired)
        refuse(error)
    } finally {
      setBusy(false)
      setSavingOf(of => (of === sent ? null : of))
    }
  }

  const remove = async () => {
    const sent = showing.current
    setBusy(true)
    setNotice(null)
    try {
      await deleteBehavior(sectionId, cloId, removing.id)
      setRemoving(null)
      const drawing = onScreen.current
      const reloaded = await drawing(() => onScreen.current === drawing)
      if (reloaded && showing.current === sent)
        setNotice({ error: false, message: 'ลบพฤติกรรมบ่งชี้แล้ว' })
    } catch (error) {
      // The dialog closes either way, for CourseOutcomes' reason: a dialog
      // over a banner hides it, and the same button pressed again cannot do
      // anything different.
      setRemoving(null)
      if (!error.expired) setNotice({ error: true, message: error.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <ContentMotionDIV className={`space-y-4 ${CARD}`}>
      {/* #330: while the form's dialog is open this is behind its cover, so
          the dialog draws its own save's refusal and what lands here
          meanwhile is read once it closes - #307's answer on `Users.js`. */}
      {!editing && <Notice notice={notice} />}

      {loading && !data && <p className="text-sm text-slate-500">กำลังโหลดข้อมูล…</p>}

      {/* #356 - a read that left nothing drawn: the way back to the list this
          hangs from, the same link the data branch draws. */}
      {!loading && !data && (
        <Link
          to={`/teacher/teacherDashboard/${sectionId}/courseOutcomes`}
          className={BACK_BUTTON}
        >
          <BackArrow />
          ผลการเรียนรู้รายวิชา
        </Link>
      )}

      {data && (
        <>
          <div>
            <Link
              to={`/teacher/teacherDashboard/${sectionId}/courseOutcomes`}
              // #344 - `docs/ui-consistency.md` rule 9 (owner's answer on #335)
              className={BACK_BUTTON}
            >
              <BackArrow />
              ผลการเรียนรู้รายวิชา
            </Link>
            <p className="mt-3 text-xs font-medium text-slate-400">
              {data.offering.subject_id}
            </p>
            <ContentTitle icon={TITLE_ICON}>
              พฤติกรรมบ่งชี้ของ {data.clo.clo_number}
            </ContentTitle>
            <p className="mt-1 text-sm text-slate-600">{data.clo.clo_detail}</p>
            {/*
              The grain, in words — the line break falls before และ, where a
              space belongs, for CourseOutcomes' reason: JSX joins two lines
              with one space, and Thai does not space inside a word.
            */}
            <p className="mt-2 text-sm text-slate-500">
              ปีการศึกษา {data.offering.academic_year} · ทุกกลุ่มเรียนของรายวิชานี้ในปีการศึกษาเดียวกันใช้ชุดเดียวกันนี้
              และปีการศึกษาอื่นมีชุดของตัวเอง
            </p>
          </div>

          {/* From #315 to #330 (1 December 2569) this was not drawn while a
              form was open, the form opening where the button had been. The
              form is a dialog over the list now, and the button stays under
              its cover so the focus has somewhere to go back to. */}
          <PageHeader
            addLabel="เพิ่มพฤติกรรมบ่งชี้"
            onAdd={() => {
              showing.current = {}
              // #349: the banner is in front of the person here; only what
              // lands behind the cover is kept for them (#348).
              setNotice(null)
              setEditing('new')
            }}
          />

          {/* #330, `docs/ui-consistency.md` rule 8 (27 November 2569): the form
              is a dialog over the list, and no longer drawn above it. */}
          {editing && (
            <FormDialog
              title={
                editing === 'new'
                  ? 'เพิ่มพฤติกรรมบ่งชี้'
                  : `แก้ไขพฤติกรรมบ่งชี้ข้อ ${editing.behavior_no}`
              }
              notice={refused}
              saving={savingOf !== null && savingOf === showing.current}
              onCancel={() => setEditing(null)}
            >
            <BehaviorForm
              behavior={editing === 'new' ? null : editing}
              busy={busy}
              onSubmit={save}
              onCancel={() => {
                // ยกเลิก does not write this: a form closing is nobody taking the
                // screen, and a save still out is owed its sentence (#146).
                setEditing(null)
              }}
            />
            </FormDialog>
          )}

          {data.behaviors.length === 0 && (
            <p className={EMPTY_BOX}>
              ยังไม่มีพฤติกรรมบ่งชี้ของ {data.clo.clo_number}
            </p>
          )}

          {/* Named by the number, the only stable handle the rows have: the
              detail is free text two people edit, and the id is not on the
              screen. */}
          <ul className="space-y-3">
            {data.behaviors.map(behavior => (
              <li
                key={behavior.id}
                aria-label={`ข้อ ${behavior.behavior_no}`}
                className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-medium text-gray-900">
                      ข้อ {behavior.behavior_no} · {behavior.behavior_detail}
                    </h2>
                    <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                      <div className="flex gap-2">
                        <dt className="text-slate-400">ระดับพุทธิพิสัย</dt>
                        <dd className="text-slate-600">
                          {cognitiveLevelName(behavior.cognitive_level)}
                        </dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="text-slate-400">กิจกรรมการเรียนรู้</dt>
                        <dd className="text-slate-600">
                          {learningActivityName(behavior.learning_activity)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <RowAction
                      kind="edit"
                      label={`แก้ไขข้อ ${behavior.behavior_no}`}
                      onClick={() => {
                        showing.current = {}
                        // #349: the banner is in front of the person here; only what
                        // lands behind the cover is kept for them (#348).
                        setNotice(null)
                        setEditing(behavior)
                      }}
                    />
                    <RowAction
                      kind="remove"
                      label={`ลบข้อ ${behavior.behavior_no}`}
                      onClick={() => setRemoving(behavior)}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        title="ลบพฤติกรรมบ่งชี้"
        message={
          removing
            ? `ต้องการลบข้อ ${removing.behavior_no} ของ ${data?.clo.clo_number} หรือไม่ ข้อที่เหลือจะถูกจัดลำดับใหม่ และทุกกลุ่มเรียนของรายวิชานี้จะไม่เห็นข้อนี้อีก`
            : ''
        }
        confirmLabel="ลบ"
        busy={busy}
        onConfirm={remove}
        onCancel={() => setRemoving(null)}
      />
    </ContentMotionDIV>
  )
}
