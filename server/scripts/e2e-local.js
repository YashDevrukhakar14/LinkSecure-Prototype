const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:5000";
const http = require("http");

async function jsonRequest(path, options = {}) {
  const url = new URL(`${BASE_URL}${path}`);
  const headers = { ...(options.headers || {}) };
  let requestBody = options.body;
  if (typeof requestBody === "string" || Buffer.isBuffer(requestBody)) {
    if (!headers["Content-Type"] && !headers["content-type"]) headers["Content-Type"] = "application/json";
  }
  return await new Promise((resolve, reject) => {
    const request = http.request({
      hostname: url.hostname,
      port: url.port || 80,
      path: url.pathname + url.search,
      method: options.method || "GET",
      headers,
    }, (response) => {
      const chunks = [];
      response.on("data", (chunk) => chunks.push(chunk));
      response.on("end", () => {
        const text = Buffer.concat(chunks).toString("utf8");
        let body = {};
        try { body = text ? JSON.parse(text) : {}; } catch { body = { text }; }
        resolve({ status: response.statusCode || 0, body });
      });
    });
    request.on("error", reject);
    if (requestBody) request.end(requestBody);
    else request.end();
  });
}

async function main() {
  const health = await jsonRequest("/api/health");
  if (health.status !== 200) throw new Error(`Health failed: ${health.status}`);

  const email = `test-${Date.now()}@example.com`;
  const password = "ValidPassword123!";
  const registration = await jsonRequest("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ firstName: "Local", lastName: "Tester", email, password }),
  });
  if (registration.status !== 201) throw new Error(`Registration failed: ${registration.status}`);

  const login = await jsonRequest("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (login.status !== 200 || !login.body.token) throw new Error(`Login failed: ${login.status}`);
  const token = login.body.token;

  const badLogin = await jsonRequest("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "wrong-password" }),
  });
  if (badLogin.status !== 401) throw new Error(`Invalid login was not rejected: ${badLogin.status}`);

  const unauthorized = await jsonRequest("/api/files/my-files");
  if (unauthorized.status !== 401) throw new Error(`Protected route allowed anonymous access: ${unauthorized.status}`);

  const mismatchedBoundary = "LinkSecureMismatchedMime";
  const mismatchedMimeUpload = await jsonRequest("/api/files/upload", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": `multipart/form-data; boundary=${mismatchedBoundary}`,
    },
    body: Buffer.from(
      `--${mismatchedBoundary}\r\n` +
      `Content-Disposition: form-data; name="file"; filename="spoofed.txt"\r\n` +
      `Content-Type: image/png\r\n\r\n` +
      `not an image\r\n` +
      `--${mismatchedBoundary}--\r\n`
    ),
  });
  if (mismatchedMimeUpload.status !== 400) {
    throw new Error(`Mismatched upload MIME type was not rejected: ${mismatchedMimeUpload.status}`);
  }

  const boundary = "LinkSecureBoundary";
  const content = "LinkSecure local test";
  const multipart = Buffer.from(
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="file"; filename="test.txt"\r\n` +
    `Content-Type: text/plain\r\n\r\n` +
    `${content}\r\n` +
    `--${boundary}--\r\n`
  );
  const upload = await jsonRequest("/api/files/upload", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": `multipart/form-data; boundary=${boundary}`,
      "Content-Length": multipart.length,
    },
    body: multipart,
  });
  if (upload.status !== 201) throw new Error(`Upload failed: ${upload.status} ${JSON.stringify(upload.body)}`);
  const fileId = upload.body.data?.fileId;
  if (!fileId) throw new Error("Upload response did not include fileId");

  const publicFileRead = await jsonRequest(`/uploads/${encodeURIComponent(upload.body.data.fileName)}`);
  if (publicFileRead.status !== 404) {
    throw new Error(`Private file was available through a public static URL: ${publicFileRead.status}`);
  }

  const myFiles = await jsonRequest("/api/files/my-files", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (myFiles.status !== 200) throw new Error(`File listing failed: ${myFiles.status}`);

  console.log(JSON.stringify({
    health: "passed",
    registration: "passed",
    login: "passed",
    invalidLogin: "passed",
    protectedRoute: "passed",
    mismatchedMimeRejected: "passed",
    privateFileStaticAccessRejected: "passed",
    upload: "passed",
    fileListing: "passed",
  }, null, 2));
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
