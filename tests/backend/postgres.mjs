import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const dataDir = process.argv[2];
if (!dataDir) throw new Error("Pass the private historical CSV directory as the first argument.");
const db = new PGlite();
try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to anon,authenticated,service_role;
  `);
  for (const file of (await readdir("supabase/migrations")).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec((await readFile(join("supabase/migrations", file), "utf8")).replace(/^\uFEFF/, ""));
    console.log("Applied locally:", file);
  }
  if (process.argv[3]) {
    const statements = (await readFile(process.argv[3], "utf8")).split("\n-- campusfest-verified-import-batch\n");
    for (const statement of statements) await db.exec(statement);
  }
  else for (const table of ["read_me","field_guide","event","targets","campaigns","people",
    "daily_marketing","interest_engagement","registrations","registration_history","check_ins"]) {
    const contents = await readFile(join(dataDir, table + ".csv"));
    await db.query(`copy hist.${table} from '/dev/blob' with (format csv, header true)`, [], {
      blob: new Blob([contents]),
    });
  }
  const verification = await db.query(await readFile("supabase/verify/verify_historical.sql", "utf8"));
  for (const row of verification.rows) assert.equal(row.result, "PASS", JSON.stringify(row));
  assert.equal(verification.rows.length, 27);
  await db.exec("set role anon");
  await assert.rejects(db.query("select * from hist.people"), /permission denied/);
  assert.equal((await db.query("select verified_external_attendees from public.api_historical_summary()")).rows[0].verified_external_attendees.toString(), "2050");
  await assert.rejects(db.query("select * from public.plan_tasks"), /permission denied/);
  await db.exec("reset role; set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false)");
  await db.query("insert into public.plan_tasks (task_name) values ('Test task')");
  await db.query("select public.api_update_session_campaign('cmp_group','{\"budget_inr\":100000}')");
  await assert.rejects(db.query("select public.api_update_session_campaign('cmp_group','{\"budget_inr\":150000}')"), /300,000/);
  await assert.rejects(db.query("update public.plan_campaigns set budget_inr=1"), /permission denied/);
  await db.exec("select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false)");
  assert.equal((await db.query("select * from public.plan_tasks")).rows.length,0);
  assert.equal(Number((await db.query("select budget_inr from public.api_session_campaigns() where campaign_id='cmp_group'")).rows[0].budget_inr),85000);
  await assert.rejects(db.query("select public.api_resolve_copilot_proposal(null,null,true)"), /permission denied/);
  await db.exec("reset role");
  const owner = "00000000-0000-0000-0000-000000000001";
  const other = "00000000-0000-0000-0000-000000000002";
  const proposal = await db.query("insert into public.copilot_proposals(created_by,tool,args,summary) values ($1,'propose_task',$2,'Approved task') returning proposal_id", [owner,{task_name:"Approved task",campaign_id:"cmp_group"}]);
  const id = proposal.rows[0].proposal_id;
  const resolve = async (user, approve) => (await db.query("select public.api_resolve_copilot_proposal($1,$2,$3) as result",[id,user,approve])).rows[0].result;
  assert.equal((await resolve(other,true)).status,"error");
  const first = await resolve(owner,true);
  const retry = await resolve(owner,true);
  assert.equal(first.status,"approved");
  assert.deepEqual(first.result,retry.result);
  assert.equal((await db.query("select count(*)::int as n from public.plan_tasks where task_name='Approved task'")).rows[0].n,1);
  console.log("PASS: all 27 historical SQL assertions, private history, session isolation, and budget cap.");
} finally {
  await db.close();
}
