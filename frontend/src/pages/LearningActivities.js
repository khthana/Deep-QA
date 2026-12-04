import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'

import ActivityForm from '../components/activity/ActivityForm'
import ConfirmDialog from '../components/ConfirmDialog'
import ContentMotionDIV from '../components/ContentMotionDIV'
import FormDialog from '../components/FormDialog'
import Notice from '../components/Notice'
import { BackToTeaching } from '../components/BackButton'
import PageHeader from '../components/PageHeader'
import { createActivity, deleteActivity, getActivities, updateActivity } from '../api/activities'
import RowAction from '../components/RowAction'
import { RxActivityLog } from 'react-icons/rx'
import ContentTitle, { CARD } from '../components/ContentTitle'
import { EMPTY_BOX } from '../lib/emptyBox'

/** The delivered screen's title icon (#309). */
const TITLE_ICON = RxActivityLog

/**
 * กิจกรรมการเรียนรู้ในรายวิชา — ticket #32.
 *
 * Every piece of assessed work in this กลุ่มเรียน, filed under the หมวดคะแนน it
 * counts towards. The two grains meet on this screen and the sentence under
 * the heading says so: the work is this Section's (two กลุ่มเรียน of one
 * รายวิชา may assess differently), the categories it is filed under are the
 * Offering's and shared with every sibling Section.
 *
 * ## The groups are the scheme's, not the list's
 *
 * The categories are drawn in the scheme's order, and a category with no work
 * in it is drawn empty rather than omitted. That is the point of grouping
 * here: the empty หมวด is the one a Teacher needs to see, because it is the
 * one they have not written work for yet. An Activity filed under no category
 * at all — the column is nullable — lands in a last group of its own rather
 * than disappearing.
 *
 * ## Removal is refused more often than it is allowed
 *
 * Marks CASCADE and evidence RESTRICTs, so the server refuses an Activity
 * that has either, and both sentences are shown as sent. The dialog says what
 * will go with it, because for the ones that *are* deletable nothing else is
 * watching: an Activity nobody has marked is one press from gone.
 *
 * ## The editor is on this screen and not on another — #33
 *
 * A piece of work is written, attributed and read in one place, because the
 * thing a person checks after writing it is where it landed: which group it
 * fell into, and what the attribution adds up to. The form opens in place of
 * the list's own add button, as #31's does, and each card carries the CLOs it
 * is attributed to — so *editing loads what is there* is visible before the
 * form is even opened.
 *
 * Dated 1 December 2569 (#332): the form is a dialog over the list now
 * (`docs/ui-consistency.md` rule 8), and no longer opens where the add button
 * was. The cards it is about stay drawn under its cover.
 */
