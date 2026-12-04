import { useEffect, useRef, useState } from 'react'

import ContentMotionDIV from '../ContentMotionDIV'
import FormDialog from '../FormDialog'
import { BackArrow, BACK_BUTTON } from '../BackButton'
import RowAction, { RowActions } from '../RowAction'
import TeacherPicker from './TeacherPicker'
import { termLabel } from './terms'
import { EMPTY_BOX } from '../../lib/emptyBox'

/**
 * The กลุ่มเรียน of one Offering — #23's second, third and fourth criteria.
 *
 * The second grain of this screen. An Offering is the subject-in-a-term; a
 * Section is a class within it, and the number is a label rather than a count —
 * `พ1` and `01` are both real section numbers, which is why the column is text
 * and why this panel offers renaming rather than only adding and removing.
 *
 * The same number under two different subjects is ordinary and the same number
 * twice under one Offering is a mistake. Both are the database's answer, not
 * this panel's: the constraint is per Offering, so nothing here has to know the
 * rule for it to hold.
 *
 * Each row says how many students are enrolled, because that is what decides
 * whether it can be removed at all, and a screen that only learns of the
 * refusal from the server cannot warn anybody before they press the button.
 *
 * ## Two forms, and #228's answer reaches them differently
 *
 * #249, which is #228's answer of 26 ตุลาคม 2569 reaching this panel:
 * `components/users/UserForm.js` carries the reasons. The mount point is
 * `pages/Offerings.js:698`, the only one on 30 ตุลาคม 2569 (#220). This file
 * holds **two** forms, which is one of the six things `save-window-fields.js`
 * says it cannot measure - the marker below is read from the file, so it has to
 * be read as a sentence about the form it names and not about this file.
 *
 * **เพิ่มกลุ่มเรียน closes its field, and keeps the number in it.** The flag is
 * this form's own, so a rename opened while the add is out is live. The number
 * is cleared **where the save succeeded** rather than at the press - the shape
 * `TeacherPicker`'s box below is given, and #228's own sentence read on this
 * form: a field emptied while the save is out shows the person nothing of what
 * is being saved, and a refusal then leaves them with neither the number nor a
 * way to send it again. `142a`'s first Offerings row typed the number a second
 * time for exactly that reason, and this ticket took that line out rather than
 * re-aiming it: the row's claim is read off the button directly now.
 *
 * **แก้ไขเลขกลุ่มเรียน is a dialog since #343** (2 December 2569, the owner's
 * answer on #335, `docs/ui-consistency.md` rule 8). Until then it was a field
 * drawn in place of its card's heading, which needed no flag: it took its own
 * field off the screen when it sent, and the marker said so. The dialog stays
 * open across its own save - a refusal is said inside it (#319) - so the field
 * now has a flag, as the marker said it would that day, and the marker went.
 * Not เพิ่มกลุ่มเรียน's `addSending`, which the marker pointed at, but
 * `savingOf` asked of this opening (#336), so a save left out behind ยกเลิก
 * does not lock the next opening's field.
 * เพิ่มกลุ่มเรียน stays the form it was, by the same answer.
 */

// `onDialog` is called unconditionally, so a mount without it throws: asked of
// every mount by `required-props.js` rather than defaulted (#182, #220 - one
// mount point, `pages/Offerings.js`, on 2 December 2569).
export const REQUIRED_PROPS = ['onDialog']

