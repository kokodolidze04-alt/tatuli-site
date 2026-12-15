# თათული მარტიაშვილის საიტი

## გაშვება (ლოკალურად)
```bash
ADMIN_PASSWORD='შენი-პაროლი' python3 server.py
```
- საიტი: http://localhost:8000
- მართვის პანელი: http://localhost:8000/admin

`ADMIN_PASSWORD` (მინ. 8 სიმბოლო) მხოლოდ პირველ გაშვებაზე გამოიყენება: მისი ჰეში ინახება `data/admin.json`-ში. მის გარეშე პანელი დაკეტილია. შემდეგ პაროლს პანელიდან ცვლი (ხმა, ფერები, Meta → პაროლის შეცვლა). პაროლი თუ დაგავიწყდა, წაშალე `data/admin.json` და თავიდან გაუშვი ADMIN_PASSWORD-ით.

## VS Code-ში
- **⇧⌘B** (Terminal → Run Build Task → „Run Tatuli site“) რთავს სერვერს. პირველ ჯერზე პაროლს გკითხავს, შემდეგ ჯერზე ცარიელი დატოვე.
- შემდეგ გახსენი http://localhost:8000. ფორმა, ვიდეოები და ადმინ პანელი მხოლოდ აქ მუშაობს.
- **Live Server** (Go Live) საიტს მხოლოდ სანახავად აჩვენებს: ფორმა და ადმინ პანელი იქ არ მუშაობს.

