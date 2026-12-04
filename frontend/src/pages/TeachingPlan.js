import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'

import ConfirmDialog from '../components/ConfirmDialog'
import ContentMotionDIV from '../components/ContentMotionDIV'
import FormDialog from '../components/FormDialog'
import Notice from '../components/Notice'
import { BackToTeaching } from '../components/BackButton'
import PageHeader from '../components/PageHeader'
import WeekForm from '../components/plan/WeekForm'
import { createWeek, deleteWeek, getPlan, updateWeek } from '../api/teachingPlan'
import RowAction from '../components/RowAction'
import { GrPlan } from 'react-icons/gr'
import ContentTitle, { CARD } from '../components/ContentTitle'
import { EMPTY_BOX } from '../lib/emptyBox'

/** The delivered screen's title icon (#309). */
const TITLE_ICON = GrPlan

/**
 * แผนการสอน — ticket #31.
 *
 * The week-by-week plan of one กลุ่มเรียน: what is taught in which week of the
 * semester, with optional prose under each topic. The grain is the opposite
 * of every other screen in this menu — the plan belongs to THIS Section, two
 * Sections of one Offering may differ — and the sentence under the heading
 * says so for the usual reason: the data is correct either way, and the only
 * place to meet an expectation is before it is formed.
 *
 * ## The numbers are the person's, not the server's
 *
 * Week numbers are typed, may repeat (one week, two topics), and never close
 * up on delete — week 5 is week 5 because the calendar says so. So the form
 * has a number field where the CLO-family forms deliberately have none, the
 * rows are named by number *and* title (the number alone is not unique), and
 * the delete dialog promises the opposite of #28's: nothing gets renumbered.
 *
 * ## Removal can be refused by name
 *
 * A week an Activity is filed under comes back refused with the week's
 * number in the sentence — the server's guard, shown as sent, same shape as
 * #30's หมวด. The dialog closes either way, for CourseOutcomes' reason.
 */
export default function TeachingPlan() {
  const { sectionId } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(null)
  /**
   * The save's own refusal, drawn inside the form's dialog - #333, in #319's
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
      const answer = await getPlan(sectionId)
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
   * breaks each of them with `266:plansavehandlerstale` and `266:planremovehandlerstale`.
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

  // Whether the form's dialog is up, for `refuse` - #333. This screen never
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
  // the person (#146). #333, `Departments.js`' `refuse`; the caller has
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
      if (editing === 'new') await createWeek(sectionId, draft)
      else await updateWeek(sectionId, editing.id, draft)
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
          shown?.error ? shown : { error: false, message: 'บันทึกแผนการสอนแล้ว' },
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
      await deleteWeek(sectionId, removing.id)
      setRemoving(null)
      const drawing = onScreen.current
      const reloaded = await drawing(() => onScreen.current === drawing)
      if (reloaded && showing.current === sent)
        setNotice({ error: false, message: 'ลบหัวข้อออกจากแผนการสอนแล้ว' })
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
      {/* #333: while the form's dialog is open this is behind its cover, so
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
              {data.section.subject_id}
            </p>
            <ContentTitle icon={TITLE_ICON}>แผนการสอน</ContentTitle>
            {/*
              The grain, in words — and here the words are the OTHER ones.
              Every sibling screen says ทุกกลุ่มเรียน…ใช้ชุดเดียวกัน; this one
              is the screen that would make that sentence a lie if it copied
              it. The line break falls before แต่ละ, where a space belongs,
              for CourseOutcomes' reason.
            */}
            <p className="mt-2 text-sm text-slate-500">
              กลุ่มเรียนที่ {data.section.section_number} · ปีการศึกษา {data.section.academic_year} ·
              แผนการสอนเป็นของกลุ่มเรียนนี้โดยเฉพาะ
              แต่ละกลุ่มเรียนมีแผนของตัวเอง
            </p>
          </div>

          {/* From #315 to #333 (1 December 2569) this was not drawn while a
              form was open, the form opening where the button had been. The
              form is a dialog over the list now, and the button stays under
              its cover so the focus has somewhere to go back to. */}
          <PageHeader
            addLabel="เพิ่มหัวข้อ"
            onAdd={() => {
              showing.current = {}
              // #349: the banner is in front of the person here; only what
              // lands behind the cover is kept for them (#348).
              setNotice(null)
              setEditing('new')
            }}
          />

          {/* #333, `docs/ui-consistency.md` rule 8 (27 November 2569): the form
              is a dialog over the list, and no longer drawn above it. */}
          {editing && (
            <FormDialog
              title={
                editing === 'new'
                  ? 'เพิ่มหัวข้อในแผนการสอน'
                  : `แก้ไขสัปดาห์ที่ ${editing.week_no}`
              }
              notice={refused}
              saving={savingOf !== null && savingOf === showing.current}
              onCancel={() => setEditing(null)}
            >
            <WeekForm
              week={editing === 'new' ? null : editing}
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

          {data.weeks.length === 0 && (
            <p className={EMPTY_BOX}>
              ยังไม่มีแผนการสอนของกลุ่มเรียนนี้
            </p>
          )}

          {/* Named by number AND title: the number is not unique (one week
              may hold two topics), so the number alone cannot tell two rows
              apart, and the id is not on the screen. */}
          <ul className="space-y-3">
            {data.weeks.map(week => (
              <li
                key={week.id}
                aria-label={`สัปดาห์ที่ ${week.week_no} · ${week.title}`}
                className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-medium text-gray-900">
                      สัปดาห์ที่ {week.week_no} · {week.title}
                    </h2>
                    {(week.description || week.remark) && (
                      <dl className="mt-2 space-y-1 text-sm">
                        {week.description && (
                          <div className="flex gap-2">
                            <dt className="shrink-0 text-slate-400">รายละเอียด</dt>
                            <dd className="text-slate-600">{week.description}</dd>
                          </div>
                        )}
                        {week.remark && (
                          <div className="flex gap-2">
                            <dt className="shrink-0 text-slate-400">หมายเหตุ</dt>
                            <dd className="text-slate-600">{week.remark}</dd>
                          </div>
                        )}
                      </dl>
                    )}
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <RowAction
                      kind="edit"
                      label={`แก้ไขสัปดาห์ที่ ${week.week_no} · ${week.title}`}
                      onClick={() => {
                        showing.current = {}
                        // #349: the banner is in front of the person here; only what
                        // lands behind the cover is kept for them (#348).
                        setNotice(null)
                        setEditing(week)
                      }}
                    />
                    <RowAction
                      kind="remove"
                      label={`ลบสัปดาห์ที่ ${week.week_no} · ${week.title}`}
                      onClick={() => setRemoving(week)}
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
        title="ลบหัวข้อในแผนการสอน"
        message={
          removing
            ? `ต้องการลบสัปดาห์ที่ ${removing.week_no} (${removing.title}) หรือไม่ สัปดาห์อื่นจะไม่ถูกเปลี่ยนเลข และแผนของกลุ่มเรียนอื่นไม่ถูกกระทบ`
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
