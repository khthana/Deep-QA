import { useCallback, useEffect, useRef, useState } from 'react'

import ConfirmDialog from '../components/ConfirmDialog'
import CopyTermPanel from '../components/offerings/CopyTermPanel'
import FormDialog from '../components/FormDialog'
import Notice from '../components/Notice'
import PageHeader from '../components/PageHeader'
import RowAction, { RowActions } from '../components/RowAction'
import { alsoOutside, outsideFilter } from '../lib/outsideTheFilter'
import OfferingForm from '../components/offerings/OfferingForm'
import Pager from '../components/Pager'
import SectionsPanel from '../components/offerings/SectionsPanel'
import { termLabel } from '../components/offerings/terms'
import {
  assignTeachers,
  copyTerm,
  createOffering,
  createSection,
  deleteOffering,
  deleteSection,
  getOffering,
  listOfferings,
  listReachablePrograms,
  listTerms,
  updateSection,
} from '../api/offerings'
import { programNamed } from '../lib/unitNamed'
import { FaBookOpen } from 'react-icons/fa'
import ContentTitle, { CARD } from '../components/ContentTitle'
import { TABLE_HEAD } from '../lib/tableHead'

/** The delivered screen's title icon (#309). */
const TITLE_ICON = FaBookOpen

/**
 * การเปิดรายวิชาในภาคการศึกษา — ticket #23.
 *
 * Which of a หลักสูตร's subjects run in a given term, split into กลุ่มเรียน, each
 * given to ผู้สอน. This is the only screen the กรรมการหลักสูตร holds alone —
 * every other role, Faculty Admin included, is refused at the server, and the
 * sidebar offers the entry to that role only. Nothing in this file checks a
 * role: what arrives is what that account may see (ADR-0002).
 *
 * It is the point at which everything on the Teacher side becomes reachable. A
 * teacher's dashboard is the sections assigned here and nothing else, so an
 * Offering nobody opened is a teacher with an empty screen.
 *
 * ## Two views, one page
 *
 * The list is the term being planned; opening a row goes to that Offering's
 * sections. They are one page rather than two routes for the same reason #18's
 * editor is: the section list is only ever reached from the row above it, and a
 * URL for it would be a URL somebody could arrive at holding an Offering they
 * no longer have.
 *
 * ## The three filters
 *
 * หลักสูตร, ปีการศึกษา and ภาคการศึกษา. The programme is the same control
 * ข้อมูลรายวิชา draws for departments and for the same reason — a committee
 * member reaches one programme and is shown its name rather than a dropdown
 * whose every option returns the same rows. The other two are the term, and the
 * screen is almost always being read one term at a time.
 *
 * **Two filters since 17 พ.ย. 2569** - the owner's answers in #279. The list is of one
 * curriculum and one term at a time: no ทุกหลักสูตร, ทุกปี or ทุกภาค, and no
 * column for any of the three. The term is one picker written `ภาค/ปี`, whose
 * options the server gives per curriculum (`/api/offerings/terms`): every term
 * the curriculum ran, plus the current term and the next, newest first. The
 * screen opens on the first curriculum and on the current term, which is the
 * server's and never this browser's clock (`teaching.js` says why). There is no
 * ภาคฤดูร้อน (migration 0010).
 *
 * ## What a removal means here
 *
 * Not what it means on the four screens above. There is no switching off: an
 * Offering records a term that ran, and a term with enrolled students cannot be
 * made not to have run. So a removal either happens or is refused with a message
 * about what depends on it, the dialog says which is likely before the button is
 * pressed — the section rows carry their enrolment counts — and the banner says
 * what actually happened.
 *
 * ## What the copy panel assumes
 *
 * *Since 17 พ.ย. 2569 this section is a record (#54): the programme is never blank
 * (#279), so the copy always targets the programme the list shows, and the
 * condition below cannot arise.*
 *
 * That the person using it reaches one programme. The panel sends the filter's
 * programme, and for a committee member the filter is not a dropdown at all, so
 * it is always theirs. If `COMMITTEE` ever widens to a role that reaches several
 * — a department administrator, say — an unfiltered copy would target whichever
 * programme sorts first and quietly build a term in the wrong curriculum. The
 * server would not stop it: it checks reach, and the reach would be real. The
 * fix at that point is to make the programme a required choice on this panel
 * rather than to inherit the filter's.
 */

const PAGE_SIZE = 10

/**
 * What a read of this list is *of*, which is what a sentence handed to
 * `waiting` names - #205. `Departments.js` carries the reasons.
 */
const readOf = (page, program, year, semester) =>
  `${page}:${program}:${year}:${semester}`

/**
 * `load`'s third answer - #209. `Departments.js` carries the reasons: a read
 * that is told the page it asked for no longer exists has neither drawn nor
 * been refused, and a caller with a sentence hands it over rather than saying
 * it over a page about to be replaced.
 */
const HANDED_ON = 'handed-on'

/**
 * A section write's sentence, told which Offering it is about - #143.
 *
 * ## What was measured
 *
 * Nothing beside the panel is disabled while a section write is out:
 * กลับไปหน้ารายการ and then กลุ่มเรียนและผู้สอน of another Offering can both be
 * pressed first, and the answer then arrives over somebody else's panel. The
 * banner is deliberately not guarded against that - the sentence is about a
 * write the person made and not about the panel they are now looking at, which
 * is the decision of 1 October 2026 that `asked` is documented with - so #143
 * asked whether such a sentence is readable at all. Measured at the browser
 * seam on 21 ตุลาคม 2569, all three of its ways in do it: an accepted
 * เพิ่มกลุ่มเรียน, a refused one, and ลบกลุ่มเรียน, each on the list and over
 * another Offering's panel. `143a-a-sentence-that-names-its-offering.spec.js`
 * carries the measurement and the rows.
 *
 * **The owner's answer of 21 ตุลาคม 2569 is #143's third option: the sentence
 * is still drawn whichever panel it lands on, and it names the Offering it is
 * about.** Dropping it once another panel is open was declined because a
 * refusal that really happened would go silent and the person would believe
 * the write went through; leaving it as it was, because the repository would
 * then hold two behaviours for one decision - `ActivityScores.js` has named
 * the activity its sentence is about since 12 ตุลาคม 2569.
 *
 * ## Why the name and the term, and not the หลักสูตร
 *
 * What identifies an Offering is (หลักสูตร, รายวิชา, ปีการศึกษา, ภาคการศึกษา)
 * - ADR-0001's second tier. The term is load-bearing today: asked of the
 * database on 21 ตุลาคม 2569, `01076105` is opened in two terms, so a sentence
 * that named the subject alone would not say which of them it meant.
 *
 * The หลักสูตร is left out because no subject is placed in more than one today
 * (asked the same hour), so the subject and the term name one Offering, and a
 * fourth field is weight on a banner for nothing. **What re-dates this is a
 * subject placed in two หลักสูตร**, which the screen itself makes reachable:
 * its three filters all take a blank, so one list can hold both Offerings and
 * a person can press into either. The condition to measure is therefore the
 * database's, not the screen's.
 *
 * The subject's name and not its code, for #93's reason: a code in front of a
 * name is a label somebody chose from, and this is prose.
 */
