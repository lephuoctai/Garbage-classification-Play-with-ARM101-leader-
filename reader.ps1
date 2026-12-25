param([string]$PortName)
$ErrorActionPreference='Stop'
if($PortName -eq 'ports'){
 [Console]::WriteLine(([System.IO.Ports.SerialPort]::GetPortNames() -join ','))
 exit
}
if($PortName -notmatch '^COM[1-9]\d{0,3}$'){exit 1}
. (Join-Path $PSScriptRoot 'protocol.ps1')
$port=[System.IO.Ports.SerialPort]::new($PortName,1000000)
try{
 $port.ReadTimeout=200
 $port.WriteTimeout=200
 $port.Open()
 $port.DiscardInBuffer()
 foreach($id in 1..6){if((Read-ServoPosition $id 3) -ne 777){throw 'model'}}
 while($true){
  $frame=foreach($id in 1..6){Read-ServoPosition $id 56}
  [Console]::WriteLine(($frame -join ','))
  Start-Sleep -Milliseconds 20
 }
}catch{[Console]::WriteLine('offline')}finally{$port.Dispose()}
