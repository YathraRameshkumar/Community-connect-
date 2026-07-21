const express = require('express');
const cors = require('cors');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

// Initialize SQLite SQL Database
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Failed to connect to SQLite Database:', err.message);
  } else {
    console.log('Connected to SQLite Database: database.sqlite');
    initDatabase();
  }
});

// SQL Schema Creation & Default Data Seeding
function initDatabase() {
  db.serialize(() => {
    // 1. Create Posts SQL Table
    db.run(`
      CREATE TABLE IF NOT EXISTS posts (
        id TEXT PRIMARY KEY,
        author TEXT NOT NULL,
        handle TEXT,
        tag TEXT NOT NULL,
        date TEXT NOT NULL,
        content TEXT NOT NULL,
        upvotes INTEGER DEFAULT 1,
        upvoted INTEGER DEFAULT 0,
        urgent INTEGER DEFAULT 0,
        status TEXT DEFAULT 'approved',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 2. Create Replies SQL Table
    db.run(`
      CREATE TABLE IF NOT EXISTS replies (
        id TEXT PRIMARY KEY,
        post_id TEXT NOT NULL,
        author TEXT NOT NULL,
        is_volunteer INTEGER DEFAULT 0,
        date TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(post_id) REFERENCES posts(id) ON DELETE CASCADE
      )
    `);

    // Check if initial seed data is needed
    db.get('SELECT COUNT(*) AS count FROM posts', (err, row) => {
      if (!err && row && row.count === 0) {
        console.log('Seeding initial community posts into SQL database...');
        
        const seedPosts = [
          {
            id: 'post-1',
            author: 'mshikagal',
            handle: 'shgshc&shfucsc',
            tag: 'Stress',
            date: 'Jul 21, 2026',
            content: 'Feeling completely overwhelmed with upcoming final exams and personal responsibilities. How do you guys manage acute stress when everything feels urgent?',
            upvotes: 12,
            upvoted: 0,
            urgent: 0,
            status: 'approved'
          },
          {
            id: 'post-2',
            author: 'SilentReflections',
            handle: 'user_8921',
            tag: 'Anxiety',
            date: 'Jul 20, 2026',
            content: 'Social anxiety makes it so tough to speak up during team presentations. My heart starts pounding fast and I feel like everyone is judging me.',
            upvotes: 8,
            upvoted: 0,
            urgent: 0,
            status: 'approved'
          }
        ];

        const stmtPost = db.prepare(`
          INSERT INTO posts (id, author, handle, tag, date, content, upvotes, upvoted, urgent, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        seedPosts.forEach(p => {
          stmtPost.run(p.id, p.author, p.handle, p.tag, p.date, p.content, p.upvotes, p.upvoted, p.urgent, p.status);
        });
        stmtPost.finalize();

        // Seed Replies
        const stmtReply = db.prepare(`
          INSERT INTO replies (id, post_id, author, is_volunteer, date, content)
          VALUES (?, ?, ?, ?, ?, ?)
        `);

        stmtReply.run('rep-1', 'post-1', 'Volunteer Counselor', 1, 'Jul 21, 2026', 'Take a deep breath! Try breaking your tasks into micro-steps.');
        stmtReply.run('rep-2', 'post-1', 'HopefulPeer', 0, 'Jul 21, 2026', 'Going for a 10 minute walk without my phone helps clear my mind.');
        stmtReply.run('rep-3', 'post-2', 'MindfulBuddy', 1, 'Jul 20, 2026', 'Try grounding yourself with the 5-4-3-2-1 technique before speaking!');
        stmtReply.finalize();
      }
    });
  });
}

// REST API Endpoints

// 1. GET ALL POSTS WITH REPLIES FROM SQL DATABASE
app.get('/api/posts', (req, res) => {
  const queryPosts = 'SELECT * FROM posts ORDER BY created_at DESC';
  const queryReplies = 'SELECT * FROM replies ORDER BY created_at ASC';

  db.all(queryPosts, [], (err, postsRows) => {
    if (err) return res.status(500).json({ error: err.message });

    db.all(queryReplies, [], (err, repliesRows) => {
      if (err) return res.status(500).json({ error: err.message });

      const postsMap = postsRows.map(p => {
        const postReplies = repliesRows
          .filter(r => r.post_id === p.id)
          .map(r => ({
            id: r.id,
            author: r.author,
            isVolunteer: Boolean(r.is_volunteer),
            date: r.date,
            content: r.content
          }));

        return {
          id: p.id,
          author: p.author,
          handle: p.handle,
          tag: p.tag,
          date: p.date,
          content: p.content,
          upvotes: p.upvotes,
          upvoted: Boolean(p.upvoted),
          urgent: Boolean(p.urgent),
          status: p.status,
          replies: postReplies
        };
      });

      res.json(postsMap);
    });
  });
});

