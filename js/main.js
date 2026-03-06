const form = {
  image: document.getElementById("image-input"),
  name: document.getElementById("full-name"),
  phone: document.getElementById("phone-number"),
  email: document.getElementById("email"),
  address: document.getElementById("address"),
  group: document.getElementById("group"),
  notes: document.getElementById("notes"),
  isFavorite: document.getElementById("isFavorite"),
  isEmergency: document.getElementById("isEmergency"),
};
const insights = {
  total: document.getElementById("total-contacts"),
  favorite: document.getElementById("fav-contacts"),
  emergency: document.getElementById("emergency-contact"),
  headerTotal: document.getElementById("header-total"),
};
const contactContainers = {
  noContacts: document.getElementById("no-contacts"),
  noFavorite: document.getElementById("no-favorite"),
  noEmergency: document.getElementById("no-emergency"),
  all: document.getElementById("contacts"),
  favorite: document.getElementById("favorites-contacts"),
  emergency: document.getElementById("emergency-contacts"),
};
const imagePreview = document.getElementById("image-preview");
const formModal = document.getElementById("add-contact");

const regex = {
  name: /^[A-Za-z\s]{2,50}$/,
  phone: /^(?:\+20|0)?1[0125][0-9]{8}$/,
  email: /^[^@\s\t\r\n]+@[^@\s\t\r\n]+\.[^@\s\t\r\n]+$/,
};

let currentImage = "";
let currentContactId = null;

const contacts = JSON.parse(localStorage.getItem("contacts")) || [];

// Helpers
function getFirstLetters(name) {
  return name
    .toUpperCase()
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0])
    .join("");
}

function generateContactId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function toggleFormModal() {
  bootstrap.Modal.getOrCreateInstance(formModal).toggle();
}

function saveContacts() {
  localStorage.setItem("contacts", JSON.stringify(contacts));
}

function clearForm() {
  imagePreview.src = "";
  if (!imagePreview.classList.contains("d-none")) {
    imagePreview.classList.add("d-none");
  }

  form.image.value = "";
  form.name.value = "";
  form.phone.value = "";
  form.email.value = "";
  form.address.value = "";
  form.group.value = "";
  form.notes.value = "";
  form.isFavorite.checked = false;
  form.isEmergency.checked = false;

  currentContactId = null;
  currentImage = "";

  form.name.classList.remove("is-valid", "is-invalid");
  form.phone.classList.remove("is-valid", "is-invalid");
  form.email.classList.remove("is-valid", "is-invalid");
}

function toggleView(length, section, placeholder) {
  if (length === 0) {
    const containerClasses = contactContainers[section].classList;
    if (!containerClasses.contains("d-none")) {
      containerClasses.add("d-none");
    }

    contactContainers[placeholder].classList.remove("d-none");
  } else {
    const containerClasses = contactContainers[placeholder].classList;
    if (!containerClasses.contains("d-none")) {
      containerClasses.add("d-none");
    }

    contactContainers[section].classList.remove("d-none");
  }
}

function compareStrings(a, b) {
  return a.toLowerCase().includes(b.toLowerCase());
}

// Alerts
function showConfirmation(alert) {
  Swal.fire({
    ...alert,
    icon: "success",
    timer: 2000,
    showConfirmButton: false,
  });
}

function showError(alert) {
  Swal.fire({
    ...alert,
    icon: "error",
  });
}

function showCall(phone) {
  Swal.fire({
    icon: "info",
    title: "Calling...",
    text: `Calling ${phone}`,
  });
}

// Validation
function inputFeedback(field, input) {
  const inputRegex = regex[field];
  const value = input.value;

  const element = form[field].classList;

  if (inputRegex.test(value)) {
    element.add("is-valid");
    element.remove("is-invalid");
  } else {
    element.remove("is-valid");
    element.add("is-invalid");
  }
}

