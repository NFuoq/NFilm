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
    Filters filters;
    TextView sourceButton,filterButton;
    boolean allSources;
    int pending,success;
    int tab, page=1, pages=1, ticket,detailTicket;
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
        String source=prefs.getString("source","kk");
        filters=new Filters(source,source.equals("kk")||source.equals("vod")?Filters.CINEMA:Filters.ALL);
        tab=filters.type().equals(Filters.CINEMA)?0:-1;
        if(state!=null){tab=state.getInt("tab");page=state.getInt("page",1);query=state.getString("query","");}
        if(state!=null&&state.getBundle("filters")!=null){
            filters=new Filters(state.getBundle("filters"));allSources=state.getBoolean("all");
        }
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
        sourceButton=button("",v->sources());
        filterButton=button("Lọc phim",v->filters.show(this));
        nav.addView(filterButton);
        nav.addView(sourceButton);
        nav.addView(button("Web ↗",v->web(Catalog.webPath(filters.id))));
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
        (tab<0?filterButton:tabs[tab]).requestFocus();
        load();
    }
    @Override protected void onSaveInstanceState(Bundle state){
        super.onSaveInstanceState(state);
        state.putInt("tab",tab);state.putInt("page",page);state.putString("query",query);
        state.putBundle("filters",filters.state);state.putBoolean("all",allSources);
    }
    void web(String path){
        try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(Catalog.WEB+path)));}
        catch(ActivityNotFoundException e){Toast.makeText(this,"TV chưa có trình duyệt",Toast.LENGTH_SHORT).show();}
    }
    void sources(){
        new AlertDialog.Builder(this).setTitle("Nguồn phim")
            .setSingleChoiceItems(Catalog.NAMES,Arrays.asList(Catalog.IDS).indexOf(filters.id),(d,index)->{
                d.dismiss();
                String id=Catalog.IDS[index];
                if(id.equals(filters.id)&&!allSources)return;
                prefs.edit().putString("source",id).apply();
                String type=tab>=0&&tab<4?TYPES[tab]:Filters.ALL;
                if(type.equals(Filters.CINEMA)&&!id.equals("kk")&&!id.equals("vod"))type=Filters.ALL;
                filters=new Filters(id,type);
                if(tab==4)select(4,query);else apply(filters);
            }).show();
    }
    void apply(Filters f){
        filters=f;query="";page=1;allSources=false;
        tab=Arrays.asList(TYPES).indexOf(f.type());
        if(f.order()!=0||f.state.size()>2)tab=-1;
        load();
    }
    void select(int index,String value){
        if(index<4){
            String id=filters.id;
            if(index==0&&!id.equals("kk")&&!id.equals("vod")){
                id="kk";
                Toast.makeText(this,"Chiếu rạp dùng KKPhim",Toast.LENGTH_SHORT).show();
            }
            apply(new Filters(id,TYPES[index]));return;
        }
        tab=index;query=value;allSources=false;page=1;load();
    }
    void changePage(int step){
        if(page+step>=1&&page+step<=pages){page+=step;load();}
    }
    @Override public boolean onKeyDown(int key,KeyEvent event){
        if(key==KeyEvent.KEYCODE_CHANNEL_UP||key==KeyEvent.KEYCODE_PAGE_UP){changePage(-1);return true;}
        if(key==KeyEvent.KEYCODE_CHANNEL_DOWN||key==KeyEvent.KEYCODE_PAGE_DOWN){changePage(1);return true;}
        if(key==KeyEvent.KEYCODE_SEARCH){search();return true;}
        return super.onKeyDown(key,event);
    }
    void findAll(String value){
        if(value.isEmpty())return;
        query=value.substring(0,Math.min(120,value.length()));
        tab=4;allSources=true;page=1;load();
    }
    void search(){
        EditText input=new EditText(this);
        input.setSingleLine();input.setHint("Nhập tên phim");input.setText(query);input.selectAll();
        input.setImeOptions(EditorInfo.IME_ACTION_SEARCH|EditorInfo.IME_FLAG_NO_EXTRACT_UI);
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle("Tìm phim").setView(input)
            .setPositiveButton("Tìm",(d,w)->{
                String value=input.getText().toString().trim();
                if(!value.isEmpty())select(4,value.substring(0,Math.min(120,value.length())));
            }).setNeutralButton("Cả 4 nguồn",(d,w)->findAll(input.getText().toString().trim()))
            .setNegativeButton("Hủy",null).create();
        input.setOnEditorActionListener((v,action,e)->{
            if(action!=EditorInfo.IME_ACTION_SEARCH&&action!=EditorInfo.IME_ACTION_DONE)return false;
            dialog.getButton(AlertDialog.BUTTON_POSITIVE).performClick();return true;
        });
        dialog.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE);
        dialog.show();input.requestFocus();
    }
    void load(){
        int token=++ticket;
        detailTicket++;
        pages=page;
        for(int i=0;i<tabs.length;i++)tabs[i].setSelected(i==tab);
        sourceButton.setText(Catalog.label(filters.id)+" ▾");
        filterButton.setSelected(tab<0);
        heading.setText(tab==4?"Kết quả cho “"+query+"”":tab==5?LABELS[5]:filters.title());
        retry.setVisibility(View.GONE);next.setVisibility(View.GONE);prev.setVisibility(View.GONE);
        status.setText("Đang tải phim…");
        movies.clear();adapter.notifyDataSetChanged();
        if(tab==5){
            JSONArray history=Catalog.history(prefs);
            for(int i=0;i<history.length();i++)if(history.optJSONObject(i)!=null)movies.add(history.optJSONObject(i));
            display();return;
        }
        pending=allSources?4:1;success=0;
        for(String id:allSources?Catalog.IDS:new String[]{filters.id}){
            String path=tab==4?Filters.search(id,query,page):filters.path(page);
            fetch(token,id,path);
        }
    }
    void fetch(int token,String id,String path){
        catalog.requests.execute(()->{
            Catalog.Page result;
            try{
                result=Catalog.list(id,path);
            }catch(Exception e){result=null;}
            Catalog.Page batch=result;
            runOnUiThread(()->{if(token==ticket)received(batch);});
        });
    }
    void received(Catalog.Page batch){
        pending--;
        boolean first=movies.isEmpty();
        if(batch!=null){
            success++;movies.addAll(batch.items);
            if(!allSources)pages=batch.pages;
        }
        if(allSources)heading.setText(query+"   ·   "+success+"/4 nguồn"+(pending>0?" …":"   ·   Trang đầu"));
        if(pending>0&&movies.isEmpty())return;
        if(success==0){
            status.setText("Không tải được nguồn phim. Kiểm tra kết nối hoặc đổi nguồn.");
            retry.setVisibility(View.VISIBLE);retry.requestFocus();return;
        }
        if(tab!=4)Catalog.sort(movies,filters.order(),prefs);
        if(first)display();else adapter.notifyDataSetChanged();
    }
    void display(){
        adapter.notifyDataSetChanged();
        prev.setVisibility(page>1?View.VISIBLE:View.GONE);
        next.setVisibility(page<pages?View.VISIBLE:View.GONE);
        if(movies.isEmpty()){
            status.setText(tab==5?"Chưa có phim đã xem trên TV.":"Không có phim phù hợp.");
            (tab<0?filterButton:tabs[tab]).requestFocus();return;
        }
        status.setText((tab==5?"Lịch sử trên TV":allSources?"Tất cả nguồn":Catalog.label(filters.id)+"   ·   Trang "+page+" / "+pages)+"    ·    OK chọn phim");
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
            ((TextView)tile.getChildAt(2)).setText(tab==5?Catalog.label(Catalog.source(m))+" · "+m.optString("episodeName"):
                allSources?Catalog.label(Catalog.source(m))+" · "+m.optString("year"):
                m.optString("year")+"  ·  "+(m.optString("quality").isEmpty()?Catalog.label(Catalog.source(m)):m.optString("quality"))+"  "+m.optString("lang"));
            return tile;
        }
    };
    void open(JSONObject m){
        int token=++detailTicket;
        status.setText("Đang lấy tập phim…");
        catalog.requests.execute(()->{
            try{
                JSONArray episodes=Catalog.episodes(m);
                runOnUiThread(()->{
                    if(token!=detailTicket)return;
                    status.setText(Catalog.label(Catalog.source(m))+"    ·    Trang "+page+" / "+pages+"    ·    OK chọn phim");
                    chooseEpisode(m,episodes);
                });
            }catch(Exception e){runOnUiThread(()->{
                if(token==detailTicket)status.setText("Không lấy được tập. Bấm OK để thử lại.");
            });}
        });
    }
    void chooseEpisode(JSONObject m,JSONArray episodes){
        String slug=m.optString("slug");
        String source=Catalog.source(m);
        JSONObject last=Catalog.previous(prefs,m);
        List<String> servers=new ArrayList<>();
        List<List<JSONObject>> tracks=new ArrayList<>();
        for(int i=0;i<episodes.length();i++){
            JSONObject s=episodes.optJSONObject(i);
            JSONArray list=s==null?null:s.optJSONArray("server_data");
            if(list==null)continue;
            List<JSONObject> playable=new ArrayList<>();
            for(int j=0;j<list.length();j++){
                JSONObject e=list.optJSONObject(j);
                if(e!=null&&e.has("url"))playable.add(e);
            }
            if(playable.isEmpty())continue;
            servers.add(s.optString("server_name","Máy chủ "+(i+1)).trim().replaceAll("\\s+"," "));tracks.add(playable);
        }
        AlertDialog.Builder builder=new AlertDialog.Builder(this).setTitle(m.optString("name")+" · "+Catalog.label(source))
            .setPositiveButton("Tìm bản khác",(d,w)->findAll(m.optString("name")))
            .setNegativeButton("Đóng",null).setNeutralButton("Web ↗",(d,w)->web(Catalog.webPath(source)+"#film/"+slug));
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
                quality.setVisibility(tracks.get(index).get(0).optString("mode").equals("embed")?View.GONE:View.VISIBLE);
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
            boolean embed=ep.optString("mode").equals("embed");
            Intent play=new Intent(this,embed?EmbedActivity.class:PlayerActivity.class);
            play.putExtra("url",ep.optString("url"));play.putExtra("mode",ep.optString("mode"));
            play.putExtra("source",source);
            play.putExtra("slug",slug);play.putExtra("name",m.optString("name"));
            play.putExtra("poster_url",m.optString("poster_url"));
            play.putExtra("episode",ep.optString("slug"));play.putExtra("episodeName",ep.optString("name"));
            play.putExtra("server",servers.get(which));
            Catalog.opened(prefs,Catalog.key(m));
            startActivityForResult(play,42);
        });
        details=builder.setView(body).show();
    }
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(code==42&&result==RESULT_OK&&data!=null&&data.getStringExtra("name")!=null){
            if(details!=null)details.dismiss();
            findAll(data.getStringExtra("name"));
        }
    }
    @Override protected void onDestroy(){
        ticket++;detailTicket++;
        if(details!=null)details.dismiss();
        catalog.close();
        super.onDestroy();
    }
}
