#!/usr/bin/env node
/**
 * Safe, deterministic Windows 11 (`Sumit-PC` via `ssh win-test`) verification harness.
 * Avoids OpenSSH `cmd.exe` 8191-char & quoting limits, guarantees `-AllowStartIfOnBatteries`,
 * preserves `KS StreamFlix Server`, and cleans up temporary tasks & installers.
 *
 * Subcommands:
 *   node scripts/win-test.mjs doctor
 *   node scripts/win-test.mjs push <local-file> [remote-dir=C:/ks-windows-test/dev]
 *   node scripts/win-test.mjs install-msi <remote-msi-winpath>
 *   node scripts/win-test.mjs uninstall-msi <remote-msi-winpath>
 *   node scripts/win-test.mjs run-ui-task <local-ps1> <status-winpath> [timeout-sec=120] [highest]  (highest: with admin rights, for per-machine MSIs)
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** A failure the command line reports as `win-test.mjs: <message>` and a nonzero exit. */
export class UsageError extends Error {
  constructor(message, code = 1) {
    super(message);
    this.exitCode = code;
  }
}

function die(msg) {
  throw new UsageError(msg);
}

function runSync(bin, args, opts = {}) {
  const res = spawnSync(bin, args, { stdio: 'inherit', ...opts });
  if (res.status !== 0) process.exit(res.status || 1);
}

