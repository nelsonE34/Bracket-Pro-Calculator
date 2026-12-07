async function getBrackets() {
  if (window.location.protocol === "file:") {
    return FALLBACK_BRACKETS;
  }

  try {
    var response = await fetch("brackets.json");
    if (!response.ok) {
      throw new Error("Could not load brackets.json");
    }
    return await response.json();
  } catch (error) {
    return FALLBACK_BRACKETS;
  }
}

document.addEventListener("DOMContentLoaded", function () {
  markCurrentPage();
  setFooterYear();
  setupBackToTop();
  setupExternalLinks();
  setupFaq();
  setupCalculator();
});

function markCurrentPage() {
  var page = window.location.pathname.split("/").pop() || "index.html";
  var links = document.querySelectorAll("nav a");

  links.forEach(function (link) {
    var target = link.getAttribute("href");
    if (target === page) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function setFooterYear() {
  var year = new Date().getFullYear();
  var notes = document.querySelectorAll("footer p");

  notes.forEach(function (p) {
    var text = p.textContent;
    if (text.indexOf("Copyright") !== -1 && !/\d{4}/.test(text)) {
      p.textContent = text.replace(/©\s*/, "© " + year + " ");
    }
  });
}

function setupBackToTop() {
  var links = document.querySelectorAll('footer a[href="#home"]');
  var heading = document.querySelector("h1");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  links.forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();

      window.scrollTo({
        top: 0,
        behavior: reduceMotion ? "auto" : "smooth"
      });

      if (heading) {
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
      }
    });
  });
}

function setupExternalLinks() {
  var links = document.querySelectorAll('a[href^="http"]');

  links.forEach(function (link) {
    if (link.hostname === window.location.hostname) {
      return;
    }
    link.setAttribute("target", "_blank");
    link.setAttribute("rel", "noopener noreferrer");
    link.setAttribute("aria-label", link.textContent + " (opens in a new tab)");
  });
}


function setupFaq() {
  var questions = document.querySelectorAll(".faq-question");

  questions.forEach(function (button) {
    var answer = button.nextElementSibling;

    answer.hidden = true;
    button.setAttribute("aria-expanded", "false");

    button.addEventListener("click", function () {
      var opening = answer.hidden;
      answer.hidden = !opening;
      button.setAttribute("aria-expanded", String(opening));
    });
  });
}

var FALLBACK_BRACKETS = {
  single: [[12400, 0.10], [50400, 0.12], [105700, 0.22], [201775, 0.24], [256225, 0.32], [640600, 0.35], [null, 0.37]],
  mfj: [[24800, 0.10], [100800, 0.12], [211400, 0.22], [403550, 0.24], [512450, 0.32], [768700, 0.35], [null, 0.37]],
  mfs: [[12400, 0.10], [50400, 0.12], [105700, 0.22], [201775, 0.24], [256225, 0.32], [384350, 0.35], [null, 0.37]],
  hoh: [[17700, 0.10], [67450, 0.12], [105700, 0.22], [201750, 0.24], [256200, 0.32], [640600, 0.35], [null, 0.37]]
};

async function getBrackets() {
  try {
    var response = await fetch("brackets.json");
    if (!response.ok) {
      throw new Error("Could not load brackets.json");
    }
    return await response.json();
  } catch (error) {
    return FALLBACK_BRACKETS;
  }
}

function calculateTax(income, brackets) {
  var total = 0;
  var lower = 0;
  var marginalRate = 0;
  var steps = [];

  for (var i = 0; i < brackets.length; i++) {
    var upper = brackets[i][0] === null ? Infinity : brackets[i][0];
    var rate = brackets[i][1];

    if (income > lower) {
      var amount = Math.min(income, upper) - lower;
      var tax = amount * rate;
      steps.push({ rate: rate, amount: amount, tax: tax });
      total += tax;
      marginalRate = rate;
    }
    lower = upper;
  }

  return {
    total: total,
    marginalRate: marginalRate,
    effectiveRate: income > 0 ? total / income : 0,
    steps: steps
  };
}

function money(number) {
  return number.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function percent(number) {
  return (number * 100).toFixed(2).replace(/\.?0+$/, "") + "%";
}

function setupCalculator() {
  var form = document.getElementById("tax-form");
  if (!form) {
    return;
  }

  var incomeInput = document.getElementById("income");
  var statusSelect = document.getElementById("filing-status");
  var errorBox = document.getElementById("income-error");
  var results = document.getElementById("results");

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    // clean up what was typed ("$55,000" becomes 55000) and check it
    var income = Number(incomeInput.value.replace(/[$,\s]/g, ""));
    if (incomeInput.value.trim() === "" || !isFinite(income) || income < 0) {
      errorBox.textContent = "Please enter a number that is 0 or more, like 55000.";
      results.innerHTML = "";
      incomeInput.focus();
      return;
    }
    errorBox.textContent = "";

    var allBrackets = await getBrackets();
    var result = calculateTax(income, allBrackets[statusSelect.value]);

    var html = "<h3>Your estimate</h3>";
    html += "<p><strong>Estimated federal income tax: " + money(result.total) + "</strong></p>";
    html += "<p>Effective tax rate: " + percent(result.effectiveRate) + "</p>";
    html += "<p>Marginal tax rate: " + percent(result.marginalRate) + "</p>";

    if (result.steps.length > 0) {
      html += "<ul class=\"steps\">";
      result.steps.forEach(function (step) {
        html += "<li>" + percent(step.rate) + " on " + money(step.amount) + " = " + money(step.tax) + "</li>";
      });
      html += "</ul>";
    }

    html += "<p class=\"note\">Educational estimate using 2026 brackets and the taxable income you entered. Not tax advice.</p>";
    results.innerHTML = html;
  });

  form.addEventListener("reset", function () {
    errorBox.textContent = "";
    results.innerHTML = "";
  });
}
