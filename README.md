# PostSweep

A Chrome/Edge extension that previews and deletes your own old activity on X, using
the X sign-in already in your browser.

## Scope

Included: posts, replies, quote posts, reposts, likes, bookmarks.
Left out on purpose: following, lists, direct messages, blocks and mutes.

## Install

1. Open `chrome://extensions` (or `edge://extensions`).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and pick the `src` folder (or the unzipped release).

## Use

1. Open x.com, signed in, and click the PostSweep icon to open the side panel.
2. Enter your handle and the cutoff date, and tick the types.
3. Click **Preview**. Keep the X tab visible while it scrolls. Nothing is removed.
4. Untick anything you want to keep.
5. Click **Delete**, choose how many (50 by default) or all. The oldest go first.
6. The first time, delete a few and check on X that they are gone (especially reposts).

Closing the side panel stops the work. The preview list is saved.

## Limits

- X does not allow this kind of automation, so your account could be limited or suspended.
- It uses X's internal, undocumented API, which can change at any time.
- For reposts, likes and bookmarks the date is the original post's date.
- X only lets you scroll back so far, so the oldest items may be missed. Preview again
  after deleting to see whether more appear.
- Deleting is permanent.
- It sends requests only to X.

## Release

Push a tag such as `v0.1.0`. GitHub Actions zips the extension and attaches it to a release
that friends can download.
