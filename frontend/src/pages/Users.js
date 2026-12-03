import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import ConfirmDialog from '../components/ConfirmDialog'
import ImportPanel from '../components/ImportPanel'
import PageHeader from '../components/PageHeader'
import Notice from '../components/Notice'
import { alsoOutside, SOME_IMPORTED_OUTSIDE } from '../lib/outsideTheFilter'
import Pager from '../components/Pager'
import RowAction, { RowActions } from '../components/RowAction'
import { LuHistory, LuHourglass } from 'react-icons/lu'
import SearchBox from '../components/SearchBox'
import StatusSwitch from '../components/users/StatusSwitch'
import AddUserDialog from '../components/users/AddUserDialog'
import { personName } from '../components/users/personName'
import { editAddress, fromQuery, listQuery } from '../components/users/listAddress'
import { grantScope } from '../components/users/scopeLabel'
import useGrantable from '../components/users/useGrantable'
import { roleAbbreviation, roleName } from '../components/MapRole'
import { useAuth } from '../context/AuthContext'
import { useScreenGeneration } from '../context/ScreenGeneration'
import {
  createUser,
  deleteUser,
  importTemplate,
  importUsers,
  listUsers,
  setUserStatus,
} from '../api/users'
import { FaUserGroup } from 'react-icons/fa6'
import ContentTitle, { CARD } from '../components/ContentTitle'
import { TABLE_HEAD } from '../lib/tableHead'

/** The delivered screen's title icon (#309). */
const TITLE_ICON = FaUserGroup

/**
 * The role column - #310, by the owner's answer of 26 November 2569: each
 * grant drawn as an abbreviation, its role and scope in full in the `title`
 * and in the cell's accessible name. The `title` is for a mouse; the
 * `aria-label` is so a screen reader reads the words and not the letters.
 * A keyboard still cannot open the tooltip - that is the limit #310 left.
 */
function RolesCell({ user, scopes }) {
  const grants = (user.roles ?? []).map(grant => ({
    key: `${grant.role_id}:${grant.scope_id}`,
    short: roleAbbreviation(grant.role_id),
    words: `${roleName(grant.role_id)} (${grantScope(scopes, grant)})`,
  }))
  if (grants.length === 0) return <td className="px-2 py-2">—</td>
  return (
    <td className="px-2 py-2" aria-label={grants.map(grant => grant.words).join(', ')}>
      {grants.map((grant, at) => (
        <Fragment key={grant.key}>
          {at > 0 && ', '}
          <abbr title={grant.words}>{grant.short}</abbr>
        </Fragment>
      ))}
    </td>
  )
}

/**
 * ข้อมูลผู้ใช้งาน — tickets #11, #12 and #13.
 *
 * Who exists, who may be added, whose account is switched off, for how long an
 * external assessor's account works, and - #12 - which roles each person holds
 * and at what scope. Reached by the Central Admin and by the
 * administrators below them, whose sidebars carry the entry (docs/05 A11) and
 * who now reach the route as well - #10 left it open to the Central Admin alone
 * because that was all that ticket needed, and #11's eighth criterion is what
 * settles it.
 *
 * Nothing on this screen decides what the person may see or do. The list
 * arrives already narrowed to the accounts their acting grant reaches, and
 * every write is refused server-side on the same rule; the screen draws what it
 * was given (ADR-0002). So a department administrator's page is short not
 * because it filtered, but because that is what the server sent.
 *
 * The paging is server-side, which is the difference between the criterion
 * being met and appearing to be: a screen that fetched every account and
 * sliced ten off the front would look identical and would still be sending the
 * whole university down the wire.
 */

const PAGE_SIZE = 10

/**
 * The rules the template's header cannot state - #124.
 *
 * The example row was taken out of `users-template.csv` because uploading the
 * file unchanged created an account, and this register has no route that can
 * remove one. The fifteen column *names* survive in the header; what went with
 * the row is everything about how to fill them, so it is said here instead,
 * where a person reads it before pressing download rather than after being
 * refused fifteen columns later.
 *
 * Each line was read off the code rather than remembered, in the order a bad
 * row meets the checks - but *the code* is wider than `readAccount`, and saying
 * otherwise would send the next reader to one function for seven answers.
 * `readAccount` holds the dates, the identifiers and the password; the role is
 * required by the import wrapper; the scope is `placeAllowed` and `assignable`
 * further down this file; and the status is enforced by the column simply not
 * being in `IMPORT_COLUMNS`, which is a rule no function states at all.
 *
 * Two of the seven are relations *between* columns rather than properties of
 * one, so a row of column names could not have carried them even in principle;
 * that is the sense in which a header could never have done this job, and it is
 * a narrower claim than the route comment's four (the kinds of thing the
 * deleted example row was teaching) or `11b`'s three (the notes that row
 * asserts). The name is an
 * either/or across two columns - the specification owner cut that clause from
 * the sentence on 9 September 2569, so what the screen says today is the
 * weaker true half, that either language is accepted, and `readAccount`'s
 * `invalidUser` for a row with neither is stated nowhere a person reads. And
 * the password is required for two role codes and *useless* for the rest:
 * nothing here refuses one, it is hashed and stored, and `accounts.js:275`
 * turns it away at sign-in - which is why the sentence says who signs in with
 * what rather than claiming a refusal this path does not make.
 *
 * `ค.ศ.` is stated in words because a Buddhist-era year is well-formed, is
 * accepted, and files the window five centuries out - measured while closing
 * this ticket and open as #125. Until that is decided, this sentence is the
 * only thing standing between a Thai form-filling habit and an account nobody
 * can sign in to or delete.
 */
const IMPORT_NOTES = [
  'user_id และ email ต้องมีทุกแถว (user_id ยาวไม่เกิน 20 ตัวอักษร email ไม่เกิน 100)',
  'ชื่อจริงกรอกเป็นภาษาไทยหรือภาษาอังกฤษก็ได้',
  'valid_from และ valid_until ใช้รูปแบบ ปี-เดือน-วัน เป็นปี ค.ศ. เช่น 2026-09-30 เว้นว่างได้ถ้าไม่จำกัดช่วงเวลา และวันเริ่มต้องไม่อยู่หลังวันสิ้นสุด',
  'role_id ต้องระบุทุกแถว และ scope_id คือรหัสภาควิชาหรือหลักสูตรที่บทบาทนั้นครอบคลุม',
  'password กรอกเฉพาะบทบาท FULL_ADMIN และ EXT_ASSESSOR บทบาทอื่นเข้าระบบผ่านบัญชี Google',
  'department_id และ program_id ต้องเป็นหน่วยงานที่ผู้นำเข้าเองมีสิทธิ์อยู่แล้ว',
  'สถานะบัญชีตั้งจากไฟล์ไม่ได้ ทุกแถวที่นำเข้าจะเปิดใช้งาน หากต้องการระงับให้ใช้ปุ่มบนรายการ',
]

const control =
  'rounded-lg border border-gray-300 p-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500'

/**
 * Why the suspend button on your own row is dead, said on the button - #84.
 *
 * A copy of `REFUSALS.selfStatus`, and it has to be one: create-react-app
 * refuses imports from outside `src/`, so no screen in this tree can read
 * `backend/auth/refusals`. The copy is not left to drift - `84a` row 1 asserts
 * this exact attribute equals that constant, so the two part company in a
 * failing test rather than in front of a person.
 *
 * The same words as the server's refusal on purpose. Somebody who reaches the
 * route another way - and ADR-0002 says they still can - reads one sentence,
 * not two accounts of one rule.
 */
