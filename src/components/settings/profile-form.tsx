"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save, UserCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { formatDate } from "@/lib/format";
import {
  type ProfileFormInput,
  profileFormSchema,
} from "@/lib/validations/settings";

interface ProfileFormProps {
  user: {
    name: string;
    email: string;
    createdAt: string;
  };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || "U";
}

export function ProfileForm({ user }: ProfileFormProps) {
  const router = useRouter();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormInput>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: user.name,
      email: user.email,
    },
  });

  const watchedName = useWatch({ control, name: "name" });
  const watchedEmail = useWatch({ control, name: "email" });

  const nameChanged = watchedName.trim() !== user.name.trim();
  const emailChanged =
    watchedEmail.trim().toLowerCase() !== user.email.trim().toLowerCase();
  const hasChanges = nameChanged || emailChanged;

  const onSubmit = async (values: ProfileFormInput) => {
    if (!hasChanges) return;

    if (nameChanged) {
      const { error } = await authClient.updateUser({
        name: values.name.trim(),
      });
      if (error) {
        toast.error(error.message || "Failed to update name.");
        return;
      }
    }

    if (emailChanged) {
      const { error } = await authClient.changeEmail({
        newEmail: values.email.trim(),
      });
      if (error) {
        toast.error(error.message || "Failed to update email address.");
        return;
      }
    }

    toast.success("Profile updated successfully.");
    router.refresh();
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-3.5 space-y-0">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/15 text-base font-bold text-primary">
          {getInitials(watchedName || user.name)}
        </div>
        <div className="min-w-0">
          <CardTitle className="text-base font-semibold">
            Profile Information
          </CardTitle>
          <CardDescription className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm">
            <span className="truncate">{user.email}</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <UserCheck className="size-3" />
              Member since {formatDate(user.createdAt)}
            </span>
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Full Name</Label>
              <Input
                id="profile-name"
                type="text"
                autoComplete="name"
                placeholder="Your full name"
                aria-invalid={Boolean(errors.name)}
                {...register("name")}
              />
              {errors.name && (
                <p className="text-xs text-destructive">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-email">Email Address</Label>
              <Input
                id="profile-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email)}
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={!hasChanges || isSubmitting}
              className="w-full gap-2 sm:w-auto"
            >
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Save Profile
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
