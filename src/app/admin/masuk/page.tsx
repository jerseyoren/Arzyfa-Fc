import type { Metadata } from "next";
import { Crest } from "@/components/layout/logo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

export default function AdminLoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-night px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3 text-paper">
          <Crest size={48} />
          <div>
            <p className="font-display text-3xl uppercase leading-none">Arzyfa FC</p>
            <p className="mt-1 text-xs font-bold uppercase tracking-[0.2em] text-mute-dark">Panel admin</p>
          </div>
        </div>
        <div className="rounded-2xl bg-paper p-6 sm:p-8">
          <h1 className="font-display text-3xl uppercase">Masuk</h1>
          <p className="mt-1 text-sm text-mute">Khusus admin dan pengurus Arzyfa FC.</p>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
