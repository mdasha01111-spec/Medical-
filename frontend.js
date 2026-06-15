const appointmentForm = document.getElementById("appointmentForm");

if (appointmentForm) {
  appointmentForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const formData = {
      firstName: document.getElementById("firstName").value,
      lastName: document.getElementById("lastName").value,
      middleName: document.getElementById("middleName").value,
      age: document.getElementById("age").value,
      phone: document.getElementById("phone").value,
      email: document.getElementById("email").value,
      date: document.getElementById("date").value,
      time: document.getElementById("time").value,
      doctor: document.getElementById("doctor").value,
      symptoms: document.getElementById("symptoms").value,
      accountPassword: document.getElementById("accountPassword")?.value || ""
    };

    try {
      const response = await fetch("/submit_patient", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(formData)
      });

      const result = await response.json();

      if (response.status === 409) {
        const accountBox = document.getElementById("accountPasswordBox");
        const accountPassword = document.getElementById("accountPassword");

        if (accountBox && accountPassword) {
          accountBox.style.display = "block";
          accountPassword.required = true;
          accountPassword.focus();
        }

        alert(result.message || "Створіть пароль для кабінету пацієнта.");
        return;
      }

      if (response.ok && result.status === "Success") {
        alert("Пацієнта успішно записано!");
        appointmentForm.reset();
        const accountBox = document.getElementById("accountPasswordBox");
        const accountPassword = document.getElementById("accountPassword");

        if (accountBox && accountPassword) {
          accountBox.style.display = "none";
          accountPassword.required = false;
        }
      } else {
        alert("Помилка: " + (result.message || "Не вдалося зберегти дані."));
      }
    } catch (error) {
      console.error("Помилка мережі:", error);
      alert("Сервер не відповідає. Перевірте з'єднання.");
    }
  });
}

const registerForm = document.getElementById("registerForm");

if (registerForm) {
  registerForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password1").value;
    const confirmPassword = document.getElementById("password2").value;

    if (!email.includes("@")) {
      alert("Введіть коректний email");
      return;
    }

    if (password !== confirmPassword) {
      alert("Паролі не співпадають");
      return;
    }

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      });
      const result = await response.json();

      if (!response.ok) {
        alert("Помилка: " + (result.message || "Не вдалося зареєструватися."));
        return;
      }

      alert("Реєстрація успішна! Тепер можна переглянути свої записи в кабінеті.");
      registerForm.reset();
      window.location.href = "account.html";
    } catch (error) {
      console.error("Помилка реєстрації:", error);
      alert("Сервер не відповідає. Спробуйте пізніше.");
    }
  });
}

const reviewForm = document.getElementById("reviewForm");

if (reviewForm) {
  reviewForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const formData = {
      name: document.getElementById("reviewName").value,
      text: document.getElementById("reviewText").value,
      clinicRating: document.getElementById("clinicRating").value,
      doctor: document.getElementById("reviewDoctor").value,
      doctorRating: document.getElementById("doctorRating").value
    };

    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(formData)
      });
      const result = await response.json();

      if (!response.ok) {
        alert("Помилка: " + (result.message || "Не вдалося зберегти відгук."));
        return;
      }

      alert("Дякуємо за відгук!");
      reviewForm.reset();
    } catch (error) {
      console.error("Помилка збереження відгуку:", error);
      alert("Сервер не відповідає. Спробуйте пізніше.");
    }
  });
}

const loginBtn = document.getElementById("loginBtn");

if (loginBtn) {
  loginBtn.addEventListener("click", function() {
    const login = document.getElementById("adminLogin").value.trim();
    const password = document.getElementById("adminPassword").value;

    if (login === "admin" && password === "12345") {
      window.location.href = "admin-panel.html";
    } else {
      alert("Неправильний логін або пароль");
    }
  });
}

const appointmentsTable = document.getElementById("appointmentsTable");
const searchInput = document.getElementById("searchInput");
const accountForm = document.getElementById("accountForm");
const userAppointmentsTable = document.getElementById("userAppointmentsTable");
const adminReviewsTable = document.getElementById("adminReviewsTable");
let allAppointments = [];

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderStars(rating) {
  const value = Math.max(0, Math.min(5, Number.parseInt(rating, 10) || 0));
  return "★".repeat(value) + "☆".repeat(5 - value);
}

