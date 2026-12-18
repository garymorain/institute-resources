(function () {
  "use strict";

  var MONTHS = {
    jan: 0,
    january: 0,
    feb: 1,
    february: 1,
    mar: 2,
    march: 2,
    apr: 3,
    april: 3,
    may: 4,
    jun: 5,
    june: 5,
    jul: 6,
    july: 6,
    aug: 7,
    august: 7,
    sep: 8,
    sept: 8,
    september: 8,
    oct: 9,
    october: 9,
    nov: 10,
    november: 10,
    dec: 11,
    december: 11,
  };

  var SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var SHORT_MONTHS = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  // Cache parsed schedules in memory across Zensical instant-navigation transitions.
  var scheduleCache = new Map();

  function toDateKey(year, month, day) {
    var m = String(month + 1).padStart(2, "0");
    var d = String(day).padStart(2, "0");
    return year + "-" + m + "-" + d;
  }

  function getReferenceDate() {
    var params = new URLSearchParams(window.location.search);
    var override = params.get("date");
    if (override && /^\d{4}-\d{2}-\d{2}$/.test(override)) {
      var parts = override.split("-").map(Number);
      var parsed = new Date(parts[0], parts[1] - 1, parts[2]);
      if (
        parsed.getFullYear() === parts[0] &&
        parsed.getMonth() === parts[1] - 1 &&
        parsed.getDate() === parts[2]
      ) {
        return parsed;
      }
    }
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function formatShortDate(date, refDate) {
    var dateKey = toDateKey(date.getFullYear(), date.getMonth(), date.getDate());
    var refKey = toDateKey(
      refDate.getFullYear(),
      refDate.getMonth(),
      refDate.getDate()
    );
    var monthDay = SHORT_MONTHS[date.getMonth()] + " " + date.getDate();
    if (dateKey === refKey) {
      return "Today · " + monthDay;
    }
    return SHORT_DAYS[date.getDay()] + ", " + monthDay;
  }

  function parseDateCell(text) {
    var cleaned = text.replace(/\s+/g, " ").trim();
    var match = cleaned.match(
      /^([A-Za-z]+)\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?$/
    );
    if (!match) return null;
    var month = MONTHS[match[1].toLowerCase()];
    if (month === undefined) return null;
    var day = parseInt(match[2], 10);
    var year = match[3] ? parseInt(match[3], 10) : null;
    if (isNaN(day) || day < 1 || day > 31) return null;
    return { month: month, day: day, year: year };
  }

  function detectTermInfo(doc) {
    var candidates = [];
    var eyebrow = doc.querySelector(".lesson-hero__eyebrow");
    if (eyebrow) candidates.push(eyebrow.textContent || "");
    if (doc.title) candidates.push(doc.title);

    for (var i = 0; i < candidates.length; i++) {
      var match = candidates[i].match(
        /\b(Spring|Summer|Fall|Autumn|Winter)\s+(\d{4})\b/i
      );
      if (match) {
        return {
          season: match[1].toLowerCase(),
          year: parseInt(match[2], 10),
        };
      }
    }
    return {
      season: "spring",
      year: new Date().getFullYear(),
    };
  }

  function assignYears(rows, termInfo) {
    if (rows.length === 0) return;

    if (termInfo.season === "fall" || termInfo.season === "autumn") {
      var currentYear = termInfo.year;
      var prevMonth = null;
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].parsed.year !== null) {
          currentYear = rows[i].parsed.year;
        } else if (prevMonth !== null && rows[i].parsed.month < prevMonth) {
          currentYear += 1;
        }
        rows[i].year = currentYear;
        prevMonth = rows[i].parsed.month;
      }
    } else {
      // Spring / Winter / Summer schedules end in termInfo.year and may start
      // in late fall/December of the prior calendar year (e.g., Tupelo Dec 7 – May 31).
      var year = termInfo.year;
      var nextMonth = null;
      for (var j = rows.length - 1; j >= 0; j--) {
        if (rows[j].parsed.year !== null) {
          year = rows[j].parsed.year;
        } else if (nextMonth !== null && rows[j].parsed.month > nextMonth) {
          year -= 1;
        }
        rows[j].year = year;
        nextMonth = rows[j].parsed.month;
      }
    }
  }

  function parseScheduleHtml(html, scheduleUrl) {
    var parser = new DOMParser();
    var doc = parser.parseFromString(html, "text/html");
    var termInfo = detectTermInfo(doc);
    var scheduleTable =
      doc.querySelector("article table") || doc.querySelector("table");
    var tableRows = scheduleTable
      ? scheduleTable.querySelectorAll("tbody tr")
      : [];
    var rawRows = [];

    for (var i = 0; i < tableRows.length; i++) {
      var cells = tableRows[i].querySelectorAll("td");
      if (cells.length < 2) continue;

      var parsed = parseDateCell(cells[0].textContent || "");
      if (!parsed) continue;

      var eventCell = cells[1];
      var link = eventCell.querySelector("a[href]");
      var title = (eventCell.textContent || "").replace(/\s+/g, " ").trim();
      var url = null;
      if (link) {
        var href = link.getAttribute("href");
        if (href) {
          url = new URL(href, scheduleUrl).href;
        }
      }

      var isLesson = Boolean(url) || /^lesson\b/i.test(title);
      rawRows.push({
        parsed: parsed,
        year: parsed.year,
        title: title,
        url: url,
        isLesson: isLesson,
      });
    }

    assignYears(rawRows, termInfo);

    return rawRows.map(function (row) {
      var date = new Date(row.year, row.parsed.month, row.parsed.day);
      return {
        date: date,
        dateKey: toDateKey(row.year, row.parsed.month, row.parsed.day),
        title: row.title,
        url: row.url,
        isLesson: row.isLesson,
      };
    });
  }

  function fetchSchedule(scheduleUrl) {
    if (scheduleCache.has(scheduleUrl)) {
      return scheduleCache.get(scheduleUrl);
    }

    var promise = fetch(scheduleUrl, { credentials: "same-origin" })
      .then(function (response) {
        if (!response.ok) {
          throw new Error("Failed to load schedule: " + response.status);
        }
        return response.text();
      })
      .then(function (html) {
        return parseScheduleHtml(html, scheduleUrl);
      })
      .catch(function (err) {
        scheduleCache.delete(scheduleUrl);
        throw err;
      });

    scheduleCache.set(scheduleUrl, promise);
    return promise;
  }

  function updateButton(button, entries, scheduleUrl, refDate) {
    var refKey = toDateKey(
      refDate.getFullYear(),
      refDate.getMonth(),
      refDate.getDate()
    );
    var upcoming = entries.filter(function (entry) {
      return entry.dateKey >= refKey;
    });

    var dateEl = button.querySelector("[data-lesson-date]");
    var titleEl = button.querySelector("[data-lesson-title]");
    var noteEl = button.querySelector("[data-lesson-note]");

    var nextLesson = upcoming.find(function (entry) {
      return entry.isLesson;
    });
    var nextEvent = upcoming.length > 0 ? upcoming[0] : null;

    if (noteEl) {
      noteEl.textContent = "";
      noteEl.hidden = true;
    }

    if (nextLesson) {
      if (dateEl) {
        dateEl.textContent = formatShortDate(nextLesson.date, refDate);
      }

      if (nextLesson.url) {
        button.setAttribute("href", nextLesson.url);
        button.classList.remove("next-lesson-btn--pending");
        if (titleEl) {
          titleEl.textContent = nextLesson.title;
        }
        if (
          noteEl &&
          nextEvent &&
          !nextEvent.isLesson &&
          nextEvent.dateKey < nextLesson.dateKey
        ) {
          noteEl.textContent =
            "First: " +
            nextEvent.title +
            " (" +
            formatShortDate(nextEvent.date, refDate) +
            ")";
          noteEl.hidden = false;
        }
      } else {
        // Upcoming lesson exists on the schedule, but its page is not published yet.
        button.setAttribute("href", scheduleUrl);
        button.classList.add("next-lesson-btn--pending");
        if (titleEl) {
          titleEl.textContent = nextLesson.title;
        }
        if (noteEl) {
          noteEl.textContent = "Lesson notes coming soon · View schedule";
          noteEl.hidden = false;
        }
      }
      return;
    }

    // No upcoming lessons left in the current schedule.
    button.setAttribute("href", scheduleUrl);
    button.classList.remove("next-lesson-btn--pending");
    if (nextEvent) {
      if (dateEl) {
        dateEl.textContent = formatShortDate(nextEvent.date, refDate);
      }
      if (titleEl) {
        titleEl.textContent = nextEvent.title;
      }
      if (noteEl) {
        noteEl.textContent = "View full class schedule";
        noteEl.hidden = false;
      }
    } else {
      if (dateEl) {
        dateEl.textContent = "Schedule";
      }
      if (titleEl) {
        titleEl.textContent = "View Full Schedule";
      }
    }
  }

  function initUpcomingLessons() {
    var buttons = document.querySelectorAll("[data-upcoming-lesson]");
    if (buttons.length === 0) return;

    var refDate = getReferenceDate();

    buttons.forEach(function (button) {
      var rawScheduleUrl =
        button.getAttribute("data-schedule-url") || button.getAttribute("href");
      if (!rawScheduleUrl) return;

      var scheduleUrl = new URL(rawScheduleUrl, window.location.href).href;

      fetchSchedule(scheduleUrl)
        .then(function (entries) {
          if (entries.length > 0) {
            updateButton(button, entries, scheduleUrl, refDate);
          }
        })
        .catch(function () {
          // Keep the static fallback link to the schedule page.
        });
    });
  }

  if (typeof document$ !== "undefined") {
    document$.subscribe(initUpcomingLessons);
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initUpcomingLessons);
  } else {
    initUpcomingLessons();
  }
})();
