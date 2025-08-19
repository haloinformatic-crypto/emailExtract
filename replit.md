# Email Extractor Web App

## Overview

This is a full-stack web application designed to crawl websites and extract publicly available email addresses. Users can input one or multiple domain URLs, and the system will crawl these domains, extract email addresses found in the website content, and display results in a clean, exportable table format with real-time status updates.

The application follows a monorepo architecture with a React frontend and Express.js backend, utilizing PostgreSQL for data persistence and Puppeteer for web crawling functionality.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **UI Components**: Radix UI primitives with custom shadcn/ui components for a consistent design system
- **Styling**: Tailwind CSS with CSS variables for theming support
- **State Management**: TanStack React Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod schema validation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ESM modules
- **API Design**: RESTful endpoints for domain validation, crawl job management, and status polling
- **Web Crawling**: Puppeteer for headless browser automation and content extraction
- **Data Storage**: In-memory storage with interface abstraction for easy database migration

### Data Storage Solutions
- **Database**: PostgreSQL configured through Drizzle ORM
- **Schema Management**: Drizzle Kit for migrations and schema evolution
- **Current Implementation**: In-memory storage (MemStorage class) that implements the IStorage interface
- **Database Tables**:
  - `crawl_jobs`: Stores crawl job metadata, status, and statistics
  - `extracted_emails`: Individual email records with validation status
  - `domain_progress`: Per-domain crawling progress tracking

### Real-time Features
- **Status Updates**: Polling-based approach using React Query with 2-second intervals
- **Progress Tracking**: Domain-level progress tracking with email counts and page statistics
- **Job Management**: Comprehensive job lifecycle from pending → running → completed/failed

### Development Tools
- **Type Safety**: Full TypeScript coverage with strict configuration
- **Code Quality**: ESLint and Prettier integration
- **Development Server**: Vite dev server with HMR and error overlay
- **Path Mapping**: Absolute imports using TypeScript path mapping

## External Dependencies

### Core Framework Dependencies
- **@neondatabase/serverless**: PostgreSQL database driver for serverless environments
- **drizzle-orm**: Type-safe SQL query builder and ORM
- **puppeteer**: Headless Chrome browser automation for web crawling

### UI and Styling
- **@radix-ui/***: Comprehensive set of accessible UI primitives
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Component variant management
- **lucide-react**: Icon library

### Form and Validation
- **react-hook-form**: Performant forms with easy validation
- **@hookform/resolvers**: React Hook Form resolvers for schema validation
- **zod**: TypeScript-first schema validation
- **drizzle-zod**: Integration between Drizzle ORM and Zod

### Development and Build Tools
- **vite**: Fast build tool and development server
- **esbuild**: Fast JavaScript bundler for production builds
- **tsx**: TypeScript execution environment
- **@replit/vite-plugin-runtime-error-modal**: Development error overlay

### Database and Session Management
- **connect-pg-simple**: PostgreSQL session store for Express sessions
- **drizzle-kit**: Database migration and introspection tools

The application is designed to be easily deployable on platforms like Replit, with development-specific tooling that enhances the coding experience while maintaining production readiness.