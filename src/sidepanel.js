const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DELAY_MS = 2000;

let items = []; // the preview list; kept in storage so you can carry on later
let tabId = null;
let stopRequested = false;
let onProgress = null; // updates the step being scanned
let cover = null; // connection that keeps the X page greyed out

const status = (text) => {
  $("status").textContent = text;
  $("activity").hidden = !text;
};

// state: idle (no ring), busy, done, stopped or failed
function ring(state, fraction) {
  $("ring").dataset.state = state;
  if (fraction === undefined) return;
  const percent = Math.round(fraction * 100);
  const arc = $("ring").querySelector(".value");
  arc.style.strokeDasharray = `${percent} 100`;
  arc.style.visibility = percent ? "visible" : "hidden"; // no dot at 0%
  $("ring").querySelector("text").textContent = state === "done" ? "✓" : `${percent}%`;
}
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
        const page = await send({ type: "ping" });
        cover = chrome.tabs.connect(tabId, { name: "cover" });
        return page;
      } catch {
        // Content script not ready yet.
      }
    }
    await sleep(500);
  }
  throw new Error("The X page did not load");
}

function pagesFor(kinds, handle, from, before, deep) {
  const pages = [];
  const add = (label, url) => pages.push({ label, url });
  if (kinds.includes("post")) {
    // Search covers just the chosen dates, so nothing else is scrolled through.
    const since = from ? ` since:${from}` : "";
    const until = new Date(before).toISOString().slice(0, 10); // search excludes this day
    const query = encodeURIComponent(`from:${handle}${since} until:${until}`);
    add("Posts", `https://x.com/search?q=${query}&src=typed_query&f=live`);
  }
  if (kinds.includes("repost")) add("Reposts", `https://x.com/${handle}/reposts`);
  // The profile starts at today: slow, but can find items the pages above miss.
  if (deep && (kinds.includes("post") || kinds.includes("repost"))) {
    add("Deep scan", `https://x.com/${handle}/with_replies`);
  }
  if (kinds.includes("like")) add("Likes", `https://x.com/${handle}/likes`);
  if (kinds.includes("bookmark")) add("Bookmarks", "https://x.com/i/bookmarks");
  return pages;
}

// One card per page to scan. Returns a function that updates a card.
const KIND_OF_STEP = { Reposts: "repost", Likes: "like", Bookmarks: "bookmark" };
function showSteps(steps) {
  const make = (tag, className, text = "") => {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
  };
  const rows = steps.map(({ label }) => {
    const row = make("li", `t-${KIND_OF_STEP[label] || "post"}`);
    row.dataset.state = "waiting";
    const words = make("div", "words");
    words.append(make("b", "", label), make("span", "detail", "waiting"));
    row.append(make("i", "icon"), words, make("em", "count"), make("i", "slide"));
    return row;
  });
  $("steps").replaceChildren(...rows);
  return (index, state, text, count) => {
    rows[index].dataset.state = state;
    rows[index].querySelector(".detail").textContent = text;
    if (count !== undefined) rows[index].querySelector(".count").textContent = count;
  };
}

