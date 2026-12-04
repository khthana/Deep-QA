import { useEffect, useState } from 'react'

import ContentMotionDIV from '../ContentMotionDIV'
import { listOfferableSubjects } from '../../api/offerings'
import { programNamed } from '../../lib/unitNamed'

/**
 * The form that opens a รายวิชา for a term — #23's first criterion.
 *
 * **Since 17 พ.ย. 2569 the term is not a field** - the owner's answer in #279: the form
 * opens a subject in the term the list is showing, named in its heading, and a
 * person who wants another term picks it on the list first. So a save can no
 * longer land outside the term the list is on; the หลักสูตร is still a field
 * here, and still can (#247).
 *
 * There is no edit half to this one, and that is the difference from every form
 * before it. All four fields are the key: the หลักสูตร, the รายวิชา, the
 * ปีการศึกษา and the ภาคการศึกษา. Moving an Offering to another term is closing
 * one and opening another, because the sections, the enrolments and every mark
 * beneath it belong to the term they were recorded in.
 *
 * The subject picker is a list rather than a search box, which is the opposite
 * of #18's. What may be opened is what that หลักสูตร contains — a few dozen
 * subjects, not the university's whole catalogue — so it fits in a dropdown, and
 * a person who has to type a code they cannot see is a person guessing. It is
 * also the sixth criterion drawn as a control: a subject that is not in the
 * curriculum is refused by the server, and offering it here would be offering a
 * choice that comes back as a refusal.
 *
 * It reloads whenever the programme changes, because it is a property of the
 * programme and not of the account.
 *
 * ## The four fields are closed while this form's own save is out
 *
 * #249, which is #228's answer of 26 ตุลาคม 2569 reaching this form:
 * `components/users/UserForm.js` carries the reasons. The mount point is
 * `pages/Offerings.js:763`, the only one on 30 ตุลาคม 2569 (#220), and two
 * things here are this form's own.
 *
 * **Nothing clears the flag on a re-seed, on purpose** - the reason
 * `students/StudentForm.js` gives: there is no edit half, the page draws this
 * only while `adding`, so a later form is a remount, and the effect above
 * cannot carry the line because it is keyed on `onlyOne`, which is derived by
 * identity and re-runs whenever the programmes are read again (#232, #233).
 * `146a:861` types into a form opened again after ยกเลิก, which is that
 * remount, and stays green.
 *
 * **And the รายวิชา picker is where #249's own measurement of the census
 * landed.** `save-window-fields.js` reads whether a `disabled` **exists**, not
 * whose flag it is: that field counted as `flagged` behind `loading`, the flag
 * of the *read* that fetches the offerable subjects, which is down long before
 * anybody can press เปิดรายวิชา. So `bare` is a lower bound, and the fix is
 * read per file rather than per number - the ticket says so from this line.
 */

const field =
  'block w-full rounded-lg border border-gray-300 p-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100'
const labelling = 'mb-1 block text-sm text-gray-500'

function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className={labelling}>{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  )
}

