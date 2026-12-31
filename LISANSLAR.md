# Bağımlılıklar ve lisanslar

Arsevan Studio'nun kendi lisansı MIT'dir, metni [LICENSE](LICENSE) dosyasındadır.

## Çalışan programa giren tek paket

| Paket | Sürüm | Lisans | Nerede |
|---|---|---|---|
| @fontsource-variable/shantell-sans | 6.0.1 | OFL-1.1 | Arayüzün yazı tipi, derlenen sayfaya girer. Lisans metni dağıtılan ZIP'te `lisanslar/Shantell-Sans-OFL.txt` dosyasındadır |

Sunucu yalnız Node.js'in kendi modüllerini kullanır.

## Ayrı çalışan programlar

Node.js Arsevan-Studio.zip içinde gelir. FFmpeg ZIP'te yoktur, ilk açılışta kişinin bilgisayarına aşağıdaki adresten iner. İkisi de ayrı program olarak çalışır. Lisans metinleri `parcalar` klasöründedir.

| Program | Sürüm | Lisans | Kaynağı | Lisans metni |
|---|---|---|---|---|
| Node.js | 24.24.0, win-x64 | MIT. İçindeki OpenSSL, V8, ICU ve öbür bileşenlerin lisansları aynı dosyadadır | [nodejs.org](https://nodejs.org/dist/v24.24.0/) | `parcalar/node-24.24.0/LICENSE` |
| FFmpeg, gyan.dev "essentials" derlemesi | 9.1 | GPL-3.0. x264 gibi GPL bileşenler içerir | [github.com/GyanD/codexffmpeg](https://github.com/GyanD/codexffmpeg/releases/tag/9.1) | `parcalar/ffmpeg-9.1/LICENSE` |

Şu iki parça yalnız kişi onaylarsa iner. Program onayı "Konuşmamdan altyazı çıkar" düğmesinde, yapay zekâ ise ilk sesi yazıya dökmeden önce sorar:

| Parça | Sürüm | Lisans | Nereden iner | Nerede durur |
|---|---|---|---|---|
| whisper.cpp | b5907, win-x64 | MIT | [github.com/ggml-org/whisper.cpp](https://github.com/ggml-org/whisper.cpp/releases/tag/b5907) | `parcalar/whisper-b5907` |
| Whisper "small" dil dosyası (ggml, q5_1) | small-q5_1 | MIT | [huggingface.co/ggerganov/whisper.cpp](https://huggingface.co/ggerganov/whisper.cpp) | `parcalar/whisper-b5907/dil.bin` |

whisper.cpp ve Whisper dil dosyasının lisans metni:

```
MIT License

whisper.cpp: Copyright (c) 2023-2026 The ggml authors
Whisper dil dosyası: Copyright (c) 2022 OpenAI

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

FFmpeg'in kaynak kodu: [FFmpeg 74e4393595](https://github.com/FFmpeg/FFmpeg/commit/74e4393595). Derlemenin ayrıntıları: [gyan.dev/ffmpeg/builds](https://www.gyan.dev/ffmpeg/builds/).

## Bu depo için hazırlanan içerik

Hazır kahramanlar (`kahramanlar/`) ve hazır mekânlar (`src/cizim/mekan/`): ChatGPT görsel aracıyla, Arsevan'ın ChatGPT hesabında çizildi.

Programın odası (`src/cizim/paket/`), arayüzün mürekkep çizgileri (`src/cizim/murekkep.ts`) ve örnek sesler (`ornek/`) kodla üretildi. Başka bir yerden alınmadı.

`src/rig/paket/` ayrı hazırlanan karakter motoru 1.0.0 paketidir. Bu proje için yazıldı; üçüncü taraf kod ve npm paketi içermez. İki paket de programla aynı MIT lisansındadır.

## Servis simgeleri

"Bağlantılar" sayfasındaki servis simgelerinin çizgileri (`src/ekranlar/simge.ts`) [LobeHub Icons](https://github.com/lobehub/lobe-icons) 1.107.0 paketinden alındı. Paket MIT lisanslıdır, Copyright (c) 2023 LobeHub. Simgeler kendi şirketlerinin markasıdır, burada yalnız hangi servisin bağlandığını gösterir.

## Geliştirme ve derleme paketleri

| Paket | Sürüm | Lisans |
|---|---|---|
| @fontsource-variable/shantell-sans | 6.0.1 | OFL-1.1 |
| @jridgewell/sourcemap-codec | 1.6.0 | MIT |
| @oxc-project/types | 0.163.0 | MIT |
| @rolldown/binding-android-arm-eabi (isteğe bağlı) | 1.5.1 | MIT |
| @rolldown/binding-android-arm64 (isteğe bağlı) | 1.5.1 | MIT |
| @rolldown/binding-darwin-arm64 (isteğe bağlı) | 1.5.1 | MIT |
| @rolldown/binding-darwin-x64 (isteğe bağlı) | 1.5.1 | MIT |
| @rolldown/binding-freebsd-x64 (isteğe bağlı) | 1.5.1 | MIT |
| @rolldown/binding-linux-arm-gnueabihf (isteğe bağlı) | 1.5.1 | MIT |
| @rolldown/binding-linux-arm64-gnu (isteğe bağlı) | 1.5.1 | MIT |
| @rolldown/binding-linux-arm64-musl (isteğe bağlı) | 1.5.1 | MIT |
| @rolldown/binding-linux-ppc64-gnu (isteğe bağlı) | 1.5.1 | MIT |
| @rolldown/binding-linux-s390x-gnu (isteğe bağlı) | 1.5.1 | MIT |
| @rolldown/binding-linux-x64-gnu (isteğe bağlı) | 1.5.1 | MIT |
| @rolldown/binding-linux-x64-musl (isteğe bağlı) | 1.5.1 | MIT |
| @rolldown/binding-openharmony-arm64 (isteğe bağlı) | 1.5.1 | MIT |
| @rolldown/binding-wasm32-wasi (isteğe bağlı) | 1.5.1 | MIT |
| @rolldown/binding-win32-arm64-msvc (isteğe bağlı) | 1.5.1 | MIT |
| @rolldown/binding-win32-x64-msvc (isteğe bağlı) | 1.5.1 | MIT |
| @rolldown/pluginutils | 1.1.2 | MIT |
| @standard-schema/spec | 1.1.0 | MIT |
| @types/chai | 5.2.3 | MIT |
| @types/deep-eql | 4.0.2 | MIT |
| @types/estree | 1.0.11 | MIT |
| @types/node | 24.19.5 | MIT |
| @vitest/expect | 4.1.12 | MIT |
| @vitest/mocker | 4.1.12 | MIT |
| @vitest/pretty-format | 4.1.12 | MIT |
| @vitest/runner | 4.1.12 | MIT |
| @vitest/snapshot | 4.1.12 | MIT |
| @vitest/spy | 4.1.12 | MIT |
| @vitest/utils | 4.1.12 | MIT |
| assertion-error | 2.0.1 | MIT |
| chai | 6.3.0 | MIT |
| convert-source-map | 2.0.0 | MIT |
| detect-libc | 2.1.2 | Apache-2.0 |
| es-module-lexer | 2.3.2 | MIT |
| estree-walker | 3.0.3 | MIT |
| expect-type | 1.4.0 | Apache-2.0 |
| fdir | 6.5.0 | MIT |
| fsevents (isteğe bağlı) | 2.3.3 | MIT |
| lightningcss | 1.33.0 | MPL-2.0 |
| lightningcss-android-arm64 (isteğe bağlı) | 1.33.0 | MPL-2.0 |
| lightningcss-darwin-arm64 (isteğe bağlı) | 1.33.0 | MPL-2.0 |
| lightningcss-darwin-x64 (isteğe bağlı) | 1.33.0 | MPL-2.0 |
| lightningcss-freebsd-x64 (isteğe bağlı) | 1.33.0 | MPL-2.0 |
| lightningcss-linux-arm-gnueabihf (isteğe bağlı) | 1.33.0 | MPL-2.0 |
| lightningcss-linux-arm64-gnu (isteğe bağlı) | 1.33.0 | MPL-2.0 |
| lightningcss-linux-arm64-musl (isteğe bağlı) | 1.33.0 | MPL-2.0 |
| lightningcss-linux-x64-gnu (isteğe bağlı) | 1.33.0 | MPL-2.0 |
| lightningcss-linux-x64-musl (isteğe bağlı) | 1.33.0 | MPL-2.0 |
| lightningcss-win32-arm64-msvc (isteğe bağlı) | 1.33.0 | MPL-2.0 |
| lightningcss-win32-x64-msvc (isteğe bağlı) | 1.33.0 | MPL-2.0 |
| magic-string | 0.30.21 | MIT |
| nanoid | 3.3.20 | MIT |
| napi-windows-process-start-time (isteğe bağlı) | 0.1.0 | MIT |
| obug | 2.2.1 | MIT |
| pathe | 2.0.3 | MIT |
| picocolors | 1.1.1 | ISC |
| picomatch | 4.0.7 | MIT |
| playwright-core | 1.66.1 | Apache-2.0 |
| postcss | 8.5.35 | MIT |
| rolldown | 1.5.1 | MIT |
| siginfo | 2.0.0 | ISC |
| source-map-js | 1.3.0 | BSD-3-Clause |
| stackback | 0.0.2 | MIT |
| std-env | 4.3.0 | MIT |
| tinybench | 2.9.0 | MIT |
| tinyexec | 1.6.0 | MIT |
| tinyglobby | 0.2.17 | MIT |
| tinyrainbow | 3.2.1 | MIT |
| typescript | 5.9.3 | Apache-2.0 |
| undici-types | 7.24.6 | MIT |
| vite | 8.4.5 | MIT |
| vitest | 4.1.12 | MIT |
| why-is-node-running | 2.3.0 | MIT |
