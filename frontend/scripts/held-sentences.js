/**
 * The census #246 asked for: which screens hold a sentence back until the list
 * it is about is on the screen again.
 *
 * The rule is the owner's answer of 29 ตุลาคม 2569. #238's rule ก binds a
 * success sentence to the read that draws what it is about; the measurement
 * that turned the leftover into a question rather than a preference is that a
 * form on these screens is drawn **in place of** the list — `{editing ? <Form/>
 * : <table/>}` — so a read that lands while one is open has drawn nothing the
 * sentence is true of, and the letter of rule ก said *say it anyway*. #241's
 * fourth arm measured it being said over a just-opened form on 28 ตุลาคม 2569,
 * 216 frames of it. The owner's answer: the person reads it when the form
 * closes, with the list under it.
 *
 * The mechanism is copied and not shared on these nine screens (#83), so the
 * rule lands at each of them and nothing asks whether the next one carries it.
 * That is the price of a rule that lives in each caller (#198), and this is the
 * instrument that pays it — the shape #68 settled, where the screen that
 * *proves* the rule is chosen by the census (`246a` on `pages/Plos.js`) and the
 * rest are held by a reading of the code.
 *
 * It is asked **by the mechanism** and not by a spelling (#174). Two questions:
 *
 * 1. **Which files say a sentence a read was handed?** A call
 *    `setNotice(<ref>.current.said)`. The ref's name is read out of that call,
 *    which is what makes everything below a question about *that* ref rather
 *    than about a name this script knows in advance.
 * 2. **Does the file hold the deferral, all three parts of it?**
 *    - **guarded** — the say sits in the `else` of an `if` whose test is some
 *      other ref's `.current`, and whose `then` writes `held` into the sentence
 *      ref. Nothing about `formShown`: a screen that mirrors the state under
 *      another name is green.
 *    - **kept** — a `<ref>.current = null` under an `if` whose test reads
 *      `held`, which is the `finally` that has stopped throwing a held one away.
 *    - **said later** — a `setNotice(<local>.said)` inside a function that also
 *      clears the ref, which is the effect that says it when the form closes.
 *
 * **Or the file covers it** - #341, the owner's answer of 29 November 2569
 * (ข). Once a screen's form became a `FormDialog` over the list (#319-#334),
 * its banner was drawn only while the dialog is shut, `{!editing && <Notice/>}`,
 * and that condition and the deferral held one claim with no mutant able to
 * show either holding it (#97). The deferral came out of those screens, and a
 * say there is **covered** when the file draws a `FormDialog` under some flag
 * (`{<flag> && <FormDialog>}`) and **every** `<Notice>` it draws sits under
 * `{!<flag> && ...}` with that same flag. Asked by the mechanism again: the
 * flag's name is read out of the dialog's own condition, not known in advance.
 * A gated banner with no dialog is not a cover - the form may still be drawn in
 * place of the list there - and one banner left ungated is enough to make the
 * file bare. Every banner has to sit under the **one** flag: two dialogs each
 * hiding a banner of its own is read as no cover.
 *
 * And a covered say that still **holds** is a problem, not a held one: the
 * deferral and the banner's condition would hold one claim again, which is
 * what #341 was opened over. This is asked before *held*, so the answer binds
 * every dialog screen and not only the two it was measured on.
 *
 * A say with any part missing is green only behind a **marker**, in a comment
 * anywhere in the same file:
 *
 *     // held-sentence: <why this screen needs no deferral> (#NNN)
 *
 * One carries one as of 29 ตุลาคม 2569 — `pages/SubjectStudents.js`, whose list
 * is drawn under `{data && (` and is never replaced by a form, so every read
 * that lands draws the thing its sentence is about. A marker is a claim like any
 * other (#141), so it is printed with its reason, and the day that screen gains
 * a form in place of its list the marker is an exemption and nothing here will
 * say so (#93).
 *
 * What it cannot measure, written down because a count nobody can read the
 * limits of is the species of hand-kept number these exist to replace (#123):
 *
 * - **whether the screen even draws a form in place of its list.** This finds a
 *   deferral; it cannot ask whether the absence of one matters, which is the
 *   half that decides the price (#226). That is what the marker's reason is
 *   for, and it is prose a person has to read.
 * - **what the guard can tell apart.** It reads that the test is *a* ref's
 *   `.current`, not that the ref is the form's, nor that its mirror is kept up
 *   to date. A ref that is always `false` passes this and defers nothing —
 *   `246a`'s second row is what holds that, and only on one screen (#226).
 * - **whether the deferral is right.** That the sentence is said once, when the
 *   list is back, and not over a list it is not about, is what the rows of
 *   `246a` and `238a` hold. All this reads is that the three parts are there and
 *   are about the same ref.
 * - **a say this script cannot read.** A `setNotice` reached through a variable,
 *   a helper or a shared hook, and a sentence held by anything but a
 *   `<ref>.current`, are reported as unclassified and named, not guessed at. The
 *   population is the file, as #198 left it.
 * - **two say sites in one file.** The marker is read from the file, so a file
 *   with one deferred say and one bare say is green on both.
 * - **a second branch that draws something else in place of the list.** This
 *   asks whether a deferral is there, not how many of the screen's own
 *   list-replacing branches the ref tracks: `pages/Offerings.js` draws
 *   `<SectionsPanel>` instead of the table in a branch of its own, and its ref
 *   is `Boolean(opening)` — the form alone. It is reported `held` and is, for
 *   that branch, not deferred at all. Measured on 29 ตุลาคม 2569 and put to the
 *   owner as [#250](https://github.com/khthana/Deep-QA/issues/250), because the
 *   same screen's `save` already takes the person into that panel with a
 *   list-keyed sentence standing, on purpose (#196). It is the coverage half of
 *   the limit above rather than an absence (#226). **Answered on 30 ตุลาคม 2569
 *   and the limit kept**: the ref there is now `listReplaced`, which tracks both
 *   branches, and this script still cannot ask that of any screen — it reads
 *   that a deferral is there, not how many of the screen's list-replacing
 *   branches the ref follows. What the measurement of that day added is that the
 *   window the gap left open was not reachable either: no row of the table is
 *   drawn while the read that carries the sentence is out, so nothing a person
 *   can press replaces the list inside it, and the widening went in as a net
 *   (`e2e/tests/250a-the-window-that-draws-no-rows.spec.js`). A screen that
 *   draws such a control outside its table would not be covered by that
 *   accident, and this script would be as silent about it as it was here.
 * - **whether a marker's reason is still true**, which is #93's rule and the
 *   reason each reason carries a ticket number.
 * - **which ref an updater's sentence really came from.** #337 (28 พฤศจิกายน
 *   2569) said the sentence through `setNotice(shown => ...)`, and on that
 *   day this script read held 8 as held 5 with nothing red - another ticket's
 *   fix blinding a census (#208). It now accepts an updater whose body reads
 *   any `<x>.said`, or a name some `const <name> = <ref>.current.said` in the
 *   same file declared. Both are loose: the names are kept per file and not
 *   per function, so a second function declaring the same name over another
 *   ref credits the say to whichever declaration came last, and an updater
 *   that reads a `.said` for some other reason is counted as a say. Nothing
 *   in `src/` does either on that date. And the script accepts both shapes;
 *   it does not ask that a screen say through the updater, so a dialog screen
 *   copied from a pre-#337 file would stay green here.
 *
 * - **what the cover covers.** It reads that every banner sits behind the
 *   negation of the flag the dialog is drawn under, not that the flag is the
 *   only way the form is shown, nor that the dialog actually covers the banner
 *   on the screen - a `FormDialog` that stopped drawing its cover would leave
 *   this green. Nor does it ask how the banner is drawn when it is not a
 *   `<Notice>` element (#341). The flag is matched by **name**, not by
 *   binding, so two components in one file, or a shadowed `editing`, could
 *   pair a banner with the wrong dialog; and a banner drawn some other way
 *   beside a gated `<Notice>` is not seen. It fails safe the other way on
 *   `{!editing && ready && <Notice/>}`, a `<Notice>` wrapped in an element
 *   under the condition, and a `FormDialog` mounted with `open={editing}`
 *   rather than inside `&&` - each reads as not covered. None of these is
 *   written in `src/` on 29 November 2569.
 *
 *   Dated readings of the class (29 November 2569): `held 6 · covered 2` on
 *   the day it landed, four of the six held being dialog screens that still
 *   held, which this class did not see until a covered file that holds was
 *   made a problem; then `problems 4` at exactly those four; then
 *   `held 2 · covered 6 · marked 2 · problems 0` once the hold came out.
 *
 *   30 November 2569 (#325): `Offerings.js`' form became a dialog and the
 *   figures did not move. It stays *held*, rightly: its sections panel still
 *   returns instead of the list and draws a `<Notice>` under no `!opening`,
 *   so it is not covered, and the hold is kept for that panel alone. What
 *   this class cannot see there is `opening` put back into `listReplaced`:
 *   the three parts of the hold are all still present, so that reads as held.
 *
 * Run: `npm run census` in `frontend/`. Its own fixtures: `npm run census:test`.
 * Its own fixtures are written from the rule, so they are silent about the two
 * ways a real site breaks it (#141, #124): the first run of this one was read
 * against the nine screens by hand on the day it landed.
 *
 * `@babel/parser` comes in with `react-scripts` and is not a declared
 * dependency. If it ever goes, this script says so and stops rather than
 * reporting a clean tree it never read.
 */