export default function OfferingForm({
  programs,
  defaultProgram,
  term,
  busy,
  onSave,
  onCancel,
}) {
  const usable = programs.filter(program => program.is_active !== false)
  const onlyOne = usable.length === 1 ? usable[0] : null

  // The term is not in the draft since 17 พ.ย. 2569 (#279): it is the list's, handed
  // in as `term`, and it cannot change while the form is drawn because the
  // picker is drawn in the branch this form replaces. Since #325 (30 November
  // 2569) the picker is drawn under the dialog instead, and what keeps it from
  // being pressed is the `FormDialog` cover, a `fixed inset-0` box over the
  // whole screen, and its `focusin` trap - the claim held, the reason
  // that sentence gives for it did not (#54, #130).
  const [draft, setDraft] = useState({
    program_id: '',
    subject_id: '',
  })
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)

  // The curriculum the list is filtered to, while that is still one this
  // account may open a subject in - #234, whose reasons are in
  // `rubrics/RubricForm.js` at `58d15b4`. This form draws its picker from `usable` alone, so
  // a retired curriculum arriving here was a value with no option to show it:
  // the picker read as the one still running while the draft held the closed
  // one, and the subjects were read for a curriculum the server refuses.
  //
  // The name says `Program` because this one is a **curriculum code** while the
  // `filtered` in the three sibling forms is a boolean; the effect below reads
  // the value, where theirs read the condition. One name for two types across
  // four copies is what the fifth copy would get wrong.
  const filteredProgram = usable.some(program => program.program_id === defaultProgram)
    ? defaultProgram
    : ''

  // form-identity: `onlyOne` is derived from an answer by identity, so this
  // effect re-runs every time the screen reads the programmes again - #232's
  // and #233's subject. It is left as it is for the reason `students/StudentForm.js`
  // gives: every line below fills a field only when it is empty, so no re-read
  // can reach what anybody has typed. Measured 26 October 2569; these two are
  // the only forms of the seven carrying `onlyOne` that are exempt by that
  // shape, and the exemption ends the day one of these lines drops its `||`.
  useEffect(() => {
    setDraft(current => ({
      ...current,
      // Whatever the list is being read at: opening a subject is almost always
      // the next thing after looking at the term it belongs to.
      program_id: current.program_id || filteredProgram || onlyOne?.program_id || '',
    }))
  }, [filteredProgram, onlyOne])

  useEffect(() => {
    if (!draft.program_id) {
      setSubjects([])
      return undefined
    }
    let cancelled = false
    setLoading(true)
    listOfferableSubjects(draft.program_id)
      .then(({ subjects: offerable }) => {
        if (!cancelled) setSubjects(offerable)
      })
      .catch(() => {
        if (!cancelled) setSubjects([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [draft.program_id])

  const set = key => event =>
    setDraft(current => ({
      ...current,
      [key]: event.target.value,
      // A subject belongs to the programme it was picked from, so changing the
      // programme cannot leave the old choice standing.
      ...(key === 'program_id' ? { subject_id: '' } : {}),
    }))

  const complete = draft.program_id && draft.subject_id

  const submit = event => {
    event.preventDefault()
    setSending(true)
    onSave({
      program_id: draft.program_id,
      subject_id: draft.subject_id,
      academic_year: term.academic_year,
      semester: Number(term.semester),
    }).finally(() => setSending(false))
  }

  return (
    // #325: the box and the heading are `FormDialog`'s now - the page draws
    // this inside one, titled with the heading that was here.
    <ContentMotionDIV>

      <form onSubmit={submit} className="space-y-4">
        {/* Both are names, so each has a full-width line of its own, the
            grey box as much as the select (`docs/ui-form-layout.md` rule 4 -
            #357, from the walk of sheet 291 on 4 December 2569). */}
        <div className="space-y-4">
          <Field label="หลักสูตร">
            {usable.length > 1 ? (
              <select
                value={draft.program_id}
                onChange={set('program_id')}
                className={field}
                disabled={sending}
                required
              >
                <option value="">เลือกหลักสูตร</option>
                {usable.map(program => (
                  <option key={program.program_id} value={program.program_id}>
                    {programNamed(program)}
                  </option>
                ))}
              </select>
            ) : (
              <span className="block rounded-lg bg-gray-100 p-2.5 text-sm text-gray-900">
                {/* #298: a nameless one reads like the picker, the kind word
                    beside the label's by the owner's answer (lib/unitNamed). */}
                {onlyOne ? programNamed(onlyOne) : '—'}
              </span>
            )}
          </Field>

          <Field
            label="รายวิชา"
            hint="เฉพาะรายวิชาที่อยู่ในหลักสูตรนี้และยังใช้งานอยู่ หากไม่พบให้เพิ่มเข้าหลักสูตรที่หน้ารายวิชาในหลักสูตรก่อน"
          >
            <select
              value={draft.subject_id}
              onChange={set('subject_id')}
              className={field}
              disabled={sending || !draft.program_id || loading}
              required
            >
              <option value="">
                {loading ? 'กำลังโหลด…' : 'เลือกรายวิชา'}
              </option>
              {subjects.map(subject => (
                <option key={subject.subject_id} value={subject.subject_id}>
                  {subject.subject_name_th}
                </option>
              ))}
            </select>
          </Field>

        </div>

        <div className="flex justify-end gap-3 pt-2">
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
            เปิดรายวิชา
          </button>
        </div>
      </form>
    </ContentMotionDIV>
  )
}
