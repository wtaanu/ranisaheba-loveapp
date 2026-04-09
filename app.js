(function () {
  const config = window.APP_CONFIG;

  if (!config) {
    throw new Error("APP_CONFIG is missing.");
  }

  const state = {
    notificationsEnabled: Boolean(config.reminders?.enabledByDefault),
    currentSong: null,
  };

  const slugFromUrl = getSlugFromUrl();
  const expectedSlug = sanitizeSlug(config.site.slug);
  const accessKey = `love-app:${expectedSlug}:unlocked`;
  const passwordKey = `love-app:${expectedSlug}:password`;
  const firstVisitKey = `love-app:${expectedSlug}:visited`;
  const lastWelcomeSongKey = `love-app:${expectedSlug}:last-welcome-song`;

  const els = {
    gateScreen: document.getElementById("gateScreen"),
    app: document.getElementById("app"),
    welcomeOverlay: document.getElementById("welcomeOverlay"),
    gateCopy: document.getElementById("gateCopy"),
    accessForm: document.getElementById("accessForm"),
    accessPassword: document.getElementById("accessPassword"),
    confirmField: document.getElementById("confirmField"),
    confirmPassword: document.getElementById("confirmPassword"),
    accessError: document.getElementById("accessError"),
    passwordLabel: document.getElementById("passwordLabel"),
    accessButton: document.getElementById("accessButton"),
    gateHint: document.getElementById("gateHint"),
    welcomeMessageTitle: document.getElementById("welcomeMessageTitle"),
    welcomeMessage: document.getElementById("welcomeMessage"),
    welcomeSongTitle: document.getElementById("welcomeSongTitle"),
    welcomePlayer: document.getElementById("welcomePlayer"),
    welcomeNextButton: document.getElementById("welcomeNextButton"),
    brandSlug: document.getElementById("brandSlug"),
    partnerName: document.getElementById("partnerName"),
    heroTitle: document.getElementById("heroTitle"),
    heroMessage: document.getElementById("heroMessage"),
    promiseText: document.getElementById("promiseText"),
    reasonsGrid: document.getElementById("reasonsGrid"),
    firstsGrid: document.getElementById("firstsGrid"),
    nextEventLabel: document.getElementById("nextEventLabel"),
    nextEventDate: document.getElementById("nextEventDate"),
    countdownMetrics: document.getElementById("countdownMetrics"),
    timeline: document.getElementById("timeline"),
    memoryGrid: document.getElementById("memoryGrid"),
    openWhenList: document.getElementById("openWhenList"),
    mediaGrid: document.getElementById("mediaGrid"),
    upcomingGrid: document.getElementById("upcomingGrid"),
    futureMemoriesIntro: document.getElementById("futureMemoriesIntro"),
    futureMemoryIdeas: document.getElementById("futureMemoryIdeas"),
    inviteQuestion: document.getElementById("inviteQuestion"),
    inviteDetails: document.getElementById("inviteDetails"),
    inviteStatus: document.getElementById("inviteStatus"),
    yesButton: document.getElementById("yesButton"),
    maybeButton: document.getElementById("maybeButton"),
    notifyToggle: document.getElementById("notifyToggle"),
    quizList: document.getElementById("quizList"),
    quizSubmitButton: document.getElementById("quizSubmitButton"),
    quizResult: document.getElementById("quizResult"),
    missRange: document.getElementById("missRange"),
    meterFill: document.getElementById("meterFill"),
    meterValue: document.getElementById("meterValue"),
    missNote: document.getElementById("missNote"),
    missSubmitButton: document.getElementById("missSubmitButton"),
    missResult: document.getElementById("missResult"),
    clickGifLayer: document.getElementById("clickGifLayer"),
    viewLoveButton: document.getElementById("viewLoveButton"),
    finalLoveMedia: document.getElementById("finalLoveMedia"),
    finalLoveFrame: document.getElementById("finalLoveFrame"),
    finalLoveLink: document.getElementById("finalLoveLink"),
  };

  document.title = config.site.browserTitle || config.site.title;
  els.gateCopy.textContent = config.site.gateMessage;
  els.brandSlug.textContent = `/${expectedSlug}`;
  els.partnerName.textContent = config.site.partnerName;
  els.heroTitle.textContent = config.site.title;
  els.heroMessage.textContent = config.site.heroMessage;
  els.promiseText.textContent = config.site.promise;
  els.inviteQuestion.textContent = config.invite.question;
  els.inviteDetails.textContent = config.invite.details;
  els.welcomeMessageTitle.textContent = config.popups.title;

  configureGate();
  populateLoveReasons();
  populateFirsts();
  populateTimeline();
  populateMemories();
  populateOpenWhen();
  populateMediaLinks();
  populateUpcoming();
  populateFutureMemories();
  populateQuizzes();
  updateMissMeter();
  renderCountdown();
  updateReminderButton();

  const isUnlocked = localStorage.getItem(accessKey) === "true";
  if (slugFromUrl === expectedSlug && isUnlocked) {
    showApp();
    presentWelcomeOverlay();
  }

  els.accessForm.addEventListener("submit", handleAccessSubmit);
  els.welcomeNextButton.addEventListener("click", closeWelcomeOverlay);
  els.notifyToggle.addEventListener("click", handleReminderToggle);
  els.yesButton.addEventListener("click", handleInviteAccepted);
  els.maybeButton.addEventListener("click", function () {
    els.inviteStatus.textContent = config.invite.maybeText;
  });
  els.quizSubmitButton.addEventListener("click", handleQuizSubmit);
  els.missRange.addEventListener("input", updateMissMeter);
  els.missSubmitButton.addEventListener("click", handleMissMeterSubmit);
  els.viewLoveButton.addEventListener("click", handleViewLove);
  document.addEventListener("click", handleGlobalClickEffects, true);

  setInterval(renderCountdown, 60 * 1000);

  function configureGate() {
    const hasPassword = Boolean(localStorage.getItem(passwordKey));

    if (hasPassword) {
      els.passwordLabel.textContent = "Enter your password";
      els.confirmField.classList.add("hidden");
      els.confirmPassword.removeAttribute("required");
      els.accessButton.textContent = "Open our story";
      els.gateHint.textContent = "Your password is saved only on this browser and device.";
      return;
    }

    els.passwordLabel.textContent = "Create your password";
    els.confirmField.classList.remove("hidden");
    els.confirmPassword.setAttribute("required", "required");
    els.accessButton.textContent = "Save and open";
    els.gateHint.textContent =
      "On the very first visit, she can set her own password on her phone or browser.";
  }

  function handleAccessSubmit(event) {
    event.preventDefault();
    const attemptedPassword = els.accessPassword.value.trim();
    const confirmPassword = els.confirmPassword.value.trim();
    const savedPassword = localStorage.getItem(passwordKey);

    if (slugFromUrl !== expectedSlug) {
      els.accessError.textContent = `This page is meant to open at /${expectedSlug}. Update the URL slug first.`;
      return;
    }

    if (!savedPassword) {
      if (attemptedPassword.length < 4) {
        els.accessError.textContent = "Pick a password with at least 4 characters.";
        return;
      }

      if (attemptedPassword !== confirmPassword) {
        els.accessError.textContent = "Both password fields need to match.";
        return;
      }

      localStorage.setItem(passwordKey, attemptedPassword);
      localStorage.setItem(firstVisitKey, new Date().toISOString());
    } else if (attemptedPassword !== savedPassword) {
      els.accessError.textContent = "That password does not match this browser's saved one.";
      return;
    }

    localStorage.setItem(accessKey, "true");
    showApp();
    presentWelcomeOverlay();
  }

  function presentWelcomeOverlay() {
    const randomMessage = pickRandom(config.popups.messages);
    const randomSong = pickRandomMedia(config.mediaLinks);

    state.currentSong = randomSong;
    els.welcomeMessage.textContent = randomMessage;
    els.welcomeSongTitle.textContent = randomSong.title;
    els.welcomePlayer.src = `${toYouTubeEmbedUrl(randomSong.url)}?autoplay=1&playsinline=1&rel=0`;
    els.welcomeOverlay.classList.remove("hidden");
    document.body.classList.add("locked");
  }

  function closeWelcomeOverlay() {
    els.welcomeOverlay.classList.add("hidden");
    document.body.classList.remove("locked");
  }

  function showApp() {
    els.gateScreen.classList.add("hidden");
    els.app.classList.remove("hidden");
  }

  function populateQuizzes() {
    els.quizList.innerHTML = config.quizzes
      .map(function (quiz, quizIndex) {
        return `
          <fieldset class="quiz-card">
            <legend>${escapeHtml(quiz.title)}</legend>
            ${quiz.options
              .map(function (option, optionIndex) {
                const inputId = `quiz-${quizIndex}-${optionIndex}`;
                return `
                  <label class="quiz-option" for="${inputId}">
                    <input
                      type="radio"
                      id="${inputId}"
                      name="quiz-${quizIndex}"
                      value="${option.score}"
                    />
                    <span>${escapeHtml(option.label)}</span>
                  </label>
                `;
              })
              .join("")}
          </fieldset>
        `;
      })
      .join("");
  }

  function populateFirsts() {
    els.firstsGrid.innerHTML = config.firsts
      .map(function (item) {
        return `
          <article class="memory-card first-card">
            ${item.image ? `<img src="${escapeAttribute(item.image)}" alt="${escapeAttribute(item.title)}" />` : ""}
            <div class="memory-content">
              <h3>${escapeHtml(item.title)}</h3>
              <p>${escapeHtml(item.text)}</p>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function populateLoveReasons() {
    els.reasonsGrid.innerHTML = config.loveReasons
      .map(function (reason) {
        return `
          <article class="reason-card">
            <h3>${escapeHtml(reason.title)}</h3>
            <p>${escapeHtml(reason.text)}</p>
          </article>
        `;
      })
      .join("");
  }

  function populateTimeline() {
    const sortedDates = [...config.importantDates].sort(compareDates);
    els.timeline.innerHTML = sortedDates
      .map(function (entry) {
        return `
          <article class="timeline-card">
            <p class="timeline-date">${formatDate(entry.date)}</p>
            <h3>${escapeHtml(entry.title)}</h3>
            <p>${escapeHtml(entry.note)}</p>
          </article>
        `;
      })
      .join("");
  }

  function populateMemories() {
    els.memoryGrid.innerHTML = config.memories
      .map(function (memory) {
        return `
          <article class="memory-card">
            <img src="${escapeAttribute(memory.image)}" alt="${escapeAttribute(memory.title)}" />
            <div class="memory-content">
              <h3>${escapeHtml(memory.title)}</h3>
              <p>${escapeHtml(memory.caption)}</p>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function populateOpenWhen() {
    els.openWhenList.innerHTML = config.openWhen
      .map(function (item, index) {
        return `
          <details class="note-item" ${index === 0 ? "open" : ""}>
            <summary>${escapeHtml(item.label)}</summary>
            <p>${escapeHtml(item.note)}</p>
          </details>
        `;
      })
      .join("");
  }

  function populateMediaLinks() {
    els.mediaGrid.innerHTML = config.mediaLinks
      .map(function (item) {
        return `
          <article class="media-card">
            <p class="media-type">${escapeHtml(item.type)}</p>
            <h3>${escapeHtml(item.title)}</h3>
            <p>${escapeHtml(item.description)}</p>
            <p><a class="media-link" href="${escapeAttribute(item.url)}" target="_blank" rel="noreferrer">Open link</a></p>
          </article>
        `;
      })
      .join("");
  }

  function populateUpcoming() {
    const sortedEvents = [...config.upcomingEvents].sort(compareDates);
    els.upcomingGrid.innerHTML = sortedEvents
      .map(function (event) {
        const diffDays = getSignedDayDifference(getDateFromIso(event.date));
        return `
          <article class="upcoming-card">
            <p class="upcoming-date">${formatDate(event.date)}</p>
            <strong>${escapeHtml(event.title)}</strong>
            ${event.time ? `<p class="event-time">${escapeHtml(event.time)}</p>` : ""}
            <p>${escapeHtml(event.description)}</p>
            <p>${diffDays >= 0 ? `${diffDays} days to go` : "Already happened. Time to add photos here."}</p>
          </article>
        `;
      })
      .join("");
  }

  function populateFutureMemories() {
    els.futureMemoriesIntro.textContent = config.futureMemories.intro;
    els.futureMemoryIdeas.innerHTML = config.futureMemories.ideas
      .map(function (idea) {
        return `<li>${escapeHtml(idea)}</li>`;
      })
      .join("");
  }

  function renderCountdown() {
    const nextEvent = getNextEvent();

    if (!nextEvent) {
      els.nextEventLabel.textContent = "No upcoming dates yet";
      els.nextEventDate.textContent = "Add one in config.js";
      els.countdownMetrics.innerHTML = "";
      return;
    }

    const date = getDateFromIso(nextEvent.date);
    const parts = getTimeParts(date);

    els.nextEventLabel.textContent = nextEvent.title;
    els.nextEventDate.textContent = formatDate(nextEvent.date);
    els.countdownMetrics.innerHTML = [
      createMetric(parts.totalDays, "days"),
      createMetric(parts.hours, "hours"),
      createMetric(parts.minutes, "minutes"),
    ].join("");

    if (
      state.notificationsEnabled &&
      parts.totalDays >= 0 &&
      parts.totalDays <= (config.reminders?.thresholdDays ?? 14)
    ) {
      maybeNotifyToday(nextEvent, parts.totalDays);
    }
  }

  function updateMissMeter() {
    const value = Number(els.missRange.value);
    els.meterFill.style.width = `${value}%`;
    els.meterValue.textContent = `${value}%`;
  }

  async function handleReminderToggle() {
    if (!("Notification" in window)) {
      els.inviteStatus.textContent =
        "This browser does not support reminders, but your upcoming events are still listed below.";
      return;
    }

    if (Notification.permission === "granted") {
      state.notificationsEnabled = !state.notificationsEnabled;
      updateReminderButton();
      if (state.notificationsEnabled) {
        notifyNextEvent();
      }
      return;
    }

    const permission = await Notification.requestPermission();
    state.notificationsEnabled = permission === "granted";
    updateReminderButton();

    if (state.notificationsEnabled) {
      notifyNextEvent();
    }
  }

  async function handleInviteAccepted() {
    els.inviteStatus.textContent = "Saving your yes and sending a little confirmation...";

    try {
      await sendEventEmail({
        eventType: "inviteAccepted",
        subject: config.invite.emailSubject,
        body: config.invite.emailBody,
        metadata: {
          slug: expectedSlug,
        },
      });
      els.inviteStatus.textContent = config.emails.responses.inviteAccepted;
    } catch (error) {
      console.error(error);
      els.inviteStatus.textContent = `The yes was recorded, but email failed: ${error.message}`;
    }
  }

  async function handleQuizSubmit() {
    const selections = config.quizzes.map(function (_, quizIndex) {
      return document.querySelector(`input[name="quiz-${quizIndex}"]:checked`);
    });

    if (selections.some(function (input) { return !input; })) {
      els.quizResult.textContent = "Pick one answer in every quiz so I can calculate the percentage properly.";
      return;
    }

    const totalScore = selections.reduce(function (sum, input) {
      return sum + Number(input.value);
    }, 0);
    const maxScore = config.quizzes.length * 25;
    const lovePercent = Math.min(100, Math.round((totalScore / maxScore) * 100));

    els.quizResult.textContent = `Today our love percentage is ${lovePercent}% and climbing.`;

    try {
      await sendEventEmail({
        eventType: "quizPlayed",
        subject: `Love percentage update: ${lovePercent}%`,
        body:
          `The quiz was played just now.\n\n` +
          `Love percentage: ${lovePercent}%\n` +
          `Song on welcome overlay: ${state.currentSong ? state.currentSong.title : "Not set"}\n` +
          `Opened from slug: ${expectedSlug}`,
        metadata: {
          lovePercent: lovePercent,
        },
      });
      els.quizResult.textContent += ` ${config.emails.responses.quizPlayed}`;
    } catch (error) {
      console.error(error);
      els.quizResult.textContent += ` Email failed: ${error.message}`;
    }
  }

  async function handleMissMeterSubmit() {
    const missValue = Number(els.missRange.value);
    const note = els.missNote.value.trim();

    els.missResult.textContent = "Sending that miss-you reading to both of you...";

    try {
      await sendEventEmail({
        eventType: "missMeter",
        subject: `Miss meter update: ${missValue}%`,
        body:
          `The miss meter was updated.\n\n` +
          `Miss value: ${missValue}%\n` +
          `Note: ${note || "No extra note left this time."}\n` +
          `Slug: ${expectedSlug}`,
        metadata: {
          missValue: missValue,
          note: note,
        },
      });
      els.missResult.textContent = config.emails.responses.missMeter;
    } catch (error) {
      console.error(error);
      els.missResult.textContent = `The miss meter worked, but email failed: ${error.message}`;
    }
  }

  async function sendEventEmail(payload) {
    const response = await fetch(config.emails.webhookUrl, {
      method: config.emails.webhookMethod || "POST",
      headers: {
        "Content-Type": "application/json",
        ...(config.emails.webhookHeaders || {}),
      },
      body: JSON.stringify({
        ...payload,
        partnerName: config.site.partnerName,
        recipients: collectRecipients(),
        senderName: config.emails.senderName,
        acceptedAt: new Date().toISOString(),
      }),
    });

    if (!response.ok) {
      let errorMessage = "Email request failed.";
      try {
        const errorPayload = await response.json();
        errorMessage = errorPayload.details || errorPayload.error || errorMessage;
      } catch (error) {
        errorMessage = `${errorMessage} Status ${response.status}`;
      }
      throw new Error(errorMessage);
    }

    return response.json();
  }

  function handleViewLove() {
    els.finalLoveFrame.src = config.finalLove.gif;
    els.finalLoveLink.href = config.finalLove.gif;
    els.finalLoveMedia.classList.remove("hidden");
  }

  function handleGlobalClickEffects(event) {
    const trigger = event.target.closest("button, a, summary, label");
    if (!trigger || !els.clickGifLayer) {
      return;
    }

    spawnClickGif(event.clientX || window.innerWidth / 2, event.clientY || window.innerHeight / 2);
  }

  function spawnClickGif(x, y) {
    const gif = document.createElement("img");
    gif.className = "click-gif";
    gif.src = normalizeGifUrl(pickRandom(config.clickGifs));
    gif.alt = "";
    gif.style.left = `${Math.max(20, x - 50)}px`;
    gif.style.top = `${Math.max(20, y - 50)}px`;
    els.clickGifLayer.appendChild(gif);

    window.setTimeout(function () {
      gif.remove();
    }, 1800);
  }

  function updateReminderButton() {
    els.notifyToggle.textContent = state.notificationsEnabled
      ? "Reminders enabled"
      : "Enable reminders";
  }

  function notifyNextEvent() {
    const nextEvent = getNextEvent();
    if (!nextEvent || Notification.permission !== "granted") {
      return;
    }

    const parts = getTimeParts(getDateFromIso(nextEvent.date));
    new Notification("Upcoming moment", {
      body: `${nextEvent.title} is coming up in ${parts.totalDays} day(s).`,
    });
  }

  function maybeNotifyToday(nextEvent, totalDays) {
    if (!("Notification" in window) || Notification.permission !== "granted") {
      return;
    }

    const key = `love-app:${expectedSlug}:notification:${nextEvent.title}:${totalDays}`;
    if (sessionStorage.getItem(key) === "true") {
      return;
    }

    sessionStorage.setItem(key, "true");
    new Notification("A special date is getting close", {
      body: `${nextEvent.title} is just ${totalDays} day(s) away.`,
    });
  }

  function getNextEvent() {
    const today = new Date();
    const entries = [...(config.importantDates || []), ...(config.upcomingEvents || [])]
      .map(normalizeEventForCurrentCycle)
      .filter(Boolean)
      .sort(compareDates);

    return (
      entries.find(function (entry) {
        return getDateFromIso(entry.date).getTime() >= today.getTime() - 60 * 1000;
      }) || null
    );
  }

  function normalizeEventForCurrentCycle(event) {
    if (!event || !event.date) {
      return null;
    }

    if (event.recurring !== "yearly") {
      return event;
    }

    const original = getDateFromIso(event.date);
    const now = new Date();
    const candidate = new Date(now.getFullYear(), original.getMonth(), original.getDate());

    if (candidate.getTime() < now.getTime()) {
      candidate.setFullYear(candidate.getFullYear() + 1);
    }

    return {
      ...event,
      date: toIsoDate(candidate),
    };
  }

  function compareDates(a, b) {
    return getDateFromIso(a.date).getTime() - getDateFromIso(b.date).getTime();
  }

  function getTimeParts(date) {
    const diff = date.getTime() - Date.now();
    const positive = Math.max(diff, 0);
    const totalMinutes = Math.floor(positive / (1000 * 60));
    const totalHours = Math.floor(totalMinutes / 60);

    return {
      totalDays: Math.floor(totalHours / 24),
      hours: totalHours % 24,
      minutes: totalMinutes % 60,
    };
  }

  function getSignedDayDifference(date) {
    return Math.floor((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  }

  function createMetric(value, label) {
    return `<div class="metric"><strong>${value}</strong><span>${label}</span></div>`;
  }

  function getDateFromIso(isoString) {
    return new Date(`${isoString}T00:00:00`);
  }

  function toIsoDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function formatDate(isoString) {
    return getDateFromIso(isoString).toLocaleDateString(undefined, {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  function sanitizeSlug(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function getSlugFromUrl() {
    const pathSlug = window.location.pathname.split("/").filter(Boolean).pop();
    if (pathSlug && !/^index\.html?$/i.test(pathSlug)) {
      return sanitizeSlug(pathSlug);
    }

    return sanitizeSlug(new URLSearchParams(window.location.search).get("slug"));
  }

  function toYouTubeEmbedUrl(url) {
    const normalized = String(url || "");
    const shortsMatch = normalized.match(/shorts\/([A-Za-z0-9_-]{6,})/);
    if (shortsMatch) {
      return `https://www.youtube.com/embed/${shortsMatch[1]}`;
    }

    const watchMatch = normalized.match(/[?&]v=([A-Za-z0-9_-]{6,})/);
    if (watchMatch) {
      return `https://www.youtube.com/embed/${watchMatch[1]}`;
    }

    const shortUrlMatch = normalized.match(/youtu\.be\/([A-Za-z0-9_-]{6,})/);
    if (shortUrlMatch) {
      return `https://www.youtube.com/embed/${shortUrlMatch[1]}`;
    }

    return normalized;
  }


  function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function pickRandomMedia(list) {
    if (!Array.isArray(list) || list.length === 0) {
      return null;
    }

    if (list.length === 1) {
      localStorage.setItem(lastWelcomeSongKey, list[0].url);
      return list[0];
    }

    const lastUrl = localStorage.getItem(lastWelcomeSongKey);
    const filtered = list.filter(function (item) {
      return item.url !== lastUrl;
    });
    const nextItem = pickRandom(filtered.length ? filtered : list);
    localStorage.setItem(lastWelcomeSongKey, nextItem.url);
    return nextItem;
  }

  function collectRecipients() {
    return [config.emails.primaryRecipient, config.emails.secondaryRecipient]
      .filter(Boolean)
      .flatMap(function (value) {
        return String(value)
          .split(",")
          .map(function (entry) {
            return entry.trim();
          })
          .filter(Boolean);
      });
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeAttribute(value) {
    return escapeHtml(value);
  }
})();
