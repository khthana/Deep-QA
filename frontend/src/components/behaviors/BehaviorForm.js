import { useEffect, useState } from 'react'

import ContentMotionDIV from '../ContentMotionDIV'
import { COGNITIVE_LEVELS, LEARNING_ACTIVITIES } from './labels'

/**
 * The one form, used for adding and for editing — as CloForm is for #27.
 *
 * ## The two dropdowns are the permitted values and nothing else
 *
 * The ticket's third and fourth criteria. R064's six cognitive levels and
 * R063's four activity kinds are closed lists — enums in the database, checked
 * again by the route — so the options are a constant here rather than a fetch:
 * a list that cannot change per request has nothing to ask the server for. The
 * enum value goes over the wire; the Thai label is display copy and lives in
 * one place (`labels.js`), shared with the rows.
 *
 * Neither select offers an empty choice as a real state. A behaviour with no
 * cognitive level is not half-finished the way a CLO with no PLO is — the
 * column is NOT NULL and the level is half of what the record is for — so the
 * blank is a prompt, disabled once a choice exists, and บันทึก stays off until
 * all three fields are given.
 *
 * ## No number field
 *
 * The sequence number is position and the server assigns it — the next free
 * number on add, closed up on delete. A form that offered the number would be
 * offering a field the server is going to ignore.
 *
 * ## The three fields are closed while this form's own save is out
 *
 * #249, which is #228's answer of 26 ตุลาคม 2569 reaching this form:
 * `components/users/UserForm.js` carries the reasons for the fifteen files of
 * that population, and the one measurement that is this form's own is the mount
 * point — `pages/MeasurableBehaviors.js:205`, the only one on 30 ตุลาคม 2569,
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
 * Dated 1 December 2569 (#330): the form is a dialog now, its cover lies over
 * every other card's pencil and the way to another card is ยกเลิก, so the second
 * card's form is a fresh mount and the re-render described above cannot be
 * built. No mutant aims at the effect on this form; the paragraph above is the
 * record of the day it was written.
 */
export default function BehaviorForm({ behavior, busy, onSubmit, onCancel }) {
  const [draft, setDraft] = useState(EMPTY)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    setDraft(behavior ? read(behavior) : EMPTY)
    // The way back in, for the one state `.finally` cannot reach: this form is
    // drawn above its list, so a pencil on another card arrives while this
    // card's save is still out and the component is re-rendered rather than
    // remounted (#220, #227). The subject changing is that arrival, so the flag
    // comes down with the draft it was raised over.
    //
    // Unreachable since #330 (1 December 2569): the form is a dialog whose
    // cover lies over every other card's pencil, so the way to another card is
    // ยกเลิก, which takes this component with the dialog - the next form is a
    // fresh mount with the flag down. Kept, dated: what would make it reachable
    // again is a form drawn with no cover over the list.
    setSending(false)
  }, [behavior])

  const set = (field, value) => setDraft(current => ({ ...current, [field]: value }))
  const complete =
    draft.behavior_detail.trim() && draft.cognitive_level && draft.learning_activity

  return (
    <ContentMotionDIV>
      {/* The box and the heading are `components/FormDialog.js`' since #330
          (1 December 2569): the form is a dialog over the list. */}
      <form
        onSubmit={event => {
          event.preventDefault()
          setSending(true)
          onSubmit({
            behavior_detail: draft.behavior_detail.trim(),
            cognitive_level: draft.cognitive_level,
            learning_activity: draft.learning_activity,
          }).finally(() => setSending(false))
        }}
        className="space-y-4"
      >
        <label className="block">
          <span className="mb-1 block text-sm text-gray-500">รายละเอียดพฤติกรรม</span>
          <textarea
            value={draft.behavior_detail}
            onChange={event => set('behavior_detail', event.target.value)}
            disabled={sending}
            rows={2}
            placeholder="สิ่งที่นักศึกษาทำให้เห็นได้ เช่น เขียนโปรแกรมจัดการข้อยกเว้นได้ถูกต้อง"
            aria-label="รายละเอียดพฤติกรรม"
            className="w-full rounded-lg border border-gray-300 p-2.5 text-sm text-gray-900"
          />
        </label>

        {/* Two fixed sets, so two narrow selects on one line from `md`
            (`docs/ui-form-layout.md` rules 4 and 11 - #357, from the walk of
            sheet 291 on 4 December 2569). The longest choice,
            สร้างสรรค์/ออกแบบ, is 114px of text at 14px in 138 of room before
            the arrow - measured, and still owed a look by eye
            (`docs/acceptance/357-forms-to-the-layout-rules.md` row 6). */}
        <div className="flex flex-col gap-4 md:flex-row">
          <label className="block">
            <span className="mb-1 block text-sm text-gray-500">ระดับพุทธิพิสัย</span>
            <select
              value={draft.cognitive_level}
              onChange={event => set('cognitive_level', event.target.value)}
              disabled={sending}
              aria-label="ระดับพุทธิพิสัย"
              className="w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm text-gray-900 md:w-40"
            >
              <option value="" disabled>
                เลือกระดับ
              </option>
              {COGNITIVE_LEVELS.map(level => (
                <option key={level.value} value={level.value}>
                  {level.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-sm text-gray-500">กิจกรรมการเรียนรู้</span>
            <select
              value={draft.learning_activity}
              onChange={event => set('learning_activity', event.target.value)}
              disabled={sending}
              aria-label="กิจกรรมการเรียนรู้"
              className="w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm text-gray-900 md:w-40"
            >
              <option value="" disabled>
                เลือกประเภท
              </option>
              {LEARNING_ACTIVITIES.map(activity => (
                <option key={activity.value} value={activity.value}>
                  {activity.label}
                </option>
              ))}
            </select>
          </label>
        </div>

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
  behavior_detail: '',
  cognitive_level: '',
  learning_activity: '',
}

const read = behavior => ({
  behavior_detail: behavior.behavior_detail ?? '',
  cognitive_level: behavior.cognitive_level ?? '',
  learning_activity: behavior.learning_activity ?? '',
})
