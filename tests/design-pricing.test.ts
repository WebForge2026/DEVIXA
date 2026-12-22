import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
// @ts-expect-error The public design uses native browser modules without TypeScript declarations.
import { calculatePrice } from '../devixa/js/pricing.mjs';

test('public design prices match the PHP calculator', () => {
  const systems = { site: 'website', shop: 'webshop', system: 'business-system', integration: 'integration' };
  const features: Record<string, string> = { i18n: 'multilang', cms: 'cms', booking: 'booking', pay: 'payments', portal: 'portal', dash: 'dashboard', api: 'api', ai: 'ai', migr: 'migration' };
  const times = { flex: 'flexible', std: 'standard', prio: 'priority' };
  for (const [type, system] of Object.entries(systems)) for (const [time, timeline] of Object.entries(times)) for (const selected of [[], ['cms', 'pay'], Object.keys(features)]) {
    const input = JSON.stringify([system, selected.map(x => features[x]), timeline]);
    const php = "require 'php/lib/estimate.php'; [$s,$f,$t]=json_decode($argv[1],true); $r=devixa_calculate_price($s,$f,$t); echo json_encode($r['price'] ?? null);";
    const result = JSON.parse(execFileSync('php', ['-r', php, input], { encoding: 'utf8' }));
    assert.equal(calculatePrice(type, selected, time), result, `${type}/${time}/${selected}`);
  }
});

test('quote lead mapping preserves customer details and structured options', () => {
  const code = `require 'php/lib/bootstrap.php'; $row = ['id'=>'x','created_at'=>'2026-01-01 12:00:00','status'=>'new','contact_email'=>'test@example.com','full_name'=>'Test Person','company'=>'Test Co','project_type'=>'Website','estimated_budget'=>'1000','message'=>'Example message','price_low'=>949,'price_high'=>949,'features'=>'["cms"]','system_type'=>'website','timeline'=>'standard','locale'=>'en']; echo json_encode(devixa_lead_json($row,'quote'));`;
  const lead = JSON.parse(execFileSync('php', ['-r', code], { encoding: 'utf8' }));
  assert.equal(lead.name, 'Test Person');
  assert.equal(lead.company, 'Test Co');
  assert.equal(lead.message, 'Example message');
  assert.deepEqual(lead.config, { systemType: 'website', features: ['cms'], timeline: 'standard' });
});
