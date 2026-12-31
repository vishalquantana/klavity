import { createClient } from "@libsql/client"
const c = createClient({ url: "file:/app/prototype/local.db" })
const r = (await c.execute("select steps_json from author_sessions where name='Charantra Dropdown' order by created_at desc limit 1")).rows[0] as any
const steps = JSON.parse(r.steps_json)
for (const i of [15, 17]) { const s = steps[i]; console.log(`--- #${i} sel=${s.selector}`); console.log(String(s.krefSnapshot).split("\n").filter((l: string) => /date|time|textbox|Participants|Description|Due|Start/i.test(l)).slice(0, 30).join("\n")) }
