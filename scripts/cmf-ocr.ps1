param([Parameter(Mandatory=$true)][string]$ImagePath)
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=New-Object System.Text.UTF8Encoding($false)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$null=[Windows.Storage.FileAccessMode,Windows.Storage,ContentType=WindowsRuntime]
$null=[Windows.Storage.Streams.IRandomAccessStream,Windows.Storage.Streams,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.SoftwareBitmap,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]
$null=[Windows.Media.Ocr.OcrResult,Windows.Foundation,ContentType=WindowsRuntime]
$asTask=([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.IsGenericMethod -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]
function Await-Result($Operation,[Type]$Type){$task=$asTask.MakeGenericMethod($Type).Invoke($null,@($Operation));$task.Wait();return $task.Result}
function Read-OcrPass([string]$Path) {
 $file=Await-Result ([Windows.Storage.StorageFile]::GetFileFromPathAsync($Path)) ([Windows.Storage.StorageFile])
 $stream=Await-Result ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
 try {
  $decoder=Await-Result ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $bitmap=Await-Result ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  try {
   if($bitmap.PixelWidth -gt [Windows.Media.Ocr.OcrEngine]::MaxImageDimension -or $bitmap.PixelHeight -gt [Windows.Media.Ocr.OcrEngine]::MaxImageDimension){throw 'Image exceeds OCR dimension limit'}
   $engine=[Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
   if(-not $engine){throw 'No installed OCR language'}
   $result=Await-Result ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
   $lines=@($result.Lines | ForEach-Object {$_.Text})
   $words=@($result.Lines | ForEach-Object {$_.Words} | ForEach-Object {@{text=$_.Text;x=$_.BoundingRect.X;y=$_.BoundingRect.Y;width=$_.BoundingRect.Width;height=$_.BoundingRect.Height}})
   return @{text=($lines -join "`n");language=$engine.RecognizerLanguage.LanguageTag;words=$words;width=$bitmap.PixelWidth;height=$bitmap.PixelHeight}
  } finally {$bitmap.Dispose()}
 } finally {$stream.Dispose()}
}
$baseline=Read-OcrPass $ImagePath
# Normalize screenshot contrast and small colored list markers before OCR.
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
using System.Collections.Generic;
public static class OcrColoredMarkers {
 public static double[][] Detect(string path,double height) {
  var output=new List<double[]>();
  using(var b=new Bitmap(path)) {
   int width=Math.Max(1,(int)(b.Width*.13)),h=b.Height;
   var mask=new bool[width*h];var visited=new bool[width*h];
   for(int y=0;y<h;y++)for(int x=0;x<width;x++) {var c=b.GetPixel(x,y);int max=Math.Max(c.R,Math.Max(c.G,c.B)),min=Math.Min(c.R,Math.Min(c.G,c.B));mask[y*width+x]=c.A>100&&max-min>50&&min<220;}
   for(int y=0;y<h;y++)for(int x=0;x<width;x++) {
    int start=y*width+x;if(visited[start]||!mask[start])continue;
    var queue=new Queue<int>();queue.Enqueue(start);visited[start]=true;
    int minX=x,maxX=x,minY=y,maxY=y,count=0;
    while(queue.Count>0){int v=queue.Dequeue(),cx=v%width,cy=v/width;count++;minX=Math.Min(minX,cx);maxX=Math.Max(maxX,cx);minY=Math.Min(minY,cy);maxY=Math.Max(maxY,cy);
     int[] dx={-1,1,0,0},dy={0,0,-1,1};for(int i=0;i<4;i++){int nx=cx+dx[i],ny=cy+dy[i];if(nx<0||nx>=width||ny<0||ny>=h)continue;int n=ny*width+nx;if(mask[n]&&!visited[n]){visited[n]=true;queue.Enqueue(n);}}
    }
    double w=maxX-minX+1,hh=maxY-minY+1;
    if(w>=3&&hh>=3&&w<=height*.65&&hh<=height*.65&&w/hh>.65&&w/hh<1.5&&count/(w*hh)>.55)output.Add(new double[]{minX,minY,w,hh});
   }
  }
  return output.ToArray();
 }
}
'@
$markerHeights=@($baseline.words | Where-Object {$_.height -ge 10} | ForEach-Object {$_.height} | Sort-Object)
$markerHeight=$markerHeights[[int]($markerHeights.Count/2)]
$coloredMarkers=@([OcrColoredMarkers]::Detect($ImagePath,$markerHeight) | ForEach-Object {@{text=[string][char]0x2022;x=$_[0];y=$_[1];width=$_[2];height=$_[3]}})
$source=[System.Drawing.Image]::FromFile($ImagePath)
try {
 $scale=[Math]::Min(2.0,4000.0/[Math]::Max($source.Width,$source.Height))
 $normalized=New-Object System.Drawing.Bitmap([int]($source.Width*$scale),[int]($source.Height*$scale))
 $graphics=[System.Drawing.Graphics]::FromImage($normalized)
 $attributes=New-Object System.Drawing.Imaging.ImageAttributes
 try {
  $graphics.Clear([System.Drawing.Color]::White)
  $graphics.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $matrix=New-Object System.Drawing.Imaging.ColorMatrix
  $matrix.Matrix00=0.299;$matrix.Matrix01=0.299;$matrix.Matrix02=0.299
  $matrix.Matrix10=0.587;$matrix.Matrix11=0.587;$matrix.Matrix12=0.587
  $matrix.Matrix20=0.114;$matrix.Matrix21=0.114;$matrix.Matrix22=0.114
  $attributes.SetColorMatrix($matrix)
  $rectangle=New-Object System.Drawing.Rectangle(0,0,$normalized.Width,$normalized.Height)
  $graphics.DrawImage($source,$rectangle,0,0,$source.Width,$source.Height,[System.Drawing.GraphicsUnit]::Pixel,$attributes)
  $ImagePath=$ImagePath+'.normalized.png'
  $normalized.Save($ImagePath,[System.Drawing.Imaging.ImageFormat]::Png)
 } finally {$attributes.Dispose();$graphics.Dispose();$normalized.Dispose()}
} finally {$source.Dispose()}
try {
 $enhanced=Read-OcrPass $ImagePath
 $sx=$baseline.width/$enhanced.width;$sy=$baseline.height/$enhanced.height
 $baseline.supplementalWords=@($enhanced.words | ForEach-Object {@{text=$_.text;x=$_.x*$sx;y=$_.y*$sy;width=$_.width*$sx;height=$_.height*$sy}})
} catch {$baseline.supplementalWords=@()}
$baseline.supplementalWords=@($baseline.supplementalWords)+$coloredMarkers
$baseline | ConvertTo-Json -Depth 6 -Compress
