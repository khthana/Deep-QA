import ContentMotionDIV from '../ContentMotionDIV'

/**
 * One rubric written down or changed - drawn inside `components/FormDialog.js`
 * since #328 (30 November 2569), `docs/ui-consistency.md` rule 8.
 *
 * From 14 พ.ย. 2569 until then it was `RubricRow`, a row of the list (#276,
 * the delivered `RubricTable.js`'s shape). The owner's answer of 27 พ.ย. 2569
 * put this screen's form in a dialog over the list like every other's (rule 8,
 * item 7.1 of that interview), so the row went and the fields came back here
 * with labels above them. What #276 decided about the fields still holds:
 *
 * *There is no หลักสูตร field.* The list shows one curriculum at a time, so a
 * new rubric is written into the curriculum the list is showing and the screen
 * adds it to the draft; an existing one is not moved, the server ignoring the
 * field on an edit (`backend/routes/rubrics.js`).
 *
 * *The fields close while the save is out, and ยกเลิก does not* - #228's rule.
 * The flag says *whose* save is out (#249) and is the page's, handed in as
 * `sending`, keyed on the opening the save was sent from since #328.
 *
 * *What has been typed is the screen's, not this form's.* `pages/Rubrics.js`
 * holds `draft`, which is what lets an add opened on one curriculum keep what
 * was typed when the list it saves into is read again (#276, `addOrderOf`).
 * Kept as it was when the row went, rather than moved in here: the form is
 * mounted afresh with each opening of the dialog either way.
 *
 * The labels are the words the row's `aria-label`s carried, and the
 * placeholders are the row's, word for word, so what a field is called did not
 * change with where it is drawn. No hint sits inside a label: a `<label>` that
 * wraps its control names it with everything it holds (#180), and the code's
 * warning is its `title` and the paragraph above the list. The `<form>` keeps
 * the row's `id`, which is how the browser seam tells the add form from an
 * edit (`e2e/tests/242a-the-form-that-sent-nothing.spec.js`).
 */

const field =
  'block w-full rounded-lg border border-gray-300 p-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100'
const labelling = 'mb-1 block text-sm text-gray-500'

// #290, the owner's form-layout rules of 19 November 2569
// (`docs/ui-form-layout.md`): a short field is as wide as what a person types
// into it. The code is the one short field that names the record, so it has
// the top row to itself (rule 2, as the PLO form's code does); ลำดับ is short
// and goes last. Below `md` every control still fills the screen.
const SHORT = 'md:w-32'

function Field({ label, children, width }) {
  return (
    <label className="block">
      <span className={labelling}>{label}</span>
      {width ? <span className={`block ${width}`}>{children}</span> : children}
    </label>
  )
}

export default function RubricForm({ draft, onChange, busy, sending, onSave, onCancel }) {
  const form = draft.id ? `rubric-${draft.id}` : 'rubric-new'

  const set = name => event => {
    const typed = event.target.value
    onChange(current => ({ ...current, [name]: typed }))
  }

  const submit = event => {
    event.preventDefault()
    onSave({
      rubric_code: draft.rubric_code,
      rubric_name_th: draft.rubric_name_th,
      rubric_name_en: draft.rubric_name_en,
      display_order: draft.display_order,
    })
  }

  return (
    <ContentMotionDIV>
      <form id={form} onSubmit={submit} className="space-y-4">
        <Field label="รหัส Rubric" width={SHORT}>
          <input
            className={field}
            value={draft.rubric_code}
            onChange={set('rubric_code')}
            title="รหัสนี้ห้ามซ้ำกันทั้งระบบ ไม่ใช่แค่ในหลักสูตรนี้"
            placeholder="เช่น RUB-12"
            maxLength={20}
            disabled={sending}
            autoFocus
            required
          />
        </Field>
        {/* One name to a line (#290 rule 1). */}
        <Field label="ชื่อ Rubric (ภาษาไทย)">
          <input
            className={field}
            value={draft.rubric_name_th}
            onChange={set('rubric_name_th')}
            placeholder="เช่น การนำเสนอผลงาน"
            maxLength={255}
            disabled={sending}
            required
          />
        </Field>
        <Field label="ชื่อ Rubric (ภาษาอังกฤษ)">
          <input
            className={field}
            value={draft.rubric_name_en}
            onChange={set('rubric_name_en')}
            placeholder="เช่น Presentation"
            maxLength={255}
            disabled={sending}
            required
          />
        </Field>
        <Field label="ลำดับ" width={SHORT}>
          <input
            className={field}
            type="number"
            value={draft.display_order}
            onChange={set('display_order')}
            step={1}
            min={0}
            disabled={sending}
            required
          />
        </Field>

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
            disabled={busy}
            className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary_hover disabled:opacity-60"
          >
            บันทึก
          </button>
        </div>
      </form>
    </ContentMotionDIV>
  )
}
