"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { createCategory, updateCategory } from "@/actions/categories";
import { Button } from "@/components/ui/button";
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
import type { Category, CategoryType } from "@/db/schema";
import {
  type CategoryFormInput,
  categoryFormSchema,
} from "@/lib/validations/category";
import { cn } from "@/lib/utils";

const EMOJI_PRESETS = [
  "🍔",
  "☕",
  "🛒",
  "🚗",
  "🏠",
  "⚡",
  "📱",
  "💊",
  "🎬",
  "✈️",
  "🎓",
  "🎁",
  "💼",
  "💰",
  "📈",
  "🏷️",
];

const COLOR_PRESETS = [
  "#10b981",
  "#3b82f6",
  "#8b5cf6",
  "#f59e0b",
  "#f43f5e",
  "#ec4899",
  "#06b6d4",
  "#64748b",
];

interface CategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: Category | null;
  defaultType?: CategoryType;
}

export function CategoryDialog({
  open,
  onOpenChange,
  category,
  defaultType = "EXPENSE",
}: CategoryDialogProps) {
  const router = useRouter();
  const isEditing = Boolean(category);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormInput>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
      type: defaultType,
      icon: "🏷️",
      color: "#10b981",
    },
  });

  const watchedName = useWatch({ control, name: "name" });
  const watchedIcon = useWatch({ control, name: "icon" });
  const watchedColor = useWatch({ control, name: "color" });
  const watchedType = useWatch({ control, name: "type" });

  useEffect(() => {
    if (open) {
      reset({
        name: category?.name ?? "",
        type: category?.type ?? defaultType,
        icon: category?.icon ?? (defaultType === "INCOME" ? "💰" : "🍔"),
        color:
          category?.color ??
          (defaultType === "INCOME" ? "#10b981" : "#f43f5e"),
      });
    }
  }, [open, category, defaultType, reset]);

  const onSubmit = async (values: CategoryFormInput) => {
    const result =
      isEditing && category
        ? await updateCategory(category.id, values)
        : await createCategory(values);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success(
      isEditing
        ? "Category updated successfully."
        : "Category created successfully."
    );
    onOpenChange(false);
    router.refresh();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Category" : "Add Category"}
          </DialogTitle>
          <DialogDescription>
            Customize your category with a label, emoji icon, and color tag.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Live Preview */}
          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3 py-2.5">
            <span className="text-xs font-medium text-muted-foreground">
              Preview
            </span>
            <span
              className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-medium"
              style={{
                borderColor: `${watchedColor}40`,
                backgroundColor: `${watchedColor}15`,
                color: watchedColor,
              }}
            >
              <span>{watchedIcon || "🏷️"}</span>
              <span>{watchedName?.trim() || "Category Name"}</span>
            </span>
          </div>

          {/* Type Toggle */}
          <div className="space-y-1.5">
            <Label>Category Type</Label>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <div className="grid grid-cols-2 gap-2">
                  {(["EXPENSE", "INCOME"] as const).map((typeOption) => {
                    const active = field.value === typeOption;
                    return (
                      <button
                        key={typeOption}
                        type="button"
                        onClick={() => field.onChange(typeOption)}
                        className={cn(
                          "rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                          active
                            ? typeOption === "INCOME"
                              ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                              : "border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-400"
                            : "border-border bg-background text-muted-foreground hover:bg-muted"
                        )}
                      >
                        {typeOption === "INCOME" ? "Income" : "Expense"}
                      </button>
                    );
                  })}
                </div>
              )}
            />
            {errors.type && (
              <p className="text-xs text-destructive">{errors.type.message}</p>
            )}
          </div>

          {/* Name */}
          <div className="space-y-1.5">
            <Label htmlFor="category-name">Name</Label>
            <Input
              id="category-name"
              placeholder={
                watchedType === "INCOME"
                  ? "e.g., Salary, Freelance"
                  : "e.g., Food & Dining, Transport"
              }
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          {/* Icon / Emoji */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="category-icon">Icon / Emoji</Label>
              <Input
                id="category-icon"
                className="h-7 w-16 text-center text-base"
                maxLength={8}
                {...register("icon")}
              />
            </div>
            <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8">
              {EMOJI_PRESETS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setValue("icon", emoji, { shouldValidate: true })}
                  className={cn(
                    "flex h-9 items-center justify-center rounded-md border text-base transition-colors hover:bg-muted",
                    watchedIcon === emoji
                      ? "border-primary bg-primary/10"
                      : "border-border"
                  )}
                >
                  {emoji}
                </button>
              ))}
            </div>
            {errors.icon && (
              <p className="text-xs text-destructive">{errors.icon.message}</p>
            )}
          </div>

          {/* Color Tag */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="category-color">Color Tag</Label>
              <div className="flex items-center gap-2">
                <input
                  id="category-color"
                  type="color"
                  value={watchedColor}
                  onChange={(e) =>
                    setValue("color", e.target.value, { shouldValidate: true })
                  }
                  className="h-7 w-9 cursor-pointer rounded border border-border bg-transparent p-0.5"
                />
                <span className="font-mono text-xs text-muted-foreground">
                  {watchedColor}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {COLOR_PRESETS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Select color ${color}`}
                  onClick={() =>
                    setValue("color", color, { shouldValidate: true })
                  }
                  className={cn(
                    "size-7 rounded-full border-2 transition-transform hover:scale-105",
                    watchedColor.toLowerCase() === color.toLowerCase()
                      ? "border-foreground ring-2 ring-primary/30"
                      : "border-transparent"
                  )}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            {errors.color && (
              <p className="text-xs text-destructive">{errors.color.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
              {isEditing ? "Save Changes" : "Create Category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
