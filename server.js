
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const {
  getJobs,
  getSavedIds,
  getSavedJobs,
  saveJob,
  removeSavedJob
} = require("./lib/store");

const PORT = process.env.PORT || 3000;
const publicDir = path.join(__dirname, "public");

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml"
};

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8"
  });

  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", chunk => {
      body += chunk;

      if (body.length > 100000) {
        reject(new Error("Request body too large"));
        req.destroy();
      }
    });

    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });

    req.on("error", reject);
  });
}

function serveStatic(req, res, pathname) {
  const requestedPath = pathname === "/" ? "/index.html" : pathname;
  const filePath = path.resolve(publicDir, "." + requestedPath);

  if (
    !filePath.startsWith(publicDir + path.sep) &&
    filePath !== path.join(publicDir, "index.html")
  ) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(error.code === "ENOENT" ? 404 : 500);
      return res.end("File not found");
    }

    const contentType =
      mimeTypes[path.extname(filePath)] || "application/octet-stream";

    res.writeHead(200, {
      "Content-Type": contentType
    });

    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;

  try {
    if (req.method === "GET" && pathname === "/api/jobs") {
      return sendJson(res, 200, {
        jobs: getJobs(),
        total: getJobs().length
      });
    }

    if (req.method === "GET" && pathname === "/api/saved") {
      return sendJson(res, 200, {
        jobs: getSavedJobs(),
        savedIds: getSavedIds()
      });
    }

    if (req.method === "POST" && pathname === "/api/saved") {
      const body = await readBody(req);
      const jobId = Number(body.jobId);

      if (!Number.isInteger(jobId)) {
        return sendJson(res, 400, {
          message: "A valid jobId is required."
        });
      }

      const success = saveJob(jobId);

      if (!success) {
        return sendJson(res, 404, {
          message: "Job not found."
        });
      }

      return sendJson(res, 200, {
        message: "Job saved successfully.",
        savedIds: getSavedIds()
      });
    }

    if (req.method === "DELETE" && pathname.startsWith("/api/saved/")) {
      const jobId = Number(pathname.split("/").pop());

      if (!Number.isInteger(jobId)) {
        return sendJson(res, 400, {
          message: "Invalid job ID."
        });
      }

      removeSavedJob(jobId);

      return sendJson(res, 200, {
        message: "Saved job removed.",
        savedIds: getSavedIds()
      });
    }

    if (pathname.startsWith("/api/")) {
      return sendJson(res, 404, {
        message: "API endpoint not found."
      });
    }

    if (req.method !== "GET") {
      res.writeHead(405);
      return res.end("Method not allowed");
    }

    return serveStatic(req, res, pathname);
  } catch (error) {
    const status = error.message === "Invalid JSON" ? 400 : 500;

    return sendJson(res, status, {
      message: error.message || "Internal server error."
    });
  }
});

server.listen(PORT, () => {
  console.log(`CareerNest running at http://localhost:${PORT}`);
});

module.exports = server;
