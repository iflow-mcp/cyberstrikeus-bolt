import { spawn } from "child_process";
const MAX_OUTPUT = 100 * 1024; // 100KB
export async function exec(cmd, args, opts) {
    const start = Date.now();
    const command = opts?.sudo ? ["sudo", cmd, ...args] : [cmd, ...args];
    const proc = spawn(command[0], command.slice(1), {
        stdio: ["pipe", "pipe", "pipe"],
        env: { ...process.env, TERM: "dumb", LANG: "en_US.UTF-8", ...opts?.env },
    });
    if (opts?.stdin) {
        proc.stdin.write(opts.stdin);
        proc.stdin.end();
    }
    // Set timeout
    const timeout = (opts?.timeout ?? 300) * 1000;
    const timer = setTimeout(() => {
        proc.kill("SIGTERM");
        setTimeout(() => proc.kill("SIGKILL"), 5000);
    }, timeout);
    let stdout = "";
    let stderr = "";
    proc.stdout?.on("data", (data) => {
        stdout += data.toString();
    });
    proc.stderr?.on("data", (data) => {
        stderr += data.toString();
    });
    await new Promise((resolve) => {
        proc.on("close", () => resolve());
    });
    clearTimeout(timer);
    return {
        ok: proc.exitCode === 0,
        stdout: stdout.length > MAX_OUTPUT ? stdout.slice(0, MAX_OUTPUT) + "\n...(truncated)" : stdout,
        stderr: stderr.length > MAX_OUTPUT ? stderr.slice(0, MAX_OUTPUT) + "\n...(truncated)" : stderr,
        code: proc.exitCode ?? -1,
        duration: Date.now() - start,
    };
}
/**
 * Parse command string into parts, respecting quotes
 */
export function parseCommand(command) {
    const parts = [];
    let current = "";
    let inQuote = false;
    let quoteChar = "";
    for (const char of command) {
        if ((char === '"' || char === "'") && !inQuote) {
            inQuote = true;
            quoteChar = char;
        }
        else if (char === quoteChar && inQuote) {
            inQuote = false;
            quoteChar = "";
        }
        else if (char === " " && !inQuote) {
            if (current) {
                parts.push(current);
                current = "";
            }
        }
        else {
            current += char;
        }
    }
    if (current)
        parts.push(current);
    return parts;
}
