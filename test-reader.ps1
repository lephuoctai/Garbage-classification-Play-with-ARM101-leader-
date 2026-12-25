$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot 'protocol.ps1')
class MockPort {
 [System.Collections.Queue]$bytes
 [void]Write([byte[]]$data,[int]$start,[int]$count){
  if($data[4] -ne 2 -or $count -ne 8 -or (($data[2..7] | Measure-Object -Sum).Sum -band 255) -ne 255){throw 'packet'}
  $id=$data[2]
  $this.bytes=[System.Collections.Queue]::new([int[]](255,255,$id,4,0,9,3,(239-$id)))
 }
 [int]ReadByte(){return $this.bytes.Dequeue()}
}
$port=[MockPort]::new()
foreach($id in 1..6){
 foreach($address in 3,56){
  if((Read-ServoPosition $id $address) -ne 777){throw 'decode'}
 }
}
'PASS'
