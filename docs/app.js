
const state = {
  jobs: [],
  savedIds: [],
  showSaved: false,
  search: "",
  location: ""
};

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const jobsList = $("#jobsList");
const savedJobsList = $("#savedJobsList");
const emptyState = $("#emptyState");
const savedEmpty = $("#savedEmpty");
const jobDialog = $("#jobDialog");

let toastTimer;

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

function showToast(message) {
  const toast = $("#toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function getSelectedValues(name) {
  return $$(`input[name="${name}"]:checked`).map(input => input.value);
}

function getFilteredJobs() {
  let jobs = [...state.jobs];

  if (state.showSaved) {
    jobs = jobs.filter(job => state.savedIds.includes(job.id));
  }

  const search = state.search.toLowerCase();
  const location = state.location.toLowerCase();

  if (search) {
    jobs = jobs.filter(job => {
      const content = [
        job.title,
        job.company,
        job.description,
        ...(job.skills || [])
      ].join(" ").toLowerCase();

      return content.includes(search);
    });
  }

  if (location) {
    jobs = jobs.filter(job =>
      job.location.toLowerCase().includes(location)
    );
  }

  const types = getSelectedValues("type");
  const modes = getSelectedValues("mode");
  const experiences = getSelectedValues("experience");

  if (types.length) {
    jobs = jobs.filter(job => types.includes(job.type));
  }

  if (modes.length) {
    jobs = jobs.filter(job => modes.includes(job.mode));
  }

  if (experiences.length) {
    jobs = jobs.filter(job => experiences.includes(job.experience));
  }

  const sort = $("#sortSelect").value;

  if (sort === "salary") {
    jobs.sort((a, b) => b.salaryValue - a.salaryValue);
  } else if (sort === "oldest") {
    jobs.sort((a, b) => a.posted.localeCompare(b.posted));
  } else {
    jobs.sort((a, b) => b.posted.localeCompare(a.posted));
  }

  return jobs;
}

function jobCard(job) {
  const isSaved = state.savedIds.includes(job.id);

  const skills = job.skills.map(skill =>
    `<span class="skill">${escapeHTML(skill)}</span>`
  ).join("");

  return `
    <article class="job-card">
      <div class="job-card-top">
        <div class="job-title-area">
          <div class="company-logo">${escapeHTML(job.company.charAt(0))}</div>

          <div>
            <h3>${escapeHTML(job.title)}</h3>
            <p class="job-company">${escapeHTML(job.company)}</p>
          </div>
        </div>

        <button
          class="save-button ${isSaved ? "saved" : ""}"
          data-action="save"
          data-id="${job.id}"
          aria-label="${isSaved ? "Remove saved job" : "Save job"}"
          title="${isSaved ? "Remove saved job" : "Save job"}"
        >${isSaved ? "♥" : "♡"}</button>
      </div>

      <div class="job-meta">
        <span class="job-tag">⌖ ${escapeHTML(job.location)}</span>
        <span class="job-tag ${job.mode === "Remote" ? "remote" : ""}">
          ${escapeHTML(job.mode)}
        </span>
        <span class="job-tag">${escapeHTML(job.type)}</span>
        <span class="job-tag">${escapeHTML(job.experience)}</span>
      </div>

      <p class="job-description">${escapeHTML(job.description)}</p>

      <div class="skills">${skills}</div>

      <div class="job-card-bottom">
        <div>
          <div class="salary">${escapeHTML(job.salary)}</div>
          <div class="posted">Posted: ${escapeHTML(job.posted)}</div>
        </div>

        <div class="job-actions">
          <button
            class="details-button"
            data-action="details"
            data-id="${job.id}"
          >View Details</button>

          <a
            class="apply-button"
            href="${escapeHTML(job.applyUrl)}"
            target="_blank"
            rel="noopener noreferrer"
          >Apply Now ↗</a>
        </div>
      </div>
    </article>
  `;
}

function renderJobs() {
  const jobs = getFilteredJobs();

  jobsList.innerHTML = jobs.map(jobCard).join("");

  $("#resultsTitle").textContent = state.showSaved
    ? "Your saved opportunities"
    : "Latest opportunities";

  $("#resultsCount").textContent =
    `Showing ${jobs.length} of ${state.showSaved ? state.savedIds.length : state.jobs.length} jobs`;

  emptyState.classList.toggle("hidden", jobs.length !== 0);

  $("#allJobsBtn").classList.toggle("active", !state.showSaved);
  $("#savedJobsBtn").classList.toggle("active", state.showSaved);

  renderSavedJobs();
  updateStats();
}

function renderSavedJobs() {
  const savedJobs = state.jobs.filter(job =>
    state.savedIds.includes(job.id)
  );

  savedJobsList.innerHTML = savedJobs.map(jobCard).join("");

  savedEmpty.classList.toggle("hidden", savedJobs.length !== 0);
}

function updateStats() {
  $("#totalJobsStat").textContent = state.jobs.length;

  $("#remoteStat").textContent =
    state.jobs.filter(job => job.mode === "Remote").length;

  $("#internshipStat").textContent =
    state.jobs.filter(job => job.type === "Internship").length;

  $("#savedStat").textContent = state.savedIds.length;

  $("#navSavedCount").textContent = state.savedIds.length;
}

async function toggleSave(jobId) {
  const isSaved = state.savedIds.includes(jobId);

  try {
    if (isSaved) {
      await api(`/api/saved/${jobId}`, {
        method: "DELETE"
      });

      state.savedIds = state.savedIds.filter(id => id !== jobId);
      showToast("Job removed from saved jobs.");
    } else {
      const data = await api("/api/saved", {
        method: "POST",
        body: JSON.stringify({ jobId })
      });

      state.savedIds = data.savedIds;
      showToast("Job saved successfully!");
    }

    renderJobs();
  } catch (error) {
    showToast(error.message);
  }
}

function showJobDetails(jobId) {
  const job = state.jobs.find(item => item.id === jobId);

  if (!job) return;

  const skills = job.skills.map(skill =>
    `<span class="skill">${escapeHTML(skill)}</span>`
  ).join("");

  $("#dialogContent").innerHTML = `
    <div class="dialog-heading">
      <div class="company-logo">${escapeHTML(job.company.charAt(0))}</div>

      <div>
        <h2>${escapeHTML(job.title)}</h2>
        <p>${escapeHTML(job.company)} · ${escapeHTML(job.location)}</p>
      </div>
    </div>

    <div class="job-meta">
      <span class="job-tag">${escapeHTML(job.type)}</span>
      <span class="job-tag">${escapeHTML(job.mode)}</span>
      <span class="job-tag">${escapeHTML(job.experience)}</span>
    </div>

    <h3>Job Description</h3>

    <p class="dialog-description">
      ${escapeHTML(job.description)}
    </p>

    <h3>Required Skills</h3>
    <div class="skills" style="margin-top:12px">${skills}</div>

    <div class="dialog-info">
      <div>
        <span>Salary</span>
        <strong>${escapeHTML(job.salary)}</strong>
      </div>

      <div>
        <span>Experience</span>
        <strong>${escapeHTML(job.experience)}</strong>
      </div>

      <div>
        <span>Location</span>
        <strong>${escapeHTML(job.location)}</strong>
      </div>

      <div>
        <span>Posted</span>
        <strong>${escapeHTML(job.posted)}</strong>
      </div>
    </div>

    <a
      class="dialog-apply"
      href="${escapeHTML(job.applyUrl)}"
      target="_blank"
      rel="noopener noreferrer"
    >Search application opportunities ↗</a>

    <p class="posted" style="margin-top:12px">
      Sample listing. Application link searches for matching jobs.
    </p>
  `;

  jobDialog.showModal();
}

function resetFilters() {
  $$('input[type="checkbox"]').forEach(input => {
    input.checked = false;
  });

  $("#searchInput").value = "";
  $("#locationInput").value = "";

  state.search = "";
  state.location = "";

  $("#sortSelect").value = "latest";

  renderJobs();
}

function applySearch() {
  state.search = $("#searchInput").value.trim();
  state.location = $("#locationInput").value.trim();

  state.showSaved = false;

  renderJobs();

  $("#jobs").scrollIntoView({ behavior: "smooth" });
}

function setupEvents() {
  $("#searchForm").addEventListener("submit", event => {
    event.preventDefault();
    applySearch();
  });

  $$(".popular button").forEach(button => {
    button.addEventListener("click", () => {
      $("#searchInput").value = button.dataset.search;
      applySearch();
    });
  });

  $("#allJobsBtn").addEventListener("click", () => {
    state.showSaved = false;
    renderJobs();
  });

  $("#savedJobsBtn").addEventListener("click", () => {
    state.showSaved = true;
    renderJobs();
  });

  $("#clearFilters").addEventListener("click", resetFilters);
  $("#emptyReset").addEventListener("click", resetFilters);

  $("#sortSelect").addEventListener("change", renderJobs);

  $$('input[type="checkbox"]').forEach(input => {
    input.addEventListener("change", renderJobs);
  });

  document.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const jobId = Number(button.dataset.id);

    if (action === "save") {
      toggleSave(jobId);
    }

    if (action === "details") {
      showJobDetails(jobId);
    }
  });

  $("#closeDialog").addEventListener("click", () => {
    jobDialog.close();
  });

  jobDialog.addEventListener("click", event => {
    if (event.target === jobDialog) {
      jobDialog.close();
    }
  });
}

async function initializeApp() {
  try {
    const [jobsData, savedData] = await Promise.all([
      api("/api/jobs"),
      api("/api/saved")
    ]);

    state.jobs = jobsData.jobs;
    state.savedIds = savedData.savedIds;

    setupEvents();
    renderJobs();

  } catch (error) {
    jobsList.innerHTML = `
      <div class="empty-state">
        <h3>Unable to load jobs</h3>
        <p>${escapeHTML(error.message)}</p>
        <p>Please start the Node.js server and refresh.</p>
      </div>
    `;
  }
}

initializeApp();
