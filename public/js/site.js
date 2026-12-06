(function () {
  document.documentElement.classList.add("js");

  const banner = document.getElementById("cookie-banner");
  if (banner) {
    const cookieName = "sdc_consent";
    const maxAge = 60 * 60 * 24 * 182;

    function readChoice() {
      try {
        const match = document.cookie.match(/(?:^|; )sdc_consent=(granted|denied)/);
        if (match) return match[1];
        return localStorage.getItem(cookieName);
      } catch {
        return null;
      }
    }

    function writeChoice(value) {
      const secure = location.protocol === "https:" ? "; Secure" : "";
      document.cookie = `${cookieName}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
      try {
        localStorage.setItem(cookieName, value);
      } catch {
        /* ignore */
      }
    }

    function applyConsent(value) {
      const ads = value === "granted" ? "granted" : "denied";
      window.dataLayer = window.dataLayer || [];
      function gtag() {
        window.dataLayer.push(arguments);
      }
      const send = typeof window.gtag === "function" ? window.gtag : gtag;
      window.gtag = send;
      send("consent", "update", {
        ad_storage: ads,
        ad_user_data: ads,
        ad_personalization: ads,
        analytics_storage: ads,
      });
    }

    function hideBanner() {
      banner.hidden = true;
      document.body.classList.remove("cookie-open");
    }

    function showBanner() {
      banner.hidden = false;
      document.body.classList.add("cookie-open");
    }

    function choose(value) {
      writeChoice(value);
      applyConsent(value);
      hideBanner();
    }

    document.addEventListener("click", (event) => {
      if (event.target.closest("[data-cookie-accept]")) {
        event.preventDefault();
        choose("granted");
      } else if (event.target.closest("[data-cookie-reject]")) {
        event.preventDefault();
        choose("denied");
      } else if (event.target.closest("[data-cookie-settings]")) {
        event.preventDefault();
        showBanner();
      }
    });

    const existing = readChoice();
    if (existing === "granted" || existing === "denied") hideBanner();
    else showBanner();
  }

  const form = document.getElementById("quote-form");
  const status = document.getElementById("form-status");
  const sticky = document.querySelector(".sticky-cta");
  const quoteCard = document.getElementById("quote");
  const whenRadios = document.querySelectorAll("input[name='whenNeeded']");
  const timeField = document.getElementById("when-time-field");
  const dateField = document.getElementById("when-date-field");
  const progressLabel = document.getElementById("quote-progress");
  const steps = form ? Array.from(form.querySelectorAll(".form-step")) : [];
  const labels = ["from and to", "what and when", "your details"];
  let step = 1;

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

  if (sticky && quoteCard && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        sticky.classList.toggle("is-hidden", entries[0].isIntersecting);
      },
      { threshold: 0.15 }
    );
    io.observe(quoteCard);
  }

  function setStep(n) {
    step = Math.min(3, Math.max(1, n));
    steps.forEach((el) => {
      el.hidden = Number(el.getAttribute("data-step")) !== step;
    });
    document.querySelectorAll("[data-progress]").forEach((el) => {
      const index = Number(el.getAttribute("data-progress"));
      el.classList.toggle("is-current", index === step);
      el.classList.toggle("is-done", index < step);
    });
    if (progressLabel) progressLabel.textContent = `Step ${step} of 3: ${labels[step - 1]}`;
    const first = steps[step - 1]?.querySelector("input, select, textarea");
    first?.focus?.();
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

  function fieldStep(name) {
    const map = {
      collectionPostcode: 1,
      deliveryPostcode: 1,
      itemType: 2,
      weightBand: 2,
      whenNeeded: 2,
      whenTime: 2,
      whenDate: 2,
      name: 3,
      email: 3,
      phone: 3,
      notes: 3,
    };
    return map[name] || 1;
  }

  function jumpToErrors(errors) {
    const names = Object.keys(errors || {});
    if (!names.length) return;
    const first = Math.min(...names.map(fieldStep));
    setStep(first);
  }

  function visibleFields(stepEl) {
    return Array.from(stepEl.querySelectorAll("input, select, textarea")).filter((el) => {
      if (el.name === "website") return false;
      if (el.closest("[hidden]")) return false;
      return true;
    });
  }

  function validateCurrentStep() {
    const stepEl = steps[step - 1];
    if (!stepEl) return true;
    const errors = {};
    const postcode = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;
    for (const field of visibleFields(stepEl)) {
      const name = field.name;
      const value = field.type === "radio" ? form.elements[name]?.value : field.value.trim();
      if (name === "collectionPostcode" || name === "deliveryPostcode") {
        if (!postcode.test(value)) {
          errors[name] =
            name === "collectionPostcode"
              ? "Enter a full UK collection postcode."
              : "Enter a full UK delivery postcode.";
        }
      } else if (name === "itemType" && !value) {
        errors.itemType = "Choose an item type.";
      } else if (name === "weightBand" && !value) {
        errors.weightBand = "Choose a weight band.";
      } else if (name === "whenNeeded" && !value) {
        errors.whenNeeded = "Choose when you need it.";
      } else if (name === "whenTime" && field.required && !value) {
        errors.whenTime = "Enter a time today, for example 16:30.";
      } else if (name === "whenDate" && field.required && !value) {
        errors.whenDate = "Enter the date you need the collection.";
      } else if (name === "name" && value.length < 2) {
        errors.name = "Enter your name.";
      } else if (name === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        errors.email = "Enter a valid email address.";
      } else if (name === "phone" && value.replace(/\D/g, "").length < 10) {
        errors.phone = "Enter a UK phone number.";
      }
    }
    setErrors(Object.keys(errors).length ? errors : null);
    return !Object.keys(errors).length;
  }

  if (form) {
    form.addEventListener("click", (event) => {
      const next = event.target.closest("[data-next]");
      const back = event.target.closest("[data-back]");
      if (next) {
        event.preventDefault();
        if (validateCurrentStep()) setStep(step + 1);
      }
      if (back) {
        event.preventDefault();
        setStep(step - 1);
        setErrors(null);
      }
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!validateCurrentStep()) return;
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
          jumpToErrors(payload.errors);
          setErrors(payload.errors);
          if (status) {
            status.className = "form-status error";
            status.textContent = payload.error || "Please check the highlighted fields. Your details are still here.";
          }
          return;
        }
        if (!res.ok || !payload.ok) {
          if (status) {
            status.className = "form-status error";
            status.textContent =
              payload.error || "We could not send that just now. Your details are still here. Try sending again.";
          }
          return;
        }
        if (!payload.spam) {
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({
            event: "quote_submit",
            collection_postcode: data.collectionPostcode || "",
            delivery_postcode: data.deliveryPostcode || "",
            item_type: data.itemType || "",
            weight_band: data.weightBand || "",
            when_needed: data.whenNeeded || "",
          });
        }
        form.hidden = true;
        const done = document.getElementById("quote-success");
        if (done) done.hidden = false;
        sticky?.classList.add("is-hidden");
        if (status) status.textContent = "";
        done?.focus?.();
      } catch {
        if (status) {
          status.className = "form-status error";
          status.textContent = "We could not send that just now. Your details are still here. Try sending again.";
        }
      } finally {
        if (submit) submit.disabled = false;
      }
    });
  }
})();