// The term written `ภาค/ปี` since 17 พ.ย. 2569 (#279).
const aboutOffering = (offering, sentence) =>
  `${sentence} (รายวิชา ${offering.subject_name_th} ภาคการศึกษา ${termLabel(offering)})`

/**
 * A read's refusal that no list read ends, because no list read reads again
 * what it is about: the terms (`terms`, #353) and the panel read back after a
 * section write (`panel`, #354). A write ends it - the rename dialog's `keep`,
 * #348's answer ก - and a list read that lands keeps it, the owner's answers
 * of 3 December 2569 to both tickets.
 */
const outlivesTheList = shown => Boolean(shown?.terms || shown?.panel)

/**
 * Says such a refusal beside a write's refusal nobody has read rather than
 * over it (#339), the write's half under `beside` so that no landing reads it
 * as `wrote`. One said alone replaces another said alone.
 */
const saidBesideAWrite = (mark, message) => shown => {
  if (!shown?.error || shown.read || (outlivesTheList(shown) && !shown.beside)) {
    return { error: true, message, [mark]: true }
  }
  const beside = shown.beside ?? shown.wrote ?? shown.message
  return { error: true, message: `${beside} ${message}`, [mark]: true, beside }
}

export default function Offerings() {
  const [page, setPage] = useState(1)
  const [chosen, setChosen] = useState('')
  const [chosenTerm, setChosenTerm] = useState('')
  const [data, setData] = useState({ offerings: [], total: 0 })
  const [programs, setPrograms] = useState([])
  /**
   * Whether the programmes have been read - #279, 17 พ.ย. 2569, which is
   * ProgramSubjects.js's `poolRead` for Rubrics.js's reason (#276): the list is
   * of one curriculum, so it waits for the curricula rather than reading every
   * one in reach first.
   */
  const [poolRead, setPoolRead] = useState(false)
  /**
   * The term picker's answer, and which programme it is of - #279. A read of
   * another programme's terms is not this one's, so `termsRead` below asks.
   * `termsAsked` is bumped by a copy, the one write that can add a term a copy
   * may later be made from.
   */
  const [termsOf, setTermsOf] = useState(null)
  const [termsAsked, setTermsAsked] = useState(0)
  // The programme whose terms read was refused, so the list can say that and
  // not *loading* - #279 (ก) below.
  const [termsRefusedOf, setTermsRefusedOf] = useState(null)
  const [copyOpen, setCopyOpen] = useState(false)
  // The programme the list is of: the one chosen while it is still in reach,
  // and the first otherwise - the same rule as ProgramSubjects.js and
  // Rubrics.js (#276).
  const program = programs.some(entry => entry.program_id === chosen)
    ? chosen
    : programs[0]?.program_id ?? ''
  // The terms are read for a programme; with none in reach there is nothing to
  // read them for, and the list is read as it is.
  const termsRead = program === '' ? poolRead : termsOf?.of === program
  const terms = termsRead && termsOf ? termsOf.terms : []
  // The term the list is of: the one chosen while this programme offers it, and
  // the current term otherwise.
  const term =
    terms.find(entry => termLabel(entry) === chosenTerm) ?? (termsRead ? termsOf?.current : null)
  const year = term?.academic_year ?? ''
  const semester = term ? String(term.semester) : ''
  const [loading, setLoading] = useState(true)
  // #279 (ก), the owner's answer of 18 พ.ย. 2569: while this programme's terms
  // are unread, what `data` holds is the list of the programme that was left,
  // so it is not drawn under this one's name. The list says it is loading while
  // the terms are out, and draws nothing under a refusal of them - the refusal
  // is what the screen says (the terms effect's own `catch`, marked `terms` by
  // #353), and no read of the list is coming.
  const termsRefused = program !== '' && !termsRead && termsRefusedOf === program
  // A refusal outranks `loading`, which no read lowers when `load` is never let
  // past its terms - on the first opening, and after a switch made while the
  // list read was still out (review of #279 (ก), 18 พ.ย. 2569).
  const listOut = !termsRefused && (loading || (program !== '' && !termsRead))
  const listDrawn = !listOut && !termsRefused
  const [notice, setNotice] = useState(null)
  // The form dialog's own refusal - #325, #319's shape (`Departments.js`
  // carries the reasons, and #307's answer on `Users.js` is where it comes
  // from). Cleared by the effect beside `formShown` when the dialog goes.
  const [refused, setRefused] = useState(null)
  const [opening, setOpening] = useState(false)
  const [viewing, setViewing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [copied, setCopied] = useState(null)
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
  // Whether `<SectionsPanel>`'s rename dialog is up, which that panel says
  // (#343): the page's banner stands down behind it.
  const [sectionDialog, setSectionDialog] = useState(false)
  // #349 (3 December 2569, the owner's answer ก): the rename dialog opening
  // clears the banner - what is on it is in front of the person when they
  // press, and only what lands behind the cover is kept for them (#343,
  // #348). Memoised because `SectionsPanel` calls it from an effect keyed on
  // it: a new identity each render would clear the banner on every render
  // the dialog is up, refusals that landed behind it included.
  const onSectionDialog = useCallback(open => {
    if (open) setNotice(null)
    setSectionDialog(open)
  }, [])

  const report = useCallback(error => {
    // A 401 already raises the shell's dialog; saying it again here would put a
    // banner behind that dialog.
    if (!error.expired) setNotice({ error: true, message: error.message })
  }, [])

  /**
   * The same, for a refusal that belongs to one Offering - #143.
   *
   * `report` itself is not changed: a refusal of the list is about no one
   * Offering. (The list's own reads went through it until #348, 2 December
   * 2569, which wrote their refusal in `load` so as to mark it a read's.) Only a section write's two
   * refusals are named, which are the write's own and the read-back that
   * follows it, both of them about the Offering the press was made on. Since
   * #354 (3 December 2569) the read-back's is named in place, where it is said
   * beside the write's through `saidBesideAWrite`, and the write's alone comes
   * here.
   *
   * The `expired` rule is `report`'s and is kept: a 401 raises the shell's
   * dialog, and a banner behind that dialog is a sentence nobody reads.
   */
  const reportAbout = useCallback((offering, error) => {
    if (!error.expired) {
      setNotice({ error: true, message: aboutOffering(offering, error.message) })
    }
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
    // #279, 17 พ.ย. 2569 - not before the curricula and that curriculum's terms are
    // known: the list is of one of each, and a read before them would be of
    // every one.
    if (!poolRead || !termsRead) return true
    // Which read this is, for the sentence that may be waiting for it - #205.
    const key = readOf(page, program, year, semester)
    setLoading(true)
    // Whether this read handed the page on rather than drawing it - #209. The
    // sentence that was waiting for it belongs to the read that follows, so the
    // `finally` below must not clear it.
    let handedOn = false
    try {
      const answer = await listOfferings({
        page,
        per_page: PAGE_SIZE,
        program_id: program,
        academic_year: year,
        semester,
      })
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
            waiting.current = { of: readOf(lastPage, program, year, semester), said: waiting.current.said }
          }
          setPage(lastPage)
          return HANDED_ON
        }
        setData(answer)
        // #325 (30 November 2569): `listReplaced` is the sections panel's
        // alone now - the form is a dialog over the list, and #341's answer ข
        // has the banner's condition hold the claim for it - so a read that
        // lands with the dialog open says its sentence at once, under the
        // cover, and the person reads it when the dialog goes. The refusal
        // wins over it (#337): the sentence is read out of the ref before the
        // updater, because the `finally` below clears the ref first.
        // #352 (3 December 2569): the held branch drops the read's half too -
        // a read that lands under the panel has landed (`Users.js` carries the
        // way in the review found). Copied with no row, as `Students.js`' line
        // was (#350).
        if (waiting.current && waiting.current.of === key) {
          if (listReplaced.current) {
            waiting.current = { ...waiting.current, held: true }
            setNotice(shown => (shown?.wrote ? { error: true, message: shown.wrote } : shown))
          } else {
            const said = waiting.current.said
            // #350 (3 December 2569): this read landed, so the read's half of
            // #339's pair has expired and the write's stays until it is read
            // (#348's rule, applied to the pair).
            setNotice(shown => (shown?.wrote ? { error: true, message: shown.wrote } : shown))
            setNotice(shown => (shown?.error && !shown.read ? shown : said))
          }
        }
      }
      // Whether it drew, for a handler that has a sentence to say - #203. It
      // answers *the read was not refused* and not *the screen is still the one
      // that asked*, which is the caller's own second clause (#202).
      return true
    } catch (error) {
      // #348 (2 December 2569, the owner's answer ก): a read's refusal is
      // marked, so that a later read which lands drops it for its sentence.
      // #350 (3 December 2569): #339's pair - a read's refusal said beside a
      // write's that is still on the banner rather than over it, and a second
      // refused read replacing the read's half. `Departments.js` carries the
      // reasons.
      // #353 (3 December 2569): the terms read's refusal is a read's half
      // too, so a list refusal replaces it as it would a read's, and pairs
      // with the write's kept under `beside`. #354 (3 December 2569): and the
      // panel's.
      if (isCurrent() && !error.expired) {
        setNotice(shown => {
          if (!shown?.error || shown.read || (outlivesTheList(shown) && !shown.beside)) {
            return { error: true, message: error.message, read: true }
          }
          const wrote = shown.wrote ?? shown.beside ?? shown.message
          return { error: true, message: `${wrote} ${error.message}`, wrote }
        })
      }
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
        // over. The effect beside `listReplaced` owns a held one from here on.
        if (!handedOn && !waiting.current?.held) waiting.current = null
      }
    }
  }, [page, program, year, semester, poolRead, termsRead])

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
   * Whether **anything** is drawn in place of the list, readable after an await -
   * #246, 29 ตุลาคม 2569, widened to this screen's second branch by the owner's
   * two answers of 30 ตุลาคม 2569 (#250): ข, and then *keep it as a net* once
   * the measurement below refuted the diagnosis ข had been given on.
   *
   * A read that lands while the list is replaced has drawn nothing a waiting
   * sentence is about, and the sentence waits for a list to be true of. `load`
   * cannot read `opening` or `viewing` itself: in its dependency list it would
   * rebuild the loader at every press of the opener and the effect above would
   * fetch the list again for each one, and out of the list the closure would see
   * the first render's value (#201). So they are mirrored into a ref the way
   * `onScreen` mirrors `load` just above. `frontend/src/pages/Plos.js` carries
   * the measurement the owner's answer rests on and what this ref is *of*
   * (#185, #207).
   *
   * The name is the whole of #250: the other **eight** screens of the family
   * call this `formShown` and that is all theirs holds, while this one has
   * **two** branches that return instead of the table — the form and
   * `<SectionsPanel>` below. #246's mechanism read the first alone. (Eight and
   * not nine: the family is nine screens including this one, and the tenth,
   * `pages/SubjectStudents.js`, holds such a sentence over a list nothing
   * replaces and so holds no such ref at all — `grep -rln 'formShown = useRef'`
   * on 30 ตุลาคม 2569, after the two-axis review read *nine* as a claim.)
   *
   * **And the window that leaves open cannot be reached.** The ticket's way in
   * was *press ตอนเรียนและผู้สอน while the read of a cancellation is still out*;
   * a row written to build it died at the press, because the `<tbody>` draws
   * `กำลังโหลด…` in place of every row while `loading`, and `load` raises that
   * flag on its first line. Counted on 30 ตุลาคม 2569 with the read held at the
   * route, which is what a slow server does: `ตอนเรียนและผู้สอน` 0,
   * `ยกเลิกการเปิด` 0. So nothing a person can press sets `viewing` inside the
   * window, and #199 does not reach this: the system does not hold two
   * behaviours with the clock choosing, because the clock cannot choose. What is
   * left is the gap between a commit and its passive effect at `setPage(1)`
   * (`runCopy`, and `load`'s hand-on of #209), which is under one frame.
   *
   * The owner's answer that day, with that measurement in hand: **keep it, as a
   * net.** The line below changes no reachable path and no seam can put it at
   * risk (#203's ninth reading), so no mutant stands for it; what stands instead
   * is `250a`, which holds the *mechanism that closes the window* and goes red
   * the day `กำลังโหลด…` leaves the table or a way into the panel is drawn
   * outside `<tbody>`. That is the condition that re-dates the whole of #250.
   *
   * **What this does not touch is `save`**, which the ticket read as the
   * opposite decision already taken on this screen (#196). Measured on
   * 30 ตุลาคม 2569: `save` hands its sentence over, awaits the list read - which
   * is where `load` says it - and only then calls `refresh`, which is the line
   * that sets `viewing`. The sentence is therefore out of `waiting` before this
   * ref can be true of the panel, on that path and on `confirmRemoval`'s
   * cancellation path, which clears `viewing` before it hands anything over. So
   * the main path still takes the person into the panel with its sentence
   * standing, on purpose - the sentence says *ขั้นต่อไปคือเพิ่มกลุ่มเรียน* and the
   * panel is that next step - and what the unreachable window would have
   * produced is the same picture with a sentence about the **list** on it. The
   * owner was given that difference before either answer: the two are two kinds
   * of sentence, not two drawings, and *every sentence waits for the list* is
   * void on this screen, `save` never returning to the list for it to be said on
   * (#232).
   */
  //
  // #325 (30 November 2569): the form is a `FormDialog` over the list now,
  // so it no longer replaces anything and this is `<SectionsPanel>`'s alone.
  // The hold is kept for the panel and not for the dialog by #341's answer ข,
  // which takes the hold out *where the form is a dialog*: under the cover the
  // list is drawn and `{!opening && <Notice/>}` keeps the sentence off it
  // until the dialog goes, while the panel still returns instead of the list
  // and draws its own `<Notice>`. Everything above about the panel's window
  // is unchanged - unreachable, and kept as a net (`250a`).
  const listReplaced = useRef(false)
  useEffect(() => {
    listReplaced.current = Boolean(viewing)
  }, [viewing])

  // Whether the form dialog is open, readable after an await - for `refuse`
  // below, which is its only reader (#325, `Students.js`' shape).
  const formShown = useRef(false)
  useEffect(() => {
    formShown.current = opening
    // #325 - the dialog's own refusal goes with the dialog (#307's shape).
    if (!opening) setRefused(null)
  }, [opening])

  // The save's refusal, in the dialog while it is open and on the page once it
  // has gone - #325, #319's shape (`Departments.js`).
  const refuse = error => {
    if (!formShown.current) return report(error)
    if (!error.expired) setRefused({ error: true, message: error.message })
  }

  /**
   * The held sentence, said when the list comes back - #246, and since the
   * owner's answer ข of 30 ตุลาคม 2569 the panel closing is the other way back
   * (#250).
   *
   * A held sentence whose read is no longer the one the screen is on is owed to
   * nobody and goes without being said, which is the same half of the key rule
   * `load` applies above (#205). That clause is **structurally unreachable**
   * here on 30 ตุลาคม 2569 and is written for the day it is not: the pager
   * and the filters are drawn in the branch the form replaces, and the panel's
   * own branch returns before them too, so nothing can move the key while
   * either is up. A control drawn outside both branches would move it, and that
   * is the condition that re-dates this.
   *
   * The clearing here is the whole of it, the `finally` in `load` having stopped
   * clearing a held one: a sentence nothing clears is not a sentence that is
   * lost, it is one the next read says over a list it is not about (#205, #137).
   */
  // #325 (30 November 2569): the panel closing is the only way back now - the
  // form no longer replaces the list, so nothing is held while it is open. The
  // paragraph above is a record of 30 ตุลาคม (#54): what still keeps the key
  // still while a sentence is held is the panel's own branch, which returns
  // before the pager and the filters; the form's half of that sentence went
  // with the hold.
  // The refusal wins here too (#337), untested: nothing reaches a held
  // sentence on this screen at all, the panel's window being the net above.
  //
  // #352 (3 December 2569): no #350 line here, on purpose - a read's half
  // still on the banner when this runs was refused after the last read that
  // landed, every landing dropping it in `load`, so it is owed. `Users.js`
  // carries the reason and `352a` the rows.
  useEffect(() => {
    if (viewing) return
    const held = waiting.current
    if (!held?.held) return
    if (held.of === readOf(page, program, year, semester)) {
      setNotice(shown => (shown?.error && !shown.read ? shown : held.said))
    }
    waiting.current = null
  }, [viewing, page, program, year, semester])

  /**
   * The page the pager is on now, for a handler that has to know whether the
   * move it is about to make would cause a read at all - #205. `onScreen`
   * above answers *which* read; this answers *where from*.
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

  // The terms of the programme the list is of - #279, 17 พ.ย. 2569. Read again when
  // the programme changes and after a copy; an answer for a programme the
  // screen has left is dropped. A refused read leaves the picker empty and the
  // list unread, under the refusal.
  useEffect(() => {
    if (!program) return undefined
    let cancelled = false
    // A programme refused before and asked again is out, not refused, until
    // this read answers.
    setTermsRefusedOf(null)
    listTerms(program)
      .then(answer => {
        if (cancelled) return
        setTermsRefusedOf(null)
        setTermsOf({ of: program, current: answer.current, terms: answer.terms })
      })
      .catch(error => {
        if (cancelled) return
        setTermsRefusedOf(program)
        // #353 (3 December 2569), the owner's two answers that day. ก: it
        // counts as a read's refusal (#348), so a write ends it. ข: a list
        // read that lands does not, so it is marked `terms` and not `read`,
        // which every landing in `load` already keeps (`saidBesideAWrite`).
        if (!error.expired) setNotice(saidBesideAWrite('terms', error.message))
      })
    return () => {
      cancelled = true
    }
  }, [program, termsAsked])

  const nameOf = programId =>
    programs.find(entry => entry.program_id === programId)?.program_name_th ?? programId

  /**
   * Which press the panel was last asked for - #139.
   *
   * `refresh` below opens the panel and reads it back after every section write,
   * and nothing beside it is disabled while its read is out: กลุ่มเรียนและผู้สอน
   * again, on this row or another, เปิดรายวิชา, ยกเลิกการเปิด and
   * กลับไปหน้ารายการ can each be pressed first. Drawn unasked, a late answer
   * opened the panel of an Offering the person had moved away from - over the
   * form, under the list's question, or back again after กลับ - or put an older
   * reading of the same Offering over a newer one. Every control that decides
   * what takes the panel's place writes this, each opening with an ask of its
   * own, and `refresh` draws only for the ask it is handed; a section write
   * hands on the ask of the panel it was made on. `Departments.js` carries the
   * reasons for asking with a ref, and for asking by press rather than by row.
   *
   * A refused section write still reports the refusal of its read-back after
   * กลับ: that sentence is about a write the person made, not a panel they left.
   */
  const asked = useRef(null)

  /**
   * The Offering being worked on, read afresh.
   *
   * Every section write ends here rather than patching the copy in hand: the
   * enrolment counts and the teaching are read back from the database, so a
   * panel that has been open a while shows what is there now.
   */
  const refresh = useCallback(
    async (id, ask) => {
      const { offering } = await getOffering(id)
      if (asked.current === ask) setViewing(offering)
      return offering
    },
    []
  )

  const openSections = async offering => {
    const ask = {}
    asked.current = ask
    setNotice(null)
    setReading(true)
    try {
      await refresh(offering.id, ask)
    } catch (error) {
      // #354 (3 December 2569): a read's refusal, marked `panel`. No dialog
      // is over it - the row's button is on the list, and the panel is drawn
      // only by the current press, which is this refused one - but the list
      // read below can be refused too, and an unmarked refusal was paired with
      // that one as if it were a write's rather than replaced (#350).
      if (asked.current === ask && !error.expired) {
        setNotice(saidBesideAWrite('panel', error.message))
      }
      const drawing = onScreen.current
      await drawing(() => onScreen.current === drawing)
    } finally {
      setReading(false)
    }
  }

  /** One section write, its refusal reported and the panel read back after. */
  /**
   * Answers whether the work went through, because one caller has to know.
   *
   * The refusal is turned into a banner here and not rethrown, which is right
   * for the two callers that have nothing left on the screen afterwards. The
   * teacher picker is the third: it closes when the save returns, so a refusal
   * that came back looking like a success closed the box and threw away every
   * tick with it - and the person then has to remember who they had chosen.
   *
   * superseded-answer: the panel this reads back is guarded - `refresh` draws
   * only for the ask it is handed - and the banner is deliberately not, which is
   * the decision `asked` is documented with above: the sentence is about a write
   * the person made and not about the panel they are now looking at, so it is
   * drawn whichever panel that is. Measured 1 October 2026 (#139, #141).
   *
   * **That decision stands, and since the owner's answer to #143 of
   * 21 ตุลาคม 2569 the sentence names the Offering it is about** - which is
   * what makes it readable wherever it lands. `aboutOffering` carries the
   * wording, what was measured and what would re-date it.
   */
  const onSection = async (work, refuse) => {
    const ask = asked.current
    // The Offering this write is of, named where the press was made (#143).
    //
    // This is a name and not a guard: `onSection` is re-created each render, so
    // the `viewing` this invocation closed over is the panel the press was made
    // on for as long as it runs, however far the person has moved. That is why
    // #143 is a wording change and not a change to what is read - the sentence
    // was always about the right Offering and never said which.
    const offering = viewing
    // #337 for the rename's dialog (#343, review of 2 December 2569): its
    // cover hides the banner, so a refusal that landed there while it was up
    // - a removal or a teacher save answered after the dialog opened - has
    // not been read, and is neither cleared by the press nor written over by
    // the sentence below. Every other write clears as it always did.
    //
    // #351 (3 December 2569): a read's refusal is not kept - the card
    // screens' shape (#348), a later write ending it. The way in, found by the
    // review that day after a first reading had dated it unreachable:
    // `openSections`' `catch` reads the list again whichever press is current,
    // and the row's button is not disabled, so a panel read refused after the
    // same button opened the panel again lands its list read under this
    // dialog (`351a`).
    // #353 (3 December 2569): and the terms read's half - `terms`, with the
    // write's under `beside` - ends here too, the owner's answer ก.
    // #354 (3 December 2569): and the panel read's, `panel`.
    const keep = said => shown =>
      outlivesTheList(shown)
        ? shown.beside
          ? { error: true, message: shown.beside }
          : said
        : shown?.error && !shown.read
          ? shown
          : said
    setNotice(refuse ? keep(null) : null)
    setWriting(true)
    try {
      const message = await work()
      // #355 (3 December 2569), the owner's answer ข: the write went through,
      // so a refusal of the read after it is the read's alone, marked `panel`,
      // and the caller is told the write went through - the rename dialog
      // closes, the add field empties. It fell into the write's `catch` until
      // then and was said as the write's own refusal.
      const drawn = await refresh(offering.id, ask).then(
        () => true,
        refused => {
          if (!refused.expired) setNotice(saidBesideAWrite('panel', aboutOffering(offering, refused.message)))
          return false
        }
      )
      // sentence-after-a-move: decided 1 October 2026, and named since
      // 21 ตุลาคม 2569 (#143) - the banner is about the write the person
      // ordered and not about the panel they are now looking at, so it is
      // drawn whichever panel that is and says which Offering it is of.
      // (#139, #141, #143)
      if (message && drawn) {
        const said = { error: false, message: aboutOffering(offering, message) }
        setNotice(refuse ? keep(said) : said)
      }
      return true
    } catch (error) {
      // The rename's dialog takes its own refusal while it is up (#343, #319);
      // `refuse` answers `false` where it is not, and the page says it.
      if (!refuse?.(error)) reportAbout(offering, error)
      // The panel is read back even after a refusal: a 409 on one section says
      // nothing about the state of the others, and leaving a stale panel on the
      // screen under an error banner is how #91 was reported.
      // #354 (3 December 2569): the read-back's refusal is said beside the
      // write's rather than over it (#339) - the person was told only that the
      // panel could not be read, and not that their write did not go through.
      try {
        await refresh(offering.id, ask)
      } catch (again) {
        if (!again.expired) setNotice(saidBesideAWrite('panel', aboutOffering(offering, again.message)))
      }
      return false
    } finally {
      setWriting(false)
    }
  }

  /**
   * The last thing that opened on this screen - #146. เปิดรายวิชา writes it;
   * ยกเลิก does not, and neither does the save that closes its own form. A save
   * whose answer finds the form opened again closes nothing, says nothing and
   * does not take the panel over - the person is somewhere else, and `asked` is
   * theirs to hold. One that finds nothing in its place says what it did, which
   * is the half the advisor answered. `Departments.js` carries the reasons.
   */
  const showing = useRef(null)

  const save = async draft => {
    const sent = showing.current
    setWriting(true)
    setSavingOf(sent)
    try {
      const { offering } = await createOffering(draft)
      const mine = showing.current === sent
      const ask = {}
      // #247, 29 ตุลาคม 2569 - the owner's answer ข้อ จ, and this screen has three
      // ways out of its own list rather than one: หลักสูตร, ปีการศึกษา and ภาค are all
      // filters of the table and all fields of the form. One sentence answers all
      // three, because what the person needs to know is that the row they just saved
      // is not in the list in front of them, which is one fact however many of the
      // three put it there. The year is compared as text: a `<select>` hands over a
      // string and the answer carries a number (`lib/outsideTheFilter.js`).
      // Since #279 (17 พ.ย. 2569) the form has no term fields and opens a subject in
      // the term the list shows, so the two term clauses no longer have a way in from
      // this form; they stay because the answer, not the draft, is what is compared.
      const outside =
        outsideFilter(program, offering.program_id) ||
        outsideFilter(year, offering.academic_year) ||
        outsideFilter(semester, offering.semester)
      const said = {
        error: false,
        // label-code: the notice says what was just created, and the next thing the person
        // does is find that offering by its code in the registrar's list (#93)
        message: alsoOutside(
          `เปิดรายวิชา ${offering.subject_id} ${offering.subject_name_th} ในภาคการศึกษา ${termLabel(offering)} เรียบร้อยแล้ว ขั้นต่อไปคือเพิ่มกลุ่มเรียน`,
          outside
        ),
      }
      if (mine) {
        setOpening(false)
        asked.current = ask
      }
      // #203 - the sentence waits for the read that draws it, and #209 has it
      // handed over before the await: only `load` learns that the page has gone
      // past the end, and only `load` can re-key the sentence for the read it
      // hands to. `Departments.js` carries the reasons.
      if (showing.current === sent) {
        waiting.current = { of: readOf(onPage.current, program, year, semester), said }
      }
      const drawing = onScreen.current
      await drawing(() => onScreen.current === drawing)
      if (mine) {
        // #355 (3 December 2569): and the Offering's panel read after a save
        // that went through - the read's refusal, marked `panel`, and not the
        // save's, which `refuse` would have said. Named, and only while that
        // panel is still the one asked for (#139).
        await refresh(offering.id, ask).catch(unopened => {
          if (!unopened.expired && asked.current === ask) {
            setNotice(saidBesideAWrite('panel', aboutOffering(offering, unopened.message)))
          }
        })
      }
    } catch (error) {
      if (showing.current === sent) refuse(error)
    } finally {
      setWriting(false)
      setSavingOf(of => (of === sent ? null : of))
    }
  }

  /**
   * The sentence belongs to the screen that was asked - #202. `เปิดรายวิชา`
   * carries no `disabled`, so the form can be opened while the copy is out and
   * its answer said *คัดลอกเรียบร้อยแล้ว* over it. The report box is not asked
   * about: it is the copy's own detail and the person asked for it, where a
   * sentence over a form reads as being about that form. `Departments.js`
   * carries the reasons.
   */
  const runCopy = async copiedTerms => {
    const sent = showing.current
    setNotice(null)
    setWriting(true)
    try {
      const target = program
      // Guarded rather than sent as `undefined`. คัดลอก only needs two years to
      // become pressable, and the programme list arrives on its own request, so
      // a fast hand on a slow connection would send a copy with no programme in
      // it and get back `invalidOffering` for a form that looks complete.
      if (!target) {
        setNotice({ error: true, message: 'กำลังโหลดรายชื่อหลักสูตร กรุณาลองอีกครั้ง' })
        return
      }
      const answer = await copyTerm({ ...copiedTerms, program_id: target })
      setCopied(answer)
      // A term copied into is a term a later copy may be made from (#279).
      if (answer.created.length > 0) setTermsAsked(asked => asked + 1)
      // #247 - the **second** save on this screen, and the one the census cannot
      // tell from the first, because it asks the file and not each sentence
      // (`frontend/scripts/rows-outside-the-filter.js` says so). *ไปยังภาค
      // การศึกษา* writes two of the three filters the table reads, so a copy
      // into 2/2569 while the list is on 1/2568 opened rows the person cannot
      // see and the screen said it had copied them. The review of 29 ตุลาคม
      // 2569 found it; `247c` holds it.
      //
      // The **programme** is never outside: `target` is the filter itself where
      // one is set, and where none is set there is nothing to fall outside of.
      // Only the branch that created something is wrapped - *ไม่มีรายวิชาใดถูก
      // คัดลอก* is no row outside anything.
      const outside =
        outsideFilter(year, copiedTerms.academic_year) ||
        outsideFilter(semester, copiedTerms.semester)
      const said = {
        error: false,
        message:
          answer.created.length === 0
            ? 'ไม่มีรายวิชาใดถูกคัดลอก รายละเอียดอยู่ในหน้าต่างคัดลอก'
            : alsoOutside(
                `คัดลอกเรียบร้อยแล้ว เปิดรายวิชาใหม่ ${answer.created.length} รายวิชา รวม ${answer.sections} กลุ่มเรียน`,
                outside
              ),
      }
      // The same rule as the import below: page one is a change the effect
      // fetches, and asking `load` as well would race it from the page being
      // left - #68.
      // #203 - a page move is a read the effect does, so the sentence is handed
      // over for `load` to say when it has drawn. `Departments.js` carries the
      // reasons.
      // #205 - the page the pager is on now, not the one this handler was sent
      // from: a pager pressed while the write was out has moved it, and
      // `setPage(1)` on a screen already showing page one asks for no read at
      // all, so a sentence handed over there would wait for a read nobody is
      // going to make. The read is done by hand instead, and the sentence is
      // still handed over: the read of the first page is what says it, and
      // `load` is where its key and the sentence's are compared.
      if (onPage.current === 1) {
        // The loader for that page, which is not the one this render closed
        // over any more.
        const drawing = onScreen.current
        if (showing.current === sent) {
          const target = readOf(1, program, year, semester)
          waiting.current = { of: target, said }
        }
        await drawing(() => onScreen.current === drawing)
      } else {
        if (showing.current === sent) {
          const target = readOf(1, program, year, semester)
          waiting.current = { of: target, said }
        }
        setPage(1)
      }
    } catch (error) {
      report(error)
    } finally {
      setWriting(false)
    }
  }

  // The sentence belongs to the screen that was asked - #202, at both answers:
  // the dialog trapped no focus until 18 ตุลาคม 2569 (#204), so เปิดรายวิชา was
  // pressable from under it with the keyboard; since #217 contained the focus
  // the way in is ยกเลิก and then a click (`Departments.js` carries it).
  // Only the sentences are asked about - the dialog closes,
  // the panel is read back, the page steps back and the list is reloaded
  // whichever way the comparison goes (#131). `Departments.js` carries the
  // reasons.
  const confirmRemoval = async () => {
    const ask = asked.current
    const sent = showing.current
    setWriting(true)
    try {
      if (removing.kind === 'section') {
        await deleteSection(viewing.id, removing.section.section_id)
        setRemoving(null)
        if (showing.current === sent) {
          // Named since 21 ตุลาคม 2569 - the owner's answer to #143, which
          // `aboutOffering` carries. The removal is the third of its three
          // measured ways in, and the only one whose way to another panel
          // needs ยกเลิก pressed first: since #217 the question covers
          // กลับไปหน้ารายการ until the write answers.
          setNotice({ error: false, message: aboutOffering(viewing, 'ลบกลุ่มเรียนเรียบร้อยแล้ว') })
        }
        // #355 (3 December 2569): the removal went through, so the read's
        // refusal is the read's, said over the sentence (the owner's answer
        // ข) and marked `panel`, not left to the removal's `catch` - which
        // read the panel a second time and, refused again, said the refusal
        // twice. Named, and only for the panel still asked for: a refusal of
        // a panel the person has moved on from does not land on the next
        // (#139), the review of that day having found the way in.
        const removedFrom = viewing
        await refresh(removedFrom.id, ask).catch(refused => {
          if (!refused.expired && asked.current === ask) {
            setNotice(saidBesideAWrite('panel', aboutOffering(removedFrom, refused.message)))
          }
        })
      } else {
        await deleteOffering(removing.offering.id)
        setRemoving(null)
        setViewing(null)
        const said = { error: false, message: 'ยกเลิกการเปิดรายวิชาเรียบร้อยแล้ว' }
        // **The owner's answer, 19 ตุลาคม 2569 (#209): this handler no
        // longer decides anything about the page.** It re-reads the page the
        // person is standing on, and `load` asks the server the one question
        // that is answerable there - *does the page I asked for still exist* -
        // handing the page on when it does not. `Departments.js` carries the
        // measurement and what went with `onRows`.
        //
        // The sentence is therefore always handed over rather than said here:
        // the read that draws the list says it, keyed on that read, and if
        // that read is refused the refusal wins and `load` clears it (the
        // owner's decision of 10 October 2569, #152).
        //
        // `reader` and not `drawing`, which is what the term copy above calls
        // the same thing: a one-line anchor is matched as a substring (#154),
        // so eight spaces of indentation are found inside ten.
        // swallowed-refusal: the half above hands its sentence to the read that
        // draws the list, keyed on that read, and reads no answer of its own
        // (#205, #208). The section half earlier in this function is the one
        // this marker still has to answer for: it says its own sentence and
        // then reads the panel back, which is where it stood before #209 -
        // #146's rule on a panel read rather than on a list read - and nothing
        // here changed it (19 ตุลาคม 2569)
        if (showing.current === sent) {
          waiting.current = { of: readOf(onPage.current, program, year, semester), said }
        }
        const reader = onScreen.current
        await reader(() => onScreen.current === reader)
      }
    } catch (error) {
      const wasSection = removing.kind === 'section'
      setRemoving(null)
      report(error)
      // #354 (3 December 2569): the removal's read-back's refusal is said
      // beside the removal's rather than over it (#339), marked `panel`.
      if (wasSection && viewing) {
        await refresh(viewing.id, ask).catch(again => {
          if (!again.expired) setNotice(saidBesideAWrite('panel', again.message))
        })
      }
    } finally {
      setWriting(false)
    }
  }

  if (viewing) {
    return (
      <div className={`space-y-6 ${CARD}`}>
        {/* #343 - down behind the panel's rename dialog (#341's answer ข). */}
        {!sectionDialog && <Notice notice={notice} />}
        <SectionsPanel
          onDialog={onSectionDialog}
          offering={viewing}
          programName={
            programs.find(entry => entry.program_id === viewing.program_id)?.program_name_th
          }
          busy={busy}
          onBack={() => {
            asked.current = null
            setNotice(null)
            setViewing(null)
            const drawing = onScreen.current
            drawing(() => onScreen.current === drawing)
          }}
          onAddSection={number =>
            onSection(async () => {
              await createSection(viewing.id, { section_number: number })
              return `เพิ่มกลุ่มเรียน ${number} เรียบร้อยแล้ว`
            })
          }
          onRenameSection={(section, number, refuse) =>
            onSection(async () => {
              await updateSection(viewing.id, section.section_id, { section_number: number })
              return `แก้ไขเลขกลุ่มเรียนเป็น ${number} เรียบร้อยแล้ว`
            }, refuse)
          }
          onRemoveSection={section => {
            setNotice(null)
            setRemoving({ kind: 'section', section })
          }}
          onAssign={(section, userIds) =>
            onSection(async () => {
              await assignTeachers(viewing.id, section.section_id, userIds)
              return userIds.length === 0
                ? `นำผู้สอนออกจากกลุ่มเรียน ${section.section_number} เรียบร้อยแล้ว`
                : `กำหนดผู้สอน ${userIds.length} คนให้กลุ่มเรียน ${section.section_number} เรียบร้อยแล้ว`
            })
          }
        />

        <ConfirmDialog
          open={Boolean(removing)}
          title="ยืนยันการลบกลุ่มเรียน"
          message={
            removing?.section
              ? `ต้องการลบกลุ่มเรียน ${removing.section.section_number} ใช่หรือไม่ ผู้สอนที่กำหนดไว้จะถูกนำออกไปด้วย${
                  removing.section.student_count > 0
                    ? ` กลุ่มเรียนนี้มีนักศึกษาลงทะเบียนอยู่ ${removing.section.student_count} คน ระบบจะไม่อนุญาตให้ลบ`
                    : ''
                }`
              : ''
          }
          confirmLabel="ลบกลุ่มเรียน"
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

  return (
    <div className={`space-y-6 ${CARD}`}>
      {/* #325: behind the form dialog's cover while it is open, so the
          dialog draws its own save's refusal and what lands here meanwhile
          is read once it closes - #319's shape. */}
      {!opening && <Notice notice={notice} />}

      {/* #325, `docs/ui-consistency.md` rule 8 (27 November 2569): the form is
          a dialog over the list, no longer drawn in its place. The title is
          the form's old heading, which names the term it opens in (#279). */}
      {opening && (
        <FormDialog
          title={`เปิดรายวิชาในภาคการศึกษา ${term ? termLabel(term) : ''}`}
          notice={refused}
          saving={savingOf !== null && savingOf === showing.current}
          onCancel={() => setOpening(false)}
        >
        <OfferingForm
          programs={programs}
          defaultProgram={program}
          term={term}
          busy={busy}
          onSave={save}
          onCancel={() => {
            // ยกเลิก does not write this: a form closing is nobody taking the
            // screen, and a save still out is owed its sentence (#146).
            // #325 - nor does it clear the page's notice any more (#307's
            // answer, #319's shape): what is in it landed while the dialog
            // was open and is read now.
            setOpening(false)
          }}
        />
        </FormDialog>
      )}

      {/* #325: the list is drawn under the dialog now, not instead of it; the
          fragment and its indentation are kept so the mutants quoting this
          block still find it (#189). */}
        <>
          <PageHeader
            heading={<ContentTitle icon={TITLE_ICON}>การเปิดรายวิชาในภาคการศึกษา</ContentTitle>}
            addLabel="เปิดรายวิชา"
            onAdd={() => {
              asked.current = null
              showing.current = {}
              setNotice(null)
              setOpening(true)
            }}
            // #279: the form opens a subject in the term the list shows, so
            // it waits for that term as the picker and the copy do.
            addDisabled={!term}
          >
            {/* A picker when there is a choice to make, and a statement of
                where one is when there is not — ข้อมูลรายวิชา's control, for
                ข้อมูลรายวิชา's reasons. A กรรมการหลักสูตร reaches one
                programme and is shown which.
                Since 16 พ.ย. 2569 an account reaching one curriculum is shown
                nothing - the owner's answer: the work is done one department at
                a time, so the name told nobody anything (Rubrics.js, the same day).
                Since 17 พ.ย. 2569 there is no ทุกหลักสูตร (#279). */}
            {programs.length > 1 && (
              <label className="flex items-center gap-2 text-sm text-slate-600">
                หลักสูตร
                <select
                  value={program}
                  onChange={event => {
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

            <label className="flex items-center gap-2 text-sm text-slate-600">
              ภาคการศึกษา
              <select
                value={term ? termLabel(term) : ''}
                onChange={event => {
                  setPage(1)
                  setChosenTerm(event.target.value)
                }}
                disabled={!term}
                className="rounded-lg border border-gray-300 p-2 text-sm text-gray-900"
              >
                {terms.map(entry => (
                  <option key={termLabel(entry)} value={termLabel(entry)}>
                    {termLabel(entry)}
                  </option>
                ))}
              </select>
            </label>

            {/* #279, 17 พ.ย. 2569: a button on the top bar that opens the copy as a
                popup, where it used to be a panel under the list. */}
            <button
              type="button"
              onClick={() => {
                setNotice(null)
                setCopied(null)
                setCopyOpen(true)
              }}
              disabled={!term}
              className="rounded-lg border border-primary px-5 py-2.5 text-sm font-medium text-primary hover:bg-blue-50 disabled:opacity-60"
            >
              คัดลอกจากภาคการศึกษาก่อน
            </button>
          </PageHeader>

          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className={TABLE_HEAD}>
                <tr>
                  <th className="px-4 py-2">รหัสวิชา</th>
                  <th className="px-4 py-2">ชื่อวิชา</th>
                  <th className="px-4 py-2">กลุ่มเรียน</th>
                  <th className="px-4 py-2 text-center">ดำเนินการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {listOut && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                      กำลังโหลด…
                    </td>
                  </tr>
                )}
                {listDrawn && data.offerings.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                      ยังไม่มีรายวิชาที่เปิดสอนตามเงื่อนไขนี้
                    </td>
                  </tr>
                )}
                {listDrawn &&
                  data.offerings.map(offering => (
                    <tr key={offering.id}>
                      <td className="px-4 py-2 font-medium text-gray-900">
                        {offering.subject_id}
                      </td>
                      <td className="px-4 py-2">
                        {offering.subject_name_th}
                        <span className="block text-xs text-slate-500">
                          {offering.subject_name_en}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-slate-500">{offering.section_count}</td>
                      <td className="px-4 py-2">
                        <RowActions>
                          <RowAction
                            kind="open"
                            label="กลุ่มเรียนและผู้สอน"
                            onClick={() => openSections(offering)}
                          />
                          <RowAction
                            kind="remove"
                            label="ยกเลิกการเปิด"
                            onClick={() => {
                              asked.current = null
                              setNotice(null)
                              setRemoving({ kind: 'offering', offering })
                            }}
                          />
                        </RowActions>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {/* The pager counts the list `data` holds, which is another programme's
              while this one's terms are unread - #279 (ก). */}
          {(program === '' || termsRead) && (
            <Pager
              page={page}
              shown={data.page}
              total={data.total}
              perPage={PAGE_SIZE}
              onPage={setPage}
              busy={busy}
            />
          )}

        </>

      {term && (
        <CopyTermPanel
          open={copyOpen}
          target={term}
          programName={programs.length > 1 ? nameOf(program) : ''}
          sources={terms.filter(
            entry =>
              entry.offered &&
              (Number(entry.academic_year) < Number(term.academic_year) ||
                (entry.academic_year === term.academic_year &&
                  Number(entry.semester) < Number(term.semester)))
          )}
          busy={busy}
          report={copied}
          onCopy={runCopy}
          onClose={() => setCopyOpen(false)}
        />
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        title="ยืนยันการยกเลิกการเปิดรายวิชา"
        message={
          removing?.offering
            // label-code: the question names the record about to be destroyed, where two of them
            // sharing a name is the whole reason the code is in the sentence (#93)
            ? `ต้องการยกเลิกการเปิดรายวิชา ${removing.offering.subject_id} ${removing.offering.subject_name_th} ภาคการศึกษา ${termLabel(removing.offering)} ใช่หรือไม่ กลุ่มเรียนทั้งหมดและการกำหนดผู้สอนจะถูกลบไปด้วย หากมีนักศึกษาลงทะเบียนหรือมีการบันทึกคะแนนแล้ว ระบบจะไม่อนุญาตให้ลบ`
            : ''
        }
        confirmLabel="ยกเลิกการเปิดรายวิชา"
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
