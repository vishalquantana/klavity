// TEST INFRASTRUCTURE ONLY (Phase 0). Cross-platform "find and kill exactly the processes THIS test started".
// The recovery / unknown-click / worker-death e2e files kill the Node walk worker or the walk's own Chromium to prove recovery. They used PowerShell + taskkill
// (Windows only), so on Linux CI they failed with "Executable not found: powershell". Same selection rule on both platforms: match by parent pid and/or a unique
// command-line marker, never by a broad name pattern, and never touch anything else.
import { spawnSync } from "node:child_process"

type Proc = { pid: number; ppid: number; cmd: string }

function listProcesses(): Proc[] {
  if (process.platform === "win32") {
    const out = spawnSync("powershell", ["-NoProfile", "-Command", "Get-CimInstance Win32_Process | ForEach-Object { \"$($_.ProcessId)`t$($_.ParentProcessId)`t$($_.CommandLine)\" }"], { encoding: "utf8" }).stdout || ""
    return out.split(/\r?\n/).map((l) => l.split("\t")).filter((p) => p.length >= 3 && /^\d+$/.test(p[0])).map((p) => ({ pid: Number(p[0]), ppid: Number(p[1]), cmd: p.slice(2).join("\t") }))
  }
  const out = spawnSync("ps", ["-eo", "pid=,ppid=,args="], { encoding: "utf8" }).stdout || ""
  return out.split("\n").map((l) => l.match(/^\s*(\d+)\s+(\d+)\s+(.*)$/)).filter((m): m is RegExpMatchArray => !!m).map((m) => ({ pid: Number(m[1]), ppid: Number(m[2]), cmd: m[3] }))
}

/** PIDs matching ALL given conditions. */
export function pidsWhere(f: { parentPid?: number; cmdlineHas: string; notCmdlineHas?: string }): number[] {
  return listProcesses()
    .filter((p) => p.pid !== process.pid && p.cmd.includes(f.cmdlineHas) && (f.notCmdlineHas == null || !p.cmd.includes(f.notCmdlineHas)) && (f.parentPid == null || p.ppid === f.parentPid))
    .map((p) => p.pid)
}

/** Kill a process and everything below it (children first). */
export function killTree(pid: number): void {
  if (process.platform === "win32") { spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" }); return }
  const all = listProcesses()
  const order: number[] = []
  const walk = (p: number) => { for (const c of all.filter((x) => x.ppid === p)) walk(c.pid); order.push(p) }
  walk(pid)
  for (const p of order) { try { process.kill(p, "SIGKILL") } catch { /* already gone */ } }
}
