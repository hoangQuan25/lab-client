"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { validateSignInInput } from "@/lib/validation/auth";
import { AuthError } from "@/types";

export function LoginForm() {
  const router = useRouter();
  const { showToast } = useToast();
  const {
    status,
    authMode,
    isConfigured,
    signIn,
    confirmSignUp,
    resendConfirmationCode,
  } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmationCode, setConfirmationCode] = useState("");
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === "authenticated") {
      router.replace("/");
    }
  }, [status, router]);

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const validationError = validateSignInInput({ email, password });
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await signIn({ email, password });
      router.replace("/");
    } catch (err) {
      if (err instanceof AuthError && err.code === "UserNotConfirmedException") {
        setNeedsConfirmation(true);
        setInfoMessage(
          "Tài khoản chưa được xác nhận. Hãy nhập mã OTP đã gửi về email của bạn.",
        );
      } else {
        setErrorMessage(
          err instanceof Error ? err.message : "Đăng nhập thất bại.",
        );
      }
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
        message: "Xác minh OTP thành công. Đang đăng nhập...",
      });
      await signIn({ email, password });
      router.replace("/");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Xác nhận tài khoản thất bại.";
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
          {needsConfirmation ? "Xác nhận email" : "Đăng nhập"}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {needsConfirmation
            ? `Nhập mã xác nhận đã được gửi tới ${email}.`
            : "Đăng nhập vào tài khoản Personal Life Hub của bạn."}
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
          Đang chạy ở chế độ <strong>Auth Mock (Local Dev)</strong> — có thể
          đăng nhập bằng bất kỳ email hợp lệ và mật khẩu nào.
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

      {!needsConfirmation ? (
        <form onSubmit={handleSignIn} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="login-email"
              className="text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Email
            </label>
            <input
              id="login-email"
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
              htmlFor="login-password"
              className="text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Mật khẩu
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50 dark:focus:border-blue-400"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !isConfigured}
            className="mt-1 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-400"
          >
            {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleConfirm} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="login-confirm-code"
              className="text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Mã xác nhận (OTP)
            </label>
            <input
              id="login-confirm-code"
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
            {submitting ? "Đang xác nhận..." : "Xác nhận & Đăng nhập"}
          </button>

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              disabled={submitting}
              onClick={handleResendCode}
              className="font-medium text-blue-600 underline underline-offset-4 hover:text-blue-700 disabled:opacity-50 dark:text-sky-400 dark:hover:text-sky-300"
            >
              Gửi lại mã xác nhận
            </button>
            <button
              type="button"
              onClick={() => {
                setNeedsConfirmation(false);
                setErrorMessage(null);
                setInfoMessage(null);
              }}
              className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              Quay lại đăng nhập
            </button>
          </div>
        </form>
      )}

      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
        Chưa có tài khoản?{" "}
        <Link
          href="/register"
          className="font-medium text-emerald-600 underline underline-offset-4 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
        >
          Đăng ký ngay
        </Link>
      </p>
    </div>
  );
}
