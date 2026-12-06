import AppNav from "@/components/AppNav";
import UsersClient from "@/components/UsersClient";
import { requirePageSession } from "@/lib/auth/pageSession";
import { canManageUsers } from "@/lib/auth/permissions";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const session = await requirePageSession({ allow: canManageUsers });

  return (
    <main className="flex min-h-screen flex-col bg-surface">
      <AppNav userName={session.name} role={session.role} />
      <UsersClient currentUserId={session.user_id} currentRole={session.role} />
    </main>
  );
}