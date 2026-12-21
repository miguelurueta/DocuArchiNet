'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync, spawn } = require('node:child_process');
const { performance } = require('node:perf_hooks');

const ROOT = path.resolve(__dirname, '../../../..');
const PRIVATE = path.join(ROOT, '.tmp', 'doc135-query-lab');
const DATA = path.join(PRIVATE, 'data');
const STATE = path.join(PRIVATE, 'runtime.json');
const ENVFILE = path.join(PRIVATE, 'compose.env');
const IMAGE = 'mysql@sha256:4bc6bc963e6d8443453676cae56536f4b8156d78bae03c0145cbe47c2aad73bb';
const COMPOSE = path.join(__dirname, 'compose.yaml');
const PROJECT = 'doc135-query-lab';
const DB = 'doc135_lab';
const READER = 'doc135_reader';
const mainCommands = new Set(['start', 'status', 'seed', 'verify', 'stop']);

function fail(code) { throw Object.assign(new Error(code), { code }); }
function callDocker(args, input) {
  const r = spawnSync('docker', args, { input, encoding: 'utf8', windowsHide: true, timeout: 120000, maxBuffer: 1024 * 1024 });
  if (r.error || r.status !== 0) fail('DOCKER_COMMAND_FAILED');
  return r.stdout.trim();
}
function composeArgs(args) { return ['compose', '--project-name', PROJECT, '--env-file', ENVFILE, '-f', COMPOSE, ...args]; }
function compose(args, input) { return callDocker(composeArgs(args), input); }
function state() {
  const s = JSON.parse(fs.readFileSync(STATE, 'utf8'));
  if (s.schemaVersion !== 1 || s.project !== PROJECT || s.port !== 33135 || s.database !== DB || s.image !== IMAGE) fail('LAB_STATE_INVALID');
  return s;
}
function assertLocalDocker() {
  const type = callDocker(['context', 'inspect', '--format', '{{.Endpoints.docker.Host}}']);
  if (!/^npipe:\/\//.test(type)) fail('LOCAL_WINDOWS_DOCKER_REQUIRED');
  if (callDocker(['info', '--format', '{{.OSType}}']) !== 'linux') fail('LINUX_CONTAINERS_REQUIRED');
}
function assertContainer() {
  state();
  const id = compose(['ps', '-q', 'mysql']);
  if (!/^[a-f0-9]{12,64}$/.test(id)) fail('LAB_CONTAINER_NOT_RUNNING');
  const identity = JSON.parse(callDocker(['inspect', '--format', '{{json .Config.Labels}}', id]));
  if (identity['com.docker.compose.project'] !== PROJECT || identity['com.docuarchi.lab'] !== 'doc135') fail('LAB_CONTAINER_IDENTITY_MISMATCH');
  return id;
}
function admin(sql) {
  assertContainer();
  return compose(['exec', '-T', 'mysql', 'sh', '/opt/doc135/mysql-client.sh', '--default-character-set=utf8', '--batch', '--skip-column-names', DB], sql + '\n');
}
function schemaDigest() { return crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'mercantil.sql'))).digest('hex'); }
function createPrivate() {
  fs.mkdirSync(DATA, { recursive: true });
  if (fs.existsSync(STATE)) { state(); return; }
  if (fs.readdirSync(DATA).length) fail('EXISTING_DATA_WITHOUT_LAB_STATE');
  const ignored = spawnSync('git', ['-C', ROOT, 'check-ignore', path.join(PRIVATE, 'root-password')], { encoding: 'utf8', windowsHide: true });
  if (ignored.status !== 0) fail('PRIVATE_DIRECTORY_MUST_BE_GIT_IGNORED');
  const rootPassword = crypto.randomBytes(32).toString('hex');
  const readerPassword = crypto.randomBytes(24).toString('hex');
  fs.writeFileSync(path.join(PRIVATE, 'root-password'), rootPassword, { mode: 0o600 });
  fs.writeFileSync(path.join(PRIVATE, 'root-client.cnf'), '[client]\nuser=root\npassword=' + rootPassword + '\n', { mode: 0o600 });
  fs.writeFileSync(path.join(PRIVATE, 'reader.json'), JSON.stringify({ host: '127.0.0.1', port: 33135, user: READER, password: readerPassword, database: DB, charset: 'UTF8_GENERAL_CI', connectTimeout: 10000 }), { mode: 0o600 });
  fs.writeFileSync(ENVFILE, 'DOC135_MYSQL_IMAGE=' + IMAGE + '\nDOC135_PRIVATE_DIR=' + PRIVATE.replace(/\\/g, '/') + '\nDOC135_DATA_DIR=' + DATA.replace(/\\/g, '/') + '\n');
  fs.writeFileSync(STATE, JSON.stringify({ schemaVersion: 1, project: PROJECT, port: 33135, database: DB, image: IMAGE, dataSource: 'empty', initialized: false, createdUtc: new Date().toISOString() }, null, 2));
}
async function reader() {
  state(); assertContainer();
  const opts = JSON.parse(fs.readFileSync(path.join(PRIVATE, 'reader.json'), 'utf8'));
  if (opts.host !== '127.0.0.1' || opts.port !== 33135 || opts.database !== DB || opts.user !== READER) fail('LOCAL_READER_REQUIRED');
  return require('../../node_modules/mysql2/promise').createConnection(opts);
}
async function start() {
  assertLocalDocker();
  callDocker(['image', 'inspect', IMAGE, '--format', '{{.Id}}']);
  createPrivate();
  // Config validation emits no credentials: Compose receives only secret file paths.
  compose(['config', '--quiet']);
  compose(['up', '-d', '--wait', '--wait-timeout', '110', 'mysql']);
  const s = state();
  if (!s.initialized) {
    admin(fs.readFileSync(path.join(__dirname, 'mercantil.sql'), 'utf8'));
    const { password } = JSON.parse(fs.readFileSync(path.join(PRIVATE, 'reader.json'), 'utf8'));
    if (!/^[a-f0-9]{48}$/.test(password)) fail('INVALID_LOCAL_SECRET');
    admin("CREATE USER IF NOT EXISTS '" + READER + "'@'%' IDENTIFIED BY '" + password + "'; GRANT SELECT ON doc135_lab.* TO '" + READER + "'@'%';");
    s.initialized = true; s.schemaSha256 = schemaDigest();
    fs.writeFileSync(STATE, JSON.stringify(s, null, 2));
  }
  return status();
}
async function status() {
  const c = await reader();
  try {
    const [[version]] = await c.query('SELECT VERSION() AS version, @@sql_mode AS sqlMode, @@character_set_server AS serverCharset, @@collation_server AS serverCollation');
    const [[table]] = await c.query("SELECT ENGINE AS engine, TABLE_COLLATION AS collation, TABLE_ROWS AS estimatedRows, DATA_LENGTH AS dataBytes, INDEX_LENGTH AS indexBytes FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='mercantil'");
    const [[count]] = await c.query('SELECT COUNT(*) AS rows, MIN(ID) AS minId, MAX(ID) AS maxId FROM mercantil');
    const [indexes] = await c.query('SHOW INDEX FROM mercantil');
    const s = state();
    const result = { ...version, ...table, ...count, indexes: [...new Set(indexes.map(i => i.Key_name))], address: '127.0.0.1:33135', database: DB, dataSource: s.dataSource, seedTarget: s.seedTarget || null, seedComplete: Boolean(s.seedComplete), productionVersionConfirmed: false };
    fs.writeFileSync(path.join(PRIVATE, 'status.json'), JSON.stringify(result, null, 2));
    console.log(JSON.stringify(result));
    return result;
  } finally { await c.end(); }
}
function seedSql(offset, rows) {
  if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(rows) || rows < 1 || rows > 100000) fail('SEED_RANGE_INVALID');
  const digits = '(SELECT 0 d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9)';
  const generator = 'SELECT ' + offset + '+1+a.d+10*b.d+100*c.d+1000*d.d+10000*e.d AS n FROM ' + digits + ' a CROSS JOIN ' + digits + ' b CROSS JOIN ' + digits + ' c CROSS JOIN ' + digits + ' d CROSS JOIN ' + digits + ' e';
  return `SET NAMES utf8;
INSERT INTO mercantil (ID,DISC,PAG,DBT,\`USER\`,DATE1,TIME1,DESCRIPCION,MATRICULA,RAZONSOCIAL,NITCEDULA,LIBRO,INSCRIPCION,FECHAREGISTR,FECHADOCUME,RECIBOCAJA,CODBARRAS,ENLASE,ESTADO_FIRMA_DIGITAL,ID_EXPEDIENTE)
SELECT n,1,1,CASE WHEN MOD(n,100)<90 THEN 0 WHEN MOD(n,100)<95 THEN 1 WHEN MOD(n,100)<97 THEN -2 WHEN MOD(n,100)=97 THEN 2 WHEN MOD(n,100)=98 THEN 3 ELSE NULL END,
'DOC135_LAB',DATE_ADD('2000-01-01',INTERVAL MOD(n,9500) DAY),'12:34:56','DOC135_SINTETICO',
CASE WHEN n=1 THEN 991337 WHEN MOD(n,37)=0 THEN NULL WHEN MOD(n,101)=0 THEN 510324 WHEN MOD(n,997)=0 THEN -MOD(n,9000) WHEN MOD(n,1009)=0 THEN 0 ELSE 100000+MOD(n,850000) END,
CONCAT(CASE MOD(n,8) WHEN 0 THEN 'EMPRESA PRUEBA ' WHEN 1 THEN 'COMPAÑÍA ÁGUILA ' WHEN 2 THEN 'SERVICIOS O''HARA ' WHEN 3 THEN 'GRUPO 100%_LITERAL ' WHEN 4 THEN 'TRANSPORTES GÓMEZ ' WHEN 5 THEN 'SOCIEDAD CELESTE ' WHEN 6 THEN 'NIÑO Y ASOCIADOS ' ELSE 'COMERCIO LOCAL ' END,LPAD(MOD(n,1700000),7,'0'),' SAS'),
CASE WHEN MOD(n,41)=0 THEN NULL WHEN MOD(n,43)=0 THEN '' ELSE LPAD(MOD(n,1100000000),12,'0') END,
1+MOD(n,20),MOD(n,1300000),DATE_ADD('2000-01-01',INTERVAL MOD(n,9500) DAY),DATE_ADD('2000-01-01',INTERVAL MOD(n+17,9500) DAY),
CONCAT('S',LPAD(MOD(n,300000),9,'0')),LPAD(n,18,'0'),CONCAT('LAB-',MOD(n,400000)),0,1+MOD(n,25000)
FROM (${generator}) AS source WHERE n<=${offset + rows} ORDER BY n;`;
}
async function seed(target) {
  if (!Number.isSafeInteger(target) || target < 1 || target > 10000000) fail('ROWS_MUST_BE_1_TO_10000000');
  assertLocalDocker(); assertContainer();
  const s = state();
  if (!s.initialized || s.schemaSha256 !== schemaDigest() || !['empty', 'synthetic-v1'].includes(s.dataSource)) fail('SEED_STATE_OR_SCHEMA_MISMATCH');
  const [count, min, max] = admin('SELECT COUNT(*),COALESCE(MIN(ID),0),COALESCE(MAX(ID),0) FROM mercantil;').split('\t').map(Number);
  if (count && (s.dataSource !== 'synthetic-v1' || min !== 1 || count !== max)) fail('SEED_REQUIRES_EMPTY_OR_OWN_CONTIGUOUS_DATA');
  if (max > target) fail('SEED_WILL_NOT_DELETE_EXISTING_ROWS');
  s.dataSource = 'synthetic-v1'; s.seedTarget = target; s.seedComplete = false;
  fs.writeFileSync(STATE, JSON.stringify(s, null, 2));
  const started = performance.now();
  admin('ALTER TABLE mercantil DISABLE KEYS;');
  try {
    for (let offset = max; offset < target; offset += 100000) {
      const amount = Math.min(100000, target - offset);
      await adminAsync(seedSql(offset, amount));
      console.log(JSON.stringify({ event: 'seed-progress', rows: offset + amount, target, elapsedSeconds: Math.round((performance.now() - started) / 1000) }));
    }
  } finally {
    console.log(JSON.stringify({ event: 'building-original-indexes' }));
    await adminAsync('ALTER TABLE mercantil ENABLE KEYS;');
  }
  s.seedComplete = true; s.seedFinishedUtc = new Date().toISOString(); s.seedElapsedSeconds = Math.round((performance.now() - started) / 1000);
  fs.writeFileSync(STATE, JSON.stringify(s, null, 2));
  return status();
}
function adminAsync(sql) {
  assertContainer();
  return new Promise((resolve, reject) => {
    const p = spawn('docker', composeArgs(['exec', '-T', 'mysql', 'sh', '/opt/doc135/mysql-client.sh', '--default-character-set=utf8', '--batch', '--skip-column-names', DB]), { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    const timer = setTimeout(() => { p.kill(); reject(Object.assign(new Error('LAB_SQL_TIME_BUDGET_EXCEEDED'), { code: 'LAB_SQL_TIME_BUDGET_EXCEEDED' })); }, 15 * 60 * 1000);
    p.stdout.resume(); p.stderr.resume();
    p.on('error', () => { clearTimeout(timer); reject(Object.assign(new Error('LAB_SQL_FAILED'), { code: 'LAB_SQL_FAILED' })); });
    p.on('exit', code => { clearTimeout(timer); if (code === 0) resolve(); else reject(Object.assign(new Error('LAB_SQL_FAILED'), { code: 'LAB_SQL_FAILED' })); });
    p.stdin.on('error', () => {}); p.stdin.end(sql + '\n');
  });
}
async function verify() {
  const result = await status();
  if (result.engine !== 'MyISAM' || result.indexes.length !== 11) fail('DDL_ENGINE_OR_INDEX_MISMATCH');
  const c = await reader();
  try {
    const [[columns]] = await c.query("SELECT COUNT(*) AS total FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='mercantil'");
    if (columns.total !== 57) fail('DDL_COLUMN_COUNT_MISMATCH');
    const [grants] = await c.query('SHOW GRANTS');
    if (grants.some(row => /ALL PRIVILEGES|INSERT|UPDATE|DELETE|CREATE|DROP/i.test(Object.values(row).join(' ')))) fail('READER_IS_NOT_SELECT_ONLY');
    const [plan] = await c.query('EXPLAIN SELECT ID FROM mercantil WHERE DBT<=1 AND MATRICULA=? ORDER BY ID ASC LIMIT 51', [510324]);
    console.log(JSON.stringify({ event: 'verify-pass', columns: columns.total, selectOnlyReader: true, plan: plan.map(p => ({ table: p.table, type: p.type, key: p.key, rows: p.rows, extra: p.Extra })), scope: 'database-only; not IIS/E2E or production performance certification' }));
  } finally { await c.end(); }
}
async function main(argv) {
  const command = argv[0];
  if (!mainCommands.has(command)) fail('USAGE_start_status_seed_verify_stop');
  if (command === 'seed') { if (argv.length !== 2 || !/^[1-9]\d*$/.test(argv[1])) fail('USAGE_seed_ROW_COUNT'); await seed(Number(argv[1])); }
  else if (argv.length !== 1) fail('UNEXPECTED_ARGUMENTS');
  else if (command === 'start') await start();
  else if (command === 'status') await status();
  else if (command === 'verify') await verify();
  else { assertLocalDocker(); assertContainer(); compose(['stop', 'mysql']); console.log(JSON.stringify({ event: 'stopped', dataPreserved: true })); }
}
module.exports = { seedSql };
if (require.main === module) main(process.argv.slice(2)).catch(error => { console.error(JSON.stringify({ error: error.code || 'LAB_OPERATION_FAILED' })); process.exitCode = 1; });