function renderReviewRatings(review) {
  const parts = [];

  if (review.clinicRating) {
    parts.push(`
      <div class="stars" aria-label="Оцінка клініки ${escapeHtml(review.clinicRating)} з 5">
        Клініка: ${renderStars(review.clinicRating)}
      </div>
    `);
  }

  if (review.doctor && review.doctorRating) {
    parts.push(`
      <div class="stars doctor-stars" aria-label="Оцінка лікаря ${escapeHtml(review.doctorRating)} з 5">
        ${escapeHtml(review.doctor)}: ${renderStars(review.doctorRating)}
      </div>
    `);
  }

  return parts.join("");
}

function renderClinicRating(review) {
  if (!review.clinicRating) {
    return "";
  }

  return `
    <div class="stars" aria-label="Оцінка клініки ${escapeHtml(review.clinicRating)} з 5">
      Клініка: ${renderStars(review.clinicRating)}
    </div>
  `;
}

function renderEditableCell(field, value, type = "text") {
  return `
    <td>
      <span class="admin-cell-value">${escapeHtml(value)}</span>
      <input class="admin-edit-input" data-field="${field}" type="${type}" value="${escapeHtml(value)}">
    </td>
  `;
}

function renderAppointments(appointments) {
  if (!appointmentsTable) {
    return;
  }

  if (appointments.length === 0) {
    appointmentsTable.innerHTML = '<tr><td colspan="11">Записів немає</td></tr>';
    return;
  }

  appointmentsTable.innerHTML = appointments.map((app) => `
    <tr data-index="${app.index}">
      ${renderEditableCell("firstName", app.firstName)}
      ${renderEditableCell("lastName", app.lastName)}
      ${renderEditableCell("middleName", app.middleName)}
      ${renderEditableCell("age", app.age, "number")}
      ${renderEditableCell("phone", app.phone, "tel")}
      ${renderEditableCell("email", app.email, "email")}
      ${renderEditableCell("doctor", app.doctor)}
      ${renderEditableCell("date", app.date, "date")}
      ${renderEditableCell("time", app.time, "time")}
      ${renderEditableCell("symptoms", app.symptoms)}
      <td>
        <div class="admin-actions">
          <button type="button" class="admin-action edit" data-index="${app.index}">Редагувати</button>
          <button type="button" class="admin-action save" data-index="${app.index}">Зберегти</button>
          <button type="button" class="admin-action cancel" data-index="${app.index}">Скасувати</button>
          <button type="button" class="admin-action delete" data-index="${app.index}">Видалити</button>
          <button type="button" class="admin-action confirm" data-index="${app.index}">Підтвердити</button>
        </div>
      </td>
    </tr>
  `).join("");
}

function getVisibleAppointments() {
  const query = searchInput ? searchInput.value.trim().toLowerCase() : "";

  if (!query) {
    return allAppointments;
  }

  return allAppointments.filter(app =>
    Object.entries(app).some(([key, value]) =>
      key !== "index" && String(value).toLowerCase().includes(query)
    )
  );
}

function refreshAppointmentsTable() {
  renderAppointments(getVisibleAppointments());
}

async function loadAppointments() {
  const response = await fetch("/api/appointments");

  if (!response.ok) {
    throw new Error("Не вдалося завантажити записи");
  }

  const data = await response.json();
  allAppointments = data.map((appointment, index) => ({
    ...appointment,
    index
  }));
  refreshAppointmentsTable();
}

async function deleteAppointment(index) {
  const response = await fetch(`/api/appointments/${index}`, {
    method: "DELETE"
  });

  let result = {};

  try {
    result = await response.json();
  } catch (error) {
    result = {};
  }

  if (!response.ok) {
    throw new Error(result.message || "Не вдалося видалити запис");
  }

  await loadAppointments();
}

function getAppointmentFromRow(row) {
  const data = {};

  row.querySelectorAll(".admin-edit-input").forEach(input => {
    data[input.dataset.field] = input.value.trim();
  });

  return data;
}

