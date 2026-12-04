import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'

import ConfirmDialog from '../components/ConfirmDialog'
import ContentMotionDIV from '../components/ContentMotionDIV'
import ImportPanel from '../components/ImportPanel'
import PageHeader from '../components/PageHeader'
import Notice from '../components/Notice'
import { BackToTeaching } from '../components/BackButton'
import {
  getWeights,
  saveWeights,
  importTemplate,
  importWeights,
} from '../api/weights'
import RowAction from '../components/RowAction'
import { FaWeight } from 'react-icons/fa'
import ContentTitle, { CARD } from '../components/ContentTitle'
import { EMPTY_BOX } from '../lib/emptyBox'

/** The delivered screen's title icon (#309). */
const TITLE_ICON = FaWeight

/**
 * สัดส่วนคะแนน — ticket #30.
 *
 * How the Subject's marks are divided: หมวดคะแนน each carrying a weight, the
 * weights totalling 100. The scheme belongs to the Offering (ADR-0003) — the
 * sentence under the heading says so, as it does on every screen at this
 * grain — and Activities are filed under its rows, which is why removing a
 * category a colleague has Activities in comes back refused by name.
 *
 * ## The screen edits a draft and saves it whole
 *
 * There is no per-row save. Adding a category to a scheme that totals 100
 * necessarily passes through a state that does not, so the only honest unit
 * of persistence is the whole list: the person balances the numbers, watches
 * the running total, and presses บันทึก once it reads 100. The server is the
 * one that enforces it — the total line here is a courtesy, and the refusal
 * sentence (which carries the server's own total) is shown as sent.
 *
 * That courtesy said its half in a colour until #122: green at exactly a
 * hundred, red at anything else, with the same words either way. It now says
 * it in words as well, and the button stays pressable — the screen is not the
 * authority (ADR-0002), and a disabled control explains nothing to the person
 * who cannot work out what to fix.
 *
 * ## Removal is a draft edit behind a confirmation
 *
 * The dialog says the removal takes effect on save, because that is true —
 * nothing leaves the database until บันทึก, and a removal the server refuses
 * (a category in use) leaves the saved scheme exactly as it was.
 */
