package io.github.nfuoq.nfilm;

import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.util.LruCache;
import android.widget.ImageView;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

final class Catalog {
    static final String API = "https://phimapi.com/";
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

    static JSONObject get(String path) throws Exception {
        return new JSONObject(new String(read(API + path), StandardCharsets.UTF_8));
    }

    static String listPath(String type, String query, int page) {
        String path = query.isEmpty() ? "danh-sach/" + type + "?" : "tim-kiem?keyword=" + Uri.encode(query) + "&";
        return "v1/api/" + path + "page=" + page;
    }

    void poster(ImageView view, String url) {
        view.setTag(url);
        Bitmap image = cache.get(url);
        view.setImageBitmap(image);
        if (image != null || !url.startsWith("https://")) return;
        images.execute(() -> {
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
                view.post(() -> { if (url.equals(view.getTag())) view.setImageBitmap(decoded); });
            } catch (IOException ignored) { /* A missing poster must not block playback. */ }
        });
    }

    static JSONArray history(SharedPreferences prefs) {
        try { return new JSONArray(prefs.getString("recent", "[]")); }
        catch (Exception e) { return new JSONArray(); }
    }

    static JSONObject previous(SharedPreferences prefs, String slug) {
        JSONArray list = history(prefs);
        for (int i=0; i<list.length(); i++) {
            JSONObject m = list.optJSONObject(i);
            if (m != null && slug.equals(m.optString("slug"))) return m;
        }
        return new JSONObject();
    }

    static void remember(SharedPreferences prefs, JSONObject movie, long position) {
        try {
            JSONArray recent = history(prefs);
            JSONArray next = new JSONArray().put(movie.put("position", position));
            for (int i=0; i<recent.length() && next.length()<24; i++) {
                JSONObject m = recent.getJSONObject(i);
                if (!movie.getString("slug").equals(m.optString("slug"))) next.put(m);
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
