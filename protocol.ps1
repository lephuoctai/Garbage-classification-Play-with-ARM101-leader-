function Read-ServoPosition([int]$id,[int]$address){
 [byte[]]$packet=255,255,$id,4,2,$address,2,(255-(8+$id+$address))
 $port.Write($packet,0,8)
 $sum=0
 for($i=0;$i -lt 8;$i++){
  $b=$port.ReadByte()
  if($i -lt 2 -and $b -ne 255){throw 'header'}
  if($i -ge 2){$sum+=$b}
  switch($i){
   2 {if($b -ne $id){throw 'id'}}
   3 {if($b -ne 4){throw 'length'}}
   4 {if($b -ne 0){throw 'status'}}
   5 {$value=$b}
   6 {$value+=256*$b}
  }
 }
 if(($sum -band 255) -ne 255 -or $value -gt 4095){throw 'invalid'}
 return $value
}
