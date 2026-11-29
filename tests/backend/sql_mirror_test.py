"""Mirrors the logic of supabase/migrations/*_public_api.sql in SQLite and asserts the same expected values as
supabase/verify/verify_historical.sql. This validates the LOGIC and the data; it does not execute the Postgres SQL
text itself (no Postgres in this sandbox) - run verify_historical.sql on Supabase for that."""
import sqlite3, pandas as pd, datetime as dt, sys, os
D = os.path.join(os.path.dirname(__file__), '..', 'data')
def ts(s):
    if s in ('', None) or pd.isna(s): return None
    secs = round(float(s) * 86400)
    return (dt.datetime(1899, 12, 30) + dt.timedelta(seconds=secs)).strftime('%Y-%m-%d %H:%M:%S')
con = sqlite3.connect(':memory:')
def load(name, datecols=()):
    df = pd.read_csv(f'{D}/hist/{name}.csv', dtype=str, keep_default_na=False)
    for c in df.columns:
        if c in datecols: df[c] = df[c].map(ts)
        else: df[c] = df[c].replace('', None)
    df.to_sql('raw_' + name, con, index=False)
load('targets', ['effective_at']); load('campaigns', ['created_at']); load('people', ['first_seen_at'])
load('daily_marketing', ['activity_date']); load('registrations', ['registered_at'])
load('registration_history', ['effective_at']); load('check_ins', ['occurred_at'])
con.executescript('''
create view targets as select effective_at, cast(identified_external_people_goal as real) identified_goal, cast(registration_goal as real) registration_goal, cast(unique_external_visitors_goal as real) visitors_goal, cast(marketing_budget_inr as real) budget from raw_targets;
create view campaigns as select * from raw_campaigns;
create view people as select * from raw_people;
create view daily_marketing as select * from raw_daily_marketing where rowid in (select min(rowid) from raw_daily_marketing group by activity_id);
create view registrations as select * from raw_registrations;
create view registration_history as select * from raw_registration_history where rowid in (select min(rowid) from raw_registration_history group by history_id);
create view check_ins as select * from raw_check_ins where rowid in (select min(rowid) from raw_check_ins group by event_id);
''')
Q = lambda s, *a: con.execute(s, a).fetchall()
def cutoff(d): return (dt.date.fromisoformat(d) + dt.timedelta(days=1)).isoformat() + ' 00:00:00'
def summary(asof='2025-04-20'):
    t = cutoff(asof)
    ext = Q("select person_id, first_campaign_id from people where person_type='external' and first_seen_at < ?", t)
    extids = {p for p, _ in ext}; camp = {p: c for p, c in ext}
    att = {r[0] for r in Q("select distinct person_id from check_ins where result='admitted' and verification='verified' and occurred_at < ?", t)} & extids
    regs = {r[0] for r in Q("select distinct person_id from registrations where registered_at < ?", t)} & extids
    spend = Q("select coalesce(sum(cast(marketing_spend_inr as real)),0) from daily_marketing where activity_date < ?", t)[0][0]
    return dict(ext=len(extids), ext_camp=sum(1 for p in extids if camp[p]), regs=len(regs), att=len(att),
                att_camp=sum(1 for p in att if camp[p]), walkin=sum(1 for p in att if not camp[p]), spend=spend,
                cpa=round(spend / len(att), 2) if att else None)
def funnel(asof='2025-04-20'):
    t = cutoff(asof); out = {}
    ppl = {p: c for p, c in Q("select person_id, first_campaign_id from people where person_type='external' and first_campaign_id is not null and first_seen_at < ?", t)}
    regs = Q("select registration_id, person_id from registrations where registered_at < ?", t)
    latest = {}
    for rid, st, eff in Q("select registration_id, status, effective_at from registration_history where effective_at < ? order by registration_id, effective_at", t): latest[rid] = st
    att = {r[0] for r in Q("select distinct person_id from check_ins where result='admitted' and verification='verified' and occurred_at < ?", t)}
    for cid, name in Q("select campaign_id, campaign_name from campaigns order by campaign_id"):
        people = {p for p, c in ppl.items() if c == cid}
        rp = {p for r, p in regs if p in people}
        conf = {p for r, p in regs if p in people and latest.get(r) == 'confirmed'}
        spend = Q("select coalesce(sum(cast(marketing_spend_inr as real)),0) from daily_marketing where campaign_id=? and activity_date < ?", cid, t)[0][0]
        out[cid] = dict(name=name, spend=spend, identified=len(people), registered=len(rp), confirmed=len(conf), attended=len(people & att))
    return out
def targets_asof(asof):
    return Q("select visitors_goal from targets where effective_at < ? order by effective_at desc limit 1", cutoff(asof))[0][0]
def attendance_by_day(asof='2025-04-20'):
    t = cutoff(asof)
    return {d: n for d, n in Q("""select substr(c.occurred_at,1,10), count(distinct c.person_id) from check_ins c join people p on p.person_id=c.person_id
        where p.person_type='external' and c.result='admitted' and c.verification='verified' and c.occurred_at < ? group by 1""", t)}
def overlap():
    rows = Q("""select c.person_id, count(distinct substr(c.occurred_at,1,10)) n from check_ins c join people p on p.person_id=c.person_id
        where p.person_type='external' and c.result='admitted' and c.verification='verified' group by 1""")
    return sum(1 for _, n in rows if n >= 2)
