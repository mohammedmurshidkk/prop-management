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
  label: string;
  icon: typeof LayoutDashboard;
  roles?: UserRole[];
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/property-holders", label: "Property Holders", icon: Users, roles: ["super_admin"] },
  { href: "/properties", label: "Properties", icon: Building2 },
  { href: "/units", label: "Units", icon: LayoutGrid },
  { href: "/caretakers", label: "Caretakers", icon: Wrench },
  { href: "/tenants", label: "Tenants", icon: UserRound },
  { href: "/complaints", label: "Complaints", icon: MessageSquareWarning },
  { href: "/roadmap", label: "AI Roadmap", icon: Sparkles },
];
