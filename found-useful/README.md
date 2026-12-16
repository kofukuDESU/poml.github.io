# Found Useful

A personal, ad-free index of everything worth keeping: tools, learning resources, books, settings, and notes to yourself.
It is a static site. There is no build step, no database, and no tracking. GitHub is the CMS.

  * One file holds the content: `data/entries.json`
  * Add, edit, or delete an entry by editing that file on GitHub
  * Search, tag filters, and a dark / light / AMOLED theme
  * Free to host on GitHub Pages, forever

---

## 1. See it locally first

~~~
cd found-useful
python3 -m http.server 8000
~~~

Then open http://localhost:8000 in a browser. A local server is required because the browser
fetches the content file over HTTP; opening the HTML file directly will not work.

## 2. Publish it to GitHub Pages

### Option A - the web interface (5 minutes, no terminal)

1. On GitHub, click **New repository**. Name it anything, e.g. `found-useful`. Make it **public**.
   Do **not** tick "Add a README" - you already have one.
2. On the new repo page, click **uploading an existing file**.
3. Drag the whole `found-useful` folder in (drag the folder itself so the paths stay correct).
4. Click **Commit changes**.
5. Go to **Settings -> Pages**, set **Source** to *Deploy from a branch*, branch `main`, folder `/ (root)`, and save.
6. Wait one to two minutes. Your site is live at `https://YOUR_USER.github.io/REPO_NAME/`.

### Option B - one command from the terminal

~~~
cd found-useful
chmod +x publish.sh
./publish.sh --owner YOUR_GITHUB_USER --repo YOUR_REPO_NAME --token ghp_xxxxxxxx
~~~

The token needs the `public_repo` scope. The script creates the repository, pushes the files,
and switches on GitHub Pages for you.

### Option C - plain git

~~~
cd found-useful
git init
git add -A
git commit -m "First commit"
git branch -M main
git remote add origin https://github.com/YOUR_USER/REPO_NAME.git
git push -u origin main
~~~

Then enable Pages as in step 5 of Option A.

## 3. Add, edit, delete

Open `data/entries.json` on GitHub, click the pencil icon, change what you need, and commit.
The site updates roughly 30 seconds later.

### Add an entry

Paste one object into the `"entries": [ ... ]` array:

~~~
    {
      "title": "Obsidian",
      "url": "https://obsidian.md",
      "category": "tools",
      "tags": ["notes", "local-first", "markdown"],
      "note": "Plain-text notes in a folder I own. No lock-in.",
      "free": true,
      "date": "2026-12-13"
    }
~~~

Or use the built-in helper: open `/add.html` on your published site, fill in the form, copy the
generated snippet, and paste it into the same array.

### Edit an entry

Change any field in place. The entry keeps its position in the list.

### Delete an entry

Delete the whole object, including the comma that follows it. A trailing comma is tolerated,
so a forgotten comma will not break the site.

### Add a new category

Add it to the `"categories"` array at the top of the file:

~~~
    { "id": "coffee", "name": "Coffee", "icon": "☕", "blurb": "Where to get a good cup." }
~~~

Then use `"category": "coffee"` on your entries. If you forget to declare it, the entry still
appears under a plain section named after the id.

## 4. Entry fields

| Field      | Required | What it does                                                            |
| ---------- | -------- | ----------------------------------------------------------------------- |
| `title`    | yes      | The name of the thing, and the label of the link                        |
| `url`      | no       | Where it lives. Leave empty for a note to yourself                      |
| `category`| yes      | Which section it belongs to (matches a category id)                     |
| `tags`    | no       | Filter chips. Comma separated                                           |
| `note`    | no       | One line on why it is useful to you                                      |
| `free`    | no       | `true` shows a small "free" badge                                      |
| `date`    | no       | When you found it, `YYYY-MM-DD`                                         |

## 5. Make it yours

Everything about the identity of the site sits at the top of `data/entries.json`:

~~~
  "site": {
    "title": "Found Useful",
    "tagline": "A personal index of the things that actually helped.",
    "repo": "YOUR_USER/REPO_NAME",
    "branch": "main",
    "path": "data/entries.json",
    "author": "Your name",
    "footer": "No ads. No trackers. Just links I wanted to keep."
  }
~~~

Fill in `repo` with `YOUR_USER/REPO_NAME` and the pencil icon in the header becomes a
one-click shortcut to editing the content file.

Colours live in `assets/style.css` at the top, as CSS variables for each theme
(`--accent`, `--bg`, `--text`, and so on). Change `--accent` to restyle the whole site.

## 6. Handy features

| Feature          | How                                                                    |
| ---------------- | ---------------------------------------------------------------------- |
| Search           | Press `/` anywhere, or click the box. Matches title, note, and tags. |
| Filter by tag    | Click any `#tag` chip, or any tag on an entry.                        |
| Clear            | Press `Esc`, or use the clear button in the empty state.               |
| Theme            | The header button cycles dark -> light -> AMOLED (true black).          |
| Copy as Markdown | The sidebar button copies the visible list as Markdown for your notes.  |
| Share a view     | Search and tag filters stay in the URL, so you can share a link.        |
| Copy a link      | Hover an entry and press *copy link*.                                   |

## 7. Notes

  * The site loads no fonts, no scripts, and no trackers from other servers. Everything is served
    from your own repository.
  * The JSON file tolerates `//` comments and trailing commas, so a small mistake rarely breaks
    the site. If the file really is broken, the page shows a clear message instead of a blank screen.
  * Only link to things you have the right to link to: free and legal resources, your own
    content, or things explicitly published for sharing.
  * The code is yours. The entries are yours. Keep a copy of `data/entries.json` somewhere safe -
    it is the only file that matters.

## 8. Layout

~~~
found-useful/
  index.html          the site
  add.html            the entry helper form
  assets/
    style.css         all styling and themes
    app.js            search, filtering, rendering
  data/
    entries.json      your content
  .nojekyll           tells GitHub Pages to serve the files as they are
  publish.sh          optional one-command publish
~~~
