import { UserNav } from "@/components/layout/user-nav";
import { requireSession } from "@/lib/session";

export async function UserNavServer() {
  const session = await requireSession();
  return (
    <UserNav
      user={{
        name: session.user.name,
        email: session.user.email,
      }}
    />
  );
}