export default function LearningActivities() {
  const { sectionId } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(null)
  /**
   * The save's own refusal, drawn inside the form's dialog - #332, in #319's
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
  // Superseding one needs a jump between two Sections that leaves this screen
  // mounted: the history list travels any distance in one move and the address
  // bar reaches a term the dashboard cannot list. Walked in `141b`, broken by
  // `mutation/141-superseded-across-a-section-jump.py`.
  const load = useCallback(async isCurrent => {
    setLoading(true)
    try {
      const answer = await getActivities(sectionId)
      if (isCurrent()) setData(answer)
      return true
    } catch (error) {
      // #151 - a reload that fails keeps what the screen last drew, and the
      // form open on it. `CourseOutcomes.js` carries the reasons.
      if (isCurrent()) {
        // #348 - a read's refusal, marked so that the next save may clear
        // it: that save's own reload reads the same list again (#347).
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
   * 4 November 2569 (#266) - the sentence above expired today. The sequence is
   * walked: `e2e/tests/266b-the-list-a-handler-reloads-across-a-section-jump.spec.js`
   * holds a row for each of this screen's two handlers, taken through `141b`'s
   * asymmetric jump, and `mutation/266-the-list-a-handler-reloads-across-a-section-jump.py`
   * breaks each of them with `266:activitiessavehandlerstale` and `266:activitiesremovehandlerstale`.
   * Each mutant killed its own row and no other, at that row's own `toEqual`
   * and not at a timeout (#139). The reason it was unmeasured was the fixture,
   * not the mechanism (#141, #245).
   */
  const onScreen = useRef(load)
  useEffect(() => {
    onScreen.current = load
  }, [load])

  /**
   * The last thing that opened on this screen - #146.
   *
   * The list under the form is drawn whether or not one is open and disables
   * nothing, so another row's pencil replaces the form while a save is still
   * out - here without even the ยกเลิก the list screens need. Closed unasked,
   * the save's answer took that second form away with whatever had been typed
   * into it, and put its own sentence where it reads as being about the record
   * now on the screen.
   *
   * So the save asks the question a read already asks on the screens that read
   * a row before opening one (#139): *is the screen still where it was when I
   * was sent*. The ref holds the last thing that opened here, written by every
   * control that opens one, and a save whose answer finds a different opening
   * closes nothing and says nothing, neither its banner nor its refusal. ยกเลิก
   * writes nothing and neither does the save that closes its own form: a save
   * that finds nothing in the form's place says what it did, which is the half
   * of #146 the advisor answered. `Departments.js` carries the reasons;
   * `146a-save-closes-a-later-form.spec.js` has the rows.
   *
   * The reload that follows is a second window, and the question is asked
   * again when it lands. Since #149 the list stays drawn while a reload is out
   * - blanking it took down whatever form was open, and what had been typed
   * went with it - so a pencil can be pressed before the answer is back. The
   * banner is set after the reload, and only when nothing has opened since the
   * save was sent; a removal asks the same of its own banner. The rows are in
   * `149a-reload-keeps-the-open-form.spec.js`.
   */
  const showing = useRef(null)

  // Whether the form's dialog is up, for `refuse` - #332. This screen never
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
  // the person (#146). #332, `Departments.js`' `refuse`; the caller has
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
    // `Offerings.js` does since #343.
    setNotice(shown => (shown?.error && !shown.read ? shown : null))
    try {
      if (editing === 'new') await createActivity(sectionId, draft)
      else await updateActivity(sectionId, editing.id, draft)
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
        // block the card-screen mutants quote stays whole (#189).
        setNotice(shown =>
          shown?.error ? shown : { error: false, message: 'บันทึกกิจกรรมแล้ว' },
        )
    } catch (error) {
      // The form stays open on a refusal, unlike the delete dialog: the draft
      // in it is the person's work, and a refusal about a weight or a repeated
      // ผลการเรียนรู้ is something they fix in the form they are looking at.
      // Since #332 the refusal is said inside the form's dialog (`refuse`).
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
      await deleteActivity(sectionId, removing.id)
      setRemoving(null)
      const drawing = onScreen.current
      const reloaded = await drawing(() => onScreen.current === drawing)
      if (reloaded && showing.current === sent)
        setNotice({ error: false, message: 'ลบกิจกรรมแล้ว' })
    } catch (error) {
      // The dialog closes either way, for CourseOutcomes' reason: a dialog
      // over a banner hides it, and the same button pressed again cannot do
      // anything different.
      setRemoving(null)
      if (!error.expired) setNotice({ error: true, message: error.message })
    } finally {
      setBusy(false)
    }
  }

  const groups = data ? groupsOf(data) : []

  return (
    <ContentMotionDIV className={`space-y-4 ${CARD}`}>
      {/* #332: while the form's dialog is open this is behind its cover, so
          the dialog draws its own save's refusal and what lands here
          meanwhile is read once it closes - #307's answer on `Users.js`. */}
      {!editing && <Notice notice={notice} />}

      {loading && !data && <p className="text-sm text-slate-500">กำลังโหลดข้อมูล…</p>}

      {/* #356 - a read that left nothing drawn: the way back, under its sentence */}
      {!loading && !data && <BackToTeaching />}

      {data && (
        <>
          <div>
            <p className="text-xs font-medium text-slate-400">{data.section.subject_id}</p>
            <ContentTitle icon={TITLE_ICON}>กิจกรรมการเรียนรู้</ContentTitle>
            {/*
              The grain, in words — both halves of it, because this screen is
              where they meet. The line break falls before และ, where a space
              belongs, for CourseOutcomes' reason.
            */}
            <p className="mt-2 text-sm text-slate-500">
              กลุ่มเรียนที่ {data.section.section_number} · ปีการศึกษา {data.section.academic_year} ·
              กิจกรรมเป็นของกลุ่มเรียนนี้ แต่ละกลุ่มเรียนมีกิจกรรมของตัวเอง
              และหมวดคะแนนที่ใช้จัดกลุ่มเป็นของรายวิชาที่เปิดสอน ใช้ร่วมกันทุกกลุ่มเรียน
            </p>
          </div>

          {/* From #315 to #332 (1 December 2569) this was not drawn while a
              form was open, the form opening where the button had been. The
              form is a dialog over the list now, and the button stays under
              its cover so the focus has somewhere to go back to. */}
          <PageHeader
            addLabel="เพิ่มกิจกรรม"
            onAdd={() => {
              showing.current = {}
              // #349: the banner is in front of the person here; only what
              // lands behind the cover is kept for them (#348).
              setNotice(null)
              setEditing('new')
            }}
          />

          {/* #332, `docs/ui-consistency.md` rule 8 (27 November 2569): the form
              is a dialog over the list, and no longer drawn above it. */}
          {editing && (
            <FormDialog
              title={
                editing === 'new'
                  ? 'เพิ่มกิจกรรมการเรียนรู้'
                  : `แก้ไข ${editing.activity_name}`
              }
              notice={refused}
              saving={savingOf !== null && savingOf === showing.current}
              onCancel={() => setEditing(null)}
            >
            <ActivityForm
              activity={editing === 'new' ? null : editing}
              categories={data.categories}
              clos={data.clos}
              weeks={data.weeks}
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

          {data.activities.length === 0 && (
            <p className={EMPTY_BOX}>
              ยังไม่มีกิจกรรมการเรียนรู้ของกลุ่มเรียนนี้
            </p>
          )}

          {data.activities.length > 0 &&
            groups.map(group => (
              <section key={group.key} aria-label={`หมวด ${group.name}`} className="space-y-2">
                <h2 className="text-sm font-medium text-slate-600">
                  {group.name}
                  {group.weight !== null && (
                    <span className="ml-2 font-normal text-slate-400">
                      น้ำหนัก {group.weight}
                    </span>
                  )}
                </h2>

                {group.activities.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-gray-300 p-4 text-sm text-slate-400">
                    ยังไม่มีกิจกรรมในหมวดนี้
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {group.activities.map(activity => (
                      <li
                        key={activity.id}
                        aria-label={`กิจกรรม ${activity.activity_name}`}
                        className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="font-medium text-gray-900">{activity.activity_name}</h3>
                            <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                              <div className="flex gap-2">
                                <dt className="text-slate-400">ประเภท</dt>
                                <dd className="text-slate-600">{typeName(activity.activity_type)}</dd>
                              </div>
                              <div className="flex gap-2">
                                <dt className="text-slate-400">คะแนนเต็ม</dt>
                                <dd className="text-slate-600">{markOf(activity.score_number)}</dd>
                              </div>
                              <div className="flex gap-2">
                                <dt className="text-slate-400">วันที่ประกาศ</dt>
                                <dd className="text-slate-600">{dateOf(activity.announcement_date)}</dd>
                              </div>
                              <div className="flex gap-2">
                                <dt className="text-slate-400">กำหนดส่ง</dt>
                                <dd className="text-slate-600">{dateOf(activity.deadline_date)}</dd>
                              </div>
                            </dl>

                            {/* What this piece of work is attributed to. Drawn
                                on the card and not only inside the editor,
                                because "counts towards nothing" is a state a
                                Teacher needs to see from the list — it is the
                                one that makes an Activity invisible to every
                                attainment figure downstream. */}
                            <p
                              aria-label={`ผลการเรียนรู้ของ ${activity.activity_name}`}
                              className="mt-2 text-sm"
                            >
                              <span className="text-slate-400">ผลการเรียนรู้ </span>
                              <span className="text-slate-600">
                                {activity.clo_rows.length === 0
                                  ? 'ยังไม่ได้เชื่อมโยง'
                                  : activity.clo_rows
                                      .map(row => `${row.clo_number} (${row.weight}%)`)
                                      .join(' · ')}
                              </span>
                            </p>
                          </div>

                          <div className="flex shrink-0 gap-2">
                            {/* The way in to #35. A link rather than a button
                                because it is a place and not an act, and on the
                                card rather than in the editor because the
                                evidence is about the work rather than part of
                                writing it. */}
                            <RowAction
                              kind="open"
                              label={`หลักฐานการประเมินของ ${activity.activity_name}`}
                              to={`/teacher/teacherDashboard/${sectionId}/learningActivities/${activity.id}/evidence`}
                            />
                            <RowAction
                              kind="edit"
                              label={`แก้ไขกิจกรรม ${activity.activity_name}`}
                              onClick={() => {
                                showing.current = {}
                                // #349: the banner is in front of the person here; only what
                                // lands behind the cover is kept for them (#348).
                                setNotice(null)
                                setEditing(activity)
                              }}
                            />
                            <RowAction
                              kind="remove"
                              label={`ลบกิจกรรม ${activity.activity_name}`}
                              onClick={() => setRemoving(activity)}
                            />
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
        </>
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        title="ลบกิจกรรมการเรียนรู้"
        message={
          removing
            ? `ต้องการลบ ${removing.activity_name} หรือไม่ การลบจะเอาการเชื่อมโยงผลการเรียนรู้ของกิจกรรมนี้ไปด้วย และกิจกรรมของกลุ่มเรียนอื่นไม่ถูกกระทบ`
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

/** individual / group, as the enum's two values read to a person. */
const typeName = type => (type === 'group' ? 'งานกลุ่ม' : 'งานเดี่ยว')

/** numeric(5,2) arrives as a string; 100.00 is read as 100. */
const markOf = score => {
  const mark = Number(score)
  return Number.isFinite(mark) ? String(mark) : '—'
}

/** A date, or the dash that says the Teacher has not set one. */
const dateOf = value =>
  value
    ? new Date(value).toLocaleDateString('th-TH', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—'

/**
 * The scheme's categories in the scheme's order, each with the work filed
 * under it, and — last, and only if it has anything — the group for work no
 * category claimed.
 *
 * That last group is defined by what the groups above did *not* take, not by
 * `score_ratio_id === null`. The nullable column is one way to land there;
 * migration 0003 names the other in as many words: nothing in the schema
 * stops `activities.score_ratio_id` naming a category of a different
 * Offering, "and only the service layer will notice". Bucketing by null
 * would drop such a row off the screen entirely — the one outcome this
 * screen must never have, because a Teacher is looking at it to see all
 * their work.
 */
function groupsOf({ categories, activities }) {
  const groups = categories.map(category => ({
    key: category.score_ratio_id,
    name: category.score_category,
    weight: category.weight,
    activities: activities.filter(one => one.score_ratio_id === category.score_ratio_id),
  }))

  const claimed = new Set(groups.flatMap(group => group.activities.map(one => one.id)))
  const unfiled = activities.filter(one => !claimed.has(one.id))
  return unfiled.length === 0
    ? groups
    : [...groups, { key: 'unfiled', name: 'ยังไม่ได้ระบุหมวดคะแนน', weight: null, activities: unfiled }]
}
