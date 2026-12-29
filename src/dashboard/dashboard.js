// Optional dashboard controls. Importing this module never changes the host page.
export { createHistoryChart, matchingPoints, matchingSeries } from "./history-chart.js";

// The license chip arrives in the header once the rings have gone under it, and leaves
// when they come back, taking the open card with it. The card opens under the chip.
export function createLicense({ chip, card, summary, header }) {
  // A scroll check, not an IntersectionObserver: on a phone the rings start below the
  // fold, and a jump past them (a link to a section) never crosses an observer's edge.
  let frame = 0;
  const update = () => {
    frame = 0;
    const past = summary.getBoundingClientRect().bottom < (header ? header.offsetHeight : 106);
    if (past === chip.hasAttribute("data-b5-shown")) return;
    chip.toggleAttribute("data-b5-shown", past);
    if (!past && card.matches(":popover-open")) card.hidePopover();
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener("scroll", schedule, { passive: true });
  const place = () => {
    const box = chip.getBoundingClientRect();
    const top = header ? header.getBoundingClientRect().bottom : box.bottom + 12;
    card.style.setProperty("--license-top", `${Math.round(top + 4)}px`);
    card.style.setProperty("--license-left", `${Math.round(box.left)}px`);
  };
  card.addEventListener("beforetoggle", (event) => {
    if (event.newState !== "open") return;
    // a click as the chip fades out (the rings coming back) does not open it
    if (!chip.hasAttribute("data-b5-shown")) event.preventDefault();
    else place();
  });
  card.addEventListener("toggle", (event) => chip.setAttribute("aria-expanded", String(event.newState === "open")));
  window.addEventListener("resize", () => {
    schedule();
    if (card.matches(":popover-open")) place();
  });
  update();

  // The host calculates rank thresholds and formats counts. The same view can
  // therefore hydrate a server-rendered card or display a static specimen.
  return {
    update({ badge, title, value, number, next, remaining = "", gap = "" }) {
      chip.dataset.rank = card.dataset.rank = badge;
      chip.querySelector(".license-grade").textContent = badge;
      chip.querySelector(".b5-license-chip__rank").textContent = title;
      chip.querySelector(".b5-license-chip__value").textContent = value;
      card.querySelector(".license-rank").textContent = title;
      card.querySelector(".license-number").textContent = number;
      card.querySelector("#licenseUpgrade").hidden = !gap;
      card.querySelector("#licenseGap").textContent = gap;
      card.querySelector("#licenseNext").textContent = next;
      card.querySelector("#licenseRemaining").textContent = remaining;
    }
  };
}

// Crash FM: the newest events, twice over (the copy hidden from assistive technology)
// so the crawl loops without a seam. It runs at about four letters a second, whatever
// the items' length and the LED size. The library's enhance() wires its pause toggle.
export function renderTicker(track, items, empty) {
  track.replaceChildren();
  if (!items.length) {
    track.appendChild(tickerItem(empty.title, empty.detail));
    track.style.animation = "none";
    return;
  }
  track.style.removeProperty("animation");
  for (const copy of [false, true]) {
    for (const entry of items) {
      const item = tickerItem(entry.title, entry.detail);
      if (copy) item.setAttribute("aria-hidden", "true");
      track.appendChild(item);
    }
  }
  const pace = () => {
    // a letter is six LEDs wide; the copy makes the track twice the loop
    const pitch = parseFloat(getComputedStyle(track).getPropertyValue("--b5-ticker-pitch")) || 3;
    const loop = track.offsetWidth / 2;
    if (loop) track.style.setProperty("--b5-ticker-duration", `${Math.max(12, Math.round(loop / (pitch * 6 * 4)))}s`);
  };
  if (document.fonts) document.fonts.ready.then(pace);
  else pace();
}

function tickerItem(title, rest) {
  const item = document.createElement("li");
  item.className = "b5-ticker__item";
  const strong = document.createElement("strong");
  strong.textContent = title;
  item.append(strong, document.createTextNode(` ${rest}`));
  return item;
}

// On a phone a long explanation shows its first two lines (phone.css: .wp-clamp) and the
// More button after it opens the rest. The button shows only while lines are hidden, so a
// short text, or any text on a wide screen, has none.
export function foldExplanations(notes) {
  for (const note of notes) {
    note.classList.add("wp-clamp");
    const more = document.createElement("button");
    more.type = "button";
    more.className = "wp-more";
    more.hidden = true;
    more.setAttribute("aria-expanded", "false");
    more.textContent = "More";
    note.after(more);
    const check = () => {
      if (!note.classList.contains("is-open")) more.hidden = note.scrollHeight <= note.clientHeight + 1;
    };
    more.addEventListener("click", () => {
      const open = note.classList.toggle("is-open");
      more.setAttribute("aria-expanded", String(open));
      more.textContent = open ? "Less" : "More";
      check();
    });
    new ResizeObserver(check).observe(note);
    new MutationObserver(check).observe(note, { childList: true, characterData: true, subtree: true });
  }
}

// On a phone a long list shows its first rows (phone.css: [data-fold]) and the button after
// it opens the rest. Call it after each render: it counts the rows again.
export function foldList(list, rows, count, noun) {
  if (!list) return;
  list.dataset.fold = String(rows);
  let more = list.nextElementSibling;
  if (!more || !more.classList.contains("wp-more")) {
    more = document.createElement("button");
    more.type = "button";
    more.className = "wp-more";
    list.after(more);
    more.addEventListener("click", () => {
      list.classList.toggle("is-open");
      foldList(list, rows, Number(more.dataset.count), noun);
    });
  }
  const open = list.classList.contains("is-open");
  more.dataset.count = String(count);
  more.hidden = count <= rows;
  more.setAttribute("aria-expanded", String(open));
  more.textContent = open ? `First ${rows} ${noun}` : `All ${Number(count || 0).toLocaleString()} ${noun}`;
}

// Place one checkpoint for each actual milestone. Distances are measured along
// the SVG, so a curve, a new task or the landscape layout needs no pin offsets.
export function createRoadmap(root) {
  const phases = [...root.querySelectorAll(".phase")];
  const map = root.querySelector(".route-map");
  const plan = map.querySelector(".route-plan");
  const course = map.querySelector(".route-course");
  const highlight = course.querySelector(".route-highlight");
  const arrows = course.querySelector(".route-arrows");
  const hint = map.querySelector(".route-hint");
  const expand = root.querySelector("#expandPhases");
  const stacked = window.matchMedia("(max-width: 830px)");
  const stops = [...plan.querySelectorAll(".route-stop")];
  const checkpoints = new Map();
  const back = document.createElement("button");
  back.type = "button";
  back.className = "route-return";
  let selectedPhase, selectedRow, highlightedRow;
  back.addEventListener("click", () => {
    checkpoints.get(selectedRow).focus({ preventScroll: true });
    map.scrollIntoView({ block: "center" });
  });

  // Browsing another checkpoint temporarily previews its leg. Leaving returns
  // to the last explicit selection, even with several phases expanded.
  function highlightStep(phase, row = null) {
    hint.hidden = true;
    highlight.setAttribute("href", "#" + phase.id.replace("phase-", "leg-"));
    highlightedRow?.classList.remove("checkpoint-focus");
    checkpoints.get(highlightedRow)?.classList.remove("chosen");
    highlightedRow = row;
    row?.classList.add("checkpoint-focus");
    checkpoints.get(row)?.classList.add("chosen");
  }

  function clearPreview() {
    highlightStep(selectedPhase, selectedRow);
  }

  function selectPhase(phase, row = null) {
    selectedPhase = phase;
    selectedRow = row;
    back.remove();
    if (row) {
      back.textContent = "↑ Circuit · " + checkpoints.get(row).dataset.step;
      row.appendChild(back);
    }
    for (const stop of stops) {
      if (stop.hash === "#" + phase.id) stop.setAttribute("aria-current", "step");
      else stop.removeAttribute("aria-current");
    }
    clearPreview();
  }

  function describe(pin, heading, label) {
    const title = document.createElement("span");
    title.className = "route-hint-head";
    title.textContent = heading;
    hint.replaceChildren(title, document.createTextNode(label));
    hint.hidden = false;
    const rect = pin.getBoundingClientRect(), box = map.getBoundingClientRect();
    const x = rect.left - box.left + rect.width / 2;
    const y = rect.top - box.top - hint.offsetHeight - 6;
    hint.style.left = Math.max(4, Math.min(box.width - hint.offsetWidth - 4, x - hint.offsetWidth / 2)) + "px";
    hint.style.top = (y >= 0 ? y : rect.bottom - box.top + 6) + "px";
  }

  function bindPreview(node, show) {
    node.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") show(); });
    node.addEventListener("pointerleave", clearPreview);
    node.addEventListener("focusin", event => { if (event.target.matches(":focus-visible")) show(); });
    node.addEventListener("focusout", clearPreview);
  }

  function addCheckpoints(phase, stop, leg, number) {
    const rows = [...phase.querySelectorAll("li[id]")];
    const distance = leg.getTotalLength() / (rows.length + 1);
    const pins = document.createDocumentFragment();
    const title = "Phase " + String(number).padStart(2, "0");
    rows.forEach((row, i) => {
      const point = leg.getPointAtLength(distance * (i + 1));
      const pin = document.createElement("button");
      pin.type = "button";
      pin.className = "route-checkpoint";
      pin.tabIndex = -1;
      pin.style.setProperty("--x", point.x / course.viewBox.baseVal.width * 100 + "%");
      pin.style.setProperty("--y", point.y / course.viewBox.baseVal.height * 100 + "%");
      pin.setAttribute("aria-controls", row.id);
      checkpoints.set(row, pin);
      const heading = title + " · Checkpoint " + (i + 1) + " of " + rows.length;
      pin.dataset.step = title + " · Step " + (i + 1) + "/" + rows.length;
      const label = row.dataset.label || row.textContent;
      pin.setAttribute("aria-label", heading + " · " + label);
      const icon = row.querySelector(".build-icon");
      if (icon) pin.dataset.state = icon.getAttribute("aria-label");
      bindPreview(pin, () => {
        highlightStep(phase, row);
        const status = row.querySelector("strong")?.textContent;
        describe(pin, heading, status ? label + " · " + status : label);
      });
      bindPreview(row, () => highlightStep(phase, row));
      pin.addEventListener("click", () => {
        phase.open = true;
        selectPhase(phase, row);
        (row.querySelector("a") || row).focus({ preventScroll: true });
        if (phase.offsetHeight > window.innerHeight - 120) row.scrollIntoView({ block: "center" });
        else phase.scrollIntoView({ block: stacked.matches ? "start" : "nearest" });
      });
      pins.appendChild(pin);
    });
    stop.after(pins);

    // One directional chevron in a clear stretch between two small pins.
    const d = distance * (Math.floor(rows.length / 2) + .5);
    const p = leg.getPointAtLength(d), q = leg.getPointAtLength(d + 1);
    const arrow = document.createElementNS(course.namespaceURI, "path");
    arrow.setAttribute("d", "M-4 -5 2 0 -4 5");
    arrow.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI})`);
    arrows.appendChild(arrow);
    return rows.length;
  }

  function update() {
    const allOpen = phases.every(p => p.open);
    expand.textContent = allOpen ? "Collapse all" : "Expand all";
    expand.setAttribute("aria-expanded", String(allOpen));
  }
  stops.forEach((stop, i) => {
    const phase = root.querySelector(stop.hash);
    const leg = course.querySelector("#leg-" + (i + 1));
    const count = addCheckpoints(phase, stop, leg, i + 1);
    const summary = phase.querySelector("summary");
    const title = stop.title;
    stop.removeAttribute("title");
    bindPreview(stop, () => {
      highlightStep(phase);
      describe(stop, "Phase " + stop.textContent + " · " + count + " checkpoints", title);
    });
    bindPreview(summary, () => highlightStep(phase));
    stop.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      phase.open = true;
      selectPhase(phase);
      summary.focus({ preventScroll: true });
      phase.scrollIntoView({ block: stacked.matches ? "start" : "nearest" });
    });
    phase.addEventListener("toggle", () => {
      if (!phase.open && phase === selectedPhase) selectPhase(phases.findLast(p => p.open) || phases[0]);
      update();
    });
    summary.addEventListener("click", () => selectPhase(phase));
  });

  // Tab visits the six major signs; arrows traverse every intermediate stop.
  const markers = [...plan.querySelectorAll("a, button")];
  plan.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      clearPreview();
      return;
    }
    const i = markers.indexOf(event.target);
    if (i < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1,
      Home: 0, End: markers.length - 1 }[event.key];
    if (next == null) return;
    event.preventDefault();
    markers[(next + markers.length) % markers.length].focus();
  });
  window.addEventListener("resize", clearPreview);
  expand.hidden = false;
  expand.addEventListener("click", () => {
    const open = !phases.every(p => p.open);
    for (const phase of phases) phase.open = open;
    update();
  });
  selectPhase(phases.findLast(p => p.open) || phases[0]);
  update();
  return selectPhase;
}

export function initTargetChoosers(choosers, header) {
  for (const chooser of choosers) {
    chooser.addEventListener("toggle", () => {
      if (!chooser.open) return;
      const rect = chooser.querySelector("summary").getBoundingClientRect();
      const above = rect.top - (header?.getBoundingClientRect().bottom ?? 0);
      const below = window.innerHeight - rect.bottom;
      const menu = chooser.querySelector("nav");
      chooser.classList.toggle("opens-up", above > below && below < menu.scrollHeight + 20);
      menu.style.maxHeight = Math.max(120, Math.min(460, Math.max(above, below) - 16)) + "px";
    });
    document.addEventListener("click", e => {
      if (!chooser.contains(e.target) || e.target.closest("a")) chooser.open = false;
    });
    document.addEventListener("keydown", e => {
      if (chooser.open && e.key === "Escape") {
        chooser.open = false;
        chooser.querySelector("summary").focus();
      }
    });
  }
}