## საკონტაქტო ფორმა → მეილი
ფორმის წერილები თათულის მეილზე პირდაპირ მიდის. ერთხელ გამართე: პანელი → „მეილი, ხმა, ფერები, Meta“ → „საკონტაქტო ფორმა → ელ-ფოსტა“.
- Gmail: სერვერი `smtp.gmail.com`, პორტი `465`, ლოგინი = Gmail მისამართი, პაროლი = Google **App password** (myaccount.google.com → Security → 2-Step Verification → App passwords).
- „სატესტო წერილის გაგზავნა“ ღილაკით შეამოწმე.
- პარამეტრები ინახება `data/mail.json`-ში (Git-ში არ ხვდება, საიტზე არ ჩანს). სერვერზე ასევე შეიძლება env ცვლადებით: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_TO`.
- ყველა წერილი ასევე რჩება პანელის „შეტყობინებებში“, მეილი თუ ვერ გაიგზავნა, იქ მიზეზიც ჩანს.

## მართვის პანელი (`/admin`)
- **✎ საიტის რედაქტირება** — საიტი ჩანს ისე, როგორც რეალურადაა. დააკლიკე ნებისმიერ ბლოკს (ტექსტს, ფოტოს, ვიდეოს, ღილაკს, ჩამონათვალს) და მარჯვნივ გაიხსნება მისი ველები ქართულად და ინგლისურად. ცვლილება მაშინვე ჩანს, ბოლოს „შენახვა“ (ან ⌘S). ზემოთ ირჩევ გვერდს (მთავარი / პორტფოლიო / კონტაქტი) და ხედს (კომპიუტერი / ტელეფონი).
- **სტატისტიკა** — ვიზიტორები, სად ჩერდებიან, რომელი სერვისით ინტერესდებიან, საიდან მოდიან, CV-ის ჩამოტვირთვები. ითვლება მხოლოდ ის, ვინც ქუქი-ფაილებზე „თანხმობა“ დააჭირა; IP და პირადი მონაცემები არ ინახება (`data/events.jsonl`). GitHub Pages-ზე და Live Server-ზე არ ითვლის — მხოლოდ `server.py`-ით გაშვებულ საიტზე.
- **შეტყობინებები** — საკონტაქტო ფორმის წერილები. ახალი წერილი ყოველ 30 წამში მოწმდება: მენიუში წითელი ინდიკატორი, ხმა და რაოდენობა ჩანართის სათაურში (ადმინი ბრაუზერში ღია უნდა იყოს).
- **რეზიუმე (CV)** — პორტფოლიოს გვერდის რეზიუმე და ჩამოსატვირთი PDF (`public/media/tatuli-martiashvili-cv.pdf`, ახალს ადმინიდან ატვირთავ).
- დანარჩენი ჩანართები: ყველა ველი სიის სახით, ფერები, ხმა, Meta Pixel, მეილი.

## ფაილების ატვირთვა: როგორ, რა ზომის და როგორ შევამციროთ
საიტი რაც უფრო მსუბუქია, მით უფრო სწრაფად იხსნება ტელეფონზე და მით უფრო შორს ხარ Oracle-ის ლიმიტებისგან. წესი მარტივია: **ფაილი ჯერ კომპიუტერზე შეამცირე, მერე ატვირთე.**

### როგორ ატვირთო
1. გახსენი `/admin` → **✎ საიტის რედაქტირება** (ან შესაბამისი ჩანართი, მაგ. „პროექტები“, „რეზიუმე“).
2. დააკლიკე ბლოკს (ვიდეო, ფოტო, CV) → **„ვიდეოს ატვირთვა“ / „ფოტოს ატვირთვა“** → აირჩიე ფაილი. ზოლი აჩვენებს პროგრესს.
3. ატვირთვის შემდეგ აუცილებლად დააჭირე **„შენახვა“** (ან ⌘S), თორემ ფაილი სერვერზე იქნება, მაგრამ საიტზე არ გამოჩნდება.
4. ძველი ვიდეო/ფოტო თუ შეცვალე, წაშალე ატვირთული ფაილების სიიდან („წაშლა“), რომ დისკზე ტყუილად ადგილი არ დაიკავოს. ჯერ დარწმუნდი, რომ საიტზე სხვაგან აღარ გამოიყენება.

ნებადართული ფორმატები: `mp4, webm, mov, m4v, jpg, jpeg, png, webp, gif, avif, pdf`. ფაილები ინახება `uploads/`-ში (Oracle-ზე `~/tatuli-data/uploads`). სერვერი ერთ ფაილზე 600 MB-მდე იღებს, მაგრამ ეს მხოლოდ ტექნიკური ზღვარია — ასეთი ფაილი საიტისთვის ძალიან მძიმეა.

### რეკომენდებული ზომები
| ფაილი | ფორმატი | გაფართოება | სასურველი ზომა |
|---|---|---|---|
| ვიდეო (პროექტები) | MP4 (H.264 + AAC), ვერტიკალური 9:16 | 720×1280 ან 1080×1920, 30 fps | **2–8 MB** (მაქს. ~15 MB), 15–60 წამი |
| ვიდეოს გარეკანი (poster) | JPG ან WebP | გრძელი მხარე ~960 px | 30–100 KB |
| ფოტო (პორტრეტი, ბლოკები) | JPG ან WebP | გრძელი მხარე 1600–2000 px | **300 KB-მდე** |
| CV | PDF | — | **2 MB-მდე** |

შედარებისთვის: ტელეფონის ორიგინალი ვიდეოები 10–50 MB-ია, საიტზე არსებული ვერსიები კი 2.5–9 MB, ხარისხის თვალსაჩინო დანაკარგის გარეშე.

### როგორ შეამცირო ვიდეო
- **HandBrake** (უფასო პროგრამა, handbrake.fr): გახსენი ვიდეო → Preset: **„Fast 720p30“** ან **„Fast 1080p30“** → Format: **MP4**, მონიშნე **„Web Optimized“** → Video: Encoder **H.264**, Quality (RF) **24–28** (რაც მეტია, მით პატარა ფაილი) → Start. თუ ხმა არ სჭირდება, Audio ჩანართში წაშალე აუდიო ტრეკი.
- **ffmpeg** (ტერმინალიდან, `brew install ffmpeg`):
  ```bash
  ffmpeg -i ორიგინალი.MOV -vf "scale=-2:1280" -c:v libx264 -crf 26 -preset slow -c:a aac -b:a 96k -movflags +faststart ვიდეო.mp4
  ```
  - `scale=-2:1280` — სიმაღლე 1280 px (1080×1920-ისთვის `-2:1920`).
  - `-crf 26` — ხარისხი: 23 = უკეთესი/მძიმე, 28 = მსუბუქი. ჯერ 26 სცადე.
  - `-movflags +faststart` — ვიდეო ჩატვირთვისთანავე იწყება, ბოლომდე ჩამოტვირთვის ლოდინის გარეშე. **აუცილებელია.**
  - ხმის გარეშე: `-c:a aac -b:a 96k`-ის ნაცვლად დაწერე `-an`.
  - გარეკანი ვიდეოდან: `ffmpeg -ss 1 -i ვიდეო.mp4 -frames:v 1 -vf "scale=-2:960" -q:v 4 გარეკანი.jpg`
- **iPhone-ზე:** Settings → Camera → Formats → **„Most Compatible“** — მაშინ ვიდეო H.264-ში იწერება. HEVC (`.mov`, „High Efficiency“) ზოგ ბრაუზერში არ ითამაშებს, ამიტომ ატვირთვამდე ყოველთვის MP4-ად გადაიყვანე.
- ზედმეტი დასაწყისი/ბოლო ამოჭერი (iPhone Photos → Edit ან QuickTime → Edit → Trim): მოკლე ვიდეო = პატარა ფაილი.

### როგორ შეამცირო ფოტო
- **Mac Preview:** გახსენი ფოტო → Tools → **Adjust Size** → სიგანე/სიმაღლე 1600–2000 px → File → **Export** → Format **JPEG**, Quality ~**70%**.
- **squoosh.app** (ბრაუზერში, ფაილი კომპიუტერიდან არსად იგზავნება): აირჩიე **WebP** ან **MozJPEG**, Quality 70–75, Resize 1600–2000 px.
- iPhone-ის HEIC ფოტოები ატვირთვამდე JPG-ად გადაიყვანე (Preview → Export → JPEG).
- PNG მხოლოდ ლოგოს/გამჭვირვალე ფონისთვის; ფოტოსთვის PNG 5–10-ჯერ მძიმეა.

### როგორ შეამცირო PDF (CV)
- Canva-დან/Word-იდან ექსპორტისას აირჩიე „PDF Standard“ / „Compress file“ (არა „PDF Print“).
- Mac Preview → File → Export → Quartz Filter: **„Reduce File Size“** (შეამოწმე, რომ ტექსტი და ფოტო ისევ კარგად ჩანს).

### როგორ არ გასცდე Oracle-ის უფასო ლიმიტებს
Always Free-ში (იხ. ოფიციალური ლიმიტები ზემოთ მოცემულ ლინკზე) ამ საიტისთვის მნიშვნელოვანია:
- **დისკი:** უფასოა ჯამში **200 GB** block volume, სერვერის boot volume (ნაგულისხმევად ~47 GB) ამაში შედის. ატვირთვები boot volume-ზე ინახება, ამიტომ რეალური ზღვარი ~40 GB თავისუფალი ადგილია. 5 MB-იანი ვიდეოებით ეს ათასობით ვიდეოა — შეკუმშული ფაილებით ამ ლიმიტს ვერასოდეს მიაღწევ. **ახალ დისკს ან Object Storage-ს ნუ დაამატებ** და boot volume-ს 200 GB-ზე მეტად ნუ გაზრდი — ეს უკვე ფასიანია.
- **ტრაფიკი:** სერვერიდან გამავალი ტრაფიკი უფასოა თვეში **10 TB**-მდე. 5 MB-იანი ვიდეო 1000-ჯერ ნახვა = 5 GB, ანუ ლიმიტი პრაქტიკულად შეუძლებელია ამოიწუროს. მაგრამ 50 MB-იანი ორიგინალი ვიდეოები 10-ჯერ მეტს ხარჯავს და ტელეფონზე ნელა იტვირთება.
- **სერვერის სიჩქარე:** პატარა უფასო სერვერს (`E2.1.Micro`) ქსელიც და პროცესორიც შეზღუდული აქვს: ბევრი ერთდროული ვიზიტორი და მძიმე ვიდეოები = ნელი საიტი ყველასთვის. ამიტომ ვიდეოს შეკუმშვა **მხოლოდ კომპიუტერზე** გააკეთე, არა სერვერზე.
- **შემოწმება სერვერზე** (თვეში ერთხელ საკმარისია):
  ```bash
  df -h /                          # დისკზე რამდენი ადგილია დარჩენილი
  du -sh ~/tatuli-data/uploads     # ატვირთვები რამდენს იკავებს
  ls -lhS ~/tatuli-data/uploads | head   # ყველაზე დიდი ფაილები
  ```
  ტრაფიკი და ხარჯი ჩანს Oracle-ის კონსოლში: Billing → **Cost Analysis** (უნდა იყოს 0). Budget Alert (იხ. ზემოთ) ნებისმიერ ხარჯზე მეილს გამოგიგზავნის.
- **სარეზერვო ასლი** (`scp ... tatuli-data`) პატარა ფაილებით უფრო სწრაფია — კიდევ ერთი მიზეზი შეკუმშვისთვის.

## სტრუქტურა
- `server.py` — სერვერი (Python 3.9+, დამატებითი ბიბლიოთეკები არ სჭირდება)
- `data/content.seed.json` — საწყისი კონტენტი; პირველ გაშვებაზე კოპირდება `data/content.json`-ში
- `data/messages.json` — საკონტაქტო ფორმის შეტყობინებები
- `uploads/` — ატვირთული ვიდეოები და ფოტოები
- `public/` — გვერდები (index, portfolio, contact, admin), CSS და JS

ყველა ტექსტი ორენოვანია (`{ "ka": ..., "en": ... }`) და იცვლება პანელიდან.

## ჰოსტინგი
საჭიროა სერვერი მუდმივი დისკით, რადგან კონტენტი და ვიდეოები ფაილებად ინახება. GitHub Pages, Vercel და Netlify ადმინს ვერ გაუშვებენ.

### Oracle Cloud (არჩეული ვარიანტი)

#### ფასი: რა არის უფასო და რას მიაქციო ყურადღება
- Oracle-ის **Always Free** რესურსებში დარჩენისას საიტის გაშვება **უფასოა**. ამ საიტს ძალიან პატარა სერვერი ჰყოფნის (Python, ფაილები, ბაზის გარეშე): მაგ. `VM.Standard.E2.1.Micro` (1 GB RAM) ან პატარა Ampere (`VM.Standard.A1.Flex`, 1 OCPU / 6 GB).
- **ბარათი:** რეგისტრაციისას Oracle ბარათს ითხოვს ვინაობის დასადასტურებლად. უფასო (Free Tier) ანგარიშზე თანხა ავტომატურად არ ჩამოიჭრება, სანამ თავად არ გადახვალ ფასიან გეგმაზე.
- **სერვერის შექმნისას** ყოველთვის უნდა ეწეროს **„Always Free eligible“**. დიდი სერვერი, დამატებითი დისკი ან სხვა ფასიანი სერვისი უკვე ფასიანია.
- **⚠️ უმოქმედო სერვერის წართმევა:** Oracle-ის წესით, თუ უფასო სერვერის პროცესორი 7 დღის განმავლობაში 20%-ზე ნაკლებადაა დატვირთული (95-ე პროცენტილი), ის შეიძლება „უმოქმედოდ“ ჩაითვალოს და Oracle-მა გამორთოს. ეს საიტი მსუბუქია, ამიტომ რისკი რეალურია. გამოსავალი, რომელსაც ხშირად იყენებენ: ანგარიშის **Pay As You Go**-ზე გადაყვანა და Always Free ლიმიტში დარჩენა — მაშინ სერვერს არ ართმევენ და თანხაც არ ჩამოიჭრება, თუ ლიმიტს არ გადააჭარბე. ეს Oracle-ის დოკუმენტაციაში გადაამოწმე, სანამ გადახვალ.
- **ლიმიტები იცვლება:** 2026 წელს Oracle-მა უფასო Ampere ლიმიტი წინასწარი გაფრთხილების გარეშე შეამცირა. სერვერი ყოველთვის ლიმიტზე დაბლა შექმენი.
- **Budget Alert დააყენე** (Billing → Budgets → Create Budget, მაგ. 1 USD): თუ რამე შეცდომით ფასიანი გახდა, მეილით მაშინვე გაიგებ.
- **დომენი ცალკე ფასიანია** (`.com` ~10–15 USD წელიწადში, `.ge` — ქართულ რეგისტრატორთან). HTTPS სერთიფიკატი უფასოა (Caddy თავისით იღებს Let's Encrypt-დან).
- ოფიციალური ლიმიტები: https://docs.oracle.com/iaas/Content/FreeTier/resourceref.htm

#### გაშვება ნაბიჯ-ნაბიჯ
1. **ანგარიში:** cloud.oracle.com → Sign up. Home Region-ად აირჩიე ახლო ევროპული (მაგ. Frankfurt) — მერე ვეღარ შეცვლი. დააყენე Budget Alert.
2. **სერვერი:** Compute → Instances → Create instance.
   - Image: **Ubuntu 22.04 ან 24.04**; Shape: **Always Free eligible** (იხ. ზემოთ).
   - „Add SSH keys“ → ჩამოტვირთე private key (შეინახე! მის გარეშე სერვერზე ვერ შეხვალ).
   - Create → დაიმახსოვრე **Public IP address**.
3. **პორტები Oracle-ში:** Instance → Subnet → Security List → Add Ingress Rules: Source `0.0.0.0/0`, TCP, Destination port **80**; იგივე **443**-ისთვის.
4. **სერვერზე შესვლა** (Mac-ის ტერმინალიდან):
   ```bash
   chmod 600 ~/Downloads/ssh-key.key
   ssh -i ~/Downloads/ssh-key.key ubuntu@SERVER_IP
   ```
5. **პორტები Ubuntu-ში** (Oracle-ის Ubuntu თავისით კეტავს):
   ```bash
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
   sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
   sudo netfilter-persistent save
   ```
6. **საიტის კოდი:**
   ```bash
   sudo apt update && sudo apt install -y git python3
   git clone https://github.com/kokodolidze04-alt/tatuli-site.git ~/tatuli-site
   mkdir -p ~/tatuli-data
   ```
7. **ადმინის პაროლი** (ერთხელ; მინ. 8 სიმბოლო). გაუშვი, დაელოდე „Admin password set“ წარწერას და გააჩერე Ctrl+C-ით:
   ```bash
   cd ~/tatuli-site && STORAGE_DIR=~/tatuli-data ADMIN_PASSWORD='შენი-პაროლი' python3 server.py
   ```
   პაროლის ჰეში ინახება `~/tatuli-data/data/admin.json`-ში, ამიტომ შემდეგ ADMIN_PASSWORD აღარ სჭირდება.
8. **მუდმივად ჩართული სერვისი** (რესტარტის შემდეგაც თავისით ირთვება):
   ```bash
   sudo tee /etc/systemd/system/tatuli.service >/dev/null <<'UNIT'
   [Unit]
   Description=Tatuli site
   After=network.target

   [Service]
   User=ubuntu
   WorkingDirectory=/home/ubuntu/tatuli-site
   Environment=HOST=127.0.0.1 PORT=8000 TRUST_PROXY=1 STORAGE_DIR=/home/ubuntu/tatuli-data
   ExecStart=/usr/bin/python3 server.py
   Restart=always

   [Install]
   WantedBy=multi-user.target
   UNIT
   sudo systemctl daemon-reload && sudo systemctl enable --now tatuli
   ```
   `TRUST_PROXY=1` აუცილებელია, რადგან სერვერის წინ Caddy დგას: მის გარეშე ყველა ვიზიტორი ერთ ადამიანად ჩანს, სტატისტიკის ლიმიტი (10 წუთში 300 მოვლენა ერთ IP-ზე) ყველასთვის ერთად ამოიწურება და მონაცემები დაიკარგება.
9. **დომენი:** დომენის რეგისტრატორთან DNS-ში დაამატე `A` ჩანაწერი: `@` → SERVER_IP (და სურვილისამებრ `www` → SERVER_IP). გავრცელებას რამდენიმე წუთიდან რამდენიმე საათამდე სჭირდება.
10. **HTTPS (Caddy):**
    ```bash
    sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https curl
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
    sudo apt update && sudo apt install -y caddy
    echo 'შენი-დომენი.ge, www.შენი-დომენი.ge {
        reverse_proxy 127.0.0.1:8000
    }' | sudo tee /etc/caddy/Caddyfile
    sudo systemctl reload caddy
    ```
    (Caddy-ის ინსტალაციის ბრძანებები შეიძლება შეიცვალოს — თუ არ იმუშავა, იხ. https://caddyserver.com/docs/install#debian-ubuntu-raspbian)
11. გახსენი `https://შენი-დომენი.ge` და `https://შენი-დომენი.ge/admin`. ადმინში გამართე მეილი („მეილი, ხმა, ფერები, Meta“).

