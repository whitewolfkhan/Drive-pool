# Drive Pool

**Unified Cloud Storage** — Connect multiple Google Drive accounts and manage all your files from a single dashboard.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss)
![Prisma](https://img.shields.io/badge/Prisma-6-2d3748?logo=prisma)

---

## Features

- **Multi-account support** — Connect and switch between multiple Google Drive accounts
- **Pooled storage view** — See combined storage usage across all accounts in one place
- **File browser** — Browse, search, sort, and navigate folders across accounts
- **File operations** — Rename, move, trash/restore, and delete files
- **Bulk actions** — Select and operate on multiple files at once
- **Upload** — Upload files directly to any connected Drive account
- **Analytics dashboard** — Visualize storage breakdown by file type and account
- **Duplicate detection** — Find and remove duplicate files across accounts
- **File versions** — View and restore revision history for any file
- **Sync** — Pull the latest Drive metadata into the local database on demand

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | [Next.js 16](https://nextjs.org) (App Router) |
| Language | TypeScript |
| Styling | [Tailwind CSS v4](https://tailwindcss.com) |
| UI Components | [Radix UI](https://www.radix-ui.com) + shadcn/ui |
| Icons | [Lucide React](https://lucide.dev) |
| State Management | [Zustand](https://zustand-demo.pmnd.rs) |
| Database | [Prisma](https://www.prisma.io) + SQLite |
| Google API | [googleapis](https://github.com/googleapis/google-api-nodejs-client) |
| Notifications | [Sonner](https://sonner.emilkowal.ski) |

---

## Screenshots
<img width="1366" height="677" alt="Screenshot (323)" src="https://github.com/user-attachments/assets/4a75936c-99ce-4f99-8788-d603bd02e3ec" />
<img width="1366" height="684" alt="Screenshot (324)" src="https://github.com/user-attachments/assets/b7bb954e-eb73-4413-8cdb-9b9a311ec096" />
<img width="1366" height="677" alt="Screenshot (325)" src="https://github.com/user-attachments/assets/c8f811b5-d50a-4057-8ccd-55dbef679072" />
<img width="1366" height="673" alt="Screenshot (327)" src="https://github.com/user-attachments/assets/abfdb58c-899d-4e34-b457-3c7e374091a3" />



## Getting Started

### Prerequisites

- **Node.js** 18 or later
- A **Google Cloud project** with the Drive API enabled and OAuth 2.0 credentials configured

### 1. Clone and install dependencies

```bash
git clone https://github.com/your-username/drive-pooll.git
cd drive-pooll
npm install
```

### 2. Set up environment variables

Create a `.env` file in the project root:

```env
# Prisma — SQLite database file path
DATABASE_URL="file:./dev.db"

# Google OAuth credentials
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# OAuth redirect URI (must match your Google Cloud Console setting)
OAUTH_REDIRECT_URI="http://localhost:3000/api/auth/callback"

# AES-256-GCM encryption key for storing tokens (64 hex characters)
ENCRYPTION_KEY="your-64-char-hex-encryption-key"
```

> **Generating an encryption key:**
> ```bash
> node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
> ```

### 3. Configure Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com) → **APIs & Services** → **Credentials**
2. Create an **OAuth 2.0 Client ID** (type: Web application)
3. Add `http://localhost:3000/api/auth/callback` to **Authorized redirect URIs**
4. Enable the **Google Drive API** for your project

### 4. Set up the database

```bash
npx prisma db push
```

This creates the SQLite database and applies the schema.

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── accounts/         # List, delete, sync accounts
│   │   ├── analytics/        # Storage analytics data
│   │   ├── auth/             # Google OAuth flow (url + callback)
│   │   ├── files/            # Browse, move, bulk, duplicates, versions
│   │   ├── storage/          # Aggregated storage summary
│   │   └── upload/           # File upload to Drive
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx              # Main app page
├── components/
│   ├── accounts/             # AccountsList, ConnectButton
│   ├── dashboard/            # AnalyticsDashboard
│   ├── files/                # FileList, FileItem, upload/move/version dialogs
│   ├── layout/               # AppSidebar, Header, StorageBar
│   └── ui/                   # Shared primitives (button, dialog, tabs, etc.)
├── hooks/                    # use-mobile, etc.
├── lib/
│   ├── db.ts                 # Prisma client singleton
│   ├── utils.ts
│   └── google/               # OAuth, Drive API helpers, token encryption
├── stores/                   # Zustand stores (accounts, files)
└── types/                    # Shared TypeScript types
prisma/
└── schema.prisma             # Database schema (Account, File, UploadSession, Setting)
```

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |

---

## Database Schema

The app uses **SQLite** via Prisma with the following models:

- **Account** — Connected Google Drive accounts with encrypted OAuth tokens
- **File** — Synced file/folder metadata from Google Drive
- **UploadSession** — Tracks in-progress uploads
- **Setting** — App-level key/value configuration

---

## API Routes

| Route | Method(s) | Description |
|-------|-----------|-------------|
| `/api/auth/url` | GET | Get Google OAuth authorization URL |
| `/api/auth/callback` | GET | OAuth callback — stores account and tokens |
| `/api/accounts` | GET | List all connected accounts |
| `/api/accounts/[id]` | GET, DELETE | Get or remove an account |
| `/api/accounts/[id]/sync` | POST | Sync Drive metadata for an account |
| `/api/files` | GET | List/search files with filters |
| `/api/files/[id]` | GET, PATCH, DELETE | File detail, rename, trash/delete |
| `/api/files/[id]/versions` | GET | File revision history |
| `/api/files/move` | POST | Move files between folders or accounts |
| `/api/files/bulk` | POST | Bulk file operations |
| `/api/files/duplicates` | GET | Find duplicate files |
| `/api/upload` | POST | Upload a file to Google Drive |
| `/api/storage` | GET | Aggregated storage summary |
| `/api/analytics` | GET | Analytics data by account/file type |

---

## License

MIT
