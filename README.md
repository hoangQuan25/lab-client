# my-bookmark — Frontend Client (`lab-client`)

Single Page Application cho ứng dụng quản lý bookmark **`my-bookmark`**, xây dựng bằng **Next.js 16 (Static Export)**, **React 19**, **TypeScript** và **Tailwind CSS v4**, xác thực người dùng qua **Amazon Cognito** và giao tiếp với Backend REST API (`lab-server`).

## Kiến trúc triển khai

- **Chế độ build:** Static Export (`output: "export"`, `trailingSlash: true`, `images: { unoptimized: true }`) xuất ra thư mục `out/`.
- **Hosting:** Amazon S3 (Private Bucket) + Amazon CloudFront (OAC).
- **Xác thực:** Amazon Cognito User Pool (Public App Client, không có Client Secret), đính kèm JWT qua header `Authorization: Bearer <token>`.

## Cấu trúc thư mục

```text
lab-client/
├── app/                     # Next.js App Router (static routes)
│   ├── layout.tsx           # Root layout, metadata, AppProviders
│   ├── globals.css          # Tailwind CSS v4 theme & base styles
│   ├── page.tsx             # Trang chủ / workspace bookmark
│   ├── not-found.tsx        # Trang 404 tĩnh (out/404.html)
│   ├── login/page.tsx       # Route /login/
│   └── register/page.tsx    # Route /register/
├── components/
│   ├── layout/              # Bố cục dùng chung (AppShell, ...)
│   ├── providers/           # Client providers (AppProviders)
│   └── ui/                  # UI primitives dùng chung
├── features/
│   ├── auth/                # Tính năng xác thực Cognito
│   └── bookmarks/           # Tính năng CRUD & lọc bookmark
├── hooks/                   # Custom React hooks dùng chung
├── lib/
│   ├── api/                 # Fetch client & Bookmark API (/api/v1/bookmarks)
│   ├── auth/                # Lưu trữ & kiểm tra JWT phía trình duyệt (SSR-safe)
│   ├── config/              # Đọc & chuẩn hóa biến môi trường NEXT_PUBLIC_*
│   └── validation/          # Quy tắc validate đồng bộ với backend
├── types/                   # TypeScript types cho API, Auth, Bookmark
├── .env.example             # Mẫu biến môi trường
└── next.config.ts           # Cấu hình Next.js Static Export
```

## Biến môi trường

Sao chép `.env.example` thành `.env.local` khi chạy local:

```bash
cp .env.example .env.local
```

| Biến môi trường | Mặc định | Mô tả |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8080` | Base URL của Backend API (`dev`: `https://api-dev.mybookmark.com`, `prod`: `https://api.mybookmark.com`) |
| `NEXT_PUBLIC_AUTH_MODE` | `cognito` | `cognito` (mặc định) hoặc `mock` (chỉ dùng khi test UI local lúc chưa có Cognito trên AWS) |
| `NEXT_PUBLIC_AWS_REGION` | `ap-northeast-1` | AWS Region của Cognito User Pool |
| `NEXT_PUBLIC_COGNITO_USER_POOL_ID` | *(trống)* | ID của Amazon Cognito User Pool |
| `NEXT_PUBLIC_COGNITO_APP_CLIENT_ID` | *(trống)* | ID của Amazon Cognito Public App Client |

> Lưu ý: Vì ứng dụng dùng Static Export, các biến `NEXT_PUBLIC_*` được đóng gói (inline) tại thời điểm chạy `npm run build`.

## Chạy và kiểm tra

```bash
# Cài đặt dependencies
npm install

# Chạy dev server (http://localhost:3000)
npm run dev

# Kiểm tra TypeScript
npm run typecheck

# Kiểm tra ESLint
npm run lint

# Build Static Export ra thư mục out/
npm run build
```