#### კომპიუტერზე გაკეთებული ცვლილებების გადატანა
ლოკალურ ადმინში შეცვლილი ტექსტები ინახება კომპიუტერზე, `data/content.json`-ში (Git-ში არ ხვდება), ატვირთული ფაილები კი `uploads/`-ში. სერვერზე გადასატანად (სერვისი ჯერ გააჩერე):
```bash
ssh -i ~/Downloads/ssh-key.key ubuntu@SERVER_IP 'sudo systemctl stop tatuli'
scp -i ~/Downloads/ssh-key.key data/content.json ubuntu@SERVER_IP:tatuli-data/data/content.json
scp -i ~/Downloads/ssh-key.key -r uploads ubuntu@SERVER_IP:tatuli-data/
ssh -i ~/Downloads/ssh-key.key ubuntu@SERVER_IP 'sudo systemctl start tatuli'
```
ან უბრალოდ შეიტანე ცვლილებები პირდაპირ ონლაინ ადმინში.

#### კოდის განახლება და სარეზერვო ასლი
- ახალი ვერსია GitHub-იდან: `cd ~/tatuli-site && git pull && sudo systemctl restart tatuli`. კონტენტი, შეტყობინებები, სტატისტიკა და ატვირთვები `~/tatuli-data`-შია და განახლებისას არ იშლება.
- სარეზერვო ასლი კომპიუტერზე: `scp -i ~/Downloads/ssh-key.key -r ubuntu@SERVER_IP:tatuli-data ~/Desktop/tatuli-backup`
- ლოგები: `sudo journalctl -u tatuli -n 50`
- პაროლი თუ დაგავიწყდა: `rm ~/tatuli-data/data/admin.json` და გაიმეორე მე-7 ნაბიჯი, შემდეგ `sudo systemctl restart tatuli`.

