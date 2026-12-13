const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DELAY_MS = 2000;

let items = []; // the preview list; kept in storage so you can carry on later
let tabId = null;
let stopRequested = false;
let confirming = false;

const status = (text) => ($("status").textContent = text);
const send = (message) => chrome.tabs.sendMessage(tabId, message);
const chosenKinds = () =>
  [...document.querySelectorAll('input[name="kind"]:checked')].map((box) => box.value);

async function activeTabId() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab.id;
}

// Load a page in the tab and wait until the content script answers.
async function open(url) {
  await chrome.tabs.update(tabId, { url });
  await sleep(1000);
  for (let attempt = 0; attempt < 40; attempt++) {
    const tab = await chrome.tabs.get(tabId);
    if (tab.status === "complete") {
      try {
        return await send({ type: "ping" });
      } catch {
        // Content script not ready yet.
      }
    }
    await sleep(500);
  }
  throw new Error("The X page did not load");
}

function pagesFor(kinds, handle, cutoff, deep) {
  const pages = [];
  if (kinds.includes("post")) {
    // Search starts right at the cutoff date, so newer posts are never scrolled through.
    const query = encodeURIComponent(`from:${handle} until:${cutoff}`);
    pages.push(`https://x.com/search?q=${query}&src=typed_query&f=live`);
  }
  if (kinds.includes("repost")) pages.push(`https://x.com/${handle}/reposts`);
  // The profile starts at today: slow, but can find items the pages above miss.
  if (deep && (kinds.includes("post") || kinds.includes("repost"))) {
    pages.push(`https://x.com/${handle}/with_replies`);
  }
  if (kinds.includes("like")) pages.push(`https://x.com/${handle}/likes`);
  if (kinds.includes("bookmark")) pages.push("https://x.com/i/bookmarks");
  return pages;
}

function save() {
  return chrome.storage.local.set({
    items,
    handle: $("handle").value.trim(),
    cutoff: $("cutoff").value,
  });
}

function render() {
  $("list").replaceChildren(...items.map((item) => {
    const row = document.createElement("li");

    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = item.selected;
    box.onchange = () => {
      item.selected = box.checked;
      resetDelete();
      save();
    };

    const badge = document.createElement("span");
    badge.className = `badge ${item.kind}`;
    badge.textContent = item.kind;

    const link = document.createElement("a");
    link.href = `https://x.com/i/status/${item.id}`;
    link.target = "_blank";
    link.textContent = "Open ↗";

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.append(badge, item.date.slice(0, 10), link);

    const text = document.createElement("p");
    text.dir = "auto";
    text.textContent = item.text.slice(0, 200) || "(no text)";

    const body = document.createElement("div");
    body.append(meta, text);
    const card = document.createElement("label");
    card.append(box, body);
    row.append(card);
    return row;
  }));
  $("results").hidden = items.length === 0;
  resetDelete();
}

// How many ticked items the next delete would take.
function queueSize() {
  const selected = items.filter((i) => i.selected).length;
  return Math.min(selected, Number($("limit").value) || Infinity);
}

function resetDelete() {
  confirming = false;
  $("delete").textContent = `Delete ${queueSize()}`;
  $("count").textContent = `${items.filter((i) => i.selected).length} of ${items.length} selected`;
}

function setBusy(busy) {
  $("preview").disabled = busy;
  $("delete").disabled = busy;
  $("stop").disabled = !busy;
  $("progress").hidden = !busy;
  $("progress").removeAttribute("value"); // moving bar until a total is known
}

