// ====== EDIT ME: paste your Google Apps Script Web App URL here ======
const RSVP_ENDPOINT = "https://script.google.com/macros/s/AKfycbwNZp02hwqSxkgV-gN4rCVaDkuohIWlSrb6MLyDatqG4Bd4kFiobkSqqwdG65wqOI9Z8Q/exec";
// ====================================================================

const CONTACT_FALLBACK = "Carley or Manny directly";

// Event details (single source of truth for calendar + maps links)
const EVENT = {
  title: "Baby Salas Baby Shower - A Special Delivery is On the Way!",
  venue: "Pickle City USA",
  address: "8600 N City Dr, Fort Worth, TX 76177",
  startUTC: "20270320T180000Z", // 1:00 PM CDT
  endUTC:   "20270320T210000Z", // 4:00 PM CDT
  details: "Pizza, Italian favorites, games and a Diaper Raffle! Athletic or comfortable clothes encouraged.",
};
// RSVPs close after the end of Feb 20, 2027 (Central Standard Time, UTC-6)
const RSVP_CLOSES = new Date("2027-02-21T00:00:00-06:00");

const $ = (id) => document.getElementById(id);

// ----- Maps + calendar links -----
const where = `${EVENT.venue}, ${EVENT.address}`;
$("maps").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(where);
$("gcal").href = "https://calendar.google.com/calendar/render?action=TEMPLATE" +
  "&text=" + encodeURIComponent(EVENT.title) +
  "&dates=" + EVENT.startUTC + "/" + EVENT.endUTC +
  "&details=" + encodeURIComponent(EVENT.details) +
  "&location=" + encodeURIComponent(where);
const ics = [
  "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Baby Salas Shower//EN", "BEGIN:VEVENT",
  "UID:baby-salas-shower-20270320@babyshower",
  "DTSTAMP:20261218T000000Z",
  "DTSTART:" + EVENT.startUTC, "DTEND:" + EVENT.endUTC,
  "SUMMARY:" + EVENT.title,
  "LOCATION:" + where.replace(/,/g, "\\,"),
  "DESCRIPTION:" + EVENT.details.replace(/,/g, "\\,"),
  "END:VEVENT", "END:VCALENDAR",
].join("\r\n");
$("ics").href = "data:text/calendar;charset=utf-8," + encodeURIComponent(ics);

// ----- Deadline -----
if (new Date() >= RSVP_CLOSES) {
  $("rsvp-form").hidden = true;
  $("rsvp-lead").hidden = true;
  $("closed").hidden = false;
}

// ----- Show guest fields only for "Yes" -----
const form = $("rsvp-form");
form.addEventListener("change", () => {
  const yes = form.attending.value === "Yes";
  $("guests-wrap").hidden = !yes;
  $("guestnames-wrap").hidden = !yes;
});

// ----- Submit -----
async function submitRsvp(f) {
  if (RSVP_ENDPOINT.startsWith("PASTE")) throw new Error("RSVP endpoint not configured");
  await fetch(RSVP_ENDPOINT, { method: "POST", mode: "no-cors", body: new URLSearchParams(new FormData(f)) });
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  $("err-name").textContent = $("err-attending").textContent = $("form-error").textContent = "";

  let ok = true;
  if (!form.name.value.trim()) { $("err-name").textContent = "Please tell us your name."; ok = false; }
  if (!form.attending.value)   { $("err-attending").textContent = "Please let us know if you can make it."; ok = false; }
  if (!ok) { (form.querySelector(".err:not(:empty)")?.closest(".field")?.querySelector("input"))?.focus(); return; }

  if (form.website.value) { form.hidden = true; $("thanks").hidden = false; return; } // honeypot: pretend success

  const btn = $("submit-btn");
  btn.disabled = true; btn.textContent = "Sending...";
  try {
    if (form.attending.value === "No") { form.guests.value = ""; form.guestNames.value = ""; }
    await submitRsvp(form);
    form.hidden = true; $("rsvp-lead").hidden = true;
    $("thanks").hidden = false; $("thanks").focus();
  } catch (err) {
    $("form-error").textContent =
      "Oh no, we couldn't send your RSVP just now. Please try again in a moment, or let " + CONTACT_FALLBACK + " know.";
    btn.disabled = false; btn.textContent = "Send RSVP";
  }
});
