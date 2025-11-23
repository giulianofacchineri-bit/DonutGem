# Donut SMP Casino

## Overview

A full-stack gambling website for the Donut SMP Minecraft server where players can deposit in-game currency and play casino games (Coinflip and Blackjack). Built with a modern React frontend using shadcn/ui components and an Express backend with PostgreSQL database via Drizzle ORM.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build System**
- React 18 with TypeScript for type-safe component development
- Vite as the build tool and development server for fast hot module replacement
- Wouter for client-side routing (lightweight React Router alternative)

**UI Component Strategy**
- shadcn/ui component library (Radix UI primitives with Tailwind styling)
- Dark gaming aesthetic with neon accents inspired by modern gambling sites
- Fully responsive design with mobile-first approach using Tailwind breakpoints
- Component-based architecture with reusable UI primitives in `client/src/components/ui/`

**State Management**
- TanStack Query (React Query) for server state management and API caching
- Context API for authentication state via `AuthProvider`
- Session-based authentication with automatic balance refreshing every 5 seconds
- Form state managed with React Hook Form and Zod validation

**Design System**
- Tailwind CSS with custom theme configuration
- CSS variables for dynamic theming (light/dark mode support)
- Gaming-appropriate typography: Inter for UI, JetBrains Mono for numbers/stats
- Card-based layouts with elevation effects and hover states

### Backend Architecture

**Server Framework**
- Express.js with TypeScript for RESTful API endpoints
- Session-based authentication using express-session with PostgreSQL session store
- bcrypt for password hashing (10 salt rounds)
- Middleware pattern for request logging and error handling

**API Structure**
- `/api/register` - User registration with username/password
- `/api/login` - Session-based login
- `/api/logout` - Session termination
- `/api/user` - Current user information
- `/api/balance` - Real-time balance queries
- `/api/deposit` - Manual deposit endpoint
- `/api/minecraft/deposit-confirm` - External Minecraft server webhook (API key protected)
- `/api/coinflip/play` - Coinflip game endpoint (50/50 odds, 2x payout)
- `/api/blackjack/start` - Initialize blackjack game with bet
- `/api/blackjack/hit` - Draw card in active game
- `/api/blackjack/stand` - End turn and resolve game
- `/api/transactions` - Transaction history
- `/api/transactions/:game` - Game-specific transaction history

**Game Logic**
- Coinflip: Simple 50/50 chance, stores choice and result
- Blackjack: Full deck simulation with standard rules, session-stored game state, dealer hits on 16 and below

**Data Validation**
- Zod schemas for input validation on all endpoints
- Shared schema definitions between client and server via `@shared/schema`
- Runtime validation prevents invalid bets, negative deposits, and insufficient balance

### Data Storage

**Database Configuration**
- Drizzle ORM as the database toolkit
- Neon serverless PostgreSQL for cloud-hosted database
- WebSocket connections for real-time query performance

**Schema Design**

*Users Table*
- UUID primary keys (auto-generated)
- Username (unique constraint)
- Hashed password
- Decimal balance (precision 10, scale 2)
- Created timestamp

*Transactions Table*
- Links to users via foreign key (cascade delete)
- Type field: "deposit", "win", "loss"
- Decimal amount and balance_after snapshots
- Optional game field and JSON details for audit trail
- Indexed by user_id and created_at for efficient history queries

*Game Results Table*
- Detailed game outcome tracking
- Stores bet amount, win amount, result ("win"/"loss")
- JSON details field for game-specific data (cards dealt, choices made)
- Enables statistics and game history features

**Session Management**
- PostgreSQL-backed sessions via connect-pg-simple
- Auto-creates session table if missing
- 7-day session expiration
- Secure cookies in production (httpOnly, sameSite: lax)

### Authentication & Authorization

**Security Model**
- Session-based authentication (no JWT tokens)
- Password hashing with bcrypt before storage
- Protected routes require active session
- Frontend auth context provides user state and balance
- Automatic redirect to login for unauthenticated users

**Minecraft Integration**
- Webhook endpoint protected by API key (environment variable)
- External Minecraft server POSTs deposit confirmations
- Username-based player identification
- Atomic balance updates prevent race conditions

## External Dependencies

**Core Framework Dependencies**
- `express` - Web server framework
- `react` & `react-dom` - Frontend UI library
- `vite` - Build tool and dev server
- `typescript` - Type safety across stack

**Database & ORM**
- `drizzle-orm` - TypeScript ORM
- `drizzle-kit` - Schema migrations and management
- `@neondatabase/serverless` - Neon PostgreSQL driver with WebSocket support
- `ws` - WebSocket library for database connections

**Authentication & Security**
- `express-session` - Session middleware
- `connect-pg-simple` - PostgreSQL session store
- `bcrypt` - Password hashing

**UI Component Libraries**
- `@radix-ui/*` - Headless UI primitives (20+ components)
- `tailwindcss` - Utility-first CSS framework
- `class-variance-authority` - Type-safe component variants
- `tailwind-merge` & `clsx` - Conditional className utilities

**Form & Validation**
- `react-hook-form` - Form state management
- `zod` - Runtime schema validation
- `@hookform/resolvers` - Zod integration for forms
- `drizzle-zod` - Generate Zod schemas from Drizzle tables

**Data Fetching & State**
- `@tanstack/react-query` - Server state management and caching
- `wouter` - Lightweight routing library

**Development Tools**
- `@replit/vite-plugin-*` - Replit-specific development enhancements
- `tsx` - TypeScript execution for development server
- `esbuild` - Production build bundler
- `postcss` & `autoprefixer` - CSS processing

**Utility Libraries**
- `date-fns` - Date formatting and manipulation
- `nanoid` - Unique ID generation for cache busting
- `lucide-react` - Icon library

**Fonts**
- Google Fonts: Architects Daughter, DM Sans, Fira Code, Geist Mono (loaded via CDN)