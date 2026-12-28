param([string]$SkillAudit = (Join-Path $PSScriptRoot '.codex/skills/minitool-zip-builder/scripts/audit_artifact.mjs'))
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
New-Item -ItemType Directory -Force artifacts | Out-Null
node build-minitool.mjs
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
node tests/minitool-static.mjs
if ($LASTEXITCODE -ne 0) { throw 'Static audit failed' }
python tests/verify-release.py --pack
if ($LASTEXITCODE -ne 0) { throw 'ZIP verification failed' }
$artifact = Join-Path $PSScriptRoot 'artifacts/城市小食堂-十八城烟火-中英双语-小红书小工具.zip'
if ($SkillAudit) {
 node $SkillAudit minitool-dist
 if ($LASTEXITCODE -ne 0) { throw 'Skill directory audit failed' }
 node $SkillAudit $artifact
 if ($LASTEXITCODE -ne 0) { throw 'Skill ZIP audit failed' }
}
Get-Item -LiteralPath $artifact | Select-Object FullName,Length
