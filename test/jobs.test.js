
const test = require("node:test");
const assert = require("node:assert/strict");

const {
  getJobs,
  getSavedIds,
  getSavedJobs,
  saveJob,
  removeSavedJob
} = require("../lib/store");

test("jobs list contains 25 sample jobs", () => {
  const jobs = getJobs();

  assert.equal(jobs.length, 25);
});

test("every job has required fields", () => {
  const jobs = getJobs();

  for (const job of jobs) {
    assert.ok(job.id);
    assert.ok(job.title);
    assert.ok(job.company);
    assert.ok(job.location);
    assert.ok(job.applyUrl);
  }
});

test("save a valid job", () => {
  const jobs = getJobs();
  const job = jobs[0];

  assert.equal(saveJob(job.id), true);
  assert.ok(getSavedIds().includes(job.id));

  removeSavedJob(job.id);
});

test("cannot save a non-existing job", () => {
  assert.equal(saveJob(999999), false);
});

test("remove a saved job", () => {
  const jobs = getJobs();
  const job = jobs[0];

  saveJob(job.id);
  removeSavedJob(job.id);

  assert.ok(!getSavedIds().includes(job.id));
});

test("saved jobs contain only bookmarked jobs", () => {
  const jobs = getJobs();
  const job = jobs[0];

  saveJob(job.id);

  const saved = getSavedJobs();

  assert.ok(saved.some(item => item.id === job.id));

  removeSavedJob(job.id);
});
