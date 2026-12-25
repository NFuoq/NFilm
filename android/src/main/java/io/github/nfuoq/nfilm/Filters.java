package io.github.nfuoq.nfilm;

import android.app.AlertDialog;
import android.net.Uri;
import android.os.Bundle;
import android.text.TextUtils;
import android.widget.LinearLayout;
import android.widget.TextView;
import org.json.JSONObject;
import java.io.InputStream;
import java.util.*;
import static android.view.ViewGroup.LayoutParams.*;

final class Filters {
    static final String ALL="phim-moi-cap-nhat", CINEMA="phim-chieu-rap";
    private static final String[] SORTS={"Mới cập nhật","Hot nhất · TMDB","Mới nhất","Cũ nhất","Tên A–Z","Tên Z–A","Hot trên TV · 7 ngày"};
    private static final String[] FIELDS={"Loại phim","Thể loại","Quốc gia","Năm","Ngôn ngữ","Sắp xếp"};
    private static final String[] KEYS={"type","genre","country","year","lang","sort"};
    final Bundle state;
    final String id;
    final boolean kk;

    Filters(String id,String type){
        state=new Bundle();
        this.id=id;
        kk=id.equals("kk");
        state.putString("source",id);
        state.putString("type",type);
    }
    Filters(Bundle values){
        state=new Bundle(values);
        id=state.getString("source","kk");
        kk=id.equals("kk");
    }
    String value(String key){return state.getString(key,"");}
    int order(){return state.getInt("order",0);}
    String type(){return state.getString("type",ALL);}
    String title(){
        List<String> summary=new ArrayList<>();
        summary.add(!kk&&!value("title").isEmpty()?value("title"):types().get(type()));
        if(kk){
            if(!value("genre").isEmpty())summary.add(value("genre").split(",").length+" thể loại");
            if(!value("country").isEmpty())summary.add(value("countryName"));
            if(!value("year").isEmpty())summary.add(value("year"));
            if(!value("lang").isEmpty())summary.add(value("langName"));
        }
        if(order()!=0)summary.add(SORTS[order()]);
        return TextUtils.join("  ·  ",summary);
    }
    Map<String,String> types(){
        Map<String,String> out=new LinkedHashMap<>();
        out.put(ALL,"Tất cả");
        if(kk||id.equals("vod"))out.put(CINEMA,"Phim chiếu rạp");
        out.put("phim-le","Phim lẻ");out.put("phim-bo","Phim bộ");
        out.put("hoat-hinh","Hoạt hình");
        if(id.equals("vod"))out.put("phim-dang-chieu","Đang chiếu");
        else out.put("tv-shows",id.equals("vs")?"TV thực tế":"TV Shows");
        if(id.equals("vs"))out.put("thinh-hanh","Thịnh hành");
        return out;
    }
    static String search(String id,String q,int page){
        String prefix=id.equals("vod")?"tim-kiem?q=":id.equals("nc")?"films/search?keyword=":
            id.equals("vs")?"tim-kiem?keyword=":"v1/api/tim-kiem?keyword=";
        return prefix+Uri.encode(q)+"&page="+page;
    }
    String path(int page){
        String type=type(),suffix="?page="+page;
        if(kk){
            String path="v1/api/danh-sach"+(ALL.equals(type)?"":"/"+type)+suffix;
            if(!value("genre").isEmpty())path+="&category="+Uri.encode(value("genre"));
            if(!value("country").isEmpty())path+="&country="+value("country");
            if(!value("year").isEmpty())path+="&year="+value("year");
            if(!value("lang").isEmpty())path+="&sort_lang="+value("lang");
            if(order()==2||order()==3)path+="&sort_field=year&sort_type="+(order()==2?"desc":"asc");
            return path;
        }
        boolean nc=id.equals("nc");
        String prefix=nc?"films/":"";
        if(!value("genre").isEmpty())return prefix+"the-loai/"+value("genre")+suffix;
        if(!value("country").isEmpty())return prefix+"quoc-gia/"+value("country")+suffix;
        if(!value("year").isEmpty())return (nc?"films/nam-phat-hanh/":"nam/")+value("year")+suffix;
        if(!value("lang").isEmpty())return (nc?"films/ngon-ngu/":"danh-sach/")+
            (id.equals("vs")&&value("lang").equals("vietsub")?"subteam":value("lang"))+suffix;
        if(type.equals("hoat-hinh"))return prefix+"the-loai/hoat-hinh"+suffix;
        if(id.equals("vod"))return type+"/page/"+page;
        if(id.equals("vs")&&type.equals("tv-shows"))return "the-loai/truyen-hinh-thuc-te"+suffix;
        return prefix+(nc&&type.equals(ALL)?"":"danh-sach/")+type+suffix;
    }

