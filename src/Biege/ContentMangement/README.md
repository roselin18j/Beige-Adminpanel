# Beige CMS Frontend

## Files
- `ContentManagement.jsx`: parent page; connects all five CMS tabs.
- `LandingPageBuilder.jsx`: homepage section order, enable/disable and editable section text.
- `Banners.jsx`: banner CRUD and scheduling fields.
- `BlogManagement.jsx`: blog CRUD, tags, SEO and draft/publish/schedule status.
- `StaticPages.jsx`: About, FAQ, Privacy Policy, Terms, Shipping, Returns and AI Disclaimer.
- `MediaLibrary.jsx`: image upload, search, preview, copy URL and delete.
- `cmsStyles.js`: shared styles, helpers, modal and table card.

## Integration
Copy these files into the same admin feature folder, for example:
`src/pages/Admin/ContentManagement/`

Update relative import paths if your folder structure differs. Each feature imports your existing:
`../../AxiosServices/apiCall`

Add the parent component to your admin route/sidebar:
`<ContentManagement />`

## API contract used by this frontend
The backend routes below are assumed by the UI. Change the URL strings in the relevant component if your backend uses different paths.

- `GET content/landing-page`
- `PUT content/landing-page` with `{ sections: [...] }`
- `GET content/banners`, `POST content/banners`, `PUT content/banners/:id`, `DELETE content/banners/:id`
- `GET content/blogs?search=...`, `POST content/blogs`, `PUT content/blogs/:id`, `DELETE content/blogs/:id`
- `GET content/pages`, `POST content/pages`, `PUT content/pages/:id`
- `GET content/media?search=...`, `POST content/media/upload` (multipart field `image`), `DELETE content/media/:id`

The endpoints are frontend assumptions, not verified existing backend routes. The code expects API responses to return arrays directly or under `data`, `items`, `banners`, `blogs`, `pages`, `sections`, or `media`.

## Notes
- Blog and static page content use a textarea so this works without an additional editor dependency. Replace it with TipTap/React Quill if you need rich text formatting.
- Banner image fields accept Cloudinary URLs. The Media Library upload expects your backend to upload the selected file to Cloudinary and return/save the resulting URL.
- The landing page builder uses up/down controls rather than an external drag-and-drop package.