function runRemotePsFile(psContent) {
  const dir = mkdtempSync(join(tmpdir(), 'ks-wt-'));
  const localPs = join(dir, 'run.ps1');
  const remoteName = `ks-wt-${process.pid}-${Date.now()}.ps1`;
  const remoteScp = `win-test:C:/Users/kumar/AppData/Local/Temp/${remoteName}`;
  const remoteWin = `C:\\Users\\kumar\\AppData\\Local\\Temp\\${remoteName}`;
  try {
    writeFileSync(localPs, psContent, 'utf8');
    runSync('scp', [localPs, remoteScp]);
    const res = spawnSync(
      'ssh',
      ['win-test', `powershell -NoProfile -ExecutionPolicy Bypass -File ${remoteWin}`],
      { stdio: 'inherit' },
    );
    spawnSync('ssh', ['win-test', `cmd /c del /f /q ${remoteWin} 2>nul`], { stdio: 'ignore' });
    if (res.status !== 0) process.exit(res.status || 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function main(argv) {
  const [cmd, ...rest] = argv;
  switch (cmd) {
    case 'doctor': {
      runRemotePsFile(`
  $ErrorActionPreference = 'Stop'
  Write-Output ("HOST=" + $env:COMPUTERNAME + " USER=" + $env:USERNAME)
  $batt = (Get-CimInstance -ClassName Win32_Battery -ErrorAction SilentlyContinue | Select-Object -First 1)
  if ($batt) { Write-Output ("BATTERY=" + $batt.EstimatedChargeRemaining + "% Status=" + $batt.BatteryStatus) }
  $sf = Get-Process | Where-Object { $_.Path -eq 'C:\\Program Files\\KS StreamFlix Server\\KS StreamFlix Server.exe' } | Select-Object -First 1
  Write-Output ("STREAMFLIX_SERVER_RUNNING=" + ($null -ne $sf))
  $stale = Get-ScheduledTask -TaskName 'KS-*' -ErrorAction SilentlyContinue | Select-Object -ExpandProperty TaskName
  Write-Output ("STALE_KS_TASKS=" + (($stale -join ',') -replace '^$', 'none'))
  `);
      break;
    }
    case 'push': {
      const [localFile, remoteDir = 'C:/ks-windows-test/dev'] = rest;
      if (!localFile || !existsSync(localFile)) die(`missing local file: ${localFile}`);
      const winDir = remoteDir.replaceAll('/', '\\');
      runSync('ssh', ['win-test', `cmd /c mkdir "${winDir}" 2>nul & exit /b 0`]);
      runSync('scp', [localFile, `win-test:${remoteDir}/`]);
      const remoteWin = `${winDir}\\${basename(localFile)}`;
      runRemotePsFile(`Write-Output ("WIN_SHA256=" + (Get-FileHash -Algorithm SHA256 '${remoteWin}').Hash.ToLowerInvariant())`);
      break;
    }
    case 'install-msi':
    case 'uninstall-msi': {
      const [remoteMsi] = rest;
      if (!remoteMsi) die(`usage: win-test.mjs ${cmd} <remote-msi-winpath>`);
      const flag = cmd === 'install-msi' ? '/i' : '/x';
      runRemotePsFile(`
  $ErrorActionPreference = 'Stop'
  $log = 'C:\\Users\\kumar\\AppData\\Local\\Temp\\ks-msi-${cmd}.log'
  $p = Start-Process msiexec.exe -ArgumentList @('${flag}', '${remoteMsi}', '/qn', '/norestart', '/l*v', $log) -Wait -PassThru
  Write-Output ("MSI_EXIT=" + $p.ExitCode)
  if ($p.ExitCode -ne 0 -and $p.ExitCode -ne 3010) {
    if (Test-Path $log) { Get-Content $log -Tail 40 }
    exit $p.ExitCode
  }
  Remove-Item -Force -ErrorAction SilentlyContinue $log
  `);
      break;
    }
    case 'run-ui-task': {
      const [localPs, statusWinPath, timeoutSecRaw = '120', runLevel = ''] = rest;
      if (!localPs || !existsSync(localPs) || !statusWinPath) {
        die('usage: win-test.mjs run-ui-task <local-ps1> <status-winpath> [timeout-sec]');
      }
      const taskName = `KS-Session1-${Date.now()}`;
      const remoteScriptName = `ks-ui-${Date.now()}.ps1`;
      const remoteScriptWin = `C:\\Users\\kumar\\AppData\\Local\\Temp\\${remoteScriptName}`;
      const timeoutSec = Number(timeoutSecRaw) || 120;
      runSync('scp', [localPs, `win-test:C:/Users/kumar/AppData/Local/Temp/${remoteScriptName}`]);
      runRemotePsFile(`
  $ErrorActionPreference = 'Stop'
  Remove-Item -Force -ErrorAction SilentlyContinue '${statusWinPath}'
  $act = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ${remoteScriptWin}'
  $pr = New-ScheduledTaskPrincipal -UserId 'sumit-pc\\kumar' -LogonType Interactive${runLevel === 'highest' ? ' -RunLevel Highest' : ''}
  $set = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
  Register-ScheduledTask -TaskName '${taskName}' -Action $act -Principal $pr -Settings $set -Force | Out-Null
  try {
    Start-ScheduledTask -TaskName '${taskName}'
    $deadline = (Get-Date).AddSeconds(${timeoutSec})
    while (-not (Test-Path '${statusWinPath}') -and (Get-Date) -lt $deadline) { Start-Sleep -Seconds 2 }
    if (-not (Test-Path '${statusWinPath}')) { throw 'Timeout waiting for ${taskName}' }
    Write-Output ("STATUS=" + (Get-Content '${statusWinPath}' -Raw).Trim())
  } finally {
    Unregister-ScheduledTask -TaskName '${taskName}' -Confirm:$false -ErrorAction SilentlyContinue
    Remove-Item -Force -ErrorAction SilentlyContinue '${remoteScriptWin}'
  }
  `);
      break;
    }
    default:
      die('usage: node scripts/win-test.mjs <doctor|push|install-msi|uninstall-msi|run-ui-task> ...');
  }
}

// Runs only as a command, never when a test imports this file.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (e) {
    if (!(e instanceof UsageError)) throw e;
    console.error(`win-test.mjs: ${e.message}`);
    process.exit(e.exitCode);
  }
}
