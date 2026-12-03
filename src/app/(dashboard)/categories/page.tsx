import { Suspense } from "react";
import { CategoryList } from "@/components/categories/category-list";
import { Skeleton } from "@/components/ui/skeleton";
import { getUserCategories } from "@/lib/queries/categories";
import { requireSession } from "@/lib/session";

async function CategoriesContent() {
  const session = await requireSession();
  const categories = await getUserCategories(session.user.id);
  return <CategoryList categories={categories} />;
}

function CategoriesSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-9 w-48 rounded-lg" />
        <Skeleton className="h-9 w-32 rounded-lg" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
      </div>
    </div>
  );
}

export default function CategoriesPage() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          Categories
        </h1>
        <p className="text-xs text-muted-foreground sm:text-sm">
          Create custom income and expense categories with icons and color tags.
        </p>
      </div>
      <Suspense fallback={<CategoriesSkeleton />}>
        <CategoriesContent />
      </Suspense>
    </div>
  );
}