function validateContact(contact) {
  //  Name
  if (!contact.name.trim()) {
    showError({
      title: "Missing Name",
      text: "Please enter a name for the contact!",
    });
    return false;
  }
  if (!regex.name.test(contact.name)) {
    showError({
      title: "Invalid Name",
      text: "Name should contain only letters and spaces (2-50 characters)",
    });
    return false;
  }

  // Phone
  if (!contact.phone) {
    showError({
      title: "Missing Phone",
      text: "Please enter a phone number!",
    });
    return false;
  }
  if (!regex.phone.test(contact.phone)) {
    showError({
      title: "Invalid Phone",
      text: "Please enter a valid Egyptian phone number (e.g., 01012345678 or +201012345678)",
    });
    return false;
  }
  const contactFound = contacts.find((c) => c.phone === contact.phone);
  if (contactFound && contact.id !== contactFound.id) {
    showError({
      title: "Duplicate Phone Number",
      text: `A contact with this phone number already exists: ${contactFound.name}`,
    });
    return false;
  }

  // Email
  if (!regex.email.test(contact.email)) {
    showError({
      title: "Invalid Email",
      text: "Please enter a valid email address",
    });
    return false;
  }

  return true;
}

function checkEmail(email) {
  if (email) return;
  showError({
    title: "No Email",
    text: "This contact does not have an email address.",
  });
}

// Handlers
function handleImageUpload() {
  const file = form.image.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    const content = e.target.result;

    imagePreview.src = content;
    imagePreview.classList.remove("d-none");

    currentImage = content;
  };
  reader.readAsDataURL(file);
}

function handleSearchInput(input) {
  const value = input.value;

  const filteredContacts = [];
  for (let i = 0; i < contacts.length; ++i) {
    const contact = contacts[i];
    if (
      compareStrings(contact.name, value) ||
      compareStrings(contact.email, value) ||
      compareStrings(contact.phone, value)
    ) {
      filteredContacts.push(contact);
    }
  }

  displayAllContacts(filteredContacts);
}

// Display Functions
function calcInsights() {
  const total = contacts.length;

  let favorite = 0;
  let emergency = 0;
  for (let i = 0; i < contacts.length; ++i) {
    if (contacts[i].isFavorite) {
      favorite++;
    }
    if (contacts[i].isEmergency) {
      emergency++;
    }
  }

  insights.total.innerText = total;
  insights.headerTotal.innerText = total;
  insights.favorite.innerText = favorite;
  insights.emergency.innerText = emergency;
}

