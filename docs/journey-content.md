# Professional journey content

The data lives in `src/data/journey.js`. After changes, run `node scripts/render-journey.mjs`, then run the tests and production build. The generated chapter is static HTML, so experiences and links remain readable without JavaScript. Only records with both `published: true` and `verified: true` are included; verify claims against reliable records before enabling them.

## Experiences, milestones and programmes

Add an entry to `experiences` with a stable unique `id`, `category`, `title`, `summary`, `published` and `verified`. An organization can be referenced by its ID; optional fields include `role`, `period`, `details` and `projectIds`. Treat programmes and milestones as experiences, using an appropriate category. Use verified periods and outcomes only. Set `published: false` to hide an entry. Avoid assuming the user was an employee where a different relationship applies.

```js
{ id: 'example-programme', category: 'Education', title: 'Programme name',
  summary: 'An accurate description.', published: false, verified: false }
```

## Organisations and projects

Add a unique `id`, `name` and accurate `relationship` to `organizations`; an existing local `logo` is optional. Add projects to `journeyProjects` with a unique ID, title, existing image, descriptive alt text and verified URL. Link experience records using `organization` and `projectIds`. Organisation disclosures link to their associated experiences. A project’s link and screenshot are displayed only in the project showcase.

## Authentic photographs

Place approved image files in `public/images/journey/`, using descriptive names and appropriate subfolders as needed. Reuse existing assets where possible. Add a `photos` array to the relevant experience:

```js
photos: [{ src: '/images/journey/education/workshop.webp',
  alt: 'Participants using laptops during a workshop',
  caption: 'Technology workshop', date: '2025', location: 'Lagos',
  width: 1200, height: 800, approved: true }]
```

Use actual image dimensions, accurate captions, useful alt text and a web-optimised image. Date and location are optional. Each approved image becomes part of the memory wall and links back to its associated experience through its caption. For multiple images, add more array items; without valid images the wall is omitted. Unpublished or unverified experiences, unapproved images, invalid paths and files absent from `public` are excluded. A normal image link remains usable without JavaScript; with JavaScript, the lightbox provides previous/next, keyboard, touch and Escape controls. The same optimised image is used for the thumbnail and viewer, and thumbnails are lazy-loaded; choose image dimensions that balance clarity and file size.

The nature and dates of any additional Liberty Fellowship, NSE, Oracle TEK, Esi Ayo, PACF, UCJ, CADETI, Skill Up Ota, mentorship or research involvement require confirmation before adding unsupported detail. Existing site data is not independent proof that ongoing roles are current.
