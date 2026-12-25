# Hmk8386's website

Hmk8386's personal website.

- Website: https://hmk.us.ci
- GitHub: https://github.com/hmk8386
- Repo: https://github.com/hmk8386/hmk8386.github.io

## Development

Built with [Vite](https://vite.dev/) and deployed on [Vercel](https://vercel.com/).

```bash
npm install
npm run dev      # Start local Vite dev server (frontend only)
npx vercel dev   # Run both Vite and api/ functions locally
npm run build    # Build for production into dist/
npm run preview  # Preview the production build locally
```

Optional Vercel environment variables:
- `GITHUB_TOKEN`: increases GitHub API rate limit for `/api/github-stats`.
- `GITHUB_USERNAME`: overrides the default `hmk8386` username.

## Project tree

```text
.
├── api/
│   └── github-stats.js     # Vercel Function proxying & caching GitHub stats
├── index.html              # Main entry page
├── vite.config.js          # Vite configuration
├── vercel.json             # Vercel deployment configuration
├── public/                 # Static files served as-is
│   └── assets/
│       ├── img/            # Images & favicon (stable URLs for OG tags)
│       └── js/libs/        # Vendor globals (jQuery, fuiToast)
└── src/                    # Bundled source files
    ├── main.js             # Entry module
    ├── css/                # Stylesheets & custom cursors
    └── js/                 # App scripts & addons
```

## License

This project is licensed under the **GNU General Public License v3.0 (GPLv3)** — SPDX: `GPL-3.0-only`.

Copyright (C) 2026 Hmk8386.

You are free to use, study, modify, and redistribute this project under the terms of the GPLv3. If you distribute a modified version or derivative work, you must release its source code under the same GPLv3 license. See the full license text in [`LICENSE`](./LICENSE) or at https://www.gnu.org/licenses/gpl-3.0.html.