// 2. CREATE NEW POST (SHARE YOUR STORY) IN SQL DATABASE
app.post('/api/posts', (req, res) => {
  const { id, author, handle, tag, date, content, status } = req.body;

  if (!content || !tag) {
    return res.status(400).json({ error: 'Content and category tag are required.' });
  }

  const postId = id || 'post-' + Date.now();
  const postAuthor = author || 'AnonCommunityMember';
  const postHandle = handle || 'anon_' + Math.floor(Math.random() * 9000 + 1000);
  const postDate = date || 'Just now';
  const postStatus = status || 'approved';

  const sql = `
    INSERT INTO posts (id, author, handle, tag, date, content, upvotes, upvoted, urgent, status)
    VALUES (?, ?, ?, ?, ?, ?, 1, 1, 0, ?)
  `;

  db.run(sql, [postId, postAuthor, postHandle, tag, postDate, content, postStatus], function (err) {
    if (err) return res.status(500).json({ error: err.message });

    res.status(201).json({
      message: 'Story successfully saved to SQL Database!',
      post: {
        id: postId,
        author: postAuthor,
        handle: postHandle,
        tag,
        date: postDate,
        content,
        upvotes: 1,
        upvoted: true,
        urgent: false,
        status: postStatus,
        replies: []
      }
    });
  });
});

// 3. ADD REPLY TO POST IN SQL DATABASE
app.post('/api/posts/:id/reply', (req, res) => {
  const postId = req.params.id;
  const { author, isVolunteer, content, date } = req.body;

  if (!content) return res.status(400).json({ error: 'Reply message cannot be empty.' });

  const replyId = 'rep-' + Date.now();
  const replyAuthor = author || (isVolunteer ? 'Verified Volunteer Counselor' : 'EmpatheticPeer');
  const isVol = isVolunteer ? 1 : 0;
  const replyDate = date || 'Just now';

  const sql = `
    INSERT INTO replies (id, post_id, author, is_volunteer, date, content)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  db.run(sql, [replyId, postId, replyAuthor, isVol, replyDate, content], function (err) {
    if (err) return res.status(500).json({ error: err.message });

    res.status(201).json({
      message: 'Reply saved to SQL database!',
      reply: {
        id: replyId,
        author: replyAuthor,
        isVolunteer: Boolean(isVol),
        date: replyDate,
        content
      }
    });
  });
});

// 4. UPVOTE POST IN SQL DATABASE
app.post('/api/posts/:id/upvote', (req, res) => {
  const postId = req.params.id;
  const { delta } = req.body;
  const change = delta || 1;

  db.run('UPDATE posts SET upvotes = upvotes + ? WHERE id = ?', [change, postId], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Upvote updated in SQL database.' });
  });
});

// 5. FLAG POST URGENT IN SQL DATABASE
app.post('/api/posts/:id/urgent', (req, res) => {
  const postId = req.params.id;

  db.run('UPDATE posts SET urgent = 1 WHERE id = ?', [postId], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Post flagged urgent in SQL database.' });
  });
});

// 6. APPROVE / DISMISS POST IN SQL (ADMIN)
app.put('/api/posts/:id/approve', (req, res) => {
  db.run('UPDATE posts SET status = "approved" WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Post approved in SQL database.' });
  });
});

app.delete('/api/posts/:id', (req, res) => {
  db.run('DELETE FROM posts WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Post deleted from SQL database.' });
  });
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`===================================================`);
  console.log(`COMMUNITY CONNECT SQL SERVER RUNNING ON PORT ${PORT}`);
  console.log(`Access website & SQL API at: http://localhost:${PORT}`);
  console.log(`===================================================`);
});
