using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;

// Enabled only in the working copy. A portable installation never scans its neighbours.
static class Workspace
{
    public static bool Enabled(string root)
    {
        return File.Exists(Path.Combine(root, "开发", "工作区模式.txt"));
    }

    static bool Linked(string path)
    {
        return (File.GetAttributes(path) & FileAttributes.ReparsePoint) != 0;
    }

    public static List<string> Refresh(Library library, List<string> warnings)
    {
        var updated = new List<string>();
        if (!Enabled(library.Root)) return updated;
        var installed = new Dictionary<string, string>();
        foreach (var dir in Directory.GetDirectories(library.Games))
        {
            if (Linked(dir) || !File.Exists(Path.Combine(dir, "game.json"))) continue;
            try
            {
                var id = library.Manifest(dir).id;
                installed[id] = installed.ContainsKey(id) ? null : dir;
            }
            catch (Exception) { /* The regular scan reports invalid installed games. */ }
        }
        var sources = new Dictionary<string, string>();
        foreach (var dir in new DirectoryInfo(library.Root).Parent.GetDirectories())
        {
            if (Linked(dir.FullName) || !File.Exists(Path.Combine(dir.FullName, "game.json"))) continue;
            try
            {
                var g = library.Manifest(dir.FullName);
                if (g.webFiles == null) continue;
                if (sources.ContainsKey(g.id))
                {
                    sources[g.id] = null;
                    warnings.Add("工作区有多个游戏使用编号 " + g.id + "，已跳过更新。");
                }
                else sources.Add(g.id, dir.FullName);
            }
            catch (Exception ex) { warnings.Add(dir.Name + " · " + ex.Message); }
        }
        foreach (var item in sources)
        {
            if (item.Value == null) continue;
            try
            {
                var g = library.Manifest(item.Value);
                string dest;
                if (!installed.TryGetValue(g.id, out dest))
                    dest = Library.LocalPath(library.Games, Path.GetFileName(item.Value));
                if (dest == null) continue;
                if (Publish(g, library, item.Value, dest)) updated.Add(g.title);
            }
            catch (Exception ex) { warnings.Add(Path.GetFileName(item.Value) + " 更新失败 · " + ex.Message); }
        }
        return updated;
    }

    static IEnumerable<string> Assets(string path)
    {
        foreach (string entry in Directory.GetFileSystemEntries(path))
        {
            if (Linked(entry)) throw new InvalidDataException("资源目录内不能使用链接。");
            if (Directory.Exists(entry))
            {
                foreach (var child in Assets(entry)) yield return child;
            }
            else yield return entry;
        }
    }

    static bool Publish(Game game, Library library, string source, string dest)
    {
        if (Directory.Exists(dest) && File.Exists(Path.Combine(dest, "game.json")))
        {
            var current = library.Manifest(dest);
            if (current.id != game.id) throw new InvalidDataException("目标文件夹属于另一个游戏。");
            if (current.version != game.version)
            {
                Version local, incoming;
                if (!Version.TryParse(current.version, out local) || !Version.TryParse(game.version, out incoming))
                    throw new InvalidDataException("请使用数字版本号，例如 1.2.0。");
                if (local > incoming) return false;
            }
        }
        else if (Directory.Exists(dest) && Assets(dest).Any())
            throw new InvalidDataException("目标文件夹中已有其他文件。");
        Library.Asset(source, game.entry, false);
        Library.Asset(source, game.cover, true);
        var files = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var name in game.webFiles) files.Add(Library.LocalPath(source, name));
        files.Add(Library.LocalPath(source, String.IsNullOrEmpty(game.entry) ? "index.html" : game.entry));
        if (!String.IsNullOrEmpty(game.cover)) files.Add(Library.LocalPath(source, game.cover));
        var assets = Library.LocalPath(source, "assets");
        if (Directory.Exists(assets)) files.UnionWith(Assets(assets));
        var manifest = Library.LocalPath(source, "game.json");
        files.Add(manifest);

        var changes = new List<KeyValuePair<string,string>>();
        foreach (var file in files.OrderBy(path => path == manifest))
        {
            var relative = file.Substring(source.Length + 1);
            var input = new FileInfo(file);
            if (!input.Exists) throw new FileNotFoundException("找不到 " + relative);
            var target = new FileInfo(Library.LocalPath(dest, relative));
            if (target.Exists && target.LastWriteTimeUtc == input.LastWriteTimeUtc && target.Length == input.Length)
            {
                // Archives and build tools can preserve timestamps across code changes.
                if (!IsCode(input.Extension) || File.ReadAllBytes(file).SequenceEqual(File.ReadAllBytes(target.FullName))) continue;
            }
            changes.Add(new KeyValuePair<string,string>(file, target.FullName));
        }
        if (changes.Count == 0) return false;
        Commit(changes);
        return true;
    }

    static bool IsCode(string extension)
    {
        switch (extension.ToLowerInvariant())
        {
            case ".js": case ".mjs": case ".css": case ".htm": case ".html": case ".json": return true;
            default: return false;
        }
    }

    // Stage all changed files first. Back up overwritten files until the manifest has been committed.
    static void Commit(List<KeyValuePair<string,string>> changes)
    {
        string token = "." + Guid.NewGuid().ToString("N");
        int completed = 0;
        try
        {
            foreach (var pair in changes)
            {
                Directory.CreateDirectory(Path.GetDirectoryName(pair.Value));
                File.Copy(pair.Key, pair.Value + token);
            }
            foreach (var pair in changes)
            {
                if (File.Exists(pair.Value)) File.Replace(pair.Value + token, pair.Value, pair.Value + token + ".bak", true);
                else File.Move(pair.Value + token, pair.Value);
                completed++;
            }
        }
        catch
        {
            for (int i = completed - 1; i >= 0; i--)
            {
                var file = changes[i].Value;
                var backup = file + token + ".bak";
                if (File.Exists(backup)) File.Replace(backup, file, null, true);
                else File.Delete(file);
            }
            throw;
        }
        finally
        {
            foreach (var pair in changes) File.Delete(pair.Value + token);
        }
        foreach (var pair in changes) File.Delete(pair.Value + token + ".bak");
    }
}
