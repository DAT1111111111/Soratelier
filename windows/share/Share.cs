// Share a user-saved PNG through Windows' own picker. This process is the
// UI owner. It never chooses a target, sends a message, or edits the file.
using System;
using System.IO;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.WindowsRuntime;
using System.Reflection;
using System.Windows.Forms;
using Windows.Storage;
using Windows.Storage.Streams;
using Windows.ApplicationModel.DataTransfer;
using ShareManager = Windows.ApplicationModel.DataTransfer.DataTransferManager;
using ShareData = Windows.ApplicationModel.DataTransfer.DataPackage;
[assembly: AssemblyTitle("Soratelier Share")]
[assembly: AssemblyCompany("Soratelier")]
[assembly: AssemblyProduct("Soratelier")]
[assembly: AssemblyVersion("2.6.0.0")]
[assembly: AssemblyFileVersion("2.6.0.0")]

[ComImport,Guid("3A3DCD6C-3EAB-43DC-BCDE-45671CE800C8"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
internal interface IShareWindow {
    IntPtr GetForWindow(IntPtr hwnd,ref Guid iid);
    void ShowShareUIForWindow(IntPtr hwnd);
}

internal sealed class ShareDialog : Form {
    private readonly string filename;
    private StorageFile file;
    private IShareWindow interop;
    private ShareManager manager;
    private readonly Label status;
    private readonly Button share;
    private readonly PictureBox thumbnail;

    public ShareDialog(string path) {
        filename=path;
        Text="Share PNG  ·  Soratelier";
        StartPosition=FormStartPosition.CenterScreen;
        FormBorderStyle=FormBorderStyle.FixedDialog;
        MaximizeBox=false;
        MinimizeBox=false;
        ShowInTaskbar=true;
        AutoScaleMode=AutoScaleMode.Dpi;
        Font=new Font("Segoe UI",10);
        ForeColor=Color.FromArgb(32,35,59);
        BackColor=Color.White;
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        ClientSize=new Size(416,312);
        var title=new Label {AutoEllipsis=true,Text=Path.GetFileName(path),UseMnemonic=false,
            Bounds=new Rectangle(19,15,378,27),Font=new Font(Font,FontStyle.Bold)};
        thumbnail=new PictureBox {Bounds=new Rectangle(20,48,376,150),BackColor=Color.FromArgb(243,244,249),
            SizeMode=PictureBoxSizeMode.Zoom};
        status=new Label {Text="Opening Windows Share…",Bounds=new Rectangle(19,209,377,45),
            ForeColor=Color.FromArgb(73,80,111),UseMnemonic=false};
        share=new Button {Text="Share PNG",Enabled=false,Bounds=new Rectangle(275,258,121,36),
            FlatStyle=FlatStyle.Flat,ForeColor=Color.White,BackColor=Color.FromArgb(86,75,218)};
        share.FlatAppearance.BorderSize=0;
        var close=new Button {Text="Done",Bounds=new Rectangle(175,258,91,36),FlatStyle=FlatStyle.Flat};
        close.FlatAppearance.BorderColor=Color.FromArgb(219,221,229);
        close.Click+=delegate { Close(); };
        share.Click+=delegate { OpenPicker(); };
        CancelButton=close;
        Controls.AddRange(new Control[]{title,thumbnail,status,close,share});
    }
    private void Fill(ShareData data) {
        data.Properties.Title=file.Name;
        data.Properties.Thumbnail=RandomAccessStreamReference.CreateFromFile(file);
        data.SetStorageItems(new IStorageItem[]{file},true);
        data.SetBitmap(RandomAccessStreamReference.CreateFromFile(file));
    }
    private void Requested(ShareManager sender,DataRequestedEventArgs args) {
        try { Fill(args.Request.Data); }
        catch { args.Request.FailWithDisplayText("The saved PNG is no longer available."); }
    }
    private void Attach() {
        interop=(IShareWindow)WindowsRuntimeMarshal.GetActivationFactory(typeof(ShareManager));
        var id=new Guid("a5caee9b-8708-49d1-8d36-67d25a8da00c");
        IntPtr ptr=interop.GetForWindow(Handle,ref id);
        try { manager=(ShareManager)Marshal.GetObjectForIUnknown(ptr); }
        finally { if(ptr!=IntPtr.Zero)Marshal.Release(ptr); }
        manager.DataRequested+=Requested;
    }
    private void OpenPicker() {
        if(manager==null||file==null)return;
        try {
            status.Text="Only this PNG will be shared. You choose the app and recipient in Windows.";
            interop.ShowShareUIForWindow(Handle);
        }
        catch { Unavailable(); }
    }
    private void Unavailable() {
        status.Text="Windows Share is unavailable. Your PNG is saved. You can share it from File Explorer.";
        share.Enabled=false;
    }
    protected override async void OnShown(EventArgs e) {
        base.OnShown(e);
        try {
            using(var image=Image.FromFile(filename)){
                double scale=Math.Min(1.0,Math.Min(752.0/image.Width,300.0/image.Height));
                thumbnail.Image=new Bitmap(image,Math.Max(1,(int)(image.Width*scale)),Math.Max(1,(int)(image.Height*scale)));
            }
            file=await StorageFile.GetFileFromPathAsync(filename).AsTask<StorageFile>();
            if(IsDisposed)return;
            Attach();
            share.Enabled=true;
            OpenPicker();
        } catch { if(!IsDisposed)Unavailable(); }
    }
    protected override void Dispose(bool disposing) {
        if(disposing){
            if(manager!=null){ manager.DataRequested-=Requested;manager=null; }
            if(thumbnail!=null&&thumbnail.Image!=null){thumbnail.Image.Dispose();thumbnail.Image=null;}
        }
        base.Dispose(disposing);
    }
    // Build verification exercises the full read-only payload with a private
    // window handle. Never opens the picker or targets another application.
    internal int Verify() {
        file=StorageFile.GetFileFromPathAsync(filename).AsTask<StorageFile>().GetAwaiter().GetResult();
        Attach();
        var data=new ShareData();
        Fill(data);var view=data.GetView();
        if(!view.Contains(StandardDataFormats.StorageItems)||!view.Contains(StandardDataFormats.Bitmap))return 4;
        var items=view.GetStorageItemsAsync().AsTask<System.Collections.Generic.IReadOnlyList<IStorageItem>>().GetAwaiter().GetResult();
        if(items.Count!=1||items[0].Path!=filename)return 5;
        if(view.Properties.Title!=Path.GetFileName(filename))return 6;
        return 0;
    }
    [DllImport("user32.dll")] private static extern bool SetProcessDPIAware();
    [STAThread]
    public static int Main(string[] args) {
        try {
            if(args.Length<1||args.Length>2||!Path.IsPathRooted(args[0])||
               !String.Equals(Path.GetExtension(args[0]),".png",StringComparison.OrdinalIgnoreCase))return 2;
            string path=Path.GetFullPath(args[0]);
            if(!File.Exists(path))return 3;
            using(var input=File.OpenRead(path)){
                byte[] magic={137,80,78,71,13,10,26,10};
                foreach(var b in magic)if(input.ReadByte()!=b)return 3;
            }
            SetProcessDPIAware();Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
            using(var panel=new ShareDialog(path)){
                if(args.Length==2)return args[1]=="--verify"?panel.Verify():2;
                Application.Run(panel);
            }
            return 0;
        }catch(Exception e){Console.Error.WriteLine(e.ToString());return 1;}
    }
}
