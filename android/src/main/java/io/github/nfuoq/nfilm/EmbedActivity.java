package io.github.nfuoq.nfilm;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.net.URI;
import org.json.JSONObject;

/** Loaded only for episodes for which the provider offers an embedded player. */
public final class EmbedActivity extends Activity {
    private WebView web;
    private boolean failed,recorded,prompted;
    private String url;
    private FrameLayout root;
    private View fullscreen;
    private WebChromeClient.CustomViewCallback exit;

    static boolean allowed(String url){
        try{
            URI u=URI.create(url);
            return "https".equals(u.getScheme())&&u.getPort()==-1&&u.getUserInfo()==null&&u.getHost()!=null&&
                u.getHost().matches("v[0-9]{1,3}\\.streamvsmov\\.com|playembed\\.vip|embed[0-9]{0,2}\\.streamc\\.xyz|player\\.phimapi\\.com");
        }catch(RuntimeException invalid){return false;}
    }
    private void error(String message){
        if(failed||isFinishing()||isDestroyed())return;
        failed=true;
        new AlertDialog.Builder(this).setTitle("Không mở được trình phát")
            .setMessage(message)
            .setNeutralButton("Tìm bản khác",(d,w)->alternate())
            .setPositiveButton("Quay lại",(d,w)->finish()).setOnCancelListener(d->finish()).show();
    }
    private void alternate(){
        setResult(RESULT_OK,new android.content.Intent().putExtra("name",getIntent().getStringExtra("name")));
        finish();
    }
    private void checkPlayback(boolean offerSwitch){
        if(web==null||failed||isFinishing()||isDestroyed())return;
        web.evaluateJavascript("(()=>{const v=document.querySelector('video');return !!v && v.readyState>=2 && !v.error})()",value->{
            if(web==null||failed||isFinishing()||isDestroyed())return;
            if(!"true".equals(value)){
                if(offerSwitch&&!prompted&&hasWindowFocus()){
                    prompted=true;
                    new AlertDialog.Builder(this).setTitle("Chưa thấy video?")
                        .setMessage("Nếu trình phát bị kẹt hoặc cần xác minh, bạn có thể tìm phim này ở nguồn khác.")
                        .setPositiveButton("Tìm bản khác",(d,w)->alternate())
                        .setNegativeButton("Tiếp tục chờ",(d,w)->web.postDelayed(()->checkPlayback(false),10000)).show();
                }
                return;
            }
            if(recorded)return;
            recorded=true;
            JSONObject m=new JSONObject();
            try{
                for(String k:new String[]{"source","slug","name","episode","episodeName","poster_url","server"})
                    m.put(k,getIntent().getStringExtra(k));
                Catalog.remember(getSharedPreferences("nfilm",MODE_PRIVATE),m,0);
            }catch(Exception ignored){}
        });
    }
    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        url=getIntent().getStringExtra("url");
        if(!allowed(url)){finish();return;}
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        root=new FrameLayout(this);
        setContentView(root);
        try{web=new WebView(this);}catch(RuntimeException e){error("TV thiếu Android System WebView.");return;}
        root.addView(web);
        WebSettings settings=web.getSettings();
        settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);
        settings.setSupportMultipleWindows(true);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,String link){return !allowed(link);}
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
                return r.isForMainFrame()&&!allowed(r.getUrl().toString());
            }
            @Override public void onReceivedHttpError(WebView v,WebResourceRequest r,WebResourceResponse response){
                if(r.isForMainFrame())error("Nguồn trả về HTTP "+response.getStatusCode()+".");
            }
            @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e){
                if(r.isForMainFrame())error("Kết nối tới nguồn bị gián đoạn.");
            }
            @Override public void onPageFinished(WebView v,String page){
                if(!failed&&allowed(page)&&!recorded)v.postDelayed(()->checkPlayback(false),3500);
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public void onShowCustomView(View v,CustomViewCallback cb){
                if(fullscreen!=null){cb.onCustomViewHidden();return;}
                exit=cb;fullscreen=v;root.addView(v);web.setVisibility(View.GONE);
            }
            @Override public void onHideCustomView(){
                if(fullscreen==null)return;
                root.removeView(fullscreen);fullscreen=null;
                web.setVisibility(View.VISIBLE);exit.onCustomViewHidden();
            }
        });
        web.loadUrl(url);web.requestFocus();
        web.postDelayed(()->checkPlayback(true),15000);
        Toast.makeText(this,"Trình phát của nguồn · Back để chọn bản khác",Toast.LENGTH_SHORT).show();
    }
    @Override public boolean dispatchKeyEvent(KeyEvent event){
        int key=event.getKeyCode();
        if(web!=null&&fullscreen==null&&!failed&&allowed(web.getUrl())&&
            (key==KeyEvent.KEYCODE_DPAD_CENTER||key==KeyEvent.KEYCODE_ENTER||key==KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE)){
            if(event.getAction()==KeyEvent.ACTION_DOWN&&event.getRepeatCount()==0){
                web.evaluateJavascript("(()=>{const v=document.querySelector('video');if(!v||(!v.currentSrc&&!v.src))return false;if(v.paused)v.play();else v.pause();return true})()",value->{
                    if(!"true".equals(value)&&web!=null){
                        web.dispatchKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN,KeyEvent.KEYCODE_ENTER));
                        web.dispatchKeyEvent(new KeyEvent(KeyEvent.ACTION_UP,KeyEvent.KEYCODE_ENTER));
                    }
                });
            }
            return true;
        }
        return super.dispatchKeyEvent(event);
    }
    @Override protected void onPause(){if(web!=null)web.onPause();super.onPause();}
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
    @Override protected void onDestroy(){
        if(web!=null){web.stopLoading();root.removeAllViews();web.destroy();web=null;}
        super.onDestroy();
    }
}
