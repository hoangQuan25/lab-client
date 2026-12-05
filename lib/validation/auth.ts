const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LOWERCASE_REGEX = /[a-z]/;
const UPPERCASE_REGEX = /[A-Z]/;
const NUMBER_REGEX = /[0-9]/;
const SPECIAL_CHAR_REGEX = /[\^$*.[\]{}()?\-"!@#%&/\\,><':;|_~`+=]/;

export interface PasswordRequirementCheck {
  id: string;
  label: string;
  met: boolean;
}

export function getPasswordRequirements(
  password: string,
): PasswordRequirementCheck[] {
  return [
    {
      id: "minLength",
      label: "Ít nhất 8 ký tự",
      met: password.length >= 8,
    },
    {
      id: "lowercase",
      label: "Ít nhất 1 chữ cái thường (a-z)",
      met: LOWERCASE_REGEX.test(password),
    },
    {
      id: "uppercase",
      label: "Ít nhất 1 chữ cái in hoa (A-Z)",
      met: UPPERCASE_REGEX.test(password),
    },
    {
      id: "number",
      label: "Ít nhất 1 chữ số (0-9)",
      met: NUMBER_REGEX.test(password),
    },
    {
      id: "special",
      label: "Ít nhất 1 ký tự đặc biệt (!@#$%^&*...)",
      met: SPECIAL_CHAR_REGEX.test(password),
    },
  ];
}

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function validateSignInInput(input: {
  email: string;
  password: string;
}): string | null {
  if (!isValidEmail(input.email)) {
    return "Vui lòng nhập địa chỉ email hợp lệ.";
  }
  if (!input.password) {
    return "Vui lòng nhập mật khẩu.";
  }
  return null;
}

export function validateSignUpInput(input: {
  email: string;
  password: string;
  confirmPassword: string;
}): string | null {
  if (!isValidEmail(input.email)) {
    return "Vui lòng nhập địa chỉ email hợp lệ.";
  }

  const unmet = getPasswordRequirements(input.password).filter(
    (item) => !item.met,
  );
  if (unmet.length > 0) {
    return `Mật khẩu chưa đạt yêu cầu: ${unmet.map((item) => item.label.toLowerCase()).join(", ")}.`;
  }

  if (input.password !== input.confirmPassword) {
    return "Mật khẩu xác nhận không khớp.";
  }
  return null;
}
