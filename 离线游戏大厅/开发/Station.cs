using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("像素驿站")]
[assembly: AssemblyProduct("像素驿站 · 离线游戏大厅")]
[assembly: AssemblyVersion("1.1.0.0")]

static class Program
{
    public static readonly string Root = AppDomain.CurrentDomain.BaseDirectory;
    public static readonly string Runtime = Path.Combine(Root, "程序");

    [STAThread]
    static void Main(string[] args)
    {
        bool publish = args.Length == 1 && args[0] == "--sync";
        AppDomain.CurrentDomain.AssemblyResolve += (s, e) =>
        {
            var name = new AssemblyName(e.Name).Name;
            if (name != "Microsoft.Web.WebView2.Core" && name != "Microsoft.Web.WebView2.WinForms") return null;
            return Assembly.LoadFrom(Path.Combine(Runtime, name + ".dll"));
        };
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try
        {
            // One writer per installation, even when started from another working directory.
            using (var instance = new Mutex(false, @"Local\PixelStation-" + Root.ToUpperInvariant().Replace('\\', '_')))
            {
                bool owned;
                try { owned = instance.WaitOne(0); }
                catch (AbandonedMutexException) { owned = true; }
                if (!owned) throw new InvalidOperationException("这个游戏大厅已打开，请切换到正在运行的窗口。");
                try
                {
                    if (publish)
                    {
                        var warnings = new System.Collections.Generic.List<string>();
                        Workspace.Refresh(new Library(Root), warnings);
                        if (warnings.Count > 0) throw new InvalidDataException(String.Join(Environment.NewLine, warnings));
                    }
                    else Application.Run(new Station());
                }
                finally { instance.ReleaseMutex(); }
            }
        }
        catch (Exception ex)
        {
            Environment.ExitCode = 1;
            if (publish) Console.Error.WriteLine(ex.Message);
            else MessageBox.Show("无法启动像素驿站。\n" + ex.Message, "像素驿站");
        }
    }
}

sealed class Station : Form
{
    const string Host = "station.invalid";
    static readonly string Home = "https://" + Host + "/" + Uri.EscapeDataString("大厅") + "/index.html";
    readonly Library library = new Library(Program.Root);
    readonly WebView2 view = new WebView2();
    CoreWebView2 web;
    Rectangle normalBounds;
    FormWindowState normalState;
    bool fullscreen, ready, closing, confirmed;

    public Station()
    {
        Text = "像素驿站 · 离线游戏大厅";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = Color.FromArgb(10, 12, 38);
        var area = Screen.FromPoint(Cursor.Position).WorkingArea;
        double scale = CreateGraphicsScale();
        ClientSize = new Size(Math.Min((int)(1280 * scale), (int)(area.Width * .93)),
                              Math.Min((int)(800 * scale), (int)(area.Height * .88)));
        MinimumSize = new Size(Math.Min((int)(800 * scale), area.Width), Math.Min((int)(520 * scale), area.Height));
        view.DefaultBackgroundColor = BackColor;
        view.Dock = DockStyle.Fill;
        view.AllowExternalDrop = false;
        Controls.Add(view);
        Shown += Initialize;
        FormClosing += BeforeClose;
    }

    double CreateGraphicsScale()
    {
        using (var graphics = CreateGraphics()) return graphics.DpiX / 96.0;
    }

