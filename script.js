// ---------- DATA ----------
const eventsData = [
  {
    id: 1,
    name: "Tech Conference 2025",
    date: "May 15, 2025",
    venue: "Convention Hall",
    price: 49,
    totalSeats: 100,
    booked: 0,
  },
  {
    id: 2,
    name: "Jazz Night Live",
    date: "May 22, 2025",
    venue: "Blue Note Club",
    price: 35,
    totalSeats: 80,
    booked: 0,
  },
  {
    id: 3,
    name: "Startup Workshop",
    date: "June 5, 2025",
    venue: "Innovation Hub",
    price: 25,
    totalSeats: 50,
    booked: 0,
  },
  {
    id: 4,
    name: "Art Exhibition",
    date: "June 12, 2025",
    venue: "City Gallery",
    price: 15,
    totalSeats: 120,
    booked: 0,
  },
];

let events = [];
let bookings = [];

// DOM elements
const eventsListDiv = document.getElementById("eventsList");
const eventSelect = document.getElementById("eventSelect");
const customerNameInput = document.getElementById("customerName");
const customerEmailInput = document.getElementById("customerEmail");
const ticketsCountInput = document.getElementById("ticketsCount");
const bookingForm = document.getElementById("bookingForm");
const bookingMessageDiv = document.getElementById("bookingMessage");
const bookingsListDiv = document.getElementById("bookingsList");
const clearAllBtn = document.getElementById("clearAllBookingsBtn");

// helpers
function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/[&<>]/g, function (m) {
    if (m === "&") return "&amp;";
    if (m === "<") return "&lt;";
    if (m === ">") return "&gt;";
    return m;
  });
}