const fs = require('fs')
const path = require('path')

let parser
try {
  parser = require('@babel/parser')
} catch {
  console.error(
    'held-sentences: @babel/parser could not be required. It arrives with ' +
      'react-scripts; run `npm install` in frontend/ before trusting any count.'
  )
  process.exit(2)
}

const SRC = path.join(__dirname, '..', 'src')

/** Extensions that can hold code this script would have to read. */
const CODE = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs'])
/** The one it is set up to parse. */
const PARSED = '.js'

/** The call that puts a sentence on the screen. */
const SAYS = 'setNotice'
/** The property a sentence is read out of, and the one that marks a held one. */
const SAID = 'said'
const HELD = 'held'

// Everything after the colon to the end of the comment paragraph, for the
// reason `superseded-answers.js` gives: the reason is a paragraph and not a
// line, and the ticket number is read out of the same paragraph (#233).
const MARKER = /held-sentence:([\s\S]+)/
const TICKET = /#\d+/

function filesUnder(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) filesUnder(full, out)
    else out.push(full)
  }
  return out
}

/** Every node of the tree. */
function walk(node, visit) {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) {
    for (const item of node) walk(item, visit)
    return
  }
  if (typeof node.type !== 'string') return
  visit(node)
  for (const key of Object.keys(node)) {
    if (key === 'loc' || key.endsWith('Comments')) continue
    walk(node[key], visit)
  }
}

