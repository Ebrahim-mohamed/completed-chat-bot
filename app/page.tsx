import ChatClient from "@/components/ChatClient";
import { requirePageSession } from "@/lib/auth/pageSession";

export default async function Home() {
  const session = await requirePageSession();

  return (
    <ChatClient
      user={{
        name: session.name,
        role: session.role,
        user_id: session.user_id,
      }}
    />
  );
}