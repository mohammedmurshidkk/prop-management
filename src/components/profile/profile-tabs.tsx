"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { createClient } from "@/lib/supabase/client";
import { initials } from "@/lib/format";
import {
  changePasswordSchema,
  profileSchema,
  type ChangePasswordValues,
  type ProfileValues,
} from "@/lib/validations/auth";
import { toast } from "sonner";
import type { Profile } from "@/lib/types/database";

export function ProfileTabs({ profile }: { profile: Profile }) {
  const t = useTranslations("profile");
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultTab = searchParams.get("tab") === "password" ? "password" : "profile";

  return (
    <Tabs
      defaultValue={defaultTab}
      onValueChange={(value) => router.replace(`/profile${value === "password" ? "?tab=password" : ""}`)}
      className="max-w-xl"
    >
      <TabsList>
        <TabsTrigger value="profile">{t("tabDetails")}</TabsTrigger>
        <TabsTrigger value="password">{t("tabPassword")}</TabsTrigger>
      </TabsList>
      <TabsContent value="profile" className="mt-6">
        <ProfileForm profile={profile} />
      </TabsContent>
      <TabsContent value="password" className="mt-6">
        <ChangePasswordForm />
      </TabsContent>
    </Tabs>
  );
}

function ProfileForm({ profile }: { profile: Profile }) {
  const t = useTranslations("profile");
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { full_name: profile.full_name, phone: profile.phone ?? "" },
  });

  async function onSubmit(values: ProfileValues) {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: values.full_name, phone: values.phone || null } as never)
      .eq("id", profile.id);
    setLoading(false);

    if (error) {
      toast.error(t("updateErrorTitle"), { description: error.message });
      return;
    }
    toast.success(t("updateSuccess"));
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Avatar className="size-16">
          <AvatarFallback className="bg-primary text-lg text-primary-foreground">
            {initials(profile.full_name)}
          </AvatarFallback>
        </Avatar>
        <div className="text-sm text-muted-foreground">{t("photoUploadComingSoon")}</div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="full_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("fullName")}</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("phone")}</FormLabel>
                <FormControl>
                  <Input placeholder="+971 5X XXX XXXX" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={loading}>
            {loading && <Loader2 className="size-4 animate-spin" />}
            {t("saveChanges")}
          </Button>
        </form>
      </Form>
    </div>
  );
}

function ChangePasswordForm() {
  const t = useTranslations("profile");
  const [loading, setLoading] = React.useState(false);

  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  async function onSubmit(values: ChangePasswordValues) {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: values.password });
    setLoading(false);

    if (error) {
      toast.error(t("passwordUpdateErrorTitle"), { description: error.message });
      return;
    }
    toast.success(t("passwordUpdateSuccess"));
    form.reset();
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("newPassword")}</FormLabel>
              <FormControl>
                <Input type="password" autoComplete="new-password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("confirmNewPassword")}</FormLabel>
              <FormControl>
                <Input type="password" autoComplete="new-password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={loading}>
          {loading && <Loader2 className="size-4 animate-spin" />}
          {t("updatePassword")}
        </Button>
      </form>
    </Form>
  );
}
