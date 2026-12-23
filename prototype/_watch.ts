import { createClient } from "@libsql/client"
const c = createClient({ url: "file:/app/prototype/local.db" })
const r = (await c.execute("select id,status,stall_reason,steps_json,objective from author_sessions where name='Charantra Dropdown' order by created_at desc limit 1")).rows[0] as any
const steps = JSON.parse(r.steps_json)
const from = Number(process.argv[2] || 0)
console.log(`session ${r.id} status=${r.status} actions=${steps.length}${r.stall_reason ? " STALL: " + r.stall_reason : ""}`)
if (process.argv[3] === "obj") console.log(String(r.objective).match(/Task Name: [^\n]*|Due Date: [^\n]*|Start Date: [^\n]*/g))
for (const s of steps.slice(from)) console.log(`#${s.idx} ${s.outcome ?? (s.ok ? "ok" : "FAIL")} ${s.op} ${s.value ? JSON.stringify(s.value).slice(0, 40) : ""} | ${String(s.rationale).slice(0, 150)}${s.skipNote ? " || " + s.skipNote.slice(0, 120) : ""}${s.error ? " || ERR " + s.error.slice(0, 200) : ""}`)
