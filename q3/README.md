# Q3 - Campus Blog (Login, Roles, Ownership)

Ye guide maan kar chalti hai ki aapko kuch bhi setup karna nahi aata. **Step 1 se shuru karo aur order mein chalo.**
Jo software pehle se installed hai, uska step chhod do.

## Kya-kya chahiye

| Cheez | Kaam | Zaroori? |
|---|---|---|
| Node.js | JavaScript code chalata hai | Haan |
| MongoDB | Database (data save hota hai) | Haan |
| VS Code | Code dekhne/chalane ka editor | Haan |
| REST Client (VS Code extension) | API ko test karne ke liye | Optional, par aasaan hai |

---

## Step 1: Node.js install karo

1. Browser mein kholo: https://nodejs.org
2. **LTS** wala installer download karo (Windows par `.msi` file).
3. File par double-click karo, phir **Next, Next, Install, Finish**. Koi setting badalni nahi hai.
4. Check karo: Start menu mein `cmd` likho, **Command Prompt** kholo, aur ye likho:

```
node -v
npm -v
```

Dono mein version number aana chahiye (Node 18 ya usse naya). "not recognized" aaye to computer restart karke dobara try karo.

---

## Step 2: MongoDB install karo

### Windows

1. Kholo: https://www.mongodb.com/try/download/community
2. Platform: **Windows**, Package: **msi**, phir **Download**.
3. Installer chalao: **Next**, licence accept, **Complete** choose karo.
4. **"Install MongoDB as a Service"** par tick rehne do (isse MongoDB apne aap chalu rehta hai).
5. **"Install MongoDB Compass"** par bhi tick rehne do (database dekhne ka app). Phir **Install**.
6. Check karo: `Windows key + R`, likho `services.msc`, Enter. List mein **MongoDB Server** ke aage **Running** hona chahiye.
   Nahi hai to us par right-click karke **Start** karo.
7. Extra check: **Compass** kholo, address `mongodb://127.0.0.1:27017` daalo, **Connect** dabao. Connect ho gaya to sab theek hai.

### Mac

Pehle Homebrew install karo (https://brew.sh), phir Terminal mein ek-ek line:

```
brew tap mongodb/brew
brew trust mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

(`brew trust` par "unknown command" aaye to wo line chhod do, aapka Homebrew purana hai.)

### Linux (Ubuntu)

Official steps follow karo: https://www.mongodb.com/docs/manual/administration/install-on-linux/
Phir: `sudo systemctl start mongod`

---

## Step 3: VS Code install karo

1. Download: https://code.visualstudio.com aur normal tarike se install karo.
2. VS Code kholo, left side mein **Extensions** icon (4 dabbe) dabao.
3. Search karo **REST Client** (by Huachao Mao) aur **Install** dabao.

---

## Step 4: Project kholo

1. `q3.zip` par right-click, **Extract All**.
2. VS Code mein **File > Open Folder** aur `q3` folder select karo.
   **Dhyan do:** wahi folder kholna hai jisme `package.json` seedha dikh raha ho. (Kabhi `q3/q3` ban jata hai, to andar wala kholo.)
3. Upar menu se **Terminal > New Terminal** kholo.
4. Windows par terminal ke `+` ke bagal wale arrow se **Command Prompt** choose karo
   (PowerShell mein kabhi `npm.ps1 cannot be loaded` error aata hai).

---

## Step 5: Packages (node_modules)

`node_modules` folder zip ke andar **pehle se hai**, isliye `npm install` chalane ki zaroorat **nahi** hai.

Sirf agar `Cannot find module` jaisa error aaye, to `node_modules` folder delete karo aur (internet ke saath) chalao:

```
npm install
```

---

## Step 6: `.env` file

`.env` mein settings hoti hain. Ye file **pehle se bani hui hai**, kuch karne ki zaroorat nahi. Andar aisa kuch hai:

```
MONGO_URI=mongodb://127.0.0.1:27017/blog_db
JWT_SECRET=koi-bhi-lamba-random-text
```

Agar file gum ho jaye, to `package.json` ke bagal mein `.env` naam ki nayi file banao (naam ke aage kuch nahi) aur upar wali lines likh do.

---

## Step 7: Project chalao

```
npm start
```

Ye dikhna chahiye:

```
MongoDB connected
Server running on http://localhost:8000
```

Matlab server chal raha hai. **Ye terminal band mat karo.** Band karne ke liye `Ctrl + C`.
Code badalne ke baad: `Ctrl + C`, phir dobara `npm start`.

---

## Step 8: API test karo

1. Server chalta rahe.
2. VS Code mein `requests.http` file kholo.
3. Har request ke upar chhota **Send Request** likha aayega. Upar se neeche, **ek-ek karke** dabao.
4. Jawab right side mein dikhega, is format mein: `{ "success": ..., "message": ..., "data": ... }`

Note: baad wali requests pehli requests ka id/token use karti hain, isliye order mat todo.

Dobara register karoge to **409** aayega (email pehle se hai). Ye sahi hai. Token 2 ghante baad expire hota hai, phir dobara login karo.

Postman use karo to **Authorization** tab mein **Bearer Token** choose karke login wala token paste karo.

---

## Step 9: Sample tests chalao

**Naya terminal** kholo (ya server `Ctrl + C` se band karo) aur:

```
npm test
```

Aakhir mein `# fail 0` aana chahiye. MongoDB chalu hona chahiye. Tests alag test database use karte hain, aapka data delete nahi hota.

---

## Kaunsi file kya karti hai

```
src/server.js, src/app.js             -> server aur app setup
src/models/                           -> User, Article
src/routes/authRoutes.js              -> register, login
src/routes/articleRoutes.js           -> articles (aapko complete karna tha)
src/controllers/authController.js     -> register/login logic (aapko complete karna tha)
src/middleware/auth.js                -> token check aur role check (aapko complete karna tha)
```

---

## Error aaye to

| Error | Kya karein |
|---|---|
| `node` / `npm` is not recognized | Node.js install karo, phir VS Code band karke dobara kholo |
| `Could not read package.json` / `ENOENT` | Galat folder khula hai. `package.json` wala folder kholo |
| `npm.ps1 cannot be loaded` | Terminal mein Command Prompt use karo |
| `EADDRINUSE ... 8000` | Port 8000 par pehle se kuch chal raha hai. Purana server `Ctrl + C` se band karo. Na mile to `netstat -ano \| findstr :8000`, phir `taskkill /PID <aakhri number> /F` |
| `ECONNREFUSED 127.0.0.1:27017` | MongoDB band hai. `services.msc` mein MongoDB Server ko Start karo |

---

## Submit kaise karein (Moodle)

1. `<RollNo>_Practice` naam ka folder banao, uske andar `q1`, `q2`, `q3` rakho.
2. Teeno ke andar se **`node_modules` folder delete karo** (paper mein yahi likha hai).
3. Folder par right-click, **Compress to ZIP**, upload karo.

**Note:** question paper mein jin "supplied" files (`.env`, `package.json`, sample tests, app.js, models waghera) ka zikr hai, wo mujhe nahi mili thin, isliye ye maine paper ke hisaab se khud banayi hain. College wali starter files milein to unhe use karo aur sirf apna code unme daalo.
