const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// дані в пам'яті
let users = [];
let articles = [];
let comments = [];
let activeSessions = new Map();

// категорії
const categories = ['Технології', 'Спосіб життя', 'Подорожі', 'Кулінарія', 'Програмування'];

// Midleware для перевірки авторизації
const authenticate = (req, res, next) => {
  const sessionId = req.headers['x-session-id'];
  
  if (!sessionId || !activeSessions.has(sessionId)) {
    return res.status(401).json({ error: 'Не авторизовано' });
  }
  
  const userId = activeSessions.get(sessionId);
  const user = users.find(u => u.id === userId);
  
  if (!user) {
    return res.status(401).json({ error: 'Користувача не знайдено' });
  }
  
  req.user = user;
  next();
};

// ініціалізація тестових даних
const initData = () => {
  // тестовий користувач
  users.push({
    id: generateId(),
    username: 'admin',
    password: 'password123',
    email: 'admin@blog.com'
  });

  // тестові статті
  articles.push({
    id: generateId(),
    title: 'Початок роботи з Node.js',
    content: 'Node.js - це середовище виконання JavaScript, побудоване на двигуні V8 від Chrome. Воно дозволяє запускати JavaScript на серверній стороні. Це чудово для створення швидких та масштабованих мережевих додатків.',
    category: 'Технології',
    authorId: users[0].id,
    authorName: 'admin',
    createdAt: new Date('2024-01-15'),
    imageUrl: 'https://via.placeholder.com/800x400/667eea/ffffff?text=Node.js'
  });

  articles.push({
    id: generateId(),
    title: 'Топ 10 місць для подорожей 2024',
    content: 'Від прекрасних пляжів Балі до історичних вулиць Риму, 2024 рік пропонує неймовірні можливості для подорожей. Ось наші топ-10 напрямків, які ви повинні відвідати цього року.',
    category: 'Подорожі',
    authorId: users[0].id,
    authorName: 'admin',
    createdAt: new Date('2024-02-10'),
    imageUrl: 'https://via.placeholder.com/800x400/764ba2/ffffff?text=Подорожі'
  });

  articles.push({
    id: generateId(),
    title: 'Смачні рецепти пасти',
    content: 'Дізнайтеся, як приготувати автентичну італійську пасту з нуля. Ці рецепти легкі у виконанні та ідеально підходять для сімейних обідів. Смачного!',
    category: 'Кулінарія',
    authorId: users[0].id,
    authorName: 'admin',
    createdAt: new Date('2024-03-01'),
    imageUrl: 'https://via.placeholder.com/800x400/e74c3c/ffffff?text=Кулінарія'
  });

  articles.push({
    id: generateId(),
    title: 'Вступ до React',
    content: 'React - це бібліотека JavaScript для створення інтерфейсів користувача. Вона дозволяє розробникам створювати великі веб-додатки, які можуть змінювати дані без перезавантаження сторінки.',
    category: 'Програмування',
    authorId: users[0].id,
    authorName: 'admin',
    createdAt: new Date('2024-03-15'),
    imageUrl: 'https://via.placeholder.com/800x400/3498db/ffffff?text=React'
  });

  articles.push({
    id: generateId(),
    title: 'Поради для здорового способу життя',
    content: 'Здоровий спосіб життя є важливим для щастя та благополуччя. Ось кілька порад, які допоможуть вам підтримувати збалансоване та здорове життя.',
    category: 'Спосіб життя',
    authorId: users[0].id,
    authorName: 'admin',
    createdAt: new Date('2024-03-20'),
    imageUrl: 'https://via.placeholder.com/800x400/27ae60/ffffff?text=Здоров\'я'
  });
};

initData();

// маршрути авторизації
app.post('/api/register', (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Всі поля обов\'язкові' });
  }

  if (users.find(u => u.username === username)) {
    return res.status(400).json({ error: 'Користувач з таким іменем вже існує' });
  }

  const newUser = {
    id: generateId(),
    username,
    email,
    password: password
  };

  users.push(newUser);
  
  const sessionId = generateId();
  activeSessions.set(sessionId, newUser.id);
  
  res.json({ 
    success: true, 
    sessionId: sessionId,
    user: { id: newUser.id, username: newUser.username, email: newUser.email } 
  });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username && u.password === password);

  if (!user) {
    return res.status(401).json({ error: 'Невірне ім\'я користувача або пароль' });
  }

  const sessionId = generateId();
  activeSessions.set(sessionId, user.id);
  
  res.json({ 
    success: true,
    sessionId: sessionId,
    user: { id: user.id, username: user.username, email: user.email } 
  });
});

app.post('/api/logout', (req, res) => {
  const sessionId = req.headers['x-session-id'];
  if (sessionId) {
    activeSessions.delete(sessionId);
  }
  res.json({ success: true });
});

