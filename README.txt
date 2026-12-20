VanLeO.Chess 2.0 — нужен сервер Node.js (Netlify/GitHub Pages больше не подходят).

Запуск у себя: npm install && npm start, затем http://localhost:3000
Хостинг: Render / Railway / Fly.io — Web Service из этой папки (Build: npm install, Start: npm start).
Аккаунты хранятся в data.json. На бесплатных тарифах диск часто стирается при перезапуске —
подключите постоянный диск и задайте переменную DATA_DIR (путь к нему), иначе аккаунты пропадут.

Восстановление пароля: при регистрации (и при первом входе старых аккаунтов) показывается код восстановления.
Он нужен на вкладке "Forgot password". Новый код можно получить в своём профиле.
После 5 неудачных попыток входа или сброса ник блокируется на 10 минут.
Рейтинг — Эло (старт 1200).

--- 2.1 ---
Новое: ничьи (пат, троекратное повторение, недостаточный материал, правило 50 ходов, флаг при невозможности мата),
значки на королях (серое "=", красный король при мате, флаг при сдаче/времени), несколько премувов с проверкой по фигурам,
перетаскивание фигур и плавное перемещение, стрелки как на chess.com (конь буквой Г) и подсветка клеток (полупрозрачные),
звуки (синтезируются в браузере), листание ходов (кнопки и стрелки ←/→), материал и перевес,
турниры (круговая система: 1 / 0.5 / 0, рейтинг не меняется), боты 5 уровней и анализ партий (bot.js, Web Worker).
Файлы bot.js и engine.js должны лежать рядом с index.html.

--- 2.2 ---
Анализ: 10 оценок ходов (!!, !, звезда, палец вверх, галочка, книга, ?!, ?, X, ??), значок в правом верхнем углу клетки,
подсветка клеток "откуда/куда" цветом оценки, дебютная книга (~65 линий).
Звуки: новый "деревянный" тембр, разные для хода, взятия, шаха, мата, рокировки.
Прокрутка: исправлена (колесо мыши и палец). Движок: в записи ходов добавлено уточнение (Nbd7, Rae1).

--- 2.2.1 ---
Brilliant (!!) теперь засчитывается, когда игрок оставляет под боем любую свою фигуру (не только походившую), а ход при этом лучший;
поиск бота/анализа продлевается при шахе в конце перебора, поэтому мат в конце жертвы виден.

--- 2.3 ---
Подсветка клетки правой кнопкой теперь под фигурой; премув взятия на проходе и взятия пешкой по диагонали;
подтверждение сдачи прямо в панели (без окна браузера); на телефоне прокрутка одним пальцем (фигуру берёт только долгое удержание).

Coaches: coach-rarenta.png and coach-taszarenski.png are shown in the game analysis; pick a coach with the two buttons above the speech bubble.

--- 2.4 (built on v4) ---
Five coaches (Taszareński, Rarenta, Malinka, Angry Coach from Praga, Ostapov) with their own lines; pick once, saved on the account.
Analysis fits the screen: board, coach and comment visible together; step buttons directly under the board.
Premove promotion: the piece is chosen when the premove is queued.
Tournaments: no automatic rounds; challenge opponents from the tournament table (unrated, points go to the table, 2 games per pair).
Server "resync" fixes the case when a game exists on the server but the page shows the lobby.
Bot/analysis engine rewritten (transposition table, move ordering, null move, limited check extensions): ~20x faster at equal depth.
Files: coach-*.png must be uploaded with the other files.

--- 2.4.1 ---
Computer: analysis layout rebuilt (large board, coach + accuracy + graph + notation all visible in the side panel, no page scroll). Phone layout unchanged.

Analysis on a computer: first a review page (result, accuracy, graph, notation) with "Start analysis"; then the big board with the coach. In analysis you can play a different move on the board: the coach compares it with the game move. It is one-off and is not saved.

--- 2.5.1-xmas ---
Decor only: Santa hat on the logo pawn and on computer-player avatars; a different festive look for each coach (Nordic knit scarf, velvet bow tie, decorated raspberry basket, fairy lights, pine garland); a snow drift + garland at the very top, falling snow behind the page,
fir sprigs in the lobby corners on wide screens, a quiet footer greeting and a "Snow: on/off" switch. All inline in index.html; no game logic changed.
