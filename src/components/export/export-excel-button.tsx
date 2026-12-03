"use client";

import {
  ChevronDown,
  Download,
  FileSpreadsheet,
  Loader2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { TransactionType } from "@/db/schema";
import {
  buildTransactionFilterParams,
  type TransactionFilters,
} from "@/lib/filters/transactions";

export type ExportScope = "all" | "transactions" | "wallets" | "categories";

interface ExportExcelButtonProps {
  variant?: "dropdown" | "single";
  scope?: ExportScope;
  transactionType?: TransactionType | "ALL";
  transactionFilters?: Partial<TransactionFilters>;
  label?: string;
  size?: "sm" | "default";
}

function extractFilename(
  contentDisposition: string | null,
  fallback: string
): string {
  if (!contentDisposition) return fallback;
  const match = /filename="([^"]+)"/i.exec(contentDisposition);
  return match?.[1] || fallback;
}

export function ExportExcelButton({
  variant = "single",
  scope = "all",
  transactionType = "ALL",
  transactionFilters,
  label = "Export Excel",
  size = "sm",
}: ExportExcelButtonProps) {
  const [downloadingScope, setDownloadingScope] = useState<ExportScope | null>(
    null
  );

  const isDownloading = downloadingScope !== null;

  const triggerDownload = async (
    targetScope: ExportScope,
    txType: TransactionType | "ALL" = "ALL"
  ) => {
    if (isDownloading) return;
    setDownloadingScope(targetScope);

    try {
      const params =
        targetScope === "transactions"
          ? buildTransactionFilterParams(
              transactionFilters ?? { type: txType },
              { page: 1 }
            )
          : new URLSearchParams();
      params.set("scope", targetScope);

      const response = await fetch(`/api/export/excel?${params.toString()}`, {
        method: "GET",
      });

      if (!response.ok) {
        let message = "Failed to export Excel file.";
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson.error) message = errJson.error;
        } catch {
          // Ignore non-JSON error bodies
        }
        toast.error(message);
        return;
      }

      const blob = await response.blob();
      const fallbackName = `dompetku-${targetScope}.xlsx`;
      const filename = extractFilename(
        response.headers.get("Content-Disposition"),
        fallbackName
      );

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      toast.success(`Downloaded ${filename}`);
    } catch {
      toast.error("Network error while exporting Excel file.");
    } finally {
      setDownloadingScope(null);
    }
  };

  if (variant === "dropdown") {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size={size}
            className="gap-1.5"
            disabled={isDownloading}
          >
            {isDownloading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="size-4 text-emerald-600 dark:text-emerald-400" />
            )}
            <span className="hidden sm:inline">Export</span>
            <ChevronDown className="size-3.5 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel>Export to Excel (.xlsx)</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => triggerDownload("all")}>
            <FileSpreadsheet className="mr-2 size-4 text-emerald-600 dark:text-emerald-400" />
            <div className="flex flex-col">
              <span className="font-medium">All Data Workbook</span>
              <span className="text-[11px] text-muted-foreground">
                Summary, Transactions, Wallets &amp; Categories
              </span>
            </div>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => triggerDownload("transactions")}>
            <Download className="mr-2 size-4 text-muted-foreground" />
            <span>Transactions Only</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => triggerDownload("wallets")}>
            <Download className="mr-2 size-4 text-muted-foreground" />
            <span>Wallets Only</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => triggerDownload("categories")}>
            <Download className="mr-2 size-4 text-muted-foreground" />
            <span>Categories Only</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      className="gap-1.5"
      disabled={isDownloading}
      onClick={() => triggerDownload(scope, transactionType)}
    >
      {isDownloading ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <FileSpreadsheet className="size-4 text-emerald-600 dark:text-emerald-400" />
      )}
      <span>{isDownloading ? "Exporting..." : label}</span>
    </Button>
  );
}
