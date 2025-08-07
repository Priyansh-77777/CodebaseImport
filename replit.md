# Overview

This is a real-time multiplayer Mafia game built with a React frontend and Express backend. Players can create or join game rooms using unique room codes, then participate in the classic social deduction game where Mafia members try to eliminate Townspeople while remaining hidden, and Townspeople try to identify and vote out the Mafia. The game features role-based gameplay (Mafia, Doctor, Detective, Civilian), timed phases (day/night cycles), voting mechanics, and real-time updates.

## Recent Changes (January 2025)
- Fixed critical TypeScript errors in backend routes and storage system
- Resolved null safety issues for game phases and player actions  
- Corrected React component import path resolution
- Verified database connectivity and API functionality
- Application now builds and runs without errors
- Successfully tested game room creation and API endpoints

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **Routing**: Wouter for client-side routing with pages for home, lobby, and game
- **State Management**: TanStack Query for server state management with real-time polling every 2 seconds
- **UI Components**: Shadcn/ui component library with Radix UI primitives and Tailwind CSS for styling
- **Design System**: Dark theme optimized for gaming with custom CSS variables for role-specific colors

## Backend Architecture
- **Framework**: Express.js with TypeScript
- **Storage**: In-memory storage implementation with interface for future database integration
- **API Design**: RESTful endpoints for game management, player actions, and state retrieval
- **Development Setup**: Hot reloading with Vite middleware integration

## Data Storage
- **Current**: In-memory storage using Maps for users, games, players, actions, and events
- **Schema**: Drizzle ORM schema defined for PostgreSQL with tables for users, games, players, game_actions, and game_events
- **Database Ready**: Configured for Neon Database with connection string support

## Game Logic
- **Role Assignment**: Dynamic role distribution based on player count (1 mafia per 4 players minimum)
- **Phase Management**: Timed day/night cycles with voting phases and automatic progression
- **Win Conditions**: Mafia wins when they equal/outnumber town, Town wins when all mafia eliminated
- **Real-time Updates**: Polling-based state synchronization with optimistic UI updates

## Authentication & Sessions
- **Player Identification**: Local storage-based player IDs for session persistence
- **Room Management**: 6-character alphanumeric room codes for game joining
- **Host Privileges**: First player becomes host with game start permissions

# External Dependencies

## UI & Styling
- **Radix UI**: Comprehensive set of accessible UI primitives for complex components
- **Tailwind CSS**: Utility-first CSS framework with custom design tokens
- **Lucide React**: Icon library for consistent iconography
- **Class Variance Authority**: Type-safe variant API for component styling

## State Management
- **TanStack Query**: Server state management with caching, background updates, and optimistic updates
- **React Hook Form**: Form state management with Zod validation integration

## Development Tools
- **Vite**: Fast build tool with HMR and development server
- **TypeScript**: Type safety across frontend and backend
- **Drizzle Kit**: Database schema management and migrations
- **ESBuild**: Fast JavaScript bundler for production builds

## Database & Backend
- **Neon Database**: Serverless PostgreSQL database (configured but not currently used)
- **Drizzle ORM**: Type-safe SQL query builder with PostgreSQL dialect
- **Express**: Web application framework with middleware support

## Validation & Utilities
- **Zod**: Runtime type validation for API requests and responses
- **Date-fns**: Date manipulation utilities for game timing
- **Nanoid**: Unique ID generation for secure identifiers