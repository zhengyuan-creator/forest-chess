package com.family.forestchess;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.view.*;
import android.widget.*;
import java.io.*;
public final class GameActivity extends Activity {
 private WebView game;
 static String assetPath(String file) {
  if ("/".equals(file)) return "/index.html";
  if (file==null || file.contains("..") || !file.matches("/[a-zA-Z0-9_./-]+")) return null;
  return file;
 }
 @Override public void onCreate(Bundle saved) {
  super.onCreate(saved);
  game=new WebView(this);
  FrameLayout root=new FrameLayout(this);
  root.setFitsSystemWindows(true);
  root.addView(game);
  setContentView(root);
  WebSettings w=game.getSettings();
  w.setJavaScriptEnabled(true);
  w.setDomStorageEnabled(true);
  w.setAllowContentAccess(false);
  w.setAllowFileAccess(false);
  w.setCacheMode(WebSettings.LOAD_NO_CACHE);
  game.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    android.net.Uri u=r.getUrl();
    String file=assetPath(u.getPath());
    if("https".equals(u.getScheme())&&"localhost".equals(u.getHost())&&file!=null){
     
     String type=file.endsWith(".js")?"application/javascript":file.endsWith(".css")?"text/css":file.endsWith(".png")?"image/png":"text/html";
     try{return new WebResourceResponse(type,type.equals("image/png")?null:"UTF-8",getAssets().open(file.substring(1)));}catch(IOException ignored){}
    }
    return new WebResourceResponse("text/plain","UTF-8",404,"Not found",null,new ByteArrayInputStream(new byte[0]));
   }
  });
  game.loadUrl("https://localhost/index.html");
 }
 @Override protected void onPause(){game.onPause();super.onPause();}
 @Override protected void onResume(){super.onResume();game.onResume();}
 @Override protected void onDestroy(){game.destroy();super.onDestroy();}
}

