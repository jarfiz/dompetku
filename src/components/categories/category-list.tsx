"use client";

import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { deleteCategory } from "@/actions/categories";
import { CategoryDialog } from "@/components/categories/category-dialog";
import { ExportExcelButton } from "@/components/export/export-excel-button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Category, CategoryType } from "@/db/schema";

export function CategoryList({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<CategoryType>("EXPENSE");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === "EXPENSE"),
    [categories]
  );
  const incomeCategories = useMemo(
    () => categories.filter((c) => c.type === "INCOME"),
    [categories]
  );

  const handleCreate = (type: CategoryType = activeTab) => {
    setEditingCategory(null);
    setActiveTab(type);
    setDialogOpen(true);
  };

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingCategory) return;
    setIsDeleting(true);
    const result = await deleteCategory(deletingCategory.id);
    setIsDeleting(false);

    if (!result.success) {
      toast.error(result.error);
      setDeletingCategory(null);
      return;
    }

    toast.success(`Deleted "${deletingCategory.name}".`);
    setDeletingCategory(null);
    router.refresh();
  };

  const renderCategoryGrid = (items: Category[], type: CategoryType) => {
    if (items.length === 0) {
      return (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted">
              <Tags className="size-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold">
              No {type === "INCOME" ? "income" : "expense"} categories yet
            </h3>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {type === "INCOME"
                ? "Create categories like Salary, Bonus, or Freelance to organize incoming funds."
                : "Create categories like Food, Transport, or Bills to track where your money goes."}
            </p>
            <Button onClick={() => handleCreate(type)} className="mt-4 gap-2">
              <Plus className="size-4" />
              Add {type === "INCOME" ? "Income" : "Expense"} Category
            </Button>
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((cat) => (
          <Card
            key={cat.id}
            className="transition-shadow hover:shadow-sm"
          >
            <CardContent className="flex items-center justify-between gap-3 p-4">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="flex size-10 shrink-0 items-center justify-center rounded-lg border text-lg"
                  style={{
                    backgroundColor: `${cat.color}18`,
                    borderColor: `${cat.color}40`,
                  }}
                >
                  {cat.icon}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{cat.name}</p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <span
                      className="inline-block size-2 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-xs text-muted-foreground">
                      {cat.type === "INCOME" ? "Income" : "Expense"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Edit ${cat.name}`}
                  onClick={() => handleEdit(cat)}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete ${cat.name}`}
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() => setDeletingCategory(cat)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as CategoryType)}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="EXPENSE" className="flex-1 gap-2 sm:flex-none">
              Expense
              <Badge variant="secondary" className="px-1.5 py-0 text-[11px]">
                {expenseCategories.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="INCOME" className="flex-1 gap-2 sm:flex-none">
              Income
              <Badge variant="secondary" className="px-1.5 py-0 text-[11px]">
                {incomeCategories.length}
              </Badge>
            </TabsTrigger>
          </TabsList>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <ExportExcelButton
              variant="single"
              scope="categories"
              label="Export .xlsx"
              size="default"
            />
            <Button onClick={() => handleCreate(activeTab)} className="gap-2">
              <Plus className="size-4" />
              Add Category
            </Button>
          </div>
        </div>

        <TabsContent value="EXPENSE" className="mt-4">
          {renderCategoryGrid(expenseCategories, "EXPENSE")}
        </TabsContent>
        <TabsContent value="INCOME" className="mt-4">
          {renderCategoryGrid(incomeCategories, "INCOME")}
        </TabsContent>
      </Tabs>

      <CategoryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        category={editingCategory}
        defaultType={activeTab}
      />

      <AlertDialog
        open={Boolean(deletingCategory)}
        onOpenChange={(open) => {
          if (!open) setDeletingCategory(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete category?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-medium text-foreground">
                {deletingCategory?.icon} {deletingCategory?.name}
              </span>
              ? Existing transactions in this category will remain, with their
              category cleared.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
