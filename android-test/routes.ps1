New-Item -ItemType Directory -Force "$PSScriptRoot/../.tools" | Out-Null
$src=Get-Content "$PSScriptRoot/GameActivity.java" -Raw
$method=[regex]::Match($src,'(?s)static String assetPath.*?\n }').Value
if(!$method){throw 'missing assetPath'}
@"
class RouteTest {
$method
public static void main(String[] args){
for(String s:new String[]{"/","/index.html","/assets/index-a_B.js","/forest.png"}){
 if(!(s.equals("/")?"/index.html":s).equals(assetPath(s)))throw new AssertionError(s);
}
if(assetPath("/../foo")!=null||assetPath(null)!=null)throw new AssertionError();
System.out.println("Java routes passed");
}
}
"@|Set-Content "$PSScriptRoot/../.tools/RouteTest.java"
& "$env:JAVA_HOME/bin/java.exe" "$PSScriptRoot/../.tools/RouteTest.java"
if($LASTEXITCODE){throw 'routes failed'}

