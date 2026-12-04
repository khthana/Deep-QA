import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'

import ConfirmDialog from '../components/ConfirmDialog'
import ContentMotionDIV from '../components/ContentMotionDIV'
import EntrySection from '../components/improvement/EntrySection'
import Notice from '../components/Notice'
import { BackToTeaching } from '../components/BackButton'
import {
  deleteEntry,
  getImprovementPlan,
  saveEntry,
} from '../api/improvementPlan'
import { GrPlan } from 'react-icons/gr'
import ContentTitle, { CARD } from '../components/ContentTitle'
import { EMPTY_BOX } from '../lib/emptyBox'

/** The delivered screen's title icon (#309). */
const TITLE_ICON = GrPlan

/**
 * แผนการปรับปรุงอย่างต่อเนื่อง — ticket #41.
 *
 * The narrative half of a year's record: what the results showed, what the
 * ผู้สอน make of it, what was changed following an earlier reflection, and what
 * they intend to do next — four sentences about one ผลการเรียนรู้, and a
 * รายวิชา's worth of them is what an accreditation panel reads beside the
 * numbers #40 prints.
 *
 * ## The grain, and why the heading says it
 *
 * The record belongs to the (Program, Subject, academic year) behind the
 * กลุ่มเรียน in the address and not to the กลุ่มเรียน itself — ADR-0003, and the
 * schema was already at that grain before the rebuild. So the two ผู้สอน of two
 * classes write one narrative between them, and what one saves the other sees.
 * That is the fifth criterion and it is also the thing most likely to surprise
 * somebody who has only met #31's weekly plan, which is Section-bound. The
 * heading says so for the reason #27's and #29's do: the data is correct either
 * way, and the only place to meet an expectation is before it is formed.
 *
 * ## Nothing is drawn onto nothing
 *
 * #40's hand-walk found a rubric disclosure that opened onto an empty box on a
 * รายวิชา with no outcomes, because it was drawn outside the state chain. Two
 * things here would go the same way if they were: the picker and the four
 * sections, which need a ผลการเรียนรู้ to be about, and the reference panel,
 * which needs an earlier year that somebody wrote in. Both sit inside the
 * condition that makes them mean something, and the empty case gets a sentence
 * saying which screen to go to instead.
 *
 * The panel has a second empty case that is deliberately *not* treated the same
 * way: an earlier year exists and wrote nothing about the ผลการเรียนรู้ that is
 * chosen. It stays drawn and says so. #40's defect was a control — a thing to
 * press that opened onto nothing — and this is a statement, which is the useful
 * half of the answer: *nobody wrote about this outcome last year* and *there was
 * no last year* are two different pieces of news, and a panel that vanished
 * would report them identically. It also stops the panel appearing and
 * disappearing as the picker moves.
 *
 * ## One box per section, and no add button
 *
 * The four sections are fixed and known before anything is in them, so there is
 * nothing to create — only to fill in. `saveEntry` writes and rewrites through
 * one call because (year, CLO, section) is the key, which is also why the
 * editor is opened by naming a section rather than by holding a row.
 */

/**
 * The four sections, in the order the cycle runs in.
 *
 * The labels are docs/02's own words for the four values of the CHECK, and the
 * hints are what each section is for in one line — they are the placeholder in
 * the editor and the subtitle on the card, one string rather than two, because
 * a person reading the card and a person filling it in are asking the same
 * question.
 */
const SECTIONS = [
  {
    type: 'SUMMARY',
    label: 'สรุปผลการดำเนินงาน',
    hint: 'ผลที่เกิดขึ้นจริงในปีการศึกษานี้ ทั้งที่เป็นไปตามที่ตั้งไว้และที่ไม่เป็น',
  },
  {
    type: 'REFLECTION',
    label: 'การสะท้อนคิด',
    hint: 'สาเหตุที่อธิบายผลข้างต้น และสิ่งที่ผลนั้นบอกเกี่ยวกับการจัดการเรียนการสอน',
  },
  {
    type: 'IMPROVEMENT',
    label: 'การปรับปรุงจากรอบก่อนหน้า',
    hint: 'สิ่งที่เปลี่ยนไปแล้วในปีนี้ ตามที่สะท้อนคิดไว้ในรอบก่อน และผลของการเปลี่ยนนั้น',
  },
  {
    type: 'NEXT_PLAN',
    label: 'แนวทางพัฒนาครั้งถัดไป',
    hint: 'สิ่งที่ตั้งใจจะทำในปีการศึกษาถัดไป และสิ่งที่จะใช้ดูว่าได้ผลหรือไม่',
  },
]

const labelOf = type => SECTIONS.find(section => section.type === type)?.label

