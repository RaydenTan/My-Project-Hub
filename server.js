import { createReadStream } from "node:fs";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
const contentTypes = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
};

const server = createServer((request, response) => {
    if (request.method !== "GET" && request.method !== "HEAD") {
        response.writeHead(405, { Allow: "GET, HEAD" });
        response.end("Method not allowed");
        return;
    }

    let pathname;
    try {
        pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    } catch {
        response.writeHead(400);
        response.end("Bad request");
        return;
    }

    const relativePath = pathname === "/" ? "index.html" : pathname.slice(1);
    const filePath = resolve(root, relativePath);
    if (filePath !== root && !filePath.startsWith(`${root}${sep}`)) {
        response.writeHead(403);
        response.end("Forbidden");
        return;
    }

    const stream = createReadStream(filePath);
    stream.on("open", () => {
        response.writeHead(200, {
            "Content-Type": contentTypes[extname(filePath).toLowerCase()] || "application/octet-stream",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "no-store",
        });
        if (request.method === "HEAD") {
            stream.destroy();
            response.end();
            return;
        }
        stream.pipe(response);
    });
    stream.on("error", (error) => {
        if (error.code === "ENOENT") {
            response.writeHead(404);
            response.end("Not found");
            return;
        }
        console.error("Could not read requested file:", error);
        if (!response.headersSent) response.writeHead(500);
        response.end("Internal server error");
    });
});

server.listen(5500, "127.0.0.1", () => {
    console.log("My Project Hub is running at http://localhost:5500");
});
