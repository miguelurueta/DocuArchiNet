'use strict';
// Opt-in fixture against the explicitly owned local lab; never targets the main IIS app.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const enabled = process.env.DOC137_IIS_AUDIT_FIXTURE_AUTHORIZED === 'SI';

test('DOC-137: compiled logout clears and abandons Session after audit argument failure',
    { skip: !enabled, timeout: 90000 }, async t => {
    const proposalPath = process.env.DOC137_IIS_PROPOSAL;
    const output = process.env.DOC137_IIS_AUDIT_OUTPUT;
    assert.ok(proposalPath && output, 'Explicit private lab manifest and output required');
    const proposal = JSON.parse(fs.readFileSync(proposalPath, 'utf8'));
    const expected = path.resolve('C:/Users/maum_/source/repos/.tmp/doc137-iis-candidate');
    assert.equal(path.resolve(proposal.runtimeRoot), expected);
    assert.equal(proposal.site, 'DOC137SessionLab');
    assert.equal(proposal.pool, 'DOC137SessionLab');
    assert.equal(proposal.baseUrl, 'http://localhost:8140/GestionDocumental-Docuarchi.net/');
    assert.ok(path.resolve(output).toLowerCase().startsWith(path.resolve('C:/Users/maum_/source/repos/.tmp').toLowerCase() + path.sep));
    const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
    const dll = path.join(expected, 'bin/GestionDocumental-Docuarchi.net.dll');
    const before = hash(fs.readFileSync(dll));
    assert.equal(before, proposal.criticalFiles.find(f => f.path === 'bin/GestionDocumental-Docuarchi.net.dll').sha256);
    const fixture = '<%@ WebHandler Language="C#" Class="Doc137LogoutAuditFixture" %>\n' +
        fs.readFileSync(path.join(__dirname, 'SessionContinuityLogoutAuditBehaviorTests.cs'), 'utf8');
    const target = path.join(expected, '_doc137_logout_audit_fixture.ashx');
    assert.equal(fs.existsSync(target), false, 'Never replace an existing endpoint');
    fs.mkdirSync(output, { recursive: true });
    fs.writeFileSync(target, fixture, { flag: 'wx' });
    const fixtureHash = hash(Buffer.from(fixture));
    t.after(() => {
        if (fs.existsSync(target)) {
            assert.equal(hash(fs.readFileSync(target)), fixtureHash, 'Only remove our unchanged temporary fixture');
            fs.unlinkSync(target);
        }
        assert.equal(hash(fs.readFileSync(dll)), before);
    });
    const { request } = require('../tools/e2e/node_modules/@playwright/test');
    const context = await request.newContext({ baseURL: proposal.baseUrl });
    t.after(() => context.dispose());
    const observations = [];
    for (const operation of ['audit', 'asmx']) {
        const response = await context.get('_doc137_logout_audit_fixture.ashx?operation=' + operation);
        const body = await response.text();
        let dto;
        try { dto = JSON.parse(body); } catch { dto = { code: 'NON_JSON_FIXTURE_RESPONSE', compilerCode: (body.match(/CS[0-9]{4}/)||[])[0] || null, compilerMessage: (body.match(/Compiler Error Message:[\s\S]{0,800}/)||[])[0]?.replace(/<[^>]+>/g, ' ').slice(0,600) || null }; }
        observations.push({ http: response.status(), ...dto });
        fs.writeFileSync(path.join(output, 'result.json'), JSON.stringify({ issueKey: 'DOC-137',
            kind: 'anonymous-disposable-IIS-fixture-not-a-real-user-session', observations,
            candidateSha256: before, fixtureSha256: fixtureHash }, null, 2));
        assert.equal(response.status(), 200, dto.code || operation);
        assert.equal(dto.sessionCleared, true);
        assert.equal(dto.sessionAbandoned, true);
        assert.equal(dto.formsCookieDeletionEmitted, true);
        if (operation === 'audit') {
            assert.equal(dto.auditConversionRejected, true);
            assert.equal(dto.statePreservedBeforeLogout, true);
        } else assert.equal(dto.returned, 'YES');
        const probe = await context.get('_doc137_logout_audit_fixture.ashx?operation=probe');
        const next = await probe.json();
        observations.push({ http: probe.status(), ...next });
        fs.writeFileSync(path.join(output, 'probe.json'), JSON.stringify({ observations }, null, 2));
        assert.equal(probe.status(), 200);
        assert.equal(next.sentinelPresent, false);
        assert.equal(next.identityValue, 0);
        assert.equal(next.authenticated, false);

    }
    const heartbeat = await context.get('workflow/refresh_session.ashx');
    const status = await heartbeat.json();
    assert.equal(heartbeat.status(), 401);
    assert.equal(status.active, false);
    fs.writeFileSync(path.join(output, 'result.json'), JSON.stringify({ issueKey: 'DOC-137',
        state: 'PASS', kind: 'anonymous-disposable-IIS-fixture-not-a-real-user-session', observations,
        heartbeat: { http: heartbeat.status(), active: status.active },
        candidateSha256: before, fixtureSha256: fixtureHash }, null, 2));
});