async function preview() {
  const handle = $("handle").value.trim().replace(/^@/, "");
  const cutoff = $("cutoff").value;
  const kinds = chosenKinds();
  if (!/^\w+$/.test(handle) || !cutoff || !kinds.length) {
    return status("Enter your handle and a date, and tick at least one type.");
  }
  const before = new Date(`${cutoff}T00:00:00Z`);
  const found = new Map();
  const problems = [];
  tabId = await activeTabId();

  for (const url of pagesFor(kinds, handle, cutoff, $("deep").checked)) {
    if (stopRequested) break;
    status(`Opening ${url}`);
    try {
      await open(url);
      const result = await send({ type: "scan", handle });
      if (result.error) throw new Error(result.error);
      for (const item of result.items) {
        if (kinds.includes(item.kind) && new Date(item.date) < before) {
          found.set(`${item.kind}:${item.id}`, { ...item, selected: true });
        }
      }
    } catch (error) {
      problems.push(`${url}: ${error.message}`);
    }
  }

  items = [...found.values()].sort((a, b) => a.date.localeCompare(b.date));
  $("all").checked = true;
  render();
  await save();
  const counts = kinds.map((k) => `${k}: ${items.filter((i) => i.kind === k).length}`);
  status([`Nothing removed yet. ${counts.join(", ")}`, ...problems].join("\n"));
}

async function deleteSelected() {
  const limit = Number($("limit").value) || Infinity;
  const queue = items.filter((i) => i.selected).slice(0, limit);
  if (!queue.length) return status("Nothing is ticked.");
  if (!confirming) {
    confirming = true;
    $("delete").textContent = `Click again to permanently delete ${queue.length}`;
    return;
  }
  resetDelete();
  setBusy(true);
  tabId = await activeTabId();
  await open("https://x.com/home");

  let removed = 0;
  let failures = 0; // in a row
  const errors = [];
  for (const item of queue) {
    if (stopRequested) break;
    let result;
    try {
      result = await send({ type: "remove", kind: item.kind, id: item.id });
    } catch (error) {
      result = { error: error.message };
    }
    while (result.retryAt && !stopRequested) {
      status(`X is rate-limiting. Waiting until ${new Date(result.retryAt).toLocaleTimeString()}.`);
      while (Date.now() < result.retryAt && !stopRequested) await sleep(1000);
      if (!stopRequested) result = await send({ type: "remove", kind: item.kind, id: item.id });
    }
    if (result.removed) {
      removed++;
      failures = 0;
      items = items.filter((i) => i !== item);
      await save();
    } else if (result.error) {
      failures++;
      errors.push(`${item.kind} ${item.id}: ${result.error}`);
      if (failures === 5) break;
    }
    status(`Removed ${removed} of ${queue.length}`);
    $("progress").max = queue.length;
    $("progress").value = removed;
    await sleep(DELAY_MS + Math.random() * 1000);
  }

  render();
  status([
    `Removed ${removed} of ${queue.length}.${failures === 5 ? " Stopped after 5 failures in a row." : ""}`,
    ...errors.slice(-5),
  ].join("\n"));
}

// Run one long task at a time, with the Stop button enabled.
async function run(task) {
  stopRequested = false;
  setBusy(true);
  try {
    await task();
  } catch (error) {
    status(`Error: ${error.message}`);
  }
  setBusy(false);
}

$("preview").onclick = () => run(preview);
$("delete").onclick = () => {
  // The first click only asks for confirmation.
  if (confirming) run(deleteSelected);
  else deleteSelected();
};
$("stop").onclick = () => {
  stopRequested = true;
  send({ type: "stop" }).catch(() => {});
  status("Stopping...");
};
$("limit").oninput = resetDelete;
$("all").onchange = () => {
  items.forEach((i) => (i.selected = $("all").checked));
  render();
  save();
};
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "progress") status(`Scanning... ${message.seen} posts seen`);
});

(async () => {
  const saved = await chrome.storage.local.get(["items", "handle", "cutoff"]);
  items = saved.items || [];
  $("handle").value = saved.handle || "";
  $("cutoff").value = saved.cutoff || "";
  window.showCutoff();
  render();
  if (!saved.handle) {
    tabId = await activeTabId();
    const page = await send({ type: "ping" }).catch(() => null);
    if (page && page.handle) $("handle").value = page.handle;
  }
})();
