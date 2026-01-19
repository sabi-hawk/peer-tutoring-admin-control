# Public API Documentation

This document describes the public API endpoints that the frontend (`tutoring-site`) can consume to display content managed by the admin panel.

## Base URL
All endpoints are relative to the admin-control server URL (e.g., `https://admin.example.com` or `http://localhost:3000`).

## Authentication
Public GET endpoints do not require authentication. They automatically filter content to only return published items.

Admin endpoints (POST/PUT/DELETE) require authentication via session cookies.

## CORS
All public GET endpoints support CORS and can be accessed from the frontend domain specified in `FRONTEND_URL` environment variable.

## Endpoints

### Pages

#### Get Page by Slug
```
GET /api/pages/[slug]
```
Returns a single page by its slug.

**Query Parameters:**
- `slug` (path parameter) - The page slug

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "string",
    "title": "string",
    "slug": "string",
    "content": "string",
    "isPublished": true,
    "seoTitle": "string",
    "seoDescription": "string",
    "seoKeywords": "string",
    "ogImage": "string",
    "ogTitle": "string",
    "ogDescription": "string",
    "createdAt": "ISO date string",
    "updatedAt": "ISO date string"
  }
}
```

**Note:** Only returns published pages for public access.

#### Get Page by Slug Array
```
GET /api/pages/by-slug/[...slug]
```
Returns a page by slug array (supports nested slugs like "services/web").

**Query Parameters:**
- `slug` (path parameter) - Array of slug segments

**Response:** Same as above.

---

### Items

#### Get All Items
```
GET /api/items
```
Returns all published items, sorted by order and creation date.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "string",
      "title": "string",
      "slug": "string",
      "description": "string",
      "icon": "string",
      "content": "string (JSON)",
      "isPublished": true,
      "order": 0,
      "navOrder": 0,
      "seoTitle": "string",
      "seoDescription": "string",
      "seoKeywords": "string",
      "ogImage": "string",
      "ogTitle": "string",
      "ogDescription": "string",
      "createdAt": "ISO date string",
      "updatedAt": "ISO date string"
    }
  ]
}
```

**Note:** Only returns published items for public access.

#### Get Item by ID
```
GET /api/items/id/[id]
```
Returns a single item by its ID.

**Query Parameters:**
- `id` (path parameter) - The item ID

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "string",
    "title": "string",
    "slug": "string",
    // ... same structure as above
  }
}
```

**Note:** Only returns published items for public access.

---

### Categories

#### Get All Categories
```
GET /api/categories
```
Returns all published categories, sorted by order and creation date.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "string",
      "title": "string",
      "slug": "string",
      "description": "string",
      "icon": "string",
      "content": "string (JSON)",
      "isPublished": true,
      "order": 0,
      "navOrder": 0,
      "seoTitle": "string",
      "seoDescription": "string",
      "seoKeywords": "string",
      "ogImage": "string",
      "ogTitle": "string",
      "ogDescription": "string",
      "createdAt": "ISO date string",
      "updatedAt": "ISO date string"
    }
  ]
}
```

**Note:** Only returns published categories for public access.

#### Get Category by ID
```
GET /api/categories/id/[id]
```
Returns a single category by its ID.

**Query Parameters:**
- `id` (path parameter) - The category ID

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "string",
    "title": "string",
    "slug": "string",
    // ... same structure as above
  }
}
```

**Note:** Only returns published categories for public access.

---

### Sections

#### Get Sections
```
GET /api/sections?pageId={id}&itemId={id}&categoryId={id}
```
Returns sections for a page, item, or category.

**Query Parameters:**
- `pageId` (optional) - Filter sections by page ID
- `itemId` (optional) - Filter sections by item ID
- `categoryId` (optional) - Filter sections by category ID

**Note:** At least one of `pageId`, `itemId`, or `categoryId` must be provided.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "string",
      "pageId": "string (optional)",
      "itemId": "string (optional)",
      "categoryId": "string (optional)",
      "type": "hero" | "item-list" | "category-list" | "stats" | "about" | "highlights" | "cta" | "footer" | "features" | "cards" | "portfolio" | "tools" | "blog" | "process" | "faq" | "logos",
      "content": {
        // Section-specific content object
      },
      "order": 0,
      "isActive": true,
      "createdAt": "ISO date string",
      "updatedAt": "ISO date string"
    }
  ]
}
```

**Note:** 
- Only returns active sections (`isActive: true`) for public access
- Only returns sections where the parent (page/item/category) is published

---

## Section Types

The following section types are available:

- `hero` - Hero section with title, description, and CTA
- `item-list` - List of items (formerly "services")
- `category-list` - List of categories (formerly "industries")
- `stats` - Statistics section
- `about` - About section
- `highlights` - Highlights/partnerships section
- `cta` - Call-to-action section
- `footer` - Footer section
- `features` - Features section
- `cards` - Cards section
- `portfolio` - Portfolio section
- `tools` - Tools/technologies section
- `blog` - Blog section
- `process` - Process section
- `faq` - FAQ section
- `logos` - Logos/partners section

---

## Error Responses

All endpoints return errors in the following format:

```json
{
  "success": false,
  "error": "Error message"
}
```

**Status Codes:**
- `200` - Success
- `400` - Bad Request
- `404` - Not Found
- `500` - Internal Server Error

---

## Example Usage

### Fetch Homepage
```javascript
// Get home page
const response = await fetch('https://admin.example.com/api/pages/home');
const { data: page } = await response.json();

// Get sections for home page
const sectionsResponse = await fetch(
  `https://admin.example.com/api/sections?pageId=${page._id}`
);
const { data: sections } = await sectionsResponse.json();
```

### Fetch Item Page
```javascript
// Get item by slug (you'll need to find ID first from /api/items)
const itemsResponse = await fetch('https://admin.example.com/api/items');
const { data: items } = await itemsResponse.json();
const item = items.find(i => i.slug === 'web-development');

// Get sections for item
const sectionsResponse = await fetch(
  `https://admin.example.com/api/sections?itemId=${item._id}`
);
const { data: sections } = await sectionsResponse.json();
```

---

## Environment Variables

The following environment variables should be set in the admin-control server:

- `FRONTEND_URL` - URL of the frontend application (for CORS)
- `MONGODB_URI` - MongoDB connection string

---

## Notes

1. All public GET endpoints automatically filter content to only return published items.
2. Admin users (with session cookies) can access unpublished content via the same endpoints.
3. All ObjectIds are serialized to strings in responses.
4. Sections are sorted by `order` field.
5. Items and categories are sorted by `order` and `createdAt` (descending).

