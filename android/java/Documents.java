package com.soratelier.mobile;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceResponse;
import org.json.JSONObject;

import java.io.*;
import java.util.HashMap;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * The picker owns the only paths into and out of the app. Nothing on this
 * bridge accepts a JavaScript-supplied Android URI or filesystem path.
 * Files are staged privately. Only a complete stream can open the save sheet.
 */
final class Documents {
    private static final int READ=713, WRITE=714;
    private static final long IN_LIMIT=256L<<20, OUT_LIMIT=512L<<20;
    private final StudioActivity app;
    private final File temp;
    private final ExecutorService io=Executors.newSingleThreadExecutor();
    private boolean closed;
    private String token,filename,kind,incoming;
    private File stage,selected;
    private FileOutputStream stream;
    private long expected,written;
    private int pending;

    Documents(StudioActivity app) {
        this.app=app;
        temp=new File(app.getCacheDir(),"documents");
        temp.mkdirs(); ShareProvider.folder(app).mkdirs();
        io.execute(()->{
            long now=System.currentTimeMillis();
            for(File dir:new File[]{temp,ShareProvider.folder(app)}){
                File[] files=dir.listFiles(); if(files==null) continue;
                for(File f:files) if(f.isFile() && f.getName().matches("[a-f0-9]{32}") &&
                    now-f.lastModified()>86400000L) f.delete();
            }
        });
    }
    static String cleanName(String s) {
        if(s==null)return "";
        String n=s.replaceAll("[\\\\/:*?\"<>|\\p{Cc}\\p{Cf}]","_").trim();
        if(n.equals(".")||n.equals(".."))return "";
        if(n.getBytes(java.nio.charset.StandardCharsets.UTF_8).length>220){
            int dot=n.lastIndexOf('.');
            if(dot<0 || n.length()-dot>12)return "";
            String base=n.substring(0,dot);
            n=base.substring(0,base.offsetByCodePoints(0,Math.min(45,base.codePointCount(0,base.length()))))+n.substring(dot);
        }
        return n;
    }
    static String mime(String name) {
        String ext=name.substring(name.lastIndexOf('.')+1).toLowerCase(Locale.ROOT);
        switch(ext) {
            case "png":return "image/png";
            case "jpg":case "jpeg":return "image/jpeg";
            case "webp":return "image/webp";
            case "gif":return "image/gif";
            case "bmp":return "image/bmp";
            case "webm":return "video/webm";
            case "svg":return "image/svg+xml";
            case "psd":return "image/vnd.adobe.photoshop";
            case "ora":return "image/openraster";
            case "sora":case "sorakit":case "sorabrush":return "application/octet-stream";
            default:return null;
        }
    }

    private static String random(){return UUID.randomUUID().toString().replace("-","");}
    private synchronized boolean accept(String id) {
        if(closed||token!=null||id==null||!id.matches("[a-f0-9]{32}"))return false;
        token=id;return true;
    }
    private boolean active(String id){return !closed && id!=null && id.equals(token);}
    private synchronized void finish(String id,String value,String error,boolean canceled) {
        if(!active(id))return;
        reset();app.answer(this,id,value,error,canceled);
    }
    private void reset() {
        pending=0;token=null;filename=null;kind=null;
        if(stream!=null){try{stream.close();}catch(IOException ignored){} stream=null;}
        if(stage!=null){stage.delete();stage=null;}
    }
    private void fail(String id,String message){finish(id,null,message,false);}

    @JavascriptInterface public boolean systemDark() { return app.systemDark(); }
    @JavascriptInterface public void appearance(String mode) { app.appearance(this, mode); }

