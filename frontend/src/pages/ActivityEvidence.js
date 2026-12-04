import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { BackArrow, BACK_BUTTON } from '../components/BackButton'
import ConfirmDialog from '../components/ConfirmDialog'
import ContentMotionDIV from '../components/ContentMotionDIV'
import EvidenceForm from '../components/evidence/EvidenceForm'
import FormDialog from '../components/FormDialog'
import Notice from '../components/Notice'
import PageHeader from '../components/PageHeader'
import {
  deleteEvidence,
  getEvidence,
  getEvidenceFile,
  replaceEvidence,
  showPdf,
  uploadEvidence,
} from '../api/evidence'
import RowAction from '../components/RowAction'
import { GrScorecard } from 'react-icons/gr'
import ContentTitle, { CARD } from '../components/ContentTitle'
import { EMPTY_BOX } from '../lib/emptyBox'

/** The delivered screen's title icon (#309). */
const TITLE_ICON = GrScorecard

/**
 * หลักฐานการประเมิน — ticket #35.
 *
 * The files that make one Activity's assessment defensible at accreditation:
 * the brief, and a work sample at each of the four achievement bands. Reached
 * from the Activity's card on #32's screen, and inheriting that screen's grain
 * whole — the work is this กลุ่มเรียน's, so its evidence is too.
 *
 * ## Opening a file is a request, not a link
 *
 * Every file here is fetched with the session cookie and shown from the bytes
 * that come back. That is not a detail of styling: the delivered system served
 * the whole evidence directory as static files with no authentication, so a
 * link was all anybody needed. A link here would be a link there, and the
 * guard would have nothing to guard.
 *
 * ## What the screen refuses and what it does not
 *
 * The file input asks for PDFs and the sentence beneath it says PDF only, but
 * neither is the check — the server reads the file's first five bytes, because
 * the extension and the Content-Type are both written by whoever is uploading.
 * A refusal arrives here in the server's own words and is shown as sent.
 */
