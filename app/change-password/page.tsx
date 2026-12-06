import AppNav from "@/components/AppNav";
import ChangePasswordForm from "@/components/ChangePasswordForm";
import { requirePageSession } from "@/lib/auth/pageSession";

export const dynamic = "force-dynamic";

export default async function ChangePasswordPage() {
  const session = await requirePageSession({ allowMustChangePassword: true });

  return (
    <main className="flex min-h-screen flex-col bg-surface">
      <AppNav userName={session.name} role={session.role} />
      <ChangePasswordForm forced={session.must_change_password} />
    </main>
  );
}