**შენიშვნა:** GitHub Pages-ის ლინკი (`kokodolidze04-alt.github.io/...`) მხოლოდ სანახავადაა: იქ ფორმა, ადმინი და სტატისტიკა არ მუშაობს. ვიზიტორებს ახალი დომენის ლინკი მიაწოდე.

### Render (ალტერნატივა, მზადაა: `render.yaml`)
1. render.com → შედი GitHub-ით.
2. **New → Blueprint** → აირჩიე ეს რეპოზიტორი.
3. `ADMIN_PASSWORD`-ში ჩაწერე პაროლი (მინ. 8 სიმბოლო) → **Apply**.
4. რამდენიმე წუთში საიტი გაიხსნება `https://tatuli-site.onrender.com`-ზე (ზუსტ მისამართს Render გაჩვენებს), ადმინი: `/admin`.

`render.yaml` უფასო გეგმაზეა. უფასო გეგმას მუდმივი დისკი არ აქვს და სერვერი დაახლოებით 15 წუთი უმოქმედობის შემდეგ ითიშება (პირველი გახსნა ~1 წუთი ჩაიტვირთება). ყოველ ხელახალ ჩართვაზე ან push-ზე საიტი `data/content.seed.json`-დან იწყება თავიდან: ადმინში შეცვლილი ტექსტები, ატვირთული ვიდეოები და ფორმის შეტყობინებები იკარგება. რაც უნდა დარჩეს, ჩაიწერე `data/content.seed.json`-ში და ვიდეოები `public/media/`-ში (git push). საკონტაქტო ფორმის წერილები მეილზე მაინც მიდის, თუ მეილი env ცვლადებით (`SMTP_*`, `MAIL_TO`) არის გამართული.

მუდმივი დისკისთვის: `render.yaml`-ში `plan: starter`, დაამატე `STORAGE_DIR=/var/data` და დისკი (`mountPath: /var/data`). მაშინ ადმინის ცვლილებები რესტარტზე რჩება.

### სხვა ჰოსტინგი (Railway, VPS)
გაუშვი `HOST=0.0.0.0 PORT=8000 STORAGE_DIR=/მუდმივი/დისკი TRUST_PROXY=1 ADMIN_PASSWORD='...' python3 server.py`. `STORAGE_DIR`-ში ინახება `data/` (კონტენტი, შეტყობინებები, პაროლი) და `uploads/` (ვიდეოები). წინ HTTPS-ია საჭირო (Railway-ს და Render-ს თავისით აქვთ).

ვიდეოების და ფოტოების ზომა და შეკუმშვა: იხ. „ფაილების ატვირთვა“ ზემოთ.