export default function GradingWeights() {
  const { sectionId } = useParams()
  const [data, setData] = useState(null)
  const [draft, setDraft] = useState([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(null)
  // The import window, opened by นำเข้า… in the bar (#270).
  const [importing, setImporting] = useState(false)
  const [busy, setBusy] = useState(false)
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
      const answered = await getWeights(sectionId)
      if (isCurrent()) {
        setData(answered)
        setDraft(
          answered.weights.map(row => ({
            score_ratio_id: row.score_ratio_id,
            score_category: row.score_category,
            weight: String(row.weight),
          }))
        )
      }
      return true
    } catch (error) {
      if (isCurrent()) {
        // #151's rule, which #201 carried to this screen: a read that fails
        // keeps what the screen last drew, and its refusal is the banner above
        // it. Here that is one decision and not two — the screen is drawn
        // inside `{data && (` and every input reads `draft`, so blanking either
        // one takes the typed numbers with it, and what the person would have
        // compared the refusal against is the draft they were looking at.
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
   * 4 November 2569 (#266) - the sentence above expired today for this screen's
   * own write, and holds for the import. The write's sequence is walked:
   * `e2e/tests/266b-the-list-a-handler-reloads-across-a-section-jump.spec.js`
   * holds the row, taken through `141b`'s asymmetric jump, and
   * `mutation/266-the-list-a-handler-reloads-across-a-section-jump.py`
   * breaks it with `266:weightssavehandlerstale`, which killed that row and no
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

  const set = (index, field, value) =>
    setDraft(current =>
      current.map((row, at) =>
        at === index ? { ...row, [field]: value } : row
      )
    )

  // The running total the person balances against. Cells that are not a
  // number yet count as nought — the server is the judge of the real thing.
  const total = draft.reduce((sum, row) => {
    const weight = Number(row.weight)
    return sum + (Number.isFinite(weight) ? weight : 0)
  }, 0)

  /**
   * superseded-answer: the grid is guarded by `load`'s own flag and the sentence
   * by the ref, because they are two questions. `load` returns `true` from
   * inside its `try` whatever `isCurrent()` says, so #152's flag means *the read
   * was not refused*; what says the screen is still the one that asked is the
   * comparison below (#146, #202). The way in is the jump the comment above
   * `onScreen` names, taken while this write is out - which no row walks yet, so
   * the sheet says ยังไม่ได้ทดสอบ: #199's sibling, measured on the enrolment
   * screen and not here. 11 October 2569 (#202, #68)
   *
   * 4 November 2569 (#266) - the way in is walked now:
   * `e2e/tests/266b-the-list-a-handler-reloads-across-a-section-jump.spec.js`
   * takes exactly that jump while this save is out, and
   * `266:weightssavehandlerstale` breaks it. What that row asserts is the
   * **drawing** - the document, the address and the year in the screen's own
   * header - and not the sentence, so
   * the sentence half above keeps ยังไม่ได้ทดสอบ. Dated, not deleted (#54).
   */
  const save = async () => {
    setBusy(true)
    setNotice(null)
    const sent = onScreen.current
    try {
      await saveWeights(
        sectionId,
        draft.map(row => ({
          ...(row.score_ratio_id ? { score_ratio_id: row.score_ratio_id } : {}),
          score_category: row.score_category,
          // A blank cell is sent as the nothing it is, not as a zero — the
          // server's refusal names the field, and a silent 0 would be the
          // exact coercion readWeight forswears on its side.
          weight: row.weight.trim() === '' ? null : Number(row.weight),
        }))
      )
      const drawing = onScreen.current
      const reloaded = await drawing(() => onScreen.current === drawing)
      if (reloaded && onScreen.current === sent)
        setNotice({ error: false, message: 'บันทึกสัดส่วนคะแนนแล้ว' })
    } catch (error) {
      if (!error.expired) setNotice({ error: true, message: error.message })
    } finally {
      setBusy(false)
    }
  }

  const remove = () => {
    setDraft(current => current.filter((row, at) => at !== removing.index))
    setRemoving(null)
  }

  return (
    <ContentMotionDIV className={`space-y-4 ${CARD}`}>
      <Notice notice={notice} />

      {loading && !data && (
        <p className="text-sm text-slate-500">กำลังโหลดข้อมูล…</p>
      )}

      {/* #356 - a read that left nothing drawn: the way back, under its sentence */}
      {!loading && !data && <BackToTeaching />}

      {/* The screen stays mounted through a reload — as the seven teacher
          screens have too since #149. The import panel keeps its own
          report ("นำเข้าสำเร็จ 4 รายการ", or the per-row table), and a
          reload that unmounted the panel would wipe the report at the very
          moment it says what just happened. */}

      {data && (
        <>
          <PageHeader
            heading={
              <div>
                <p className="text-xs font-medium text-slate-400">
                  {data.offering.subject_id}
                </p>
                <ContentTitle icon={TITLE_ICON}>
                  สัดส่วนคะแนน
                </ContentTitle>
                {/*
                  The grain, in words — the line break falls before และ, where a
                  space belongs, for CourseOutcomes' reason: JSX joins two lines
                  with one space, and Thai does not space inside a word.
                */}
                <p className="mt-2 text-sm text-slate-500">
                  ปีการศึกษา {data.offering.academic_year} ·
                  ทุกกลุ่มเรียนของรายวิชานี้ในปีการศึกษาเดียวกันใช้ชุดเดียวกันนี้
                  และปีการศึกษาอื่นมีชุดของตัวเอง
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  น้ำหนักทุกหมวดรวมกันต้องเท่ากับ 100 จึงจะบันทึกได้
                </p>
              </div>
            }
            importLabel="นำเข้าสัดส่วนคะแนน"
            onImport={() => setImporting(true)}
          />

          {/*
            #140 asked whether the flag `onImported` passes is needed here at
            all. It is: an import reloads the scheme with the screen still
            mounted, which is every other handler's situation. What this screen
            lacks today is a way to change `sectionId` while that reload is out,
            so the flag is unproved rather than unneeded - sheet 30 says
            ยังไม่ได้ทดสอบ, and the first link between กลุ่มเรียน on this route
            makes it a row.

            4 November 2569 (#266) - *a way to change `sectionId` while that
            reload is out* exists after all, and the sentence above was wrong
            about the mechanism rather than about the mark: `141b`'s asymmetric
            jump - last year's screen by address, dashboard, this year's
            Section, this year's screen, then `window.history.go(-3)` - is that
            way, and ten rows of
            `e2e/tests/266b-the-list-a-handler-reloads-across-a-section-jump.spec.js`
            take it. What stops this half is the fixture: the scheme is replaced
            whole, so the file must total 100, hold no duplicate category and
            drop no category an activity points at. Tracker #268. Sheet 30 still
            says ยังไม่ได้ทดสอบ, for that reason and not for this one
            (#141, #245, #54).
          */}
          <ImportPanel
            open={importing}
            onClose={() => setImporting(false)}
            title="นำเข้าสัดส่วนคะแนนจากไฟล์"
            subtitle="ไฟล์หนึ่งคือทั้งชุด — หมวดที่ไม่อยู่ในไฟล์จะถูกลบออก และน้ำหนักทั้งไฟล์ต้องรวมได้ 100"
            templateName="weighting-scheme-template.csv"
            target={sectionId}
            fetchTemplate={() => importTemplate(sectionId)}
            send={csv => importWeights(sectionId, csv)}
            onStart={() => setNotice(null)}
            onImported={() => {
              const drawing = onScreen.current
              drawing(() => onScreen.current === drawing)
            }}
            onError={error => {
              if (!error.expired)
                setNotice({ error: true, message: error.message })
            }}
          />

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <ul className="space-y-3">
              {draft.map((row, index) => (
                <li
                  key={row.score_ratio_id ?? `new-${index}`}
                  className="flex items-end gap-3"
                >
                  <label className="block grow">
                    <span className="mb-1 block text-sm text-gray-500">
                      หมวดคะแนนที่ {index + 1}
                    </span>
                    <input
                      type="text"
                      value={row.score_category}
                      onChange={event =>
                        set(index, 'score_category', event.target.value)
                      }
                      placeholder="เช่น โครงงาน"
                      aria-label={`ชื่อหมวดคะแนนที่ ${index + 1}`}
                      className="w-full rounded-lg border border-gray-300 p-2.5 text-sm text-gray-900"
                    />
                  </label>
                  <label className="block w-28">
                    <span className="mb-1 block text-sm text-gray-500">
                      น้ำหนัก
                    </span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={row.weight}
                      onChange={event =>
                        set(index, 'weight', event.target.value)
                      }
                      aria-label={`น้ำหนักหมวดคะแนนที่ ${index + 1}`}
                      className="w-full rounded-lg border border-gray-300 p-2.5 text-sm text-gray-900"
                    />
                  </label>
                  <RowAction
                    kind="remove"
                    label={`ลบหมวดคะแนนที่ ${index + 1}`}
                    onClick={() =>
                      setRemoving({ index, name: row.score_category })
                    }
                  />
                </li>
              ))}
            </ul>

            {draft.length === 0 && (
              <p className={EMPTY_BOX}>
                ยังไม่มีหมวดคะแนนของปีการศึกษา {data.offering.academic_year}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  setDraft(current => [
                    ...current,
                    { score_category: '', weight: '' },
                  ])
                }
                className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                เพิ่มหมวดคะแนน
              </button>

              <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1">
                {/* The courtesy copy of the rule the server enforces. */}
                <p
                  className={`text-sm font-medium ${
                    total === 100 ? 'text-green-700' : 'text-red-600'
                  }`}
                >
                  รวม {total} / 100
                </p>
                {/*
                  The same fact in words — #122. The line above said it in a
                  colour and in nothing else, and red against green is the
                  distinction most likely not to arrive. Note what that colour
                  actually meant here: `=== 100`, so it never said *over* at
                  all, and short of a hundred is refused just as firmly.

                  Its own element, and the number stays out of it. A live
                  region holding `รวม {total} / 100` would read the running
                  total out again on every keystroke; this one changes only
                  when the answer changes, which is three times in a session
                  rather than three times a number.

                  `aria-live` rather than `role="status"`: the roles this app
                  announces refusals with belong to `Notice`, and specs across
                  the store filter `getByRole('status')` on the text they
                  expect. A validation hint that appears while typing is the
                  case #111 set aside for exactly this reason, and adding a
                  fifth `status` to a screen would put a second one inside
                  every unfiltered lookup that ever visits it.
                */}
                <p
                  aria-live="polite"
                  className={`text-sm ${
                    total === 100 ? 'text-green-700' : 'text-red-600'
                  }`}
                >
                  {verdictOf(total)}
                </p>
                <button
                  type="button"
                  onClick={save}
                  disabled={busy}
                  className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary_hover disabled:opacity-60"
                >
                  บันทึก
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        title="ลบหมวดคะแนน"
        message={
          removing
            ? `ต้องการนำ${removing.name ? `หมวด "${removing.name}"` : 'หมวดใหม่'}ออกจากสัดส่วนคะแนนหรือไม่ การลบมีผลเมื่อกดบันทึก และทุกกลุ่มเรียนของรายวิชานี้จะใช้ชุดที่แก้แล้ว`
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
 * Which side of a hundred the draft is on, as a sentence — #122.
 *
 * Three states, because BR-05 is an equality: short is as unsaveable as over,
 * and the sentence says which. The Activity editor's total carries two states
 * under a different rule — at most a hundred, where short is merely
 * half-finished — so it says its own words rather than importing these. They
 * are two rules that happen to share a number, and `editorcopiesthescheme` in
 * `mutation/122-weight-total-in-words.py` is what stops them being merged.
 */
const verdictOf = total => {
  if (total > 100) return 'เกิน 100 จึงยังบันทึกไม่ได้'
  if (total < 100) return 'ยังไม่ถึง 100 จึงยังบันทึกไม่ได้'
  return 'ครบ 100 แล้ว บันทึกได้'
}
