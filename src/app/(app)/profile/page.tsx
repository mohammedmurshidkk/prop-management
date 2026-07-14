import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { ProfileTabs } from "@/components/profile/profile-tabs";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types/database";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile) redirect("/login");

  return (
    <div className="space-y-6">
      <PageHeader title="Profile" description="Manage your account details and password." />
      <Suspense>
        <ProfileTabs profile={profile as Profile} />
      </Suspense>
    </div>
  );
}
