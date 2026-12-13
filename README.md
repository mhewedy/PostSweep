# PostSweep

**Delete your old posts, reposts, likes and bookmarks on X (Twitter).**

You pick a date, PostSweep shows you everything older than it, and you choose what to delete.
It works in Chrome or Edge on a computer (not on a phone). It's free, and you don't need to
know any programming.

> **Before you start**
> - **Deleting is permanent.** Nothing can bring a deleted post back.
> - **X doesn't allow automated tools**, so your account could be limited or suspended. Use it
>   at your own risk.

## 1. Install (once, about 2 minutes)

1. **[Download post-sweep.zip](https://github.com/mhewedy/PostSweep/releases/latest/download/post-sweep.zip)**.
2. Find the file in your **Downloads** folder. Right-click it, choose **Extract All**, then
   **Extract**. You now have a `post-sweep` folder.
   *Move it somewhere you'll keep it. If you delete or move it later, PostSweep stops working.*
3. In Chrome, type `chrome://extensions` in the address bar and press Enter.
   (In Edge, type `edge://extensions`.)
4. Turn on **Developer mode** (a switch, usually at the top right). This only lets you add an
   extension from a folder.
5. Click **Load unpacked**, choose the `post-sweep` folder and click **Select Folder**.
6. Click the puzzle icon 🧩 next to the address bar, then the pin 📌 next to **PostSweep**.

## 2. Find your old posts

1. Open [x.com](https://x.com) and sign in as usual.
2. Click the blue **PostSweep** icon. A panel opens on the side.
3. Check **Your handle** (your username, without the `@`).
4. Click **Older than** and pick a date. There are shortcuts such as **1 year ago**.
5. Choose what to look for: **Posts** (includes replies and quotes), **Reposts**, **Likes**,
   **Bookmarks**. A ✓ means it's selected.
6. Click **Preview**.

The page now scrolls by itself. **This is normal.** Leave the X tab open in front of you, and
don't close the panel. It can take from a few minutes to much longer.

**Preview never deletes anything.** You can press **Stop** at any time and keep what was found.

## 3. Delete

1. Look through the list. **Untick anything you want to keep.** **Open ↗** shows the post on X.
2. Click **Delete…**.
3. The first time, type **5** and click **Delete 5**.
4. Check on X that those are really gone.
5. Click **Delete…** again and choose how many, or **Delete all**.

The oldest are deleted first. Large amounts take hours, so keep the computer awake and the
panel open. You can stop and continue another day; the list is remembered.

## Common questions

**X says "Something went wrong. Try reloading."**
X is asking you to slow down. PostSweep waits and tries again by itself. If it says
**Cut off by X**, wait a while and click **Preview** again.

**Some old posts are missing from the list.**
X doesn't always show everything. After deleting, click **Preview** again to find more. You can
also tick **Deep scan**, which is slower.

**The date on a repost, like or bookmark looks old.**
It's the date the original post was written, not the day you reposted, liked or saved it.

**How do I start over?**
Click **Clear**. This only empties the list in the panel. Clicking **Preview** also starts a
new list.

**Nothing happens, or I see errors.**
Refresh the X page, close the panel and open it again. If deleting still fails, X may have
changed something: [report the problem](https://github.com/mhewedy/PostSweep/issues).

**How do I update?**
Download the new zip, extract it over your old `post-sweep` folder, then click the round
arrow ↻ on PostSweep in `chrome://extensions`.

**How do I remove it?**
Open `chrome://extensions` and click **Remove** under PostSweep.

**Is my data safe?**
Everything stays in your browser. PostSweep talks only to X and never asks for your password.
See the [privacy policy](PRIVACY.md).

**What doesn't it delete?**
Who you follow, lists, direct messages, blocks and mutes.

---

## For developers

The extension is in [`src`](src). Load that folder with **Load unpacked**. It uses X's internal,
undocumented API, which can change at any time.

To publish a release, push a tag such as `v0.1.0`. GitHub Actions zips the extension and
attaches it to a release. Web Store publishing is described in
[`store/listing.md`](store/listing.md).

PostSweep is not affiliated with or endorsed by X Corp.
