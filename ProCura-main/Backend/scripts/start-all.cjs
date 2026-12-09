const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const dotenv = require("dotenv");

const root = path.resolve(__dirname, "..", "..");
const isWindows = process.platform === "win32";
const children = [];
let shuttingDown = false;

function prefixStream(stream, prefix, colorCode) {
  let buffered = "";
  stream.on("data", (chunk) => {
    buffered += chunk.toString();
    const lines = buffered.split(/\r?\n/);
    buffered = lines.pop() ?? "";
    for (const line of lines) {
      process.stdout.write(`\x1b[${colorCode}m[${prefix}]\x1b[0m ${line}\n`);
    }
  });
  stream.on("end", () => {
    if (buffered) {
      process.stdout.write(`\x1b[${colorCode}m[${prefix}]\x1b[0m ${buffered}\n`);
    }
  });
}

function start(name, command, args, cwd, colorCode, env = process.env) {
  const child = spawn(command, args, {
    cwd,
    env,
    stdio: ["inherit", "pipe", "pipe"],
  });

  children.push({ name, child });
  prefixStream(child.stdout, name, colorCode);
  prefixStream(child.stderr, name, colorCode);

  child.on("error", (error) => {
    console.error(`[${name}] Failed to start: ${error.message}`);
  });

  child.on("exit", (code, signal) => {
    if (!shuttingDown) {
      console.error(`[${name}] stopped unexpectedly (code=${code ?? "null"}, signal=${signal ?? "none"})`);
      shutdown(1);
    }
  });
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log("\nStopping ProCura services...");

  for (const { child } of children) {
    if (child.exitCode !== null || child.killed) continue;
    if (isWindows) {
      spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
        stdio: "ignore",
        windowsHide: true,
      });
    } else {
      child.kill("SIGTERM");
    }
  }

  setTimeout(() => process.exit(exitCode), 500);
}

function findPython() {
  const virtualEnvPython = path.join(root, "Backend", "MLAIM", ".venv", "Scripts", "python.exe");
  if (fs.existsSync(virtualEnvPython)) return virtualEnvPython;
  return "python";
}

function findNpm() {
  if (process.env.npm_execpath) {
    return {
      command: process.execPath,
      args: (scriptArgs) => [process.env.npm_execpath, ...scriptArgs],
    };
  }
  return {
    command: isWindows ? "npm.cmd" : "npm",
    args: (scriptArgs) => scriptArgs,
  };
}

const frontend = path.join(root, "Frontend");
const backend = path.join(root, "Backend");
const ml = path.join(root, "Backend", "MLAIM");
const mlEnv = { ...process.env };
const backendEnvPath = path.join(backend, ".env");
if (fs.existsSync(backendEnvPath) && !mlEnv.ML_API_KEY) {
  const backendEnv = dotenv.parse(fs.readFileSync(backendEnvPath));
  if (backendEnv.ML_API_KEY) mlEnv.ML_API_KEY = backendEnv.ML_API_KEY;
}

console.log("Starting ProCura...");
const npm = findNpm();
start("frontend", npm.command, npm.args(["run", "dev"]), frontend, "36");
start("backend", npm.command, npm.args(["run", "dev"]), backend, "33");
start("ml", findPython(), ["-m", "uvicorn", "procura_ml_api:app", "--host", "127.0.0.1", "--port", "8001", "--reload"], ml, "35", mlEnv);

process.once("SIGINT", () => shutdown(0));
process.once("SIGTERM", () => shutdown(0));