/** True where any node of the subtree answers the question. */
function holds(node, asks) {
  let found = false
  walk(node, one => {
    if (asks(one)) found = true
  })
  return found
}

const nameOf = node => (node && node.type === 'Identifier' ? node.name : null)

const member = node =>
  node && (node.type === 'MemberExpression' || node.type === 'OptionalMemberExpression')

/** The ref name of a `<ref>.current` read, where this script can say. */
function refOf(node) {
  if (!member(node)) return null
  if (nameOf(node.property) !== 'current') return null
  return nameOf(node.object)
}

/**
 * The locals a file reads a handed sentence into - `const said =
 * <ref>.current.said` - by name, each to the `<ref>.current` it was read out of.
 * Filled by `examine` for the file it is reading, because the updater below
 * names the local and not the ref (#337).
 */
let saidLocals = new Map()

const functionNode = node =>
  node && (node.type === 'ArrowFunctionExpression' || node.type === 'FunctionExpression')

/**
 * What an updater handed to `setNotice` says, if it says a handed sentence:
 * a `<x>.said` read in its body, or a local `saidLocals` knows - #337, whose
 * owner's answer (the refusal wins) is written `setNotice(shown =>
 * (shown?.error ? shown : said))`. The local is read out of the ref *before*
 * the updater, because the `finally` clears the ref before React runs it.
 */
function saidByUpdater(fn) {
  let from = null
  walk(fn.body, one => {
    if (from) return
    if (member(one) && nameOf(one.property) === SAID) from = one.object
    else if (one.type === 'Identifier' && saidLocals.has(one.name)) from = saidLocals.get(one.name)
  })
  return from
}

/** A `setNotice(<x>.said)`, with what the sentence was read out of. */
function sayIn(node) {
  if (node.type !== 'CallExpression') return null
  if (nameOf(node.callee) !== SAYS) return null
  if (node.arguments.length !== 1) return null
  const argument = node.arguments[0]
  if (functionNode(argument)) {
    const from = saidByUpdater(argument)
    return from ? { line: node.loc.start.line, from } : null
  }
  if (!member(argument) || nameOf(argument.property) !== SAID) return null
  return { line: node.loc.start.line, from: argument.object }
}

