(function () {
  "use strict";

  function syncPrintableScheduleClass() {
    var hasSchedule = Boolean(
      document.querySelector("[data-printable-schedule]")
    );
    document.body.classList.toggle("is-printable-schedule", hasSchedule);
  }

  document.addEventListener("click", function (event) {
    var button = event.target.closest("[data-print-schedule]");
    if (!button) return;
    event.preventDefault();
    window.print();
  });

  if (typeof document$ !== "undefined") {
    document$.subscribe(syncPrintableScheduleClass);
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", syncPrintableScheduleClass);
  } else {
    syncPrintableScheduleClass();
  }
})();
