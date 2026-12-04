import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import CloForm from '../components/clos/CloForm'
import ConfirmDialog from '../components/ConfirmDialog'
import FormDialog from '../components/FormDialog'
import ContentMotionDIV from '../components/ContentMotionDIV'
import Notice from '../components/Notice'
import { BackToTeaching } from '../components/BackButton'
import PageHeader from '../components/PageHeader'
import {
  createCourseOutcome,
  deleteCourseOutcome,
  getCourseOutcomes,
  updateCourseOutcome,
} from '../api/clos'
import RowAction from '../components/RowAction'
import { FaBookOpen } from 'react-icons/fa'
import ContentTitle, { CARD } from '../components/ContentTitle'
import { EMPTY_BOX } from '../lib/emptyBox'

/** The delivered screen's title icon (#309). */
const TITLE_ICON = FaBookOpen

/**
 * ผลการเรียนรู้รายวิชา — ticket #27.
 *
 * What this รายวิชา teaches towards in one ปีการศึกษา, each outcome tied to a
 * ผลการเรียนรู้ของหลักสูตร. Reached from a กลุ่มเรียน and belonging to none of
 * them: ADR-0003 puts the set at the (หลักสูตร, รายวิชา, ปีการศึกษา) grain, and
 * this screen's whole job on top of the list is to make that visible, because a
 * Teacher who does not know it will not understand why their colleague's edit
 * appeared in their list.
 *
 * ## The line at the top is the point of the screen
 *
 * The heading says the รายวิชา and the ปีการศึกษา, and then a sentence says in
 * words that every กลุ่มเรียน of this Offering shares this set. Both the third
 * and the fourth criteria are about a person's expectations rather than about
 * data — the data is correct either way — and the only place to meet an
 * expectation is before it is formed.
 *
 * ## Who last changed it
 *
 * The seventh criterion, and it is on every row rather than behind a hover or a
 * detail pane. Two ผู้สอน of two กลุ่มเรียน edit one list and the last write wins
 * (ADR-0003); the name and the time are how the loser finds out. `updated_by`
 * is a `user_id` on the wire and a person on the screen — the server does the
 * join, because a screen fetching a name per row would be nine round trips for
 * a list of nine.
 *
 * ## Removal
 *
 * The ninth criterion is the confirmation and it is this screen's, not the
 * server's: there is nothing for a server to confirm against. The eighth is the
 * server's, and it answers three different sentences depending on what is
 * pointing at the CLO — marks, an Activity mapping, or the course-cycle plan.
 * None of them is reworded here. The screen shows what the server said, because
 * the server is the only thing that knows which of the three it is, and a
 * screen guessing would guess wrong on the day someone adds a fourth.
 */
