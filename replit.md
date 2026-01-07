# ZenCart POS

## Overview

ZenCart POS is a modern Point of Sale (POS) system built as a Progressive Web App (PWA). It provides fast, intuitive retail management with offline-first capabilities, allowing transactions to continue even without internet connectivity. The application features product management, cart operations, multiple payment methods, transaction history, and role-based access control for staff.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite with SWC for fast compilation
- **Routing**: React Router v6 for client-side navigation
- **State Management**: TanStack React Query for server state, React hooks for local state
- **UI Components**: shadcn/ui built on Radix UI primitives with Tailwind CSS
- **Styling**: Tailwind CSS with custom dark theme optimized for POS displays

### Backend Architecture
- **Runtime**: Node.js with Express
- **API Pattern**: RESTful endpoints under `/api/*`
- **Development**: tsx for TypeScript execution, Vite middleware for HMR
- **Production**: esbuild bundles server code, static assets served from `dist/`

### Data Storage
- **Database**: PostgreSQL via Drizzle ORM (Replit Managed)
- **Schema Location**: `shared/schema.ts` - shared between frontend and backend
- **Migrations**: Drizzle Kit with `db:push` command
- **Offline Storage**: IndexedDB via `idb` library for offline-first capability (Synced via internal API)

### Authentication & Authorization
- **Provider**: Internal Express API with Mock/Basic auth (Migrated from Supabase)
- **Role System**: Three-tier roles (cashier, manager, admin) stored in PostgreSQL enum
- **Access Control**: Role-based UI rendering and route protection via `useAuth` hook

### PWA Features
- **Service Worker**: Vite PWA plugin with Workbox for caching
- **Offline Support**: Transactions queue locally when offline, sync when reconnected
- **Install Prompt**: Custom install prompts for iOS and Android/Chrome
- **Manifest**: Full PWA manifest with icons and standalone display mode

### Key Design Patterns
- **Offline-First**: Pending transactions stored in IndexedDB, synced via `syncService.ts`
- **Shared Types**: Database schema in `shared/` directory accessible to both client and server
- **Component Architecture**: Feature components in `src/components/pos/`, reusable UI in `src/components/ui/`
- **Custom Hooks**: Business logic extracted into hooks (`useCart`, `useProducts`, `useDbTransactions`)

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- **Drizzle ORM**: Type-safe database queries and schema management

### Authentication
- **Supabase**: Handles user authentication, requires `SUPABASE_URL` and `SUPABASE_ANON_KEY`

### Frontend Libraries
- **Radix UI**: Accessible UI primitives (dialogs, dropdowns, tabs, etc.)
- **TanStack Query**: Data fetching and caching
- **date-fns**: Date formatting and manipulation
- **Zod**: Schema validation for forms and API data
- **idb**: IndexedDB wrapper for offline storage

### Build & Development
- **Vite**: Development server and production bundler
- **esbuild**: Server-side code bundling for production
- **Tailwind CSS**: Utility-first styling
- **TypeScript**: Type safety across the entire codebase