/** Every say of a sentence a read was handed, by the ref that holds it. */
function saysIn(ast) {
  const found = []
  walk(ast, node => {
    const say = sayIn(node)
    if (!say) return
    const ref = refOf(say.from)
    if (ref) found.push({ line: say.line, ref })
  })
  return found
}

/** An assignment to `<ref>.current`. */
function writeTo(node, ref) {
  return node.type === 'AssignmentExpression' && refOf(node.left) === ref
}

/**
 * Is this say in the `else` of a guard whose `then` holds the sentence back?
 *
 * The test has to be some *other* ref's `.current` — the sentence's own ref is
 * what the say reads, so an `if (waiting.current)` around it is the key check
 * every one of these screens already had and is not a deferral.
 */
function guardOf(ast, say) {
  let guard = null
  walk(ast, node => {
    if (node.type !== 'IfStatement' || !node.alternate) return
    const test = refOf(node.test)
    if (!test || test === say.ref) return
    const here = one => {
      const found = sayIn(one)
      return Boolean(found) && found.line === say.line
    }
    if (!holds(node.alternate, here)) return
    const heldWrite = one =>
      writeTo(one, say.ref) &&
      one.right &&
      one.right.type === 'ObjectExpression' &&
      (one.right.properties || []).some(
        property => property.key && property.key.name === HELD
      )
    if (!holds(node.consequent, heldWrite)) return
    guard = { line: node.loc.start.line, by: test }
  })
  return guard
}

/** A clearing of the sentence ref: the test both parts below are built on. */
const clearsRef = ref => one =>
  writeTo(one, ref) && one.right && one.right.type === 'NullLiteral'

/** Is a held sentence kept — a clearing of the ref under a test that reads it? */
function keptIn(ast, ref) {
  let kept = null
  walk(ast, node => {
    if (node.type !== 'IfStatement') return
    if (!holds(node.test, one => member(one) && nameOf(one.property) === HELD)) return
    const cleared = clearsRef(ref)
    if (holds(node.consequent, cleared) || (node.alternate && holds(node.alternate, cleared))) {
      kept = { line: node.loc.start.line }
    }
  })
  return kept
}

/**
 * Is it said later — a say out of a local, in a function that clears the ref?
 *
 * The clearing in the same function is what makes it the effect that owns a
 * held sentence rather than any other reader of one: it says it and takes it
 * away in one turn, which is what stops the next read saying it again (#137).
 */
function saidLaterIn(ast, ref) {
  let later = null
  walk(ast, node => {
    if (node.type !== 'ArrowFunctionExpression' && node.type !== 'FunctionExpression') return
    const fromLocal = one => {
      const say = sayIn(one)
      return Boolean(say) && nameOf(say.from) !== null
    }
    if (!holds(node.body, fromLocal)) return
    if (!holds(node.body, clearsRef(ref))) return
    later = { line: node.loc.start.line }
  })
  return later
}

/** Runs of adjacent comments, merged: a `//` paragraph is one comment per line. */
function paragraphs(comments, code) {
  const runs = []
  for (const comment of [...comments].sort((a, b) => a.start - b.start)) {
    const last = runs[runs.length - 1]
    if (last && code.slice(last.end, comment.start).trim() === '') {
      last.end = comment.end
      last.value += '\n' + comment.value
      continue
    }
    runs.push({ line: comment.loc.start.line, end: comment.end, value: comment.value })
  }
  return runs
}

/** The marker this file carries, if it carries one. */
function markerIn(comments, code) {
  for (const block of paragraphs(comments, code)) {
    const found = MARKER.exec(block.value)
    if (!found) continue
    const reason = found[1].replace(/\s+/g, ' ').trim()
    return {
      line: block.line,
      reason,
      // A reason of its own **and** a ticket number: a number on its own is a
      // pointer and not a reason, which is the rule `forms-cleared-by-identity`
      // settled for this family of markers.
      ok: TICKET.test(reason) && reason.replace(TICKET, '').trim().length > 0,
    }
  }
  return null
}

/** A JSX element's name, where it is written as a plain identifier. */
const elementName = node =>
  node && node.type === 'JSXElement' && node.openingElement.name.type === 'JSXIdentifier'
    ? node.openingElement.name.name
    : null

/** The form dialog, and the banner it hides - #341. */
const DIALOG = 'FormDialog'
const BANNER = 'Notice'

