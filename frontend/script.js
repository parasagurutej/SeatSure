
const API_BASE_URL = window.location.port === "5500"
    ? "http://127.0.0.1:8000"
    : window.location.origin;


// =====================================
// Fetch and display events
// =====================================

async function loadEvents() {
    const eventList = document.getElementById("event-list");
    const eventCount = document.getElementById("event-count");

    if (!eventList) return;

    try {
        const response = await fetch(`${API_BASE_URL}/events`);

        if (!response.ok) {
            throw new Error("Unable to load events");
        }

        const events = await response.json();

        eventList.innerHTML = "";

        if (!events || events.length === 0) {
            eventList.innerHTML = `
                <div class="empty-message">
                    <h3>No events available right now</h3>
                    <p>Please check again later for upcoming events.</p>
                </div>
            `;

            if (eventCount) {
                eventCount.textContent = "0 events";
            }
            return;
        }

        if (eventCount) {
            eventCount.textContent = `${events.length} events available`;
        }

        events.forEach(event => {
            const availableSeats = Math.max(
                0,
                event.capacity - event.reserved_seats
            );

            const card = document.createElement("article");
            card.className = "event-card";

            const symbol = getEventSymbol(event.name);
            const description =
                event.description || "Discover this exciting event.";

            card.innerHTML = `
                <div class="event-card-header">
                    <div class="event-symbol"></div>
                    <span class="event-category">UPCOMING EVENT</span>
                </div>
                <h3></h3>
                <p></p>
                <div class="event-availability">
                    <span class="availability-indicator"></span>
                    <span class="availability-text"></span>
                </div>
                <a class="btn btn-primary">View Event →</a>
            `;

            card.querySelector(".event-symbol").textContent = symbol;
            card.querySelector("h3").textContent = event.name;
            card.querySelector("p").textContent = description;

            card.querySelector(".availability-text").textContent =
                `${availableSeats} seats available`;

            card.querySelector("a").href =
                `event.html?id=${encodeURIComponent(event.id)}`;

            eventList.appendChild(card);
        });

    } catch (error) {
        console.error("Event loading error:", error);

        eventList.innerHTML = `
            <div class="empty-message">
                <h3>Unable to load events</h3>
                <p>Please make sure the SeatSure backend is running.</p>
                <button class="btn btn-primary" onclick="loadEvents()">
                    Try Again
                </button>
            </div>
        `;

        if (eventCount) {
            eventCount.textContent = "Connection unavailable";
        }
    }
}


// Select a simple icon based on event name
function getEventSymbol(name) {
    const eventName = name.toLowerCase();

    if (eventName.includes("tech") || eventName.includes("code")) return "💻";
    if (eventName.includes("music")) return "🎵";
    if (eventName.includes("sport")) return "🏆";
    if (eventName.includes("workshop")) return "🛠️";
    if (eventName.includes("college")) return "🎓";

    return "🎟️";
}

document.addEventListener("DOMContentLoaded", loadEvents);


// =====================================
// Login Functionality
// =====================================

const loginForm = document.getElementById("login-form");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const message = document.getElementById("login-message");
        const button = loginForm.querySelector("button");

        message.textContent = "Logging in...";
        message.className = "auth-message";
        button.disabled = true;

        try {
            const formData = new URLSearchParams();

            formData.append("username", email);
            formData.append("password", password);

            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: formData
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.detail || "Login failed.");
            }

            localStorage.setItem("seatsure_token", result.access_token);

            message.textContent = "Login successful! Redirecting...";
            message.className = "auth-message success";

            setTimeout(() => {
                window.location.href = "dashboard.html";
            }, 1000);

        } catch (error) {
            message.textContent = error.message;
            message.className = "auth-message error";
        } finally {
            button.disabled = false;
        }
    });
}


// =====================================
// Registration Functionality
// =====================================

const registerForm = document.getElementById("register-form");

if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword =
            document.getElementById("confirm-password").value;

        const message = document.getElementById("register-message");
        const button = registerForm.querySelector("button");

        if (password !== confirmPassword) {
            message.textContent = "Passwords do not match.";
            message.className = "auth-message error";
            return;
        }

        message.textContent = "Creating your account...";
        message.className = "auth-message";
        button.disabled = true;

        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name,
                    email,
                    password
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    typeof result.detail === "string"
                        ? result.detail
                        : "Registration failed. Please check your details."
                );
            }

            message.textContent =
                "Account created successfully! Redirecting to login...";
            message.className = "auth-message success";

            registerForm.reset();

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1500);

        } catch (error) {
            message.textContent = error.message;
            message.className = "auth-message error";
        } finally {
            button.disabled = false;
        }
    });
}


