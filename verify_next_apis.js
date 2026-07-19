// verify_next_apis.js — Integration tests for SCE Fresher Hub Next.js API routes
// Run with: node verify_next_apis.js
// Assumes Next.js dev server is running on http://localhost:3000

const BASE = process.env.TEST_URL || 'http://localhost:3000';

let passed = 0;
let failed = 0;
let authToken = null;

async function request(method, path, body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE}${path}`, opts);
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { _raw: text }; }
  return { status: res.status, body: json };
}

function test(name, fn) {
  return fn().then(() => {
    console.log(`  ✅ PASS: ${name}`);
    passed++;
  }).catch(err => {
    console.log(`  ❌ FAIL: ${name}`);
    console.log(`       → ${err.message}`);
    failed++;
  });
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

// ─── Test Suites ──────────────────────────────────────────────────────────────

async function testPublicEndpoints() {
  console.log('\n📡 Public Endpoints (no auth required):');

  await test('GET /api/college/bus → 200 with routes array', async () => {
    const r = await request('GET', '/api/college/bus');
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(Array.isArray(r.body.routes), `Expected routes array, got: ${JSON.stringify(r.body)}`);
    assert(r.body.routes.length > 0, `Expected at least 1 bus route`);
    console.log(`       → ${r.body.routes.length} bus routes loaded`);
  });

  await test('GET /api/college/bus?q=Trichy → filtered results', async () => {
    const r = await request('GET', '/api/college/bus?q=Trichy');
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(Array.isArray(r.body.routes), 'Expected routes array');
  });

  await test('GET /api/college/stationery → 200 with items array', async () => {
    const r = await request('GET', '/api/college/stationery');
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(Array.isArray(r.body.items), `Expected items array, got: ${JSON.stringify(r.body)}`);
    assert(r.body.items.length > 0, 'Expected at least 1 stationery item');
    console.log(`       → ${r.body.items.length} stationery items loaded`);
  });
}

async function testAuthEndpoints() {
  console.log('\n🔐 Auth Endpoints:');

  // Test signup (senior)
  const testEmail = `testsenior_${Date.now()}@saranathan.ac.in`;
  await test('POST /api/auth/signup → 201 new senior account', async () => {
    const r = await request('POST', '/api/auth/signup', {
      name: 'Test Senior', email: testEmail,
      password: 'test123', role: 'senior', dept: 'CSE', domain: 'Placements'
    });
    assert(r.status === 201, `Expected 201, got ${r.status}: ${JSON.stringify(r.body)}`);
    assert(r.body.token, 'Expected JWT token in response');
    authToken = r.body.token;
    console.log(`       → Account created: ${r.body.user?.name}, role: ${r.body.user?.role}`);
  });

  await test('POST /api/auth/login → 200 with valid credentials', async () => {
    const r = await request('POST', '/api/auth/login', { email: testEmail, password: 'test123' });
    assert(r.status === 200, `Expected 200, got ${r.status}: ${JSON.stringify(r.body)}`);
    assert(r.body.token, 'Expected JWT token');
    authToken = r.body.token;
  });

  await test('POST /api/auth/login → 401 with wrong password', async () => {
    const r = await request('POST', '/api/auth/login', { email: testEmail, password: 'wrongpass' });
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });

  await test('GET /api/auth/me → 200 returns user profile', async () => {
    const r = await request('GET', '/api/auth/me', null, authToken);
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(r.body.user?.email === testEmail, `Email mismatch: ${r.body.user?.email}`);
  });

  await test('GET /api/auth/me → 401 without token', async () => {
    const r = await request('GET', '/api/auth/me');
    assert(r.status === 401, `Expected 401, got ${r.status}`);
  });
}

async function testProtectedEndpoints() {
  console.log('\n🛡️  Protected Endpoints (require auth):');

  await test('GET /api/mentors → 200 returns mentors list', async () => {
    const r = await request('GET', '/api/mentors', null, authToken);
    assert(r.status === 200, `Expected 200, got ${r.status}: ${JSON.stringify(r.body)}`);
    assert(Array.isArray(r.body.mentors), 'Expected mentors array');
  });

  await test('GET /api/college/faculty → 200 returns faculty', async () => {
    const r = await request('GET', '/api/college/faculty', null, authToken);
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(Array.isArray(r.body.faculty), 'Expected faculty array');
    console.log(`       → ${r.body.faculty.length} faculty records loaded`);
  });

  await test('GET /api/college/faculty?dept=CSE → filtered dept results', async () => {
    const r = await request('GET', '/api/college/faculty?dept=CSE', null, authToken);
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(r.body.faculty.every(f => f.department?.toUpperCase() === 'CSE'),
      'Faculty should all be from CSE');
  });

  await test('GET /api/notifications → 200 for logged-in user', async () => {
    const r = await request('GET', '/api/notifications', null, authToken);
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(Array.isArray(r.body.notifications), 'Expected notifications array');
  });

  await test('GET /api/qa/dashboard → 200 for senior user', async () => {
    const r = await request('GET', '/api/qa/dashboard', null, authToken);
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(Array.isArray(r.body.dashboard), 'Expected dashboard array');
  });
}

async function testSaarsBot() {
  console.log('\n🤖 SAARS Chatbot (streaming):');

  await test('POST /api/chat/saars → responds with SSE stream', async () => {
    const r = await fetch(`${BASE}/api/chat/saars`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ history: [{ role: 'user', text: 'What bus routes are available?' }] })
    });
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    const ct = r.headers.get('content-type') || '';
    assert(ct.includes('text/event-stream'), `Expected SSE stream, got: ${ct}`);
    console.log('       → SSE stream opened successfully');
    // Read first chunk
    const reader = r.body.getReader();
    const { value } = await reader.read();
    const text = new TextDecoder().decode(value);
    assert(text.length > 0, 'Expected non-empty first SSE chunk');
    reader.cancel();
  });
}

// ─── Run All Tests ────────────────────────────────────────────────────────────

async function runAll() {
  console.log(`\n🚀 SCE Fresher Hub — API Test Suite`);
  console.log(`   Target: ${BASE}\n${'─'.repeat(50)}`);

  try {
    await testPublicEndpoints();
    await testAuthEndpoints();
    await testProtectedEndpoints();
    await testSaarsBot();
  } catch (fatalErr) {
    console.error('\n💥 Fatal test runner error:', fatalErr.message);
    console.error('   Is the Next.js server running? Start it with: npm run dev');
  }

  console.log(`\n${'─'.repeat(50)}`);
  console.log(`📊 Results: ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    console.log('   ⚠️  Some tests failed. Check errors above.');
    process.exit(1);
  } else {
    console.log('   🎉 All tests passed!');
  }
}

runAll();
