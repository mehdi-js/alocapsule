# راهنمای استقرار الو کپسول (production)

استقرار با Docker Compose روی یک سرور لینوکسی (VPS ایران). همه‌چیز — دیتابیس، اپلیکیشن، jobهای دوره‌ای، بکاپ روزانه و HTTPS خودکار — در `docker-compose.prod.yml` است.

| سرویس      | کار                                                                       |
| ---------- | ------------------------------------------------------------------------- |
| `postgres` | PostgreSQL 16 (پورتی روی میزبان باز نمی‌کند)                              |
| `migrate`  | `prisma migrate deploy` — یک‌بار پیش از `app`، در هر `up`                 |
| `app`      | Next.js (خروجی standalone، کاربر غیر root، healthcheck روی `/api/health`) |
| `jobs`     | بازسازی کش پس از راه‌اندازی + jobهای دوره‌ای (پایین‌تر)                   |
| `backup`   | بکاپ روزانه‌ی دیتابیس و فایل‌ها، نگهداری ۱۴ روز                           |
| `caddy`    | HTTPS خودکار (Let's Encrypt) و reverse proxy                              |

Volumeها: `pgdata` (دیتابیس)، `uploads` (تصاویر محصول)، `private_files` (رسیدهای پرداخت — خصوصی)، `caddy_data` (گواهی‌ها). بکاپ‌ها روی میزبان در `BACKUP_PATH` (پیش‌فرض `./backups`).

---

## ۱) پیش‌نیازها

- سرور لینوکس با حداقل ۲ گیگ رم و ۲۰ گیگ دیسک
- Docker Engine 24+ و Docker Compose v2 (`docker compose version`)
- دامنه با رکورد A به IP سرور و پورت‌های ۸۰ و ۴۴۳ باز
- الگوهای پیامک تأییدشده در پنل ملی پیامک (بخش ۷.۶ سند) و IP سرور در whitelist پنل (خطای `-109`)

### نکات شبکه‌ی ایران

- **Docker Hub** از سرور ایران معمولاً در دسترس نیست. یک میرور رجیستری تنظیم کنید (آدرس را از میزبان خود بگیرید) در `/etc/docker/daemon.json`:
  ```json
  { "registry-mirrors": ["https://<آدرس-میرور-داکر>"] }
  ```
  سپس `sudo systemctl restart docker`.
- **npm**: اگر `registry.npmjs.org` در دسترس نیست، `NPM_REGISTRY` را در `.env.production` روی میرور بگذارید.
- **Alpine (apk)**: اگر `cdn.alpinelinux.org` در دسترس نیست (سرور داخل ایران)، build روی `apk add` معلق می‌ماند. compose تولید به‌طور پیش‌فرض از میرور آروان‌کلاد (`ALPINE_MIRROR`) استفاده می‌کند؛ برای میرور دیگر `ALPINE_MIRROR=<آدرس تا /alpine>` را در `.env.production` بگذارید.
- **Prisma**: اگر دانلود موتورها (`binaries.prisma.sh`) خطا داد، `PRISMA_ENGINES_MIRROR` را تنظیم کنید.
- اگر ساخت ایمیج روی سرور ممکن نیست، ایمیج‌ها (`alocapsule-app`، `alocapsule-tools`) را جای دیگری بسازید و با `docker save | ssh … docker load` منتقل کنید.

## ۲) نصب اولیه

```bash
git clone <مخزن> alocapsule && cd alocapsule
cp .env.production.example .env.production
nano .env.production          # همه‌ی مقادیر را پر کنید (بخش ۳)

docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

همین یک دستور: ایمیج‌ها را می‌سازد، migrationها را اعمال می‌کند (سرویس `migrate`)، اپ را بالا می‌آورد و گواهی HTTPS را می‌گیرد. وضعیت:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production ps
curl https://<دامنه>/api/health        # {"status":"ok","database":"ok",…}
```

داده‌ی اولیه (ادمین = `ADMIN_SEED_PHONE`، دسته‌ها، ۴ محصول **نمونه**، کارت بانکی **نمونه**، روش‌های ارسال پیک و تحویل حضوری با هزینه‌ی نمونه، کلیدهای تنظیمات) — **فقط یک‌بار**. پیش از انتشار همه‌ی داده‌ی نمونه باید با داده‌ی واقعی جایگزین شود:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production run --rm migrate npm run db:seed
docker compose -f docker-compose.prod.yml --env-file .env.production restart jobs   # بازسازی کش صفحات
```

> seed تکرارپذیر است ولی تنظیمات، کارت و روش‌های ارسالِ ویرایش‌شده در ادمین را بازنویسی نمی‌کند.

برای کوتاه‌شدن دستورها می‌توانید یک alias بسازید:

```bash
alias dc='docker compose -f docker-compose.prod.yml --env-file .env.production'
```

## ۳) متغیرهای `.env.production`

| متغیر                                                 | توضیح                                                                                                           |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `DOMAIN` / `NEXT_PUBLIC_SITE_URL`                     | دامنه و آدرس کامل سایت (`https://…`). `NEXT_PUBLIC_SITE_URL` هنگام build داخل کد می‌رود                         |
| `POSTGRES_PASSWORD`                                   | رمز قوی تصادفی (`openssl rand -base64 32 \| tr -d '/+='`)                                                       |
| `AUTH_SECRET`                                         | حداقل ۳۲ کاراکتر تصادفی؛ تغییرش همه را از حساب خارج می‌کند                                                      |
| `REVALIDATE_SECRET`                                   | حداقل ۳۲ کاراکتر؛ کلید `/api/revalidate` (بازسازی کش صفحات)                                                     |
| `SMS_PROVIDER=melipayamak`، `MELIPAYAMAK_*`           | از «تنظیمات ← اتصال‌ها و سرور» در پنل هم قابل تنظیم است (مقدم بر .env)؛ در production حالت `console` خطا می‌دهد |
| `SMS_PATTERN_*`                                       | شناسه‌ی الگوها؛ از «مدیریت ← پیامک‌ها ← متن و الگو» هم قابل بازنویسی است                                        |
| `STORAGE_DRIVER`، `S3_*`                              | `local` (volume) یا `s3` برای تصاویر محصول؛ رسیدها همیشه روی volume خصوصی‌اند                                   |
| `BACKUP_PATH`، `BACKUP_HOUR`، `BACKUP_RETENTION_DAYS` | محل، ساعت (تهران) و مدت نگهداری بکاپ                                                                            |
| `ALLOW_INDEXING`                                      | فقط `true` سایت را برای گوگل باز می‌کند؛ پیش‌فرض `false` (بخش ۱۲). تغییرش `up -d --build` لازم دارد             |

## ۴) پس از اولین استقرار (چک‌لیست)

1. با `ADMIN_SEED_PHONE` وارد `https://<دامنه>/admin` شوید: کد با پیامک می‌آید و بلافاصله باید رمز عبور تعیین کنید. اگر پنل پیامک هنوز آماده نیست، رمز را از روی سرور بگذارید (بخش ۸) و با رمز وارد شوید.
2. **تنظیمات ← کارت‌های بانکی**: کارت نمونه را با کارت واقعی شرکت عوض کنید.
3. **تنظیمات ← روش‌های ارسال** و **عمومی** (تلفن، نشانی، شبکه‌های اجتماعی، نوار اعتماد، آمار).
4. **پیامک‌ها ← متن و الگو**: متن هر پیامک (از جمله کد ورود) را در پنل ملی پیامک ← وب‌سرویس خدماتی ثبت کنید؛ پس از تأیید، همان متن و **ترتیب متغیرها** (`{0}`، `{1}`، …) را در این صفحه بگذارید، شناسه‌ی الگو (bodyId) را وارد کنید و **شماره‌ی مدیر** را برای پیامک‌های «رسید جدید» و «پرداخت با کیف پول» تعیین کنید. هر تغییر بعدی ملی پیامک هم فقط همین‌جا اعمال می‌شود.
5. محصولات را کامل کنید (متغیر وزن/قیمت، تصاویر واقعی با متن جایگزین) و فعال کنید.
6. یک سفارش آزمایشی کامل: ثبت ← پیامک ← رسید ← تأیید ← پیامک ← ارسال با کد رهگیری.
7. `dc exec jobs npm run -s check:finance` باید همه‌جا ✔ بدهد.

## ۵) به‌روزرسانی نسخه

```bash
git pull
dc up -d --build        # migrationهای تازه خودکار اجرا می‌شوند؛ jobs کش را بازسازی می‌کند
dc image prune -f
```

پیش از به‌روزرسانی‌های مهم یک بکاپ دستی بگیرید (بخش ۷).

## ۶) jobهای دوره‌ای (cron)

سرویس `jobs` خودش زمان‌بندی دارد (`scripts/ops/jobs-loop.sh`) و به cron میزبان نیازی نیست:

| زمان        | دستور                             | کار                                                                              |
| ----------- | --------------------------------- | -------------------------------------------------------------------------------- |
| هنگام شروع  | `POST /api/revalidate`            | بازسازی کش صفحات (build بدون دیتابیس انجام می‌شود)                               |
| هر ۱۰ دقیقه | `npm run job:retry-notifications` | تلاش دوباره‌ی پیامک‌های ناموفق (حداکثر ۳ تلاش)                                   |
| هر ساعت     | `npm run job:expire-orders`       | لغو سفارش‌های پرداخت‌نشده/رسید ردشده‌ی بدون تغییر در ۷۲ ساعت + آزادسازی کد تخفیف |
| هر ۲۴ ساعت  | `npm run check:finance`           | بررسی سلامت مالی (ledger کیف پول، مصرف کدها، فرمول مبلغ، پرداخت‌ها)              |

اگر ترجیح می‌دهید با cron میزبان اجرا کنید، سرویس `jobs` را حذف و این‌ها را در `crontab -e` بگذارید:

```cron
*/10 * * * * cd /path/alocapsule && docker compose -f docker-compose.prod.yml --env-file .env.production run --rm migrate npm run -s job:retry-notifications
7 * * * *    cd /path/alocapsule && docker compose -f docker-compose.prod.yml --env-file .env.production run --rm migrate npm run -s job:expire-orders
30 4 * * *   cd /path/alocapsule && docker compose -f docker-compose.prod.yml --env-file .env.production run --rm migrate npm run -s check:finance
```

## ۷) بکاپ و بازگردانی

سرویس `backup` هر روز ساعت `BACKUP_HOUR` (تهران) دو فایل در `BACKUP_PATH` می‌سازد و نسخه‌های قدیمی‌تر از `BACKUP_RETENTION_DAYS` روز را حذف می‌کند:

- `db-YYYYMMDD-HHMMSS.dump` — دیتابیس (`pg_dump -Fc`)
- `files-YYYYMMDD-HHMMSS.tar.gz` — تصاویر محصول و رسیدهای خصوصی

**بکاپ دستی:**

```bash
dc exec backup sh /scripts/backup.sh
```

**بازگردانی** (⚠️ دیتابیس فعلی بازنویسی می‌شود):

```bash
dc stop alocapsule-app jobs caddy
dc exec backup sh /scripts/restore.sh /backups/db-XXXX.dump /backups/files-XXXX.tar.gz
dc start alocapsule-app jobs caddy       # jobs کش صفحات را بازسازی می‌کند
dc exec jobs npm run -s check:finance
```

**نسخه‌ی خارج از سرور:** بکاپ روی همان سرور در برابر خرابی دیسک یا از دست رفتن سرور محافظت نمی‌کند. روزانه یک نسخه به جای دیگری منتقل کنید، مثلاً از یک سرور دیگر:

```bash
rsync -az --delete user@server:/path/alocapsule/backups/ /mnt/alocapsule-backups/
```

**آزمون بازگردانی:** دست‌کم ماهی یک‌بار آخرین بکاپ را روی یک سرور/پروژه‌ی جدا بازگردانی و سایت را بررسی کنید. (این روند در فاز ۱۳ روی یک پشته‌ی آزمایشی کامل انجام و تأیید شد.)

## ۸) بازیابی رمز عبور (بدون پیامک)

ورود با رمز عبور یا کد پیامکی ممکن است. اگر پیامک در دسترس نیست و کاربری (مثلاً ادمین) رمزش را فراموش کرده، روی سرور:

```bash
dc run --rm migrate npm run -s user:set-password -- 09123456789
```

رمز دو بار پرسیده می‌شود (نمایش داده نمی‌شود و در history شل نمی‌ماند) و همه‌ی نشست‌های آن کاربر باطل می‌شود.

## ۹) پایش و لاگ

- سلامت: `GET /api/health` ⇒ ۲۰۰ یا ۵۰۳ (برای مانیتورینگ بیرونی مثل UptimeRobot)
- لاگ‌ها JSON یک‌خطی‌اند (`time`، `level`، `event`، …):
  ```bash
  dc logs -f alocapsule-app                 # خطاهای درخواست‌ها: event=request_failed
  dc logs jobs | grep finance    # نتیجه‌ی بررسی مالی روزانه
  dc logs backup                 # backup_done / backup_failed
  ```
- پیامک‌های ناموفق: «مدیریت ← پیامک‌ها» (با علت خطای ملی پیامک).

## ۱۰) امنیت

- فایروال: فقط ۲۲، ۸۰ و ۴۴۳ (`ufw allow 22,80,443/tcp && ufw enable`). Postgres و alocapsule-app پورتی روی میزبان باز نمی‌کنند.
- `.env.production` و پوشه‌ی `backups` را فقط برای root قابل خواندن کنید (`chmod 600 .env.production`).
- سرآیندهای امنیتی (CSP، HSTS، X-Frame-Options، …) در `next.config.ts` تنظیم شده‌اند.
- محدودیت تلاش OTP، رمز عبور و کد تخفیف بر اساس IP (و شماره) است. Caddy هدر `X-Forwarded-For` را خودش می‌سازد؛ اگر CDN (مثل آروان) جلوی سرور است، در `Caddyfile` بخش `trusted_proxies` را با بازه‌ی IP آن CDN تنظیم کنید تا IP واقعی کاربر به اپ برسد.
- اگر TLS را CDN/میزبان می‌دهد، سرویس `caddy` را حذف و پورت `alocapsule-app:3000` را فقط برای همان پروکسی باز کنید.

## ۱۱) عیب‌یابی

| نشانه                                        | علت/راه‌حل                                                                                 |
| -------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `migrate` با خطا تمام می‌شود                 | `dc logs migrate`؛ رمز دیتابیس یا اتصال                                                    |
| گواهی HTTPS گرفته نمی‌شود                    | DNS دامنه و باز بودن ۸۰/۴۴۳؛ `dc logs caddy`                                               |
| صفحه‌ی اصلی بدون محصول پس از استقرار         | کش بازسازی نشده: `dc restart jobs` (یا `REVALIDATE_SECRET` خالی است)                       |
| پیامک نمی‌رسد                                | «مدیریت ← پیامک‌ها»: کد `0` نام کاربری/رمز، `-109` IP در whitelist نیست، `-4` شناسه‌ی الگو |
| مشتری نمی‌تواند کارت به کارت بپردازد         | «تنظیمات ← کارت‌های بانکی»: دست‌کم یک کارت فعال                                            |
| ادمین رمز را فراموش کرده و پیامک کار نمی‌کند | بخش ۸: `user:set-password` روی سرور                                                        |

## ۱۲) سئو و انتشار برای گوگل

### باز کردن سایت برای گوگل (`ALLOW_INDEXING`)

تا وقتی `ALLOW_INDEXING=true` نیست، `robots.txt` کل سایت را می‌بندد، همه‌ی صفحات `noindex, nofollow` دارند و داشبورد پنل بنر قرمز «سایت برای گوگل بسته است» نشان می‌دهد. این عمدی است تا نسخه‌ی نیمه‌کاره یا سرور تست ایندکس نشود.

وقتی چک‌لیست پایین کامل شد، در `.env.production`:

```env
ALLOW_INDEXING=true
```

و **با `--build`** بالا بیاورید (صفحه‌ی اصلی هنگام build پیش‌رندر می‌شود و مقدار باید در build هم برسد):

```bash
dc up -d --build
```

روی هر سرور تست یا staging همیشه `false` بماند.

### دسترسی گوگل‌بات از خارج ایران (مهم)

گوگل‌بات از IPهای خارج از ایران می‌خزد. اگر فایروال سرور، آروان‌کلاد (CDN/امنیت ابری) یا هر میزبانی ترافیک خارجی را ببندد یا به آن چالش جاوااسکریپت/کپچا نشان دهد، صفحات از گوگل حذف می‌شوند.

- در پنل آروان: **geo-block** برای کشورهای خارجی فعال نباشد و حالت‌هایی مثل «چالش JS / حالت زیر حمله» برای همه‌ی بازدیدکننده‌ها روشن نماند (در صورت نیاز فقط موقت).
- آزمون از یک سرور یا ابزار آنلاین **خارج از ایران** (نه از خود سرور):

```bash
curl -sS -A "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" -o /dev/null -w "%{http_code}\n" https://<دامنه>/
curl -sS -A "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" https://<دامنه>/ | grep -o "<title>[^<]*"
```

باید `200` و عنوان واقعی صفحه برگردد (نه صفحه‌ی چالش یا خطا).

### یک دامنه‌ی canonical

- آدرس اصلی **بدون www و با HTTPS** است (همان `NEXT_PUBLIC_SITE_URL`). Caddy خودش HTTP را به HTTPS و `www.<دامنه>` را با 301 به دامنه‌ی اصلی می‌برد (`Caddyfile`). برای www یک رکورد A (همان IP) بسازید یا بلوک www را از `Caddyfile` حذف کنید.
- اگر TLS را CDN آروان می‌دهد، همین دو ریدایرکت را در تنظیمات آروان بسازید.

### بررسی سئوی کل سایت (`seo:audit`)

همه‌ی آدرس‌های sitemap را با User-Agent گوگل‌بات می‌خزد و گزارش می‌دهد: وضعیت HTTP، دقیقاً یک H1، عنوان/متای خالی یا تکراری، canonical، noindex، JSON-LD، تصاویر بدون alt و متن‌های `{{تکمیل توسط الو کپسول…}}` باقی‌مانده. با هر خطای 🔴 کد خروج ۱ است.

از روی کامپیوتر خودتان (در پوشه‌ی پروژه):

```bash
npm run seo:audit -- https://<دامنه>
```

یا روی سرور (مستقیم به اپ، بدون CDN):

```bash
dc run --rm jobs npm run -s seo:audit -- http://alocapsule-app:3000
```

### Search Console

1. در [Google Search Console](https://search.google.com/search-console) دامنه را اضافه کنید (روش «URL prefix» و تأیید با **HTML tag**).
2. مقدار `content` تگ را در «تنظیمات ← سئو ← کد تأیید Google Search Console» بگذارید و ذخیره کنید؛ سپس در Search Console «Verify» را بزنید. (برای Bing Webmaster هم همین‌طور.)
3. در بخش Sitemaps آدرس `https://<دامنه>/sitemap.xml` را ثبت کنید.
4. هفته‌های اول گزارش‌های **Pages** و **Performance** و صفحه‌ی «خطاهای ۴۰۴» پنل را بررسی کنید.

### چک‌لیست انتشار

> مرجع: `SEO.md` فاز P5 و بخش‌های ۱۳ و ۱۵. فهرست کامل جای‌نگهدارهای مانده: `docs/PLACEHOLDERS.md` و خروجی `npm run seo:audit` (در پایان همه‌ی `{{تکمیل…}}`های مانده را فهرست می‌کند).

**محتوا و داده (کارفرما)**

- [ ] همه‌ی `{{تکمیل توسط الو کپسول}}`ها پر شده‌اند: `seo:audit` بدون هیچ 🔴 (و بدون `--allow-placeholders`) تمام شود
- [ ] موارد باز بخش ۱۳.۳ `SEO.md` تکمیل شده‌اند: آمار «۵۰۰۰+ مشتری» (پیش‌فرض خالی/نمایش داده نمی‌شود)، تأیید راهنمای کاربرد اندازه‌ها، شرایط پذیرش کپسول خالی (`service.defaultTerms`)، روزهای کاری هفته (برای `openingHoursSpecification`؛ تا آن موقع از JSON-LD حذف است)
- [ ] متن‌های ۸ صفحه‌ی اندازه (شارژ و خرید ۱۱/۲۵/۳۳/۵۰) و hubها توسط کارفرما بازبینی شده‌اند
- [ ] «تنظیمات ← روش‌های ارسال»: هزینه‌ی **ارسال عادی** و **ارسال فوری** وارد و **هر دو فعال** شده‌اند (seed آن‌ها را غیرفعال ساخته؛ هزینه‌ی صفر یعنی ارسال رایگان) و زمان تحویل/آستانه‌ی رایگان تأیید شده
- [ ] «تنظیمات ← کسب‌وکار و خدمت»: ساعت شروع/پایان کار، شماره‌ی تماس، واتساپ، **نشانی تحویل حضوری**، متن شرایط شارژ و پیشوند شماره‌ی سفارش
- [ ] کپسول دست دوم (۸ ترکیب) و پیک‌نیک (سایز و قیمت) قیمت‌گذاری، فعال و `noindex` آن‌ها برداشته شده (یا عمداً غیرفعال مانده‌اند)
- [ ] «تنظیمات ← عمومی»: ایمیل و نشانی (پیش‌فرض از نمونه‌ی `SEO.md`؛ تأیید شود)، شبکه‌های اجتماعی خود الو کپسول، کارت بانکی واقعی
- [ ] «تنظیمات ← سئو»: نام حقوقی؛ «صفحات»: درباره ما، تماس، `terms`، `privacy` (و سوالات متداول/ارسال/مرجوعی) تکمیل و منتشر
- [ ] لوگو، favicon و تصاویر واقعی محصولات با متن جایگزین؛ الگوهای پیامک با نام «الو کپسول» در پنل ملی پیامک ثبت و تأیید شده

**فنی (کد و سرور)**

- [ ] ریدایرکت‌های seed سایت قدیمی (۲۵ ردیف، بخش ۹.۱) روی دیتابیس production هست (`npm run db:seed` یا ورود CSV) و تست شده: `curl -I` روی چند آدرس قدیمی ⇒ 301 به مقصد با `?valve=…` (**تا این کار انجام نشده سایت جدید جایگزین وردپرس نشود**)
- [ ] حالت بروزرسانی (maintenance) خاموش
- [ ] `ALLOW_INDEXING=true` **هنگام build** روی سرور اصلی (و `false` روی هر سرور تست): `dc up -d --build`. صفحه‌ی اصلی هنگام build پیش‌رندر می‌شود؛ بدون آن `noindex` در HTML می‌ماند
- [ ] `robots.txt` باز و `sitemap.xml` فقط ۱۶ آدرس بند ۸ (۱۰ محصول، دو hub، `/`، `/products`، `/about`، `/contact`؛ `/terms` و `/privacy` پس از انتشار)
- [ ] `npm run seo:audit -- https://<دامنه>` بدون 🔴 (روی staging هم قبل از تغییر DNS)
- [ ] Lighthouse موبایل (SEO) روی صفحه‌ی اصلی، hub شارژ و یک محصول = ۱۰۰ (با build واقعی که `ALLOW_INDEXING=true` دارد)
- [ ] دسترسی گوگل‌بات از خارج ایران تست شده (بالا)
- [ ] مالکیت در Search Console تأیید و sitemap ثبت شده

**بعد از انتشار (کارهای خارج از کد، `SEO.md` §۱۵)**

- [ ] ثبت کسب‌وکار در **نشان** و **بلد** با همان نام، آدرس و تلفن سایت و در دایرکتوری‌های «شارژ کپسول گاز تهران» (مثل اول و بهترینو)
- [ ] نام «الو کپسول» و «Alo Capsule» در اینستاگرام، دایرکتوری‌ها و فاکتورها یکسان باشد (تفکیک از برند مشابه در حوزه‌ی کپسول آتش‌نشانی)
- [ ] نماد اعتماد الکترونیک (اینماد)
- [ ] پس از جابه‌جایی DNS: ثبت sitemap جدید در Search Console و بررسی صفحه‌ی «خطاهای ۴۰۴» پنل در هفته‌ی اول (آدرس‌های قدیمی بدون ریدایرکت برای نگاشت دستی)

## ۱۳) سرور مشترک با سایت‌های دیگر (reverse proxy موجود)

اگر روی همان سرور Caddy/nginx پروژه‌ی دیگری پورت ۸۰ و ۴۴۳ را دارد، Caddy همین پروژه را اجرا **نکنید**:

```bash
docker compose -f docker-compose.prod.yml -f docker-compose.shared-proxy.yml --env-file .env.production up -d --build
```

- در `.env.production` مقدار `SHARED_PROXY_NETWORK` را نام شبکه‌ی Docker همان Caddy بگذارید (`docker network ls`).
- نام سرویس دیتابیس هم عمداً `alocapsule-postgres` است (نه `postgres`): وب‌اپ روی شبکه‌ی مشترک هم هست و نام `postgres` آنجا به دیتابیس پروژه‌ی دیگر resolve می‌شد (خطای «Authentication failed» در لاگ اپ).
- نام سرویس وب‌اپ عمداً `alocapsule-app` است نه `app`: نام سرویس روی شبکه‌ی مشترک alias می‌شود و `app` با سرویس هم‌نام پروژه‌ی دیگر تداخل می‌کرد (ترافیک آن سایت گاهی به اپ ما می‌رسید).
- در Caddyfile سایت میزبان، بلوک زیر اضافه شود (**بکاپ بگیرید، با `caddy validate` بسنجید و فقط `caddy reload` بزنید؛ restart نه**):

```caddyfile
alocapsule.ir {
	encode zstd gzip
	request_body {
		max_size 8MB
	}
	reverse_proxy alocapsule-app:3000
}

www.alocapsule.ir {
	redir https://alocapsule.ir{uri} permanent
}
```

- فایل Caddyfile به‌صورت bind mount تکی داخل کانتینر است؛ برای حفظ inode محتوا را با `cat فایل-جدید > Caddyfile` بنویسید (نه `sed -i` یا `mv`).
