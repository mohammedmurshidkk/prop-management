import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { PageHeader } from "@/components/page-header";
import { ProfileTabs } from "@/components/profile/profile-tabs";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types/database";

export default async function ProfilePage() {
  const supabase = await createClient();
  const locale = await getLocale();
  const t = await getTranslations("profile");
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect({ href: "/login", locale });
    return;
  }

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile) {
    redirect({ href: "/login", locale });
    return;
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("description")} />
      <Suspense>
        <ProfileTabs profile={profile as unknown as Profile} />
      </Suspense>
    </div>
  );
}
