# VoiceTranscribe

## Overview

VoiceTranscribe is a full-stack web application for real-time audio transcription and meeting management. The application provides a comprehensive platform where users can record audio, upload audio files, and manage transcription sessions with features like speaker identification, export capabilities, and administrative controls.

The system supports both real-time recording and file upload workflows, with automatic transcription processing using OpenAI's Whisper model. Users can organize their transcriptions into meetings, export them in various formats, and collaborate through a multi-user environment with role-based access control.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client is built with React 18 using TypeScript and follows a modern component-based architecture. The UI framework is built on shadcn/ui components with Radix UI primitives, providing a consistent and accessible design system. Styling is handled through Tailwind CSS with a custom design token system defined in CSS variables.

State management leverages TanStack Query (React Query) for server state management, providing efficient caching, background updates, and optimistic updates. Client-side routing is implemented using Wouter for lightweight navigation. The application uses React Hook Form with Zod for form validation and type safety.

The build system uses Vite for fast development and optimized production builds, with path aliases configured for clean imports and better developer experience.

### Backend Architecture
The server follows an Express.js architecture with TypeScript, providing RESTful API endpoints for all application functionality. The authentication system uses Passport.js with local strategy, implementing session-based authentication with secure cookie handling.

File handling is managed through Multer middleware for audio uploads, with support for multiple audio formats (MP3, WAV, FLAC, M4A, MP4). The transcription service integrates with OpenAI's Whisper API for high-quality speech-to-text conversion.

Real-time communication is enabled through Socket.IO integration, allowing for live transcription updates and collaborative features. The application implements proper error handling, request logging, and security best practices including CORS configuration and input validation.

### Database Design
The system uses PostgreSQL as the primary database with Drizzle ORM for type-safe database operations. The schema includes three main entities: users, meetings, and transcriptions, with proper foreign key relationships and cascading deletes.

User management supports role-based access control with "user" and "admin" roles. Meetings serve as containers for transcription sessions, storing metadata like duration and speaker count. Transcriptions contain the processed text content, speaker data in JSONB format, and processing status tracking.

Session storage is handled through connect-pg-simple, storing user sessions directly in PostgreSQL for persistence across server restarts.

### Authentication and Authorization
Authentication is implemented using Passport.js with local strategy, supporting email/password login and user registration. Passwords are securely hashed using Node.js scrypt function with random salt generation. Session management uses express-session with PostgreSQL store for persistence.

Role-based access control distinguishes between regular users and administrators, with admin-specific routes protected by middleware. The system includes proper session configuration for production environments with secure cookies and appropriate expiration times.

### File Storage and Processing
Audio files are temporarily stored on the local filesystem using Multer, with file type validation and size limits (100MB). The system includes Google Cloud Storage integration for scalable file storage, though the current implementation primarily uses local storage.

The transcription pipeline processes uploaded audio files through OpenAI's Whisper API, with support for multiple languages and response formats. Speaker identification is implemented with basic speaker rotation for demonstration purposes, with the architecture designed for more sophisticated speaker diarization.

## External Dependencies

### Core Technologies
- **Node.js Runtime**: Server-side JavaScript execution
- **PostgreSQL Database**: Primary data persistence with Neon serverless hosting
- **Express.js Framework**: Web server and API routing
- **React Framework**: Frontend user interface library
- **TypeScript**: Type safety across frontend and backend

### Authentication and Security
- **Passport.js**: Authentication middleware with local strategy
- **express-session**: Session management with PostgreSQL storage
- **connect-pg-simple**: PostgreSQL session store adapter

### Database and ORM
- **Drizzle ORM**: Type-safe database queries and migrations
- **@neondatabase/serverless**: Serverless PostgreSQL connection pooling

### Frontend Libraries
- **TanStack Query**: Server state management and caching
- **React Hook Form**: Form handling and validation
- **Zod**: Schema validation and type inference
- **Wouter**: Lightweight client-side routing
- **shadcn/ui**: Component library built on Radix UI
- **Tailwind CSS**: Utility-first CSS framework

### File Handling and Storage
- **Multer**: File upload middleware for Express
- **@google-cloud/storage**: Google Cloud Storage integration
- **@uppy/core**: File upload handling with dashboard UI

### AI and Transcription Services
- **OpenAI API**: Whisper model for speech-to-text transcription
- **Socket.IO**: Real-time bidirectional communication

### Build and Development Tools
- **Vite**: Frontend build tool and development server
- **esbuild**: JavaScript bundler for backend
- **tsx**: TypeScript execution for development
- **PostCSS**: CSS processing with Tailwind integration

### UI and Styling
- **@radix-ui/react-***: Primitive components for accessible UI
- **Lucide React**: Icon library
- **class-variance-authority**: Utility for component variants
- **tailwind-merge**: Tailwind class merging utility