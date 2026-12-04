import { useEffect, useState } from 'react'

import ContentMotionDIV from '../ContentMotionDIV'
import RowAction from '../RowAction'

/**
 * The one form, used for adding and for editing — as WeekForm is for #31.
 *
 * ## Two halves, and the second one is the ticket
 *
 * Above the rule is the piece of work: what it is called, whether it is done
 * alone or in a group, what it is out of, when it is announced and due, which
 * week of the plan it belongs to and which หมวดคะแนน it counts towards. Below
 * the rule is the attribution — one row per CLO with the share of the mark
 * that CLO accounts for — and that half is why the ticket exists. An Activity
 * with no rows is legal and saveable; it simply contributes to no outcome, and
 * the form says so where the rows would be.
 *
 * ## The pickers offer what the server will accept, and nothing else
 *
 * The categories and the CLOs are the Offering's, the weeks are this
 * Section's, and all three arrive in the same request the list does. A CLO
 * already used by another row is not offered again, which is the fifth
 * criterion made unreachable rather than merely refused — the server still
 * refuses it, because a screen is not an authority.
 *
 * ## The total is shown, not enforced
 *
 * Weights are a percentage of this Activity's mark, so the running total is
 * drawn beside the rows the way #30 draws its hundred: over a hundred the save
 * is refused (by the server, in its own words), under a hundred it is a
 * half-finished attribution somebody may come back to. Each row also shows the
 * mark it works out to, because that number — not the percentage — is what
 * #34 will enter marks against.
 *
 * *The way #30 draws its hundred* was truer than intended: both screens said
 * *this is too much* by turning a number red and changing nothing else, which
 * is a fact delivered only to people who can see two shades apart. #122 gave
 * each the sentence its own rule needs — and the rules are not the same one,
 * which is why the words are written here rather than shared with #30.
 *
 * ## The nine fields are closed while this form's own save is out
 *
 * #249, which is #228's answer of 26 ตุลาคม 2569 reaching this form:
 * `components/users/UserForm.js` carries the reasons for the fifteen files of
 * that population, and the measurement that is this form's own is the mount
 * point — `pages/LearningActivities.js:202`, the only one on 30 ตุลาคม 2569,
 * which is what makes `sending` a claim about every place this is drawn (#220).
 *
 * This form is one of the five ผู้สอน card screens, whose ternary swaps the form
 * with the button that opens it and leaves the card list, and its pencils,
 * standing underneath. A pencil on another card therefore arrives **while this
 * card's save is out**, re-rendering this component instead of remounting it,
 * which is why the flag needs the way back in written at the effect the subject
 * keys (#227). The row that reads it as a claim is `249a`'s fifth, on
 * `clos/CloForm.js`; what holds it **here** is `149a` and `151a`, whose rows
 * for this screen were red the evening this landed and die at a `fill` rather
 * than at a claim (#139).
 *
 * **Two of the controls closed here are buttons, which the census cannot see.**
 * `เพิ่มผลการเรียนรู้` and `นำผลการเรียนรู้แถวที่ N ออก` add and remove a
 * weighting row, so they move the very draft the save is carrying — the same
 * parting of what the person sees from what is being saved that the decision is
 * about, reached by a press rather than by typing. `save-window-fields.js` asks
 * about `<input>`, `<select>`, `<textarea>` and the submit button and so counts
 * neither of them; nothing in the suite presses either inside a held window,
 * measured on 30 ตุลาคม 2569.
 *
 * Dated 1 December 2569 (#332): the form is a dialog now, its cover lies over
 * every other card's pencil and the way to another card is ยกเลิก, so the second
 * card's form is a fresh mount and the re-render described above cannot be
 * built. No mutant aims at the effect on this form; the paragraphs above are
 * the record of the day they were written.
 */
