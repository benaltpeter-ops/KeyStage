#ifndef Version
#define Version "1.0.0"
#endif
[Setup]
AppId=KeyStageHandcam
AppName=KeyStage
AppVersion={#Version}
DefaultDirName={autopf}\KeyStage
DisableProgramGroupPage=yes
DisableDirPage=no
PrivilegesRequired=lowest
OutputDir=Output
OutputBaseFilename=KeyStage-Setup
SetupIconFile=assets\icon.ico
UninstallDisplayIcon={app}\KeyStage.exe
WizardStyle=modern
Compression=lzma2
SolidCompression=yes
CloseApplications=yes
[Languages]
Name: "de"; MessagesFile: "compiler:Languages\German.isl"
[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"
[Files]
Source: "dist\KeyStage\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
[Icons]
Name: "{autoprograms}\KeyStage"; Filename: "{app}\KeyStage.exe"
Name: "{autodesktop}\KeyStage"; Filename: "{app}\KeyStage.exe"; Tasks: desktopicon
[Run]
Filename: "{app}\KeyStage.exe"; Description: "{cm:LaunchProgram,KeyStage}"; Flags: nowait postinstall skipifsilent
