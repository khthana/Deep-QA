import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  HiOutlineArrowRightCircle,
  HiOutlineClock,
  HiOutlinePlusCircle,
} from 'react-icons/hi2'

import ConfirmDialog from '../components/ConfirmDialog'
import ContentMotionDIV from '../components/ContentMotionDIV'
import FormDialog from '../components/FormDialog'
import ImportPanel from '../components/ImportPanel'
import PageHeader from '../components/PageHeader'
import SearchBox from '../components/SearchBox'
import { alsoOutside, SOME_IMPORTED_OUTSIDE } from '../lib/outsideTheFilter'
import { outsideSearch } from '../lib/outsideTheSearch'
import Notice from '../components/Notice'
import { BackToTeaching } from '../components/BackButton'
import GroupHistory from '../components/groups/GroupHistory'
import {
  addToGroup,
  createGroup,
  deleteGroup,
  importGroups,
  importTemplate,
  listGroupHistory,
  listGroups,
  moveToGroup,
  removeFromGroup,
  renameGroup,
} from '../api/workGroups'
import RowAction from '../components/RowAction'
import { FaUserFriends } from 'react-icons/fa'
import ContentTitle, { CARD } from '../components/ContentTitle'
import { EMPTY_BOX } from '../lib/emptyBox'

/** The delivered screen's title icon (#309). */
const TITLE_ICON = FaUserFriends

/**
 * What the search box holds a group to - #272, the owner's answer of
 * 12 November 2569: *ค้นทั้งชื่อกลุ่มและสมาชิก*. The delivered screen searched the
 * group's name and meant to search its members
 * (`DEEP-QA-FRONTEND/src/components/content/TeacherContent/StudentGroups/StudentGroups.js`,
 * `filteredGroups`), but it joined objects - `g.students` holds
 * `{ student_id }` (`DEEP-QA-BACKEND/models/studentGroupModel.js`) - so it read
 * `[object Object]` and no member's code ever matched (review of
 * 13 November 2569). The answer asks for members, and a member is drawn here as
 * a code and a name, so both are searched. Its row number and `group_id` were
 * searched too and are not: the rebuild draws neither.
 *
 * In the browser and not on the server, unlike the other screens of #272:
 * `listGroups` answers every group of the Section at once and nothing here is
 * paged, so the rows in hand are all the rows there are. `outsideSearch` is the
 * same question the server-side screens ask (`lib/outsideTheSearch.js`).
 */
const searched = group => [
  group.group_name,
  ...group.members.flatMap(member => [member.student_id, member.full_name_th]),
]

/**
 * กลุ่มงานนักศึกษา — ticket #26.
 *
 * The class list divided into the groups that do group work, with the two
 * rules that keep the division valid enforced on the server and stated here.
 *
 * ## Why the roll is a picker and not a search
 *
 * #25's screen takes a typed code, because the register it draws from holds
 * thousands of people and a dropdown of them would be unusable. This one draws
 * from fifty-seven — the กลุ่มเรียน's own roll — so it offers them, and each
 * option says which group the person is already in.
 *
 * That is not a convenience. BR-07 lets somebody belong to one group per
 * กลุ่มเรียน, so the interesting question at the moment of choosing is exactly
 * "where are they now", and a picker that hid it would make the server's
 * refusal look arbitrary. It is also what makes the two verbs choosable: a
 * person the picker shows as อยู่ในกลุ่มที่ 2 is added with **ย้ายมากลุ่มนี้**
 * and not with **เพิ่มเข้ากลุ่ม**, and the screen never guesses between them.
 *
 * ## The two buttons are two different acts
 *
 * **เพิ่มเข้ากลุ่ม** is refused, by the server, for anybody already in a group,
 * and the refusal names the group. **ย้ายมากลุ่มนี้** is refused for anybody who
 * is in none. Neither falls back to the other. A screen that retried an add as
 * a move would leave a history in which nobody was ever moved — which is the
 * one question this screen exists to be able to answer three months later,
 * when a student says they were put in the wrong group.
 *
 * ## What the numbers are for
 *
 * Every group carries `n/10` rather than `n`, because the ceiling is a rule
 * somebody is about to run into and a bare count does not warn anybody. The
 * ungrouped panel carries its own count for the same reason in the other
 * direction: a grouping is finished when that number is nought, and nothing
 * else on the screen says so.
 *
 * ## Each form closes its own fields while its own write is out
 *
 * #249, which is #228's answer of 26 ตุลาคม 2569 reaching this screen:
 * `components/users/UserForm.js` carries the reasons. What is this screen's own
 * is that **there is no one form here**. สร้างกลุ่ม is one, every group's
 * แก้ไขชื่อ is another, and each card's roll picker is a third - and the picker
 * is not in a `<form>` at all, its two verbs being buttons. A single flag would
 * therefore close fields belonging to forms that sent nothing, which is the
 * page-wide `busy` this answer was written against.
 *
 * So `sending` holds **which** form has a write out rather than that one has:
 * `create`, `rename`, or `place:<group_id>` for the card that is placing
 * somebody. `write` below takes that key from its caller and puts it down in
 * the same `finally` as `busy`, so nothing can outlive the request (#227). Two
 * writes cannot be out at once - `busy` closes every sending button on the
 * screen, which is #142's subject and stays exactly as it was.
 */
