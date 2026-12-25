package io.github.nfuoq.nfilm;

import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.util.LruCache;
import android.widget.ImageView;
import org.json.JSONArray;
import org.json.JSONObject;
import org.json.JSONException;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.*;
import java.text.Collator;
import java.util.concurrent.Future;

final class Catalog {
    static final String[] IDS={"kk","vs","vod","nc"};
    static final String[] NAMES={"KKPhim","VSMov","VodPhim","Nguồn C"};
    private static final String[] API={"https://phimapi.com/","https://vsmov.com/api/",
        "https://api.xink.pro/api/content/","https://phim.nguonc.com/api/"};
    static String label(String id){return NAMES[Arrays.asList(IDS).indexOf(id)];}
    static String source(JSONObject m){return m.optString("source","kk");}
    static String key(JSONObject m){return source(m)+":"+m.optString("slug");}
    static String webPath(String id){return id.equals("kk")?"":"?source="+id;}
    static final String WEB = "https://nfuoq.github.io/NFilm/";
    final ExecutorService requests = Executors.newFixedThreadPool(2);
    private final ExecutorService images = Executors.newFixedThreadPool(2);
    private final LruCache<String, Bitmap> cache = new LruCache<String, Bitmap>(6 * 1024 * 1024) {
        @Override protected int sizeOf(String key, Bitmap image) { return image.getByteCount(); }
    };

