# 🧹 PostSweep

### Delete your old posts, reposts, likes and bookmarks on X (Twitter)

Pick the dates. Look at what's there. Delete what you choose.

✅ Free  ✅ No programming  ✅ Chrome or Edge, on a **computer** (not a phone)

> ⚠️ **Read this first**
> - **Deleted means gone forever.**
> - X doesn't like automatic tools. **Your account could be limited or suspended.**

**[Part 1: Install](#part-1--install-only-once)** · **[Part 2: Find](#part-2--find-your-old-posts)** ·
**[Part 3: Delete](#part-3--delete)** · **[Problems?](#-problems)**

---

## Part 1 · Install (only once)

### Step 1. Download

👉 **[Click here to download PostSweep](https://github.com/mhewedy/PostSweep/releases/latest/download/post-sweep.zip)**

### Step 2. Unzip

Open your **Downloads** folder. **Right-click** `post-sweep.zip`, choose **Extract All…**, then
click **Extract**.

<img src="docs/images/install-1-unzip.svg" width="720" alt="Right-click the zip file, choose Extract All, and you get a post-sweep folder">

> 📌 Keep the new folder. If you delete or move it, PostSweep stops working.

### Step 3. Add it to Chrome

1. Copy this, paste it in the address bar, and press **Enter**:
   ```
   chrome://extensions
   ```
   *(Using Edge? Type `edge://extensions`)*
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked**, choose the `post-sweep` folder, click **Select Folder**.

<img src="docs/images/install-2-load.svg" width="720" alt="Turn on Developer mode, then click Load unpacked">

### Step 4. Keep the icon visible

<img src="docs/images/install-3-pin.svg" width="720" alt="Click the puzzle icon, then the pin next to PostSweep">

🎉 **Installed!**

---

## Part 2 · Find your old posts

Go to [x.com](https://x.com), sign in, and click the PostSweep icon <img src="src/icons/icon16.png" alt="PostSweep icon">.
A panel opens on the side.

<img src="docs/images/search.jpg" width="560" alt="The panel: 1 your username, 2 the dates, 3 what to look for, 4 Preview">

| | What to do |
|---|---|
| **1** | Check your username (without `@`) |
| **2** | Pick **From** and **To**. Leave From as **The beginning** to get everything up to To |
| **3** | Choose what to look for. **✓ = yes** |
| **4** | Click **Preview** |

### Now wait ☕

The page scrolls **by itself**. That's normal.

<img src="docs/images/progress.jpg" width="560" alt="The panel shows which step it is on and how many items it found">

- Keep the X tab open and the panel open.
- It can take a long time.
- **Preview never deletes anything.**
- Tired of waiting? Click **Stop**. What was found stays.

### Where does PostSweep look, and which date counts?

> 📝 **Note:** only items between **From** and **To** are listed. For reposts, likes and
> bookmarks, the date is when the **original post** was written, not when you reposted, liked or
> saved it. Example: a 2021 post you liked last week counts as 2021.
>
> A short date range makes **Posts** faster. The other three always scroll the whole tab.

| You tick | It normally looks at | **Deep scan** also looks at |
|---|---|---|
| Posts | X search | Your profile's **Replies** tab |
| Reposts | Your profile's **Reposts** tab | Your profile's **Replies** tab |
| Likes | Your profile's **Likes** tab | Nothing extra |
| Bookmarks | Your **Bookmarks** page | Nothing extra |

**Deep scan** is for posts and reposts that the normal way missed. It is slow, because it scrolls
your whole profile.

---

## Part 3 · Delete

### Step 1. Keep what you like

**Untick** anything you want to keep. **Open ↗** shows it on X.

<img src="docs/images/list.jpg" width="560" alt="A list of posts. The unticked one is faded and will be kept">

Then click **Delete…**

### Step 2. Try 5 first

Type **5** and click **Delete 5**.

<img src="docs/images/delete.jpg" width="440" alt="A box asking how many to delete">

### Step 3. Check, then delete the rest

Look on X: are those 5 gone? 👍 Click **Delete…** again, then **Delete all**.

The oldest go first. Many items take **hours**, so keep the computer awake. You can stop and
continue another day.

---

## ❓ Problems?

| What you see | What to do |
|---|---|
| X says **"Something went wrong"** | Just wait. PostSweep tries again by itself |
| **Cut off by X** | Wait a while, then click **Preview** again |
| Some old posts are missing | Delete what you have, then **Preview** again. Or tick **Deep scan** (slower) |
| A repost or like shows an old date | That's when the original post was written |
| I want to start over | Click **Clear** (this deletes nothing on X) |
| Nothing happens | Refresh the X page, close the panel, open it again |
| Still broken | [Tell us](https://github.com/mhewedy/PostSweep/issues) |

**Update:** download again, unzip over the old folder, then click **↻** on PostSweep in
`chrome://extensions`.

**Remove:** click **Remove** on PostSweep in `chrome://extensions`.

**Privacy:** everything stays on your computer. PostSweep only talks to X and never asks for
your password. [Privacy policy](PRIVACY.md).

**Never deleted:** people you follow, lists, direct messages, blocks and mutes.

---

<details>
<summary>For developers</summary>

The extension is in [`src`](src). Load that folder with **Load unpacked**. It uses X's internal,
undocumented API, which can change at any time.

Every push to `main` publishes a release with the zip, so the download link is always the
latest. Pushing a tag such as `v0.2.0` also sends that version to the Chrome Web Store, once
that is set up. Web Store publishing is described in [`store/listing.md`](store/listing.md).

PostSweep is not affiliated with or endorsed by X Corp.
</details>