export default function StudentGroups() {
  const { sectionId } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(null)
  // The import window, opened by นำเข้า… in the bar (#270).
  const [importing, setImporting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState('')
  const [chosen, setChosen] = useState({})
  const [renaming, setRenaming] = useState(null)
  // The rename's refusal, said in its dialog while that is open - #342, the
  // shape of `AchievementCriteria.js`' `refused` (#319, #331).
  const [refused, setRefused] = useState(null)
  // The opening whose rename is out, for the dialog's `saving` - #336: Escape
  // waits only for this dialog's own save.
  const [savingOf, setSavingOf] = useState(null)
  const [removingGroup, setRemovingGroup] = useState(null)
  /** Which form has a write out — the docblock says why it is not a boolean. */
  const [sending, setSending] = useState(null)
  const [showHistory, setShowHistory] = useState(false)
  const [writes, setWrites] = useState(0)
  // The search the cards are filtered by - #272. Written once typing pauses
  // (`components/SearchBox.js`), and read only in the drawing: no request
  // carries it, `searched` above says why.
  //
  // It belongs to the Section it was typed on - the owner's answer of
  // 13 November 2569, `SubjectStudents.js` carries the reasons.
  const [search, setSearch] = useState({ of: sectionId, q: '' })
  const q = search.of === sectionId ? search.q : ''
  const setQ = term => setSearch({ of: sectionId, q: term })

  /**
   * The answer the screen last drew - #272. A write's sentence asks it whether
   * the group the write was about is one the search hides, because what a
   * group holds after a write is the server's to say: a rename keeps members
   * the form never saw, and a create is found by the name it was given. Written
   * by `load` below, beside `setData` and under the same `isCurrent()`, so it is
   * never an answer the screen did not draw.
   */
  const drawn = useRef(null)

  /**
   * `loading` swaps the body of the screen and nothing above it —
   * `SubjectStudents`' shape, and here for its reason: a reload after an import
   * that unmounted `ImportPanel` would take the per-row report with it, and the
   * report is the whole answer to a rejected file.
   */
  // #133 - what is drawn is the answer to the request the screen still wants.
  // Superseding one needs a jump between two Sections that leaves this screen
  // mounted: the history list travels any distance in one move and the address
  // bar reaches a term the dashboard cannot list. Walked in `141b`, broken by
  // `mutation/141-superseded-across-a-section-jump.py`.
  // `onImported` passes #140's flag below, like every other caller.
  const load = useCallback(async isCurrent => {
    setLoading(true)
    try {
      const answer = await listGroups(sectionId)
      if (isCurrent()) {
        drawn.current = answer
        setData(answer)
      }
      return true
    } catch (error) {
      // #348 - a read's refusal, marked so that the rename's next save may
      // clear it (#347).
      if (isCurrent()) {
        setData(null)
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
   * 4 November 2569 (#266) - the sentence above expired today for this screen's
   * own write, and holds for the import. The write's sequence is walked:
   * `e2e/tests/266b-the-list-a-handler-reloads-across-a-section-jump.spec.js`
   * holds the row, taken through `141b`'s asymmetric jump, and
   * `mutation/266-the-list-a-handler-reloads-across-a-section-jump.py`
   * breaks it with `266:groupswritehandlerstale`, which killed that row and no
   * other, at the row's own `toEqual` and not at a timeout (#139). The
   * `onImported` half below is still ยังไม่ได้ทดสอบ: the guard is already
   * there, what is missing is a row, and the reason is the fixture - a file the
   * server will not refuse - rather than the mechanism. Tracker #268
   * (#141, #245).
   */
  const onScreen = useRef(load)
  useEffect(() => {
    onScreen.current = load
  }, [load])

  /**
   * Whether the search hides a group the reload has just drawn - #272, the
   * owner's answer ข้อ 4 of 12 November 2569: #247's sentence is said when the
   * row a write was about is not in the list the sentence stands over.
   * `about` picks the group out of the answer; a group the answer no longer
   * holds is hidden by nothing.
   */
  const hidden = (term, about) =>
    (drawn.current?.groups ?? []).some(group => about(group) && outsideSearch(term, searched(group)))

  /**
   * The term the cards are filtered by now, for a sentence said when an answer
   * lands - #275, the owner's answer of 14 November 2569 (ข้อ 3). The box stays
   * live while a write or an import's reload is out, so the term can change in
   * between, and the sentence stands over the cards of the term in the box when
   * it is said: a handler's own `q` is the term of the render that sent it.
   * `drawn` above is the answer's half of the same question and is read at the
   * same moment. `SubjectStudents.js` answers the same window differently - its
   * search is a read, and its `readOf` key drops a sentence whose read the term
   * has replaced - because there the list itself is re-asked.
   *
   * It is written by an effect, so an answer landing between the commit of a
   * new term and that effect reads the term before it - the same one-effect
   * lag `onScreen` has. Named apart from `create`'s own `typed`, the name the
   * person gave the group, which is a string and not this ref.
   */
  const termNow = useRef(q)
  useEffect(() => {
    termNow.current = q
  }, [q])

  /**
   * The last opening of the rename dialog - #342, `docs/ui-consistency.md`
   * rule 8 reaching this screen by the owner's answer on #335
   * (1 December 2569). Until then the rename was a field drawn in its own card,
   * and nothing could take its place while its save was out: `busy` closed
   * every other sending button and the other cards' pencils opened fields of
   * their own. As a dialog it is one place, and ยกเลิก is free while the save
   * is out, so another card's pencil can open a second dialog before the first
   * answer lands. Written by every pencil and by nothing else, so a save whose
   * answer finds a different opening closes nothing and says nothing (#146,
   * `AchievementCriteria.js`' `showing`). ยกเลิก writes nothing: a save that
   * finds no dialog says what it did.
   */
  const showing = useRef(null)

  // A jump to another Section with the dialog open - the history buttons
  // and the address bar leave this screen mounted (#133) - closes it: the
  // group it names is not on the new Section's cards, and บันทึกชื่อ would
  // send that group's id under the new Section's address. The inline field
  // of before #342 vanished on its own, being drawn only in its own card.
  // Found by the review of #342 (2 December 2569).
  useEffect(() => {
    setRenaming(null)
  }, [sectionId])

  // Whether the dialog is up, for `refuse`, and its refusal goes with it.
  const formShown = useRef(false)
  useEffect(() => {
    formShown.current = Boolean(renaming)
    if (!renaming) setRefused(null)
  }, [renaming])

  // In the dialog while it is open, on the page once it has gone - a refusal
  // that arrives after ยกเลิก is still owed to the person (#146, #331).
  // Not once another pencil has opened a dialog: then `write` says nothing,
  // refusal or sentence, as `AchievementCriteria.js` does (review of #342,
  // 2 December 2569 - kept as the model has it, recorded on the sheet).
  const refuse = error => {
    if (error.expired) return
    const said = { error: true, message: error.message }
    if (formShown.current) setRefused(said)
    else setNotice(said)
  }

  /**
   * Every write ends in a reload rather than in a patch of the state it just
   * changed.
   *
   * A move takes a student out of one card and puts them into another, a
   * deletion returns its members to the ungrouped panel, and both change every
   * count on the screen. Reconciling that by hand is four places to forget one,
   * and the read costs one request against a list that is a few dozen rows.
   */
  const after = async (message, sent, about = () => false, opening = undefined) => {
    const drawing = onScreen.current
    const reloaded = await drawing(() => onScreen.current === drawing)
    // The counter is what the history panel reads and must move either way
    // (#131). The sentence is the one thing here that belongs to the screen
    // that asked: `load`'s flag says only that nothing refused the read - it
    // returns `true` from inside its `try` whatever `isCurrent()` says - so
    // the ref is asked as well (#146, #152, #202). `sent` is read by the
    // caller before the write leaves, because by the time this runs the jump
    // has already moved the ref. Untested: the jump the comment above
    // `onScreen` names, #199's sibling. 11 October 2569 (#68)
    setWrites(count => count + 1)
    if (reloaded && onScreen.current === sent) {
      const said = { error: false, message: alsoOutside(message, hidden(termNow.current, about)) }
      if (opening === undefined) setNotice(said)
      // #342 - the rename's dialog. A pencil pressed since the save left has
      // the screen, so the sentence is not said over it (#146); and a refusal
      // that landed while the dialog was up is not written over (#337, the
      // owner's answer of 29 November 2569).
      else if (showing.current === opening) setNotice(shown => (shown?.error ? shown : said))
    }
  }

  const failed = error => {
    if (!error.expired) setNotice({ error: true, message: error.message })
  }

  /**
   * One write, with the banner cleared first and the screen unlocked after.
   *
   * `form` is the key of the form that sent it, for #249's flag. A write with
   * no form behind it - นำออกจากกลุ่ม is a button on a row - passes none and
   * closes no field.
   *
   * `opening` is the rename's alone (#342): the dialog opening it was sent
   * from. With it, the sentence and the refusal are said only while that
   * opening still has the screen, the refusal in the dialog if it is up, and
   * the sentence does not write over a refusal already standing (#337).
   * Every other write passes none and is as it was.
   */
  const write = async (action, succeeded, form = null, about = undefined, opening = undefined) => {
    setBusy(true)
    setSending(form)
    // #348 (2 December 2569, the owner's answer ก to both halves): the
    // rename's press clears a read's refusal (#347) and keeps a removal's,
    // which landed behind its dialog's cover and nobody has read. Every
    // other write is pressed with the banner in sight, and clears it.
    if (opening === undefined) setNotice(null)
    else setNotice(shown => (shown?.error && !shown.read ? shown : null))
    const sent = onScreen.current
    try {
      await after(succeeded(await action), sent, about, opening)
    } catch (error) {
      // The rename's refusal belongs to the dialog that sent it, and to
      // nobody once another pencil has opened one (#146, #342).
      if (opening === undefined) failed(error)
      else if (showing.current === opening) refuse(error)
    } finally {
      setBusy(false)
      setSending(null)
    }
  }

  const create = async event => {
    event.preventDefault()
    const typed = name.trim()
    await write(
      createGroup(sectionId, typed),
      () => {
        setName('')
        return `สร้างกลุ่ม ${typed} แล้ว`
      },
      'create',
      // Group names are unique within a Section, so the name finds it.
      group => group.group_name === typed,
    )
  }

  const submitRename = async event => {
    event.preventDefault()
    const { group_id, value } = renaming
    const opening = showing.current
    setSavingOf(opening)
    await write(
      renameGroup(sectionId, group_id, value.trim()),
      () => {
        // Closes its own dialog and no other (#146).
        if (showing.current === opening) setRenaming(null)
        return `เปลี่ยนชื่อกลุ่มเป็น ${value.trim()} แล้ว`
      },
      'rename',
      group => group.group_id === group_id,
      opening,
    )
    setSavingOf(of => (of === opening ? null : of))
  }

  const place = async (group, verb) => {
    const studentId = chosen[group.group_id]
    if (!studentId) return
    const student = data.students.find(one => one.student_id === studentId)
    const moving = verb === 'move'
    await write(
      moving
        ? moveToGroup(sectionId, group.group_id, studentId)
        : addToGroup(sectionId, group.group_id, studentId),
      () => {
        setChosen({ ...chosen, [group.group_id]: '' })
        return moving
          ? `ย้าย ${student.full_name_th} จาก ${student.group_name} มาที่ ${group.group_name} แล้ว`
          : `เพิ่ม ${student.full_name_th} เข้ากลุ่ม ${group.group_name} แล้ว`
      },
      `place:${group.group_id}`,
    )
  }

  const takeOut = (group, member) =>
    write(
      removeFromGroup(sectionId, group.group_id, member.student_id),
      () => `นำ ${member.full_name_th} ออกจาก ${group.group_name} แล้ว`,
      null,
      // A group found only by the member taken out of it is hidden once they
      // have gone.
      one => one.group_id === group.group_id,
    )

  const disband = async () => {
    const group = removingGroup
    setBusy(true)
    setNotice(null)
    const sent = onScreen.current
    try {
      await deleteGroup(sectionId, group.group_id)
      setRemovingGroup(null)
      await after(`ลบ ${group.group_name} แล้ว`, sent)
    } catch (error) {
      // The dialog closes either way — `SubjectStudents`' reason: leaving it
      // open over a refusal puts the banner behind it and offers a button that
      // cannot do anything different.
      setRemovingGroup(null)
      failed(error)
    } finally {
      setBusy(false)
    }
  }

  const ungrouped = data?.students.filter(student => student.group_id === null) ?? []
  // The cards the search leaves - #272. The heading's counts and the ungrouped
  // panel stay the whole Section's: the search is over groups.
  const shown = data?.groups.filter(group => !outsideSearch(q, searched(group))) ?? []
  const placed = (data?.students.length ?? 0) - ungrouped.length

  return (
    <ContentMotionDIV className={`space-y-4 ${CARD}`}>
      {/* #342: while the rename's dialog is open this is behind its cover, so
          the dialog draws its own save's refusal and what lands here
          meanwhile is read once it closes - #307's answer on `Users.js`. */}
      {!renaming && <Notice notice={notice} />}

      {loading && !data && <p className="text-sm text-slate-500">กำลังโหลดข้อมูล…</p>}

      {/* #356 - a read that left nothing drawn: the way back, under its sentence */}
      {!loading && !data && <BackToTeaching />}

      {data && (
        <>
          <PageHeader
            heading={
              <div>
                <p className="text-xs font-medium text-slate-400">
                  {/* label-code: the line above the heading, the one place on this screen
                      that says which section is being read (#93) */}
                  {data.section.subject_id} {data.section.subject_name_en}
                </p>
                <ContentTitle icon={TITLE_ICON}>กลุ่มงานนักศึกษา</ContentTitle>
                <p className="mt-2 text-sm text-slate-500">
                  กลุ่มเรียน {data.section.section_number} · ปีการศึกษา{' '}
                  {data.section.academic_year} · {data.groups.length} กลุ่ม · จัดกลุ่มแล้ว{' '}
                  {placed} คน · ยังไม่มีกลุ่ม {ungrouped.length} คน
                </p>
              </div>
            }
            importLabel="นำเข้ากลุ่ม"
            onImport={() => setImporting(true)}
          >
            {/* #272 - the delivered screen's search (`ค้นหากลุ่มหรือสมาชิก`). */}
            <SearchBox key={sectionId} label="ค้นหากลุ่มหรือสมาชิก" value={q} onSearch={setQ} />
          </PageHeader>

          <ImportPanel
            open={importing}
            onClose={() => setImporting(false)}
            title="นำเข้ากลุ่มงาน"
            subtitle="ดาวน์โหลดแบบฟอร์ม กรอกชื่อกลุ่มและรหัสนักศึกษาบรรทัดละหนึ่งคน แล้วอัปโหลดกลับเข้ามา กลุ่มที่ยังไม่มีจะถูกสร้างให้ และนักศึกษาที่อยู่ในกลุ่มอยู่แล้วจะถูกปฏิเสธทั้งไฟล์"
            templateName="section-groups-template.csv"
            target={sectionId}
            fetchTemplate={() => importTemplate(sectionId)}
            send={csv => importGroups(sectionId, csv)}
            onStart={() => setNotice(null)}
            onImported={async result => {
              const drawing = onScreen.current
              const drew = await drawing(() => onScreen.current === drawing)
              // #252's sentence, by #272's answer ข้อ 4: a group the file put
              // somebody into that the search hides. The panel draws its own
              // report, so this is the screen's only sentence for an import.
              // The second question is needed because `drawing` answers `true`
              // from inside its `try` whatever `isCurrent()` said (#152): after a
              // jump the answer is never drawn, `drawn` is still the Section that
              // was left, and a term typed on the new one would judge it. Held by
              // `275a`'s row of that sequence (#275).
              const groups = new Set((result?.members ?? []).map(row => row.group_id))
              if (
                drew &&
                onScreen.current === drawing &&
                hidden(termNow.current, group => groups.has(group.group_id))
              ) {
                setNotice({ error: false, message: SOME_IMPORTED_OUTSIDE })
              }
            }}
            onError={failed}
          />

          <form
            onSubmit={create}
            className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
          >
            <h2 className="mb-1 text-lg font-medium text-primary">สร้างกลุ่มงาน</h2>
            <p className="mb-4 text-sm text-slate-500">
              ตั้งชื่อกลุ่มไม่ซ้ำกันภายในกลุ่มเรียนนี้ หนึ่งกลุ่มมีนักศึกษาได้ไม่เกิน{' '}
              {data.max_group_size} คน และนักศึกษาหนึ่งคนอยู่ได้กลุ่มเดียว
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <label className="sr-only" htmlFor="group_name">
                ชื่อกลุ่มงาน
              </label>
              <input
                id="group_name"
                name="group_name"
                value={name}
                onChange={event => setName(event.target.value)}
                disabled={sending === 'create'}
                placeholder="ชื่อกลุ่มงาน"
                className="w-64 rounded-lg border border-gray-300 px-4 py-2.5 text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary_hover disabled:opacity-60"
              >
                สร้างกลุ่ม
              </button>
              <button
                type="button"
                onClick={() => setShowHistory(!showHistory)}
                className="ml-auto inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                <HiOutlineClock className="h-5 w-5" />
                {showHistory ? 'ซ่อนประวัติการเปลี่ยนแปลง' : 'ประวัติการเปลี่ยนแปลง'}
              </button>
            </div>
          </form>

          {/*
           * `key` counts the writes, so a change made while the panel is open
           * remounts it and it reads again. The panel is a page of a list that
           * every act on this screen adds to, and one left open across a
           * deletion showed the class as it stood before it — the one state a
           * history is not allowed to be in. Remounting also returns the pager
           * to the first page, which is where the new line is.
           */}
          {showHistory && (
            <GroupHistory
              key={writes}
              fetchPage={page => listGroupHistory(sectionId, { page })}
              onError={failed}
            />
          )}
          <div className="grid gap-4 md:grid-cols-2">
            {data.groups.length === 0 && (
              // #345 - inside the grid of cards, so it spans both columns
              // the way the box spans the list on the other card screens.
              <p className={`${EMPTY_BOX} md:col-span-2`}>
                ยังไม่มีกลุ่มงานในกลุ่มเรียนนี้
              </p>
            )}
            {data.groups.length > 0 && shown.length === 0 && (
              <p className="text-sm text-slate-500">ไม่พบกลุ่มงานตามคำค้น</p>
            )}

            {shown.map(group => (
              <section
                key={group.group_id}
                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                {/* #342: the card head is drawn whether or not its rename is
                    open - the field is in a dialog over the list now. */}
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-medium text-primary">
                    {group.group_name}
                  </h2>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      group.member_count >= data.max_group_size
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {group.member_count}/{data.max_group_size}
                  </span>
                  {/* ml-auto as the bare pencil had, so the pair keeps the
                      right edge of the card head (#273). */}
                  <div className="ml-auto flex gap-2">
                    <RowAction
                      kind="edit"
                      label={`เปลี่ยนชื่อ ${group.group_name}`}
                      onClick={() => {
                        showing.current = {}
                        // #349: the banner is in front of the person here; only what
                        // lands behind the cover is kept for them (#348).
                        setNotice(null)
                        setRenaming({
                          group_id: group.group_id,
                          name: group.group_name,
                          value: group.group_name,
                        })
                      }}
                    />
                    <RowAction
                      kind="remove"
                      label={`ลบ ${group.group_name}`}
                      onClick={() => setRemovingGroup(group)}
                    />
                  </div>
                </div>

                <ul className="mt-3 space-y-1">
                  {group.members.length === 0 && (
                    <li className="py-2 text-sm text-slate-500">ยังไม่มีสมาชิกในกลุ่มนี้</li>
                  )}
                  {group.members.map(member => (
                    <li
                      key={member.student_id}
                      className="flex items-center gap-2 border-b border-gray-100 py-1.5 last:border-0"
                    >
                      <span className="text-sm text-gray-800">{member.student_id}</span>
                      <span className="text-sm text-slate-600">{member.full_name_th}</span>
                      {/* #313 - a RowAction in place of a bare grey cross;
                          a person with a cross rather than the trash can
                          ลบกลุ่ม carries (the owner's answer of 28 November
                          2569, `docs/ui-consistency.md` rules 3-4). */}
                      <span className="ml-auto">
                        <RowAction
                          kind="takeOut"
                          label={`นำ ${member.student_id} ออกจาก ${group.group_name}`}
                          onClick={() => takeOut(group, member)}
                          disabled={busy}
                        />
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor={`pick-${group.group_id}`}>
                    เลือกนักศึกษาเข้า {group.group_name}
                  </label>
                  <select
                    id={`pick-${group.group_id}`}
                    value={chosen[group.group_id] ?? ''}
                    onChange={event =>
                      setChosen({ ...chosen, [group.group_id]: event.target.value })
                    }
                    disabled={sending === `place:${group.group_id}`}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm sm:w-64"
                  >
                    <option value="">เลือกนักศึกษา…</option>
                    {data.students.map(student => (
                      <option key={student.student_id} value={student.student_id}>
                        {student.student_id} {student.full_name_th} ·{' '}
                        {student.group_name ?? 'ยังไม่มีกลุ่ม'}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => place(group, 'add')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-primary px-3 py-2 text-sm font-medium text-primary hover:bg-primary/5 disabled:opacity-60"
                  >
                    <HiOutlinePlusCircle className="h-5 w-5" />
                    เพิ่มเข้ากลุ่ม
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => place(group, 'move')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                  >
                    <HiOutlineArrowRightCircle className="h-5 w-5" />
                    ย้ายมากลุ่มนี้
                  </button>
                </div>
              </section>
            ))}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-medium text-primary">
              ยังไม่มีกลุ่ม {ungrouped.length} คน
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              นักศึกษาที่ลงทะเบียนในกลุ่มเรียนนี้แล้วแต่ยังไม่ได้อยู่กลุ่มใด
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {ungrouped.length === 0 && (
                <li className="text-sm text-slate-500">ทุกคนมีกลุ่มแล้ว</li>
              )}
              {ungrouped.map(student => (
                <li
                  key={student.student_id}
                  className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700"
                >
                  {student.student_id} {student.full_name_th}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      {/* #342, `docs/ui-consistency.md` rule 8 by the owner's answer on #335
          (1 December 2569): the rename is a dialog over the cards, and no
          longer a field drawn in place of its card's name. สร้างกลุ่มงาน
          stays the form it was, by the same answer. */}
      {renaming && (
        <FormDialog
          title={`เปลี่ยนชื่อ ${renaming.name}`}
          notice={refused}
          saving={savingOf !== null && savingOf === showing.current}
          onCancel={() => setRenaming(null)}
        >
          <form onSubmit={submitRename} className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm text-gray-500">
                ชื่อใหม่ของ {renaming.name}
              </span>
              <input
                value={renaming.value}
                onChange={event => setRenaming({ ...renaming, value: event.target.value })}
                // This opening's own save and no other's (#336): a save left
                // out behind ยกเลิก does not lock the next dialog's field.
                disabled={savingOf !== null && savingOf === showing.current}
                className="w-full rounded-lg border border-gray-300 p-2.5 text-sm text-gray-900"
              />
            </label>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setRenaming(null)}
                className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary_hover disabled:opacity-60"
              >
                บันทึกชื่อ
              </button>
            </div>
          </form>
        </FormDialog>
      )}

      <ConfirmDialog
        open={Boolean(removingGroup)}
        title="ลบกลุ่มงาน"
        message={
          removingGroup
            ? `ต้องการลบ ${removingGroup.group_name} หรือไม่ นักศึกษา ${removingGroup.member_count} คนในกลุ่มนี้จะถูกนำออกจากกลุ่มและบันทึกไว้ในประวัติ ทุกคนยังอยู่ในกลุ่มเรียนตามเดิม`
            : ''
        }
        confirmLabel="ลบกลุ่ม"
        busy={busy}
        onConfirm={disband}
        onCancel={() => setRemovingGroup(null)}
      />
    </ContentMotionDIV>
  )
}
