import { Wallet } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-background via-background to-accent/30 px-4 py-10">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <Wallet className="size-5" />
        </div>
        <div>
          <p className="text-lg font-semibold tracking-tight leading-none">
            DompetKu
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Personal Money Management
          </p>
        </div>
      </div>
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
