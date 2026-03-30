# KK Upload v2 - Project TODO

## Core Features
- [x] Extend database schema with files, activity_logs, and storage_quotas tables
- [x] Create and apply database migrations for new tables
- [x] Integrate Cloudinary API for file uploads with provided credentials
- [x] Build file upload UI component with accurate progress tracking (0-100%)
- [x] Display storage usage on home page (total/used/remaining per user)
- [x] Create admin panel dashboard with user list and management
- [x] Implement user activity tracking (login timestamps, session history)
- [x] Build admin file viewer to browse all user uploads
- [x] Display per-user storage quota and usage statistics in admin panel
- [x] Implement admin authentication with provided credentials
- [x] Add real-time upload progress indicator (fix >100% issue)
- [x] Store all user metadata, file records, and activity logs in database
- [x] Create tRPC procedures for file upload, download, and metadata retrieval
- [x] Create tRPC procedures for admin queries (users, files, activity logs)
- [x] Test all upload functionality with Cloudinary integration
- [x] Test admin panel features and user activity tracking
- [x] Test storage quota calculations and display

## Bug Fixes
- [x] Fix upload progress percentage exceeding 100%
- [x] Fix file upload failures (implement Cloudinary integration)

## Admin Credentials
- Email: hacker01245t1@gmail.com
- Password: hacker01245

## Current Issues
- [x] Fix file upload failure - "Failed to upload file" error when selecting files
- [x] Debug Cloudinary upload endpoint and error handling

## OAuth Issues
- [x] Fix OAuth callback error after signup - "OAuth callback failed" error message
- [x] Debug OAuth session handling and redirect flow


## Public File Sharing Feature
- [x] Add isPublic field to files table in database schema
- [x] Create database migration for isPublic field
- [x] Add tRPC procedure to toggle file privacy (toggleFilePrivacy)
- [x] Add tRPC procedure to query all public files (getPublicFiles)
- [x] Update Home page to show privacy toggle (three-dot menu) for each file
- [x] Create Public Files section showing all public files from all users
- [x] Test public file sharing functionality