async function updateAppointment(index, data) {
  const response = await fetch(`/api/appointments/${index}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(data)
  });

  let result = {};

  try {
    result = await response.json();
  } catch (error) {
    result = {};
  }

  if (!response.ok) {
    throw new Error(result.message || "Не вдалося оновити запис");
  }

  await loadAppointments();
}

async function loadReviews() {
  const reviewsList = document.getElementById("reviewsList");

  if (!reviewsList) {
    return;
  }

  try {
    const response = await fetch("/api/reviews");

    if (!response.ok) {
      throw new Error("Не вдалося завантажити відгуки");
    }

    const reviews = await response.json();
    const visibleReviews = reviews.slice(0, 6);

    if (visibleReviews.length === 0) {
      reviewsList.innerHTML = '<p class="empty-text">Поки що відгуків немає. Будьте першими!</p>';
      return;
    }

    reviewsList.innerHTML = visibleReviews.map(review => `
      <article class="review-card">
        <h3>${escapeHtml(review.name)}</h3>
        ${renderClinicRating(review)}
        <p>${escapeHtml(review.text)}</p>
      </article>
    `).join("");
  } catch (error) {
    console.error("Помилка завантаження відгуків:", error);
    reviewsList.innerHTML = '<p class="empty-text">Не вдалося завантажити відгуки.</p>';
  }
}

function renderDoctorRatings(reviews) {
  const ratingBoxes = document.querySelectorAll("[data-doctor-rating]");

  if (ratingBoxes.length === 0) {
    return;
  }

  ratingBoxes.forEach(box => {
    const doctor = box.dataset.doctorRating;
    const doctorReviews = reviews.filter(review =>
      review.doctor === doctor && Number.parseInt(review.doctorRating, 10) > 0
    );

    if (doctorReviews.length === 0) {
      box.innerHTML = '<span class="rating-muted">Оцінок лікаря ще немає</span>';
      return;
    }

    const total = doctorReviews.reduce((sum, review) => sum + Number.parseInt(review.doctorRating, 10), 0);
    const average = total / doctorReviews.length;
    const roundedAverage = Math.round(average);

    box.innerHTML = `
      <div class="doctor-rating-stars">${renderStars(roundedAverage)}</div>
      <span>${average.toFixed(1)} з 5 на основі ${doctorReviews.length} відгуків</span>
    `;
  });
}

async function loadDoctorRatings() {
  if (!document.querySelector("[data-doctor-rating]")) {
    return;
  }

  try {
    const response = await fetch("/api/reviews");

    if (!response.ok) {
      throw new Error("Не вдалося завантажити оцінки лікарів");
    }

    renderDoctorRatings(await response.json());
  } catch (error) {
    console.error("Помилка завантаження оцінок лікарів:", error);
  }
}

function renderAdminReviews(reviews) {
  if (!adminReviewsTable) {
    return;
  }

  if (reviews.length === 0) {
    adminReviewsTable.innerHTML = '<tr><td colspan="7">Відгуків немає</td></tr>';
    return;
  }

  adminReviewsTable.innerHTML = reviews.map((review, index) => `
    <tr>
      <td>${escapeHtml(review.name)}</td>
      <td>${renderStars(review.clinicRating)}</td>
      <td>${escapeHtml(review.doctor || "-")}</td>
      <td>${review.doctorRating ? renderStars(review.doctorRating) : "-"}</td>
      <td>${escapeHtml(review.text)}</td>
      <td>${review.createdAt ? escapeHtml(new Date(review.createdAt).toLocaleDateString("uk-UA")) : "-"}</td>
      <td>
        <button type="button" class="admin-action delete review-delete" data-index="${index}">Видалити</button>
      </td>
    </tr>
  `).join("");
}

async function loadAdminReviews() {
  if (!adminReviewsTable) {
    return;
  }

  try {
    const response = await fetch("/api/reviews");

    if (!response.ok) {
      throw new Error("Не вдалося завантажити відгуки");
    }

    renderAdminReviews(await response.json());
  } catch (error) {
    console.error("Помилка завантаження відгуків для адміністратора:", error);
    adminReviewsTable.innerHTML = '<tr><td colspan="7">Не вдалося завантажити відгуки</td></tr>';
  }
}

async function deleteReview(index) {
  const response = await fetch(`/api/reviews/${index}`, {
    method: "DELETE"
  });

  let result = {};

  try {
    result = await response.json();
  } catch (error) {
    result = {};
  }

  if (!response.ok) {
    throw new Error(result.message || "Не вдалося видалити відгук");
  }

  await loadAdminReviews();
}

if (appointmentsTable) {
  loadAppointments()
    .catch(error => {
      console.error("Помилка завантаження записів:", error);
      appointmentsTable.innerHTML = '<tr><td colspan="11">Не вдалося завантажити записи</td></tr>';
    });

  appointmentsTable.addEventListener("click", function(event) {
    const button = event.target.closest(".admin-action");

    if (!button) {
      return;
    }

    const row = button.closest("tr");

    if (button.classList.contains("confirm")) {
      row.classList.add("is-confirmed");
      return;
    }

    if (button.classList.contains("delete")) {
      const index = Number.parseInt(button.dataset.index, 10);

      if (!Number.isInteger(index)) {
        alert("Не вдалося визначити запис для видалення.");
        return;
      }

      if (!confirm("Видалити цей запис?")) {
        return;
      }

      button.disabled = true;
      deleteAppointment(index)
        .catch(error => {
          console.error("Помилка видалення запису:", error);
          alert(error.message);
          button.disabled = false;
        });
      return;
    }

    if (button.classList.contains("edit")) {
      row.classList.add("is-editing");
      return;
    }

    if (button.classList.contains("cancel")) {
      row.classList.remove("is-editing");
      return;
    }

    if (button.classList.contains("save")) {
      const index = Number.parseInt(button.dataset.index, 10);

      if (!Number.isInteger(index)) {
        alert("Не вдалося визначити запис для редагування.");
        return;
      }

      button.disabled = true;
      updateAppointment(index, getAppointmentFromRow(row))
        .catch(error => {
          console.error("Помилка редагування запису:", error);
          alert(error.message);
          button.disabled = false;
        });
    }
  });

  if (searchInput) {
    searchInput.addEventListener("input", function() {
      refreshAppointmentsTable();
    });
  }
}

if (adminReviewsTable) {
  loadAdminReviews();

  adminReviewsTable.addEventListener("click", function(event) {
    const button = event.target.closest(".review-delete");

    if (!button) {
      return;
    }

    const index = Number.parseInt(button.dataset.index, 10);

    if (!Number.isInteger(index)) {
      alert("Не вдалося визначити відгук для видалення.");
      return;
    }

    if (!confirm("Видалити цей відгук?")) {
      return;
    }

    button.disabled = true;
    deleteReview(index)
      .catch(error => {
        console.error("Помилка видалення відгуку:", error);
        alert(error.message);
        button.disabled = false;
      });
  });
}

function renderUserAppointments(appointments) {
  if (!userAppointmentsTable) {
    return;
  }

  if (appointments.length === 0) {
    userAppointmentsTable.innerHTML = '<tr><td colspan="6">У вас поки що немає записів</td></tr>';
    return;
  }

  userAppointmentsTable.innerHTML = appointments.map(appointment => `
    <tr>
      <td>${escapeHtml(appointment.doctor)}</td>
      <td>${escapeHtml(appointment.date)}</td>
      <td>${escapeHtml(appointment.time)}</td>
      <td>${escapeHtml(appointment.symptoms)}</td>
      <td>${escapeHtml(appointment.phone)}</td>
      <td>${escapeHtml(appointment.email)}</td>
    </tr>
  `).join("");
}

if (accountForm) {
  accountForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("accountEmail").value;
    const password = document.getElementById("accountPasswordLogin").value;

    try {
      const response = await fetch("/api/account/appointments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      });
      const result = await response.json();

      if (!response.ok) {
        alert(result.message || "Не вдалося увійти в кабінет.");
        return;
      }

      renderUserAppointments(result);
    } catch (error) {
      console.error("Помилка кабінету:", error);
      alert("Сервер не відповідає. Спробуйте пізніше.");
    }
  });
}

loadReviews();
loadDoctorRatings();