app.get('/api/check-auth', (req, res) => {
  const sessionId = req.headers['x-session-id'];
  
  if (sessionId && activeSessions.has(sessionId)) {
    const userId = activeSessions.get(sessionId);
    const user = users.find(u => u.id === userId);
    if (user) {
      return res.json({ 
        authenticated: true, 
        user: { id: user.id, username: user.username, email: user.email } 
      });
    }
  }
  
  res.json({ authenticated: false });
});

// маршрути для статей
app.get('/api/articles', (req, res) => {
  const { category, search } = req.query;
  let filtered = [...articles];

  if (category && category !== 'all') {
    filtered = filtered.filter(a => a.category === category);
  }

  if (search && search.trim()) {
    const searchLower = search.toLowerCase();
    filtered = filtered.filter(a => 
      a.title.toLowerCase().includes(searchLower) ||
      a.content.toLowerCase().includes(searchLower)
    );
  }

  res.json(filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

app.get('/api/articles/:id', (req, res) => {
  const article = articles.find(a => a.id === req.params.id);
  if (!article) return res.status(404).json({ error: 'Статтю не знайдено' });
  res.json(article);
});

app.post('/api/articles', authenticate, (req, res) => {
  const { title, content, category, imageUrl } = req.body;
  
  if (!title || !content || !category) {
    return res.status(400).json({ error: 'Будь ласка, заповніть всі обов\'язкові поля' });
  }

  const newArticle = {
    id: generateId(),
    title,
    content,
    category,
    authorId: req.user.id,
    authorName: req.user.username,
    createdAt: new Date(),
    imageUrl: imageUrl || 'https://via.placeholder.com/800x400/667eea/ffffff?text=Нова+стаття'
  };

  articles.push(newArticle);
  res.status(201).json(newArticle);
});

// оновлення статті
app.put('/api/articles/:id', authenticate, (req, res) => {
  const articleIndex = articles.findIndex(a => a.id === req.params.id);
  
  if (articleIndex === -1) {
    return res.status(404).json({ error: 'Статтю не знайдено' });
  }

  if (articles[articleIndex].authorId !== req.user.id) {
    return res.status(403).json({ error: 'Немає прав для редагування цієї статті' });
  }

  const { title, content, category, imageUrl } = req.body;
  articles[articleIndex] = {
    ...articles[articleIndex],
    title: title || articles[articleIndex].title,
    content: content || articles[articleIndex].content,
    category: category || articles[articleIndex].category,
    imageUrl: imageUrl || articles[articleIndex].imageUrl
  };

  res.json(articles[articleIndex]);
});

// видалення статті
app.delete('/api/articles/:id', authenticate, (req, res) => {
  const articleIndex = articles.findIndex(a => a.id === req.params.id);
  
  if (articleIndex === -1) {
    return res.status(404).json({ error: 'Статтю не знайдено' });
  }

  if (articles[articleIndex].authorId !== req.user.id) {
    return res.status(403).json({ error: 'Немає прав для видалення цієї статті' });
  }

  articles.splice(articleIndex, 1);
  res.json({ message: 'Статтю успішно видалено' });
});

// маршрути для коментарів
app.get('/api/articles/:articleId/comments', (req, res) => {
  const articleComments = comments.filter(c => c.articleId === req.params.articleId);
  res.json(articleComments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

app.post('/api/articles/:articleId/comments', authenticate, (req, res) => {
  const { content } = req.body;
  
  if (!content || !content.trim()) {
    return res.status(400).json({ error: 'Текст коментаря обов\'язковий' });
  }

  const newComment = {
    id: generateId(),
    articleId: req.params.articleId,
    content: content.trim(),
    authorId: req.user.id,
    authorName: req.user.username,
    createdAt: new Date()
  };

  comments.push(newComment);
  res.status(201).json(newComment);
});

app.delete('/api/comments/:id', authenticate, (req, res) => {
  const commentIndex = comments.findIndex(c => c.id === req.params.id);
  
  if (commentIndex === -1) {
    return res.status(404).json({ error: 'Коментар не знайдено' });
  }

  if (comments[commentIndex].authorId !== req.user.id) {
    return res.status(403).json({ error: 'Немає прав для видалення цього коментаря' });
  }

  comments.splice(commentIndex, 1);
  res.json({ message: 'Коментар успішно видалено' });
});

app.get('/api/categories', (req, res) => {
  res.json(categories);
});

// запуск сервера
app.listen(PORT, () => {
  console.log(`✅ Сервер запущено на http://localhost:${PORT}`);
  console.log(`📝 Тестові дані: admin / password123`);
  console.log(`📊 Всього статей: ${articles.length}`);
  console.log(`👥 Всього користувачів: ${users.length}`);
  console.log(`\n✨ Готово! Відкрийте index.html у браузері`);
});