/**
 * Does the file draw its form as a dialog and its banner only while that dialog
 * is shut? The flag is read out of `{<flag> && <FormDialog>}`, and every
 * `<Notice>` in the file has to be the right of `{!<flag> && ...}` with that
 * flag - #341. `null` where it does not.
 */
function coverIn(ast) {
  const dialogs = new Map()
  const gated = new Map()
  const banners = []
  walk(ast, node => {
    if (elementName(node) === BANNER) banners.push(node)
    if (node.type !== 'LogicalExpression' || node.operator !== '&&') return
    const flag = nameOf(node.left)
    if (flag && elementName(node.right) === DIALOG && !dialogs.has(flag)) {
      dialogs.set(flag, node.loc.start.line)
    }
    const negated =
      node.left.type === 'UnaryExpression' && node.left.operator === '!' && nameOf(node.left.argument)
    if (negated && elementName(node.right) === BANNER) gated.set(node.right.start, negated)
  })
  if (banners.length === 0) return null
  const flags = banners.map(banner => gated.get(banner.start))
  if (flags.some(flag => !flag || !dialogs.has(flag))) return null
  // One flag for every banner: two dialogs under two flags each hiding a
  // banner of its own is not one cover, and is read as none (#341's review).
  if (flags.some(flag => flag !== flags[0])) return null
  return { flag: flags[0], dialog: dialogs.get(flags[0]), banner: banners[0].loc.start.line }
}

/** Every say this script could not read the sentence's holder out of. */
function unreadableSaysIn(ast) {
  const found = []
  walk(ast, node => {
    const say = sayIn(node)
    if (!say) return
    if (refOf(say.from) || nameOf(say.from)) return
    found.push({ line: say.line })
  })
  return found
}

function examine(code) {
  const ast = parser.parse(code, {
    sourceType: 'module',
    plugins: ['jsx', 'classProperties', 'optionalChaining', 'nullishCoalescingOperator'],
    attachComment: true,
  })
  saidLocals = new Map()
  walk(ast, node => {
    if (node.type !== 'VariableDeclarator' || !nameOf(node.id)) return
    const init = node.init
    if (!member(init) || nameOf(init.property) !== SAID || !refOf(init.object)) return
    saidLocals.set(node.id.name, init.object)
  })
  const says = saysIn(ast)
  const unreadable = unreadableSaysIn(ast)
  if (says.length === 0 && unreadable.length === 0) {
    return { says: [], unreadable: [], marker: null, cover: null }
  }
  return {
    says: says.map(say => ({
      ...say,
      guard: guardOf(ast, say),
      kept: keptIn(ast, say.ref),
      later: saidLaterIn(ast, say.ref),
    })),
    unreadable,
    marker: markerIn(ast.comments || [], code),
    cover: coverIn(ast),
  }
}

/** What one say is, given what else the file holds. */
function classify(say, found) {
  // A screen that covers the banner and still holds: the two hold one claim and
  // no mutant can show either holding it (#97), which is #341's whole finding.
  // Asked before `held`, or every dialog screen that kept its hold would be
  // green as held and #341's answer would bind nobody.
  if (found.cover && say.guard) {
    return { kind: 'held-under-cover', flag: found.cover.flag, at: say.guard.line }
  }
  if (found.cover) {
    return { kind: 'covered', flag: found.cover.flag, dialog: found.cover.dialog, banner: found.cover.banner }
  }
  if (say.guard && say.kept && say.later) {
    return {
      kind: 'held',
      by: say.guard.by,
      at: say.guard.line,
      kept: say.kept.line,
      later: say.later.line,
    }
  }
  if (found.marker) return { kind: 'marked', marker: found.marker }
  const missing = []
  if (!say.guard) missing.push('no guard asking whether a form is drawn in place of the list')
  if (!say.kept) missing.push('nothing keeping a held sentence when the read lands')
  if (!say.later) missing.push('nothing saying a held sentence when the form closes')
  return { kind: 'bare', missing }
}

/** The one spelling of a path this report uses. */
const shown = file => path.relative(SRC, file).replace(/\\/g, '/')

