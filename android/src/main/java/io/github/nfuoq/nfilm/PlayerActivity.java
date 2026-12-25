package io.github.nfuoq.nfilm;

import android.app.*;
import android.content.*;
import android.os.*;
import android.view.*;
import android.widget.*;
import androidx.media3.common.*;
import androidx.media3.exoplayer.*;
import androidx.media3.ui.PlayerView;
import org.json.JSONObject;

@androidx.annotation.OptIn(markerClass = androidx.media3.common.util.UnstableApi.class)
public final class PlayerActivity extends Activity {
    private ExoPlayer player;
    private PlayerView view;
    private SharedPreferences prefs;
    private final JSONObject movie=new JSONObject();
    private final Handler clock=new Handler(Looper.getMainLooper());
    private boolean ready;
    private final Runnable checkpoint=new Runnable(){
        @Override public void run(){
            save();
            clock.postDelayed(this,30000);
        }
    };

    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        prefs=getSharedPreferences("nfilm",MODE_PRIVATE);
        try{
            for(String key:new String[]{"name","slug","poster_url","episode","episodeName","server","source"})
                movie.put(key,getIntent().getStringExtra(key));
        }catch(Exception e){finish();return;}
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN|
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        view=new PlayerView(this);
        view.setShowBuffering(PlayerView.SHOW_BUFFERING_ALWAYS);
        view.setControllerShowTimeoutMs(3200);
        setContentView(view);
        view.requestFocus();
    }
    @Override protected void onStart(){
        super.onStart();
        ready=false;
        DefaultLoadControl buffer=new DefaultLoadControl.Builder()
            .setBufferDurationsMs(8000,20000,1500,3000)
            .setTargetBufferBytes(18*1024*1024).build();
        player=new ExoPlayer.Builder(this).setLoadControl(buffer)
            .setSeekBackIncrementMs(10000).setSeekForwardIncrementMs(10000).build();
        int quality=prefs.getInt("quality",0);
        if(quality!=2)player.setTrackSelectionParameters(player.getTrackSelectionParameters().buildUpon()
            .setMaxVideoSize(quality==0?1280:854,quality==0?720:480).build());
        player.setAudioAttributes(AudioAttributes.DEFAULT,true);
        view.setPlayer(player);
        player.addListener(new Player.Listener(){
            @Override public void onPlaybackStateChanged(int state){
                if(state==Player.STATE_READY&&!ready){ready=true;save();}
                if(state==Player.STATE_ENDED){save();finish();}
            }
            @Override public void onPlayerError(PlaybackException error){
                if(isFinishing())return;
                new AlertDialog.Builder(PlayerActivity.this).setTitle("Chưa phát được video")
                    .setMessage("Kiểm tra kết nối hoặc chọn máy chủ khác ở danh sách tập.")
                    .setPositiveButton("Thử lại",(d,w)->{player.prepare();player.play();})
                    .setNeutralButton("Tìm bản khác",(d,w)->{
                        setResult(RESULT_OK,new Intent().putExtra("name",getIntent().getStringExtra("name")));finish();
                    })
                    .setNegativeButton("Chọn lại",(d,w)->finish()).setOnCancelListener(d->finish()).show();
            }
        });
        JSONObject previous=Catalog.previous(prefs,movie);
        long position=movie.optString("episode").equals(previous.optString("episode"))?previous.optLong("position"):0;
        MediaItem item=new MediaItem.Builder().setUri(getIntent().getStringExtra("url"))
            .setMimeType("mp4".equals(getIntent().getStringExtra("mode"))?MimeTypes.VIDEO_MP4:MimeTypes.APPLICATION_M3U8).build();
        player.setMediaItem(item,position);
        player.prepare();
        player.play();
        clock.postDelayed(checkpoint,30000);
    }
    @Override public boolean dispatchKeyEvent(KeyEvent event){
        if(player==null||!hasWindowFocus())return super.dispatchKeyEvent(event);
        int key=event.getKeyCode();
        if(key==KeyEvent.KEYCODE_DPAD_CENTER||key==KeyEvent.KEYCODE_ENTER||key==KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE){
            if(event.getAction()==KeyEvent.ACTION_DOWN&&event.getRepeatCount()==0){
                if(player.getPlayWhenReady())player.pause();else player.play();
                view.showController();
            }
            return true;
        }
        if(key==KeyEvent.KEYCODE_DPAD_LEFT||key==KeyEvent.KEYCODE_DPAD_RIGHT){
            if(event.getAction()==KeyEvent.ACTION_DOWN){
                if(key==KeyEvent.KEYCODE_DPAD_LEFT)player.seekBack();else player.seekForward();
                view.showController();
            }
            return true;
        }
        return super.dispatchKeyEvent(event);
    }
    private void save(){
        if(!ready||player==null)return;
        long pos=player.getCurrentPosition(), duration=player.getDuration();
        Catalog.remember(prefs,movie,duration>0&&duration-pos<15000?0:pos);
    }
    @Override protected void onStop(){
        clock.removeCallbacks(checkpoint);
        save();
        view.setPlayer(null);
        player.release();
        player=null;
        super.onStop();
    }
}
