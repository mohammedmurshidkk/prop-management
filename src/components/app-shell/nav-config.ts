import {
  Building2,
  LayoutDashboard,
  LayoutGrid,
  MessageSquareWarning,
  Sparkles,
  UserRound,
  Users,
  Wrench,
} from "lucide-react";
import type { UserRole } from "@/lib/types/database";

export interface NavItem {
  href: string;
  labelKey: string;
  icon: typeof LayoutDashboard;
  roles?: UserRole[];
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", labelKey: "dashboard", icon: LayoutDashboard },
  { href: "/property-holders", labelKey: "propertyHolders", icon: Users, roles: ["super_admin"] },
  { href: "/properties", labelKey: "properties", icon: Building2 },
  { href: "/units", labelKey: "units", icon: LayoutGrid },
  { href: "/caretakers", labelKey: "caretakers", icon: Wrench },
  { href: "/tenants", labelKey: "tenants", icon: UserRound },
  { href: "/complaints", labelKey: "complaints", icon: MessageSquareWarning },
  { href: "/roadmap", labelKey: "roadmap", icon: Sparkles },
];
