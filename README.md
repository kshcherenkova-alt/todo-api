# todo-api — Лабораторная работа №6 (Express + MongoDB + Mongoose + JWT)

Ветка репозитория: `26`. Серверная часть из лабораторной №5 переписана с Sequelize/PostgreSQL на Mongoose/MongoDB.

## Запуск

### 1. Сервер (корень проекта)
```
npm install
```
Создайте файл `.env` рядом с `server.js` (образец — `.env.example`):
```
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/todo_db?retryWrites=true&w=majority
JWT_SECRET=любая_длинная_строка
JWT_EXPIRES_IN=1h
```
Строку подключения можно получить в MongoDB Atlas (Connect → Drivers). Для локальной MongoDB:
`MONGO_URI=mongodb://127.0.0.1:27017/todo_db`.

Запуск:
```
npm run dev
```
Сервер: http://localhost:3000, API: http://localhost:3000/api. В консоли должно появиться `MongoDB connected`.

### 2. Клиент (папка `todo-react`)
Создайте `todo-react/.env`:
```
VITE_API_URL=http://localhost:3000/api
```
```
cd todo-react
npm install
npm run dev
```
Откройте адрес, который напечатает Vite (обычно http://localhost:5173), зарегистрируйтесь и войдите.

## Модели (Mongoose)
- `User` — `email` (unique), `passwordHash`, `role`, `timestamps`.
- `Task` — `title`, `description`, `completed`, `priority`, `projectId`, массив строк `tags`, массив вложенных документов `subtasks` (`title`, `done`), `timestamps`.

## API (все маршруты `/api/tasks` требуют заголовок `Authorization: Bearer <token>`)

| Метод | URL | Описание |
|---|---|---|
| POST | /api/auth/register | регистрация |
| POST | /api/auth/login | вход, возвращает JWT |
| GET | /api/auth/profile | профиль |
| POST | /api/auth/change-password | смена пароля |
| GET | /api/tasks | список задач (`?search=` — поиск по названию) |
| GET | /api/tasks/:id | задача по id |
| POST | /api/tasks | создать задачу |
| PUT | /api/tasks/:id | обновить задачу (`findByIdAndUpdate`) |
| DELETE | /api/tasks/:id | удалить задачу, возвращает удалённый документ |
| POST | /api/tasks/:id/subtasks | добавить подзадачу (`$push`) |
| PATCH | /api/tasks/:id/subtasks/:subId | изменить подзадачу, `{ "done": true }` (`$set` + позиционный оператор `$`) |
| DELETE | /api/tasks/:id/subtasks/:subId | удалить подзадачу (`$pull`) |
