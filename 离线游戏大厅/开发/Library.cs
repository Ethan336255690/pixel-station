using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;

// A game's stable id, not its display name or folder, owns the save slot.
sealed class Game
{
    public string id, title, subtitle, genre, version, intro, description, guide, entry, cover;
    public string[] tags, webFiles;
    public bool achievements;
    public int apiVersion;
    public object progress;
}

sealed class Slot
{
    public string game, summary;
    public bool resumable;
    public long updated;
    public int earned, total;
    public object data;
    // The combat snapshot uses traversal order for shared references.
    public string original;
}

sealed class Library
{
    public readonly string Games, Saves, Root;
    public readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = 16 * 1024 * 1024 };
    readonly Dictionary<string, Game> games = new Dictionary<string, Game>();
    string active;
    bool recovered;

    public Library(string root)
    {
        Root = root;
        Games = Path.Combine(root, "内容", "游戏");
        Saves = Path.Combine(root, "存档");
        Directory.CreateDirectory(Games);
        Directory.CreateDirectory(Saves);
    }

    public Game Manifest(string dir)
    {
        var file = LocalPath(dir, "game.json");
        var g = Json.Deserialize<Game>(File.ReadAllText(file));
        if (g == null || !Regex.IsMatch(g.id ?? "", @"\A[a-z][a-z0-9-]{0,63}\z") ||
            Regex.IsMatch(g.id, @"^(con|prn|aux|nul|com[0-9]|lpt[0-9])$") || String.IsNullOrWhiteSpace(g.title))
            throw new InvalidDataException("请检查 game.json 中的 id 和 title。");
        if (g.apiVersion != 0 && g.apiVersion != 1) throw new InvalidDataException("不支持此接口版本。");
        return g;
    }

    // Validate both the source and the destination, including every nested directory.
    public static string LocalPath(string dir, string relative)
    {
        if (String.IsNullOrWhiteSpace(relative)) throw new InvalidDataException("缺少文件路径。");
        relative = relative.Replace('\\', '/');
        if (relative.StartsWith("./")) relative = relative.Substring(2);
        var path = dir;
        foreach (var part in relative.Split('/'))
        {
            if (part.Length == 0 || part.EndsWith(".") || part.EndsWith(" ") ||
                part.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0)
                throw new InvalidDataException("请使用游戏文件夹内的相对路径。");
            path = Path.Combine(path, part);
            if ((File.Exists(path) || Directory.Exists(path)) && (File.GetAttributes(path) & FileAttributes.ReparsePoint) != 0)
                throw new InvalidDataException("请使用实际文件，不能使用目录链接。");
        }
        return path;
    }

    public static string Asset(string dir, string relative, bool cover)
    {
        if (cover && String.IsNullOrEmpty(relative)) return null;
        if (String.IsNullOrEmpty(relative)) relative = "index.html";
        var path = LocalPath(dir, relative);
        if (!File.Exists(path) || !Regex.IsMatch(path, cover ? @"\.(webp|png|jpg|jpeg|gif|svg)$" : @"\.html?$", RegexOptions.IgnoreCase))
            throw new InvalidDataException(cover ? "请检查封面图片。" : "请检查 HTML 入口。");
        var parts = path.Substring(dir.Length + 1).Split(Path.DirectorySeparatorChar);
        return "../游戏/" + Uri.EscapeDataString(Path.GetFileName(dir)) + "/" +
            String.Join("/", parts.Select(Uri.EscapeDataString)) + "?v=" + File.GetLastWriteTimeUtc(path).Ticks;
    }

    public object Scan()
    {
        if (active != null) throw new InvalidOperationException("请先退出游戏。");
        games.Clear();
        var warnings = new List<string>();
        var updated = Workspace.Refresh(this, warnings);
        var ids = new HashSet<string>();
        foreach (string dir in Directory.GetDirectories(Games).OrderBy(p => p, StringComparer.Ordinal))
        {
            try
            {
                if ((File.GetAttributes(dir) & FileAttributes.ReparsePoint) != 0) continue;
                var file = Path.Combine(dir, "game.json");
                if (!File.Exists(file)) { warnings.Add(Path.GetFileName(dir) + " 缺少 game.json"); continue; }
                var g = Manifest(dir);
                g.entry = Asset(dir, g.entry, false);
                g.cover = Asset(dir, g.cover, true);
                if (!ids.Add(g.id))
                {
                    games.Remove(g.id);
                    throw new InvalidDataException("编号 " + g.id + " 重复，请给每款游戏设置唯一的 id。");
                }
                g.progress = null;
                games.Add(g.id, g);
                if (g.apiVersion == 0) continue;
                bool fallback;
                var slot = Read(g.id, out fallback);
                if (slot != null) g.progress = new { slot.summary, slot.updated, slot.resumable, slot.earned, slot.total, fallback };
            }
            catch (Exception ex) { warnings.Add(Path.GetFileName(dir) + " · " + ex.Message); }
        }
        return new { games = games.Values.ToArray(), warnings, updated, workspace = Workspace.Enabled(Root) };
    }

    Slot Parse(string id, string content)
    {
        var slot = Json.Deserialize<Slot>(content);
        if (slot == null || slot.game != id || slot.data == null || slot.updated <= 0 || slot.updated > 8640000000000000L || slot.summary == null)
            throw new InvalidDataException("存档格式有误。");
        slot.original = content;
        return slot;
    }

    Slot Read(string id, out bool fallback)
    {
        var dir = Path.Combine(Saves, id);
        fallback = false;
        bool damaged = false;
        foreach (var name in new [] { "save.json", "backup.json" })
        {
            var file = Path.Combine(dir, name);
            if (!File.Exists(file)) continue;
            try
            {
                var slot = Parse(id, File.ReadAllText(file));
                fallback = name == "backup.json";
                return slot;
            }
            catch (Exception) { damaged = true; }
        }
        if (damaged) throw new InvalidDataException("存档和备份均无法读取。已保留原文件，请检查存档目录。");
        return null;
    }

    public object Open(string id)
    {
        Game g;
        if (active == null) Scan();
        if (active != null || !games.TryGetValue(id, out g)) throw new InvalidOperationException("请刷新游戏库。");
        var slot = g.apiVersion == 1 ? Read(id, out recovered) : null;
        active = id;
        return new { game = g, content = slot == null ? null : slot.original, fallback = slot != null && recovered };
    }

    public void Save(string id, string content)
    {
        if (active == null || active != id || games[id].apiVersion != 1)
            throw new InvalidOperationException("当前游戏无法写入此存档。");
        Parse(id, content);
        var dir = Path.Combine(Saves, id);
        Directory.CreateDirectory(dir);
        var file = Path.Combine(dir, "save.json");
        var temp = Path.Combine(dir, "save.tmp");
        var previous = Path.Combine(dir, recovered ? "damaged.json" : "backup.json");
        var bytes = Encoding.UTF8.GetBytes(content);
        using (var stream = new FileStream(temp, FileMode.Create, FileAccess.Write, FileShare.None))
        {
            stream.Write(bytes, 0, bytes.Length);
            stream.Flush(true);
        }
        if (File.Exists(file)) File.Replace(temp, file, previous, true);
        else File.Move(temp, file);
        recovered = false;
    }

    public string Export(string id, string content)
    {
        if (active == null || active != id) throw new InvalidOperationException("游戏已退出。");
        var dir = Path.Combine(Saves, id, "导出");
        Directory.CreateDirectory(dir);
        var name = id + "-" + DateTime.Now.ToString("yyyyMMdd-HHmmss-fff") + ".json";
        var bytes = Encoding.UTF8.GetBytes(content);
        using (var stream = new FileStream(Path.Combine(dir, name), FileMode.CreateNew))
            stream.Write(bytes, 0, bytes.Length);
        return Path.Combine("存档", id, "导出", name);
    }

    public void Leave() { active = null; }
}
