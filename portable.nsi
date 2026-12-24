; Soratelier portable bootstrap. A complete verified runtime is usable offline.
; A cache miss stages a fresh copy in NSIS's private plugin directory. Never
; replace or delete a pre-existing folder, even if validation fails.
Unicode true
!include "dist\launcher.nsh"
!addplugindir /x86-unicode "${PLUGINS}"
!include "${STDUTILS}"
Name "Soratelier"
OutFile "${ARTIFACT}"
Icon "build\icon.ico"
RequestExecutionLevel user
WindowIcon Off
AutoCloseWindow True
SetCompress off
CRCCheck on
ManifestDPIAware true
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "Soratelier"
VIAddVersionKey "FileDescription" "Soratelier"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "InternalName" "Soratelier"
VIAddVersionKey "OriginalFilename" "Soratelier.exe"
VIAddVersionKey "LegalCopyright" "Soratelier"
!ifdef VERIFY_ONLY
  SilentInstall silent
!endif

Var Runtime
Var Cache
Var Valid
Var Mode

; Check both the file manifest and every directory's member count. Unexpected
; DLLs, missing localizations and damaged files all force a fresh extraction.
Function CheckRuntime
  StrCpy $Valid 0
  IfFileExists "$Runtime\Soratelier.exe" +2 0
  Return
  !include "dist\verify.nsh"
  StrCpy $Valid 1
FunctionEnd

Function .onInit
  InitPluginsDir
!ifdef VERIFY_ONLY
  StrCpy $Cache "$EXEDIR\test-cache\${RUNTIME_ID}"
!else
  StrCpy $Cache "$LOCALAPPDATA\Soratelier\Runtime\${RUNTIME_ID}"
!endif
  StrCpy $Runtime "$Cache"
FunctionEnd

!ifndef VERIFY_ONLY
Function .onGUIInit
  File /oname=$PLUGINSDIR\splash.bmp "build\splash.bmp"
  BgImage::SetBg $PLUGINSDIR\splash.bmp
  BgImage::Redraw
FunctionEnd
!endif

Section
  HideWindow
  StrCpy $Mode 0
  Call CheckRuntime
  StrCmp $Valid 1 launch
  SetOutPath "$PLUGINSDIR"
  File /oname=runtime.7z "${PAYLOAD}"
  StrCpy $Runtime "$PLUGINSDIR\app"
  SetOutPath "$Runtime"
  Nsis7z::Extract "$PLUGINSDIR\runtime.7z"
  SetOutPath "$PLUGINSDIR"
  Call CheckRuntime
  StrCmp $Valid 1 staged
  SetErrorLevel 30
!ifndef VERIFY_ONLY
  BgImage::Destroy
  MessageBox MB_ICONSTOP|MB_OK "Soratelier could not verify its runtime files. Check the available disk space and try again."
!endif
  Quit
staged:
  StrCpy $Mode 20
  Delete "$PLUGINSDIR\runtime.7z"
!ifdef VERIFY_ONLY
  CreateDirectory "$EXEDIR\test-cache"
!else
  CreateDirectory "$LOCALAPPDATA\Soratelier\Runtime"
!endif
  IfFileExists "$Cache\*.*" launch
  ClearErrors
  Rename "$Runtime" "$Cache"
  IfErrors launch
  StrCpy $Runtime "$Cache"
  StrCpy $Mode 10
launch:
!ifdef VERIFY_ONLY
  SetErrorLevel $Mode
!else
  BgImage::Destroy
  System::Call 'Kernel32::SetEnvironmentVariable(t, t)i ("PORTABLE_EXECUTABLE_DIR", "$EXEDIR").r0'
  System::Call 'Kernel32::SetEnvironmentVariable(t, t)i ("PORTABLE_EXECUTABLE_FILE", "$EXEPATH").r0'
  System::Call 'Kernel32::SetEnvironmentVariable(t, t)i ("PORTABLE_EXECUTABLE_APP_FILENAME", "Soratelier").r0'
  ${StdUtils.GetAllParameters} $R0 0
  SetOutPath "$Runtime"
  ClearErrors
  ExecWait '"$Runtime\Soratelier.exe" $R0' $0
  IfErrors 0 done
  StrCpy $0 31
  MessageBox MB_ICONSTOP|MB_OK "Windows could not start Soratelier."
done:
  SetErrorLevel $0
  SetOutPath "$EXEDIR"
!endif
SectionEnd