function main() {
  const everything = filesUnder(SRC)
  const unparsed = everything.filter(
    file => CODE.has(path.extname(file)) && path.extname(file) !== PARSED
  )
  const sources = everything.filter(file => path.extname(file) === PARSED)

  const held = []
  const covered = []
  const marked = []
  const unclassified = []
  const problems = []

  for (const file of sources) {
    const where = shown(file)
    const code = fs.readFileSync(file, 'utf8')
    let found
    try {
      found = examine(code)
    } catch (error) {
      problems.push({ where, line: error.loc ? error.loc.line : 0, why: 'could not be parsed' })
      continue
    }

    for (const say of found.unreadable) {
      unclassified.push(
        where + ':' + say.line + ' says a sentence this script cannot read the holder of'
      )
    }

    for (const say of found.says) {
      const at = where + ':' + say.line
      const verdict = classify(say, found)
      if (verdict.kind === 'held') {
        held.push(
          at +
            ' (' +
            say.ref +
            ', behind ' +
            verdict.by +
            ' at ' +
            where +
            ':' +
            verdict.at +
            ', kept at :' +
            verdict.kept +
            ', said at :' +
            verdict.later +
            ')'
        )
      } else if (verdict.kind === 'covered') {
        covered.push(
          at +
            ' (' +
            say.ref +
            ', said at once: the banner at :' +
            verdict.banner +
            ' is drawn only while the dialog under `' +
            verdict.flag +
            '` at :' +
            verdict.dialog +
            ' is shut)'
        )
      } else if (verdict.kind === 'held-under-cover') {
        problems.push({
          where,
          line: verdict.at,
          why:
            'holds a sentence behind a form dialog that already hides the banner ' +
            '(`{!' +
            verdict.flag +
            ' && <Notice/>}`): the hold and the condition on the banner hold one claim ' +
            'and no mutant can show either holding it (#97). The owner answered ' +
            'that on 29 November 2569 (#341, ข): take the hold out - say it when ' +
            'the read lands, clear the ref in the `finally`, and drop the effect ' +
            'that says it when the form closes',
        })
      } else if (verdict.kind === 'marked' && verdict.marker.ok) {
        marked.push(at + ' — ' + verdict.marker.reason)
      } else if (verdict.kind === 'marked') {
        problems.push({
          where,
          line: verdict.marker.line,
          why: 'marker needs a reason of its own and a ticket number',
        })
      } else {
        problems.push({
          where,
          line: say.line,
          why:
            'says a sentence a read was handed with ' +
            verdict.missing.join(', and ') +
            '. The owner answered that on 29 ตุลาคม 2569 (#246): a form on these ' +
            'screens is drawn in place of the list, so a read that lands while ' +
            'one is open has drawn nothing the sentence is about and the person ' +
            'reads it when the form closes. Either hold it — `' +
            say.ref +
            '.current = { ...' +
            say.ref +
            '.current, held: true }` behind a ref that says a form is drawn, ' +
            'kept by the `finally` and said by an effect when the form closes — ' +
            'or write `// held-sentence: <why this screen needs no deferral> ' +
            '(#NNN)` in this file. A screen whose form is a `FormDialog` needs ' +
            'neither: draw every `<Notice>` under `{!<flag> && ...}` with the ' +
            "flag the dialog is drawn under, and say it at once (#341)",
        })
      }
    }
  }

  for (const file of unparsed)
    problems.push({
      where: shown(file),
      line: 0,
      why: 'is code this script is not set up to parse, so it was not read',
    })

  // What it did not look at, by name rather than as a number (#123, #126).
  const ignored = everything.filter(file => !CODE.has(path.extname(file)))
  const extensions = [...new Set(ignored.map(file => path.extname(file) || '(none)'))].sort()
  console.log(
    'files read ' +
      sources.length +
      ' (' +
      PARSED +
      ') · code files not read ' +
      unparsed.length +
      ' · not code ' +
      ignored.length +
      (extensions.length ? ' (' + extensions.join(' ') + ')' : '')
  )
  console.log(
    'sentences handed to a read: held ' +
      held.length +
      ' · covered ' +
      covered.length +
      ' · marked ' +
      marked.length +
      ' · unclassified ' +
      unclassified.length +
      ' · problems ' +
      problems.length
  )
  if (process.argv.includes('--held')) for (const entry of held) console.log('  ' + entry)
  if (process.argv.includes('--covered')) for (const entry of covered) console.log('  ' + entry)
  if (process.argv.includes('--marked')) for (const entry of marked) console.log('  ' + entry)
  for (const entry of unclassified) console.log('  ' + entry)
  for (const problem of problems)
    console.log('  ' + problem.where + ':' + problem.line + ' ' + problem.why)

  process.exitCode = problems.length ? 1 : 0
}

if (require.main === module) main()

module.exports = { examine, classify }