S = summary(); F = funnel(); A = attendance_by_day()
dups = {n: Q(f"select count(*) from raw_{n}")[0][0] - Q(f"select count(*) from {n}")[0][0] for n in ('daily_marketing', 'registration_history', 'check_ins')}
expected = [
 ('external people identified', S['ext'], 3625), ('campaign-attributed identified', S['ext_camp'], 3500),
 ('unique external registrants', S['regs'], 2800), ('distinct verified external attendees', S['att'], 2050),
 ('campaign-attributed attendees', S['att_camp'], 1925), ('walk-in attendees', S['walkin'], 125),
 ('historical spend', S['spend'], 274000), ('spend per verified attendee', S['cpa'], 133.66),
 ('campaign spend sums', sum(v['spend'] for v in F.values()), 274000), ('campaign attendees sum', sum(v['attended'] for v in F.values()), 1925),
 ('Paid Social attended', F['C02']['attended'], 340), ('Ambassadors attended', F['C01']['attended'], 390),
 ('revised visitors target 2025-04-20', targets_asof('2025-04-20'), 2200), ('launch visitors target 2025-01-31', targets_asof('2025-01-31'), 1800),
 ('Day 1 distinct attendees', A.get('2025-04-12'), 1430), ('Day 2 distinct attendees', A.get('2025-04-13'), 1345),
 ('attended both days', overlap(), 725), ('no attendance as of 2025-04-11', sum(attendance_by_day('2025-04-11').values()), 0),
 ('dups removed: daily_marketing', dups['daily_marketing'], 2), ('dups removed: registration_history', dups['registration_history'], 4), ('dups removed: check_ins', dups['check_ins'], 20),
]
fail = 0
for name, actual, exp in expected:
    ok = actual == exp; fail += (not ok)
    print(f"{'PASS' if ok else 'FAIL'}  {name:42s} actual={actual} expected={exp}")
# as-of leakage: attendance counted in an earlier snapshot must never exceed the final snapshot, and be monotone
prev = -1
for d in ('2025-03-01', '2025-04-01', '2025-04-12', '2025-04-13', '2025-04-20'):
    n = summary(d)['att']; ok = n >= prev; fail += (not ok); prev = n; print(('PASS' if ok else 'FAIL'), f' monotone attendees as of {d}: {n}')
print("\nper-campaign funnel (as of 2025-04-20):")
for k, v in F.items(): print(k, v)
# ---- plan vs history checks (numbers the SQL function api_plan_vs_history computes)
P = lambda n: pd.read_csv(f'{D}/plan/{n}.csv')
sc = P('funnel_scenarios').set_index('scenario'); cp = P('campaign_plans'); cfg = P('plan_config').set_index('Parameter')
hist_regs, hist_cpa = S['regs'], S['cpa']
plan = {
 'regs_ratio': round(sc.loc['Base', 'registrations'] / hist_regs, 2),
 'cost_per_reg_plan': round(sc.loc['Base', 'cost_per_registration_inr'], 2), 'cost_per_reg_hist': round(S['spend'] / hist_regs, 2),
 'cpa_ratio_base': round(sc.loc['Base', 'cost_per_attendee_inr'] / hist_cpa, 2), 'cpa_ratio_stretch': round(sc.loc['Stretch', 'cost_per_attendee_inr'] / hist_cpa, 2),
 'budget_if_both': float(cfg.loc['Marketing budget', 'Value']) + cp.budget_inr.sum(),
 'group_cost_per_seat': round(float(cp.loc[cp.campaign_id == 'cmp_group', 'budget_inr'].iloc[0]) / float(cp.loc[cp.campaign_id == 'cmp_group', 'net_attendee_lift'].iloc[0]), 2),
 'turnover_hist': round(S['att'] / max(A.values()), 3),
 'stretch_busiest_day': round(sc.loc['Stretch', 'attendees'] / (S['att'] / max(A.values()))),
 'rice_max_diff': round(max(abs(cp.rice_score - cp.eligible_reach * cp.estimated_incremental_rate * cp.confidence / cp.effort_person_weeks)), 4),
 'segment_share_sum': P('audience_segments').planned_attendance_share_pct.sum(), 'lift_sum': cp.net_attendee_lift.sum(),
}
print("\nplan vs history:", plan)
exp_plan = {'regs_ratio': 2.66, 'cpa_ratio_base': 0.56, 'cpa_ratio_stretch': 0.37, 'budget_if_both': 560000.0, 'group_cost_per_seat': 121.43,
            'segment_share_sum': 100, 'lift_sum': 2000}
for k, v in exp_plan.items():
    ok = abs(plan[k] - v) < 0.011; fail += (not ok); print('PASS' if ok else 'FAIL', k, plan[k], v)
ok = plan['stretch_busiest_day'] > 3500; fail += (not ok); print('PASS' if ok else 'FAIL', 'implied stretch busiest day exceeds 3,500 cap:', plan['stretch_busiest_day'])
ok = plan['rice_max_diff'] < 0.05; fail += (not ok); print('PASS' if ok else 'FAIL', 'RICE recompute', plan['rice_max_diff'])
print("\nFAILED:" if fail else "\nALL PASSED", fail if fail else '')
sys.exit(1 if fail else 0)
