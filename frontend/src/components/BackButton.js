import { HiOutlineArrowLeft } from 'react-icons/hi2'
import { useNavigate } from 'react-router-dom'

/**
 * How a back button looks - `docs/ui-consistency.md` rule 9, the owner's
 * answer of 27 November 2569 (#317).
 *
 * A grey-outlined button with an arrow in front, which is what the sections
 * panel's *กลับไปหน้ารายการ* already drew. The words stay each caller's own,
 * because each one names where it goes, and the arrow is `aria-hidden`, so the
 * accessible name is still those words.
 *
 * It is a class and an arrow rather than a component, so a back that is a
 * `<Link>` stays a link and one that is a `<button>` stays a button: the owner
 * changed how they look, not what they are.
 */
export const BACK_BUTTON =
  'inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100'

export function BackArrow() {
  return <HiOutlineArrowLeft aria-hidden="true" className="h-4 w-4" />
}

/**
 * The way back from a class that is not this account's - #356, the owner's
 * answers of 3 and 4 December 2569 (#338 ข้อ 4, ก, and the class screens' ก).
 *
 * `TeacherSection` draws this button under the server's sentence when the
 * class in the address is not one the person teaches. The thirteen screens
 * under that class whose only id is `:sectionId` meet the same refusal and
 * now draw the same button, to the same place: the classes taught, because
 * the class's own page would refuse in the same words.
 *
 * It is a button rather than a link because `TeacherSection`'s is, and the
 * person should meet one thing; how it looks is rule 9's. Each screen
 * decides *when* it is drawn - after a read that left nothing drawn - so the
 * mutants that remove it are at the screens, one each, and this is their
 * premise (#104).
 */
export function BackToTeaching() {
  const navigate = useNavigate()
  return (
    <button
      type="button"
      onClick={() => navigate('/teacher/teacherDashboard')}
      className={BACK_BUTTON}
    >
      <BackArrow />
      กลับไปที่รายวิชาที่สอน
    </button>
  )
}