// =====================================
// Dashboard Functionality
// =====================================

async function loadDashboard() {
    const dashboard = document.getElementById("user-name");

    if (!dashboard) return;

    const token = localStorage.getItem("seatsure_token");

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    const headers = {
        "Authorization": `Bearer ${token}`
    };

    try {
        const userResponse = await fetch(`${API_BASE_URL}/auth/me`, {
            headers
        });

        if (userResponse.status === 401) {
            localStorage.removeItem("seatsure_token");
            window.location.href = "login.html";
            return;
        }

        if (!userResponse.ok) {
            throw new Error("Unable to load user profile.");
        }

        const user = await userResponse.json();
        dashboard.textContent = user.name;

        // Organizer role detection
        const organizerSection =
            document.getElementById("organizer-section");

        if (organizerSection) {
            organizerSection.style.display =
                user.role === "organizer" ? "block" : "none";
        }

        // Load booking history
        const bookingResponse = await fetch(`${API_BASE_URL}/bookings/me`, {
            headers
        });

        if (!bookingResponse.ok) {
            throw new Error("Unable to load booking history.");
        }

        const bookings = await bookingResponse.json();

        const confirmed = bookings.filter(
            booking => booking.status === "confirmed"
        ).length;

        const cancelled = bookings.filter(
            booking => booking.status === "cancelled"
        ).length;

        document.getElementById("total-bookings").textContent =
            bookings.length;

        document.getElementById("confirmed-bookings").textContent =
            confirmed;

        document.getElementById("cancelled-bookings").textContent =
            cancelled;

        const container =
            document.getElementById("dashboard-bookings");

        container.innerHTML = "";

        if (bookings.length === 0) {
            container.innerHTML = `
                <div class="empty-message">
                    <h3>No bookings yet</h3>
                    <p>Explore events and reserve your first seat!</p>
                    <a href="index.html#events" class="btn btn-primary">
                        Explore Events
                    </a>
                </div>
            `;
        } else {
            bookings.slice(0, 5).forEach(booking => {
                const card = document.createElement("article");
                card.className = "dashboard-booking-card";

                const details = document.createElement("div");
                const title = document.createElement("h3");
                const info = document.createElement("p");

                title.textContent = booking.event_name;
                info.textContent =
                    `Booking #${booking.booking_id} | ${booking.quantity} seat(s)`;

                details.appendChild(title);
                details.appendChild(info);

                const status = document.createElement("span");
                status.className =
                    `booking-status ${booking.status}`;
                status.textContent = booking.status.toUpperCase();

                card.appendChild(details);
                card.appendChild(status);

                container.appendChild(card);
            });
        }

    } catch (error) {
        console.error("Dashboard error:", error);

        document.getElementById("dashboard-bookings").textContent =
            error.message;
    }
}


function logout() {
    localStorage.removeItem("seatsure_token");
    window.location.href = "login.html";
}

document.addEventListener("DOMContentLoaded", loadDashboard);


// =====================================
// Event Details Functionality
// =====================================

let currentEventId = null;
let currentHoldId = null;

