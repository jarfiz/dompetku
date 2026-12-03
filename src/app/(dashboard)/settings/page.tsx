import { headers } from "next/headers";
import { Suspense } from "react";
import { DangerZoneCard } from "@/components/settings/danger-zone-card";
import { PasswordForm } from "@/components/settings/password-form";
import { ProfileForm } from "@/components/settings/profile-form";
import {
  type SessionItem,
  SessionsCard,
} from "@/components/settings/sessions-card";
import { Skeleton } from "@/components/ui/skeleton";
import { auth } from "@/lib/auth";
import { requireSession } from "@/lib/session";

async function SettingsContent() {
  const session = await requireSession();

  let sessions: SessionItem[] = [];
  try {
    const rawSessions = await auth.api.listSessions({
      headers: await headers(),
    });
    sessions = rawSessions.map((s) => ({
      id: s.id,
      token: s.token,
      userAgent: s.userAgent ?? null,
      ipAddress: s.ipAddress ?? null,
      createdAt: new Date(s.createdAt).toISOString(),
      expiresAt: new Date(s.expiresAt).toISOString(),
    }));
  } catch {
    sessions = [];
  }

  return (
    <div className="space-y-6">
      <ProfileForm
        user={{
          name: session.user.name,
          email: session.user.email,
          createdAt: new Date(session.user.createdAt).toISOString(),
        }}
      />
      <PasswordForm />
      <SessionsCard
        sessions={sessions}
        currentSessionToken={session.session.token}
      />
      <DangerZoneCard />
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-52 w-full rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
      <Skeleton className="h-44 w-full rounded-xl" />
      <Skeleton className="h-44 w-full rounded-xl" />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          Account Settings
        </h1>
        <p className="text-xs text-muted-foreground sm:text-sm">
          Manage your profile details, password, active devices, and account
          backup.
        </p>
      </div>
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsContent />
      </Suspense>
    </div>
  );
}
