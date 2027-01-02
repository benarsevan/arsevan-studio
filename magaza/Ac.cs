// Microsoft Store paketinin açılış programı. Windows paketin içine yazdırmaz, bu yüzden programı kişinin klasörüne (ArsevanStudio) kurar ve oradan açar.
// Yapay zekâ da o klasörde çalışır: studio.cmd ve AGENTS.md ZIP'tekiyle aynı yerdedir. Windows'un kendi derleyicisiyle (C# 5) derlenir: araclar/magaza.mjs.
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

static class Ac {
  const string IZ = "program\\magaza.json";   // paketin sürümü ve özeti; en son yazılır, yarım kalan kurulum bir sonraki açılışta baştan yapılır

  static int Main() {
    Console.CancelKeyPress += delegate(object g, ConsoleCancelEventArgs o) { o.Cancel = true; };   // Ctrl+C'yi program karşılar
    try { Console.OutputEncoding = new UTF8Encoding(false); } catch (IOException) { /* çıktı dosyaya gidiyor */ }
    try {
      string kaynak = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "paket"), hedef;
      using (var kilit = new Mutex(false, "Local\\ArsevanStudioKurulum")) {
        try { kilit.WaitOne(); } catch (AbandonedMutexException) { /* önceki kurulum yarıda kapatılmış */ }
        try { hedef = HedefBul(Environment.GetEnvironmentVariable("USERPROFILE")); Kur(kaynak, hedef); } finally { kilit.ReleaseMutex(); }
      }
      return Calistir(hedef);
    } catch (Exception h) {
      if (!(h is IOException || h is UnauthorizedAccessException || h is System.ComponentModel.Win32Exception)) throw;
      Console.WriteLine("\n  ARSEVAN STUDIO\n\n  Program hazırlanamadı.\n  Açık Arsevan Studio pencerelerini kapat, en az 1 GB boş yerin var mı bak, sonra yeniden aç.\n\n  Ayrıntı: " + h.Message + "\n\n  Bu pencereyi kapatmak için bir tuşa bas.");
      if (!Console.IsInputRedirected) Console.ReadKey(true);
      return 1;
    }
  }

  /// Bizim kurduğumuz klasör veya boş bir ad. Kişinin aynı adı taşıyan klasörüne (ZIP kopyası, kaynak kod) dokunulmaz.
  static string HedefBul(string ev) {
    for (int i = 1; ; i++) {
      string yer = Path.Combine(ev, i == 1 ? "ArsevanStudio" : "ArsevanStudio-" + i);
      if (File.Exists(Path.Combine(yer, "magaza.txt")) || !Directory.Exists(yer) && !File.Exists(yer)) return yer;
    }
  }

  static void Kur(string kaynak, string hedef) {
    Directory.CreateDirectory(hedef);
    string not = Path.Combine(hedef, "magaza.txt"), iz = Path.Combine(hedef, IZ);
    if (!File.Exists(not)) File.WriteAllText(not, "Bu klasörü Microsoft Store'dan kurduğun Arsevan Studio hazırladı. Bu dosyayı silme.\r\nProgramı kaldırınca bu klasör durur, videoların silinmez.\r\n", new UTF8Encoding(true));
    bool yeni = !File.Exists(iz) || File.ReadAllText(iz) != File.ReadAllText(Path.Combine(kaynak, IZ));
    if (yeni && Acik(hedef)) return;   // açık kopyanın dosyaları altından değişmez; aşağıda o kopyaya bağlanılır, yenileme bir sonraki açılışa kalır
    if (yeni) Console.WriteLine("\n  ARSEVAN STUDIO\n\n  Program hazırlanıyor.");
    var adlar = new HashSet<string>(Directory.GetFiles(kaynak, "*", SearchOption.AllDirectories).Select(d => d.Substring(kaynak.Length + 1)), StringComparer.OrdinalIgnoreCase);
    foreach (string ad in adlar) if (ad != IZ && Gerek(ad, Path.Combine(kaynak, ad), Path.Combine(hedef, ad), yeni)) Kopyala(Path.Combine(kaynak, ad), Path.Combine(hedef, ad));
    if (!yeni) return;
    // Yeni sürümde olmayan program dosyaları silinir. "parcalar" içinde kişinin işleri ve inen dosyalar vardır, oradan yalnız eski Node.js gider.
    string program = Path.Combine(hedef, "program"), parcalar = Path.Combine(program, "parcalar") + "\\";
    foreach (string d in Dosyalar(program)) {
      string ad = d.Substring(hedef.Length + 1);
      if (ad != IZ && !adlar.Contains(ad) && (!d.StartsWith(parcalar, StringComparison.OrdinalIgnoreCase) || d.Substring(parcalar.Length).StartsWith("node-", StringComparison.OrdinalIgnoreCase))) File.Delete(d);
    }
    Kopyala(Path.Combine(kaynak, IZ), iz);
  }

  /// Klasördeki programı bir pencere veya yapay zekâ kullanıyor mu: çalışan node.exe yazmaya açılamaz.
  static bool Acik(string hedef) {
    string parcalar = Path.Combine(hedef, "program", "parcalar"); if (!Directory.Exists(parcalar)) return false;
    foreach (string k in Directory.GetDirectories(parcalar, "node-*")) {
      string node = Path.Combine(k, "node.exe"); if (!File.Exists(node)) continue;
      try { using (File.Open(node, FileMode.Open, FileAccess.Write, FileShare.ReadWrite)) { } } catch (IOException) { return true; } catch (UnauthorizedAccessException) { return true; }
    }
    return false;
  }

  /// Kısayol klasörlerin (junction) içine girmez, başka yerdeki dosya silinmesin.
  static List<string> Dosyalar(string klasor) {
    var l = new List<string>(Directory.GetFiles(klasor));
    foreach (string k in Directory.GetDirectories(klasor)) if ((File.GetAttributes(k) & FileAttributes.ReparsePoint) == 0) l.AddRange(Dosyalar(k));
    return l;
  }

  /// Eksik dosya her açılışta tamamlanır. Değişen dosya yalnız yeni sürümde yenilenir; "program" içindeki yarım dosya da yenilenir. Kişinin sahnesine hiç dokunulmaz.
  static bool Gerek(string ad, string kaynak, string hedef, bool yeni) {
    if (!File.Exists(hedef)) return true;
    if (ad.StartsWith("sahneler\\", StringComparison.OrdinalIgnoreCase)) return false;
    if (new FileInfo(kaynak).Length != new FileInfo(hedef).Length) return yeni || ad.StartsWith("program\\", StringComparison.OrdinalIgnoreCase);
    return yeni && !File.ReadAllBytes(kaynak).SequenceEqual(File.ReadAllBytes(hedef));
  }

  static void Kopyala(string kaynak, string hedef) {
    Directory.CreateDirectory(Path.GetDirectoryName(hedef));
    string yarim = hedef + ".yeni";   // kopyalama yarıda kesilirse bozuk dosya asıl adı almaz
    File.Copy(kaynak, yarim, true); File.SetAttributes(yarim, FileAttributes.Normal); File.Delete(hedef); File.Move(yarim, hedef);
  }

  /// Programı paketin dışında başlatır. İçinde başlasaydı Windows AppData'daki kayıtları pakete özel bir yere koyar, yapay zekânın çalıştırdığı studio.cmd onları göremezdi.
  static int Calistir(string klasor) {
    IntPtr boy = IntPtr.Zero; InitializeProcThreadAttributeList(IntPtr.Zero, 1, 0, ref boy);
    IntPtr liste = Marshal.AllocHGlobal(boy), ilke = Marshal.AllocHGlobal(4);
    Denetle(InitializeProcThreadAttributeList(liste, 1, 0, ref boy));
    Marshal.WriteInt32(ilke, 1);   // PROCESS_CREATION_DESKTOP_APP_BREAKAWAY_ENABLE_PROCESS_TREE
    Denetle(UpdateProcThreadAttribute(liste, 0, (IntPtr)0x20012, ilke, (IntPtr)4, IntPtr.Zero, IntPtr.Zero));   // PROC_THREAD_ATTRIBUTE_DESKTOP_APP_POLICY
    var b = new BASLANGIC(); b.cb = Marshal.SizeOf(typeof(BASLANGIC)); b.liste = liste; SUREC s;
    string cmd = Path.Combine(Environment.SystemDirectory, "cmd.exe");
    Denetle(CreateProcess(cmd, new StringBuilder("\"" + cmd + "\" /d /s /c \"\"" + Path.Combine(klasor, "Arsevan-Studio.cmd") + "\"\""), IntPtr.Zero, IntPtr.Zero, false, 0x80000, IntPtr.Zero, klasor, ref b, out s));   // EXTENDED_STARTUPINFO_PRESENT
    WaitForSingleObject(s.surec, 0xFFFFFFFF); uint kod; Denetle(GetExitCodeProcess(s.surec, out kod)); return (int)kod;
  }
  static void Denetle(bool oldu) { if (!oldu) throw new System.ComponentModel.Win32Exception(); }

  [StructLayout(LayoutKind.Sequential)] struct BASLANGIC { public int cb; public IntPtr a, masaustu, baslik; public int x, y, en, boy, enK, boyK, renk, bayrak; public short goster, ek; public IntPtr ekVeri, girdi, cikti, hata, liste; }
  [StructLayout(LayoutKind.Sequential)] struct SUREC { public IntPtr surec, is_; public int surecNo, isNo; }
  [DllImport("kernel32.dll", SetLastError = true)] static extern bool InitializeProcThreadAttributeList(IntPtr liste, int adet, int bayrak, ref IntPtr boy);
  [DllImport("kernel32.dll", SetLastError = true)] static extern bool UpdateProcThreadAttribute(IntPtr liste, uint bayrak, IntPtr ad, IntPtr deger, IntPtr boy, IntPtr eski, IntPtr eskiBoy);
  [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode, EntryPoint = "CreateProcessW")] static extern bool CreateProcess(string program, StringBuilder komut, IntPtr a, IntPtr b, bool devral, uint bayrak, IntPtr ortam, string klasor, ref BASLANGIC baslangic, out SUREC surec);
  [DllImport("kernel32.dll", SetLastError = true)] static extern uint WaitForSingleObject(IntPtr h, uint ms);
  [DllImport("kernel32.dll", SetLastError = true)] static extern bool GetExitCodeProcess(IntPtr h, out uint kod);
}
