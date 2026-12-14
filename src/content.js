// Runs on x.com. Reads the posts on the current page and removes single items on request.

// Public token that the x.com web app itself sends; your login comes from cookies.
const BEARER = "AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA";

// Fallback operation IDs. X changes them, so current ones are looked up first.
const OPS = {
  DeleteTweet: "VaenaVgh5q5ih7kvyVjgtg",
  DeleteRetweet: "iQtK4dl5hBmXewYZuEOKVw",
  UnfavoriteTweet: "ZYKSe-w7KEslx3JhSIk5LA",
  DeleteBookmark: "Wlmlj2-xzyS1GN3a6cj-mQ",
};

const ACTIONS = {
  post: ["DeleteTweet", (id) => ({ tweet_id: id })],
  repost: ["DeleteRetweet", (id) => ({ source_tweet_id: id })],
  like: ["UnfavoriteTweet", (id) => ({ tweet_id: id })],
  bookmark: ["DeleteBookmark", (id) => ({ tweet_id: id })],
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let stopRequested = false;
let opsLookedUp = false;

// Which kind of item is this article on the current page, or null to ignore it.
function kindOf(article, author, me) {
  const has = (testId) => article.querySelector(`[data-testid="${testId}"]`);
  const path = location.pathname.toLowerCase();
  if (path === "/i/bookmarks") return has("removeBookmark") ? "bookmark" : null;
  if (path.endsWith("/likes")) return has("unlike") ? "like" : null;
  // On the Reposts tab only undo reposts, even of your own posts; never delete the original.
  if (path.endsWith("/reposts")) return has("unretweet") ? "repost" : null;
  if (author.toLowerCase() === me) return "post";
  return has("unretweet") ? "repost" : null;
}

// X removes off-screen posts from the page, so this runs after every scroll.
function harvest(me, seen, found) {
  let reached = null; // date of the lowest post on screen
  for (const article of document.querySelectorAll('article[data-testid="tweet"]')) {
    const time = article.querySelector("time");
    const link = time && time.closest("a");
    if (!link) continue; // ads have no timestamp link
    const [, author, , id] = new URL(link.href).pathname.split("/");
    seen.add(id);
    reached = time.dateTime;
    const kind = kindOf(article, author, me);
    if (!kind) continue;
    const text = article.querySelector('[data-testid="tweetText"]');
    found.set(`${kind}:${id}`, {
      kind,
      id,
      // For reposts, likes and bookmarks this is the original post's date.
      date: time.dateTime,
      text: text ? text.innerText : "",
    });
  }
  return reached;
}

// The button X shows under "Something went wrong" (English or Arabic interface).
function retryButton() {
  return [...document.querySelectorAll('[data-testid="primaryColumn"] button')]
    .find((b) => /^(retry|إعادة المحاولة)$/i.test(b.textContent.trim()));
}

// Minutes to wait before each retry, in a row.
const BACKOFF = [1, 2, 4, 8, 15, 15];

async function scan(me, kinds, after, before) {
  stopRequested = false;
  const seen = new Set();
  const found = new Map();
  let previous = 0;
  let retries = 0;
  let incomplete = false;
  window.scrollTo(0, 0);
  await sleep(2500);
  let lastNew = Date.now();
  // Give up after 25 seconds without a new post, to allow for slow loading.
  while (Date.now() - lastNew < 25000 && !stopRequested) {
    const reached = harvest(me.toLowerCase(), seen, found);
    if (seen.size > previous) {
      lastNew = Date.now();
      retries = 0;
    }
    previous = seen.size;
    const matched = [...found.values()]
      .filter((i) => kinds.includes(i.kind) && Date.parse(i.date) >= after && Date.parse(i.date) < before).length;
    chrome.runtime.sendMessage({ type: "progress", seen: seen.size, matched, reached }).catch(() => {});
    // X stopped loading, usually a rate limit: wait, then press its Retry button.
    if (retryButton()) {
      if (retries === BACKOFF.length) {
        incomplete = true;
        break;
      }
      const retryAt = Date.now() + BACKOFF[retries++] * 60000;
      chrome.runtime.sendMessage({ type: "progress", seen: seen.size, matched, reached, retryAt }).catch(() => {});
      while (Date.now() < retryAt && !stopRequested) await sleep(1000);
      const button = retryButton();
      if (button && !stopRequested) button.click();
      await sleep(3000);
      lastNew = Date.now();
      continue;
    }
    // Much bigger steps would skip posts, because X only draws those near the screen.
    window.scrollBy(0, window.innerHeight * 1.5);
    await sleep(600);
  }
  return { items: [...found.values()], incomplete };
}

async function lookUpOperationIds() {
  if (opsLookedUp) return;
  opsLookedUp = true;
  const urls = [...document.scripts].map((s) => s.src).filter((s) => /\/main\.[^/]*\.js/.test(s));
  for (const url of urls) {
    try {
      const code = await (await fetch(url)).text();
      for (const name of Object.keys(OPS)) {
        const match = code.match(new RegExp(`queryId:"([^"]+)",operationName:"${name}"`));
        if (match) OPS[name] = match[1];
      }
    } catch {
      // Keep the fallback IDs.
    }
  }
}

async function remove(kind, id) {
  await lookUpOperationIds();
  const csrf = document.cookie.match(/(?:^|; )ct0=([^;]+)/);
  if (!csrf) throw new Error("Not signed in to X");
  const [name, variables] = ACTIONS[kind];
  const response = await fetch(`/i/api/graphql/${OPS[name]}/${name}`, {
    method: "POST",
    credentials: "include",
    headers: {
      authorization: `Bearer ${BEARER}`,
      "content-type": "application/json",
      "x-csrf-token": csrf[1],
      "x-twitter-auth-type": "OAuth2Session",
      "x-twitter-active-user": "yes",
    },
    body: JSON.stringify({ variables: variables(id), queryId: OPS[name] }),
  });
  if (response.status === 429) {
    const reset = Number(response.headers.get("x-rate-limit-reset")) * 1000;
    return { retryAt: Math.max(reset, Date.now() + 60000) };
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = await response.json();
  if (body.errors) throw new Error(body.errors[0].message);
  return { removed: true };
}

// While the panel is working, grey out and blur the page. The panel holds a connection
// open for that long, so the cover also goes away if the panel is closed.
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "cover") return;
  const cover = document.createElement("div");
  cover.style.cssText = "position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;" +
    "justify-content:center;background:rgba(90,100,110,.45);backdrop-filter:blur(4px);";
  const note = document.createElement("div");
  note.textContent = "PostSweep is working. Watch the side panel.";
  note.style.cssText = "background:#fff;color:#0f1419;padding:14px 22px;border-radius:14px;" +
    "font:600 16px system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.25);";
  cover.append(note);
  document.documentElement.append(cover);
  port.onDisconnect.addListener(() => cover.remove());
});

chrome.runtime.onMessage.addListener((message, _sender, reply) => {
  if (message.type === "ping") {
    const profile = document.querySelector('a[data-testid="AppTabBar_Profile_Link"]');
    reply({ handle: profile ? profile.getAttribute("href").slice(1) : null });
  } else if (message.type === "stop") {
    stopRequested = true;
    reply({});
  } else if (message.type === "scan") {
    scan(message.handle, message.kinds, message.after, message.before).then(reply, (e) => reply({ error: e.message }));
    return true; // reply later
  } else if (message.type === "remove") {
    remove(message.kind, message.id).then(reply, (e) => reply({ error: e.message }));
    return true;
  }
});
