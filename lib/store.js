
const fs = require("node:fs");
const path = require("node:path");

const jobsPath = path.join(__dirname, "..", "jobs.json");
const savedPath = path.join(__dirname, "..", "saved.json");

function readJson(filePath, fallback = []) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") {
      fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2));
      return fallback;
    }
    throw error;
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function getJobs() {
  return readJson(jobsPath);
}

function getSavedIds() {
  return readJson(savedPath);
}

function getSavedJobs() {
  const jobs = getJobs();
  const savedIds = getSavedIds();

  return jobs.filter(job => savedIds.includes(job.id));
}

function saveJob(jobId) {
  const jobs = getJobs();

  if (!jobs.some(job => job.id === jobId)) {
    return false;
  }

  const savedIds = getSavedIds();

  if (!savedIds.includes(jobId)) {
    savedIds.push(jobId);
    writeJson(savedPath, savedIds);
  }

  return true;
}

function removeSavedJob(jobId) {
  const savedIds = getSavedIds();
  const updatedIds = savedIds.filter(id => id !== jobId);

  writeJson(savedPath, updatedIds);

  return true;
}

module.exports = {
  getJobs,
  getSavedIds,
  getSavedJobs,
  saveJob,
  removeSavedJob
};
