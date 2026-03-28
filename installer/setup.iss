; Inno Setup Script for Antigravity Terminal
; This script will package the Electron app and the Backend executable into a single setup.exe

#define AppName "Antigravity Terminal"
#define AppVersion "1.0.0"
#define AppPublisher "Antigravity Team"
#define AppURL "https://github.com/lavanya/TerminalEmulator"
#define AppExeName "Antigravity Terminal.exe"

[Setup]
AppId={{C7A9B1D6-8F2E-4D3C-B1A5-B7E9C3D1A5F7}
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher={#AppPublisher}
AppPublisherURL={#AppURL}
AppSupportURL={#AppURL}
AppUpdatesURL={#AppURL}
DefaultDirName={autopf}\{#AppName}
DisableProgramGroupPage=yes
OutputDir=..\build
OutputBaseFilename=AntigravityTerminalSetup
Compression=lzma
SolidCompression=yes
WizardStyle=modern

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
; The Electron app files (produced by electron-builder)
Source: "..\build\win-unpacked\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
; Ensure the backend is included in the resources/bin folder if not already there
Source: "..\electron\bin\backend.exe"; DestDir: "{app}\resources\bin"; Flags: ignoreversion

[Icons]
Name: "{autoprograms}\{#AppName}"; Filename: "{app}\{#AppExeName}"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\{#AppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#AppExeName}"; Description: "{cm:LaunchProgram,{#StringChange(AppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent
