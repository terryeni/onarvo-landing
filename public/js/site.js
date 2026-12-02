(function () {
  const form = document.getElementById("quote-form");
  const status = document.getElementById("form-status");
  const sticky = document.querySelector(".sticky-cta");
  const quoteCard = document.getElementById("quote");
  const whenRadios = document.querySelectorAll("input[name='whenNeeded']");
  const timeField = document.getElementById("when-time-field");
  const dateField = document.getElementById("when-date-field");

  function showWhenFields() {
    const value = document.querySelector("input[name='whenNeeded']:checked")?.value;
    if (timeField) timeField.hidden = value !== "today_by" && value !== "scheduled";
    if (dateField) dateField.hidden = value !== "scheduled";
    const time = document.getElementById("whenTime");
    const date = document.getElementById("whenDate");
    if (time) time.required = value === "today_by";
    if (date) date.required = value === "scheduled";
  }
  whenRadios.forEach((el) => el.addEventListener("change", showWhenFields));
  showWhenFields();

  if (sticky && "IntersectionObserver" in window) {
    const hideWhenVisible = document.querySelector(".btn-submit") || quoteCard;
    if (hideWhenVisible) {
      const io = new IntersectionObserver(
        (entries) => {
          sticky.classList.toggle("is-hidden", entries[0].isIntersecting);
        },
        { threshold: 0.6 }
      );
      io.observe(hideWhenVisible);
    }
  }

  function markInvalid(name) {
    const field = form?.elements[name];
    if (!field) return;
    if (typeof field.length === "number" && field[0] && !field.classList) {
      for (const el of field) {
        el.classList.add("invalid");
        el.closest(".radio")?.classList.add("invalid");
      }
      field[0].closest("fieldset")?.classList.add("invalid");
      return;
    }
    if (field.classList) field.classList.add("invalid");
  }

  function setErrors(errors) {
    document.querySelectorAll("[data-error-for]").forEach((el) => {
      el.classList.remove("is-on");
      el.textContent = "";
    });
    document.querySelectorAll(".invalid").forEach((el) => el.classList.remove("invalid"));
    if (!errors) return;
    Object.entries(errors).forEach(([name, message]) => {
      markInvalid(name);
      const box = document.querySelector(`[data-error-for="${name}"]`);
      if (box) {
        box.textContent = message;
        box.classList.add("is-on");
      }
    });
  }

  function fallbackContacts() {
    const phone = document.querySelector("[data-contact='phone']");
    const email = document.querySelector("[data-contact='email']");
    const bits = [];
    if (phone) bits.push(phone.outerHTML);
    if (email) bits.push(email.outerHTML);
    return bits.join(" or ");
  }

  if (form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      setErrors(null);
      if (status) {
        status.className = "form-status";
        status.textContent = "Sending your request…";
      }
      const data = Object.fromEntries(new FormData(form).entries());
      const submit = form.querySelector("[type='submit']");
      if (submit) submit.disabled = true;
      try {
        const res = await fetch("/api/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(data),
        });
        const payload = await res.json().catch(() => ({}));
        if (res.status === 400 && payload.errors) {
          setErrors(payload.errors);
          if (status) {
            status.className = "form-status error";
            status.textContent = payload.error || "Please check the highlighted fields.";
          }
          return;
        }
        if (res.status === 429) {
          if (status) {
            status.className = "form-status error";
            status.textContent = payload.error || "Too many quote requests. Try again shortly.";
          }
          return;
        }
        if (!res.ok || !payload.ok) {
          if (status) {
            status.className = "form-status error";
            status.innerHTML = `We could not send that just now. ${fallbackContacts() || "Please try again in a few minutes."}`;
          }
          return;
        }
        form.hidden = true;
        const done = document.getElementById("quote-success");
        if (done) done.hidden = false;
        if (status) status.textContent = "";
        done?.focus?.();
      } catch {
        if (status) {
          status.className = "form-status error";
          status.innerHTML = `We could not send that just now. ${fallbackContacts() || "Please try again in a few minutes."}`;
        }
      } finally {
        if (submit) submit.disabled = false;
      }
    });
  }
})();
