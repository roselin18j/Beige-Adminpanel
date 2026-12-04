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

## Backend API contract
The admin CMS uses routes registered in `Backend/routes/adminRoute.js` under the `/admin` prefix:

- `GET /admin/landing-page`, `PUT /admin/landing-page` with `{ sections: [...] }`
- `GET /admin/get-banners`, `POST /admin/create-banner`, `PUT /admin/update-banner/:id`, `DELETE /admin/delete-banner/:id`
- `GET /admin/get-blogs?search=...`, `POST /admin/create-blog`, `PUT /admin/update-blog/:id`, `DELETE /admin/delete-blog/:id`
- `GET /admin/get-pages`, `POST /admin/create-page`, `PUT /admin/update-page/:id`
- `GET /admin/get-media?search=...`, `POST /admin/upload-media` (multipart field `image`), `DELETE /admin/delete-media/:id`

The shared Axios client uses `REACT_APP_API_BASE_URL` (default `http://localhost:4000/admin`) and sends the admin session cookie.

## Notes
- Blog and static page content use a textarea so this works without an additional editor dependency. Replace it with TipTap/React Quill if you need rich text formatting.
- Banner image fields accept Cloudinary URLs. The Media Library upload expects your backend to upload the selected file to Cloudinary and return/save the resulting URL.
- The landing page builder uses up/down controls rather than an external drag-and-drop package.
