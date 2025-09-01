# World News (UNIAN) — v2

Оновлення:
- Більші відступи між блоками (покращена читабельність)
- Коректні зображення для кожної новини (оголовки сторінки: og:image / twitter:image)
- Пошук за ключовими словами: sitemap + підмога зі сторінок рубрик (кілька сторінок)

## Швидкий старт
```bash
npm run install-all
npm run dev
```
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api/unian

## API
- `GET /api/unian/list?rubric=world&page=1`
- `GET /api/unian/search?q=слово&rubric=world&pages=2`