async function loadEventDetails() {
    const eventName = document.getElementById("event-name");

    if (!eventName) return;

    const params = new URLSearchParams(window.location.search);
    currentEventId = params.get("id");

    if (!currentEventId) {
        eventName.textContent = "Event not found";
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/events/${currentEventId}`
        );

        if (!response.ok) {
            throw new Error("Unable to find this event.");
        }

        const event = await response.json();

        eventName.textContent = event.name;

        document.getElementById("event-description").textContent =
            event.description || "Discover this exciting event.";

        document.getElementById("event-capacity").textContent =
            event.capacity;

        document.getElementById("event-available").textContent =
            Math.max(0, event.capacity - event.reserved_seats);

        document.getElementById("event-symbol").textContent =
            getEventSymbol(event.name);

        document.title = `${event.name} | SeatSure`;

        const quantityInput = document.getElementById("seat-quantity");

        quantityInput.max = Math.min(
            10,
            Math.max(1, event.capacity - event.reserved_seats)
        );

    } catch (error) {
        eventName.textContent = "Unable to load event";

        document.getElementById("event-description").textContent =
            error.message;
    }
}

document.addEventListener("DOMContentLoaded", loadEventDetails);


// =====================================
// Temporary Seat Hold
// =====================================

async function createSeatHold() {
    const token = localStorage.getItem("seatsure_token");
    const message = document.getElementById("event-message");

    const quantity = Number(
        document.getElementById("seat-quantity").value
    );

    const button = document.getElementById("hold-button");

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
        message.textContent = "Please select between 1 and 10 seats.";
        message.className = "auth-message error";
        return;
    }

    button.disabled = true;
    message.textContent = "Temporarily reserving your seats...";
    message.className = "auth-message";

    try {
        const response = await fetch(
            `${API_BASE_URL}/events/${currentEventId}/holds`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({ quantity })
            }
        );

        const result = await response.json();

        if (response.status === 401) {
            localStorage.removeItem("seatsure_token");
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) {
            throw new Error(
                typeof result.detail === "string"
                    ? result.detail
                    : "Unable to hold seats."
            );
        }

        currentHoldId = result.id;

        message.textContent = "Seats held successfully!";
        message.className = "auth-message success";

        document.getElementById("hold-details").hidden = false;
        document.getElementById("hold-button").hidden = true;
        document.getElementById("seat-quantity").disabled = true;

        startHoldCountdown(result.expires_at);

        await loadEventDetails();

    } catch (error) {
        message.textContent = error.message;
        message.className = "auth-message error";
    } finally {
        button.disabled = false;
    }
}


// =====================================
// Hold Countdown
// =====================================

let holdTimerInterval = null;

function startHoldCountdown(expiryTime) {
    const timer = document.getElementById("hold-timer");
    const confirmButton = document.getElementById("confirm-button");

    clearInterval(holdTimerInterval);

    function updateTimer() {
        const remaining = Math.max(
            0,
            Math.floor((new Date(expiryTime) - Date.now()) / 1000)
        );

        if (remaining <= 0) {
            clearInterval(holdTimerInterval);
            timer.textContent = "Your seat hold has expired.";
            confirmButton.disabled = true;
            return;
        }

        const minutes = Math.floor(remaining / 60);
        const seconds = remaining % 60;

        timer.textContent =
            `Your seats are held for ${minutes}:${String(seconds).padStart(2, "0")}`;
    }

    updateTimer();
    holdTimerInterval = setInterval(updateTimer, 1000);
}


// =====================================
// Booking Confirmation
// =====================================

async function confirmSeatBooking() {
    const token = localStorage.getItem("seatsure_token");
    const message = document.getElementById("event-message");
    const button = document.getElementById("confirm-button");

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    if (!currentHoldId) {
        message.textContent = "Please hold seats first.";
        message.className = "auth-message error";
        return;
    }

    button.disabled = true;
    message.textContent = "Confirming your booking...";
    message.className = "auth-message";

    try {
        const response = await fetch(
            `${API_BASE_URL}/holds/${currentHoldId}/confirm`,
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const result = await response.json();

        if (response.status === 401) {
            localStorage.removeItem("seatsure_token");
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) {
            throw new Error(
                typeof result.detail === "string"
                    ? result.detail
                    : "Booking confirmation failed."
            );
        }

        clearInterval(holdTimerInterval);

        const bookingId =
            result.booking_id ?? result.id ?? "Not available";

        message.textContent =
            `Booking confirmed successfully! Booking ID: ${bookingId}`;

        message.className = "auth-message success";

        document.getElementById("hold-details").hidden = true;

        await loadEventDetails();

        setTimeout(() => {
            window.location.href = "bookings.html";
        }, 2500);

    } catch (error) {
        message.textContent = error.message;
        message.className = "auth-message error";
        button.disabled = false;
    }
}


// =====================================
// My Bookings Functionality
// =====================================

async function loadBookings() {
    const container = document.getElementById("bookings-list");

    if (!container) return;

    const token = localStorage.getItem("seatsure_token");

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    container.textContent = "Loading your bookings...";

    try {
        const response = await fetch(`${API_BASE_URL}/bookings/me`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (response.status === 401) {
            localStorage.removeItem("seatsure_token");
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to load your bookings.");
        }

        const bookings = await response.json();

        const confirmed = bookings.filter(
            booking => booking.status === "confirmed"
        ).length;

        const cancelled = bookings.filter(
            booking => booking.status === "cancelled"
        ).length;

        document.getElementById("bookings-total").textContent =
            bookings.length;

        document.getElementById("bookings-confirmed").textContent =
            confirmed;

        document.getElementById("bookings-cancelled").textContent =
            cancelled;

        document.getElementById("booking-count").textContent =
            `${bookings.length} booking(s)`;

        container.innerHTML = "";

        if (bookings.length === 0) {
            container.textContent = "You haven't made any bookings yet.";
            return;
        }

        bookings.forEach(booking => {
            const card = document.createElement("article");
            card.className = "booking-history-card";

            const details = document.createElement("div");
            details.className = "booking-history-details";

            const title = document.createElement("h3");
            title.textContent = booking.event_name;

            const bookingId = document.createElement("p");
            bookingId.textContent =
                `Booking ID: ${booking.booking_id}`;

            const quantity = document.createElement("p");
            quantity.textContent =
                `Seats booked: ${booking.quantity}`;

            const date = document.createElement("p");
            const bookingDate = new Date(booking.created_at);

            date.textContent = Number.isNaN(bookingDate.getTime())
                ? "Booking date unavailable"
                : `Booked on: ${bookingDate.toLocaleString()}`;

            details.append(title, bookingId, quantity, date);

            const actions = document.createElement("div");
            actions.className = "booking-history-actions";

            const status = document.createElement("span");
            status.className =
                `booking-status ${booking.status}`;

            status.textContent = booking.status.toUpperCase();

            actions.appendChild(status);

            if (booking.status === "confirmed") {
                const cancelButton = document.createElement("button");

                cancelButton.className = "cancel-booking-button";
                cancelButton.textContent = "Cancel Booking";

                cancelButton.addEventListener("click", () => {
                    cancelBooking(booking.booking_id);
                });

                actions.appendChild(cancelButton);
            }

            card.append(details, actions);
            container.appendChild(card);
        });

    } catch (error) {
        console.error("Bookings loading error:", error);
        container.textContent = error.message;
    }
}


// Cancel an existing booking
async function cancelBooking(bookingId) {
    const token = localStorage.getItem("seatsure_token");

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    const confirmed = window.confirm(
        "Are you sure you want to cancel this booking?"
    );

    if (!confirmed) return;

    try {
        const response = await fetch(
            `${API_BASE_URL}/bookings/${bookingId}/cancel`,
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const result = await response.json();

        if (response.status === 401) {
            localStorage.removeItem("seatsure_token");
            window.location.href = "login.html";
            return;
        }

        if (!response.ok) {
            throw new Error(
                typeof result.detail === "string"
                    ? result.detail
                    : "Unable to cancel booking."
            );
        }

        alert("Booking cancelled successfully!");

        await loadBookings();

    } catch (error) {
        alert(error.message);
    }
}

document.addEventListener("DOMContentLoaded", loadBookings);


// =====================================
// SeatSure Organizer Event Management
// =====================================

// Create a new event
const createEventForm = document.getElementById("create-event-form");

if (createEventForm) {
    createEventForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const token = localStorage.getItem("seatsure_token");
        const message = document.getElementById("create-event-message");
        const button = document.getElementById("create-event-button");

        if (!token) {
            window.location.href = "login.html";
            return;
        }

        const name = document.getElementById("event-title").value.trim();
        const description = document
            .getElementById("event-description-input").value.trim();
        const capacity = Number(
            document.getElementById("event-capacity-input").value
        );

        if (!name || !description ||
            !Number.isInteger(capacity) ||
            capacity < 1 || capacity > 100000) {
            message.textContent = "Please enter valid event details.";
            message.className = "auth-message error";
            return;
        }

        button.disabled = true;
        message.textContent = "Publishing your event...";
        message.className = "auth-message";

        try {
            const response = await fetch(`${API_BASE_URL}/events`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    name: name,
                    description: description,
                    capacity: capacity
                })
            });

            const result = await response.json();

            if (response.status === 401) {
                localStorage.removeItem("seatsure_token");
                window.location.href = "login.html";
                return;
            }

            if (!response.ok) {
                throw new Error(
                    typeof result.detail === "string"
                        ? result.detail
                        : "Unable to publish event."
                );
            }

            message.textContent = "Event published successfully!";
            message.className = "auth-message success";

            createEventForm.reset();

            await loadOrganizerEvents();

        } catch (error) {
            message.textContent = error.message;
            message.className = "auth-message error";
        } finally {
            button.disabled = false;
        }
    });
}


// Load events in the organizer dashboard
async function loadOrganizerEvents() {
    const container = document.getElementById("organizer-events");

    if (!container) return;

    try {
        const response = await fetch(`${API_BASE_URL}/events`);

        if (!response.ok) {
            throw new Error("Unable to load published events.");
        }

        const events = await response.json();

        container.innerHTML = "";

        if (events.length === 0) {
            container.textContent = "You haven't published any events yet.";
            return;
        }

        events.forEach(event => {
            const card = document.createElement("article");

            card.style.padding = "15px";
            card.style.marginTop = "12px";
            card.style.border = "1px solid #e5e7eb";
            card.style.borderRadius = "10px";

            const title = document.createElement("h4");
            title.textContent = event.name;

            const description = document.createElement("p");
            description.textContent = event.description || "";

            const capacity = document.createElement("p");
            capacity.textContent =
                `Capacity: ${event.capacity} | Reserved: ${event.reserved_seats}`;

            card.append(title, description, capacity);
            container.appendChild(card);
        });

    } catch (error) {
        container.textContent = error.message;
    }
}
