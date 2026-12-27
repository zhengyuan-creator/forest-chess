$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/.."
$java="$env:JAVA_HOME/bin"
$bt="$PWD/.tools/b35/android-15"
$jar="$PWD/.tools/android-35/android.jar"
if($env:ANDROID_HOME){
 $bt="$env:ANDROID_HOME/build-tools/35.0.0"
 $jar="$env:ANDROID_HOME/platforms/android-35/android.jar"
}
$w="$PWD/.tools/out-v2"
$apk="$PWD/release/ForestChess-2.0.0-test.apk"
New-Item -Force -ItemType Directory $w,"$w/classes",release | Out-Null
function Invoke-BuildStep($tool){ & $tool @args; if($LASTEXITCODE){throw "$tool failed"} }
Invoke-BuildStep "$bt/aapt2.exe" compile --dir android-test/res -o "$w/res.zip"
Invoke-BuildStep "$bt/aapt2.exe" link -I $jar --manifest android-test/AndroidManifest.xml -o "$w/base.apk" "$w/res.zip"
Invoke-BuildStep "$java/javac.exe" --release 11 -encoding UTF-8 -classpath $jar -d "$w/classes" android-test/GameActivity.java
Invoke-BuildStep "$java/jar.exe" cf "$w/game.jar" -C "$w/classes" .
Invoke-BuildStep "$java/java.exe" -cp "$bt/lib/d8.jar" com.android.tools.r8.D8 --min-api 28 --lib $jar --output $w "$w/game.jar"
$stage=Join-Path $w ([guid]::NewGuid().ToString())
New-Item -ItemType Directory $stage | Out-Null
Copy-Item dist "$stage/assets" -Recurse
Invoke-BuildStep "$java/jar.exe" uf "$w/base.apk" -C $w classes.dex -C $stage assets
Invoke-BuildStep "$bt/zipalign.exe" -f 4 "$w/base.apk" "$w/aligned.apk"
$key="$PWD/.tools/test.jks"
if(!(Test-Path $key)){Invoke-BuildStep "$java/keytool.exe" -genkeypair -keystore $key -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 3650 -dname 'CN=ForestChess Test,O=Android,C=CN'}
Invoke-BuildStep "$java/java.exe" -jar "$bt/lib/apksigner.jar" sign --ks $key --ks-pass pass:android --out $apk "$w/aligned.apk"
Invoke-BuildStep "$java/java.exe" -jar "$bt/lib/apksigner.jar" verify --verbose $apk
Invoke-BuildStep "$bt/zipalign.exe" -c 4 $apk
& "$bt/aapt.exe" dump badging $apk | Select-Object -First 10
Get-FileHash $apk
