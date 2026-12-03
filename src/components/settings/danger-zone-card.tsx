"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ExportExcelButton } from "@/components/export/export-excel-button";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { authClient } from "@/lib/auth-client";
import {
  type DeleteAccountInput,
  deleteAccountSchema,
} from "@/lib/validations/settings";

export function DangerZoneCard() {
  const router = useRouter();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DeleteAccountInput>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: {
      password: "",
    },
  });

  const handleOpenChange = (open: boolean) => {
    setDeleteOpen(open);
    if (!open) {
      reset({ password: "" });
    }
  };

  const onConfirmDelete = async (values: DeleteAccountInput) => {
    const { error } = await authClient.deleteUser({
      password: values.password,
    });

    if (error) {
      toast.error(error.message || "Could not delete account.");
      return;
    }

    toast.success("Your account has been permanently deleted.");
    setDeleteOpen(false);
    router.push("/login");
    router.refresh();
  };

  return (
    <>
      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Data Backup &amp; Account
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Download a full spreadsheet backup or permanently close your account.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">Export All Data</p>
              <p className="text-xs text-muted-foreground">
                Download Summary, Transactions, Wallets, and Categories in one
                Excel workbook.
              </p>
            </div>
            <ExportExcelButton
              variant="single"
              scope="all"
              label="Download Backup (.xlsx)"
              size="default"
            />
          </div>

          <Separator />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-destructive">
                Delete Account
              </p>
              <p className="text-xs text-muted-foreground">
                Permanently remove your user profile, wallets, categories, and
                all transaction history. This cannot be undone.
              </p>
            </div>
            <Button
              type="button"
              variant="destructive"
              className="w-full gap-2 sm:w-auto"
              onClick={() => handleOpenChange(true)}
            >
              <Trash2 className="size-4" />
              Delete Account
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={deleteOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="size-5" />
              Delete your account?
            </DialogTitle>
            <DialogDescription>
              This action permanently deletes your profile, wallets, categories,
              and transactions. Enter your password to confirm.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onConfirmDelete)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="delete-account-password">Current Password</Label>
              <Input
                id="delete-account-password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                aria-invalid={Boolean(errors.password)}
                {...register("password")}
              />
              {errors.password && (
                <p className="text-xs text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={isSubmitting}
              >
                {isSubmitting && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Permanently Delete
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