function displayAllContacts(data) {
  const contactsLength = data.length;
  toggleView(contactsLength, "all", "noContacts");

  let contactCards = "";
  for (let i = 0; i < contactsLength; ++i) {
    const contact = data[i];
    const firstLetters = getFirstLetters(contact.name);

    contactCards += `
    <div style="min-height: max-content";>
      <div class="contact d-flex flex-column bg-white rounded-4 border border-1 h-100">
        <div class="p-3 d-flex flex-column gap-2 flex-grow-1">
          <!-- Details -->
          <div class="d-flex" style="gap: 0.875rem">
            <div class="position-relative flex-shrink-0">
              <!-- Image -->
              <div
                class="img-box text-lg rounded-4 d-flex text-white fw-semibold overflow-hidden"
              >
              ${
                contact.image
                  ? `<img src="${contact.image}" alt="Contact Image" class="w-100  object-fit-cover">`
                  : `<span class="m-auto">${firstLetters}</span>`
              }
              </div>
              ${
                contact.isFavorite
                  ? `
                <!-- Favorite Badge -->
                <div
                  class="fav-badge text-white position-absolute rounded-circle d-flex"
                >
                  <svg
                    width="0.55rem"
                    height="0.55rem"
                    class="m-auto"
                    aria-hidden="true"
                    focusable="false"
                    data-prefix="fas"
                    data-icon="star"
                    role="img"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 576 512"
                    data-fa-i2svg=""
                  >
                    <path
                      fill="currentColor"
                      d="M316.9 18C311.6 7 300.4 0 288.1 0s-23.4 7-28.8 18L195 150.3 51.4 171.5c-12 1.8-22 10.2-25.7 21.7s-.7 24.2 7.9 32.7L137.8 329 113.2 474.7c-2 12 3 24.2 12.9 31.3s23 8 33.8 2.3l128.3-68.5 128.3 68.5c10.8 5.7 23.9 4.9 33.8-2.3s14.9-19.3 12.9-31.3L438.5 329 542.7 225.9c8.6-8.5 11.7-21.2 7.9-32.7s-13.7-19.9-25.7-21.7L381.2 150.3 316.9 18z"
                    ></path>
                  </svg>
                </div>
                `
                  : ""
              }
              ${
                contact.isEmergency
                  ? `
                <!-- Emergency Badge -->
                <div
                  class="emergency-badge text-white position-absolute rounded-circle d-flex"
                >
                  <svg
                    width="0.55rem"
                    height="0.55rem"
                    class="m-auto"
                    aria-hidden="true"
                    focusable="false"
                    data-prefix="fas"
                    data-icon="heart-pulse"
                    role="img"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 512 512"
                    data-fa-i2svg=""
                  >
                    <path
                      fill="currentColor"
                      d="M228.3 469.1L47.6 300.4c-4.2-3.9-8.2-8.1-11.9-12.4h87c22.6 0 43-13.6 51.7-34.5l10.5-25.2 49.3 109.5c3.8 8.5 12.1 14 21.4 14.1s17.8-5 22-13.3L320 253.7l1.7 3.4c9.5 19 28.9 31 50.1 31H476.3c-3.7 4.3-7.7 8.5-11.9 12.4L283.7 469.1c-7.5 7-17.4 10.9-27.7 10.9s-20.2-3.9-27.7-10.9zM503.7 240h-132c-3 0-5.8-1.7-7.2-4.4l-23.2-46.3c-4.1-8.1-12.4-13.3-21.5-13.3s-17.4 5.1-21.5 13.3l-41.4 82.8L205.9 158.2c-3.9-8.7-12.7-14.3-22.2-14.1s-18.1 5.9-21.8 14.8l-31.8 76.3c-1.2 3-4.2 4.9-7.4 4.9H16c-2.6 0-5 .4-7.3 1.1C3 225.2 0 208.2 0 190.9v-5.8c0-69.9 50.5-129.5 119.4-141C165 36.5 211.4 51.4 244 84l12 12 12-12c32.6-32.6 79-47.5 124.6-39.9C461.5 55.6 512 115.2 512 185.1v5.8c0 16.9-2.8 33.5-8.3 49.1z"
                    ></path>
                  </svg>
                </div>
                `
                  : ""
              }
            </div>

            <!-- Name & Phone Number -->
            <div class="overflow-hidden">
              <h3 class="mb-0 pt-1 fw-semibold text-main fs-6">
                ${contact.name}
              </h3>
              <div class="d-flex align-items-center mt-1 gap-2">
                <div
                  class="phone-icon-box rounded-3 d-flex flex-shrink-0"
                >
                  <svg
                    width="0.65rem"
                    height="0.65rem"
                    class="m-auto"
                    aria-hidden="true"
                    focusable="false"
                    data-prefix="fas"
                    data-icon="phone"
                    role="img"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 512 512"
                    data-fa-i2svg=""
                  >
                    <path
                      fill="currentColor"
                      d="M164.9 24.6c-7.7-18.6-28-28.5-47.4-23.2l-88 24C12.1 30.2 0 46 0 64C0 311.4 200.6 512 448 512c18 0 33.8-12.1 38.6-29.5l24-88c5.3-19.4-4.6-39.7-23.2-47.4l-96-40c-16.3-6.8-35.2-2.1-46.3 11.6L304.7 368C234.3 334.7 177.3 277.7 144 207.3L193.3 167c13.7-11.2 18.4-30 11.6-46.3l-40-96z"
                    ></path>
                  </svg>
                </div>
                <span class="text-sm text-secondary-dark"
                  >${contact.phone}</span
                >
              </div>
            </div>
          </div>

          ${
            contact.email
              ? `
            <!-- Email -->
            <div class="d-flex align-items-center mt-1 gap-2 mt-1">
              <div
                class="email-icon-box rounded-3 d-flex flex-shrink-0"
              >
                <svg
                  width="0.75rem"
                  height="0.75rem"
                  class="m-auto"
                  aria-hidden="true"
                  focusable="false"
                  data-prefix="fas"
                  data-icon="envelope"
                  role="img"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 512 512"
                  data-fa-i2svg=""
                >
                  <path
                    fill="currentColor"
                    d="M48 64C21.5 64 0 85.5 0 112c0 15.1 7.1 29.3 19.2 38.4L236.8 313.6c11.4 8.5 27 8.5 38.4 0L492.8 150.4c12.1-9.1 19.2-23.3 19.2-38.4c0-26.5-21.5-48-48-48H48zM0 176V384c0 35.3 28.7 64 64 64H448c35.3 0 64-28.7 64-64V176L294.4 339.2c-22.8 17.1-54 17.1-76.8 0L0 176z"
                  ></path>
                </svg>
              </div>
              <span class="text-sm text-secondary-dark"
                >${contact.email}</span
              >
            </div>
          `
              : ""
          }

          ${
            contact.address
              ? `  
            <!-- Address -->
            <div class="d-flex align-items-center mt-1 gap-2 mt-1">
              <div
                class="address-icon-box rounded-3 d-flex flex-shrink-0"
              >
                <svg
                  width="0.75rem"
                  height="0.75rem"
                  class="m-auto"
                  aria-hidden="true"
                  focusable="false"
                  data-prefix="fas"
                  data-icon="location-dot"
                  role="img"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 384 512"
                  data-fa-i2svg=""
                >
                  <path
                    fill="currentColor"
                    d="M215.7 499.2C267 435 384 279.4 384 192C384 86 298 0 192 0S0 86 0 192c0 87.4 117 243 168.3 307.2c12.3 15.3 35.1 15.3 47.4 0zM192 128a64 64 0 1 1 0 128 64 64 0 1 1 0-128z"
                  ></path>
                </svg>
                
              </div>
              <span class="text-sm text-secondary-dark"
                >${contact.address}</span
              >
            </div>
            `
              : ""
          }

          <div class="d-flex gap-2">
            ${
              contact.group
                ? `
              <!-- Group Badge -->
              <span
                class="body-badge-${
                  contact.group
                } mt-1 px-2 py-1 rounded-2 fw-medium" style="font-size: 10px"
                  >${
                    contact.group[0].toUpperCase() + contact.group.slice(1)
                  }</span
                >
              `
                : ""
            }
 
            ${
              contact.isEmergency
                ? `
              <!-- Emergency Badge -->
              <div
                class="body-badge-emergency d-flex align-items-center gap-2 mt-1 px-2 py-1 rounded-2 align-self-start"
              >
                <svg
                  width="0.65rem"
                  height="0.65rem"
                  aria-hidden="true"
                  focusable="false"
                  data-prefix="fas"
                  data-icon="heart-pulse"
                  role="img"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 512 512"
                  data-fa-i2svg=""
                >
                  <path
                    fill="currentColor"
                    d="M228.3 469.1L47.6 300.4c-4.2-3.9-8.2-8.1-11.9-12.4h87c22.6 0 43-13.6 51.7-34.5l10.5-25.2 49.3 109.5c3.8 8.5 12.1 14 21.4 14.1s17.8-5 22-13.3L320 253.7l1.7 3.4c9.5 19 28.9 31 50.1 31H476.3c-3.7 4.3-7.7 8.5-11.9 12.4L283.7 469.1c-7.5 7-17.4 10.9-27.7 10.9s-20.2-3.9-27.7-10.9zM503.7 240h-132c-3 0-5.8-1.7-7.2-4.4l-23.2-46.3c-4.1-8.1-12.4-13.3-21.5-13.3s-17.4 5.1-21.5 13.3l-41.4 82.8L205.9 158.2c-3.9-8.7-12.7-14.3-22.2-14.1s-18.1 5.9-21.8 14.8l-31.8 76.3c-1.2 3-4.2 4.9-7.4 4.9H16c-2.6 0-5 .4-7.3 1.1C3 225.2 0 208.2 0 190.9v-5.8c0-69.9 50.5-129.5 119.4-141C165 36.5 211.4 51.4 244 84l12 12 12-12c32.6-32.6 79-47.5 124.6-39.9C461.5 55.6 512 115.2 512 185.1v5.8c0 16.9-2.8 33.5-8.3 49.1z"
                  ></path>
                </svg>
                <span class="fw-medium" style="font-size: 10px"
                  >Emergency</span
                >
              </div>
              `
                : ""
            }
          </div>
        </div>

        <!-- Actions -->
        <div
          class="actions border-top border-1 py-2 px-3 d-flex align-items-center justify-content-between"
        >
          <!-- Quick Actions -->
          <div class="d-flex gap-2">
            <!-- Call -->
            <a  href="tel:${contact.phone}" onclick="return showCall(${
              contact.phone
            })" class="icon-box call btn rounded-3 d-flex">
              <svg
                width="0.825rem"
                height="0.825rem"
                class="m-auto"
                aria-hidden="true"
                focusable="false"
                data-prefix="fas"
                data-icon="phone"
                role="img"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 512 512"
                data-fa-i2svg=""
              >
                <path
                  fill="currentColor"
                  d="M164.9 24.6c-7.7-18.6-28-28.5-47.4-23.2l-88 24C12.1 30.2 0 46 0 64C0 311.4 200.6 512 448 512c18 0 33.8-12.1 38.6-29.5l24-88c5.3-19.4-4.6-39.7-23.2-47.4l-96-40c-16.3-6.8-35.2-2.1-46.3 11.6L304.7 368C234.3 334.7 177.3 277.7 144 207.3L193.3 167c13.7-11.2 18.4-30 11.6-46.3l-40-96z"
                ></path>
              </svg>
            </a>

            <!-- Email -->
            <a href="${
              contact.email ? `mailto:${contact.email}` : "#"
            }" onclick="checkEmail(${
              contact.email
            })" class="icon-box email btn rounded-3 d-flex">
              <svg
                width="0.825rem"
                height="0.825rem"
                class="m-auto"
                aria-hidden="true"
                focusable="false"
                data-prefix="fas"
                data-icon="envelope"
                role="img"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 512 512"
                data-fa-i2svg=""
              >
                <path
                  fill="currentColor"
                  d="M48 64C21.5 64 0 85.5 0 112c0 15.1 7.1 29.3 19.2 38.4L236.8 313.6c11.4 8.5 27 8.5 38.4 0L492.8 150.4c12.1-9.1 19.2-23.3 19.2-38.4c0-26.5-21.5-48-48-48H48zM0 176V384c0 35.3 28.7 64 64 64H448c35.3 0 64-28.7 64-64V176L294.4 339.2c-22.8 17.1-54 17.1-76.8 0L0 176z"
                ></path>
              </svg>
            </a>
          </div>

          <!-- Edit Contact -->
          <div class="d-flex gap-2">
            <!-- Star -->
            <button
              class="icon-box star ${
                contact.isFavorite ? "selected" : ""
              } btn rounded-3 d-flex text-secondary-light"
              onclick="toggleContact('isFavorite', '${contact.id}')"
            >
              ${
                contact.isFavorite
                  ? `
                <svg
                  width="1rem"
                  height="1rem"
                  class="m-auto"
                  aria-hidden="true"
                  focusable="false"
                  data-prefix="fas"
                  data-icon="star"
                  role="img"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 576 512"
                  data-fa-i2svg=""
                >
                  <path
                    fill="currentColor"
                    d="M316.9 18C311.6 7 300.4 0 288.1 0s-23.4 7-28.8 18L195 150.3 51.4 171.5c-12 1.8-22 10.2-25.7 21.7s-.7 24.2 7.9 32.7L137.8 329 113.2 474.7c-2 12 3 24.2 12.9 31.3s23 8 33.8 2.3l128.3-68.5 128.3 68.5c10.8 5.7 23.9 4.9 33.8-2.3s14.9-19.3 12.9-31.3L438.5 329 542.7 225.9c8.6-8.5 11.7-21.2 7.9-32.7s-13.7-19.9-25.7-21.7L381.2 150.3 316.9 18z"
                  ></path>
                </svg>
                `
                  : `
                <svg
                  width="1rem"
                  height="1rem"
                  class="m-auto"
                  aria-hidden="true"
                  focusable="false"
                  data-prefix="far"
                  data-icon="star"
                  role="img"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 576 512"
                  data-fa-i2svg=""
                >
                  <path
                    fill="currentColor"
                    d="M287.9 0c9.2 0 17.6 5.2 21.6 13.5l68.6 141.3 153.2 22.6c9 1.3 16.5 7.6 19.3 16.3s.5 18.1-5.9 24.5L433.6 328.4l26.2 155.6c1.5 9-2.2 18.1-9.6 23.5s-17.3 6-25.3 1.7l-137-73.2L151 509.1c-8.1 4.3-17.9 3.7-25.3-1.7s-11.2-14.5-9.7-23.5l26.2-155.6L31.1 218.2c-6.5-6.4-8.7-15.9-5.9-24.5s10.3-14.9 19.3-16.3l153.2-22.6L266.3 13.5C270.4 5.2 278.7 0 287.9 0zm0 79L235.4 187.2c-3.5 7.1-10.2 12.1-18.1 13.3L99 217.9 184.9 303c5.5 5.5 8.1 13.3 6.8 21L171.4 443.7l105.2-56.2c7.1-3.8 15.6-3.8 22.6 0l105.2 56.2L384.2 324.1c-1.3-7.7 1.2-15.5 6.8-21l85.9-85.1L358.6 200.5c-7.8-1.2-14.6-6.1-18.1-13.3L287.9 79z"
                  ></path>
                </svg>
                `
              }
            </button>

            <!-- Emergency -->
            <button
              class="icon-box emergency ${
                contact.isEmergency ? "selected" : ""
              } btn rounded-3 d-flex text-secondary-light"
              onclick="toggleContact('isEmergency', '${contact.id}')"
            >
              ${
                contact.isEmergency
                  ? `
                <svg
                  width="1rem"
                  height="1rem"
                  class="m-auto"
                  aria-hidden="true"
                  focusable="false"
                  data-prefix="fas"
                  data-icon="heart-pulse"
                  role="img"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 512 512"
                  data-fa-i2svg=""
                >
                  <path
                    fill="currentColor"
                    d="M228.3 469.1L47.6 300.4c-4.2-3.9-8.2-8.1-11.9-12.4h87c22.6 0 43-13.6 51.7-34.5l10.5-25.2 49.3 109.5c3.8 8.5 12.1 14 21.4 14.1s17.8-5 22-13.3L320 253.7l1.7 3.4c9.5 19 28.9 31 50.1 31H476.3c-3.7 4.3-7.7 8.5-11.9 12.4L283.7 469.1c-7.5 7-17.4 10.9-27.7 10.9s-20.2-3.9-27.7-10.9zM503.7 240h-132c-3 0-5.8-1.7-7.2-4.4l-23.2-46.3c-4.1-8.1-12.4-13.3-21.5-13.3s-17.4 5.1-21.5 13.3l-41.4 82.8L205.9 158.2c-3.9-8.7-12.7-14.3-22.2-14.1s-18.1 5.9-21.8 14.8l-31.8 76.3c-1.2 3-4.2 4.9-7.4 4.9H16c-2.6 0-5 .4-7.3 1.1C3 225.2 0 208.2 0 190.9v-5.8c0-69.9 50.5-129.5 119.4-141C165 36.5 211.4 51.4 244 84l12 12 12-12c32.6-32.6 79-47.5 124.6-39.9C461.5 55.6 512 115.2 512 185.1v5.8c0 16.9-2.8 33.5-8.3 49.1z"
                  ></path>
                </svg>
                `
                  : `
                <svg
                  width="1rem"
                  height="1rem"
                  class="m-auto"
                  aria-hidden="true"
                  focusable="false"
                  data-prefix="far"
                  data-icon="heart"
                  role="img"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 512 512"
                  data-fa-i2svg=""
                >
                  <path
                    fill="currentColor"
                    d="M225.8 468.2l-2.5-2.3L48.1 303.2C17.4 274.7 0 234.7 0 192.8v-3.3c0-70.4 50-130.8 119.2-144C158.6 37.9 198.9 47 231 69.6c9 6.4 17.4 13.8 25 22.3c4.2-4.8 8.7-9.2 13.5-13.3c3.7-3.2 7.5-6.2 11.5-9c0 0 0 0 0 0C313.1 47 353.4 37.9 392.8 45.4C462 58.6 512 119.1 512 189.5v3.3c0 41.9-17.4 81.9-48.1 110.4L288.7 465.9l-2.5 2.3c-8.2 7.6-19 11.9-30.2 11.9s-22-4.2-30.2-11.9zM239.1 145c-.4-.3-.7-.7-1-1.1l-17.8-20c0 0-.1-.1-.1-.1c0 0 0 0 0 0c-23.1-25.9-58-37.7-92-31.2C81.6 101.5 48 142.1 48 189.5v3.3c0 28.5 11.9 55.8 32.8 75.2L256 430.7 431.2 268c20.9-19.4 32.8-46.7 32.8-75.2v-3.3c0-47.3-33.6-88-80.1-96.9c-34-6.5-69 5.4-92 31.2c0 0 0 0-.1 .1s0 0-.1 .1l-17.8 20c-.3 .4-.7 .7-1 1.1c-4.5 4.5-10.6 7-16.9 7s-12.4-2.5-16.9-7z"
                  ></path>
                </svg>
                `
              }
            </button>

            <!-- Edit -->
            <button
              class="icon-box edit btn rounded-3 d-flex text-secondary-light"
              onclick="setContactValues('${contact.id}')"
            >
              <svg
                width="0.825rem"
                height="0.825rem"
                class="m-auto"
                aria-hidden="true"
                focusable="false"
                data-prefix="fas"
                data-icon="pen"
                role="img"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 512 512"
                data-fa-i2svg=""
              >
                <path
                  fill="currentColor"
                  d="M362.7 19.3L314.3 67.7 444.3 197.7l48.4-48.4c25-25 25-65.5 0-90.5L453.3 19.3c-25-25-65.5-25-90.5 0zm-71 71L58.6 323.5c-10.4 10.4-18 23.3-22.2 37.4L1 481.2C-1.5 489.7 .8 498.8 7 505s15.3 8.5 23.7 6.1l120.3-35.4c14.1-4.2 27-11.8 37.4-22.2L421.7 220.3 291.7 90.3z"
                ></path>
              </svg>
            </button>

            <!-- Delete -->
            <button
              class="icon-box delete btn rounded-3 d-flex text-secondary-light"
              onclick="deleteContact('${contact.id}')"
            >
              <svg
                width="0.825rem"
                height="0.825rem"
                class="m-auto"
                aria-hidden="true"
                focusable="false"
                data-prefix="fas"
                data-icon="trash"
                role="img"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 448 512"
                data-fa-i2svg=""
              >
                <path
                  fill="currentColor"
                  d="M135.2 17.7L128 32H32C14.3 32 0 46.3 0 64S14.3 96 32 96H416c17.7 0 32-14.3 32-32s-14.3-32-32-32H320l-7.2-14.3C307.4 6.8 296.3 0 284.2 0H163.8c-12.1 0-23.2 6.8-28.6 17.7zM416 128H32L53.2 467c1.6 25.3 22.6 45 47.9 45H346.9c25.3 0 46.3-19.7 47.9-45L416 128z"
                ></path>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
    `;
  }

  contactContainers.all.innerHTML = contactCards;
}