const CANNOT_SUSPEND_SELF = 'ระงับบัญชีของตัวเองไม่ได้'

/**
 * A copy of `REFUSALS.selfDelete` - #306, for the same reason as the one
 * above, and held the same way: `306a` asserts this attribute equals that
 * constant. The trash can on the reader's own row is disabled as its switch
 * is, the owner's answer of 24 November 2569; every other row's is live and
 * the server decides (`docs/users-screen.md` rule 4).
 */
const CANNOT_DELETE_SELF = 'ลบบัญชีของตัวเองไม่ได้'

/**
 * What the removal question asks - #306, the owner's wording of
 * 24 November 2569: the shape the other removals of this system ask in, and
 * not the delivered *คุณแน่ใจหรือไม่ว่าต้องการลบข้อมูลของ*. The account is named
 * by its code and its name, as `asks` names it, for `asks`' reason. The second
 * sentence says before the press what the server will say after it, so a
 * refusal is not news.
 */
const asksRemoval = user =>
  `ต้องการลบบัญชี ${user.user_id} ${personName(user)} ใช่หรือไม่ หากบัญชีนี้มีข้อมูลอ้างอิงอยู่ ระบบจะไม่ลบ ให้ระงับการใช้งานแทน`

/**
 * The window as a person reads it, or a dash for an account that has none.
 *
 * A window open at one end is named rather than punctuated. The ellipsis this
 * replaced - `2026-08-10 ถึง …` - asked the reader to know what a missing end
 * meant, and `…` is also what a truncated cell looks like, so the one shape
 * that says "started, no end in sight" read like the data had failed to load.
 * Both open ends change together: leaving the other as `… ถึง Y` would put two
 * spellings of one idea in one column.
 */
/**
 * Which way this row's switch is pointing - the one place that reads it.
 *
 * Three things ask: the button's own verb, the question #86 restored, and the
 * write that answers it. They were the same expression written out three times
 * until review asked, and two copies of one opinion is a claim neither of them
 * can be shown to hold (#97).
 */
const suspends = user => user.status === 'active'

/**
 * What the question asks, in the direction the press is going - #86.
 *
 * The account is named by its code and then by its name, which is what the
 * press was aimed at: the table's first column is รหัสผู้ใช้, two people can
 * share a Thai name, and #86's whole point is that the box is what catches a
 * press on the wrong row of ten. That is the first of the five kinds #93 left
 * the code in - the sentence of a confirmation dialog - and
 * `frontend/scripts/label-codes.js` cannot see this one to say so, the name
 * arriving through `personName` rather than from a `user_name_th` column.
 *
 * The suspending direction says what it costs, because that is the asymmetry
 * the question exists for: a suspension is refused at the *next request* of a
 * session already open, not at the next sign-in - `sessionAdmission` in
 * `backend/auth/accounts.js`, and `11c` row 3 is the measurement. Reactivation
 * takes nothing away, so its sentence says nothing about consequences it does
 * not have.
 */
const asks = user =>
  suspends(user)
    ? `ต้องการระงับการใช้งานบัญชีของ ${user.user_id} ${personName(user)} ใช่หรือไม่ บัญชีที่ถูกระงับจะถูกปฏิเสธทุกคำขอตั้งแต่คำขอถัดไป แม้ผู้ใช้งานจะยังเปิดหน้าจอค้างอยู่`
    : `ต้องการเปิดใช้งานบัญชีของ ${user.user_id} ${personName(user)} ใช่หรือไม่`

/**
 * One language's name, for the two name columns the delivered table had - #302.
 *
 * Each with its own title, as `personName` writes the Thai one, so the two
 * columns read the same way round. No fallback to the other language: the
 * other language is the next column, and a Thai column reading the English name
 * would put it on the row twice. An account with no name in this language
 * reads `—`, which is what this table draws for every empty cell.
 */
const nameIn = (user, lang) =>
  user[`first_name_${lang}`] || user[`last_name_${lang}`]
    ? [user[`title_${lang}`], user[`first_name_${lang}`], user[`last_name_${lang}`]]
        .filter(Boolean)
        .join(' ')
    : '—'

/**
 * The headers, in the order `docs/users-screen.md` rule 1 sets and in the
 * delivered screen's own words for the five it had - the owner's answers of
 * 23 November 2569, which also settled ดำเนินการ over the rule's จัดการ: the
 * delivered table and every other screen since #271 say ดำเนินการ.
 */
const HEADERS = [
  'ลำดับ',
  'รหัสผู้ใช้งาน',
  'ชื่อ สกุล (ไทย)',
  'ชื่อ สกุล (อังกฤษ)',
  'อีเมล',
  'บทบาท',
  'วันใช้งาน',
  'สถานะ',
  'ดำเนินการ',
]

/**
 * The narrow columns, centred under their headers as the delivered ones were -
 * and #311's hourglass, centred as an icon alone in its column.
 */
const CENTRED = new Set(['ลำดับ', 'วันใช้งาน', 'สถานะ', 'ดำเนินการ'])

/**
 * A date-only `YYYY-MM-DD` as a person reads it - `27 ต.ค. 2569`. The route
 * sends the column as text (`valid_from::text`), which `Date` reads as UTC
 * midnight, so it is drawn in UTC and cannot move a day.
 */
