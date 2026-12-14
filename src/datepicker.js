// A small calendar shared by the From and To dates. Each value lives in a hidden input
// as YYYY-MM-DD.
(() => {
  const buttons = [...document.querySelectorAll("button[data-for]")];
  const inputOf = (button) => document.getElementById(button.dataset.for);
  let button = buttons[0]; // the field being edited
  let input = inputOf(button);
  const anyTime = document.getElementById("anyTime");
  const picker = document.getElementById("picker");
  const month = document.getElementById("month");
  const year = document.getElementById("year");
  const days = document.getElementById("days");

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const today = new Date();

  MONTHS.forEach((name, i) => month.add(new Option(name, i)));
  // X started in 2006.
  for (let y = today.getFullYear(); y >= 2006; y--) year.add(new Option(y, y));

  function showDates() {
    for (const field of buttons) {
      const [y, m, d] = inputOf(field).value.split("-").map(Number);
      field.textContent = y ? `${d} ${MONTHS[m - 1]} ${y}` : field.dataset.empty;
    }
  }

  function draw() {
    const y = Number(year.value);
    const m = Number(month.value);
    const cells = [];
    for (let i = new Date(y, m, 1).getDay(); i > 0; i--) cells.push(document.createElement("span"));
    const count = new Date(y, m + 1, 0).getDate();
    for (let d = 1; d <= count; d++) {
      const value = iso(new Date(y, m, d));
      const day = document.createElement("button");
      day.type = "button";
      day.textContent = d;
      day.disabled = value > iso(today);
      if (value === iso(today)) day.classList.add("today");
      if (value === input.value) day.classList.add("chosen");
      day.onclick = () => choose(value);
      cells.push(day);
    }
    days.replaceChildren(...cells);
  }

  function goTo(y, m) {
    const date = new Date(y, m, 1);
    if (date.getFullYear() < 2006 || date > today) return;
    year.value = date.getFullYear();
    month.value = date.getMonth();
    draw();
  }

  function choose(value) {
    input.value = value;
    showDates();
    picker.hidePopover();
  }

  for (const field of buttons) {
    field.onclick = () => {
      button = field;
      input = inputOf(field);
      const shown = input.value ? new Date(`${input.value}T00:00:00`) : today;
      year.value = shown.getFullYear();
      month.value = shown.getMonth();
      anyTime.hidden = input.id !== "from";
      draw();
      const rect = field.getBoundingClientRect();
      picker.style.top = `${rect.bottom + 6}px`;
      picker.style.right = "auto";
      picker.style.left = `${Math.max(12, Math.min(rect.left, innerWidth - 272))}px`;
      picker.togglePopover();
    };
  }
  anyTime.onclick = () => choose("");

  month.onchange = year.onchange = draw;
  document.getElementById("previousMonth").onclick = () => goTo(+year.value, +month.value - 1);
  document.getElementById("nextMonth").onclick = () => goTo(+year.value, +month.value + 1);

  for (const preset of picker.querySelectorAll("[data-months]")) {
    preset.onclick = () => {
      const date = new Date(today);
      date.setMonth(date.getMonth() - Number(preset.dataset.months));
      choose(iso(date));
    };
  }

  window.showDates = showDates;
  showDates();
})();
