# Beyblade Live

TikTok LIVE için etkileşimli oyun: izleyiciler sohbete **KIRMIZI** ya da **MAVİ** yazarak takım seçer,
hediye ve yorumlarla takımlarının topacını hızlandırır. Tur sonunda hızı yüksek olan kazanır.

## Gereksinimler
- Node.js, Docker Desktop (Redis ve PostgreSQL için)
- Windows'ta yayın: TikTok LIVE Studio

## Kurulum
```powershell
copy .env.example .env   # şifreyi değiştir, TIKTOK_USERNAME'i doldur
npm install
```

## Çalıştırma
Docker Desktop açıkken, tek komut:

| Komut | Ne yapar |
|---|---|
| `npm run dev` | Hepsini **simülatörle** başlatır (test için) |
| `npm run live` | Hepsini **gerçek TikTok yayınına** bağlı başlatır (`.env`'deki `TIKTOK_USERNAME`) |

Durdurmak için `Ctrl+C`.

| Adres | |
|---|---|
| http://127.0.0.1:5173 | Admin paneli (tur, ayarlar, simülatör) |
| http://127.0.0.1:5174 | Overlay (LIVE Studio'ya bu eklenir, 1080×1920) |

## Yapı
| Klasör | Görevi |
|---|---|
| `apps/ingest` | TikTok ya da simülatörden olayları alıp Redis Stream'e yazar |
| `apps/game-server` | Oyun motoru, REST + Socket.IO, Redis ve PostgreSQL |
| `apps/overlay` | PixiJS yayın ekranı |
| `apps/admin` | React yönetim paneli |
| `packages/shared` | Ortak tipler |

## Test
```powershell
npm run build -w @beyblade/shared
npm test -w @beyblade/game-server
npm test -w @beyblade/ingest
```
