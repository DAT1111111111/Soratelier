package com.soratelier.mobile;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;
import java.util.List;

/** Only explicitly shared temporary copies are available to a recipient. */
public final class ShareProvider extends ContentProvider {
    static final String AUTHORITY="com.soratelier.mobile.exports";
    static File folder(Context context){return new File(context.getCacheDir(),"shared");}
    @Override public boolean onCreate(){return true;}
    private File file(Uri uri) {
        List<String> items=uri.getPathSegments();
        if(!AUTHORITY.equals(uri.getAuthority()) || items.size()!=2 || !items.get(0).matches("[0-9a-f]{32}")
                || !items.get(1).equals(Documents.cleanName(items.get(1)))) return null;
        File f=new File(folder(getContext()),items.get(0));
        return f.isFile()?f:null;
    }
    @Override public String getType(Uri uri) {
        return file(uri)==null?null:Documents.mime(uri.getLastPathSegment());
    }
    @Override public ParcelFileDescriptor openFile(Uri uri,String mode) throws FileNotFoundException {
        File f=file(uri);
        if (!"r".equals(mode)||f==null) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(f,ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override public Cursor query(Uri uri,String[] projection,String where,String[] args,String order) {
        File f=file(uri);if(f==null)return null;
        if(projection==null)projection=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
        MatrixCursor out=new MatrixCursor(projection);
        MatrixCursor.RowBuilder row=out.newRow();
        for(String name:projection){
            if(OpenableColumns.DISPLAY_NAME.equals(name))row.add(uri.getLastPathSegment());
            else if(OpenableColumns.SIZE.equals(name))row.add(f.length());
            else row.add(null);
        }
        return out;
    }
    @Override public Uri insert(Uri uri,ContentValues v){throw new UnsupportedOperationException();}
    @Override public int delete(Uri uri,String s,String[] a){throw new UnsupportedOperationException();}
    @Override public int update(Uri uri,ContentValues v,String s,String[] a){throw new UnsupportedOperationException();}
}