const thaiDay = value =>
  new Date(value).toLocaleDateString('th-TH', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

/** The validity window in words, or null for an account that has none. */
const windowOf = user => {
  if (!user.valid_from && !user.valid_until) return null
  if (!user.valid_until) return `ตั้งแต่ ${thaiDay(user.valid_from)}`
  if (!user.valid_from) return `ถึง ${thaiDay(user.valid_until)}`
  return `${thaiDay(user.valid_from)} ถึง ${thaiDay(user.valid_until)}`
}

/**
 * The วันใช้งาน column - #311, by the owner's answers of 26 November 2569: few
 * accounts carry a window, so the column is an hourglass, one icon in one
 * colour whatever the window's state, with the window in Thai dates in its
 * `title`; an account with no window has an empty cell. The `title` is also
 * the accessible name, an `img` with no label being named by it, so it is
 * written once (#97). The tooltip opens with a mouse only, as #310's does (the
 * owner's answer of the same day).
 */
function WindowCell({ user }) {
  const words = windowOf(user)
  if (!words) return <td className="px-2 py-2" />
  return (
    <td className="px-2 py-2 text-center">
      <span
        title={words}
        role="img"
        className="inline-flex align-middle"
      >
        <LuHourglass aria-hidden="true" />
      </span>
    </td>
  )
}

/**
 * Which read a sentence is waiting for - #205, on this screen since #239.
 *
 * The page and the whole filter, because the same page of a different filter is
 * a different list: this screen's loader depends on both, and what makes the
 * situation below reachable at all is one filter and one write of the same list
 * (`docs/acceptance/11-user-accounts.md` §#239). `Departments.js` carries why
 * the seven screens keep one and what the key is for.
 */
const readOf = (page, filters) =>
  `${page}:${filters.q}:${filters.role}:${filters.status}`

/**
 * Is the account this save wrote outside the list the table is filtered to? -
 * #247, the owner's answer ข้อ จ of 29 ตุลาคม 2569.
 *
 * `lib/outsideTheFilter.js` carries the sentence and the measured population of
 * seven screens. This is the one of the seven whose predicate cannot live
 * there, and the reason is why the answer is one shared sentence rather than
 * the name of where the row went (#128): the filters a row can fall outside of
 * here are a **search term**, a role and a status, none of which the other six
 * have and the first of which has no name to put in a sentence.
 *
 * Each filter is asked by the mechanism the server filters by and not by the
 * field the form holds (#174), which is what makes the three answers differ:
 *
 * - **role** — `EXISTS` over `user_roles`, and the create body carries the one
 *   grant the form offers (`components/users/UserForm.js` sends `role` on a
 *   create and the details alone on an edit), so the question is whether *that*
 *   role is the one the filter is on. It is never *no role*: the route refuses
 *   a create that carries none at all, because an account without a grant
 *   cannot sign in - `backend/routes/users.js`'s `if (!role)`. An **edit** cannot move a
 *   row out this way: the grants of an account that exists are `GrantsPanel`'s, one
 *   route at a time, and `backend/routes/users.js` ignores a role smuggled into
 *   an edit body.
 * - **status** — the insert writes `'active'` and nothing on this form can
 *   choose otherwise (`backend/routes/users.js`), so a create lands outside
 *   whenever the filter is some other status. An edit, again, cannot move it.
 * - **q** — `ILIKE '%' || $3 || '%'` over `email`, `user_id` and each of the two
 *   name pairs joined by a space. That one is asked of both a create and an
 *   edit, because a typed name or email is exactly what an edit changes.
 *
 * A `%` or a `_` in the term is a character here and on the route. Until
 * 13 November 2569 the route read them as `ILIKE` wildcards, and a term holding
 * one was answered *inside* here so that the sentence stayed quiet - the
 * direction a person can recover from by looking (#153). #272's owner's answer
 * of that day gave the route `searchOf` from `backend/lib/search.js`, which
 * escapes them, and the branch went: kept, it would now be silent over a row
 * that is really outside. The
 * term's **trimming** was the other direction and is not a limit any more: the
 * route reads it through `blankToNull`, so a term with a space around it
 * matched there and missed here, and the sentence stood over a list that did
 * hold the row. `outsideTheFilters` trims as the route does, which is what
 * makes this a restatement and not a second rule (#96).
 *
 * It says nothing about the server's own grant scoping either, and that one
 * was opened as #251, refuted the same hour by measuring it and closed on
 * 30 October 2569: a list is also
 * narrowed to `COALESCE(program_id, department_id) = ANY(scopes)`, so an
 * account placed outside the administrator's scope would be invisible whatever
 * the filters said — but `placeAllowed` in `backend/auth/administration.js`
 * refuses that create with 403, and refuses one placed nowhere at all, both
 * ends being `Boolean(own) && scopes.includes(own)`. The situation the sentence
 * would have been for cannot be built from this screen, so there is nothing
 * here to say (#141, and #203's survivor that had nowhere to say it).
 *
 * **And the half that measurement did not reach, measured on 30 October 2569**
 * when #251 was closed: that ticket's own *where this came from* said the other
 * six screens #247's sentence landed on had never been asked the same question,
 * and `placeAllowed` has three callers, all three in `backend/routes/users.js`
 * — which made the question look open because it was asked by the guard's
 * **name**. Asked by the mechanism instead, all seven creates refuse a
 * placement outside the acting grant's reach, each with its own name:
 * `programRefusal` (`plos.js`, `rubrics.js`), `departmentRefusal`
 * (`subjects.js`), `programRefusal` with `catalogueRefusal`
 * (`programSubjects.js`), `programRefusal` with `placementRefusal`
 * (`offerings.js`), and `refuseWrite` through `programInReach` (`students.js`),
 * all of them deriving the reach from the grant rather than reading authority
 * out of the body (ADR-0002). They refuse a blank placement too, which is the
 * half #251 misread here. So the sentence is silent on all seven for one
 * reason: the situation cannot be built on any of them.
 *
 * What this does **not** say, in the shape the measurement was made: it asked
 * the **create** of those seven screens, not every route in the server, and not
 * whether an **update** can move a record out of reach — `reachable(<an id that
 * exists>)` answers half of that one, and nobody has asked the other half.
 */
const matchesSearch = (term, draft) => {
  const named = (first, last) => `${first ?? ''} ${last ?? ''}`
  return [
    draft.email,
    draft.user_id,
    named(draft.first_name_th, draft.last_name_th),
    named(draft.first_name_en, draft.last_name_en),
  ].some(value => String(value ?? '').toLowerCase().includes(term))
}

/**
 * The same question asked of a row an **import** wrote - #252, the owner's
 * answer ข้อ ง of 30 ตุลาคม 2569.
 *
 * Two of the three, and the third is written down rather than guessed. `status`
 * is compared against the row itself rather than against `'active'`, which is
 * **not** because a file can choose it - `backend/routes/users.js`' own
 * `IMPORT_COLUMNS` carries no status column and `insertAccount` writes
 * `'active'` as a literal, so every row a file makes is active. It is because
 * the answer carries the status the server wrote, and reading it is reading what
 * happened where `!== 'active'` would be this screen restating the server's rule
 * and having to keep restating it exactly (#96). The two agree today; the one
 * that stays true if the literal ever moves is the read. (The first reason
 * written here was the false one, and the review of 30 ตุลาคม 2569 found it -
 * right behaviour, wrong premise, which is the kind that dates badly: #141.)
 * The search term is the same question as the paragraph above, so it is the
 * same call.
 *
 * The `trim()` line is repeated from `outsideTheFilters` below rather than
 * extracted: those two lines are what `247:userssearchuntrimmed` is anchored
 * on, and extracting them deletes the code that mutant edits - a second re-aim
 * of one closed ticket's mutant inside one ticket (#202). Writing the copy down
 * is the cheaper half; the day a third caller wants it, the extraction and the
 * re-aim go together.
 *
 * **All three since 1 พฤศจิกายน 2569, which is #256's answer ข้อ ก.** Until
 * then this asked two: the role a CSV row names is resolved on the server -
 * `backend/routes/users.js`' `readRow` refuses a row whose role it cannot read
 * - and was then not published, so the rows this handler was given had no role
 * to compare, and *a file that writes accounts whose role is not the one the
 * table is filtered to* said nothing. That was the quiet half, dated here
 * rather than marked (#119). The owner's answer was to publish it from the
 * import route alone, where the value is already in hand; what the ticket had
 * proposed - `backend/auth/administration.js`' `COLUMNS`, so every read carries
 * it - could not be done at all, a grant being `user_roles` and not a column of
 * `users` (#232, and the route's own comment has the measurement).
 *
 * So the role question is asked here the way the server asks it: not *is this
 * the row's role* but *does this account hold an active grant of that role*,
 * which is the `EXISTS` above. An imported account holds exactly one and the
 * answer says which, so the two readings agree on every row a file can write;
 * what they would not agree on is an account with two grants, which this
 * endpoint cannot make. `?? []` answers *holds no such grant* for a row that
 * carries no key at all - the shape before 1 พฤศจิกายน 2569 - and
 * nothing here screens a `roles` that arrived as something other than a list:
 * the handler asks `Array.isArray` of the list it iterates and not of each
 * row's keys, which is one layer out of this predicate's reach (#123).
 */
const importedOutsideTheFilters = (filters, row) => {
  if (filters.status && filters.status !== row.status) return true
  if (
    filters.role &&
    !(row.roles ?? []).some(grant => grant.role_id === filters.role)
  ) {
    return true
  }
  const term = String(filters.q ?? '').trim()
  return Boolean(term) && !matchesSearch(term.toLowerCase(), row)
}

// Exported for the edit page - #303, the owner's answer of 23 November 2569:
// an edit saved on its own page says the same sentence there, asked by this
// same predicate rather than by a copy of it (#96), with `creating` false.
export const outsideTheFilters = (filters, draft, creating) => {
  if (creating && filters.role && filters.role !== draft.role?.role_id) return true
  if (creating && filters.status && filters.status !== 'active') return true
  // The term as the route reads it: `blankToNull(req.query.q)` trims before
  // it decides whether there is a filter at all, so a term of spaces is *no
  // filter* there and the row is in the list. Restating it loosely here was the
  // noisy direction - the sentence added over a list that does hold the row -
  // and the review of 29 ตุลาคม 2569 found it. `247b`'s fifth row holds it.
  const term = String(filters.q ?? '').trim()
  return Boolean(term) && !matchesSearch(term.toLowerCase(), draft)
}

/**
 * `load`'s third answer, which here carries the read it handed to - #209, #239.
 *
 * The owner's answer to #209 on 19 ตุลาคม 2569 - *let the server say how many
 * pages there are, and if the page the person is on no longer exists, take them
 * to the last page that does* - went into the `load` of the seven screens that
 * ticket's census could see. `<Pager>` has eleven mount points, and this is the
 * one of the four left out that a person can reach alone: the filter *ใช้งานอยู่*
 * and the button *ระงับ* are a read and a write of one list, so suspending the
 * last row of the last page leaves the screen drawing a page the list no longer
 * has. Measured on 25 ตุลาคม 2569, with no second actor and nothing held
 * (#239; `docs/acceptance/57-pager.md` §#222 has the readings).
 *
 * **Until 28 ตุลาคม 2569 this was `handedTo = of => ({ handedTo: of })`, and the
 * paragraph here read that the callers of this screen do read the answer** -
 * `save` and `confirmSwitch` awaited their reload and said their own sentence
 * behind it, so the answer had to carry **which read** it handed to. The owner's
 * answer to #238 took that reader away: both handlers now hand their sentence
 * over *before* the read, keyed for the list the write was about, and `load`
 * re-keys it here when it hands the page on - which is the shape the seven
 * screens carry and the reason their third answer is a bare string. The
 * reasoning the payload carried is not lost: a value read a turn later is a
 * value of whatever has happened since (#207, #211), which is why the re-keying
 * is done by `load` and not by a caller reading a ref.
 */
const HANDED_ON = 'handed-on'

export default function Users() {
  const { profile } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  // #303 - the page and the filters are read from the address the screen was
  // opened at, so the edit page's way back and the browser's back button land
  // on the list the person left (`components/users/listAddress.js`). Read once:
  // from here on the state is the screen's and the address follows it.
  const [opened] = useState(() => fromQuery(location.search))
  const [page, setPage] = useState(opened.page)
  const [filters, setFilters] = useState(opened.filters)
  const [data, setData] = useState({ users: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(null)
  // The import window, opened by นำเข้า… in the bar (#270).
  const [importing, setImporting] = useState(false)
  const [editing, setEditing] = useState(null)
  /**
   * The add dialog's own refusal - #307, the owner's answer ข. of 25 November
   * 2569.
   *
   * From #304 until this the dialog drew the page's `notice` whole, so any
   * refusal that landed while it was open stood under *เพิ่มผู้ใช้งาน* and read as
   * the save being refused: a list read sent before the dialog opened, and a
   * switch or a removal whose question was put away with Escape while its write
   * was out (`ConfirmDialog` lets it go while `busy`, #204). The answer is that
   * the dialog draws only its own save's refusal, which is this state; every
   * other sentence goes to `notice`, which is not drawn while the dialog is
   * open, and is read on the page once it closes - nothing clears it on the way
   * out any more. Cleared whenever the dialog goes, by the effect beside
   * `formShown`, so the next opening starts without it.
   */
  const [refused, setRefused] = useState(null)
  const [switching, setSwitching] = useState(null)
  // #306 - the account the removal question is about. Exclusive with
  // `switching`: both are opened from the table, and each box covers it.
  const [removing, setRemoving] = useState(null)
  /**
   * One flag for both writes, and that is a measurement rather than an
   * oversight - #142 asks every screen which holders can start while it is up.
   *
   * Here they cannot overlap: the form and the table are the two halves of one
   * ternary, so the row whose switch raises this flag is not on the screen at
   * all while a form is open, and the dialog is only ever opened from the table.
   * The one way the two meet is #204's - แก้ไข pressed from under the open
   * dialog, with the keyboard until 18 ตุลาคม 2569 and after ยกเลิก since #217 contained
   * the focus - and that opens a form whose own บันทึก is behind
   * `busy`, which is this flag, already raised by the write the dialog is
   * waiting for - which is the state #142 asks for: every control that starts a
   * write is disabled while one is out. `Departments.js` holds two flags and
   * derives this one from them, because its แก้ไข reads the row it opens and a
   * read landing late must not put a write's flag down; this screen's แก้ไข
   * reads nothing - the row it opens is already in `data`. (Measured 16 October
   * 2569.)
   *
   * *Both writes* is that day's count. Since #306 (24 November 2569) there are
   * three holders - save, switch and removal - and two dialogs, `switching`'s
   * and `removing`'s. The measurement still holds for the third: the removal
   * question is also opened only from the table, the two dialogs are never open
   * together (each covers the table the other is opened from), and its
   * ลบผู้ใช้งาน is behind this flag through `ConfirmDialog`'s `busy`.
   */
  const [busy, setBusy] = useState(false)

  /**
   * A sentence waiting for the read that will draw what it is about - #205, on
   * this screen since #239.
   *
   * **Until 28 ตุลาคม 2569 only the handed-on case left one here**, and this
   * paragraph said that a reload which draws is awaited by the handler that
   * started it and the sentence said there. The owner's answer to #238 on that
   * date made every sentence this screen says go through here: both handlers
   * hand it over before their read, keyed for the list the write was about, and
   * `load` is the only thing that says it. What that buys is the sentence not
   * being said over a list the write did not talk about - a page or a filter
   * moved while the write was out leaves nothing to say it, which is what the
   * nine arms of `e2e/probes/221-the-two-windows.spec.js` measured as this
   * screen's old behaviour (#210's second question, #221, #238).
   *
   * `Departments.js` carries the shape and the two clauses #205 put on it: the
   * key decides whether the sentence is about the list that just landed, and the
   * `finally` leaves a handed-over sentence alone rather than clearing it.
   */
  const waiting = useRef(null)

  // #303 - and the address follows the state, replacing rather than pushing, so
  // the back button steps over filters to the screen before this one rather
  // than through every term typed. Asked against the address actually drawn,
  // so a replace that has landed is not sent again.
  const wanted = listQuery(page, filters)
  useEffect(() => {
    if (location.search !== wanted) {
      navigate({ pathname: location.pathname, search: wanted }, { replace: true })
    }
  }, [wanted, location.search, location.pathname, navigate])

  // Which generation of its data this screen is drawn from - #198. A switch of
  // hats that lands where the router already is raises it in `MainPage`, and
  // this screen reads its list again instead of being unmounted, so the page,
  // the filter and an account typed into the form but not yet saved all
  // survive the switch.
  // `context/ScreenGeneration.js` carries why #155's remount was narrowed.
  const generation = useScreenGeneration()

  // #215 - the role column names each grant's scope by kind and name and not
  // by its code alone, in `GrantPicker`'s wording. The names come from the same
  // answer the form's pickers are drawn from, which this screen was not asking
  // for until now, and since #294 from the name each grant arrives with;
  // `grantScope` says what a grant with no name reads as, and the hook reads
  // the generation above for the same reason `load` does.
  const grantable = useGrantable()

  /**
   * #68 - the answer that is drawn is the answer to the request the screen is
   * still on; without the flag the answer that **arrives** last wins rather
   * than the one asked for last. The rule, the three rows that prove it, and
   * why fifteen panels repeat it rather than share one hook, are written on
   * `frontend/src/pages/Students.js`.
   */
  const load = useCallback(async isCurrent => {
    // Which read this is, for the sentence that may be waiting for it - #205.
    const key = readOf(page, filters)
    setLoading(true)
    // Whether this read handed the page on rather than drawing it - #209. The
    // sentence that was waiting for it belongs to the read that follows, so the
    // `finally` below must not clear it.
    let handedOn = false
    try {
      const answer = await listUsers({ ...filters, page, per_page: PAGE_SIZE })
      if (isCurrent()) {
        // #209's rule, on the fourth kind of mount point - #239. Whether the
        // page the person is on still exists is the server's to say: the answer
        // carries `total`, so the last page that exists is known here with no
        // second request, and the page asked for can be past it because
        // `backend/lib/paging.js` floors `page` at 1 and sets no ceiling (#222
        // is the ticket that asks whether it should). Nothing is drawn in that
        // case - drawing it would paint an empty table reading *ไม่พบผู้ใช้งาน*
        // over a list the filter has just found ten people in.
        //
        // Paged by the size the server says it used and not by `PAGE_SIZE`: the
        // two agree today, and a mutant that swaps one for the other is
        // invisible wherever they do (#117).
        const size = answer.per_page || PAGE_SIZE
        const lastPage = Math.max(1, Math.ceil(answer.total / size))
        if (answer.page > lastPage) {
          handedOn = true
          const to = readOf(lastPage, filters)
          if (waiting.current && waiting.current.of === key) {
            waiting.current = { of: to, said: waiting.current.said }
          }
          setPage(lastPage)
          return HANDED_ON
        }
        setData(answer)
        // A sentence handed over by the read this one replaced, now that the
        // list it is about is on the screen - #205.
        // #337 - the refusal wins, as #203's rule: a refusal that landed while
        // the form dialog covered the banner has been read by nobody, and the
        // saved row is in the list for anyone to see. The sentence is read out
        // of the ref before the updater, because the `finally` below clears
        // the ref before React runs it.
        // #350 (3 December 2569): the first `setNotice` below drops the read's
        // half of #339's pair - this read has landed, and the write's half stays
        // until it is read (#348's rule, applied to the pair). Up here so the
        // mutants that quote the block quote no comment (#121).
        // #352 (3 December 2569): and in the held branch too - a read that
        // lands under the dialog has landed, whether or not its sentence waits.
        // Found by the review that day: a second read of the same key re-held
        // the sentence and left a half older than itself on the banner.
        if (waiting.current && waiting.current.of === key) {
          if (formShown.current) {
            waiting.current = { ...waiting.current, held: true }
            setNotice(shown => (shown?.wrote ? { error: true, message: shown.wrote } : shown))
          } else {
            const said = waiting.current.said
            setNotice(shown => (shown?.wrote ? { error: true, message: shown.wrote } : shown))
            setNotice(shown => (shown?.error && !shown.read ? shown : said))
          }
        }
      }
      // Whether it drew, for a handler that has a sentence to say - #203. It
      // answers *the read was not refused* and not *the screen is still the one
      // that asked*, which is the caller's own second clause (#202).
      //
      // 28 ตุลาคม 2569, #238 - no handler on this screen reads it any more.
      // `load` says the sentence itself now, so `save` and `confirmSwitch`
      // ignore the answer and the only caller left is the effect below, which
      // discards it. All three answers - `true`, `false` and `HANDED_ON` - are
      // **structurally unreachable** here rather than untested (#102): nothing
      // observes them, so no mutant can put them at risk. The shape is kept
      // because it is the ten administration screens' own and because
      // `SubjectStudents.js` does read it, its `reload` comparing the answer
      // with `HANDED_ON`. The day a handler here reads it, this is a claim
      // again.
      return true
    } catch (error) {
      // A 401 already raises the shell's dialog; saying it again here would
      // put a banner behind that dialog.
      // #348 (2 December 2569, the owner's answer ก): a read's refusal is
      // marked, so that a later read which lands drops it for its sentence.
      // #339 (3 December 2569, the owner's answer ก): a write's refusal that
      // landed behind the form dialog has been read by nobody, so a read's
      // refusal arriving after it is said beside it rather than over it. The
      // pair is not marked `read`: half of it is a write's, which a later
      // read that lands must not drop (#348). It keeps the write's sentence
      // in `wrote`, so a second refused read replaces the read's half rather
      // than adding a third sentence (review of 3 December 2569).
      if (isCurrent() && !error.expired) {
        setNotice(shown => {
          if (!shown?.error || shown.read) {
            return { error: true, message: error.message, read: true }
          }
          const wrote = shown.wrote ?? shown.message
          return { error: true, message: `${wrote} ${error.message}`, wrote }
        })
      }
      return false
    } finally {
      if (isCurrent()) {
        setLoading(false)
        // A read the screen still wants has landed, so whatever was waiting has
        // either just been said above or is about a list that is no longer on
        // the screen. A read that handed the page on is that case one step
        // along: the sentence it was given has just been re-keyed for the read
        // it handed to, so clearing here would throw away a sentence nothing
        // else will say - #209.
        // #246, 29 ตุลาคม 2569 - unless it is held for a form to close,
        // the one case where a landed read has drawn nothing to put a sentence
        // over. The effect beside `formShown` owns a held one from here on.
        if (!handedOn && !waiting.current?.held) waiting.current = null
      }
    }
    // `generation` is in this list and read nowhere in the body on purpose:
    // what it changes is *when* this read happens, not what is asked for, so
    // the rule below sees a dependency it cannot account for - #198.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, page, generation])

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
   * Whether a form is drawn in place of the list, readable after an await -
   * #246, 29 ตุลาคม 2569.
   *
   * The return below drew the form **or** the table and never both until #304,
   * so a read that landed while one was open had drawn nothing a waiting
   * sentence is about, and the sentence waited for a list to be true of. Since
   * #304 (24 November 2569) the add is a dialog and the table is drawn behind
   * it, but under a modal cover nobody can read it through, so the sentence
   * waits for the same thing - the list the person can see - and this ref is
   * unchanged. `load` cannot read
   * `editing` itself: in its dependency list it would rebuild the loader at
   * every press of the opener and the effect above would fetch the list again
   * for each one, and out of the list the closure would see the first render's
   * value (#201). So it is mirrored into a ref the way `onScreen` mirrors
   * `load` just above. `frontend/src/pages/Plos.js` carries the measurement the
   * owner's answer rests on and what this ref is *of* (#185, #207).
   */
  const formShown = useRef(false)
  useEffect(() => {
    formShown.current = Boolean(editing)
    // #307 - the dialog's own refusal goes with the dialog.
    if (!editing) setRefused(null)
  }, [editing])

  /**
   * The held sentence, said when the list comes back - #246.
   *
   * A held sentence whose read is no longer the one the screen is on is owed to
   * nobody and goes without being said, which is the same half of the key rule
   * `load` applies above (#205). That clause is **structurally unreachable**
   * here on 29 ตุลาคม 2569 and is written for the day it is not: the pager
   * and the filters are drawn in the branch the form replaces, so nothing can
   * move the key while a form is open. Re-dated by #304 (24 November 2569):
   * they are drawn now, under the add dialog's cover, which takes the pointer
   * and keeps focus inside the box (`useModalFocus`) - still unreachable, by
   * the cover rather than by the branch. A control the cover does not hold
   * would move the key, and that is the condition that re-dates this.
   *
   * The clearing here is the whole of it, the `finally` in `load` having stopped
   * clearing a held one: a sentence nothing clears is not a sentence that is
   * lost, it is one the next read says over a list it is not about (#205, #137).
   */
  useEffect(() => {
    if (editing) return
    const held = waiting.current
    if (!held?.held) return
    // #337 - the refusal wins here too, for the same reason as in `load`.
    // Untested from 28 November 2569 until #339 (3 December 2569) measured
    // the way in the ticket pointed at: `importing` is a flag of its own, so
    // a removal refused behind its ยกเลิก and an import whose answer is
    // outside the filter land inside one opening of the add dialog. `339a`
    // row 4 holds it.
    //
    // #352 (3 December 2569): no #350 line here, on purpose. A read's half
    // still on the banner when this runs was refused after the last read that
    // landed - every landing under the dialog drops it in `load` (`352a`
    // row 2) - so it is owed, and dropping it here would drop that one
    // (`352a` row 1).
    if (held.of === readOf(page, filters)) {
      setNotice(shown => (shown?.error && !shown.read ? shown : held.said))
    }
    waiting.current = null
  }, [editing, page, filters])

  // Memoised since the grants panel re-read its list whenever its error
  // handler changed identity; that panel is on the edit page since #303
  // (`pages/EditUser.js` memoises its own), and the memo is kept because the
  // handlers below close over it.
  const report = useCallback(error => {
    if (!error.expired) setNotice({ error: true, message: error.message })
  }, [])

  // The save's refusal, said in the dialog while it is open and on the page
  // once it has gone - a refusal that arrives after ยกเลิก is still owed to the
  // person (#146), and the dialog is no longer there to say it - #307.
  const refuse = error => {
    if (!formShown.current) return report(error)
    if (!error.expired) setRefused({ error: true, message: error.message })
  }

  /**
   * The last thing that opened on this screen - #146. เพิ่มผู้ใช้งาน and แก้ไข write
   * it; ยกเลิก does not, and neither does the save that closes its own form. A
   * save whose answer finds a different opening closes nothing and says nothing,
   * neither its banner nor its refusal; one that finds nothing in its place says
   * what it did. `Departments.js` carries the reasons.
   */
  const showing = useRef(null)

  const save = async draft => {
    const sent = showing.current
    setBusy(true)
    try {
      // Only an add since #303: an existing account is edited on its own page.
      await createUser(draft)
      // #247, 29 ตุลาคม 2569 - the owner's answer ข้อ จ. The filters here are a
      // search term, a role and a status, so `outsideTheFilters` above asks each
      // one by the mechanism the server filters by; the sentence it adds is the
      // one all seven screens say (`lib/outsideTheFilter.js`). It is asked of
      // the save and not of `confirmSwitch` below: ระงับ takes a row out of the
      // *ใช้งานอยู่* list too, but the person pressed that button on that row and
      // the row leaving is the thing they asked for - what #247 is about is a
      // form writing somewhere the person is not looking.
      const outside = outsideTheFilters(filters, draft, true)
      const said = { error: false, message: alsoOutside('บันทึกข้อมูลเรียบร้อยแล้ว', outside) }
      if (showing.current === sent) setEditing(null)
      // #203 - the sentence waits for the reload to draw. `Departments.js`
      // carries the reasons.
      // #239 - the third answer, handed over rather than said. An edit can move
      // a row out of the list it was read from (a name out of the search term, a
      // role out of the role filter), so a save on the last page can be told its
      // page has gone; the read that drew nothing is not the read this sentence
      // is about.
      // #238, 28 ตุลาคม 2569 - the owner's rule, which is the rule the seven
      // administration screens carry: the sentence is handed over **before** the
      // read, keyed for the list this save was about, and `load` is the only
      // thing that says it. **The key is read differently here, and that is
      // measured rather than copied.** Those screens key on the live ref
      // (`readOf(onPage.current, ...)`), which is the same value as this one
      // there, because each of them hands `<Pager>` `busy={busy}` and
      // `components/Pager.js` turns that into `disabled`: nothing can move the
      // page while a write is out. This screen does not hand it over - whether
      // it should is #210's first question, still open - so the live ref would
      // move, and the render's own coordinates are the only reading of the list
      // this save was about (#207). The key is the page and the filter this
      // handler was sent from and not where the person now is: a pager or a
      // filter moved while the write was out makes the read that lands a read
      // of another list, and *บันทึกข้อมูลเรียบร้อยแล้ว* over that list is the sentence
      // #210's second question asked about. `load` re-keys this for the read it
      // hands to, so the hand-on above needs nothing here.
      if (showing.current === sent) waiting.current = { of: readOf(page, filters), said }
      const drawing = onScreen.current
      await drawing(() => onScreen.current === drawing)
    } catch (error) {
      if (showing.current === sent) refuse(error)
    } finally {
      setBusy(false)
    }
  }

  /**
   * The one row this administrator may not switch off: their own.
   *
   * Read from the shell's profile rather than from anything on this screen,
   * because the list is what the server sent and carries no mark saying which
   * row is the reader. `profile` is null for the moment before `/api/me`
   * answers, and a null id matches no account, so the column draws as it
   * always did until the answer arrives - which is the right way round: a
   * button wrongly enabled for an instant is refused by the server, where a
   * button wrongly disabled would be a control nobody can get back.
   */
  const isSelf = user => Boolean(profile) && user.user_id === profile.user_id

  /**
   * What a status change is going to do, and to whom - #86.
   *
   * The control was a `Switch` in the สถานะ column of the delivered screen and
   * it asked this question through a `StatusConfirmModal` of its own; the
   * rebuild drew a text button beside แก้ไข and dropped the question, which the
   * walk of 21 สิงหาคม 2569 recorded and #86 asked the specification owner
   * about. The answer was to ask in both directions, from the button where it
   * now is. So what was restored then was the question and not the switch: the
   * button stayed, because that was what every other row of this table's action
   * column looked like. Since #271 (11 November 2569) it was an icon in that
   * column, and since #302 (23 November 2569) it is the delivered switch again,
   * in its own สถานะ column - the owner's answer of 22 November 2569
   * (`docs/users-screen.md` rule 2) - asking the same question.
   *
   * The question is the shared `ConfirmDialog` - #14's, which eighteen other
   * screens ask through - so three things about the delivered box cannot come
   * back with it, and each is a decision rather than an inheritance (#45). Its
   * heading and its confirming button are the delivered words,
   * *ยืนยันการเปลี่ยนสถานะ* and *ยืนยันการเปลี่ยน*. Its sentence is not: the
   * delivered one read *ต้องการ ปิดการใช้งาน การใช้งานบัญชีของ …*, with the
   * verb drawn in red or green inside it and *การใช้งาน* written twice, and
   * this dialog takes one string and colours nothing. The sentence below says
   * the same thing in the words this screen's own button and its own banner
   * already use. And the confirming button is red in both directions, where the
   * delivered box coloured the verb by direction - one dialog, one palette.
   */
  const startSwitch = user => {
    // As ลบ does on the nine screens that ask before a removal: a sentence
    // about what just happened does not stand over a question about what is
    // going to.
    setNotice(null)
    setSwitching(user)
  }

  /**
   * The sentence belongs to the screen that was asked - #202.
   *
   * The rule `save` above has followed since #146. Until #86 this was the shape
   * of it that asks nothing first, and the way in was an ordinary click: the
   * list stayed live while the switch was out, so แก้ไข on another row put
   * *ระงับ…เรียบร้อยแล้ว* over that row's form. The question has not closed that
   * way in: it became the keyboard one the nine removals had (#204), and
   * `202a`'s own rows say so with the date. Since #217 contained the focus on
   * 18 ตุลาคม 2569 it is ยกเลิก and then a click, which `202a`'s rows now take.
   * Only the sentence is asked about - the list is reloaded whichever way the
   * comparison goes (#131). `Departments.js` carries the reasons.
   *
   * The box goes whatever the answer was, and a refusal is said wherever the
   * person has moved to: a 403 about this account is news for them and not for
   * the screen they asked about (#179). That is said here rather than in the
   * `catch` below because four mutants from four closed tickets are anchored on
   * that `catch` - it is what tells this handler apart from `save` above - and a
   * mutant is anchored on the code it breaks, never on the comment beside it
   * (#121).
   */
  const confirmSwitch = async () => {
    const user = switching
    const sent = showing.current
    const next = suspends(user) ? 'inactive' : 'active'
    setBusy(true)
    try {
      await setUserStatus(user.user_id, next)
      setSwitching(null)
      const said = {
        error: false,
        message:
          next === 'inactive'
            ? 'ระงับการใช้งานบัญชีเรียบร้อยแล้ว'
            : 'เปิดใช้งานบัญชีเรียบร้อยแล้ว',
      }
      // #203 - the sentence waits for the reload to draw. `Departments.js`
      // carries the reasons.
      // #239 - the way in the ticket was measured through: the status filter
      // narrows the list and this write moves a row out of it, so the page the
      // switch was pressed on can be past the end by the time the reload lands.
      // The sentence belongs to the read that draws the page the person is
      // handed to, which is the one `load` names here.
      // #238, 28 ตุลาคม 2569 - handed over before the read and keyed for the
      // list this switch was pressed on, the same way `save` above does it -
      // including why the key is read from the render here and from the live ref
      // on the seven administration screens, which `save` measures: a filter
      // moved while the write was out makes the read that lands a read of
      // another list, and this sentence is not about that one. The owner's answer of 28 ตุลาคม 2569 is that the
      // sentence belongs to the read that draws what it talks about, on every
      // screen (#210's second question, #221's nine arms, #238).
      if (showing.current === sent) waiting.current = { of: readOf(page, filters), said }
      const drawing = onScreen.current
      await drawing(() => onScreen.current === drawing)
    } catch (error) {
      setSwitching(null)
      report(error)
    } finally {
      setBusy(false)
    }
  }

  /**
   * The trash can - #306, `docs/users-screen.md` rule 4: on every row, asking
   * first, and the server deciding. As the switch does, a sentence about what
   * just happened does not stand over a question about what is going to.
   */
  const startRemoval = user => {
    setNotice(null)
    setRemoving(user)
  }

  /**
   * `confirmSwitch`'s shape, for `confirmSwitch`'s reasons: the box goes
   * whatever the answer was, a refusal is said wherever the person now is
   * (#179), and the sentence of a deletion is handed to the read that draws
   * the page it leaves - which can be the page before, the deleted row having
   * been the last one on its page (#239's hand-on, in `load`).
   */
  const confirmRemoval = async () => {
    const user = removing
    const sent = showing.current
    setBusy(true)
    try {
      await deleteUser(user.user_id)
      setRemoving(null)
      const said = { error: false, message: 'ลบบัญชีเรียบร้อยแล้ว' }
      if (showing.current === sent) waiting.current = { of: readOf(page, filters), said }
      const drawing = onScreen.current
      await drawing(() => onScreen.current === drawing)
    } catch (error) {
      setRemoving(null)
      report(error)
    } finally {
      setBusy(false)
    }
  }

  // A filter changing has to send the reader back to the first page: staying
  // on page four of a result that now has one page shows an empty table and
  // reads as "no such user".
  const filter = key => event => {
    const { value } = event.target
    setPage(1)
    setFilters(current => ({ ...current, [key]: value }))
  }

  return (
    <div className={`space-y-6 ${CARD}`}>
      {/* #304: while the add dialog is open this is behind its cover, so the
          dialog draws the notice instead and this one is not drawn twice.
          Since #307 (25 November 2569) the dialog draws only its own save's
          refusal, `refused`, and what lands here meanwhile waits for it to
          close. */}
      {!editing && <Notice notice={notice} />}

      {/* Only the add since #303 - an existing account's details, grants and
          the rest are on its own page (`pages/EditUser.js`), and its history is
          on the history page alone (`docs/users-screen.md` rule 9). Since #304
          (24 November 2569) it is a dialog over the list, as the delivered
          `AddUserDialog.js` was (rule 10), and no longer drawn in its place. */}
      {editing && (
        <AddUserDialog
          notice={refused}
          onSubmit={save}
          onCancel={() => {
            // ยกเลิก and Escape do not write this: a form closing is nobody
            // taking the screen, and a save still out is owed its sentence (#146).
            // #307 - nor clear the page's notice: what is in it landed while the
            // dialog was open and was never drawn, and is read now.
            setEditing(null)
          }}
          busy={busy}
        />
      )}

      {/* #304: the list is drawn under the dialog now, not instead of it; the
          fragment and its indentation are kept so the mutants quoting this
          block still find it (#189). */}
      <>
          <PageHeader
            heading={
              // #305, `docs/users-screen.md` rule 5: the history is reached
              // from here, top right, as the delivered `UserTable.js` drew it,
              // and no longer from the menu. #309: on the title's own row, as
              // the delivered card drew the two.
              <div className="flex flex-wrap items-center justify-between gap-3">
                <ContentTitle icon={TITLE_ICON}>ผู้ใช้งานระบบ</ContentTitle>
                <button
                  type="button"
                  onClick={() => navigate('/main/users/user-history')}
                  className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-600 transition-all hover:bg-gray-50 hover:text-gray-800 hover:shadow-sm active:scale-95"
                >
                  <LuHistory aria-hidden="true" className="h-4 w-4" />
                  แสดงประวัติการใช้งาน
                </button>
              </div>
            }
            importLabel="นำเข้าผู้ใช้งาน"
            onImport={() => setImporting(true)}
            addLabel="เพิ่มผู้ใช้งาน"
            onAdd={() => {
              showing.current = {}
              setNotice(null)
              setEditing({})
            }}
          >
            {/* #272, the owner's answer of 13 November 2569: the same box as
                the four other administration screens - written once typing
                pauses, with the magnifier, `%` and `_` read as characters. */}
            <SearchBox
              label="ค้นหาชื่อ อีเมล หรือรหัสผู้ใช้"
              value={filters.q}
              onSearch={term => {
                setPage(1)
                setFilters(current => ({ ...current, q: term }))
              }}
            />
            <select
              className={control}
              value={filters.role}
              onChange={filter('role')}
            >
              <option value="">ทุกบทบาท</option>
              {[
                'FULL_ADMIN',
                'FACULTY_ADMIN',
                'DEPT_ADMIN',
                'PROG_MANAGER',
                'TEACHER',
                'EXT_ASSESSOR',
              ].map(role => (
                <option key={role} value={role}>
                  {roleName(role)}
                </option>
              ))}
            </select>
            <select
              className={control}
              value={filters.status}
              onChange={filter('status')}
            >
              <option value="">ทุกสถานะ</option>
              <option value="active">ใช้งานอยู่</option>
              <option value="inactive">ถูกระงับ</option>
            </select>
          </PageHeader>

          <ImportPanel
            open={importing}
            onClose={() => setImporting(false)}
            title="นำเข้าผู้ใช้งานจากไฟล์"
            subtitle="ดาวน์โหลดแบบฟอร์ม กรอกข้อมูล แล้วอัปโหลดกลับ หากมีแถวใดผิดพลาดระบบจะไม่บันทึกรายการใดเลย"
            notes={IMPORT_NOTES}
            templateName="users-template.csv"
            target="users"
            fetchTemplate={importTemplate}
            send={importUsers}
            onImported={result => {
              // #252, 30 ตุลาคม 2569 - the owner's answer ข้อ ง. The rows a file
              // makes take their keys from the file, so an import writes outside
              // this table's filters exactly as an *add* does, and the panel's
              // own green line is in another module and says nothing about it.
              // Asked by this screen's own predicate rather than by
              // `someImportedOutside`, because the filter here is three
              // questions. Until 31 ตุลาคม 2569 these lines read *and one of
              // them, the role, an import's answer cannot be asked*, which #256
              // made false on 1 พฤศจิกายน 2569: the import answer carries each
              // row's grant and `importedOutsideTheFilters` above asks all
              // three.
              //
              // Handed to `load` rather than said here, which is the rule the
              // save above follows (#238, #203), and keyed on the render's
              // filters for that save's own reason: this screen's pager is not
              // disabled while a write is out, so the live ref is the page the
              // person has since moved to and not the list this import was about.
              // Since #270 (12 November 2569) the import window's cover hides
              // the pager while a file is out, so for an import that way in is
              // back or a typed address only - the conclusion stands on a
              // narrower premise, dated rather than rewritten (#141, #54).
              // `Array.isArray` rather than `?? []`, which is the spelling
              // `someImportedOutside` uses for the same question: a key that
              // arrives as something other than a list answers *no* instead of
              // throwing inside the handler.
              const outside =
                Array.isArray(result?.users) &&
                result.users.some(row => importedOutsideTheFilters(filters, row))
              if (outside) {
                waiting.current = {
                  of: readOf(1, filters),
                  said: { error: false, message: SOME_IMPORTED_OUTSIDE },
                }
              }
              // Going to page one is a change the effect fetches; asking `load`
              // as well would ask from the page being left, and the two answers
              // would race - #68. Only the branch already on page one, where
              // nothing refetches, reloads by hand.
              const drawing = onScreen.current
              if (page === 1) drawing(() => onScreen.current === drawing)
              else setPage(1)
            }}
            onStart={() => setNotice(null)}
            onError={report}
          />

          {/* #310 - the rows one line high, as the delivered table's were (the
              owner's answer of 26 November 2569): nothing wraps, the cells
              have the delivered `px-2`, and the role column draws each grant
              as an abbreviation whose tooltip holds its role and scope. At
              1920 with the side bar open the table fits; narrower, it scrolls
              in this box and the page does not (#98). */}
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
            <table className="w-full whitespace-nowrap text-left text-sm">
              <thead className={TABLE_HEAD}>
                <tr>
                  {HEADERS.map(header => (
                    <th
                      key={header}
                      className={`px-2 py-2 ${CENTRED.has(header) ? 'text-center' : ''}`}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading && (
                  <tr>
                    <td colSpan={HEADERS.length} className="px-4 py-8 text-center text-slate-500">
                      กำลังโหลด…
                    </td>
                  </tr>
                )}
                {!loading && data.users.length === 0 && (
                  <tr>
                    <td colSpan={HEADERS.length} className="px-4 py-8 text-center text-slate-500">
                      ไม่พบผู้ใช้งานตามเงื่อนไขที่เลือก
                    </td>
                  </tr>
                )}
                {!loading &&
                  data.users.map((user, index) => (
                    <tr key={user.user_id}>
                      {/* #302 - the position in the whole filtered list, read off
                          the answer that drew this page rather than off `page`,
                          which runs ahead of what is drawn while a read is out.
                          The delivered screen counted from 1 on every page; the
                          owner's answer of 23 November 2569 was to run on. */}
                      <td className="px-2 py-2 text-center">
                        {((data.page || 1) - 1) * (data.per_page || PAGE_SIZE) + index + 1}
                      </td>
                      <td className="px-2 py-2">{user.user_id}</td>
                      <td className="px-2 py-2">{nameIn(user, 'th')}</td>
                      <td className="px-2 py-2">{nameIn(user, 'en')}</td>
                      <td className="px-2 py-2">{user.email}</td>
                      <RolesCell user={user} scopes={grantable.scopes} />
                      <WindowCell user={user} />
                      <td className="px-2 py-2 text-center">
                        <StatusSwitch
                          checked={suspends(user)}
                          label={`สถานะ ${personName(user)}`}
                          onClick={() => startSwitch(user)}
                          disabled={isSelf(user)}
                          title={isSelf(user) ? CANNOT_SUSPEND_SELF : undefined}
                        />
                      </td>
                      <td className="px-2 py-2">
                        {/* #312 - the same bordered squares as every other
                            screen (`docs/ui-consistency.md` rule 1, the
                            owner's answer of 27 November 2569, over #302's
                            delivered grey icons). The name still says whose
                            account it opens, which a column of identical
                            pencils does not otherwise say; #306's trash can
                            is named the same way and disabled on the reader's
                            own row as the switch is. */}
                        <RowActions>
                          <RowAction
                            kind="edit"
                            label={`แก้ไข ${personName(user)}`}
                            // #303 - the account's own page, carrying the page
                            // and filter this list is on, which is where its
                            // way back goes (`docs/users-screen.md` rule 6).
                            onClick={() => navigate(editAddress(user.user_id, page, filters))}
                          />
                          <RowAction
                            kind="remove"
                            label={`ลบ ${personName(user)}`}
                            title={isSelf(user) ? CANNOT_DELETE_SELF : 'ลบผู้ใช้'}
                            onClick={() => startRemoval(user)}
                            disabled={isSelf(user)}
                          />
                        </RowActions>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <Pager
            page={page}
            shown={data.page}
            total={data.total}
            perPage={PAGE_SIZE}
            onPage={setPage}
          />
      </>

      {/*
        Outside the ternary, like the nine removals: a form opened from under
        the open box (#204; reached by dismissing it since #217, 18 ตุลาคม 2569) must not
        take the question away with it, because the write it is waiting for is
        still out.
      */}
      <ConfirmDialog
        open={Boolean(switching)}
        title="ยืนยันการเปลี่ยนสถานะ"
        message={switching ? asks(switching) : ''}
        confirmLabel="ยืนยันการเปลี่ยน"
        busy={busy}
        onConfirm={confirmSwitch}
        onCancel={() => {
          setNotice(null)
          setSwitching(null)
        }}
      />

      {/* #306 - outside the ternary for the same reason. The heading and the
          button are the owner's words of 24 November 2569. */}
      <ConfirmDialog
        open={Boolean(removing)}
        title="ยืนยันการลบผู้ใช้งาน"
        message={removing ? asksRemoval(removing) : ''}
        confirmLabel="ลบผู้ใช้งาน"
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
