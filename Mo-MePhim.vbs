Option Explicit
Dim shell, folder, node
Set shell = CreateObject("WScript.Shell")
folder = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
node = WScript.Arguments(0)
shell.Run """" & node & """ """ & folder & "\server.cjs"" --open", 0, False
