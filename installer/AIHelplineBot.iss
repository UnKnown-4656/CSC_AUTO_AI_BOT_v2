#define AppName "AI Helpline Bot"
#ifndef AppVersion
#define AppVersion "1.0.0"
#endif
#define SourceRoot ".."

[Setup]
AppId={{5A4E2D3B-995A-4D43-91C0-A6D3A86D9201}
AppName={#AppName}
AppVersion={#AppVersion}
DefaultDirName={autopf}\AI Helpline Bot
DefaultGroupName={#AppName}
OutputBaseFilename=AI-Helpline-Bot-Setup-{#AppVersion}
Compression=lzma
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=lowest

[Files]
Source: "{#SourceRoot}\*"; DestDir: "{app}"; Flags: recursesubdirs ignoreversion; Excludes: "node_modules\*,frontend\node_modules\*,whatsapp_bot\node_modules\*,database\*.db,runtime_logs\*,release\*,.git\*,__pycache__\*,*.pyc"

[Icons]
Name: "{group}\Run AI Helpline Bot"; Filename: "{app}\Run AI Helpline.bat"; WorkingDir: "{app}"
Name: "{commondesktop}\Run AI Helpline Bot"; Filename: "{app}\Run AI Helpline.bat"; WorkingDir: "{app}"; Tasks: desktopicon

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Shortcuts:"

[Run]
Filename: "{app}\Run AI Helpline.bat"; Description: "Start AI Helpline Bot"; Flags: nowait postinstall skipifsilent