export default function ActivityEvidence() {
  const { sectionId, activityId } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(null)
  /**
   * The save's own refusal, drawn inside the form's dialog - #334, in #319's
   * shape (`Departments.js` carries the reasons). Every other sentence that
   * lands while the dialog is open goes to `notice`, which is not drawn until
   * it closes. Cleared by the effect beside `formShown` when the dialog goes.
   */
  const [refused, setRefused] = useState(null)
  const [removing, setRemoving] = useState(null)
  /**
   * Which opening of the form has its own save out - the owner's answer of
   * 28 November 2569 (#336): Escape is inert only while *this* dialog's save
   * is out. Holds the `showing` opening the save was sent from, so it is a
   * key and not a flag (#185, #249). `Departments.js` carries the reasons.
   */
  const [savingOf, setSavingOf] = useState(null)

  // #133 - what is drawn is the answer to the request the screen still wants.
  // Both parameters come from `useParams`, and the way back to another
  // กิจกรรม is the list above this screen, which unmounts it,
  // which is where #141 came in: the history list behind the back button
  // travels however many entries away an entry is in one move, so a reader who
  // opens one Activity's evidence, goes up, and opens another's can come back to
  // the first without passing through the list, and this flag is what stops the
  // answer left behind from landing on top. Measured rather than reasoned about:
  // `e2e/tests/141a-superseded-answer-across-a-history-jump.spec.js` holds the
  // row and `141:evidencestalewins` the mutant that breaks this line.
  const load = useCallback(async isCurrent => {
    setLoading(true)
    try {
      const answer = await getEvidence(sectionId, activityId)
      if (isCurrent()) setData(answer)
      return true
    } catch (error) {
      // #151 - a reload that fails keeps what the screen last drew, and the
      // form open on it. `CourseOutcomes.js` carries the reasons. #348 - a
      // read's refusal, marked so that the next save may clear it (#347).
      if (isCurrent()) {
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
  }, [sectionId, activityId])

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
   * reasons. The history jump described above `load` can change what `load`
   * asks for, but only one taken while a reload after a save or a delete is
   * still out supersedes *this* answer, and no row does that yet (#141, #179),
   * so nothing proves this half and the
   * sheet says ยังไม่ได้ทดสอบ rather than ไม่ต้องมี.
   */
  const onScreen = useRef(load)
  useEffect(() => {
    onScreen.current = load
  }, [load])

  /**
   * The last thing that opened on this screen - #146. The list under the form
   * is drawn whether or not one is open and disables nothing, so another
   * file's pencil replaces the form while a save is still out - here without
   * even the ยกเลิก the list screens need. A save whose answer finds a
   * different opening closes nothing and says nothing, neither its banner nor
   * its refusal.
   *
   * ยกเลิก writes nothing, as on the other twelve - and until 31 ตุลาคม 2569
   * this was the one screen where that could not be reached: its ยกเลิก carried
   * `disabled={busy}`, so no save could be out while it was pressed, and the
   * row the other twelve have for *nothing took the form's place* was
   * structurally unreachable here rather than untested (#102).
   *
   * **Dated 31 ตุลาคม 2569 (#253).** The flag is off that button, which is the
   * second half of the owner's answer of 26 ตุลาคม 2569 on #228 - a person who
   * has given up on a save must be able to leave. So that reachability claim is
   * no longer structurally unreachable here, and it has two rows of its own:
   * `253a-the-way-out-while-the-save-is-out` presses ยกเลิก while this form's
   * save is out and reads both the banner and the refusal, which are the two
   * clauses below and so two rows (#88). What is written above about ยกเลิก
   * writing nothing is now a claim the suite holds rather than a decision
   * nothing could reach: `253:evidencecancelmoves` is that decision read the
   * other way, made to run (#48).
   *
   * The reload that follows is a second window, and the question is asked
   * again when it lands. Since #149 the list stays drawn while a reload is out
   * - blanking it took down whatever form was open, and what had been typed
   * went with it - so a pencil can be pressed before the answer is back. The
   * banner is set after the reload, and only when nothing has opened since the
   * save was sent; a removal asks the same of its own banner. The rows are in
   * `149a-reload-keeps-the-open-form.spec.js`.
   * `Departments.js` carries the reasons.
   *
   * **Dated 1 December 2569 (#334).** The form is a dialog now and its cover
   * lies over every other file's pencil, so *another file's pencil replaces
   * the form* above is no longer a way in: a person reaches another file's
   * form by ยกเลิก first, which holds nothing while a save is out (#228), and
   * the rows that pressed the pencil straight away go through it now (#217).
   */
  const showing = useRef(null)

  // Whether the form's dialog is up, for `refuse` - #334. This screen never
  // had #246's hold (its save closes the form before the reload, and the
  // sentence follows the reload), so this ref has one reader. The dialog's
  // own refusal goes with the dialog (#307's shape).
  const formShown = useRef(false)
  useEffect(() => {
    formShown.current = Boolean(editing)
    if (!editing) setRefused(null)
  }, [editing])

  // The save's refusal, said in the dialog while it is open and on the page
  // once it has gone - a refusal that arrives after ยกเลิก is still owed to
  // the person (#146, #253). #334, `Departments.js`' `refuse`; the caller has
  // already asked whether the session expired.
  const refuse = error => {
    const said = { error: true, message: error.message }
    if (formShown.current) setRefused(said)
    else setNotice(said)
  }

  const save = async draft => {
    const sent = showing.current
    setBusy(true)
    setSavingOf(sent)
    // #348 (2 December 2569, the owner's answer ก to both halves): the
    // press clears a read's refusal (#347) and keeps a removal's, which
    // landed behind this dialog's cover and nobody has read - as
    // `CourseOutcomes.js` does.
    setNotice(shown => (shown?.error && !shown.read ? shown : null))
    try {
      if (editing === 'new') await uploadEvidence(sectionId, activityId, draft)
      else await replaceEvidence(sectionId, editing.evidence_id, draft)
      const mine = showing.current === sent
      if (mine) {
        setEditing(null)
      }
      const drawing = onScreen.current
      const reloaded = await drawing(() => onScreen.current === drawing)
      if (reloaded && showing.current === sent)
        // #337 (29 November 2569): a refusal that landed while the dialog
        // was up - a removal sent after ยกเลิก while this save was out - is
        // not written over by this save's sentence. Below the `if` so the
        // block the mutants quote stays whole (#189).
        setNotice(shown =>
          shown?.error ? shown : { error: false, message: 'บันทึกหลักฐานการประเมินแล้ว' },
        )
    } catch (error) {
      if (showing.current === sent && !error.expired)
        refuse(error)
    } finally {
      setBusy(false)
      setSavingOf(of => (of === sent ? null : of))
    }
  }

  const remove = async () => {
    const sent = showing.current
    setBusy(true)
    setNotice(null)
    try {
      await deleteEvidence(sectionId, removing.evidence_id)
      setRemoving(null)
      const drawing = onScreen.current
      const reloaded = await drawing(() => onScreen.current === drawing)
      if (reloaded && showing.current === sent)
        setNotice({ error: false, message: 'ลบหลักฐานการประเมินแล้ว' })
    } catch (error) {
      // The dialog closes either way, for MeasurableBehaviors' reason: a dialog
      // over a banner hides it, and the same button pressed again cannot do
      // anything different.
      setRemoving(null)
      if (!error.expired) setNotice({ error: true, message: error.message })
    } finally {
      setBusy(false)
    }
  }

  const open = async file => {
    setNotice(null)
    try {
      showPdf(await getEvidenceFile(file.evidence_id), file.file_name)
    } catch (error) {
      if (!error.expired) setNotice({ error: true, message: error.message })
    }
  }

  const nameOfType = code =>
    data?.evidence_types.find(entry => entry.evidence_type === code)?.label_th ?? code

  return (
    <ContentMotionDIV className={`space-y-4 ${CARD}`}>
      {/* #334: while the form's dialog is open this is behind its cover, so
          the dialog draws its own save's refusal and what lands here
          meanwhile is read once it closes - #307's answer on `Users.js`. */}
      {!editing && <Notice notice={notice} />}

      {loading && !data && <p className="text-sm text-slate-500">กำลังโหลดข้อมูล…</p>}

      {/* #356 - a read that left nothing drawn: the way back to the list this
          hangs from, the same link the data branch draws. */}
      {!loading && !data && (
        <Link
          to={`/teacher/teacherDashboard/${sectionId}/learningActivities`}
          className={BACK_BUTTON}
        >
          <BackArrow />
          กิจกรรมการเรียนรู้ในรายวิชา
        </Link>
      )}

      {data && (
        <>
          <div>
            <Link
              to={`/teacher/teacherDashboard/${sectionId}/learningActivities`}
              // #344 - `docs/ui-consistency.md` rule 9 (owner's answer on #335)
              className={BACK_BUTTON}
            >
              <BackArrow />
              กิจกรรมการเรียนรู้ในรายวิชา
            </Link>
            <p className="mt-3 text-xs font-medium text-slate-400">{data.section.subject_id}</p>
            <ContentTitle icon={TITLE_ICON}>
              หลักฐานการประเมินของ {data.activity.activity_name}
            </ContentTitle>
            <p className="mt-2 text-sm text-slate-500">
              โจทย์ที่ใช้ และตัวอย่างผลงานของนักศึกษาในแต่ละระดับ เก็บไว้เป็นหลักฐานว่ากิจกรรมนี้ถูกประเมินอย่างไร
              ไฟล์เหล่านี้เปิดได้เฉพาะผู้ที่มีสิทธิ์เท่านั้น
            </p>
          </div>

          {/* From #315 to #334 (1 December 2569) this was not drawn while a
              form was open, the form opening where the button had been. The
              form is a dialog over the list now, and the button stays under
              its cover so the focus has somewhere to go back to. Its words
              are the form's submit's too, so a row presses the submit inside
              the dialog (`e2e/support/evidence-screen.js`' `attach`). */}
          <PageHeader
            addLabel="แนบหลักฐาน"
            onAdd={() => {
              showing.current = {}
              // #349: the banner is in front of the person here; only what
              // lands behind the cover is kept for them (#348).
              setNotice(null)
              setEditing('new')
            }}
          />

          {/* #334, `docs/ui-consistency.md` rule 8 (27 November 2569): the form
              is a dialog over the list, and no longer drawn above it. */}
          {editing && (
            <FormDialog
              title={
                editing === 'new' ? 'แนบหลักฐานการประเมิน' : `แก้ไข ${editing.file_name}`
              }
              notice={refused}
              saving={savingOf !== null && savingOf === showing.current}
              onCancel={() => setEditing(null)}
            >
            {/* One form per file. The form seeds its boxes when it mounts, and
                without the key another file's pencil handed it a new file and
                left the first one's values standing - บันทึก then wrote them
                onto the second (#147). A key rather than an effect because the
                file box is a DOM input no state can empty: an effect would
                clear `file` and leave the chosen name drawn in the box.

                Unreachable since #334 (1 December 2569): the cover lies over
                every other file's pencil, so the way to another file is
                ยกเลิก, which takes this form with the dialog - the next one is
                a fresh mount whatever its key. Kept, dated: what would make it
                reachable again is a form drawn with no cover over the list. */}
            <EvidenceForm
              key={editing === 'new' ? 'new' : editing.evidence_id}
              evidence={editing === 'new' ? null : editing}
              types={data.evidence_types}
              maxBytes={data.max_bytes}
              busy={busy}
              onSubmit={save}
              onCancel={() => {
                // ยกเลิก does not write this: a form closing is nobody taking the
                // screen, and a save still out is owed its sentence (#146).
                setEditing(null)
              }}
            />
            </FormDialog>
          )}

          {data.evidence.length === 0 && (
            <p className={EMPTY_BOX}>
              ยังไม่มีหลักฐานแนบกับกิจกรรมนี้
            </p>
          )}

          <ul className="space-y-3">
            {data.evidence.map(file => (
              <li
                key={file.evidence_id}
                aria-label={`หลักฐาน ${file.file_name}`}
                className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-medium text-gray-900">{nameOfType(file.evidence_type)}</h2>
                    {/* The file's name is text, and opening it is the blue
                        eye beside แก้ไข and ลบ (#273, the owner's answer of 12
                        November 2569). The eye is still called *เปิดหลักฐาน
                        <ชื่อไฟล์>* and not the filename alone, which the
                        hand-walk settled when the name itself was the button:
                        it names the act and the file, as its two neighbours
                        do. */}
                    <p className="mt-1 text-sm text-gray-900">{file.file_name}</p>
                    {file.description && (
                      <p className="mt-1 text-sm text-slate-600">{file.description}</p>
                    )}
                    <p className="mt-1 text-xs text-slate-400">{sizeOf(file.file_size)}</p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <RowAction
                      kind="open"
                      label={`เปิดหลักฐาน ${file.file_name}`}
                      onClick={() => open(file)}
                    />
                    <RowAction
                      kind="edit"
                      label={`แก้ไขหลักฐาน ${file.file_name}`}
                      onClick={() => {
                        showing.current = {}
                        // #349: the banner is in front of the person here; only what
                        // lands behind the cover is kept for them (#348).
                        setNotice(null)
                        setEditing(file)
                      }}
                    />
                    <RowAction
                      kind="remove"
                      label={`ลบหลักฐาน ${file.file_name}`}
                      onClick={() => setRemoving(file)}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        title="ลบหลักฐานการประเมิน"
        message={
          removing
            ? `ต้องการลบ ${removing.file_name} ออกจากกิจกรรมนี้หรือไม่ ไฟล์จะไม่ปรากฏและเปิดไม่ได้อีก`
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

/** A size a person reads, from the bytes the row carries. */
function sizeOf(bytes) {
  if (typeof bytes !== 'number') return ''
  const megabytes = bytes / (1024 * 1024)
  return megabytes >= 1
    ? `${megabytes.toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`
}
