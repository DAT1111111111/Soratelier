# Create or reuse the user's local Soratelier Android signing identity.
# The password is wrapped with Windows DPAPI and is never written in plaintext.
$ErrorActionPreference='Stop'
$folder=Join-Path $env:LOCALAPPDATA 'Soratelier\AndroidSigning'
if (!(Test-Path -LiteralPath $folder)) {
    New-Item -ItemType Directory -Path $folder | Out-Null
    $acl=Get-Acl -LiteralPath $folder
    $acl.SetAccessRuleProtection($true,$false)
    $sid=[System.Security.Principal.WindowsIdentity]::GetCurrent().User
    $rule=[System.Security.AccessControl.FileSystemAccessRule]::new($sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow')
    $acl.SetAccessRule($rule)
    Set-Acl -LiteralPath $folder -AclObject $acl
}
if ((Get-Item -LiteralPath $folder).Attributes -band [System.IO.FileAttributes]::ReparsePoint){ throw 'Unexpected signing location' }
$env:SORA_KEYSTORE=Join-Path $folder 'mobile-v1.p12'
$env:SORA_ALIAS='soratelier'
$wrapped=Join-Path $folder 'mobile-v1.dpapi'
$created=$false
if (!(Test-Path -LiteralPath $wrapped) -and !(Test-Path -LiteralPath $env:SORA_KEYSTORE)) {
    $rng=[System.Security.Cryptography.RandomNumberGenerator]::Create()
    try{
        $bytes=New-Object byte[] 32
        $rng.GetBytes($bytes)
        $secure=ConvertTo-SecureString -String ([Convert]::ToBase64String($bytes)) -AsPlainText -Force
        $secure | ConvertFrom-SecureString | Set-Content -LiteralPath $wrapped -Encoding Ascii -NoNewline
    } finally {$rng.Dispose()}
    $created=$true
}
if (!(Test-Path -LiteralPath $wrapped)) {throw 'Missing encrypted signing password'}
$secret=Get-Content -LiteralPath $wrapped -Raw | ConvertTo-SecureString
$env:SORA_STORE_PASSWORD=[System.Net.NetworkCredential]::new('',$secret).Password
try {
    if ($created) {
        & (Join-Path $env:JAVA_HOME 'bin\keytool.exe') -genkeypair -alias $env:SORA_ALIAS -keystore $env:SORA_KEYSTORE -storetype PKCS12 -storepass:env SORA_STORE_PASSWORD -keypass:env SORA_STORE_PASSWORD -keyalg RSA -keysize 3072 -validity 10950 -dname 'CN=Soratelier, O=Soratelier Studio' -noprompt
        if ($LASTEXITCODE -ne 0){throw 'Android signing key creation failed'}
    }
    if (!(Test-Path -LiteralPath $env:SORA_KEYSTORE)) {throw 'Missing Soratelier signing key'}
    & python (Join-Path $PSScriptRoot 'build.py') @args
    if ($LASTEXITCODE -ne 0){throw 'Android package build failed'}
} finally {Remove-Item -LiteralPath Env:SORA_STORE_PASSWORD -ErrorAction SilentlyContinue}