export default function ContinuousImprovement() {
  const { sectionId } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  /** The CLO the four sections are about — chosen, never guessed at twice. */
  const [cloId, setCloId] = useState('')
  /** Which section's editor is open, by type; one at a time. */
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)

  // #133 - what is drawn is the answer to the request the screen still wants.
  // `sectionId` is the only parameter and it comes from `useParams`, so nothing
  // on this screen can supersede a request - but a jump between two Sections
  // that leaves it mounted can: the history list travels any distance in one
  // move and the address bar reaches a term the dashboard cannot list. Walked
  // in `141b`, broken by `mutation/141-superseded-across-a-section-jump.py`.
  const load = useCallback(async isCurrent => {
    setLoading(true)
    try {
      const answered = await getImprovementPlan(sectionId)
      if (isCurrent()) {
        setData(answered)
        // The chosen CLO survives a reload, so saving does not send the person
        // back to CLO-1 after every sentence. It falls back to the first only
        // when what was chosen is no longer on the list.
        setCloId(current =>
          answered.clos.some(clo => String(clo.clo_id) === String(current))
            ? current
            : String(answered.clos[0]?.clo_id ?? '')
        )
      }
      return true
    } catch (error) {
      // #151 - a reload that fails keeps what the screen last drew, and the
      // form open on it. `CourseOutcomes.js` carries the reasons.
      if (isCurrent()) {
        if (!error.expired) setNotice({ error: true, message: error.message })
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
   * breaks each of them with `266:improvementsavehandlerstale` and `266:improvementremovehandlerstale`.
   * Each mutant killed its own row and no other, at that row's own `toEqual`
   * and not at a timeout (#139). The reason it was unmeasured was the fixture,
   * not the mechanism (#141, #245).
   */
  const onScreen = useRef(load)
  useEffect(() => {
    onScreen.current = load
  }, [load])

  const clo = useMemo(
    () => data?.clos.find(candidate => String(candidate.clo_id) === cloId),
    [data, cloId]
  )

  /** This year's entries for the chosen CLO, by section — at most one each. */
  const entries = useMemo(() => {
    const byType = {}
    for (const entry of data?.entries ?? []) {
      if (String(entry.clo_id) === cloId) byType[entry.detail_type] = entry
    }
    return byType
  }, [data, cloId])

  /**
   * Last year's entries for the same ผลการเรียนรู้, matched by number.
   *
   * The number and not the id: ADR-0003 gives every ปีการศึกษา its own CLO
   * rows, so last year's CLO-4 is a different row from this year's, and the
   * number is the only handle the two years share. The server joins the same
   * way; this is the screen's half of one decision.
   */
  const reference = useMemo(() => {
    if (!data?.previous || !clo) return []
    return data.previous.entries.filter(
      entry => entry.clo_number === clo.clo_number
    )
  }, [data, clo])

  /**
   * The last thing that opened on this screen - #146. The list under the form
   * is drawn whether or not one is open and disables nothing, so another
   * section's เขียน and the outcome picker both replace the form while a save
   * is still out - here without even the ยกเลิก the list screens need.
   *
   * The picker is the one control no other screen has: it closes the form
   * without being a control of the form - and, because it moves the screen
   * rather than closing a form, it is the one place that writes an opening of
   * its own where ยกเลิก writes nothing. A save whose answer finds a different
   * opening closes nothing and says nothing, neither its banner nor its
   * refusal; one that finds nothing in its place says what it did.
   *
   * The reload that follows is a second window, and the question is asked
   * again when it lands. Since #149 the list stays drawn while a reload is out
   * - blanking it took down whatever form was open, and what had been typed
   * went with it - so a pencil can be pressed before the answer is back. The
   * banner is set after the reload, and only when nothing has opened since the
   * save was sent; a removal asks the same of its own banner. The rows are in
   * `149a-reload-keeps-the-open-form.spec.js`.
   * `Departments.js` carries the reasons.
   */
  const showing = useRef(null)

  const save = async text => {
    const sent = showing.current
    setBusy(true)
    setNotice(null)
    try {
      await saveEntry(sectionId, {
        clo_id: clo.clo_id,
        detail_type: editing,
        detail_text: text,
      })
      const written = labelOf(editing)
      const mine = showing.current === sent
      if (mine) {
        setEditing(null)
      }
      const drawing = onScreen.current
      const reloaded = await drawing(() => onScreen.current === drawing)
      if (reloaded && showing.current === sent)
        setNotice({ error: false, message: `บันทึก${written}แล้ว` })
    } catch (error) {
      if (showing.current === sent && !error.expired)
        setNotice({ error: true, message: error.message })
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    const sent = showing.current
    setBusy(true)
    setNotice(null)
    const removed = labelOf(removing.detail_type)
    try {
      await deleteEntry(sectionId, removing.entry_id)
      setRemoving(null)
      const drawing = onScreen.current
      const reloaded = await drawing(() => onScreen.current === drawing)
      if (reloaded && showing.current === sent)
        setNotice({ error: false, message: `ลบ${removed}แล้ว` })
    } catch (error) {
      // The dialog closes either way, for AchievementCriteria's reason: a
      // dialog over a banner hides it, and the same button pressed again
      // cannot do anything different.
      setRemoving(null)
      if (!error.expired) setNotice({ error: true, message: error.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <ContentMotionDIV className={`space-y-4 ${CARD}`}>
      <Notice notice={notice} />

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
              แผนการปรับปรุงอย่างต่อเนื่อง
            </ContentTitle>
            {/* The line break falls before และ, where a space belongs: JSX
                joins two lines with one space, and Thai does not space inside
                a word. */}
            <p className="mt-2 text-sm text-slate-500">
              ปีการศึกษา {data.offering.academic_year} ·
              ทุกกลุ่มเรียนของรายวิชานี้ในปีการศึกษาเดียวกันใช้แผนเดียวกันนี้
              และปีการศึกษาอื่นมีแผนของตัวเอง
            </p>
          </div>

          {data.clos.length === 0 ? (
            <div
              role="status"
              className={EMPTY_BOX}
            >
              <p className="text-sm font-medium text-slate-600">
                รายวิชานี้ยังไม่ได้กำหนดผลการเรียนรู้ จึงยังไม่มีอะไรให้ปรับปรุง
              </p>
              <p className="mt-1 text-xs text-slate-400">
                กำหนดผลการเรียนรู้ที่หน้า ผลการเรียนรู้รายวิชา ก่อน
              </p>
            </div>
          ) : (
            <>
              {/* Wide enough for the longest outcome this curriculum holds.
                  At `sm:max-w-md` the walk found CLO-3 cut at
                  …ในการเขียนโปรแกร — a native <select> clips without an
                  ellipsis, so a truncated option reads as a typo rather than
                  as an overflow, and the closed box is the only place the
                  chosen outcome is spelled out. */}
              <label className="block sm:max-w-3xl">
                <span className="mb-1 block text-sm text-gray-500">
                  ผลการเรียนรู้ที่กำลังเขียนถึง
                </span>
                <select
                  value={cloId}
                  onChange={event => {
                    // A different outcome is a different opening of this screen, even
                    // with no form open on it - what a save still out was sent from is
                    // gone whichever way the person left it (#146).
                    showing.current = {}
                    setCloId(event.target.value)
                    setEditing(null)
                  }}
                  aria-label="ผลการเรียนรู้ที่กำลังเขียนถึง"
                  className="w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm text-gray-900"
                >
                  {data.clos.map(candidate => (
                    <option key={candidate.clo_id} value={candidate.clo_id}>
                      {candidate.clo_number} · {candidate.clo_detail}
                    </option>
                  ))}
                </select>
              </label>

              {/* Two thirds beside the reference panel, and the whole width
                  when there is none — the walk found the sections sitting in
                  two thirds of the page with the remaining third empty, which
                  reads as a panel that failed to load rather than as one that
                  was never offered. The grid columns are the panel's, so they
                  are declared where the panel is. */}
              <div
                className={`grid gap-4 ${data.previous ? 'lg:grid-cols-3' : ''}`}
              >
                <div
                  className={`space-y-4 ${data.previous ? 'lg:col-span-2' : ''}`}
                >
                  {SECTIONS.map(section => (
                    <EntrySection
                      key={section.type}
                      cloNumber={clo?.clo_number}
                      label={section.label}
                      hint={section.hint}
                      entry={entries[section.type]}
                      editing={editing === section.type}
                      busy={busy}
                      onEdit={() => {
                        showing.current = {}
                        setEditing(section.type)
                      }}
                      onCancel={() => {
                        // ยกเลิก does not write this: a form closing is nobody taking the
                        // screen, and a save still out is owed its sentence (#146).
                        setEditing(null)
                      }}
                      onSubmit={save}
                      onRemove={() => setRemoving(entries[section.type])}
                    />
                  ))}
                </div>

                {/* Drawn only where there is an earlier year somebody wrote in
                    — #40's lesson, applied before it could be repeated. A
                    panel that opens onto nothing is a control that answers
                    nothing, and no assertion here would have noticed. */}
                {data.previous && (
                  <aside
                    aria-label={`แผนของปีการศึกษา ${data.previous.academic_year}`}
                    className="h-fit rounded-xl border border-gray-200 bg-slate-50 p-4"
                  >
                    <h2 className="font-medium text-gray-900">
                      ปีการศึกษา {data.previous.academic_year}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-400">
                      บันทึกของรอบก่อนหน้า สำหรับอ้างอิงขณะเขียนรอบนี้
                    </p>

                    {reference.length === 0 ? (
                      <p className="mt-3 text-sm text-slate-500">
                        ปีการศึกษา {data.previous.academic_year} ไม่มีบันทึกของ{' '}
                        {clo?.clo_number}
                      </p>
                    ) : (
                      <dl className="mt-3 space-y-3">
                        {reference.map(entry => (
                          <div key={entry.entry_id}>
                            <dt className="text-xs font-medium text-slate-500">
                              {labelOf(entry.detail_type)}
                            </dt>
                            <dd className="mt-0.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                              {entry.detail_text}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </aside>
                )}
              </div>
            </>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        title="ลบบันทึกของแผนการปรับปรุง"
        message={
          removing
            ? `ต้องการลบ${labelOf(removing.detail_type)}ของ ${removing.clo_number} ในปีการศึกษา ${data?.offering.academic_year} หรือไม่ ทุกกลุ่มเรียนของรายวิชานี้จะไม่เห็นข้อความนี้อีก`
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
