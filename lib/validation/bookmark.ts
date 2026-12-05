export const BOOKMARK_LIMITS = {
  TITLE_MAX_LENGTH: 255,
  URL_MAX_LENGTH: 2048,
  TAG_MAX_LENGTH: 50,
} as const;

export interface BookmarkFieldErrors {
  title?: string;
  url?: string;
  tag?: string;
}

export function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > BOOKMARK_LIMITS.URL_MAX_LENGTH) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      Boolean(parsed.hostname)
    );
  } catch {
    return false;
  }
}

export function validateBookmarkInput(input: {
  title: string;
  url: string;
  tag?: string | null;
}): BookmarkFieldErrors {
  const errors: BookmarkFieldErrors = {};

  const trimmedTitle = input.title.trim();
  if (!trimmedTitle) {
    errors.title = "Tiêu đề không được để trống.";
  } else if (trimmedTitle.length > BOOKMARK_LIMITS.TITLE_MAX_LENGTH) {
    errors.title = `Tiêu đề tối đa ${BOOKMARK_LIMITS.TITLE_MAX_LENGTH} ký tự.`;
  }

  const trimmedUrl = input.url.trim();
  if (!trimmedUrl) {
    errors.url = "Đường dẫn URL không được để trống.";
  } else if (trimmedUrl.length > BOOKMARK_LIMITS.URL_MAX_LENGTH) {
    errors.url = `Đường dẫn URL tối đa ${BOOKMARK_LIMITS.URL_MAX_LENGTH} ký tự.`;
  } else if (!isValidHttpUrl(trimmedUrl)) {
    errors.url = "URL phải hợp lệ và bắt đầu bằng http:// hoặc https://.";
  }

  const trimmedTag = input.tag?.trim() ?? "";
  if (trimmedTag.length > BOOKMARK_LIMITS.TAG_MAX_LENGTH) {
    errors.tag = `Nhãn (tag) tối đa ${BOOKMARK_LIMITS.TAG_MAX_LENGTH} ký tự.`;
  }

  return errors;
}
