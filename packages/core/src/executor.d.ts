import type { ExecOpts, ExecResult } from "./types.js";
export declare function exec(cmd: string, args: string[], opts?: ExecOpts): Promise<ExecResult>;
/**
 * Parse command string into parts, respecting quotes
 */
export declare function parseCommand(command: string): string[];