    async void Initialize(object sender, EventArgs args)
    {
        try
        {
            CoreWebView2Environment.SetLoaderDllFolderPath(Program.Runtime);
            // Constrain Chromium's graphics caches without turning off accelerated game canvases.
            var options = new CoreWebView2EnvironmentOptions("--disable-background-networking --autoplay-policy=no-user-gesture-required " +
                "--enable-low-end-device-mode --disable-gpu-rasterization");
            var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.Runtime, "缓存"), options);
            if (IsDisposed) return;
            await view.EnsureCoreWebView2Async(env);
            web = view.CoreWebView2;
            await ClearAssetCache();
            var settings = web.Settings;
            settings.AreBrowserAcceleratorKeysEnabled = false;
            settings.AreDefaultContextMenusEnabled = false;
            settings.AreDevToolsEnabled = false;
            settings.AreHostObjectsAllowed = false;
            settings.IsPasswordAutosaveEnabled = false;
            settings.IsGeneralAutofillEnabled = false;
            settings.IsPinchZoomEnabled = settings.IsZoomControlEnabled = settings.IsSwipeNavigationEnabled = false;
            web.SetVirtualHostNameToFolderMapping(Host, Path.Combine(Program.Root, "内容"), CoreWebView2HostResourceAccessKind.Deny);
            web.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
            web.WebResourceRequested += (s, e) =>
            {
                Uri uri = new Uri(e.Request.Uri);
                if (!(uri.Scheme == "https" && uri.Host == Host && uri.IsDefaultPort) &&
                    uri.Scheme != "data" && uri.Scheme != "blob" && uri.Scheme != "about")
                    e.Response = env.CreateWebResourceResponse(null, 403, "Offline", "");
            };
            web.NewWindowRequested += (s, e) => e.Handled = true;
            web.PermissionRequested += (s, e) => e.State = CoreWebView2PermissionState.Deny;
            web.NavigationStarting += (s, e) => e.Cancel = ready || e.Uri != Home;
            web.FrameNavigationStarting += (s, e) => e.Cancel = !e.Uri.StartsWith("https://" + Host + "/"
                + Uri.EscapeDataString("游戏") + "/", StringComparison.Ordinal) && e.Uri != "about:blank";
            web.WebMessageReceived += Message;
            web.ContainsFullScreenElementChanged += (s, e) => Fullscreen(web.ContainsFullScreenElement);
            web.WindowCloseRequested += (s, e) => Close();
            web.ProcessFailed += (s, e) =>
            {
                if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited ||
                    e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited)
                    Fail("显示进程已退出，请重新打开大厅。上一次保存的进度仍在存档目录中。");
            };
            web.NavigationCompleted += (s, e) =>
            {
                if (!ready && !e.IsSuccess) Fail("无法读取大厅，请确认已完整解压到可写文件夹。\n" + e.WebErrorStatus);
            };
            web.Navigate(Home);
            view.Focus();
        }
        catch (WebView2RuntimeNotFoundException) { Fail("这台电脑缺少 Microsoft Edge WebView2 运行时，请先安装 x64 版运行时。"); }
        catch (Exception ex) { Fail("启动失败，请检查程序文件和目录写入权限。\n" + ex.Message); }
    }

    void Fail(string message)
    {
        if (IsDisposed || confirmed) return;
        confirmed = true;
        MessageBox.Show(this, message, "像素驿站", MessageBoxButtons.OK, MessageBoxIcon.Error);
        Close();
    }

    void Fullscreen(bool value)
    {
        if (fullscreen == value) return;
        fullscreen = value;
        if (value)
        {
            var screen = Screen.FromControl(this);
            normalState = WindowState;
            normalBounds = normalState == FormWindowState.Normal ? Bounds : RestoreBounds;
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = screen.Bounds;
        }
        else
        {
            FormBorderStyle = FormBorderStyle.Sizable;
            Bounds = normalBounds;
            WindowState = normalState;
        }
        view.Focus();
    }

    sealed class Request
    {
        public int seq;
        public string op, id, content;
    }

    // This WebView has its own profile. Clear only resource caches, keeping game storage intact.
    Task ClearAssetCache()
    {
        return web.CallDevToolsProtocolMethodAsync("Network.clearBrowserCache", "{}");
    }

    async void Message(object sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (e.Source != Home || confirmed) return;
        Request r;
        try { r = library.Json.Deserialize<Request>(e.WebMessageAsJson); }
        catch (ArgumentException) { return; }
        catch (InvalidOperationException) { return; }
        if (r == null) return;
        object result = null;
        string error = null;
        try
        {
            switch (r.op)
            {
                case "list": ready = true; result = library.Scan(); break;
                case "open":
                    result = library.Open(r.id);
                    await ClearAssetCache();
                    break;
                case "export": result = library.Export(r.id, r.content); break;
                case "save": library.Save(r.id, r.content); break;
                case "leave": library.Leave(); break;
                case "games": Process.Start("explorer.exe", "\"" + library.Games + "\""); break;
                case "saves": Process.Start("explorer.exe", "\"" + library.Saves + "\""); break;
                case "fullscreen": Fullscreen(!fullscreen); break;
                case "cancelClose": closing = false; break;
                case "close":
                    if (closing) { confirmed = true; BeginInvoke(new Action(Close)); }
                    return;
                default: throw new InvalidOperationException("无法执行此操作。");
            }
        }
        catch (Exception ex) { error = ex.Message; }
        if (!IsDisposed && !confirmed) web.PostWebMessageAsJson(library.Json.Serialize(new { r.seq, result, error }));
    }

    async void BeforeClose(object sender, FormClosingEventArgs e)
    {
        if (!ready || confirmed) return;
        e.Cancel = true;
        if (closing) return;
        closing = true;
        web.PostWebMessageAsJson("{\"event\":\"close\"}");
        await Task.Delay(8000);
        if (!closing || confirmed || IsDisposed) return;
        if (MessageBox.Show(this, "游戏未响应，直接退出可能丢失最近的进度。仍要退出吗？", "像素驿站",
            MessageBoxButtons.YesNo, MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2) == DialogResult.Yes)
        {
            confirmed = true;
            Close();
        }
        else closing = false;
    }
}