export default function ActivityForm({ activity, categories, clos, weeks, busy, onSubmit, onCancel }) {
  const [draft, setDraft] = useState(EMPTY)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    setDraft(activity ? read(activity) : EMPTY)
    // The way back in, for the one state `.finally` cannot reach: this form is
    // drawn above its list, so a pencil on another card arrives while this
    // card's save is still out and the component is re-rendered rather than
    // remounted (#220, #227). The subject changing is that arrival, so the flag
    // comes down with the draft it was raised over.
    //
    // Unreachable since #332 (1 December 2569): the form is a dialog whose
    // cover lies over every other card's pencil, so the way to another card is
    // ยกเลิก, which takes this component with the dialog - the next form is a
    // fresh mount with the flag down. Kept, dated: what would make it reachable
    // again is a form drawn with no cover over the list.
    setSending(false)
  }, [activity])

  const set = (field, value) => setDraft(current => ({ ...current, [field]: value }))

  const setRow = (index, field, value) =>
    setDraft(current => ({
      ...current,
      clo_rows: current.clo_rows.map((row, at) => (at === index ? { ...row, [field]: value } : row)),
    }))

  const addRow = () =>
    setDraft(current => ({
      ...current,
      clo_rows: [...current.clo_rows, { clo_id: String(unusedClo(clos, current.clo_rows) ?? ''), weight: '' }],
    }))

  const dropRow = index =>
    setDraft(current => ({
      ...current,
      clo_rows: current.clo_rows.filter((row, at) => at !== index),
    }))

  const mark = Number(draft.score_number)
  const total = draft.clo_rows.reduce((sum, row) => sum + (Number(row.weight) || 0), 0)
  const complete = draft.activity_name.trim() && draft.score_number.trim() !== ''

  return (
    <ContentMotionDIV>
      {/* The box and the heading are `components/FormDialog.js`' since #332
          (1 December 2569): the form is a dialog over the list. */}
      <form
        onSubmit={event => {
          event.preventDefault()
          setSending(true)
          onSubmit({
            activity_name: draft.activity_name.trim(),
            activity_type: draft.activity_type,
            score_number: draft.score_number.trim(),
            announcement_date: draft.announcement_date || null,
            deadline_date: draft.deadline_date || null,
            course_syllabus_id: draft.course_syllabus_id === '' ? null : Number(draft.course_syllabus_id),
            score_ratio_id: draft.score_ratio_id === '' ? null : Number(draft.score_ratio_id),
            clo_rows: draft.clo_rows
              .filter(row => row.clo_id !== '')
              .map(row => ({ clo_id: Number(row.clo_id), weight: row.weight === '' ? 0 : Number(row.weight) })),
          }).finally(() => setSending(false))
        }}
        className="space-y-4"
      >
        <label className="block">
          <span className="mb-1 block text-sm text-gray-500">ชื่อกิจกรรม</span>
          <input
            type="text"
            value={draft.activity_name}
            onChange={event => set('activity_name', event.target.value)}
            disabled={sending}
            placeholder="เช่น โครงงานย่อยที่ 1 — คลาสและอ็อบเจกต์"
            aria-label="ชื่อกิจกรรม"
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm text-gray-900"
          />
        </label>

        {/* Laid out by `docs/ui-form-layout.md` (#357, from the walk of sheet
            291 on 4 December 2569): the type is a fixed set (rule 4,
            `md:w-40`) and the full score a short field (rule 2, `md:w-32`),
            side by side from `md` (rule 11); the score category is a name
            and has a full-width line of its own (rule 4). */}
        <div className="flex flex-col gap-4 md:flex-row">
          <label className="block">
            <span className="mb-1 block text-sm text-gray-500">ประเภท</span>
            <select
              value={draft.activity_type}
              onChange={event => set('activity_type', event.target.value)}
              disabled={sending}
              aria-label="ประเภท"
              className={`w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm text-gray-900 ${CHOICE}`}
            >
              <option value="individual">งานเดี่ยว</option>
              <option value="group">งานกลุ่ม</option>
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-sm text-gray-500">คะแนนเต็ม</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={draft.score_number}
              onChange={event => set('score_number', event.target.value)}
              disabled={sending}
              aria-label="คะแนนเต็ม"
              className={`w-full rounded-lg border border-gray-300 p-2.5 text-sm text-gray-900 ${SHORT}`}
            />
          </label>
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm text-gray-500">หมวดคะแนน</span>
            <select
              value={draft.score_ratio_id}
              onChange={event => set('score_ratio_id', event.target.value)}
              disabled={sending}
              aria-label="หมวดคะแนน"
              className="w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm text-gray-900"
            >
              <option value="">ยังไม่ระบุ</option>
              {categories.map(category => (
                <option key={category.score_ratio_id} value={category.score_ratio_id}>
                  {category.score_category}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* The two dates `md:w-40`, side by side (rule 7); the week names
            its topic, so it has a full-width line of its own (rule 4). */}
        <div className="flex flex-col gap-4 md:flex-row">
          <label className="block">
            <span className="mb-1 block text-sm text-gray-500">วันที่ประกาศ (ไม่บังคับ)</span>
            <input
              type="date"
              value={draft.announcement_date}
              onChange={event => set('announcement_date', event.target.value)}
              disabled={sending}
              aria-label="วันที่ประกาศ"
              className={`w-full rounded-lg border border-gray-300 p-2.5 text-sm text-gray-900 ${CHOICE}`}
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm text-gray-500">กำหนดส่ง (ไม่บังคับ)</span>
            <input
              type="date"
              value={draft.deadline_date}
              onChange={event => set('deadline_date', event.target.value)}
              disabled={sending}
              aria-label="กำหนดส่ง"
              className={`w-full rounded-lg border border-gray-300 p-2.5 text-sm text-gray-900 ${CHOICE}`}
            />
          </label>
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm text-gray-500">สัปดาห์ในแผนการสอน (ไม่บังคับ)</span>
            <select
              value={draft.course_syllabus_id}
              onChange={event => set('course_syllabus_id', event.target.value)}
              disabled={sending}
              aria-label="สัปดาห์ในแผนการสอน"
              className="w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm text-gray-900"
            >
              <option value="">ไม่ระบุสัปดาห์</option>
              {weeks.map(week => (
                <option key={week.id} value={week.id}>
                  สัปดาห์ที่ {week.week_no} · {week.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        <section aria-label="ความเชื่อมโยงกับผลการเรียนรู้" className="border-t border-gray-200 pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-medium text-slate-600">ความเชื่อมโยงกับผลการเรียนรู้</h3>
            <div className="flex flex-wrap items-baseline justify-end gap-y-1">
              <p className="text-sm text-slate-400">
                รวมน้ำหนัก <span className={total > 100 ? 'font-medium text-red-600' : 'font-medium text-slate-600'}>{total}</span> / 100
              </p>
              {/*
                The red on that number was the whole of what said it was too
                much — #122. Here the sentence appears only over a hundred,
                because that is the only state this screen refuses: under is a
                half-finished attribution somebody may come back to, and
                announcing the ordinary case on every keystroke is the noise a
                polite live region is supposed to avoid. สัดส่วนคะแนน has three
                states to report and reports all three; the difference is the
                rule, not the styling.

                The element is here whether or not it has anything to say,
                because a live region added to the page at the same moment as
                its text is a region a reader may never have been told about.

                `total > 100` is spelt out three times rather than hoisted to
                one `const`. The colour and the words really are the same rule
                on this screen, but `editorcopiesthescheme` mutates the words
                and nothing else; fuse the two and that mutant moves the colour
                as well, and stops being able to say that the *sentence* is
                what follows this screen's rule rather than #30's.
              */}
              <p
                aria-live="polite"
                className={total > 100 ? 'ml-3 text-sm font-medium text-red-600' : ''}
              >
                {total > 100 ? 'เกิน 100 จึงยังบันทึกไม่ได้' : ''}
              </p>
            </div>
          </div>

          {draft.clo_rows.length === 0 ? (
            <p className="mt-2 rounded-lg border border-dashed border-gray-300 p-4 text-sm text-slate-400">
              ยังไม่ได้เชื่อมโยงผลการเรียนรู้ กิจกรรมนี้จะไม่ถูกนับในผลลัพธ์การเรียนรู้ข้อใดเลย
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {draft.clo_rows.map((row, index) => (
                <li key={index} className="grid gap-2 sm:grid-cols-[1fr_7rem_6rem_auto] sm:items-center">
                  <select
                    value={row.clo_id}
                    onChange={event => setRow(index, 'clo_id', event.target.value)}
                    disabled={sending}
                    aria-label={`ผลการเรียนรู้แถวที่ ${index + 1}`}
                    className="w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm text-gray-900"
                  >
                    <option value="">เลือกผลการเรียนรู้</option>
                    {clos
                      .filter(clo => clo.clo_id === Number(row.clo_id) || !taken(draft.clo_rows, index, clo.clo_id))
                      .map(clo => (
                        <option key={clo.clo_id} value={clo.clo_id}>
                          {clo.clo_number} · {clo.clo_detail}
                        </option>
                      ))}
                  </select>

                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={row.weight}
                    onChange={event => setRow(index, 'weight', event.target.value)}
                    disabled={sending}
                    aria-label={`น้ำหนักแถวที่ ${index + 1}`}
                    className="w-full rounded-lg border border-gray-300 p-2.5 text-sm text-gray-900"
                  />

                  {/* What the percentage is worth in marks — the number #34
                      enters against, and the reason the share is a percentage
                      here rather than a mark typed twice. */}
                  <p className="text-sm text-slate-400">
                    {Number.isFinite(mark) && row.weight !== ''
                      ? `${Math.round(mark * Number(row.weight)) / 100} คะแนน`
                      : '—'}
                  </p>

                  {/* justify-self-start as the bare bin had, or the square
                      stretches across the one-column grid below sm (#273). */}
                  <div className="justify-self-start">
                    <RowAction
                      kind="remove"
                      label={`นำผลการเรียนรู้แถวที่ ${index + 1} ออก`}
                      disabled={sending}
                      onClick={() => dropRow(index)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            onClick={addRow}
            disabled={sending || draft.clo_rows.length >= clos.length}
            className="mt-3 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-60"
          >
            เพิ่มผลการเรียนรู้
          </button>
        </section>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={busy || !complete}
            className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary_hover disabled:opacity-60"
          >
            บันทึก
          </button>
        </div>
      </form>
    </ContentMotionDIV>
  )
}

const EMPTY = {
  activity_name: '',
  activity_type: 'individual',
  score_number: '',
  announcement_date: '',
  deadline_date: '',
  course_syllabus_id: '',
  score_ratio_id: '',
  clo_rows: [],
}

/** timestamptz on the wire, `yyyy-mm-dd` in the field. */
// #357's widths (`docs/ui-form-layout.md` rules 2, 4 and 7), copied per file
// as #290's are (#68).
const SHORT = 'md:w-32'
const CHOICE = 'md:w-40'

const dateField = value => (value ? String(value).slice(0, 10) : '')

/** The sixth criterion: an edit opens on what is there, rows and all. */
const read = activity => ({
  activity_name: activity.activity_name ?? '',
  activity_type: activity.activity_type ?? 'individual',
  score_number: String(Number(activity.score_number ?? 0)),
  announcement_date: dateField(activity.announcement_date),
  deadline_date: dateField(activity.deadline_date),
  course_syllabus_id: activity.course_syllabus_id === null ? '' : String(activity.course_syllabus_id),
  score_ratio_id: activity.score_ratio_id === null ? '' : String(activity.score_ratio_id),
  clo_rows: (activity.clo_rows ?? []).map(row => ({
    clo_id: String(row.clo_id ?? ''),
    weight: String(row.weight ?? ''),
  })),
})

/** Is this CLO already spoken for by a row other than this one? */
const taken = (rows, index, cloId) =>
  rows.some((row, at) => at !== index && Number(row.clo_id) === cloId)

/** The first CLO no row holds, so a new row opens on something usable. */
const unusedClo = (clos, rows) =>
  clos.find(clo => !rows.some(row => Number(row.clo_id) === clo.clo_id))?.clo_id