function getSideContact(contact, iconClass) {
  const firstLetters = getFirstLetters(contact.name);

  return `
  <div>
    <a
      href="tel:${contact.phone}"
      onclick="return showCall(${contact.phone})"
      class="btn w-100 d-flex align-items-center justify-content-between"
    >
      <div class="d-flex gap-2 align-items-center">
        <!-- Image -->
        <div
          class="img-box flex-shrink-0 text-sm rounded-3 d-flex text-white fw-semibold overflow-hidden"
        >
          ${
            contact.image
              ? `<img src="${contact.image}" alt="Contact Image" class="w-100  object-fit-cover">`
              : `<span class="m-auto">${firstLetters}</span>`
          }
        </div>

        <!-- Name & Phone Number -->
        <div class="overflow-hidden text-start">
          <h4
            class="mb-0 fw-semibold text-main"
            style="font-size: 11px"
          >
            ${contact.name}
          </h4>
          <p
            class="text-secondary-dark mb-0"
            style="font-size: 10px"
          >
            ${contact.phone}
          </p>
        </div>
      </div>

      <div class="icon-box ${iconClass} rounded-3 d-flex flex-shrink-0">
        <svg
          width="0.65rem"
          height="0.65rem"
          class="m-auto"
          aria-hidden="true"
          focusable="false"
          data-prefix="fas"
          data-icon="phone"
          role="img"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 512 512"
          data-fa-i2svg=""
        >
          <path
            fill="currentColor"
            d="M164.9 24.6c-7.7-18.6-28-28.5-47.4-23.2l-88 24C12.1 30.2 0 46 0 64C0 311.4 200.6 512 448 512c18 0 33.8-12.1 38.6-29.5l24-88c5.3-19.4-4.6-39.7-23.2-47.4l-96-40c-16.3-6.8-35.2-2.1-46.3 11.6L304.7 368C234.3 334.7 177.3 277.7 144 207.3L193.3 167c13.7-11.2 18.4-30 11.6-46.3l-40-96z"
          ></path>
        </svg>
      </div>
    </a>
  </div>
  `;
}