    void show(MainActivity a){
        Filters draft=new Filters(state);
        List<Map<String,String>> menus=new ArrayList<>();
        menus.add(types());
        try(InputStream stream=a.getAssets().open("filters.json")){
            JSONObject data=new JSONObject(new Scanner(stream,"UTF-8").useDelimiter("\\A").next()).getJSONObject(id);
            for(String k:new String[]{"genres","countries"}){
                JSONObject list=data.getJSONObject(k);
                Map<String,String> entries=new LinkedHashMap<>();
                entries.put("","Tất cả");
                for(Iterator<String> it=list.keys();it.hasNext();){
                    String slug=it.next();entries.put(slug,list.getString(slug));
                }
                menus.add(entries);
            }
        }catch(Exception e){
            android.widget.Toast.makeText(a,"Không đọc được bộ lọc",android.widget.Toast.LENGTH_SHORT).show();return;
        }
        Map<String,String> years=new LinkedHashMap<>(),langs=new LinkedHashMap<>(),sorts=new LinkedHashMap<>();
        years.put("","Tất cả");
        for(int y=Calendar.getInstance().get(Calendar.YEAR);y>=1900;y--)years.put(""+y,""+y);
        langs.put("","Tất cả");langs.put("vietsub",id.equals("vs")?"Vietsub · Subteam":"Vietsub");
        langs.put("thuyet-minh","Thuyết minh");langs.put("long-tieng","Lồng tiếng");
        for(int i=0;i<SORTS.length;i++)if(i!=1||kk||id.equals("vs"))sorts.put(""+i,SORTS[i]);
        menus.add(years);menus.add(langs);menus.add(sorts);
        LinearLayout body=a.row(true);
        body.setPadding(a.dp(12),0,a.dp(16),0);
        TextView[] buttons=new TextView[6];
        Runnable refresh=()->{
            for(int i=0;i<6;i++){
                String value=i==0?draft.type():i==5?""+draft.order():draft.value(KEYS[i]);
                String label=menus.get(i).get(value);
                if(i==1&&value.contains(","))label=value.split(",").length+" thể loại";
                buttons[i].setText(FIELDS[i]+"  ·  "+label);
            }
        };
        for(int r=0;r<3;r++){
            LinearLayout row=a.row(false);
            body.addView(row,MATCH_PARENT,a.dp(53));
            for(int c=0;c<2;c++){
                int i=2*r+c;
                buttons[i]=a.button("",v->draft.pick(a,i,menus.get(i),refresh));
                LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,a.dp(44),1);
                lp.leftMargin=a.dp(5);row.addView(buttons[i],lp);
            }
        }
        if(id.equals("vod"))buttons[4].setVisibility(android.view.View.INVISIBLE);
        refresh.run();
        TextView help=a.text(kk?"Có thể chọn nhiều thể loại. Hot và A–Z tính trong trang.":"Chọn một tiêu chí và sắp xếp trong trang. Lọc kết hợp ở KKPhim.",12,MainActivity.GRAY,false);
        body.addView(help,MATCH_PARENT,a.dp(32));
        new AlertDialog.Builder(a).setTitle("Lọc phim  ·  "+Catalog.label(id)).setView(body)
            .setPositiveButton("Áp dụng",(d,w)->a.apply(draft))
            .setNegativeButton("Hủy",null)
            .setNeutralButton("Đặt lại",(d,w)->a.apply(new Filters(id,ALL))).show();
    }
    private void pick(MainActivity a,int i,Map<String,String> menu,Runnable refresh){
        List<String> keys=new ArrayList<>(menu.keySet());
        String[] names=menu.values().toArray(new String[0]);
        AlertDialog.Builder dialog=new AlertDialog.Builder(a).setTitle(FIELDS[i]);
        if(i==1&&kk){
            keys.remove(0);
            boolean[] chosen=new boolean[keys.size()];
            List<String> current=Arrays.asList(value("genre").split(","));
            for(int n=0;n<keys.size();n++)chosen[n]=current.contains(keys.get(n));
            dialog.setMultiChoiceItems(Arrays.copyOfRange(names,1,names.length),chosen,(d,n,on)->chosen[n]=on)
                .setPositiveButton("Xong",(d,w)->{
                    List<String> result=new ArrayList<>();
                    for(int n=0;n<keys.size();n++)if(chosen[n])result.add(keys.get(n));
                    state.putString("genre",TextUtils.join(",",result));refresh.run();
                }).setNeutralButton("Bỏ chọn",(d,w)->{state.remove("genre");refresh.run();}).show();
            return;
        }
        String active=i==0?type():i==5?""+order():value(KEYS[i]);
        dialog.setSingleChoiceItems(names,keys.indexOf(active),(d,n)->{
            if(i==5)state.putInt("order",Integer.parseInt(keys.get(n)));
            else{
                if(!kk){
                    for(int k=0;k<5;k++)state.remove(KEYS[k]);
                    state.putString("title",names[n]);
                }
                state.putString(KEYS[i],keys.get(n));
                if(kk&&(i==2||i==4))state.putString(KEYS[i]+"Name",names[n]);
            }
            refresh.run();d.dismiss();
        }).show();
    }
}
