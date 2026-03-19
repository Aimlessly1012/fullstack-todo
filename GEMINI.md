# GEMINI.md - Fullstack RBAC Management System

## Project Overview
This is a fullstack **Role-Based Access Control (RBAC)** and management system built with modern web technologies. It provides a comprehensive suite of features for managing users, organizational departments, roles, permissions, and basic project tracking.

### Core Technologies
- **Framework:** Next.js 16 (App Router) with React 19
- **Database & ORM:** PostgreSQL with Prisma ORM
- **Authentication:** JWT (using `jose` and `jsonwebtoken`), bcryptjs for hashing, and GitHub OAuth integration
- **UI & Styling:** Tailwind CSS 4, Radix UI, Lucide Icons, and Shadcn UI components
- **Testing:** Playwright for E2E testing, Vitest for unit testing

### Key Features
- **User Management:** CRUD operations, status toggling, avatar support, and role/department assignments.
- **Department Tree:** Hierarchical organizational structure with parent-child relationships.
- **RBAC System:** Granular permission management (menu, page, button, api) assigned to roles, which are then assigned to users.
- **Project Management:** Track projects linked to departments and owners.
- **Dashboard:** Statistical overview of the system's data.

---

## Building and Running

### Prerequisites
- Node.js (Latest LTS recommended)
- PostgreSQL database
- `pnpm` (preferred package manager)

### Installation & Setup
1. **Install dependencies:**
   ```bash
   pnpm install
   ```
2. **Environment Variables:**
   Create a `.env` file in the root with:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/dbname"
   JWT_SECRET="your_secret_key"
   GITHUB_ID="your_github_client_id"
   GITHUB_SECRET="your_github_client_secret"
   ```
3. **Database Migration & Seeding:**
   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```
4. **Run Development Server:**
   ```bash
   pnpm dev
   ```
5. **Build for Production:**
   ```bash
   pnpm build
   pnpm start
   ```

### Running Tests
- **E2E Tests (Playwright):**
  ```bash
  pnpm test        # Run all tests
  pnpm test:ui     # Open Playwright UI
  ```

---

## Development Conventions

### Architecture
- **API Routes:** Located in `src/app/api`, utilizing Next.js Route Handlers. Prisma is used for database interaction.
- **Middleware:** Auth verification and user header injection are handled in `src/middleware.ts`.
- **Components:** Shared UI components reside in `src/components/ui`, while feature-specific components are in subdirectories (e.g., `src/components/users`).
- **Lib:** Centralized utilities and the Prisma client instance are in `src/lib`.

### Coding Standards
- **TypeScript:** Strict typing is enforced. Use interface/type definitions for API responses and component props.
- **Styling:** Adhere to Tailwind CSS 4 patterns. Prefer utility classes over custom CSS unless necessary.
- **Auth:** All private API routes must be protected via the JWT middleware. The middleware injects `x-user-id` and `x-user-email` into the request headers.
- **Testing:** New features should include corresponding Playwright tests in `tests/e2e`.

### Directory Structure Highlights
- `prisma/schema.prisma`: Defines the core data models (User, Role, Permission, Department, Project).
- `src/app/(auth)`: Contains the login flow.
- `src/app/(dashboard)`: Contains the main application pages protected by authentication.
- `src/hooks`: Custom React hooks (e.g., `use-mobile.ts`).
