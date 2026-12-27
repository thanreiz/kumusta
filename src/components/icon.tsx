// The one icon set of the app: Phosphor. Each icon has its own import, so only these reach the bundle.
import { ArrowClockwiseIcon } from "@phosphor-icons/react/dist/ssr/ArrowClockwise";
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react/dist/ssr/ArrowCounterClockwise";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { BellSlashIcon } from "@phosphor-icons/react/dist/ssr/BellSlash";
import { BriefcaseIcon } from "@phosphor-icons/react/dist/ssr/Briefcase";
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/ssr/CalendarBlank";
import { CalendarCheckIcon } from "@phosphor-icons/react/dist/ssr/CalendarCheck";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { ChatsCircleIcon } from "@phosphor-icons/react/dist/ssr/ChatsCircle";
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";
import { CheckCircleIcon } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { ChurchIcon } from "@phosphor-icons/react/dist/ssr/Church";
import { ClipboardTextIcon } from "@phosphor-icons/react/dist/ssr/ClipboardText";
import { ClockIcon } from "@phosphor-icons/react/dist/ssr/Clock";
import { CloudSlashIcon } from "@phosphor-icons/react/dist/ssr/CloudSlash";
import { CoffeeIcon } from "@phosphor-icons/react/dist/ssr/Coffee";
import { CopyIcon } from "@phosphor-icons/react/dist/ssr/Copy";
import { EnvelopeSimpleIcon } from "@phosphor-icons/react/dist/ssr/EnvelopeSimple";
import { EraserIcon } from "@phosphor-icons/react/dist/ssr/Eraser";
import { EyeIcon } from "@phosphor-icons/react/dist/ssr/Eye";
import { ForkKnifeIcon } from "@phosphor-icons/react/dist/ssr/ForkKnife";
import { HandWavingIcon } from "@phosphor-icons/react/dist/ssr/HandWaving";
import { InfoIcon } from "@phosphor-icons/react/dist/ssr/Info";
import { LightbulbIcon } from "@phosphor-icons/react/dist/ssr/Lightbulb";
import { NotebookIcon } from "@phosphor-icons/react/dist/ssr/Notebook";
import { PaperPlaneTiltIcon } from "@phosphor-icons/react/dist/ssr/PaperPlaneTilt";
import { PencilSimpleIcon } from "@phosphor-icons/react/dist/ssr/PencilSimple";
import { PhoneIcon } from "@phosphor-icons/react/dist/ssr/Phone";
import { PhoneCallIcon } from "@phosphor-icons/react/dist/ssr/PhoneCall";
import { PrinterIcon } from "@phosphor-icons/react/dist/ssr/Printer";
import { QuotesIcon } from "@phosphor-icons/react/dist/ssr/Quotes";
import { ShieldCheckIcon } from "@phosphor-icons/react/dist/ssr/ShieldCheck";
import { StarIcon } from "@phosphor-icons/react/dist/ssr/Star";
import { StethoscopeIcon } from "@phosphor-icons/react/dist/ssr/Stethoscope";
import { TrainIcon } from "@phosphor-icons/react/dist/ssr/Train";
import { TrashIcon } from "@phosphor-icons/react/dist/ssr/Trash";
import { LockSimpleIcon } from "@phosphor-icons/react/dist/ssr/LockSimple";
import { PlusIcon } from "@phosphor-icons/react/dist/ssr/Plus";
import { UserPlusIcon } from "@phosphor-icons/react/dist/ssr/UserPlus";
import { UsersThreeIcon } from "@phosphor-icons/react/dist/ssr/UsersThree";
import { WarningIcon } from "@phosphor-icons/react/dist/ssr/Warning";
import { XIcon } from "@phosphor-icons/react/dist/ssr/X";

const icons = {
  checkin: CheckCircleIcon,
  tick: CheckIcon,
  notes: NotebookIcon,
  eye: EyeIcon,
  learned: LightbulbIcon,
  phone: PhoneIcon,
  edit: PencilSimpleIcon,
  add: PlusIcon,
  lock: LockSimpleIcon,
  trash: TrashIcon,
  star: StarIcon,
  doctor: StethoscopeIcon,
  people: UsersThreeIcon,
  clipboard: ClipboardTextIcon,
  mail: EnvelopeSimpleIcon,
  copy: CopyIcon,
  print: PrinterIcon,
  close: XIcon,
  chevron: CaretRightIcon,
  offline: CloudSlashIcon,
  undo: ArrowCounterClockwiseIcon,
  retry: ArrowClockwiseIcon,
  send: PaperPlaneTiltIcon,
  talk: ChatsCircleIcon,
  quote: QuotesIcon,
  mute: BellSlashIcon,
  wave: HandWavingIcon,
  back: ArrowLeftIcon,
  next: ArrowRightIcon,
  invite: UserPlusIcon,
  clock: ClockIcon,
  info: InfoIcon,
  warning: WarningIcon,
  callback: PhoneCallIcon,
  shield: ShieldCheckIcon,
  forget: EraserIcon,
  consult: CalendarCheckIcon,
  calendar: CalendarBlankIcon,
  meal: ForkKnifeIcon,
  commute: TrainIcon,
  work: BriefcaseIcon,
  coffee: CoffeeIcon,
  church: ChurchIcon,
};
export type IconName = keyof typeof icons;
export const iconNames = Object.keys(icons) as IconName[];

/** Decorative: the words next to it, or the button's label, say what it means. `filled` is for something that is on. */
export function Icon({ name, className = "size-6", filled }: { name: IconName; className?: string; filled?: boolean }) {
  const Drawing = icons[name];
  return <Drawing aria-hidden="true" weight={filled ? "fill" : "regular"} className={`shrink-0 ${className}`} />;
}

/** The icon for a calendar event, from its title. */
export function eventIcon(title: string): IconName {
  if (/coffee/i.test(title)) return "coffee";
  if (/dinner|lunch|breakfast|party/i.test(title)) return "meal";
  if (/commute/i.test(title)) return "commute";
  if (/mass|church/i.test(title)) return "church";
  if (/get-together|friends/i.test(title)) return "people";
  if (/standup|planning|presentation|overtime|report|meeting/i.test(title)) return "work";
  return "calendar";
}
