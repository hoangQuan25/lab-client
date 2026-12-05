import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { RegisterForm } from "@/features/auth/register-form";

export const metadata: Metadata = {
  title: "Đăng ký",
};

export default function RegisterPage() {
  return (
    <AppShell>
      <div className="flex flex-1 items-center justify-center py-8">
        <RegisterForm />
      </div>
    </AppShell>
  );
}
