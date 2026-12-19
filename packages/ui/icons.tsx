import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Alert02Icon, Analytics01Icon, ArrowDown01Icon, ArrowLeft02Icon, ArrowRight02Icon, ArrowTurnBackwardIcon, ArrowUpRight01Icon, AudioWave01Icon,
  BookOpen01Icon, BubbleChatIcon, Calendar03Icon, Call02Icon, Camera01Icon, Cancel01Icon, ChartLineData01Icon, Clock01Icon, Coins01Icon,
  DashboardCircleIcon, FridgeIcon, HeadsetIcon, Home01Icon, InformationCircleIcon, Invoice01Icon, Location01Icon, MapsIcon, Message01Icon,
  Mic01Icon, Navigation03Icon, NeuralNetworkIcon, PencilEdit01Icon, Robot01Icon, Route01Icon, Search01Icon, SmartPhone01Icon, SnowIcon,
  Task01Icon, ThermometerIcon, Tick02Icon, Upload01Icon, UserIcon, UserMultipleIcon, Video01Icon, VideoOffIcon, WhatsappIcon, WorkHistoryIcon,
  Wrench01Icon,
  Brain02Icon, Door01Icon, DropletIcon, File01Icon, FilterHorizontalIcon, FireIcon, FlashIcon, HelpCircleIcon, IceCubesIcon, InboxIcon, PlayIcon,
  Settings01Icon, Tag01Icon,
} from "@hugeicons/core-free-icons";

/**
 * Icônes Frost : Hugeicons (jeu gratuit « stroke rounded », MIT) — le rail de R2 et les pictos de R4/R6 en sont tirés.
 * UNE seule épaisseur de trait partout : 1,5 px. Les pages importent les icônes d'ici, jamais d'emoji.
 */
export const ICON_STROKE = 1.5;

export type IconProps = { size?: number; className?: string };

function make(icon: IconSvgElement, name: string) {
  function Icon({ size = 20, className }: IconProps) {
    return <HugeiconsIcon icon={icon} size={size} strokeWidth={ICON_STROKE} color="currentColor" className={className} aria-hidden />;
  }
  Icon.displayName = name;
  return Icon;
}

export const IconHome = make(Home01Icon, "IconHome");
export const IconConsole = make(Task01Icon, "IconConsole");
export const IconCockpit = make(Analytics01Icon, "IconCockpit");
export const IconLab = make(NeuralNetworkIcon, "IconLab");
export const IconField = make(Camera01Icon, "IconField");
export const IconCall = make(Call02Icon, "IconCall");
export const IconHeadset = make(HeadsetIcon, "IconHeadset");
export const IconComponents = make(DashboardCircleIcon, "IconComponents");
export const IconGuide = make(BookOpen01Icon, "IconGuide");
export const IconKelvin = make(Robot01Icon, "IconKelvin");
export const IconTrend = make(ChartLineData01Icon, "IconTrend");

export const IconClose = make(Cancel01Icon, "IconClose");
export const IconCheck = make(Tick02Icon, "IconCheck");
export const IconWave = make(AudioWave01Icon, "IconWave");
export const IconEdit = make(PencilEdit01Icon, "IconEdit");
export const IconSearch = make(Search01Icon, "IconSearch");
export const IconMic = make(Mic01Icon, "IconMic");
export const IconUpload = make(Upload01Icon, "IconUpload");
export const IconArrowLeft = make(ArrowLeft02Icon, "IconArrowLeft");
export const IconArrowRight = make(ArrowRight02Icon, "IconArrowRight");
export const IconArrowUpRight = make(ArrowUpRight01Icon, "IconArrowUpRight");
export const IconArrowDown = make(ArrowDown01Icon, "IconArrowDown");
export const IconTurn = make(ArrowTurnBackwardIcon, "IconTurn");

export const IconJob = make(Wrench01Icon, "IconJob");
export const IconEquipment = make(FridgeIcon, "IconEquipment");
export const IconHistory = make(WorkHistoryIcon, "IconHistory");
export const IconClock = make(Clock01Icon, "IconClock");
export const IconCalendar = make(Calendar03Icon, "IconCalendar");
export const IconPin = make(Location01Icon, "IconPin");
export const IconMap = make(MapsIcon, "IconMap");
export const IconRoute = make(Route01Icon, "IconRoute");
export const IconNavigation = make(Navigation03Icon, "IconNavigation");
export const IconThermometer = make(ThermometerIcon, "IconThermometer");
export const IconSnow = make(SnowIcon, "IconSnow");
export const IconVideo = make(Video01Icon, "IconVideo");
export const IconVideoOff = make(VideoOffIcon, "IconVideoOff");
export const IconPhone = make(SmartPhone01Icon, "IconPhone");
export const IconMessage = make(Message01Icon, "IconMessage");
export const IconChat = make(BubbleChatIcon, "IconChat");
export const IconWhatsapp = make(WhatsappIcon, "IconWhatsapp");
export const IconUser = make(UserIcon, "IconUser");
export const IconTeam = make(UserMultipleIcon, "IconTeam");
export const IconMoney = make(Coins01Icon, "IconMoney");
export const IconInvoice = make(Invoice01Icon, "IconInvoice");
export const IconAlert = make(Alert02Icon, "IconAlert");
export const IconInfo = make(InformationCircleIcon, "IconInfo");

// Rail et écrans (concepts du 19 déc.)
export const IconBrain = make(Brain02Icon, "IconBrain");
export const IconInbox = make(InboxIcon, "IconInbox");
export const IconFilter = make(FilterHorizontalIcon, "IconFilter");
export const IconPlay = make(PlayIcon, "IconPlay");
export const IconFile = make(File01Icon, "IconFile");
export const IconTag = make(Tag01Icon, "IconTag");
export const IconSettings = make(Settings01Icon, "IconSettings");

// Types de panne : une icône au trait par famille, jamais d'emoji. Voir `FaultIcon` (pastille ronde teintée).
export const IconFaultCooling = make(SnowIcon, "IconFaultCooling");
export const IconFaultIce = make(IceCubesIcon, "IconFaultIce");
export const IconFaultLeak = make(DropletIcon, "IconFaultLeak");
export const IconFaultElectrical = make(FlashIcon, "IconFaultElectrical");
export const IconFaultHeating = make(FireIcon, "IconFaultHeating");
export const IconFaultDoor = make(Door01Icon, "IconFaultDoor");
export const IconFaultMechanical = make(Wrench01Icon, "IconFaultMechanical");
export const IconFaultOther = make(HelpCircleIcon, "IconFaultOther");