export default function CourseOutcomes() {
  const { sectionId } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(null)
  /**
   * The save's own refusal, drawn inside the form's dialog - #329, in #319's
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

  // #133 - what is drawn is the answer to the request the screen still wants.
  // Superseding one needs a jump between two Sections that leaves this screen
  // mounted: the history list travels any distance in one move and the address
  // bar reaches a term the dashboard cannot list. Walked in `141b`, broken by
  // `mutation/141-superseded-across-a-section-jump.py`.
  const load = useCallback(async isCurrent => {
    setLoading(true)
    try {
      const answer = await getCourseOutcomes(sectionId)
      if (isCurrent()) setData(answer)
      return true
    } catch (error) {
      // #151 - a reload that fails keeps what the screen last drew, and the
      // form open on it: clearing `data` here took the list down with
      // whatever had been typed, where #149 had already decided the screen
      // keeps what it drew while a reload is out. A first load that fails
      // has nothing to keep, and `loading && !data` draws what it did before.
      // Every parameter comes from `useParams` and nothing here changes one
      // under a mounted screen (#133), so what is kept is always this list.
      // The rows are in `151a-failed-reload-keeps-the-list.spec.js`.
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
  }, [sectionId])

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
   * reasons. The jump #133's comment above `load` now names reaches this guard
   * too, taken while a reload a handler sent is still out - but no row walks
   * that sequence yet, so the sheet still says ยังไม่ได้ทดสอบ rather than ไม่ต้องมี.
   *
   * 4 November 2569 (#266) - the sentence above expired today. The sequence is
   * walked: `e2e/tests/266b-the-list-a-handler-reloads-across-a-section-jump.spec.js`
   * holds a row for each of this screen's two handlers, taken through `141b`'s
   * asymmetric jump, and `mutation/266-the-list-a-handler-reloads-across-a-section-jump.py`
   * breaks each of them with `266:clossavehandlerstale` and `266:closremovehandlerstale`.
   * Each mutant killed its own row and no other, at that row's own `toEqual`
   * and not at a timeout (#139). The reason it was unmeasured was the fixture,
   * not the mechanism (#141, #245).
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

  // Whether the form's dialog is up, for `refuse` - #329. This screen never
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
  // the person (#146). #329, `Departments.js`' `refuse`; the caller has
  // already asked whether the session expired.
  const refuse = error => {
    const said = { error: true, message: error.message }
    if (formShown.current) setRefused(said)
    else setNotice(said)
  }

  /**
   * Save, whether that is an add or an edit.
   *
   * `editing` is the CLO being changed or the string 'new'; nothing else opens
   * the form, so the branch is the whole of the difference between the two
   * calls. The list is reloaded rather than patched in place, because a set two
   * people are editing is a set whose other rows may also have moved.
   */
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
      if (editing === 'new') await createCourseOutcome(sectionId, draft)
      else await updateCourseOutcome(sectionId, editing.clo_id, draft)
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
          shown?.error ? shown : { error: false, message: 'บันทึกผลการเรียนรู้รายวิชาแล้ว' },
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
      await deleteCourseOutcome(sectionId, removing.clo_id)
      setRemoving(null)
      const drawing = onScreen.current
      const reloaded = await drawing(() => onScreen.current === drawing)
      if (reloaded && showing.current === sent)
        setNotice({ error: false, message: 'ลบผลการเรียนรู้รายวิชาแล้ว' })
    } catch (error) {
      // The dialog closes either way. Leaving it open over a refusal puts the
      // banner behind it and offers the same button again, and pressing it
      // again cannot do anything different.
      setRemoving(null)
      if (!error.expired) setNotice({ error: true, message: error.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <ContentMotionDIV className={`space-y-4 ${CARD}`}>
      {/* #329: while the form's dialog is open this is behind its cover, so
          the dialog draws its own save's refusal and what lands here
          meanwhile is read once it closes - #307's answer on `Users.js`. */}
      {!editing && <Notice notice={notice} />}

      {loading && !data && <p className="text-sm text-slate-500">กำลังโหลดข้อมูล…</p>}

      {/* #356 - a read that left nothing drawn: the way back, under its sentence */}
      {!loading && !data && <BackToTeaching />}

      {data && (
        <>
          <div>
            <p className="text-xs font-medium text-slate-400">
              {data.offering.subject_id}
            </p>
            <ContentTitle icon={TITLE_ICON}>
              ผลการเรียนรู้รายวิชา
            </ContentTitle>
            {/*
              The grain, in words. ADR-0003 in a sentence a ผู้สอน can act on.

              The line break falls before และ, where a space belongs, and nowhere
              else. JSX joins two lines of text with one space, so a break placed
              for the sake of the margin puts that space on the screen — and Thai
              does not space between words, so it lands in the middle of a word.
              This sentence had one inside ในปีการศึกษา until somebody read it
              aloud on 23 ส.ค. 2569. Nothing in either seam noticed: every
              assertion matches on a fragment rather than on the whole sentence.
            */}
            <p className="mt-2 text-sm text-slate-500">
              ปีการศึกษา {data.offering.academic_year} ·
              ทุกกลุ่มเรียนของรายวิชานี้ในปีการศึกษาเดียวกันใช้ชุดเดียวกันนี้
              และปีการศึกษาอื่นมีชุดของตัวเอง
            </p>
          </div>

          {/* From #315 to #329 (1 December 2569) this was not drawn while a
              form was open, the form opening where the button had been. The
              form is a dialog over the list now, and the button stays under
              its cover so the focus has somewhere to go back to. */}
          <PageHeader
            addLabel="เพิ่มผลการเรียนรู้รายวิชา"
            onAdd={() => {
              showing.current = {}
              // #349: the banner is in front of the person here; only what
              // lands behind the cover is kept for them (#348).
              setNotice(null)
              setEditing('new')
            }}
          />

          {/* #329, `docs/ui-consistency.md` rule 8 (27 November 2569): the form
              is a dialog over the list, and no longer drawn above it. */}
          {editing && (
            <FormDialog
              title={editing === 'new' ? 'เพิ่มผลการเรียนรู้รายวิชา' : `แก้ไข ${editing.clo_number}`}
              notice={refused}
              saving={savingOf !== null && savingOf === showing.current}
              onCancel={() => setEditing(null)}
            >
            <CloForm
              clo={editing === 'new' ? null : editing}
              plos={data.plos}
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

          {data.clos.length === 0 && (
            <p className={EMPTY_BOX}>
              ยังไม่มีผลการเรียนรู้รายวิชาในปีการศึกษา{' '}
              {data.offering.academic_year}
            </p>
          )}

          {/* Each item named by its own code, for SectionsPanel's reason: the
              cards carry the same two buttons as each other and differ only in
              their heading, so the code is the browser seam's only handle. */}
          <ul className="space-y-3">
            {data.clos.map(clo => (
              <li
                key={clo.clo_id}
                aria-label={clo.clo_number}
                className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-medium text-gray-900">
                      {clo.clo_number} {clo.clo_detail}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {clo.plo_code
                        ? `รองรับ ${clo.plo_code} ${clo.plo_title}`
                        : 'ยังไม่ได้ระบุผลการเรียนรู้ของหลักสูตรที่รองรับ'}
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <RowAction
                      kind="edit"
                      label={`แก้ไข ${clo.clo_number}`}
                      onClick={() => {
                        showing.current = {}
                        // #349: the banner is in front of the person here; only what
                        // lands behind the cover is kept for them (#348).
                        setNotice(null)
                        setEditing(clo)
                      }}
                    />
                    <RowAction
                      kind="remove"
                      label={`ลบ ${clo.clo_number}`}
                      onClick={() => setRemoving(clo)}
                    />
                  </div>
                </div>

                <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-slate-400">วิธีการสอน</dt>
                    <dd className="text-slate-600">
                      {clo.teaching_method || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-400">วิธีการวัดผล</dt>
                    <dd className="text-slate-600">
                      {clo.assessment_method || '—'}
                    </dd>
                  </div>
                </dl>

                {/* The ways into #28 and #29, and each carries the CLO — the
                    criteria link on a rubric card, one screen over. */}
                <div className="mt-3 flex gap-4">
                  <Link
                    to={`/teacher/teacherDashboard/${sectionId}/courseOutcomes/${clo.clo_id}/behaviors`}
                    aria-label={`พฤติกรรมบ่งชี้ของ ${clo.clo_number}`}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    พฤติกรรมบ่งชี้
                  </Link>
                  <Link
                    to={`/teacher/teacherDashboard/${sectionId}/courseOutcomes/${clo.clo_id}/criteria`}
                    aria-label={`เกณฑ์การบรรลุผลของ ${clo.clo_number}`}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    เกณฑ์การบรรลุผล
                  </Link>
                </div>

                <p className="mt-3 text-xs text-slate-400">
                  แก้ไขล่าสุดโดย {clo.updated_by_name || clo.updated_by || '—'}{' '}
                  เมื่อ {changedAt(clo.updated_at)}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        title="ลบผลการเรียนรู้รายวิชา"
        message={
          removing
            ? `ต้องการลบ ${removing.clo_number} ออกจากปีการศึกษา ${data?.offering.academic_year} หรือไม่ ทุกกลุ่มเรียนของรายวิชานี้จะไม่เห็นข้อนี้อีก`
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

/**
 * When it was last changed, in Bangkok time — `users/historyEntry`'s reason (#13).
 *
 * The server sends the instant; the zone is named rather than left to the
 * browser, so that two ผู้สอน editing one set do not read the same edit as
 * having happened at two different hours.
 */
const changedAt = value =>
  value
    ? new Date(value).toLocaleString('th-TH', {
        timeZone: 'Asia/Bangkok',
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '—'