const dayOf = (date) =>
  new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const elapsed = (start) => {
  const seconds = Math.round((Date.now() - start) / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

function save() {
  return chrome.storage.local.set({
    items,
    handle: $("handle").value.trim(),
    from: $("from").value,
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
      updateCounts();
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
  $("results").hidden = $("toolbar").hidden = items.length === 0;
  updateCounts();
}

const tickedCount = () => items.filter((i) => i.selected).length;

function updateCounts() {
  $("delete").textContent = "Delete…";
  $("count").textContent = `${tickedCount()} of ${items.length} selected`;
}

// Ask how many to delete. This dialog is also the confirmation.
function askHowMany() {
  if (!tickedCount()) return status("Nothing is ticked.");
  $("ticked").textContent = `${tickedCount()} ticked.`;
  $("deleteAll").textContent = `Delete all ${tickedCount()}`;
  updateChoice();
  $("confirm").returnValue = ""; // Esc must not repeat the last choice
  $("confirm").showModal();
}

function updateChoice() {
  const count = Math.min(Math.floor(Number($("limit").value)), tickedCount());
  $("deleteSome").disabled = !(count > 0);
  $("deleteSome").textContent = count > 0 ? `Delete ${count}` : "Enter a number";
}

function setBusy(busy) {
  $("preview").disabled = busy;
  $("delete").disabled = busy;
  $("stop").disabled = !busy;
  $("clear").disabled = busy;
  if (busy) ring("busy", 0);
  else if ($("ring").dataset.state === "busy") ring("idle");
}

async function preview() {
  const handle = $("handle").value.trim().replace(/^@/, "");
  const from = $("from").value;
  const cutoff = $("cutoff").value;
  const kinds = chosenKinds();
  if (!/^\w+$/.test(handle) || !cutoff || !kinds.length) {
    return status("Enter your username and the To date, and tick at least one type.");
  }
  if (from > cutoff) return status("The From date is after the To date.");
  items = []; // start over: don't show the last preview while scanning
  render();
  await save();
  // Both days are included.
  const after = from ? Date.parse(`${from}T00:00:00Z`) : 0;
  const before = Date.parse(`${cutoff}T00:00:00Z`) + 24 * 60 * 60 * 1000;
  const found = new Map();
  const problems = [];
  tabId = await activeTabId();

  const steps = pagesFor(kinds, handle, from, before, $("deep").checked);
  const setStep = showSteps(steps);
  const start = Date.now();

  for (const [index, { label, url }] of steps.entries()) {
    if (stopRequested) {
      setStep(index, "skipped", "skipped");
      continue;
    }
    ring("busy", index / steps.length);
    const header = `Step ${index + 1} of ${steps.length}`;
    let details = "nothing seen yet";
    setStep(index, "active", "opening page...");
    status(`${header}: opening ${label}`);
    onProgress = ({ seen, matched, reached, retryAt }) => {
      details = `${seen} seen, ${matched} match`;
      setStep(index, "active", details, matched);
      const at = reached ? `, now at ${dayOf(reached)}` : "";
      if (retryAt) {
        const time = new Date(retryAt).toLocaleTimeString();
        setStep(index, "active", `${details}${at}. X paused loading, retrying at ${time}`);
        status(`${header}: X stopped loading ${label}. Waiting until ${time}, then retrying.\nClick Stop to keep what was found.`);
        return;
      }
      setStep(index, "active", details + at);
      const date = reached ? `Reached ${dayOf(reached)}\n` : "";
      status(`${header}: scanning ${label}\n${date}${found.size} found in earlier steps · ${elapsed(start)} elapsed`);
    };
    try {
      await open(url);
      const result = await send({ type: "scan", handle, kinds, after, before });
      if (result.error) throw new Error(result.error);
      for (const item of result.items) {
        const time = Date.parse(item.date);
        if (kinds.includes(item.kind) && time >= after && time < before) {
          found.set(`${item.kind}:${item.id}`, { ...item, selected: true });
        }
      }
      if (result.incomplete) {
        setStep(index, "failed", `${details}. Cut off by X`);
        problems.push(`${label}: X stopped loading, so older items may be missing. Try again later.`);
      } else {
        setStep(index, "done", stopRequested ? `${details} (stopped)` : details);
      }
    } catch (error) {
      setStep(index, "failed", error.message);
      problems.push(`${label}: ${error.message}`);
    }
    onProgress = null;
  }

  items = [...found.values()].sort((a, b) => a.date.localeCompare(b.date));
  $("all").checked = true;
  render();
  await save();
  const counts = kinds.map((k) => `${k}: ${items.filter((i) => i.kind === k).length}`);
  ring(stopRequested ? "stopped" : problems.length ? "failed" : "done", stopRequested || problems.length ? undefined : 1);
  status([`Scan ${stopRequested ? "stopped" : "finished"} in ${elapsed(start)}. Nothing removed yet. ${counts.join(", ")}`, ...problems].join("\n"));
}

async function deleteSelected(limit) {
  const queue = items.filter((i) => i.selected).slice(0, limit);
  $("steps").replaceChildren();
  tabId = await activeTabId();
  await open("https://x.com/home");

  let removed = 0;
  let failures = 0; // in a row
  const errors = [];
  for (const item of queue) {
    if (stopRequested) break;
    status(`Removed ${removed} of ${queue.length} (${Math.round((removed / queue.length) * 100)}%)\nDeleting ${item.kind} from ${item.date.slice(0, 10)}: ${item.text.slice(0, 60)}`);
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
    ring("busy", removed / queue.length);
    await sleep(DELAY_MS + Math.random() * 1000);
  }

  render();
  ring(stopRequested ? "stopped" : errors.length ? "failed" : "done", removed / queue.length);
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
    ring("failed");
    status(`Error: ${error.message}`);
  }
  cover?.disconnect();
  cover = null;
  setBusy(false);
}

$("preview").onclick = () => run(preview);
$("delete").onclick = askHowMany;
$("clear").onclick = () => {
  items = [];
  render();
  $("steps").replaceChildren();
  status("");
  save();
};
$("confirm").onclose = () => {
  const choice = $("confirm").returnValue;
  if (choice !== "some" && choice !== "all") return;
  const limit = choice === "all" ? Infinity : Math.floor(Number($("limit").value));
  run(() => deleteSelected(limit));
};
$("stop").onclick = () => {
  stopRequested = true;
  send({ type: "stop" }).catch(() => {});
  status("Stopping...");
};
$("limit").oninput = updateChoice;
$("all").onchange = () => {
  items.forEach((i) => (i.selected = $("all").checked));
  render();
  save();
};
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "progress" && onProgress) onProgress(message);
});

(async () => {
  const saved = await chrome.storage.local.get(["items", "handle", "from", "cutoff"]);
  items = saved.items || [];
  $("handle").value = saved.handle || "";
  $("cutoff").value = saved.cutoff || "";
  $("from").value = saved.from || "";
  window.showDates();
  render();
  if (!saved.handle) {
    tabId = await activeTabId();
    const page = await send({ type: "ping" }).catch(() => null);
    if (page && page.handle) $("handle").value = page.handle;
  }
})();