    @JavascriptInterface public synchronized boolean open(String id,String type) {
        if(type==null||!type.matches("open|psd|layer|brush|kit|reference")||!accept(id))return false;
        kind=type;pending=READ;
        app.runOnUiThread(()->{
            Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
            pick.setType(("layer".equals(type)||"reference".equals(type))?"image/*":"*/*");
            launch(id,pick,READ);
        });
        return true;
    }
    private synchronized void launch(String id,Intent picker,int code){
        if(!active(id)||pending!=code)return;
        try{app.startActivityForResult(picker,code);}
        catch(RuntimeException e){fail(id,"The Android Files picker is unavailable.");}
    }
    @JavascriptInterface public synchronized boolean begin(String id,String name,int length) {
        String clean=cleanName(name);
        if(!clean.matches("(?i).+\\.(sora|sorabrush|sorakit|psd|ora|png|jpe?g|svg|webm|gif)") ||
                length<1 || length>OUT_LIMIT || !accept(id)) return false;
        try {
            filename=clean;stage=new File(temp,random());
            stream=new FileOutputStream(stage);expected=length;written=0;return true;
        }catch(IOException ex){reset();return false;}
    }
    @JavascriptInterface public synchronized boolean append(String id,String encoded) {
        if(!active(id) || stream==null || encoded==null || encoded.length()>524288)return false;
        try{
            byte[] bytes=Base64.decode(encoded,Base64.NO_WRAP);
            if(bytes.length==0||written+bytes.length>expected)return false;
            stream.write(bytes); written+=bytes.length;
            return true;
        }catch(IOException|IllegalArgumentException e){reset();return false;}
    }
    @JavascriptInterface public synchronized void abort(String id) {
        if(active(id)&&pending==0)reset();
    }
    @JavascriptInterface public synchronized boolean commit(String id,boolean share) {
        if(!active(id)||stream==null||written!=expected)return false;
        try{stream.close();stream=null;}
        catch(IOException e){reset();return false;}
        if(stage.length()!=expected){reset();return false;}
        pending=WRITE;
        String name=filename;
        app.runOnUiThread(()->{
            if(share){shareCopy(id,name);return;}
            Intent picker=new Intent(Intent.ACTION_CREATE_DOCUMENT).setType(mime(name))
                .addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE,name);
            launch(id,picker,WRITE);
        });
        return true;
    }
    private synchronized void shareCopy(String id,String name) {
        if(!active(id))return;
        File share=new File(ShareProvider.folder(app),random());
        if(!stage.renameTo(share)){fail(id,"Could not prepare this copy.");return;}
        stage=null;
        Uri uri=new Uri.Builder().scheme("content").authority(ShareProvider.AUTHORITY)
                .appendPath(share.getName()).appendPath(name).build();
        Intent intent=new Intent(Intent.ACTION_SEND).setType(mime(name))
                .putExtra(Intent.EXTRA_STREAM,uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        intent.setClipData(ClipData.newRawUri(name,uri));
        try {
            app.startActivity(Intent.createChooser(intent,"Share a copy"));
            finish(id,name,null,false);
        }catch(RuntimeException ex){share.delete();fail(id,"No app can share this file.");}
    }

    synchronized void result(int request,int code,Intent data) {
        if(closed||request!=pending||token==null||!(request==READ||request==WRITE))return;
        String id=token;pending=-1;
        if(code!=Activity.RESULT_OK){finish(id,null,null,true);return;}
        Uri uri=data==null?null:data.getData();
        if(uri==null || !"content".equals(uri.getScheme()) || uri.getAuthority()==null ||
                ShareProvider.AUTHORITY.equals(uri.getAuthority())) {
            fail(id,"Choose a document in Android Files.");return;
        }
        File file=stage; String name=filename, type=kind;
        io.execute(()->{
            if(request==READ)readSelected(id,type,uri);
            else writeSelected(id,file,uri,name);
        });
    }
    private static long copy(InputStream source,OutputStream dest,long limit) throws IOException {
        if(source==null||dest==null)throw new IOException("No stream");
        int n;long count=0;byte[] buffer=new byte[65536];
        while((n=source.read(buffer))!=-1){
            if((count+=n)>limit)throw new EOFException();
            dest.write(buffer,0,n);
        }
        dest.flush();
        return count;
    }
    private String label(Uri uri,String fallback) {
        try(Cursor r=app.getContentResolver().query(uri,new String[]{OpenableColumns.DISPLAY_NAME},null,null,null)){
            if(r!=null && r.moveToFirst()){
                String s=cleanName(r.getString(0));
                if(!s.isEmpty())return s;
            }
        }catch(RuntimeException ignored){}
        return fallback;
    }
    private void writeSelected(String id,File file,Uri uri,String name){
        try{
            try(InputStream in=new FileInputStream(file);
                OutputStream out=app.getContentResolver().openOutputStream(uri,"wt")){
                long size=file.length();
                if(size<1 || copy(in,out,size)!=size)throw new IOException();
            }
            finish(id,label(uri,name),null,false);
        }catch(Exception e){fail(id,"Unable to write the complete file. Check storage or choose a different folder.");}
    }

    private void readSelected(String id,String type,Uri uri){
        File file=new File(temp,random());
        try{
            ContentResolver cr=app.getContentResolver();
            String name=label(uri,"Image");
            long max=type.equals("kit")?2L<<20:type.equals("brush")?36L<<20:IN_LIMIT;
            try(InputStream in=cr.openInputStream(uri);OutputStream out=new FileOutputStream(file)){
                if(copy(in,out,max)==0)throw new IOException("Empty file");
            }
            String mt=mime(name);
            if(mt==null)mt=cr.getType(uri);
            if(mt==null||!mt.matches("[a-zA-Z0-9.+-]+/[a-zA-Z0-9.+-]+"))mt="application/octet-stream";
            String secret=random();
            JSONObject meta=new JSONObject().put("handle",secret).put("name",name)
                    .put("type",mt).put("size",file.length());
            synchronized(this) {
                if(!active(id)){file.delete();return;}
                if(selected!=null)selected.delete();
                selected=file;incoming=secret;
                finish(id,meta.toString(),null,false);
            }
        } catch(EOFException tooLarge){
            file.delete();fail(id,type.equals("kit")?"Studio kit exceeds 2 MB.":type.equals("brush")?"Brush input exceeds 36 MB.":"This file exceeds the 256 MB mobile import limit.");
        } catch(Exception ex){
            file.delete();fail(id,"Could not read this file. Make sure a local copy is available.");
        }
    }
    synchronized WebResourceResponse readOnce(String handle) {
        if(closed||selected==null||!handle.equals(incoming))return null;
        File file=selected;selected=null;incoming=null;
        try{
            HashMap<String,String> h=new HashMap<>();
            h.put("Cache-Control","no-store");h.put("X-Content-Type-Options","nosniff");
            h.put("Content-Length",Long.toString(file.length()));
            FileInputStream data=new FileInputStream(file);
            return new WebResourceResponse("application/octet-stream",null,200,"OK",h,data);
        }catch(IOException e){return null;}finally{file.delete();}
    }
    synchronized void shutdown() {
        closed=true;
        if(pending==-1)stage=null; // a user-requested write may still be finishing
        reset();
        if(selected!=null)selected.delete();
        io.shutdown();
    }
}
