import { useCallback, useEffect, useRef, useState } from 'react'

import ConfirmDialog from '../components/ConfirmDialog'
import ImportPanel from '../components/ImportPanel'
import PageHeader from '../components/PageHeader'
import Notice from '../components/Notice'
import RowAction, { RowActions } from '../components/RowAction'
import {
  alsoOutside,
  outsideFilter,
  someImportedOutside,
  SOME_IMPORTED_OUTSIDE,
} from '../lib/outsideTheFilter'
import Pager from '../components/Pager'
import FormDialog from '../components/FormDialog'
import ProgramSubjectForm from '../components/programSubjects/ProgramSubjectForm'
import {
  createProgramSubject,
  deleteProgramSubject,
  getProgramSubject,
  importProgramSubjects,
  importTemplate,
  listProgramSubjects,
  listReachablePrograms,
  updateProgramSubject,
} from '../api/programSubjects'
import { programNamed } from '../lib/unitNamed'
import { FaBook } from 'react-icons/fa'
import ContentTitle, { CARD } from '../components/ContentTitle'
import { TABLE_HEAD } from '../lib/tableHead'

/** The delivered screen's title icon (#309). */
const TITLE_ICON = FaBook

/**
 * รายวิชาในหลักสูตร — ticket #18.
 *
 * Which subjects a หลักสูตร is made of, and whether each is บังคับ or เลือก.
 * This is the first screen the กรรมการหลักสูตร owns; the two administrators
 * above them reach it too, over the programmes they hold, and neither is told so
 * by this file — the server filters the list and refuses the writes, and what
 * arrives is simply what that account may see (ADR-0002).
 *
 * The programme filter is the same control ข้อมูลรายวิชา draws for departments
 * and for the same two readings: a committee member reaches one programme and is
 * shown its name rather than a dropdown whose every option returns the same
 * rows, and the row stays on the screen either way so it always says which
 * curriculum is being read.
 *
 * The list shows pairings that have been switched off as well as current ones,
 * deliberately: this is the screen one is switched back on from, and it is the
 * only way back — the pair is the key, so placing the same subject again would
 * collide with the row that is already there.
 *
 * Taking a subject out asks first, and may come back having done something else.
 * A pairing nothing points at is deleted; one an Offering points at — and
 * through it the CLOs, the weighting scheme and every mark recorded under them —
 * is switched off instead, and the banner says which happened.
 */

const PAGE_SIZE = 10

const TYPES = { required: 'วิชาบังคับ', elective: 'วิชาเลือก' }

/**
 * What a read of this list is *of*, which is what a sentence handed to
 * `waiting` names - #205. `Departments.js` carries the reasons.
 */
const readOf = (page, program) => `${page}:${program}`

/**
 * `load`'s third answer - #209. `Departments.js` carries the reasons: a read
 * that is told the page it asked for no longer exists has neither drawn nor
 * been refused, and a caller with a sentence hands it over rather than saying
 * it over a page about to be replaced.
 */
const HANDED_ON = 'handed-on'

