using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

namespace Leqixiang.PoseCoach
{
    internal static class Program
    {
        private const string ProductName = "乐启享动作教练";
        private const string ProductVersion = "1.0.0";
        private const string UninstallKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\LeqixiangPoseCoach";

        [STAThread]
        private static void Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            try
            {
                bool quiet = Array.IndexOf(args, "--quiet") >= 0;
                if (args.Length > 0 && string.Equals(args[0], "--install", StringComparison.OrdinalIgnoreCase))
                {
                    Install(quiet);
                    return;
                }
                if (args.Length > 0 && string.Equals(args[0], "--uninstall", StringComparison.OrdinalIgnoreCase))
                {
                    Uninstall(quiet);
                    return;
                }

                Run();
            }
            catch (Exception error)
            {
                MessageBox.Show(
                    "动作教练启动失败。\r\n\r\n" + error.Message,
                    ProductName,
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
            }
        }

        private static void Install(bool quiet)
        {
            string sourceDirectory = AppDomain.CurrentDomain.BaseDirectory;
            string payload = Path.Combine(sourceDirectory, "payload.zip");
            string installDirectory = InstalledDirectory();
            string targetLauncher = Path.Combine(installDirectory, "PoseCoach.exe");

            if (!File.Exists(payload))
            {
                throw new FileNotFoundException("安装包缺少课件资源。", payload);
            }

            string temporaryDirectory = Path.Combine(
                Path.GetTempPath(),
                "LeqixiangPoseCoach-" + Guid.NewGuid().ToString("N")
            );

            try
            {
                ZipFile.ExtractToDirectory(payload, temporaryDirectory);
                Directory.CreateDirectory(installDirectory);
                CopyDirectory(temporaryDirectory, installDirectory);
                File.Copy(Application.ExecutablePath, targetLauncher, true);
            }
            catch (IOException)
            {
                MessageBox.Show(
                    "现有版本正在运行，请先关闭动作教练窗口，再从托盘菜单退出，然后重新安装。",
                    ProductName,
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Warning
                );
                return;
            }
            finally
            {
                TryDeleteDirectory(temporaryDirectory);
            }

            string desktopShortcut = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),
                ProductName + ".lnk"
            );
            string programsDirectory = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.Programs),
                ProductName
            );
            string startShortcut = Path.Combine(programsDirectory, ProductName + ".lnk");

            Directory.CreateDirectory(programsDirectory);
            CreateShortcut(desktopShortcut, targetLauncher, installDirectory);
            CreateShortcut(startShortcut, targetLauncher, installDirectory);

            using (RegistryKey key = Registry.CurrentUser.CreateSubKey(UninstallKey))
            {
                if (key != null)
                {
                    key.SetValue("DisplayName", ProductName);
                    key.SetValue("DisplayVersion", ProductVersion);
                    key.SetValue("Publisher", "乐启享");
                    key.SetValue("InstallLocation", installDirectory);
                    key.SetValue("DisplayIcon", targetLauncher + ",0");
                    key.SetValue("UninstallString", "\"" + targetLauncher + "\" --uninstall");
                    key.SetValue("EstimatedSize", EstimateKilobytes(installDirectory), RegistryValueKind.DWord);
                    key.SetValue("NoModify", 1, RegistryValueKind.DWord);
                    key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
                }
            }

            if (!quiet)
            {
                MessageBox.Show(
                    "安装完成。\r\n\r\n桌面和开始菜单已经添加“乐启享动作教练”。",
                    ProductName,
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information
                );

                Process.Start(new ProcessStartInfo
                {
                    FileName = targetLauncher,
                    WorkingDirectory = installDirectory,
                    UseShellExecute = true
                });
            }
        }

        private static void Uninstall(bool quiet)
        {
            if (!quiet)
            {
                DialogResult answer = MessageBox.Show(
                    "确定卸载“乐启享动作教练”吗？",
                    ProductName,
                    MessageBoxButtons.YesNo,
                    MessageBoxIcon.Question
                );
                if (answer != DialogResult.Yes)
                {
                    return;
                }
            }

            string installDirectory = InstalledDirectory();
            string targetLauncher = Path.Combine(installDirectory, "PoseCoach.exe");
            string desktopShortcut = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),
                ProductName + ".lnk"
            );
            string programsDirectory = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.Programs),
                ProductName
            );

            TryDeleteFile(desktopShortcut);
            TryDeleteDirectory(programsDirectory);
            Registry.CurrentUser.DeleteSubKeyTree(UninstallKey, false);

            string cleanupScript = Path.Combine(
                Path.GetTempPath(),
                "LeqixiangPoseCoach-Uninstall-" + Guid.NewGuid().ToString("N") + ".cmd"
            );
            string script =
                "@echo off\r\n" +
                "ping 127.0.0.1 -n 3 >nul\r\n" +
                "rmdir /s /q \"" + installDirectory + "\"\r\n" +
                "del /f /q \"%~f0\"\r\n";
            File.WriteAllText(cleanupScript, script, Encoding.Default);
            Process.Start(new ProcessStartInfo
            {
                FileName = "cmd.exe",
                Arguments = "/c \"" + cleanupScript + "\"",
                CreateNoWindow = true,
                UseShellExecute = false
            });

            if (!quiet)
            {
                MessageBox.Show(
                    "已移除动作教练的安装文件和快捷方式。",
                    ProductName,
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information
                );
            }
            Application.Exit();
        }

        private static void Run()
        {
            string root = AppDomain.CurrentDomain.BaseDirectory;
            if (!File.Exists(Path.Combine(root, "index.html")))
            {
                throw new FileNotFoundException("找不到动作教练课件文件。请重新安装。");
            }

            LocalCourseServer server = LocalCourseServer.Start(root);
            string url = "http://127.0.0.1:" + server.Port + "/index.html";
            LaunchBrowser(url);
            Application.Run(new TrayContext(url, server));
        }

        private static void LaunchBrowser(string url)
        {
            string browser = FindBrowser();
            ProcessStartInfo start;
            if (!string.IsNullOrEmpty(browser))
            {
                start = new ProcessStartInfo
                {
                    FileName = browser,
                    Arguments = "--app=" + url + " --start-maximized --no-first-run",
                    UseShellExecute = false
                };
            }
            else
            {
                start = new ProcessStartInfo
                {
                    FileName = url,
                    UseShellExecute = true
                };
            }
            Process.Start(start);
        }

        private static string FindBrowser()
        {
            string[] candidates =
            {
                Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
                    @"Microsoft\Edge\Application\msedge.exe"
                ),
                Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
                    @"Microsoft\Edge\Application\msedge.exe"
                ),
                Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    @"Google\Chrome\Application\chrome.exe"
                ),
                Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
                    @"Google\Chrome\Application\chrome.exe"
                )
            };

            foreach (string candidate in candidates)
            {
                if (File.Exists(candidate))
                {
                    return candidate;
                }
            }
            return null;
        }

        private static string InstalledDirectory()
        {
            return Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "Leqixiang",
                "PoseCoach"
            );
        }

        private static void CreateShortcut(string shortcutPath, string targetPath, string workingDirectory)
        {
            Type shellType = Type.GetTypeFromProgID("WScript.Shell");
            if (shellType == null)
            {
                return;
            }

            object shell = Activator.CreateInstance(shellType);
            object shortcut = shellType.InvokeMember(
                "CreateShortcut",
                BindingFlags.InvokeMethod,
                null,
                shell,
                new object[] { shortcutPath }
            );
            Type shortcutType = shortcut.GetType();
            shortcutType.InvokeMember("TargetPath", BindingFlags.SetProperty, null, shortcut, new object[] { targetPath });
            shortcutType.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, shortcut, new object[] { workingDirectory });
            shortcutType.InvokeMember("IconLocation", BindingFlags.SetProperty, null, shortcut, new object[] { targetPath + ",0" });
            shortcutType.InvokeMember("Description", BindingFlags.SetProperty, null, shortcut, new object[] { "动作规范 AI 教练" });
            shortcutType.InvokeMember("Save", BindingFlags.InvokeMethod, null, shortcut, null);
        }

        private static void CopyDirectory(string source, string destination)
        {
            Directory.CreateDirectory(destination);
            foreach (string directory in Directory.GetDirectories(source, "*", SearchOption.AllDirectories))
            {
                string relative = directory.Substring(source.Length).TrimStart(Path.DirectorySeparatorChar);
                Directory.CreateDirectory(Path.Combine(destination, relative));
            }
            foreach (string file in Directory.GetFiles(source, "*", SearchOption.AllDirectories))
            {
                string relative = file.Substring(source.Length).TrimStart(Path.DirectorySeparatorChar);
                string target = Path.Combine(destination, relative);
                Directory.CreateDirectory(Path.GetDirectoryName(target));
                File.Copy(file, target, true);
            }
        }

        private static long EstimateKilobytes(string directory)
        {
            long bytes = 0;
            if (!Directory.Exists(directory))
            {
                return 0;
            }
            foreach (string file in Directory.GetFiles(directory, "*", SearchOption.AllDirectories))
            {
                try { bytes += new FileInfo(file).Length; } catch { }
            }
            return Math.Max(1, bytes / 1024);
        }

        private static void TryDeleteFile(string path)
        {
            try { if (File.Exists(path)) File.Delete(path); } catch { }
        }

        private static void TryDeleteDirectory(string path)
        {
            try { if (Directory.Exists(path)) Directory.Delete(path, true); } catch { }
        }
    }

    internal sealed class TrayContext : ApplicationContext
    {
        private readonly NotifyIcon tray;
        private readonly LocalCourseServer server;
        private readonly string url;

        public TrayContext(string url, LocalCourseServer server)
        {
            this.url = url;
            this.server = server;

            ContextMenuStrip menu = new ContextMenuStrip();
            menu.Items.Add("打开动作教练", null, delegate { ProgramLaunch.OpenUrl(url); });
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("退出", null, delegate { ExitApplication(); });

            tray = new NotifyIcon
            {
                Icon = SystemIcons.Application,
                Text = "乐启享动作教练",
                Visible = true,
                ContextMenuStrip = menu
            };
            tray.DoubleClick += delegate { ProgramLaunch.OpenUrl(url); };
        }

        private void ExitApplication()
        {
            tray.Visible = false;
            tray.Dispose();
            server.Stop();
            ExitThread();
        }
    }

    internal static class ProgramLaunch
    {
        public static void OpenUrl(string url)
        {
            try
            {
                Process.Start(new ProcessStartInfo { FileName = url, UseShellExecute = true });
            }
            catch
            {
                // The browser can be reopened from the course library if this fails.
            }
        }
    }

    internal sealed class LocalCourseServer
    {
        private readonly string root;
        private readonly TcpListener listener;
        private readonly Thread acceptThread;
        private volatile bool running = true;

        private LocalCourseServer(string root, TcpListener listener, int port)
        {
            this.root = Path.GetFullPath(root);
            this.listener = listener;
            Port = port;
            acceptThread = new Thread(AcceptLoop) { IsBackground = true, Name = "PoseCoachHttp" };
            acceptThread.Start();
        }

        public int Port { get; private set; }

        public static LocalCourseServer Start(string root)
        {
            for (int port = 41777; port < 41807; port++)
            {
                try
                {
                    TcpListener listener = new TcpListener(IPAddress.Loopback, port);
                    listener.Start();
                    return new LocalCourseServer(root, listener, port);
                }
                catch (SocketException)
                {
                    // Try the next port when another local server is already running.
                }
            }
            throw new InvalidOperationException("没有可用的本地端口，请关闭其他动作教练实例后重试。");
        }

        public void Stop()
        {
            running = false;
            try { listener.Stop(); } catch { }
        }

        private void AcceptLoop()
        {
            while (running)
            {
                try
                {
                    TcpClient client = listener.AcceptTcpClient();
                    ThreadPool.QueueUserWorkItem(HandleClient, client);
                }
                catch (SocketException)
                {
                    if (running) Thread.Sleep(50);
                }
                catch (ObjectDisposedException)
                {
                    return;
                }
            }
        }

        private void HandleClient(object state)
        {
            using (TcpClient client = (TcpClient)state)
            {
                try
                {
                    client.ReceiveTimeout = 5000;
                    client.SendTimeout = 15000;
                    NetworkStream stream = client.GetStream();

                    byte[] buffer = new byte[8192];
                    int total = 0;
                    while (total < buffer.Length)
                    {
                        int read = stream.Read(buffer, total, buffer.Length - total);
                        if (read <= 0) break;
                        total += read;
                        string soFar = Encoding.ASCII.GetString(buffer, 0, total);
                        if (soFar.Contains("\r\n\r\n")) break;
                    }

                    string request = Encoding.ASCII.GetString(buffer, 0, total);
                    string firstLine = request.Split(new[] { "\r\n" }, StringSplitOptions.None)[0];
                    string[] parts = firstLine.Split(' ');
                    if (parts.Length < 2)
                    {
                        WriteError(stream, 400, "Bad Request");
                        return;
                    }

                    string method = parts[0];
                    string requestTarget = parts[1];
                    string relativePath;
                    try
                    {
                        relativePath = Uri.UnescapeDataString(requestTarget.Split('?')[0]);
                    }
                    catch
                    {
                        WriteError(stream, 400, "Bad Request");
                        return;
                    }

                    if (relativePath == "/" || relativePath.Length == 0)
                    {
                        relativePath = "/index.html";
                    }

                    string rootWithSeparator = root.TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
                    string filePath = Path.GetFullPath(
                        Path.Combine(root, relativePath.TrimStart('/', '\\').Replace('/', Path.DirectorySeparatorChar))
                    );
                    if (!filePath.StartsWith(rootWithSeparator, StringComparison.OrdinalIgnoreCase))
                    {
                        WriteError(stream, 403, "Forbidden");
                        return;
                    }
                    if (!File.Exists(filePath))
                    {
                        WriteError(stream, 404, "Not Found");
                        return;
                    }

                    byte[] body = File.ReadAllBytes(filePath);
                    string contentType = ContentType(filePath);
                    string header =
                        "HTTP/1.1 200 OK\r\n" +
                        "Content-Type: " + contentType + "\r\n" +
                        "Content-Length: " + body.Length + "\r\n" +
                        "Cache-Control: no-cache\r\n" +
                        "Access-Control-Allow-Origin: *\r\n" +
                        "Connection: close\r\n\r\n";
                    byte[] headerBytes = Encoding.ASCII.GetBytes(header);
                    stream.Write(headerBytes, 0, headerBytes.Length);
                    if (!string.Equals(method, "HEAD", StringComparison.OrdinalIgnoreCase))
                    {
                        stream.Write(body, 0, body.Length);
                    }
                }
                catch
                {
                    // A browser can cancel an asset request while switching actions.
                }
            }
        }

        private static void WriteError(NetworkStream stream, int status, string message)
        {
            byte[] body = Encoding.UTF8.GetBytes(message);
            string header =
                "HTTP/1.1 " + status + " " + message + "\r\n" +
                "Content-Type: text/plain; charset=utf-8\r\n" +
                "Content-Length: " + body.Length + "\r\n" +
                "Connection: close\r\n\r\n";
            byte[] headerBytes = Encoding.ASCII.GetBytes(header);
            stream.Write(headerBytes, 0, headerBytes.Length);
            stream.Write(body, 0, body.Length);
        }

        private static string ContentType(string path)
        {
            switch (Path.GetExtension(path).ToLowerInvariant())
            {
                case ".html": return "text/html; charset=utf-8";
                case ".js": return "text/javascript; charset=utf-8";
                case ".css": return "text/css; charset=utf-8";
                case ".json": return "application/json; charset=utf-8";
                case ".wasm": return "application/wasm";
                case ".data": return "application/octet-stream";
                case ".binarypb": return "application/octet-stream";
                case ".tflite": return "application/octet-stream";
                case ".png": return "image/png";
                case ".svg": return "image/svg+xml";
                case ".txt": return "text/plain; charset=utf-8";
                default: return "application/octet-stream";
            }
        }
    }
}
