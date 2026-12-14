# Chrome Web Store listing

Copy each part into the matching field of the developer dashboard.

## Store listing

**Summary** (taken from the manifest): Preview and delete your old posts, reposts, likes and bookmarks on X.

**Description:**

PostSweep cleans up your own old activity on X.

- Pick a date range and what to clean: posts, replies, quotes, reposts, likes, bookmarks.
- Preview first. Nothing is removed until you confirm.
- Untick anything you want to keep.
- Delete in small batches, with a Stop button.
- Everything runs in your browser. No server, no tracking.

Good to know: deleting is permanent. X does not allow automation, so your account could be
limited or suspended. For reposts, likes and bookmarks the date is the original post's date.
The oldest items may be out of reach.

PostSweep is not affiliated with or endorsed by X Corp.

**Category:** Tools
**Language:** English

**Graphics:** store icon `src/icons/icon128.png`, plus at least one 1280x800 screenshot.

## Privacy

**Single purpose:** Preview and delete the user's own old activity on X.

**sidePanel:** Shows the controls and preview list beside the X page.

**storage:** Saves the username, cutoff date and preview list in the browser.

**Host permission (x.com):** Reads the user's own items from X pages and sends the delete
requests the user confirms.

**Remote code:** No.

**Data usage:** tick "Website content" (post text) and "Authentication information" (the X
session cookie). Both are used in the browser only. Tick all three certifications.

**Privacy policy URL:** https://github.com/mhewedy/PostSweep/blob/main/PRIVACY.md

## Distribution

**Visibility:** Unlisted (only people with the link can install it).