export default function ProgramSubjects() {
  const [page, setPage] = useState(1)
  /**
   * The curriculum picked, and the curriculum shown - 17 พ.ย. 2569.
   *
   * The owner's answer: the work is done one curriculum at a time, so the
   * table has no หลักสูตร column and the filter has no *ทุกหลักสูตร* - the
   * shape `Rubrics.js` took with #276, whose block carries the reasons. What
   * the person picked while it is still in reach, and the first curriculum
   * otherwise, so `program` is never empty once the curricula are read.
   */
  const [chosen, setChosen] = useState('')
  const [data, setData] = useState({ program_subjects: [], total: 0 })
  const [programs, setPrograms] = useState([])
  // Whether the curricula have been asked about yet, answered or refused. The
  // list is not read before then: with nothing picked it would be the list of
  // every curriculum in reach, drawn for a moment and then replaced.
  const [poolRead, setPoolRead] = useState(false)
  const program = programs.some(entry => entry.program_id === chosen)
    ? chosen
    : programs[0]?.program_id ?? ''
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(null)
  // The form dialog's own refusal - #322, #319's shape (`Departments.js`
  // carries the reasons, and #307's answer on `Users.js` is where it comes
  // from). Cleared by the effect beside `formShown` when the dialog goes.
  const [refused, setRefused] = useState(null)
  // The import window, opened by นำเข้า… in the bar (#270).
  const [importing, setImporting] = useState(false)
  const [editing, setEditing] = useState(null)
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
   * 28 November 2569 (#336), which `FormDialog` asks every screen from #321
   * on to hand it: Escape is inert only while *this* dialog's save is out.
   * `Departments.js` carries the reasons.
   */
  const [savingOf, setSavingOf] = useState(null)

  const report = useCallback(error => {
    // A 401 already raises the shell's dialog; saying it again here would put a
    // banner behind that dialog.
    if (!error.expired) setNotice({ error: true, message: error.message })
  }, [])

  /**
   * A sentence waiting for the read that will draw what it is about - #152.
   * `Departments.js` carries the reasons.
   */
  const waiting = useRef(null)

  /**
   * #68 - the answer that is drawn is the answer to the request the screen is
   * still on; without the flag the answer that **arrives** last wins rather
   * than the one asked for last. The rule, the three rows that prove it, and
   * why fifteen panels repeat it rather than share one hook, are written on
   * `frontend/src/pages/Students.js`.
   */
  const load = useCallback(async isCurrent => {
    // Not before the curricula are known, for `poolRead`'s reason (17 พ.ย. 2569).
    if (!poolRead) return true
    // Which read this is, for the sentence that may be waiting for it - #205.
    const key = readOf(page, program)
    setLoading(true)
    // Whether this read handed the page on rather than drawing it - #209. The
    // sentence that was waiting for it belongs to the read that follows, so the
    // `finally` below must not clear it.
    let handedOn = false
    try {
      const answer = await listProgramSubjects({ page, per_page: PAGE_SIZE, program_id: program })
      if (isCurrent()) {
        // #209 - the owner's answer of 19 ตุลาคม 2569: whether the page the
        // person is on still exists is the server's to say, not this screen's,
        // and the answer carries `total`. Paged by the size the server says it
        // used, because a mutant that swaps that for `PAGE_SIZE` is invisible
        // wherever the two agree (#117). Nothing is drawn in that case:
        // drawing it would paint an empty page and the sentence over it before
        // the correction lands. `Departments.js` carries the measurement.
        const size = answer.per_page || PAGE_SIZE
        const lastPage = Math.max(1, Math.ceil(answer.total / size))
        if (answer.page > lastPage) {
          handedOn = true
          if (waiting.current && waiting.current.of === key) {
            waiting.current = { of: readOf(lastPage, program), said: waiting.current.said }
          }
          setPage(lastPage)
          return HANDED_ON
        }
        setData(answer)
        // #337 - the refusal wins, as #203's rule, which the owner gave to the
        // dialog screens of #319-#334 (#322): a refusal that landed while the
        // form dialog covered the banner has been read by nobody. The sentence
        // is read out of the ref before the updater, because the `finally`
        // below clears the ref before React runs it.
        if (waiting.current && waiting.current.of === key) {
          if (formShown.current) {
            waiting.current = { ...waiting.current, held: true }
          } else {
            const said = waiting.current.said
            setNotice(shown => (shown?.error ? shown : said))
          }
        }
      }
      // Whether it drew, for a handler that has a sentence to say - #203. It
      // answers *the read was not refused* and not *the screen is still the one
      // that asked*, which is the caller's own second clause (#202).
      return true
    } catch (error) {
      if (isCurrent()) report(error)
      return false
    } finally {
      if (isCurrent()) {
        setLoading(false)
        // A read the screen still wants has landed, so whatever was waiting
        // has either just been said above or is about a list that is no
        // longer on the screen. A read that was superseded takes nothing
        // away: the sentence it would have thrown out belongs to the read
        // that replaced it - #205.
        //
        // A read that handed the page on is the same case one step along: the
        // sentence it was given has just been re-keyed for the read it handed
        // to, so clearing here would throw away a sentence nothing else will
        // say - #209.
        // #246, 29 ตุลาคม 2569 - unless it is held for a form to close,
        // the one case where a landed read has drawn nothing to put a sentence
        // over. The effect beside `formShown` owns a held one from here on.
        if (!handedOn && !waiting.current?.held) waiting.current = null
      }
    }
  }, [page, program, report, poolRead])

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
   * reasons.
   */
  const onScreen = useRef(load)
  useEffect(() => {
    onScreen.current = load
  }, [load])

  /**
   * Whether a form is drawn in place of the list, readable after an await -
   * #246, 29 ตุลาคม 2569.
   *
   * The return below draws the form **or** the table and never both, so a read
   * that lands while one is open has drawn nothing a waiting sentence is about,
   * and the sentence waits for a list to be true of. `load` cannot read
   * `editing` itself: in its dependency list it would rebuild the loader at
   * every press of the opener and the effect above would fetch the list again
   * for each one, and out of the list the closure would see the first render's
   * value (#201). So it is mirrored into a ref the way `onScreen` mirrors
   * `load` just above. `frontend/src/pages/Plos.js` carries the measurement the
   * owner's answer rests on and what this ref is *of* (#185, #207).
   */
  // #322 (29 November 2569): the docblock above was written while the form was
  // drawn in place of the list. The list is drawn under the form dialog now,
  // behind a cover nobody can read through, so *a form is shown* still means
  // *the list the sentence is about is not in front of anybody* - the same
  // reason by another mechanism, as #319 dated it in `Departments.js`.
  const formShown = useRef(false)
  useEffect(() => {
    formShown.current = Boolean(editing)
    // #322 - the dialog's own refusal goes with the dialog (#307's shape).
    if (!editing) setRefused(null)
  }, [editing])

  // The save's refusal, in the dialog while it is open and on the page once it
  // has gone - #322, #319's shape (`Departments.js`).
  const refuse = error => {
    if (!formShown.current) return report(error)
    if (!error.expired) setRefused({ error: true, message: error.message })
  }

  /**
   * The held sentence, said when the list comes back - #246.
   *
   * A held sentence whose read is no longer the one the screen is on is owed to
   * nobody and goes without being said, which is the same half of the key rule
   * `load` applies above (#205). That clause is **structurally unreachable**
   * here on 29 ตุลาคม 2569 and is written for the day it is not: the pager
   * and the filters are drawn in the branch the form replaces, so nothing can
   * move the key while a form is open. A control drawn outside that branch
   * would move it, and that is the condition that re-dates this.
   * Re-dated by #322 (29 November 2569), as #319 re-dated `Departments.js`':
   * the pager and the filters are drawn now, under the form dialog's cover,
   * which takes the pointer and keeps the focus inside the box - still
   * unreachable, by the cover rather than by the branch.
   *
   * The clearing here is the whole of it, the `finally` in `load` having stopped
   * clearing a held one: a sentence nothing clears is not a sentence that is
   * lost, it is one the next read says over a list it is not about (#205, #137).
   */
  useEffect(() => {
    if (editing) return
    const held = waiting.current
    if (!held?.held) return
    // #337 - the refusal wins here too, for the same reason as in `load`.
    // Untested, 29 November 2569 (#339): as on `Subjects.js`, no row comes
    // this way - a refusal and a held sentence would both have to land inside
    // one opening of the form, and whether an import can be the other half
    // was not measured. Not shown unreachable, so the clause stays.
    if (held.of === readOf(page, program)) {
      setNotice(shown => (shown?.error ? shown : held.said))
    }
    waiting.current = null
  }, [editing, page, program])

  /**
   * The page the pager is on now - #206. A removal steps the page back only
   * while the pager is still on the page that lost its last row; `onScreen`
   * above answers which read, this answers where from.
   * `frontend/src/pages/Departments.js` carries the reasons and the
   * measurement.
   */
  const onPage = useRef(page)
  useEffect(() => {
    onPage.current = page
  }, [page])

  /**
   * The ref that counted the list in front of the person - removed on
   * 19 ตุลาคม 2569 by the owner's answer to #209.
   *
   * It held the count of the list that was **drawn** and the key of the read
   * that drew it, and `confirmRemoval` decided the step back from it. A count
   * of a drawing is stale against the database the moment a second writer
   * commits, with nothing on this screen moving, so no reading here could
   * answer *how many rows has that page now*. The question went to the server,
   * which answers every read with `total`.
   *
   * `docs/lessons.md` §#207 and §#209, `docs/acceptance/14-departments.md`
   * §#207 and §#209 and `mutation/207-the-rows-the-step-back-counts.py`
   * carry the reasoning and which mutants went. `onPage` above stays: the
   * sentence a removal hands over is still keyed for wherever the person now
   * is (#206).
   */

  // The programmes in reach, fetched once: what this account covers is a
  // property of the grant and does not change with the page being looked at.
  // Used three times — as the pool the form's picker draws from, as the
  // filter's options, and, since 17 พ.ย. 2569, to choose which curriculum the
  // list is of. Until then it also named the programme each row sat in, in a
  // column the one-curriculum list no longer has. A refusal lets the list be
  // asked as well, for Rubrics.js's reason: the list's own refusal is the
  // sentence the person reads.
  useEffect(() => {
    let cancelled = false
    listReachablePrograms()
      .then(({ programs: reachable }) => {
        if (!cancelled) {
          setPrograms(reachable)
          setPoolRead(true)
        }
      })
      .catch(error => {
        report(error)
        if (!cancelled) setPoolRead(true)
      })
    return () => {
      cancelled = true
    }
  }, [report])

  /**
   * Which press of แก้ไข the form was last asked for - #139. แก้ไข makes a new
   * ask, and เพิ่มรายวิชา, นำออก and the import say none; a read overtaken by any of them
   * draws neither its form nor its refusal, though the list is still reloaded.
   * `Departments.js` carries the reasons.
   */
  const asked = useRef(null)

  /**
   * The last thing that opened on this screen - #146, arriving here with #202.
   *
   * เพิ่มรายวิชา and แก้ไข write it, แก้ไข at the press for #139's
   * reason; ยกเลิก, นำออก and the import do not. What needs it here is
   * `confirmRemoval`: the question `ConfirmDialog` asks trapped no focus until
   * 18 ตุลาคม 2569 (#204, contained by #217 that day), so both of those controls
   * answered to Enter from under it while the removal was out, and are an
   * ordinary click after ยกเลิก since. `Plos.js` carries why this screen had no such ref until now, and
   * `Departments.js` the reasons.
   */
  const showing = useRef(null)

  // Read afresh rather than editing the row the table happens to be holding.
  const openEditor = async pair => {
    const ask = {}
    asked.current = ask
    showing.current = ask
    setNotice(null)
    setReading(true)
    try {
      const { program_subject: current } = await getProgramSubject(
        pair.program_id,
        pair.subject_id
      )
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
   * too - 28 ตุลาคม 2569. Until this ticket `ProgramSubjectForm` gave ยกเลิก
   * `disabled={busy}`, so nothing could take the screen while a save was out
   * and the guard would have been a clause no row could reach (#97, measured
   * 11 October 2569 for #202). `Plos.js` carries the reasons and the condition
   * that expired.
   */
  const save = async draft => {
    const sent = showing.current
    setWriting(true)
    setSavingOf(sent)
    try {
      if (editing?.subject_id) {
        await updateProgramSubject(editing.program_id, editing.subject_id, draft)
      } else {
        await createProgramSubject(draft)
      }
      if (showing.current === sent) setEditing(null)
      // No marker for `sentences-after-a-move.js` any more: since #209 this
      // function says no sentence after its await to ask about, and a marker
      // that outlives the gap it documented is an exemption (#141). What that
      // marker claimed - that nothing can take the screen while this save is
      // out - stopped being true on 28 ตุลาคม 2569, which is why the lines
      // below ask (#242).
      // #247, 29 ตุลาคม 2569 - the owner's answer ข้อ จ. The หลักสูตร field is open
      // on an add, so this save can write a row into a curriculum the table is not
      // filtered to; the read that says the sentence is the table's, so it would
      // stand over a list without the row. `lib/outsideTheFilter.js` carries the
      // measured population of seven screens and why the sentence is shared.
      const outside = outsideFilter(program, draft.program_id)
      const said = { error: false, message: alsoOutside('บันทึกข้อมูลเรียบร้อยแล้ว', outside) }
      // #203 - the sentence waits for the read that draws it, and #209 has it
      // handed over before the await: only `load` learns that the page has gone
      // past the end, and only `load` can re-key the sentence for the read it
      // hands to, which is what the read compares (#205). `Departments.js`
      // carries the reasons.
      // #242 - and only if the screen is still the one that asked. The key
      // answers *which page and which curriculum this sentence is about* and
      // not *was this form replaced by another one*, both being the same on
      // either side of a ยกเลิก (#205, #207).
      if (showing.current === sent) {
        waiting.current = { of: readOf(onPage.current, program), said }
      }
      const drawing = onScreen.current
      await drawing(() => onScreen.current === drawing)
    } catch (error) {
      if (showing.current === sent) refuse(error)
    } finally {
      setWriting(false)
      setSavingOf(of => (of === sent ? null : of))
    }
  }

  // The sentence belongs to the screen that was asked - #202. Only the sentence
  // is asked about: the dialog closes, the page steps back and the list is
  // reloaded whichever way the comparison goes (#131). `Departments.js` carries
  // the reasons.
  const confirmRemoval = async () => {
    const sent = showing.current
    setWriting(true)
    try {
      const answer = await deleteProgramSubject(removing.program_id, removing.subject_id)
      const deactivated = Boolean(answer?.deactivated)
      setRemoving(null)
      const said = {
        error: false,
        message: deactivated
          ? 'รายวิชานี้มีการเปิดสอนหรือข้อมูลอื่นอ้างอิงอยู่ ระบบจึงปิดการใช้งานแทนการลบ ข้อมูลเดิมยังเรียกดูได้'
          : 'นำรายวิชาออกจากหลักสูตรเรียบร้อยแล้ว',
      }
      // The last row of the last page having gone, staying on that page shows an
      // empty table and reads as "there are none". Stepping back is a change of
      // page and the effect fetches it; calling `load` here as well would race it
      // with a second request for the page just left. A deactivation removes
      // nothing from the list, so it never steps back.
      // #207 - how many rows the page this removal was sent from was showing. The
      // live ref answers that only while the pager is still on it; once the
      // person has moved, the list in front of them is another page's and the
      // render's own count is the only reading of the page they left there is.
      // `Departments.js` carries the reasons.
      // **The owner's answer, 19 ตุลาคม 2569 (#209): this handler no longer
      // decides anything about the page.** It re-reads the page the person is
      // standing on, and `load` asks the server the one question that is
      // answerable there - *does the page I asked for still exist* - handing
      // the page on when it does not. A deactivation needs no clause of
      // its own any more: it takes nothing out of the list, so the page it was
      // sent from is still there and nobody moves. `Departments.js` carries the
      // measurement and what went with `onRows`.
      //
      // The sentence is therefore always handed over rather than said here:
      // the read that draws the list says it, keyed on that read, and if that
      // read is refused the refusal wins and `load` clears it (the owner's
      // decision of 10 October 2569, #152).
      // No marker for `swallowed-refusals.js` any more: since #209 this function
      // says no sentence for that census to ask about, and a marker that
      // outlives the gap it documented is an exemption (#141). The read that
      // draws says the sentence, keyed on itself (#205, #208).
      if (showing.current === sent) {
        waiting.current = { of: readOf(onPage.current, program), said }
      }
      const reader = onScreen.current
      await reader(() => onScreen.current === reader)
    } catch (error) {
      setRemoving(null)
      report(error)
    } finally {
      setWriting(false)
    }
  }

  return (
    <div className={`space-y-6 ${CARD}`}>
      {/* #322: behind the form dialog's cover while it is open, so the
          dialog draws its own save's refusal and what lands here meanwhile
          is read once it closes - #319's shape. */}
      {!editing && <Notice notice={notice} />}

      {/* #322, `docs/ui-consistency.md` rule 8 (27 November 2569): the form is
          a dialog over the list, no longer drawn in its place. */}
      {editing && (
        <FormDialog
          title={editing.subject_id ? 'แก้ไขรายวิชาในหลักสูตร' : 'เพิ่มรายวิชาเข้าหลักสูตร'}
          notice={refused}
          saving={savingOf !== null && savingOf === showing.current}
          onCancel={() => setEditing(null)}
        >
        <ProgramSubjectForm
          value={editing}
          programs={programs}
          defaultProgram={program}
          busy={busy}
          onSave={save}
          onCancel={() => {
            // #322 - ยกเลิก no longer clears the page's notice (#307's answer,
            // #319's shape): what is in it landed while the dialog was open
            // and is read now.
            setEditing(null)
          }}
        />
        </FormDialog>
      )}

      {/* #322: the list is drawn under the dialog now, not instead of it; the
          fragment and its indentation are kept so the mutants quoting this
          block still find it (#189). */}
      <>
          <PageHeader
            heading={<ContentTitle icon={TITLE_ICON}>รายวิชาในหลักสูตร</ContentTitle>}
            importLabel="นำเข้ารายวิชา"
            onImport={() => setImporting(true)}
            addLabel="เพิ่มรายวิชา"
            onAdd={() => {
              asked.current = null
              showing.current = {}
              setNotice(null)
              setEditing({})
            }}
          >
            {/* A picker when there is a choice to make, and a statement of
                where one is when there is not — ข้อมูลรายวิชา's control, for
                ข้อมูลรายวิชา's reasons. A กรรมการหลักสูตร reaches one
                programme and is shown which.
                Since 16 พ.ย. 2569 an account reaching one curriculum is shown
                nothing - the owner's answer: the work is done one department at
                a time, so the name told nobody anything (Rubrics.js, the same day). */}
            {programs.length > 1 && (
              <label className="flex items-center gap-2 text-sm text-slate-600">
                หลักสูตร
                <select
                  value={program}
                  onChange={event => {
                    // Back to the first page: page 3 of the faculty's
                    // curricula is rarely a page of one programme's.
                    setPage(1)
                    setChosen(event.target.value)
                  }}
                  className="rounded-lg border border-gray-300 p-2 text-sm text-gray-900"
                >
                  {programs.map(entry => (
                    <option key={entry.program_id} value={entry.program_id}>
                      {programNamed(entry)}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </PageHeader>

          <ImportPanel
            open={importing}
            onClose={() => setImporting(false)}
            title="นำเข้ารายวิชาในหลักสูตรจากไฟล์"
            subtitle="ดาวน์โหลดแบบฟอร์ม กรอกข้อมูล แล้วอัปโหลดกลับ หากมีแถวใดผิดพลาดระบบจะไม่บันทึกรายการใดเลย"
            templateName="program-subjects-template.csv"
            target="program-subjects"
            fetchTemplate={importTemplate}
            send={importProgramSubjects}
            onImported={result => {
              // #252, 30 ตุลาคม 2569 - the owner's answer ข้อ ง. The rows a file
              // makes take their keys from the file, so an import writes outside
              // this table's filter exactly as an *add* does, and the panel's own
              // green line is in another module and says nothing about it. The
              // screen is the only place that knows what its table is filtered
              // to, so the screen says it, out of the answer the panel now hands
              // over. Handed to `load` rather than said here, which is the rule
              // the save above follows (#238, #203): the sentence is keyed for
              // the list it is about - page one, where the reload is going - and
              // `load` is the only thing that says it.
              const outside = someImportedOutside(
                program,
                result?.program_subjects?.map(row => row.program_id),
              )
              if (outside) {
                waiting.current = {
                  of: readOf(1, program),
                  said: { error: false, message: SOME_IMPORTED_OUTSIDE },
                }
              }
              // Going to page one is a change the effect fetches; asking `load`
              // as well would ask from the page being left, and the two answers
              // would race - #68. Only the branch already on page one, where
              // nothing refetches, reloads by hand.
              const drawing = onScreen.current
              if (page === 1) drawing(() => onScreen.current === drawing)
              else setPage(1)
            }}
            onStart={() => {
              asked.current = null
              setNotice(null)
            }}
            onError={report}
          />

          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className={TABLE_HEAD}>
                <tr>
                  <th className="px-4 py-2">รหัสวิชา</th>
                  <th className="px-4 py-2">ชื่อวิชา</th>
                  <th className="px-4 py-2">หน่วยกิต</th>
                  <th className="px-4 py-2">ประเภท</th>
                  <th className="px-4 py-2">สถานะ</th>
                  <th className="px-4 py-2 text-center">ดำเนินการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      กำลังโหลด…
                    </td>
                  </tr>
                )}
                {!loading && data.program_subjects.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      ยังไม่มีรายวิชาในหลักสูตรนี้
                    </td>
                  </tr>
                )}
                {!loading &&
                  data.program_subjects.map(pair => (
                    <tr key={`${pair.program_id} ${pair.subject_id}`}>
                      <td className="px-4 py-2 font-medium text-gray-900">{pair.subject_id}</td>
                      <td className="px-4 py-2">
                        {pair.subject_name_th}
                        <span className="block text-xs text-slate-500">
                          {pair.subject_name_en}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-slate-500">{pair.credits}</td>
                      <td className="px-4 py-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs ${
                            pair.subject_type === 'required'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {TYPES[pair.subject_type] ?? pair.subject_type}
                        </span>
                      </td>
                      <td className="px-4 py-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs ${
                            pair.is_active
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-200 text-gray-700'
                          }`}
                        >
                          {pair.is_active ? 'ใช้งานอยู่' : 'ปิดใช้งาน'}
                        </span>
                      </td>
                      <td className="px-4 py-2">
                        <RowActions>
                          <RowAction
                            kind="edit"
                            label="แก้ไข"
                            onClick={() => openEditor(pair)}
                          />
                          <RowAction
                            kind="remove"
                            label="นำออก"
                            onClick={() => {
                              asked.current = null
                              setNotice(null)
                              setRemoving(pair)
                            }}
                          />
                        </RowActions>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <Pager
            page={page}
            shown={data.page}
            total={data.total}
            perPage={PAGE_SIZE}
            onPage={setPage}
            busy={busy}
          />
      </>

      <ConfirmDialog
        open={Boolean(removing)}
        title="ยืนยันการนำรายวิชาออกจากหลักสูตร"
        message={
          removing
            // label-code: the question names the subject about to be removed, where two of them
            // sharing a name is the whole reason its code is in the sentence (#93). The programme
            // is named and not coded since #294 - a subject code stays, an organisation unit's goes
            ? `ต้องการนำรายวิชา ${removing.subject_id} ${removing.subject_name_th} ออกจากหลักสูตร${
                programs.find(entry => entry.program_id === removing.program_id)
                  ?.program_name_th ?? ` ${removing.program_id}`
              } ใช่หรือไม่ หากมีการเปิดสอนหรือข้อมูลอื่นอ้างอิงอยู่ ระบบจะปิดการใช้งานให้แทนการลบ`
            : ''
        }
        confirmLabel="นำออกจากหลักสูตร"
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
