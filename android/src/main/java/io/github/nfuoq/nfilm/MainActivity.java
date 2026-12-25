package io.github.nfuoq.nfilm;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.*;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.*;
import android.net.Uri;
import android.os.Bundle;
import android.text.TextUtils;
import android.view.*;
import android.view.inputmethod.EditorInfo;
import android.widget.*;
import org.json.*;
import java.util.*;
import static android.view.ViewGroup.LayoutParams.*;

public final class MainActivity extends Activity {
    static final int ORANGE=0xffff913d, WHITE=0xfff6f6fa, GRAY=0xffa7abb8, DARK=0xff14151b;
    static final String[] TYPES={"phim-chieu-rap","phim-le","phim-bo","hoat-hinh"};
    static final String[] LABELS={"Chiếu rạp","Phim lẻ","Phim bộ","Hoạt hình","Tìm phim","Xem tiếp"};
    final Catalog catalog=new Catalog();
    final ArrayList<JSONObject> movies=new ArrayList<>();
    final TextView[] tabs=new TextView[LABELS.length];
    SharedPreferences prefs;
    GridView grid;
    TextView heading, status, prev, next, retry;
    String query="";
    int tab, page=1, pages=1, ticket;
    AlertDialog details;

    int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    LinearLayout row(boolean vertical){
        LinearLayout l=new LinearLayout(this);
        l.setOrientation(vertical?LinearLayout.VERTICAL:LinearLayout.HORIZONTAL);
        l.setGravity(Gravity.CENTER_VERTICAL);
        return l;
    }
    TextView text(String s,int size,int color,boolean bold){
        TextView t=new TextView(this);
        t.setText(s); t.setTextSize(size); t.setTextColor(color);
        t.setSingleLine(); t.setEllipsize(TextUtils.TruncateAt.END);
        t.setGravity(Gravity.CENTER_VERTICAL);
        if(bold)t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }
    GradientDrawable shape(int bg,int border){
        GradientDrawable d=new GradientDrawable();
        d.setColor(bg); d.setCornerRadius(dp(7));
        d.setStroke(dp(2),border);
        return d;
    }
    TextView button(String title,View.OnClickListener action){
        TextView v=text(title,14,WHITE,true);
        int[][] states={{android.R.attr.state_focused},{android.R.attr.state_pressed},{android.R.attr.state_selected},{}};
        int[] bg={ORANGE,ORANGE,0xff42291d,0xff21232c};
        StateListDrawable d=new StateListDrawable();
        for(int i=0;i<bg.length;i++)d.addState(states[i],shape(bg[i],i==0?0xffffcc91:bg[i]));
        v.setTextColor(new ColorStateList(states,new int[]{DARK,DARK,0xffffab6a,WHITE}));
        v.setBackground(d); v.setGravity(Gravity.CENTER);
        v.setPadding(dp(11),0,dp(11),0);v.setFocusable(true);v.setOnClickListener(action);
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(WRAP_CONTENT,dp(36));
        lp.leftMargin=dp(5);v.setLayoutParams(lp);
        return v;
    }
    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        prefs=getSharedPreferences("nfilm",MODE_PRIVATE);
        if(state!=null){tab=state.getInt("tab");page=state.getInt("page",1);query=state.getString("query","");}
        LinearLayout root=row(true),nav=row(false),bar=row(false);
        root.setPadding(dp(26),dp(15),dp(26),dp(12));
        ImageView logo=new ImageView(this);logo.setImageResource(R.drawable.nfilm);
        nav.addView(logo,dp(37),dp(37));
        nav.addView(text("NFilm",22,WHITE,true),new LinearLayout.LayoutParams(0,dp(42),1));
        for(int i=0;i<tabs.length;i++){
            int n=i;
            tabs[i]=button(LABELS[i],v->{if(n==4)search();else select(n,"");});
            nav.addView(tabs[i]);
        }
        nav.addView(button("Web ↗",v->web("")));
        HorizontalScrollView menu=new HorizontalScrollView(this);
        menu.setHorizontalScrollBarEnabled(false);
        menu.setFillViewport(true);
        menu.addView(nav,WRAP_CONTENT,WRAP_CONTENT);
        root.addView(menu,MATCH_PARENT,WRAP_CONTENT);
        heading=text("",21,WHITE,true);
        heading.setPadding(dp(5),0,0,0);
        root.addView(heading,MATCH_PARENT,dp(46));
        grid=new GridView(this);
        int width=getResources().getConfiguration().screenWidthDp;
        grid.setNumColumns(Math.max(4,Math.min(8,width/155)));
        grid.setHorizontalSpacing(dp(8));grid.setVerticalSpacing(dp(9));
        grid.setSelector(new ColorDrawable(Color.TRANSPARENT));
        grid.setAdapter(adapter);
        grid.setOnItemClickListener((parent,v,i,id)->open(movies.get(i)));
        grid.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){
            public void onNothingSelected(AdapterView<?> parent){}
            public void onItemSelected(AdapterView<?> parent,View v,int i,long id){
                if(i<movies.size())status.setText(movies.get(i).optString("name")+"   ·   Trang "+page+" / "+pages);
            }
        });
        root.addView(grid,new LinearLayout.LayoutParams(MATCH_PARENT,0,1));
        status=text("",14,GRAY,false);
        bar.addView(status,new LinearLayout.LayoutParams(0,dp(40),1));
        retry=button("Thử lại",v->load());
        prev=button("‹ Trang trước",v->changePage(-1));
        next=button("Trang sau ›",v->changePage(1));
        bar.addView(retry);bar.addView(prev);bar.addView(next);
        root.addView(bar,MATCH_PARENT,dp(45));
        setContentView(root);
        tabs[tab].requestFocus();
        load();
    }
    @Override protected void onSaveInstanceState(Bundle state){
        super.onSaveInstanceState(state);
        state.putInt("tab",tab);state.putInt("page",page);state.putString("query",query);
    }
    void web(String path){
        try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(Catalog.WEB+path)));}
        catch(ActivityNotFoundException e){Toast.makeText(this,"TV chưa có trình duyệt",Toast.LENGTH_SHORT).show();}
    }
    void select(int index,String value){tab=index;query=value;page=1;load();}
    void changePage(int step){
        if(page+step>=1&&page+step<=pages){page+=step;load();}
    }
    @Override public boolean onKeyDown(int key,KeyEvent event){
        if(key==KeyEvent.KEYCODE_CHANNEL_UP||key==KeyEvent.KEYCODE_PAGE_UP){changePage(-1);return true;}
        if(key==KeyEvent.KEYCODE_CHANNEL_DOWN||key==KeyEvent.KEYCODE_PAGE_DOWN){changePage(1);return true;}
        if(key==KeyEvent.KEYCODE_SEARCH){search();return true;}
        return super.onKeyDown(key,event);
    }
    void search(){
        EditText input=new EditText(this);
        input.setSingleLine();input.setHint("Nhập tên phim");input.setText(query);input.selectAll();
        input.setImeOptions(EditorInfo.IME_ACTION_SEARCH);
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle("Tìm phim").setView(input)
            .setPositiveButton("Tìm",(d,w)->{
                String value=input.getText().toString().trim();
                if(!value.isEmpty())select(4,value.substring(0,Math.min(120,value.length())));
            }).setNegativeButton("Hủy",null).create();
        input.setOnEditorActionListener((v,action,e)->{
            if(action!=EditorInfo.IME_ACTION_SEARCH&&action!=EditorInfo.IME_ACTION_DONE)return false;
            dialog.getButton(AlertDialog.BUTTON_POSITIVE).performClick();return true;
        });
        dialog.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE);
        dialog.show();input.requestFocus();
    }
    void load(){
        int token=++ticket;
        pages=page;
        for(int i=0;i<tabs.length;i++)tabs[i].setSelected(i==tab);
        heading.setText(tab==4?"Kết quả cho “"+query+"”":tab==0?"Phim chiếu rạp":LABELS[tab]);
        retry.setVisibility(View.GONE);next.setVisibility(View.GONE);prev.setVisibility(View.GONE);
        status.setText("Đang tải phim…");
        movies.clear();adapter.notifyDataSetChanged();
        if(tab==5){display(Catalog.history(prefs),"",1);return;}
        String path=Catalog.listPath(tab<4?TYPES[tab]:"",query,page);
        catalog.requests.execute(()->{
            try{
                JSONObject data=Catalog.get(path).getJSONObject("data");
                JSONArray items=data.getJSONArray("items");
                String cdn=data.optString("APP_DOMAIN_CDN_IMAGE","https://phimimg.com");
                int total=data.getJSONObject("params").getJSONObject("pagination").optInt("totalPages",1);
                runOnUiThread(()->{if(token==ticket)display(items,cdn,total);});
            }catch(Exception e){runOnUiThread(()->{
                if(token!=ticket)return;
                status.setText("Không tải được KKPhim. Kiểm tra kết nối hoặc mở Web.");
                retry.setVisibility(View.VISIBLE);retry.requestFocus();
            });}
        });
    }
    void display(JSONArray items,String cdn,int total){
        pages=total;
        for(int i=0;i<items.length();i++){
            JSONObject m=items.optJSONObject(i);
            if(m==null||!m.optString("slug").matches("[a-zA-Z0-9_-]+"))continue;
            try{
                String poster=m.optString("poster_url","");
                if(!poster.isEmpty()&&!poster.startsWith("https://"))m.put("poster_url",cdn+"/"+poster);
                movies.add(m);
            }catch(JSONException ignored){}
        }
        adapter.notifyDataSetChanged();
        prev.setVisibility(page>1?View.VISIBLE:View.GONE);
        next.setVisibility(page<pages?View.VISIBLE:View.GONE);
        if(movies.isEmpty()){
            status.setText(tab==5?"Chưa có phim đã xem trên TV.":"Không có phim phù hợp.");
            tabs[tab].requestFocus();return;
        }
        status.setText((tab==5?"Lịch sử trên TV":"KKPhim   ·   Trang "+page+" / "+pages)+"    ·    OK chọn phim");
        grid.requestFocus();grid.setSelection(0);
    }
    final BaseAdapter adapter=new BaseAdapter(){
        public int getCount(){return movies.size();}
        public JSONObject getItem(int i){return movies.get(i);}
        public long getItemId(int i){return i;}
        public View getView(int i,View reused,ViewGroup parent){
            LinearLayout tile=(LinearLayout)reused;
            if(tile==null){
                tile=row(true);tile.setPadding(dp(5),dp(5),dp(5),dp(6));
                StateListDrawable bg=new StateListDrawable();
                bg.addState(new int[]{android.R.attr.state_selected},shape(0xff3c291f,ORANGE));
                bg.addState(new int[]{android.R.attr.state_pressed},shape(0xff3c291f,ORANGE));
                bg.addState(new int[]{},shape(0xff1b1d24,0xff1b1d24));
                tile.setBackground(bg);
                ImageView img=new ImageView(MainActivity.this);img.setScaleType(ImageView.ScaleType.CENTER_CROP);
                int rows=grid.getHeight()>=dp(350)?2:1;
                int height=(grid.getHeight()-dp(9)*(rows-1))/rows-dp(55);
                tile.addView(img,MATCH_PARENT,Math.max(dp(100),Math.min(dp(200),height)));
                tile.addView(text("",14,WHITE,true),MATCH_PARENT,dp(26));
                tile.addView(text("",12,GRAY,false),MATCH_PARENT,dp(17));
            }
            JSONObject m=getItem(i);
            catalog.poster((ImageView)tile.getChildAt(0),m.optString("poster_url"));
            ((TextView)tile.getChildAt(1)).setText(m.optString("name"));
            ((TextView)tile.getChildAt(2)).setText(tab==5?m.optString("episodeName"):
                m.optString("year")+"  ·  "+m.optString("quality")+"  "+m.optString("lang"));
            return tile;
        }
    };
    void open(JSONObject m){
        String slug=m.optString("slug");
        int token=++ticket;
        status.setText("Đang lấy tập phim…");
        catalog.requests.execute(()->{
            try{
                JSONObject data=Catalog.get("phim/"+slug);
                JSONArray episodes=data.getJSONArray("episodes");
                runOnUiThread(()->{
                    if(token!=ticket)return;
                    status.setText("KKPhim    ·    Trang "+page+" / "+pages+"    ·    OK chọn phim");
                    chooseEpisode(m,episodes);
                });
            }catch(Exception e){runOnUiThread(()->{
                if(token==ticket)status.setText("Không lấy được tập. Bấm OK để thử lại.");
            });}
        });
    }
    void chooseEpisode(JSONObject m,JSONArray episodes){
        String slug=m.optString("slug");
        JSONObject last=Catalog.previous(prefs,slug);
        List<String> servers=new ArrayList<>();
        List<List<JSONObject>> tracks=new ArrayList<>();
        for(int i=0;i<episodes.length();i++){
            JSONObject s=episodes.optJSONObject(i);
            JSONArray list=s==null?null:s.optJSONArray("server_data");
            if(list==null)continue;
            List<JSONObject> playable=new ArrayList<>();
            for(int j=0;j<list.length();j++){
                JSONObject e=list.optJSONObject(j);
                if(e!=null&&e.optString("link_m3u8").startsWith("https://"))playable.add(e);
            }
            if(playable.isEmpty())continue;
            servers.add(s.optString("server_name","Máy chủ "+(i+1)).trim());tracks.add(playable);
        }
        AlertDialog.Builder builder=new AlertDialog.Builder(this).setTitle(m.optString("name"))
            .setNegativeButton("Đóng",null).setNeutralButton("Mở trên web",(d,w)->web("#film/"+slug));
        if(tracks.isEmpty()){
            builder.setMessage("Chưa có luồng phát trực tiếp. Bạn có thể thử nguồn khác trên web.").show();return;
        }
        LinearLayout body=row(true);
        body.setPadding(dp(20),dp(8),dp(20),0);
        LinearLayout options=row(false);
        Spinner server=new Spinner(this),quality=new Spinner(this);
        server.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,servers));
        server.setSelection(Math.max(0,servers.indexOf(last.optString("server"))));
        quality.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,
            new String[]{"Nhẹ · 720p","Tiết kiệm · 480p","Tự động"}));
        quality.setSelection(prefs.getInt("quality",0));
        options.addView(server,new LinearLayout.LayoutParams(0,dp(46),1));
        options.addView(quality,new LinearLayout.LayoutParams(0,dp(46),1));
        body.addView(options,MATCH_PARENT,WRAP_CONTENT);
        ListView list=new ListView(this);
        list.setSelector(shape(0xffa34813,ORANGE));
        list.setFocusableInTouchMode(true);
        int maxRows=1;
        for(List<JSONObject> episodesForServer:tracks)maxRows=Math.max(maxRows,episodesForServer.size());
        body.addView(list,MATCH_PARENT,dp(Math.min(50*maxRows,getResources().getConfiguration().screenHeightDp/3)));
        server.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){
            public void onNothingSelected(AdapterView<?> parent){}
            public void onItemSelected(AdapterView<?> parent,View v,int index,long id){
                List<String> labels=new ArrayList<>();
                int selected=0;
                for(JSONObject ep:tracks.get(index)){
                    String name=ep.optString("name","Phát phim");
                    if(name.equalsIgnoreCase("full"))name="Xem ngay";
                    if(ep.optString("slug").equals(last.optString("episode","-"))){
                        selected=labels.size();
                        long pos=last.optLong("position");
                        if(pos>0)name+="   ·   Xem tiếp từ "+String.format(Locale.ROOT,"%d:%02d",pos/60000,(pos/1000)%60);
                    }
                    labels.add(name);
                }
                list.setAdapter(new ArrayAdapter<>(MainActivity.this,android.R.layout.simple_list_item_1,labels));
                list.setSelection(selected);
                list.requestFocus();
            }
        });
        list.setOnItemClickListener((parent,v,index,id)->{
            int which=server.getSelectedItemPosition();
            JSONObject ep=tracks.get(which).get(index);
            prefs.edit().putInt("quality",quality.getSelectedItemPosition()).apply();
            Intent play=new Intent(this,PlayerActivity.class);
            play.putExtra("url",ep.optString("link_m3u8"));
            play.putExtra("slug",slug);play.putExtra("name",m.optString("name"));
            play.putExtra("poster_url",m.optString("poster_url"));
            play.putExtra("episode",ep.optString("slug"));play.putExtra("episodeName",ep.optString("name"));
            play.putExtra("server",servers.get(which));
            startActivity(play);
        });
        details=builder.setView(body).show();
    }
    @Override protected void onDestroy(){
        ticket++;
        if(details!=null)details.dismiss();
        catalog.close();
        super.onDestroy();
    }
}