function displayFavorites() {
  const favorites = contacts.filter((c) => c.isFavorite);
  const favoriteLength = favorites.length;

  toggleView(favoriteLength, "favorite", "noFavorite");

  let contactCards = "";
  for (let i = 0; i < favoriteLength; ++i) {
    const contact = favorites[i];
    contactCards += getSideContact(contact, "call");
  }

  contactContainers.favorite.innerHTML = contactCards;
}

function displayEmergency() {
  const emergency = contacts.filter((c) => c.isEmergency);
  const emergencyLength = emergency.length;

  toggleView(emergencyLength, "emergency", "noEmergency");

  let contactCards = "";
  for (let i = 0; i < emergencyLength; ++i) {
    const contact = emergency[i];
    contactCards += getSideContact(contact, "emergency-call");
  }

  contactContainers.emergency.innerHTML = contactCards;
}

function display() {
  calcInsights();
  displayAllContacts(contacts);
  displayFavorites();
  displayEmergency();
}

// Actions
function toggleContact(key, id) {
  const contact = contacts.find((contact) => contact.id === id);
  if (!contact) return;

  contact[key] = !contact[key];

  saveContacts();
  display();
}

function deleteContact(id) {
  const contactIndex = contacts.findIndex((contact) => contact.id === id);
  if (contactIndex === -1) return;

  Swal.fire({
    title: "Delete Contact?",
    text: `Are you sure you want to delete ${contacts[contactIndex].name}? This action cannot be undone.`,
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#dc2626",
    cancelButtonColor: "#6b7280",
    confirmButtonText: "Yes, delete it!",
  }).then((result) => {
    if (result.isConfirmed) {
      contacts.splice(contactIndex, 1);
      saveContacts();
      display();
      showConfirmation({
        title: "Deleted!",
        text: "Contact has been deleted.",
      });
    }
  });
}

