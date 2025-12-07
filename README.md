# 🏠 Home Cloud

Domowa chmura do przechowywania i przeglądania plików, muzyki i zdjęć.

## Funkcje

- ✅ **Upload plików** - Drag & drop, obsługa dużych plików (do 10GB), upload całych folderów
- ✅ **File Browser** - Przeglądarka plików podobna do Google Drive
- ✅ **Media Preview** - Podgląd zdjęć, filmów i muzyki bez pobierania

## Technologie

- **Backend**: Node.js + Express
- **Frontend**: React + Vite
- **Web Server**: Nginx
- **Containerization**: Docker

## Instalacja i uruchomienie

### Wymagania

- Docker i Docker Compose

### Szybki start

1. Sklonuj repozytorium lub pobierz pliki projektu

2. Uruchom projekt:
```bash
docker-compose up -d
```

3. Otwórz przeglądarkę i przejdź do:
```
http://localhost
```

### Zatrzymanie

```bash
docker-compose down
```

## Struktura projektu

```
.
├── backend/          # API Node.js/Express
│   ├── server.js    # Główny serwer
│   └── Dockerfile
├── frontend/        # Aplikacja React
│   ├── src/
│   │   ├── components/
│   │   │   ├── FileBrowser.jsx
│   │   │   ├── UploadZone.jsx
│   │   │   └── MediaPreview.jsx
│   │   └── App.jsx
│   └── Dockerfile
├── docker-compose.yml
└── uploads/         # Przechowywane pliki (tworzone automatycznie)
```

## API Endpoints

- `GET /api/files?path=` - Pobierz listę plików/folderów
- `POST /api/upload` - Upload pojedynczego pliku
- `POST /api/upload/multiple` - Upload wielu plików
- `POST /api/folder` - Utwórz folder
- `DELETE /api/files?path=` - Usuń plik/folder
- `GET /api/health` - Status serwera

## Funkcje szczegółowe

### Upload plików
- Drag & drop interfejs
- Obsługa dużych plików (do 10GB)
- Upload całych folderów z zachowaniem struktury
- Pasek postępu dla każdego pliku

### File Browser
- Widok listy plików i folderów
- Nawigacja po folderach
- Ikony dla różnych typów plików
- Informacje o rozmiarze i dacie modyfikacji
- Usuwanie plików i folderów

### Media Preview
- Podgląd zdjęć w pełnym ekranie
- Odtwarzacz wideo z kontrolkami
- Odtwarzacz audio
- Wszystko bez pobierania plików

## Konfiguracja

### Zmiana portów

Edytuj `docker-compose.yml`:
```yaml
services:
  frontend:
    ports:
      - "8080:80"  # Zmień 8080 na wybrany port
```

### Zmiana limitu rozmiaru pliku

Edytuj `backend/server.js`:
```javascript
limits: {
  fileSize: 10 * 1024 * 1024 * 1024 // Zmień wartość
}
```

## Rozwój

### Backend (lokalnie)
```bash
cd backend
npm install
npm run dev
```

### Frontend (lokalnie)
```bash
cd frontend
npm install
npm run dev
```

## Licencja

MIT