    private static byte[] read(String url) throws IOException {
        if (!url.startsWith("https://")) throw new IOException();
        HttpURLConnection c = (HttpURLConnection)new URL(url).openConnection();
        c.setConnectTimeout(7500);
        c.setReadTimeout(10000);
        try (InputStream in = c.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] block = new byte[16384];
            int n;
            while ((n = in.read(block)) != -1) {
                if (out.size() + n > 4 * 1024 * 1024) throw new IOException();
                out.write(block, 0, n);
            }
            return out.toByteArray();
        } finally { c.disconnect(); }
    }

    private static JSONObject get(String id,String path) throws Exception {
        int index=Arrays.asList(IDS).indexOf(id);
        JSONObject json=new JSONObject(new String(read(API[index]+path),StandardCharsets.UTF_8));
        return json.optJSONObject("data")==null?json:json.getJSONObject("data");
    }

    static final class Page {
        final ArrayList<JSONObject> items=new ArrayList<>();
        int pages=1;
    }
    static Page list(String id,String path) throws Exception {
        JSONObject data=get(id,path);
        JSONObject meta=data.optJSONObject("params");
        if(meta==null)meta=data;
        JSONObject paging=meta.optJSONObject("pagination");
        Page result=new Page();
        if(paging!=null)result.pages=Math.max(1,paging.optInt("totalPages",1));
        else if(data.has("paginate"))result.pages=Math.max(1,data.getJSONObject("paginate").optInt("total_page",1));
        String cdn=data.optString("APP_DOMAIN_CDN_IMAGE","https://phimimg.com");
        JSONArray items=data.getJSONArray("items");
        for(int i=0;i<items.length();i++){
            JSONObject m=items.optJSONObject(i);
            if(m==null||!m.optString("slug").matches("[a-zA-Z0-9_-]+"))continue;
            String img=m.optString(id.equals("vs")||id.equals("nc")?"thumb_url":"poster_url","");
            if(img.isEmpty())img=m.optString("poster_url","");
            if(id.equals("kk")&&!img.startsWith("https://")&&!img.isEmpty())img=cdn+"/"+img;
            JSONObject t=m.optJSONObject("tmdb");
            result.items.add(new JSONObject().put("source",id).put("name",m.optString("name"))
                .put("slug",m.optString("slug")).put("poster_url",img).put("year",m.optInt("year"))
                .put("quality",m.optString("quality","")).put("lang",m.optString("lang",m.optString("language","")))
                .put("votes",t==null?0:t.optInt("vote_count")));
        }
        return result;
    }
    static JSONArray episodes(JSONObject movie) throws Exception {
        String id=source(movie);
        boolean nc=id.equals("nc");
        JSONObject json=get(id,(nc?"film/":"phim/")+movie.getString("slug"));
        JSONArray servers=(nc?json.getJSONObject("movie"):json).getJSONArray("episodes");
        for(int i=0;i<servers.length();i++){
            JSONObject server=servers.getJSONObject(i);
            JSONArray items=server.getJSONArray(nc?"items":"server_data");
            server.put("server_data",items);
            for(int j=0;j<items.length();j++){
                JSONObject e=items.getJSONObject(j);
                String hls=e.optString(nc?"m3u8":"link_m3u8","");
                String mp4=e.optString("link_mp4","");
                String embed=e.optString(nc?"embed":"link_embed","");
                String url=hls.startsWith("https://")?hls:mp4.startsWith("https://")?mp4:embed;
                if(!url.startsWith("https://"))continue;
                String path=Uri.parse(url).getPath();
                String mode=url.equals(hls)||path!=null&&path.endsWith(".m3u8")?"hls":
                    url.equals(mp4)||path!=null&&path.endsWith(".mp4")?"mp4":"embed";
                if(mode.equals("embed")&&!EmbedActivity.allowed(url))continue;
                e.put("url",url).put("mode",mode);
                if(e.optString("slug").isEmpty())e.put("slug",e.optString("name","ep-"+j));
            }
        }
        return servers;
    }
    static void sort(List<JSONObject> movies,int order,SharedPreferences prefs){
        if(order==0)return;
        Collator vi=Collator.getInstance(new Locale("vi"));
        JSONObject views=views(prefs);
        Collections.sort(movies,(a,b)->{
            if(order==1)return Integer.compare(b.optInt("votes"),a.optInt("votes"));
            if(order==2||order==3){
                int y=a.optInt("year"),z=b.optInt("year");
                return order==3&&y*z!=0?Integer.compare(y,z):Integer.compare(z,y);
            }
            if(order==6)return Integer.compare(count(views,key(b)),count(views,key(a)));
            return vi.compare(a.optString("name"),b.optString("name"))*(order==4?1:-1);
        });
    }
    private static JSONObject views(SharedPreferences prefs){
        try{return new JSONObject(prefs.getString("views","{}"));}catch(JSONException e){return new JSONObject();}
    }
    private static final long WEEK=7L*86400000;
    private static int count(JSONObject views,String key){
        JSONArray times=views.optJSONArray(key);
        int n=0;
        if(times!=null)for(int i=0;i<times.length();i++)if(times.optLong(i)>System.currentTimeMillis()-WEEK)n++;
        return n;
    }
    static void opened(SharedPreferences prefs,String key){
        try{
            JSONObject old=views(prefs),recent=new JSONObject();
            long now=System.currentTimeMillis();
            for(Iterator<String> it=old.keys();it.hasNext();){
                String id=it.next();
                JSONArray times=old.getJSONArray(id),keep=new JSONArray();
                for(int i=0;i<times.length();i++)if(times.optLong(i)>now-WEEK)keep.put(times.optLong(i));
                if(keep.length()>0)recent.put(id,keep);
            }
            if(!recent.has(key))recent.put(key,new JSONArray());
            recent.getJSONArray(key).put(now);
            prefs.edit().putString("views",recent.toString()).apply();
        }catch(JSONException ignored){}
    }

    private static class Photo { Future<?> task; }
    void poster(ImageView view, String url) {
        if(view.getTag() instanceof Photo)((Photo)view.getTag()).task.cancel(false);
        view.setTag(null);
        Bitmap image = cache.get(url);
        view.setImageBitmap(image);
        if (image != null || !url.startsWith("https://")) return;
        Photo photo=new Photo();
        view.setTag(photo);
        photo.task=images.submit(() -> {
            try {
                byte[] bytes = read(url);
                BitmapFactory.Options opt = new BitmapFactory.Options();
                opt.inJustDecodeBounds = true;
                BitmapFactory.decodeByteArray(bytes, 0, bytes.length, opt);
                if (opt.outWidth <= 0 || opt.outHeight <= 0) return;
                opt.inSampleSize = 1;
                while (Math.max(opt.outWidth, opt.outHeight) / opt.inSampleSize > 480) opt.inSampleSize *= 2;
                opt.inJustDecodeBounds = false;
                opt.inPreferredConfig = Bitmap.Config.RGB_565;
                Bitmap decoded = BitmapFactory.decodeByteArray(bytes, 0, bytes.length, opt);
                if (decoded == null || images.isShutdown()) return;
                cache.put(url, decoded);
                view.post(() -> { if (photo==view.getTag()) view.setImageBitmap(decoded); });
            } catch (IOException ignored) { /* A missing poster must not block playback. */ }
        });
    }

    static JSONArray history(SharedPreferences prefs) {
        try { return new JSONArray(prefs.getString("recent", "[]")); }
        catch (Exception e) { return new JSONArray(); }
    }

    static JSONObject previous(SharedPreferences prefs, JSONObject movie) {
        JSONArray list = history(prefs);
        for (int i=0; i<list.length(); i++) {
            JSONObject m = list.optJSONObject(i);
            if (m != null && key(movie).equals(key(m))) return m;
        }
        return new JSONObject();
    }

    static void remember(SharedPreferences prefs, JSONObject movie, long position) {
        try {
            JSONArray recent = history(prefs);
            JSONArray next = new JSONArray().put(movie.put("position", position));
            for (int i=0; i<recent.length() && next.length()<24; i++) {
                JSONObject m = recent.getJSONObject(i);
                if (!key(movie).equals(key(m))) next.put(m);
            }
            prefs.edit().putString("recent", next.toString()).apply();
        } catch (Exception ignored) {}
    }

    void close() {
        requests.shutdownNow();
        images.shutdownNow();
        cache.evictAll();
    }
}