function setContactValues(id) {
  const contact = contacts.find((contact) => contact.id === id);
  if (!contact) return;

  toggleFormModal();

  currentContactId = id;

  currentImage = contact.image;
  if (contact.image) {
    imagePreview.src = contact.image;
    imagePreview.classList.remove("d-none");
  }

  form.name.value = contact.name;
  form.phone.value = contact.phone;
  form.email.value = contact.email;
  form.address.value = contact.address;
  form.group.value = contact.group;
  form.notes.value = contact.notes;
  form.isFavorite.checked = contact.isFavorite;
  form.isEmergency.checked = contact.isEmergency;
}

function saveContact() {
  const id = currentContactId || generateContactId();
  const contact = {
    id,
    image: currentImage,
    name: form.name.value,
    phone: form.phone.value,
    email: form.email.value,
    address: form.address.value,
    group: form.group.value,
    notes: form.notes.value,
    isFavorite: form.isFavorite.checked,
    isEmergency: form.isEmergency.checked,
  };

  const isValid = validateContact(contact);
  if (!isValid) return;

  let alert;
  if (currentContactId) {
    for (let i = 0; i < contacts.length; ++i) {
      if (contacts[i].id === currentContactId) {
        contacts[i] = contact;
        break;
      }
    }

    alert = {
      title: "Updated!",
      text: "Contact has been updated successfully.",
    };
  } else {
    contacts.push(contact);

    alert = {
      title: "Added!",
      text: "Contact has been added successfully.",
    };
  }

  saveContacts();
  toggleFormModal();
  clearForm();
  display();
  showConfirmation(alert);
}

// on page load
display();
