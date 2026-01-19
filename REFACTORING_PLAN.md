# Refactoring Plan: Admin-Control → Admin-Only Panel

## Overview
This document outlines the refactoring needed to make `admin-control` an admin-only panel, and prepare for extracting the user-facing frontend to `tutoring-site`.

## Current State Analysis

### User-Facing Pages (To be moved to tutoring-site):
1. **`/app/page.tsx`** - Home page
2. **`/app/[...slug]/page.tsx`** - Dynamic pages
3. **`/app/items/[slug]/page.tsx`** - Item detail pages
4. **`/app/categories/[slug]/page.tsx`** - Category detail pages
5. **`/app/loading.tsx`** - Loading states
6. **`/app/layout.tsx`** - Root layout (includes Navbar/Footer)

### User-Facing Components (To be moved to tutoring-site):
1. **`/components/Navbar.tsx`** - Navigation bar
2. **`/components/NavbarWrapper.tsx`** - Navbar data fetcher
3. **`/components/Footer.tsx`** - Footer component
4. **`/components/FooterWrapper.tsx`** - Footer data fetcher
5. **`/components/sections/*`** - All section components (HeroSection, ItemListSection, etc.)
6. **`/components/SectionRenderer.tsx`** - Section renderer
7. **`/components/ItemTemplate.tsx`** - Item template
8. **`/components/CategoryTemplate.tsx`** - Category template
9. **`/components/ContactPage.tsx`** - Contact page
10. **`/components/HomePage.tsx`** - Home page component

### API Routes Status:

#### ✅ Already Suitable for Frontend (GET only, public):
- `/api/pages/[slug]/route.ts` - GET page by slug (returns published only)
- `/api/pages/by-slug/[...slug]/route.ts` - GET page by slug array
- `/api/items/route.ts` - GET all items (needs filter for published)
- `/api/categories/route.ts` - GET all categories (needs filter for published)
- `/api/items/id/[id]/route.ts` - GET item by id (needs filter for published)
- `/api/categories/id/[id]/route.ts` - GET category by id (needs filter for published)
- `/api/sections/route.ts` - GET sections (needs filter for published/active)

#### ❌ Admin-Only (POST/PUT/DELETE):
- All POST/PUT/DELETE routes in `/api/pages/`, `/api/items/`, `/api/categories/`, `/api/sections/`
- `/api/auth/*` - Authentication routes
- `/api/upload/route.ts` - File upload
- `/api/navigation/reorder/route.ts` - Navigation reordering
- `/api/contact/route.ts` - Contact form submission (might need to stay in admin-control)

## Required Refactoring Steps

### Step 1: Update API Routes to Filter Published Content
**Priority: HIGH**

All GET routes should only return published content when accessed publicly:
- `/api/items/route.ts` - Filter by `isPublished: true`
- `/api/categories/route.ts` - Filter by `isPublished: true`
- `/api/items/id/[id]/route.ts` - Check `isPublished` before returning
- `/api/categories/id/[id]/route.ts` - Check `isPublished` before returning
- `/api/sections/route.ts` - Filter by `isActive: true` and related page/item/category `isPublished: true`

### Step 2: Add CORS Support for Frontend
**Priority: HIGH**

Add CORS headers to public GET routes to allow frontend from different origin:
```typescript
// Add to public GET routes
const corsHeaders = {
  'Access-Control-Allow-Origin': process.env.FRONTEND_URL || '*',
  'Access-Control-Allow-Methods': 'GET',
  'Access-Control-Allow-Headers': 'Content-Type',
};
```

### Step 3: Create Public API Endpoint Documentation
**Priority: MEDIUM**

Create a document listing all public API endpoints that the frontend can consume.

### Step 4: Remove User-Facing Pages from Admin-Control
**Priority: HIGH** (After frontend is ready)

Remove these files/directories:
- `/app/page.tsx`
- `/app/[...slug]/page.tsx`
- `/app/items/[slug]/`
- `/app/categories/[slug]/`
- `/app/loading.tsx`
- Update `/app/layout.tsx` to remove Navbar/Footer

### Step 5: Update Admin Layout
**Priority: MEDIUM**

Create a separate admin layout that doesn't include Navbar/Footer:
- Keep `/app/admin/layout.tsx` as is
- Update `/app/layout.tsx` to be minimal (or redirect to `/admin`)

### Step 6: Environment Variables
**Priority: MEDIUM**

Add environment variables:
- `FRONTEND_URL` - URL of the tutoring-site frontend
- `MONGODB_URI` - Database connection (already exists)
- `NEXTAUTH_SECRET` - For authentication (if using NextAuth)

## Files to Move to tutoring-site

### Pages:
- `app/page.tsx`
- `app/[...slug]/page.tsx`
- `app/items/[slug]/page.tsx`
- `app/categories/[slug]/page.tsx`
- `app/loading.tsx`
- `app/layout.tsx` (modified)

### Components:
- `components/Navbar.tsx`
- `components/NavbarWrapper.tsx`
- `components/Footer.tsx`
- `components/FooterWrapper.tsx`
- `components/sections/*` (all section components)
- `components/SectionRenderer.tsx`
- `components/ItemTemplate.tsx`
- `components/CategoryTemplate.tsx`
- `components/ContactPage.tsx`
- `components/HomePage.tsx`

### Styles:
- `app/globals.css`

### Lib Files (if needed by frontend):
- `lib/section-helpers.ts`
- `lib/section-theme.ts`
- `lib/item-template.ts`
- `lib/category-template.ts`
- `lib/about-page-templates.ts` (if used by frontend)

## API Endpoints for Frontend

### Public GET Endpoints:
1. `GET /api/pages/[slug]` - Get page by slug (published only)
2. `GET /api/pages/by-slug/[...slug]` - Get page by slug array
3. `GET /api/items` - Get all published items
4. `GET /api/items/id/[id]` - Get published item by id
5. `GET /api/categories` - Get all published categories
6. `GET /api/categories/id/[id]` - Get published category by id
7. `GET /api/sections?pageId=...` - Get sections for a page
8. `GET /api/sections?itemId=...` - Get sections for an item
9. `GET /api/sections?categoryId=...` - Get sections for a category

## Next Steps

1. ✅ Complete generic naming refactoring (DONE)
2. ⏳ Update API routes to filter published content
3. ⏳ Add CORS support
4. ⏳ Create API documentation
5. ⏳ Prepare frontend extraction plan
6. ⏳ Move user-facing code to tutoring-site

