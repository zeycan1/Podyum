# Podyum

Birden fazla AI modelinin aynı görevi **kör bir yarışta** paralel olarak
çözdüğü, kullanıcının modelleri bilmeden en iyisini seçtiği, sonra
**perde açılıp** hangi modelin hangisi olduğunun ortaya çıktığı bir araç.

Podyum, tek bir modele güvenip "acaba daha iyisi var mıydı?" sorusunu
sormak yerine, önyargısız bir karşılaştırma sunar ve zamanla
"senin görev tiplerinde hangi model gerçekten kazanıyor" verisini biriktirir.

## Nasıl çalışır

1. Bir brief gir (metin, kod, analiz — ne olursa)
2. 2-4 model **aynı anda, kör olarak** (A/B/C/D kulvarları) yarışır
3. Cevapları canlı akarken oku, birini seç
4. Perde açılır: hangi kulvarın hangi model olduğu ortaya çıkar

## Mimari — modül haritası

Her modül tek bir işten sorumlu ve komşularının **sadece sözleşmesini**
(tip/arayüz) bilir, iç detayını bilmez. Bir modülü değiştirmek istediğinde
sadece o klasöre dokunman yeterli olur.

```
core/            Paylaşılan tip tanımları + model kataloğu. Hiçbir şeye bağımlı değil.
providers/       Her AI sağlayıcısı (openai, anthropic, google, deepseek) kendi
                 dosyasında izole. index.ts tek giriş kapısı.
race-engine/     Kulvar atama (kör test) + paralel çalıştırma. providers/'ın
                 içini bilmez, sadece registry'yi çağırır.
storage/         AES-256-GCM şifreleme + SQLite erişimi (soyut Db arayüzü
                 üzerinden — DB motoru değişse apiKeys.ts/raceHistory.ts değişmez).
ui/screens/      React bileşenleri: BriefForm → RaceTrack → PodiumReveal →
                 RaceScreen (orkestratör). race-engine'i doğrudan bilmez.
ui/lib/          Client tarafı: /api/race'e bağlanıp SSE akışını RaceScreen'in
                 beklediği sözleşmeye çeviren sarmalayıcı.
api/race/        Next.js API route. Tek güvenli nokta: secret key'ler
                 SADECE burada, sunucu tarafında kullanılır.
app/page.tsx     Kompozisyon kökü. İş mantığı yok, sadece modülleri bağlar.
technocore-relay/ Podyum'un katkılarını Technocore'a (technocore.chat)
                 imzalı olarak kaydeden, opsiyonel bir modül. Diğer
                 modüllerden bağımsız — sadece storage/encryption.ts ve
                 storage/db.ts'i kullanır.
```

**Henüz yapılmadı (v2):** `stats/` — kullanıcının geçmiş seçimlerinden
"bu görev tipinde hangi model kazanıyor" istatistiği çıkaran modül.
Veri şekli (`RaceResult`, `ModelWinRate`) `core/types.ts`'te zaten hazır,
bu modül eklendiğinde başka hiçbir dosya değişmeyecek.

## Kurulum

Gereksinimler: Node.js 20+, bir SQLite dosya yolu için yazılabilir disk.

```bash
cp .env.example .env.local
npm install
```

`.env.local` içine ana şifreleme anahtarını üret ve yapıştır:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Bunu `PODYUM_MASTER_KEY` değerine yaz.

```bash
npm run dev
```

`http://localhost:3000` açılır.

## API key ekleme

Şu an ayarlar ekranı yok (MVP kapsamı dışı bırakıldı). Kendi key'lerini
eklemek için `storage/apiKeys.ts` içindeki `saveApiKey` fonksiyonunu
küçük bir script'ten çağırman yeterli:

```ts
import { saveApiKey } from "./storage/apiKeys";
await saveApiKey("demo-user", "openai", "sk-...");
await saveApiKey("demo-user", "anthropic", "sk-ant-...");
await saveApiKey("demo-user", "google", "AIza...");
await saveApiKey("demo-user", "deepseek", "sk-...");
```

Gerçek bir ayarlar ekranı sonraki bir modül olarak eklenebilir
(`ui/screens/SettingsForm.tsx` + `api/keys/route.ts`) — mevcut hiçbir
dosyaya dokunmadan.

## Technocore'a katkı kaydı (opsiyonel)

`technocore-relay/` modülü, Podyum reposunu technocore.chat'e imzalı
olarak duyurmanı sağlar (bkz. `technocore-did-starter` tutorial'ındaki
"public evidence trail" adımı). Bu modül Podyum'un çalışması için
GEREKLİ DEĞİL — sadece katkını belgelemek istersen kullanılır.

**Bir kez: kimlik oluştur**
```ts
import { createIdentity } from "./technocore-relay/did";
const did = await createIdentity("demo-user");
console.log(did); // did:key:z6Mk... — güvenli bir yere kaydet
```

**Katkıyı Technocore'a duyur**
```ts
import { publishContribution } from "./technocore-relay/publishContribution";
const record = await publishContribution(
  "demo-user",
  "https://github.com/kullanici-adin/podyum",
  "birden fazla AI modelini kör test edip karşılaştırma",
);
console.log(record); // { room, seq, did, nonce, text }
```

`record.seq` ve `record.did`, X'te paylaşırken kanıt olarak kullanılır.

⚠️ Bu modül dokümante edilmiş protokole göre yazıldı ama canlı
technocore.chat'e karşı henüz test edilmedi. İlk denemeyi düşük riskli
bir odada (`lobby`) yapıp `seq` döndüğünü doğrulaman önerilir.

## Komutlar

```bash
npm run dev         # geliştirme sunucusu
npm run build        # üretim derlemesi
npm run typecheck    # tip kontrolü
```

## Güvenlik notları

- `PODYUM_MASTER_KEY` asla commit edilmez, sadece `.env.local`'de durur.
- Kullanıcı API key'leri her zaman AES-256-GCM ile şifreli saklanır
  (`storage/encryption.ts`), düz metin hiçbir zaman diske yazılmaz.
- Secret key'ler client bundle'ına hiç girmez — sadece `api/race/route.ts`
  içinde, sunucu tarafında kullanılır.