export default function SectionsPanel({
  offering,
  // The programme's name, which the offering does not carry: the page holds the
  // programme list its picker is drawn from and resolves it there (#294).
  // `undefined` where that list does not hold the programme, and the line then
  // keeps the code, which is the only thing left to say (#294 rule 6).
  programName,
  busy,
  onBack,
  // Answers `false` where the save was refused, and anything else - including
  // `undefined` - where it was not. #249 moved this form's clearing from the
  // press to the answer, so that distinction is now what decides whether the
  // number stays in the box for a second try, and it is a contract of the prop
  // rather than of this file: `onAssign` below is given the same one. A prop is
  // not an argument, so nothing can require this of a caller (#182) - the claim
  // is held by `249:sectionclearalways`, which clears unconditionally and dies
  // at *the number after a refusal, which clears nothing*.
  onAddSection,
  // Answers `false` where the save was refused, as `onAddSection` does. Its
  // third argument is the dialog's way to take the refusal (#343): called
  // with the error, it answers `true` where the dialog that sent the save is
  // still up and has drawn it, and `false` where the page has to say it.
  onRenameSection,
  onRemoveSection,
  onAssign,
  // Told whether the rename's dialog is up, so that the page's banner can
  // stand down behind it (#341's answer ข). The banner stays in
  // `pages/Offerings.js` rather than moving in here: `held-sentences.js`
  // reads a file's `<Notice>`s, and one drawn through a component is a banner
  // it cannot see - moving it read that screen's hold as one under a cover,
  // which it is not, the panel still being drawn in place of the list (#343,
  // 2 December 2569). Called from an effect keyed on it, so it has to keep
  // its identity: the page hands a `useCallback` that also clears the banner
  // as the dialog opens (#349, 3 December 2569) - a new function each render
  // would clear it on every render the dialog is up.
  onDialog,
}) {
  const [adding, setAdding] = useState('')
  const [addSending, setAddSending] = useState(false)
  // The section the dialog is open on, and what is typed into it.
  const [renaming, setRenaming] = useState(null)
  const [renamed, setRenamed] = useState('')
  // The dialog's own refusal, in `AchievementCriteria.js`' shape (#319, #331).
  const [refused, setRefused] = useState(null)
  // Which opening has its own save out - FormDialog's `saving` (#336).
  const [savingOf, setSavingOf] = useState(null)
  const [staffing, setStaffing] = useState(null)

  /**
   * The last opening of the dialog - #146, `AchievementCriteria.js`'
   * `showing`. Written by every pencil and by nothing else. ยกเลิก is free
   * while the save is out, so another card's pencil can open a second dialog
   * before the first answer lands; that answer then closes nothing and draws
   * nothing in the dialog, and its refusal goes to the page, where
   * `pages/Offerings.js`' `onSection` says it named by the Offering (#143).
   */
  const showing = useRef(null)

  // Whether the dialog is up, for the refusal, and its refusal goes with it.
  const formShown = useRef(false)
  useEffect(() => {
    formShown.current = renaming !== null
    if (renaming === null) setRefused(null)
    onDialog(renaming !== null)
  }, [renaming, onDialog])
  // And down again if the panel goes with the dialog up.
  useEffect(() => () => onDialog(false), [onDialog])

  const opened = savingOf !== null && savingOf === showing.current

  const submitRename = async event => {
    event.preventDefault()
    const opening = showing.current
    setSavingOf(opening)
    try {
      const saved = await onRenameSection(renaming, renamed.trim(), error => {
        if (error.expired || !formShown.current || showing.current !== opening) return false
        setRefused({ error: true, message: error.message })
        return true
      })
      // Closes its own dialog and no other (#146).
      if (saved !== false && showing.current === opening) setRenaming(null)
    } finally {
      setSavingOf(of => (of === opening ? null : of))
    }
  }

  const sections = offering.sections ?? []

  return (
    <>
    <ContentMotionDIV className="space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-medium text-primary">
            {/* label-code: the heading of the offering this panel is working on, which is the
                screen's identity and not a label anybody chose from (#93) */}
            {offering.subject_id} {offering.subject_name_th}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {/* #294 - the programme by its name and not its code, the owner's
                answer of 20 November 2569 for every screen but the two that
                manage organisation units */}
            ภาคการศึกษา {termLabel(offering)} · หลักสูตร
            {programName ?? ` ${offering.program_id}`}
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className={BACK_BUTTON}
        >
          <BackArrow />
          กลับไปหน้ารายการ
        </button>
      </div>

      <form
        onSubmit={async event => {
          event.preventDefault()
          setAddSending(true)
          try {
            if ((await onAddSection(adding.trim())) !== false) setAdding('')
          } finally {
            setAddSending(false)
          }
        }}
        className="flex flex-wrap items-end gap-3 rounded-lg bg-gray-50 p-4"
      >
        <label className="block">
          <span className="mb-1 block text-sm text-gray-500">เลขกลุ่มเรียน</span>
          <input
            value={adding}
            onChange={event => setAdding(event.target.value)}
            disabled={addSending}
            placeholder="เช่น 1 หรือ พ1"
            maxLength={10}
            className="rounded-lg border border-gray-300 p-2.5 text-sm text-gray-900"
          />
        </label>
        <button
          type="submit"
          disabled={busy || !adding.trim()}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary_hover disabled:opacity-60"
        >
          เพิ่มกลุ่มเรียน
        </button>
      </form>

      {sections.length === 0 && (
        <p className={EMPTY_BOX}>
          ยังไม่มีกลุ่มเรียนในรายวิชาที่เปิดสอนนี้
        </p>
      )}

      {/* A list rather than a stack of divs, and each item named by its own
          number: a section is one thing among several and the number is what
          tells them apart, so that is what the item is called. It is also the
          only stable handle the browser seam has on one card - the cards carry
          the same buttons as each other and differ only in their heading. */}
      <ul className="space-y-3">
        {sections.map(section => (
          <li
            key={section.section_id}
            aria-label={`กลุ่มเรียน ${section.section_number}`}
            className="rounded-xl border border-gray-200 p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-medium text-gray-900">กลุ่มเรียน {section.section_number}</h3>
                <p className="mt-1 text-sm text-slate-500">
                  นักศึกษาลงทะเบียน {section.student_count} คน
                  {section.student_count > 0 && ' — ลบกลุ่มเรียนนี้ไม่ได้'}
                </p>
              </div>

              {/* #313 - the same squares as every row action
                  (`docs/ui-consistency.md` rule 4), not the words they were.
                  The words stay the names and so the tooltips, unchanged:
                  the owner's rule moved the icon, not the wording (docs/06
                  §Out of Scope). The card's own `aria-label` is what tells
                  two cards' buttons apart. */}
              <RowActions>
                <RowAction
                  kind="edit"
                  label="แก้ไขเลขกลุ่มเรียน"
                  onClick={() => {
                    showing.current = {}
                    setRenamed(section.section_number)
                    setRenaming(section)
                  }}
                />
                <RowAction
                  kind="assign"
                  label="กำหนดผู้สอน"
                  onClick={() =>
                    setStaffing(current =>
                      current === section.section_id ? null : section.section_id
                    )
                  }
                />
                <RowAction
                  kind="remove"
                  label="ลบกลุ่มเรียน"
                  onClick={() => onRemoveSection(section)}
                />
              </RowActions>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {section.teachers.length === 0 && (
                <span className="text-sm text-slate-500">ยังไม่ได้กำหนดผู้สอน</span>
              )}
              {section.teachers.map(teacher => (
                <span
                  key={teacher.user_id}
                  className="rounded-full bg-blue-100 px-3 py-1 text-xs text-blue-800"
                >
                  {[teacher.title_th, teacher.first_name_th, teacher.last_name_th]
                    .filter(Boolean)
                    .join(' ') || teacher.user_id}
                </span>
              ))}
            </div>

            {staffing === section.section_id && (
              <div className="mt-3">
                <TeacherPicker
                  section={section}
                  busy={busy}
                  onCancel={() => setStaffing(null)}
                  onSave={async userIds => {
                    // Closed only when the save went through. A refusal leaves
                    // the box open with the ticks still in it, which is the
                    // only state from which the person can fix what was wrong.
                    if ((await onAssign(section, userIds)) !== false) setStaffing(null)
                  }}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
    </ContentMotionDIV>

    {/* #343 - outside the panel's motion box, which carries a transform for
        as long as it animates, and a transform makes a `fixed` child fixed to
        the box rather than to the page. Outside it the cover does not depend
        on the animation having finished. A sibling in a fragment, so the
        motion box's lines keep their indentation and every mutant anchored
        on them stays where it was (#249, #294, #313). Since #338
        (3 December 2569) `FormDialog` draws into `document.body`, so the
        transform no longer reaches the cover wherever this is written; the
        placement stays, being what those anchors quote. */}
    {renaming !== null && (
      <FormDialog
        title={`แก้ไขเลขกลุ่มเรียน ${renaming.section_number}`}
        notice={refused}
        saving={opened}
        onCancel={() => setRenaming(null)}
      >
        <form onSubmit={submitRename} className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm text-gray-500">เลขกลุ่มเรียน</span>
            <input
              value={renamed}
              onChange={event => setRenamed(event.target.value)}
              // This opening's own save and no other's (#336): a save left
              // out behind ยกเลิก does not lock the next dialog's field.
              disabled={opened}
              maxLength={10}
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
              disabled={busy || !renamed.trim()}
              className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary_hover disabled:opacity-60"
            >
              บันทึก
            </button>
          </div>
        </form>
      </FormDialog>
    )}
    </>
  )
}
