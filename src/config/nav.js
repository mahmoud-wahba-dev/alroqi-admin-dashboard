import {
  LayoutDashboard,
  Wrench,
  Building2,
  Building,
  Home,
  Users,
  HelpCircle,
  Settings,
  Tag,
  HardHat,
} from "lucide-react";

// The sidebar menu, in groups. `badge` names a count in the dashboard stats'
// `todo` block that is shown next to the link.
export const NAV_GROUPS = [
  {
    items: [{ to: "/home", label: "الرئيسية", icon: LayoutDashboard }],
  },
  {
    label: "الصيانة",
    items: [
      { to: "/maintenance", label: "طلبات الصيانة", icon: Wrench, badge: "to_review", badgeLabel: "طلب جديد" },
      { to: "/categories", label: "فئات الصيانة", icon: Tag },
      { to: "/technicians", label: "الفنيون", icon: HardHat, badge: "needs_technician", badgeLabel: "طلب بلا فني" },
    ],
  },
  {
    label: "العقارات",
    items: [
      { to: "/projects", label: "المشاريع", icon: Building2 },
      { to: "/buildings", label: "العمارات", icon: Building },
      { to: "/units", label: "الوحدات", icon: Home },
    ],
  },
  {
    label: "الإدارة",
    items: [
      { to: "/users", label: "المستخدمون", icon: Users, badge: "claims_to_verify", badgeLabel: "ملكية بانتظار التحقق" },
      { to: "/faq", label: "الأسئلة الشائعة", icon: HelpCircle },
      { to: "/settings", label: "الإعدادات", icon: Settings },
    ],
  },
];

const NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items);

const sectionOf = (pathname) => NAV_ITEMS.find((i) => pathname === i.to || pathname.startsWith(`${i.to}/`));

/** The page title for the top bar. Nested pages take their section's name. */
export function pageTitle(pathname) {
  if (/^\/maintenance\/[^/]+/.test(pathname)) return "تفاصيل الطلب";
  return sectionOf(pathname)?.label ?? "لوحة التحكم";
}

/** The section's sidebar icon, so a page header always matches its menu link. */
export const sectionIcon = (pathname) => sectionOf(pathname)?.icon ?? null;