function formatDate(dateISO) {
  if (!dateISO) return "";
  const d = new Date(dateISO);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function showMessage(text, type) {
  bookingMessageDiv.innerHTML = `<div class="message ${type}">${escapeHtml(text)}</div>`;
  setTimeout(() => {
    if (bookingMessageDiv.firstChild) bookingMessageDiv.innerHTML = "";
  }, 3200);
}

// localStorage
function loadData() {
  const storedEvents = localStorage.getItem("eventBooking_events");
  if (storedEvents) {
    events = JSON.parse(storedEvents);
  } else {
    events = eventsData.map((e) => ({ ...e, booked: 0 }));
  }
  const storedBookings = localStorage.getItem("eventBooking_bookings");
  if (storedBookings) {
    bookings = JSON.parse(storedBookings);
    syncBookedCounts();
  } else {
    bookings = [];
  }
}

function syncBookedCounts() {
  events.forEach((e) => (e.booked = 0));
  bookings.forEach((b) => {
    const ev = events.find((e) => e.id === b.eventId);
    if (ev) ev.booked += b.tickets;
  });
  saveEvents();
}

function saveEvents() {
  localStorage.setItem("eventBooking_events", JSON.stringify(events));
}

function saveBookings() {
  localStorage.setItem("eventBooking_bookings", JSON.stringify(bookings));
  syncBookedCounts();
  saveEvents();
}

// Render events
function renderEvents() {
  if (!eventsListDiv) return;
  if (events.length === 0) {
    eventsListDiv.innerHTML =
      '<div class="empty-message">No events available</div>';
    return;
  }
  eventsListDiv.innerHTML = events
    .map((event) => {
      const available = event.totalSeats - event.booked;
      return `
            <div class="event-card">
                <div class="event-title">${escapeHtml(event.name)}</div>
                <div class="event-detail">📅 ${escapeHtml(event.date)}</div>
                <div class="event-detail">📍 ${escapeHtml(event.venue)}</div>
                <div class="event-detail"> $${event.price}</div>
                <div class="event-available"> ${available} / ${event.totalSeats} seats left</div>
            </div>
        `;
    })
    .join("");
}

function populateEventDropdown() {
  if (!eventSelect) return;
  const options = events
    .map((event) => {
      const available = event.totalSeats - event.booked;
      const disabled = available <= 0 ? "disabled" : "";
      return `<option value="${event.id}" ${disabled}>${escapeHtml(event.name)} (${available} left)</option>`;
    })
    .join("");
  eventSelect.innerHTML =
    '<option value="">— choose an event —</option>' + options;
}

function renderBookings() {
  if (!bookingsListDiv) return;
  if (bookings.length === 0) {
    bookingsListDiv.innerHTML =
      '<p class="empty-message">No bookings yet. Grab a ticket above!</p>';
    return;
  }
  const sorted = [...bookings].sort(
    (a, b) => new Date(b.bookingDate) - new Date(a.bookingDate),
  );
  bookingsListDiv.innerHTML = sorted
    .map(
      (booking) => `
        <div class="booking-item" data-booking-id="${booking.id}">
            <div class="booking-event"> ${escapeHtml(booking.eventName)}</div>
            <div class="booking-detail">${escapeHtml(booking.customerName)} · ${escapeHtml(booking.customerEmail)}</div>
            <div class="booking-detail">${booking.tickets} ticket(s) · $${booking.totalPrice}</div>
            <div class="booking-detail">📆 ${formatDate(booking.bookingDate)}</div>
            <div class="booking-actions">
                <button class="btn-small cancel-booking" data-id="${booking.id}">Cancel booking</button>
            </div>
        </div>
    `,
    )
    .join("");
}

// Booking handler
function handleBooking(e) {
  e.preventDefault();
  const eventId = parseInt(eventSelect.value);
  const customerName = customerNameInput.value.trim();
  const customerEmail = customerEmailInput.value.trim();
  const tickets = parseInt(ticketsCountInput.value);

  if (!eventId) return showMessage("Please select an event.", "error");
  if (!customerName) return showMessage("Full name is required.", "error");
  if (!customerEmail || !customerEmail.includes("@"))
    return showMessage("Valid email required.", "error");
  if (isNaN(tickets) || tickets < 1)
    return showMessage("Tickets must be at least 1.", "error");

  const selectedEvent = events.find((e) => e.id === eventId);
  if (!selectedEvent) return showMessage("Event not found.", "error");
  const available = selectedEvent.totalSeats - selectedEvent.booked;
  if (tickets > available)
    return showMessage(
      `Only ${available} ticket(s) left for ${selectedEvent.name}.`,
      "error",
    );

  const totalPrice = tickets * selectedEvent.price;
  const newBooking = {
    id: Date.now(),
    eventId: selectedEvent.id,
    eventName: selectedEvent.name,
    customerName,
    customerEmail,
    tickets,
    bookingDate: new Date().toISOString(),
    totalPrice,
  };
  bookings.push(newBooking);
  selectedEvent.booked += tickets;
  saveBookings();
  saveEvents();

  // reset form but keep event selection
  customerNameInput.value = "";
  customerEmailInput.value = "";
  ticketsCountInput.value = "1";
  renderEvents();
  populateEventDropdown();
  renderBookings();
  showMessage(
    ` Booked ${tickets} ticket(s) for ${selectedEvent.name}. Total: $${totalPrice}`,
    "success",
  );
}

function cancelBooking(bookingId) {
  const index = bookings.findIndex((b) => b.id === bookingId);
  if (index === -1) return;
  const booking = bookings[index];
  const event = events.find((e) => e.id === booking.eventId);
  if (event) {
    event.booked -= booking.tickets;
    if (event.booked < 0) event.booked = 0;
  }
  bookings.splice(index, 1);
  saveBookings();
  saveEvents();
  renderEvents();
  populateEventDropdown();
  renderBookings();
  showMessage(` Cancelled "${booking.eventName}"`, "success");
}

function clearAllBookings() {
  if (bookings.length === 0) return;
  if (confirm(" Delete ALL your bookings? This action cannot be undone.")) {
    bookings = [];
    events.forEach((e) => (e.booked = 0));
    saveBookings();
    saveEvents();
    renderEvents();
    populateEventDropdown();
    renderBookings();
    showMessage("All bookings have been cleared.", "success");
  }
}

// Event delegation for cancel buttons
function handleBookingsClick(e) {
  const target = e.target;
  if (target.classList && target.classList.contains("cancel-booking")) {
    const id = parseInt(target.getAttribute("data-id"));
    if (!isNaN(id)) cancelBooking(id);
  }
}

function initEventListeners() {
  bookingForm.addEventListener("submit", handleBooking);
  clearAllBtn.addEventListener("click", clearAllBookings);
  bookingsListDiv.addEventListener("click", handleBookingsClick);
}

function init() {
  loadData();
  renderEvents();
  populateEventDropdown();
  renderBookings();
  initEventListeners();
}

init();
