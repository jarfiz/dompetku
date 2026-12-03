"use client";

import { Loader2, LogOut, Monitor, ShieldCheck, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import { formatDateTime } from "@/lib/format";

export interface SessionItem {
  id: string;
  token: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  expiresAt: string;
}

interface SessionsCardProps {
  sessions: SessionItem[];
  currentSessionToken: string;
}

function parseDeviceLabel(userAgent: string | null): {
  label: string;
  isMobile: boolean;
} {
  if (!userAgent) {
    return { label: "Unknown device", isMobile: false };
  }

  const ua = userAgent.toLowerCase();
  const isMobile = /iphone|ipad|android|mobile/.test(ua);

  let browser = "Browser";
  if (ua.includes("edg/")) browser = "Edge";
  else if (ua.includes("chrome/") && !ua.includes("edg/")) browser = "Chrome";
  else if (ua.includes("firefox/")) browser = "Firefox";
  else if (ua.includes("safari/") && !ua.includes("chrome/")) browser = "Safari";

  let os = "Unknown OS";
  if (ua.includes("windows")) os = "Windows";
  else if (ua.includes("iphone")) os = "iPhone";
  else if (ua.includes("ipad")) os = "iPad";
  else if (ua.includes("android")) os = "Android";
  else if (ua.includes("mac os")) os = "macOS";
  else if (ua.includes("linux")) os = "Linux";

  return { label: `${browser} on ${os}`, isMobile };
}

export function SessionsCard({
  sessions,
  currentSessionToken,
}: SessionsCardProps) {
  const router = useRouter();
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revokingAll, setRevokingAll] = useState(false);

  const otherSessionsCount = sessions.filter(
    (s) => s.token !== currentSessionToken
  ).length;

  const handleRevokeSession = async (session: SessionItem) => {
    setRevokingId(session.id);
    const { error } = await authClient.revokeSession({
      token: session.token,
    });
    setRevokingId(null);

    if (error) {
      toast.error(error.message || "Failed to revoke session.");
      return;
    }

    toast.success("Device signed out.");
    router.refresh();
  };

  const handleRevokeOtherSessions = async () => {
    setRevokingAll(true);
    const { error } = await authClient.revokeOtherSessions();
    setRevokingAll(false);

    if (error) {
      toast.error(error.message || "Failed to sign out other devices.");
      return;
    }

    toast.success("Signed out of all other devices.");
    router.refresh();
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <ShieldCheck className="size-4 text-primary" />
            Active Sessions
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Devices currently signed in to your DompetKu account.
          </CardDescription>
        </div>

        {otherSessionsCount > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={revokingAll}
            onClick={handleRevokeOtherSessions}
            className="gap-1.5 self-start sm:self-auto"
          >
            {revokingAll ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <LogOut className="size-3.5" />
            )}
            Sign out other devices
          </Button>
        )}
      </CardHeader>

      <CardContent>
        {sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Only your current session is active.
          </p>
        ) : (
          <div className="divide-y divide-border rounded-lg border border-border">
            {sessions.map((item) => {
              const isCurrent = item.token === currentSessionToken;
              const device = parseDeviceLabel(item.userAgent);
              const Icon = device.isMobile ? Smartphone : Monitor;

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium">
                          {device.label}
                        </span>
                        {isCurrent && (
                          <Badge
                            variant="outline"
                            className="border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0 text-[10px] text-emerald-700 dark:text-emerald-400"
                          >
                            Current device
                          </Badge>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {item.ipAddress || "IP unavailable"} • Signed in{" "}
                        {formatDateTime(item.createdAt)}
                      </p>
                    </div>
                  </div>

                  {!isCurrent && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={revokingId === item.id || revokingAll}
                      onClick={() => handleRevokeSession(item)}
                      className="self-start text-muted-foreground hover:text-destructive sm:self-auto"
                    >
                      {revokingId === item.id ? (
                        <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                      ) : (
                        <LogOut className="mr-1.5 size-3.5" />
                      )}
                      Sign out
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
