package com.market12.sim;
import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.graphics.Insets;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.util.Map;
import java.util.Collections;
import java.util.HashSet;
import java.util.Arrays;
import java.util.Set;
public final class MainActivity extends Activity {
 private WebView web;
 private static final String HOST="appassets.androidplatform.net";
 private static final String HOME="https://"+HOST+"/index.html";
 private static final Set<String> FILES=Collections.unmodifiableSet(new HashSet<>(Arrays.asList("/index.html","/engine.js","/play.js","/style.css")));
 private static boolean allowed(Uri x){return "https".equals(x.getScheme())&&HOST.equals(x.getHost())&&FILES.contains(x.getPath());}
 @Override public void onCreate(Bundle b){
  super.onCreate(b);
  FrameLayout frame=new FrameLayout(this);
  frame.setBackgroundColor(Color.rgb(16,25,29));
  web=new WebView(this);web.setBackgroundColor(Color.rgb(16,25,29));
  frame.addView(web,new FrameLayout.LayoutParams(-1,-1));setContentView(frame);
  if(android.os.Build.VERSION.SDK_INT>=30)frame.setOnApplyWindowInsetsListener((v,i)->{
   Insets a=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
   frame.setPadding(a.left,a.top,a.right,a.bottom);return WindowInsets.CONSUMED;
  });
  web.getSettings().setJavaScriptEnabled(true);
  web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setAllowFileAccess(false);
  web.getSettings().setAllowContentAccess(false);
  web.setWebChromeClient(new android.webkit.WebChromeClient());
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest q){return !allowed(q.getUrl());}
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest q){
    Uri u=q.getUrl();if(!allowed(u))return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
    String p=u.getPath().substring(1), mime=p.endsWith(".js")?"application/javascript":p.endsWith(".css")?"text/css":"text/html";
    try{return new WebResourceResponse(mime,"UTF-8",200,"OK",Collections.singletonMap("Content-Security-Policy","default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'"),getAssets().open(p));}
    catch(java.io.IOException ex){return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));}
   }
  });
  if(b==null||web.restoreState(b)==null)web.loadUrl(HOME);
 }
 @Override public void onSaveInstanceState(Bundle b){web.saveState(b);super.onSaveInstanceState(b);}
 @Override public void onBackPressed(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
}
