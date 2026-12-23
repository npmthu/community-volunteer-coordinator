export type PageKey =
  | 'landing'
  | 'login'
  | 'events'
  | 'eventDetail'
  | 'schedules'
  | 'attendance'
  | 'volunteerHome'
  | 'volunteerShifts'
  | 'coordinatorHome'
  | 'communication';

export interface PageUiClasses {
  header?: string;
  banner?: string;
  h1?: string;
  button?: string;
  backToHome?: string;
  explore?: string;
  popup?: string;
  dataCard?: string;
}

export const HEADER_UI = {
  bar: 'sticky top-0 z-50 w-full border-b border-[#4F6D3A] bg-white !p-1.5 text-[#3D552C] shadow-sm coordi-header',
  barInverted:
    'sticky top-0 z-50 w-full border-b border-white/25 bg-[#3D552C] !p-1.5 text-white shadow-sm coordi-header',
  nav: 'flex w-full items-center justify-between gap-6 !p-1.5 pr-6 sm:pr-10',
  brandGroup: 'flex shrink-0 items-center pl-[2cm]',
  brandLink: 'flex items-center gap-2.5',
  logo: '!h-14 !w-14 shrink-0 object-contain coordi-logo',
  brand:
    'inline-block font-bold leading-none tracking-tight bg-gradient-to-r from-[#3D552C] to-[#86BB61] bg-clip-text text-transparent coordi-brand',
  brandInverted: 'inline-block font-bold leading-none tracking-tight text-white coordi-brand',
  navList: 'hidden min-w-0 flex-1 items-center justify-evenly lg:flex',
  navItem:
    'whitespace-nowrap px-2 pb-1 text-[18px] text-[#3D552C] border-b border-transparent transition-colors hover:border-[#3D552C]',
  navItemActive: 'border-[#3D552C] font-semibold',
  navItemInverted:
    'whitespace-nowrap px-2 pb-1 text-[18px] text-white border-b border-transparent transition-colors hover:border-white',
  actionGroup: 'flex shrink-0 items-center gap-2 text-[#3D552C]',
  iconButton:
    'inline-flex h-9 w-9 items-center justify-center rounded-full border-b border-transparent text-[#3D552C] transition-colors hover:border-[#3D552C] hover:bg-[#E2E8E4]/50',
  greeting:
    'hidden whitespace-nowrap italic leading-none text-[#3D552C] md:inline coordi-greeting',
  greetingInverted:
    'hidden whitespace-nowrap italic leading-none text-white/90 md:inline coordi-greeting',
  accountPopup:
    'absolute right-0 z-50 mt-2 w-60 rounded-2xl bg-white p-2 text-slate-800 shadow-xl',
  roleBadge: 'bg-[#E2E8E4] text-[#3D552C]',
} as const;

export const PAGE_UI_SCHEMA: Record<PageKey, PageUiClasses> = {
  landing: { header: HEADER_UI.bar },
  login: { header: HEADER_UI.bar },
  events: { header: HEADER_UI.bar },
  eventDetail: { header: HEADER_UI.bar },
  schedules: { header: HEADER_UI.bar, popup: HEADER_UI.accountPopup },
  attendance: { header: HEADER_UI.bar, popup: HEADER_UI.accountPopup },
  volunteerHome: { header: HEADER_UI.bar, popup: HEADER_UI.accountPopup },
  volunteerShifts: { header: HEADER_UI.bar, popup: HEADER_UI.accountPopup },
  coordinatorHome: { header: HEADER_UI.bar, popup: HEADER_UI.accountPopup },
  communication: { header: HEADER_UI.bar, popup: HEADER_UI.accountPopup },
};


export const HEADER_RULES = {
  unauthenticatedFallback: 'PublicHeader',
  coordinatorRole: 'COORDINATOR',
  volunteerFallback: 'VolunteerHeader',
  defaultSigningOut: false,
} as const;

export function getPageUi(page: PageKey): PageUiClasses {
  return PAGE_UI_SCHEMA[page];
}
