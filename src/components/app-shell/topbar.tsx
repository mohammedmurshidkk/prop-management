"use client";

import { Link, useRouter } from "@/i18n/navigation";
import { Menu, KeyRound, LogOut, UserCog } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { LanguageSwitcher } from "@/components/app-shell/language-switcher";
import { NAV_ITEMS } from "@/components/app-shell/nav-config";
import { createClient } from "@/lib/supabase/client";
import { initials } from "@/lib/format";
import type { Profile } from "@/lib/types/database";

export function AppTopbar({ profile }: { profile: Profile }) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("nav");
  const tTopbar = useTranslations("topbar");

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const items = NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(profile.role));
  const roleLabel =
    profile.role === "super_admin"
      ? tTopbar("roleSuperAdmin")
      : profile.role === "admin"
        ? tTopbar("roleAdmin")
        : tTopbar("roleCaretaker");

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b bg-background/80 px-4 backdrop-blur supports-backdrop-filter:bg-background/60 sm:px-6">
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="md:hidden">
            <Menu className="size-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side={locale === "ar" ? "right" : "left"} className="w-64 p-0">
          <nav className="flex flex-col gap-1 p-3 pt-10">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium hover:bg-accent"
              >
                <item.icon className="size-4.5" />
                {t(item.labelKey)}
              </Link>
            ))}
          </nav>
        </SheetContent>
      </Sheet>

      <div className="hidden items-center gap-2 md:flex">
        <LanguageSwitcher />
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-2 rounded-full py-1 ps-1 pe-2 hover:bg-accent">
            <Avatar className="size-8">
              <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                {initials(profile.full_name)}
              </AvatarFallback>
            </Avatar>
            <span className="hidden text-start text-sm leading-tight sm:block">
              <span className="block font-medium">{profile.full_name}</span>
              <span className="block text-xs text-muted-foreground">{roleLabel}</span>
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="font-normal">
            <div className="text-sm font-medium">{profile.full_name}</div>
            <div className="text-xs text-muted-foreground">{roleLabel}</div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/profile">
              <UserCog className="size-4" /> {tTopbar("profile")}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/profile?tab=password">
              <KeyRound className="size-4" /> {tTopbar("changePassword")}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={handleLogout}>
            <LogOut className="size-4" /> {tTopbar("logOut")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
