"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import {
  getPasswordRequirements,
  validateSignUpInput,
} from "@/lib/validation/auth";

export function RegisterForm() {
  const router = useRouter();
  const { showToast } = useToast();
  const {
    status,
    authMode,
    isConfigured,
    signUp,
    confirmSignUp,
    resendConfirmationCode,
  } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmationCode, setConfirmationCode] = useState("");
  const [step, setStep] = useState<"register" | "confirm">("register");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const passwordRequirements = getPasswordRequirements(password);

  useEffect(() => {
    if (status === "authenticated") {
      router.replace("/");
    }
  }, [status, router]);

  async function handleSignUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const validationError = validateSignUpInput({
      email,
      password,
      confirmPassword,
    });
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUp({ email, password });
      if (result.userConfirmed) {
        showToast({
          type: "success",
          message: "Đăng ký thành công. Bạn có thể đăng nhập ngay.",
        });
        router.replace("/login");
        return;
      }
      setStep("confirm");
      setInfoMessage(
        "Đăng ký thành công. Vui lòng kiểm tra email để lấy mã xác nhận.",
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Đăng ký thất bại.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (!confirmationCode.trim()) {
      setErrorMessage("Vui lòng nhập mã xác nhận.");
      return;
    }

    setSubmitting(true);
    try {
      await confirmSignUp({ email, code: confirmationCode });
      showToast({
        type: "success",
        message: "Xác minh OTP thành công. Vui lòng đăng nhập để tiếp tục.",
      });
      router.replace("/login");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Xác nhận mã thất bại.";
      setErrorMessage(message);
      showToast({
        type: "error",
        message,
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendCode() {
    setErrorMessage(null);
    setInfoMessage(null);
    setSubmitting(true);
    try {
      await resendConfirmationCode({ email });
      setInfoMessage("Đã gửi lại mã xác nhận vào email của bạn.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Không thể gửi lại mã xác nhận.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 rounded-xl border border-sky-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          {step === "register" ? "Tạo tài khoản" : "Xác nhận tài khoản"}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {step === "register"
            ? "Đăng ký tài khoản Personal Life Hub bằng email và mật khẩu."
            : `Nhập mã xác nhận đã được gửi tới ${email}.`}
        </p>
      </div>

      {!isConfigured && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          Chưa cấu hình biến môi trường Amazon Cognito (
          <code>NEXT_PUBLIC_COGNITO_USER_POOL_ID</code>,{" "}
          <code>NEXT_PUBLIC_COGNITO_APP_CLIENT_ID</code>). Bạn có thể bật{" "}
          <code>NEXT_PUBLIC_AUTH_MODE=mock</code> trong <code>.env.local</code>{" "}
          để test giao diện local.
        </div>
      )}

      {authMode === "mock" && (
        <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs text-blue-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200">
          Đang chạy ở chế độ <strong>Auth Mock (Local Dev)</strong> — bước xác
          nhận OTP chấp nhận bất kỳ mã nào không rỗng.
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          {errorMessage}
        </div>
      )}

      {infoMessage && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          {infoMessage}
        </div>
      )}

      {step === "register" ? (
        <form onSubmit={handleSignUp} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="register-email"
              className="text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Email
            </label>
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50 dark:focus:border-blue-400"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="register-password"
              className="text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Mật khẩu
            </label>
            <input
              id="register-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ví dụ: MyPass@123"
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50 dark:focus:border-blue-400"
            />
            <ul
              aria-label="Yêu cầu mật khẩu"
              className="mt-1 space-y-1 rounded-md border border-sky-200/80 bg-sky-50/50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/60"
            >
              {passwordRequirements.map((req) => (
                <li
                  key={req.id}
                  className={`flex items-center gap-1.5 ${
                    req.met
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <span aria-hidden="true">{req.met ? "✓" : "•"}</span>
                  <span>{req.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="register-confirm-password"
              className="text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Xác nhận mật khẩu
            </label>
            <input
              id="register-confirm-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu"
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50 dark:focus:border-blue-400"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !isConfigured}
            className="mt-1 rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
          >
            {submitting ? "Đang tạo tài khoản..." : "Đăng ký"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleConfirm} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="register-confirm-code"
              className="text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Mã xác nhận (OTP)
            </label>
            <input
              id="register-confirm-code"
              type="text"
              inputMode="numeric"
              required
              value={confirmationCode}
              onChange={(e) => setConfirmationCode(e.target.value)}
              placeholder="123456"
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50 dark:focus:border-blue-400"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
          >
            {submitting ? "Đang xác nhận..." : "Xác nhận tài khoản"}
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={handleResendCode}
            className="self-start text-xs font-medium text-blue-600 underline underline-offset-4 hover:text-blue-700 disabled:opacity-50 dark:text-sky-400 dark:hover:text-sky-300"
          >
            Gửi lại mã xác nhận
          </button>
        </form>
      )}

      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
        Đã có tài khoản?{" "}
        <Link
          href="/login"
          className="font-medium text-blue-600 underline underline-offset-4 hover:text-blue-700 dark:text-sky-400 dark:hover:text-sky-300"
        >
          Đăng nhập
        </Link>
      </p>
    </div>
  );
}
