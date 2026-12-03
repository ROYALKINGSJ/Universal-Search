# Campus Desk · MAHE Bengaluru

A responsive, student-built resource directory, ready for a **public GitHub repository and free GitHub Pages hosting**. Includes Previous Year Papers (paper.shrit.in) and Sanskar's Attendance Manager.

Link : [https://royalkingsj.github.io/Universal-Search](https://royalkingsj.github.io/Universal-Search/)

## Get it online

1. Extract this ZIP. Open the `mahe-campus-hub` folder.
2. Create a **public** GitHub repository, for example `campus-desk`, with the default branch named `main`.
3. Upload the **contents** of this folder into the repository root. `index.html`, `src`, `links`, `scripts`, `tests`, and `.github` must be at the top level, not inside another `mahe-campus-hub` folder.
4. **Important:** `.github` is a hidden folder on macOS. Press **Command + Shift + .** in Finder to show it. If GitHub's upload misses it, use **Add file → Create new file**, name it `.github/workflows/deploy.yml`, and paste the contents of the supplied file.
5. In the repository, open **Settings → Pages → Build and deployment → Source**, and select **GitHub Actions**.
6. Open **Actions → Build and deploy campus hub → Run workflow → main → Run workflow**. If Actions asks to be enabled, enable them first. The initial push might have failed before you enabled Pages; running the workflow again resolves that setup issue.
7. When the build and deploy jobs turn green, open the URL shown in **Settings → Pages**, usually `https://YOUR-USERNAME.github.io/campus-desk/`.

No npm install, paid hosting, database, personal access token, or secret is required. The workflow uses GitHub's automatically supplied token and Pages permissions. It has been configured for `main`; if your default branch is different, change `.github/workflows/deploy.yml` accordingly.

GitHub documentation: https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages

## Add another resource — no homepage editing

Create a folder inside `links`, such as `links/notes`, containing a plain text file named **`resource.json`**:

```json
{
  "name": "Class Notes",
  "url": "https://your-real-link.example/",
  "description": "Find notes and revision material for your classes.",
  "category": "Academics",
  "tags": ["Notes", "Revision"],
  "icon": "book",
  "color": "blue",
  "credit": "By your name",
  "action": "Read notes",
  "order": 3,
  "featured": false,
  "enabled": true
}
```

Replace the example URL with your actual resource link. The file is JSON: keep double quotes, use commas between fields, and do not add a trailing comma or comments. Ensure the filename is `resource.json`, not `resource.json.txt`. On macOS TextEdit, use **Format → Make Plain Text** and disable smart quotes, or create the file directly on GitHub.

**Easiest GitHub-only method:** choose **Add file → Create new file**, type `links/notes/resource.json`, paste the details, and commit to `main`.

After every commit to `main`, GitHub Actions scans **all nested folders** inside `links`, validates each `resource.json`, builds the complete directory, and publishes it. New categories and resource counts are automatic. Refresh the site after the workflow finishes. There is no manually maintained list of resource folders.

### How the automatic discovery works

GitHub Pages serves static files; a browser cannot enumerate arbitrary folders on it. The included workflow discovers your folders **at deployment time**, then embeds the resource list in the HTML. Search and filters run immediately in the browser. Visitors do not make GitHub API requests, so the site does not depend on GitHub API rate limits or a hardcoded repository name.

This gives you the requested **add folder → add details file → resource appears** workflow. Changes appear after a successful deployment, not instantly while files are being uploaded. There is no application-level limit on resource count, but GitHub's hosting limits and browser performance still apply.

### Available fields

| Field | Required | Meaning |
| --- | --- | --- |
| `name` | Yes | Card title |
| `url` | Yes | Complete `https://` or `http://` URL |
| `description` | Yes | Short explanation |
| `category` | No | Filter label; new labels are created automatically; defaults to General |
| `tags` | No | Array of searchable labels; defaults to none |
| `icon` | No | `papers`, `calendar`, `book`, `link`, `code`, or `globe`; defaults to link |
| `color` | No | `orange`, `green`, `blue`, or `purple`; defaults to orange |
| `credit` | No | Creator credit; defaults to the destination hostname |
| `action` | No | Link text; defaults to Open resource |
| `order` | No | Lower numbers appear first; defaults to 100 |
| `featured` | No | Shows a Desk Essential badge; defaults to false; ordering still uses order |
| `enabled` | No | Set to false to hide a resource; defaults to true |

The stable bookmark ID comes from the resource's folder path. Editing a title or URL preserves bookmarks; renaming its folder makes it a new bookmark identity. One `resource.json` describes one resource. Other filenames are ignored. A ready-to-copy example is included at `examples/resource.json`; this folder is outside `links` and is not published as a resource.

## Edit, hide, or remove

- **Edit:** change a resource's JSON file and commit.
- **Hide:** set `"enabled": false` and commit.
- **Remove:** delete its `resource.json` or its folder and commit.
- **Reorder:** change `order`. Ties sort by resource name.
- **Change the design:** edit `src/index.html`, `src/styles.css`, or `src/app.js`. Root `index.html` is generated and will be overwritten by the build.

Invalid JSON, unsafe URL schemes, or incorrect field types fail the build with the file name in the Actions log. Your previously deployed site remains live until a valid build succeeds.

## Preview locally

Open the included **`index.html`** directly in a browser for a working preview of the starter site. It contains the CSS, JavaScript, and resource data. Fonts load from Google Fonts when available and fall back to system fonts when offline. The illustrations are inline SVG/CSS, with no external image dependencies.

After changing resource files or source files, regenerate the preview with Python 3.10 or newer:

```bash
python3 scripts/build.py
```

For a more faithful local browser preview, run:

```bash
python3 -m http.server 8000 --directory _site
```

Then open http://localhost:8000. Bookmark persistence is most reliable over HTTP(S); browsers can restrict storage for directly opened files.

Run build tests with:

```bash
python3 -m unittest discover -s tests -v
```

## Project files

| Path | Purpose |
| --- | --- |
| `index.html` | Generated, immediately usable preview |
| `links/**/resource.json` | Resource details you maintain |
| `src/index.html` | Page template |
| `src/styles.css` | Responsive styling and themes |
| `src/app.js` | Search, category filters, bookmarks, and dialog |
| `scripts/build.py` | Validates metadata and builds the static site |
| `.github/workflows/deploy.yml` | Builds and publishes after commits to main |
| `tests/test_build.py` | Resource discovery and input validation tests |
| `examples/resource.json` | Copyable metadata example |
| `_site/` | Generated deployment output; excluded from Git |

The workflow regenerates root `index.html` in its temporary checkout but does not commit it back. The hosted site is always built fresh; the root preview in your repository stays at its last locally generated version. Use **GitHub Actions** as the Pages source, not “Deploy from a branch,” to get automatic folder discovery.

## Included behaviour

- Mobile and desktop layouts; light and dark themes.
- Search names, descriptions, categories, tags, and creator credits. Press `/` to focus search.
- Category filters plus Saved resources.
- Saved resources and theme preference stored in this browser only. No account, server-side tracking, or cross-device sync. If browser storage is blocked, saving works for the current visit.
- External links open in new tabs with `noopener noreferrer`.
- Accessible labels, keyboard navigation, visible focus, dialog Escape support, reduced-motion handling, and no-results states.
- Resource text is rendered as text, and embedded JSON is escaped to prevent metadata from inserting HTML or scripts.
- Basic links remain available when JavaScript is disabled.

This directory links to the existing PYQ and attendance sites. It does not duplicate their tools, import student attendance, or assume an attendance policy. It is not an official MAHE website. The attendance URL was transcribed from the supplied screenshot; verify its availability after deployment.
