# ⚽ Typer MŚ 2026

Aplikacja do typowania wyników Mistrzostw Świata 2026 z systemem logowania, zapisem danych na dysku i blokadą edycji typów.

---

## 🚀 JAK URUCHOMIĆ

### Wymagania
- **Node.js** (wersja 16 lub nowsza) → https://nodejs.org

### Instalacja i uruchomienie

**Windows:**
1. Otwórz folder `typer-ms2026` w Eksploratorze
2. Kliknij prawym myszy → „Otwórz w Terminalu" (lub PowerShell)
3. Wpisz:
   ```
   npm install
   node server.js
   ```
4. Otwórz przeglądarkę i wejdź na: **http://localhost:3000**

**Mac / Linux:**
```bash
cd typer-ms2026
chmod +x start.sh
./start.sh
```
lub ręcznie:
```bash
npm install
node server.js
```

---

## 🔐 LOGOWANIE

### Admin
- Zakładka **„Admin"** na ekranie logowania
- Domyślne hasło: **`admin2026`**

### Gracze
- Admin musi najpierw **dodać gracza** w Panelu Admina (zakładka Admin w aplikacji)
- Każdy gracz otrzymuje **login** i **hasło** od admina
- Gracz loguje się swoim loginem i hasłem

---

## ⚙️ FUNKCJE

### Panel Admina
- Dodawanie graczy (login + hasło + wyświetlana nazwa)
- Usuwanie graczy
- Zmiana hasła gracza
- Zmiana hasła admina
- Wpisywanie oficjalnych wyników meczów
- Reset wszystkich danych

### Typowanie
- **Tylko mecze z DZISIEJSZEGO dnia** są wyświetlane do obstawiania
- Po kliknięciu „Zapisz typ" **nie można go zmienić** – typ jest zablokowany
- Punkty naliczają się automatycznie po wpisaniu wyników przez admina

### Ranking
- Widoczny dla wszystkich zalogowanych
- Sortowanie: punkty → dokładne trafienia → częściowe

### Punktacja
- 🎯 Dokładny wynik = **3 pkt**
- 👍 Trafiony zwycięzca / remis = **1 pkt**
- ❌ Pudło = **0 pkt**

---

## 💾 DANE

Wszystkie dane zapisywane są w pliku `data/data.json`.
Plik tworzony jest automatycznie przy pierwszym uruchomieniu.

**Backup:** Skopiuj plik `data/data.json` – zawiera wszystkie typy, wyniki i konta użytkowników.

---

## 🌐 UDOSTĘPNIANIE W SIECI LOKALNEJ

Aby inni w tej samej sieci Wi-Fi mogli korzystać z aplikacji:
1. Sprawdź swój lokalny adres IP: `ipconfig` (Windows) lub `ifconfig` / `ip addr` (Linux/Mac)
2. Inni wchodzą pod: `http://TWOJ_IP:3000`

---

## 📁 STRUKTURA PLIKÓW

```
typer-ms2026/
├── server.js          ← Backend (Node.js + Express)
├── package.json       ← Zależności
├── start.sh           ← Skrypt uruchamiający (Mac/Linux)
├── README.md          ← Instrukcja
├── data/
│   └── data.json      ← Dane (tworzone automatycznie)
└── public/
    └── index.html     ← Frontend aplikacji
```
