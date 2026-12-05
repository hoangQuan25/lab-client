import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { LoginForm } from "@/features/auth/login-form";

export const metadata: Metadata = {
  title: "Đăng nhập",
};

export default function LoginPage() {
  return (
    <AppShell>
      <div className="flex flex-1 items-center justify-center py-8">
        <LoginForm />
      </div>
    </AppShell>
  );
}
