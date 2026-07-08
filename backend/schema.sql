CREATE DATABASE IF NOT EXISTS trust_score_db;
USE trust_score_db;

CREATE TABLE IF NOT EXISTS users (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  created_at DATETIME DEFAULT NOW(),
  status VARCHAR(20) DEFAULT 'active',
  trust_score FLOAT DEFAULT 0.5,
  suspicion_score FLOAT DEFAULT 0.0
);

CREATE TABLE IF NOT EXISTS user_auth (
  auth_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(10) DEFAULT 'user',
  created_at DATETIME DEFAULT NOW(),
  FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS topics (
  topic_id INT AUTO_INCREMENT PRIMARY KEY,
  topic_name VARCHAR(100) NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS posts (
  post_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  topic_id INT,
  content_hash VARCHAR(64),
  created_at DATETIME DEFAULT NOW(),
  visibility_score FLOAT DEFAULT 0.5,
  FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON DELETE CASCADE,
  FOREIGN KEY (topic_id) REFERENCES topics(topic_id)
    ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS interactions (
  interaction_id INT AUTO_INCREMENT PRIMARY KEY,
  actor_user_id INT,
  target_post_id INT,
  interaction_type ENUM('upvote','downvote','report','view'),
  interaction_weight FLOAT DEFAULT 0,
  timestamp DATETIME DEFAULT NOW(),
  FOREIGN KEY (actor_user_id) REFERENCES users(user_id)
    ON DELETE CASCADE,
  FOREIGN KEY (target_post_id) REFERENCES posts(post_id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS post_vote_summary (
  post_id INT PRIMARY KEY,
  upvotes INT DEFAULT 0,
  downvotes INT DEFAULT 0,
  reports INT DEFAULT 0,
  trust_weighted_score FLOAT DEFAULT 0.0,
  FOREIGN KEY (post_id) REFERENCES posts(post_id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_behavior (
  user_id INT PRIMARY KEY,
  posts_per_day FLOAT DEFAULT 0,
  avg_post_interval FLOAT DEFAULT 0,
  burst_activity_score FLOAT DEFAULT 0,
  interaction_entropy FLOAT DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS trust_history (
  history_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  old_score FLOAT,
  new_score FLOAT,
  updated_at DATETIME DEFAULT NOW(),
  FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS trust_graph (
  source_user INT,
  target_user INT,
  interaction_count INT DEFAULT 0,
  trust_weight FLOAT DEFAULT 0,
  last_interaction DATETIME,
  PRIMARY KEY (source_user, target_user),
  FOREIGN KEY (source_user) REFERENCES users(user_id)
    ON DELETE CASCADE,
  FOREIGN KEY (target_user) REFERENCES users(user_id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS suspicious_users (
  user_id INT PRIMARY KEY,
  reason VARCHAR(255),
  severity INT DEFAULT 1,
  detection_time DATETIME DEFAULT NOW(),
  FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS suspicious_clusters (
  cluster_id INT AUTO_INCREMENT PRIMARY KEY,
  cluster_type VARCHAR(45),
  detected_at DATETIME DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cluster_members (
  cluster_id INT,
  user_id INT,
  suspicion_score INT DEFAULT 0,
  PRIMARY KEY (cluster_id, user_id),
  FOREIGN KEY (cluster_id)
    REFERENCES suspicious_clusters(cluster_id)
    ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS activity_log (
  activity_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  action_type ENUM(
    'login','post_create','upvote',
    'downvote','report','view'
  ),
  target_id INT,
  timestamp DATETIME DEFAULT NOW(),
  FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON DELETE CASCADE
);

CREATE INDEX idx_posts_user ON posts(user_id);
CREATE INDEX idx_posts_topic ON posts(topic_id);
CREATE INDEX idx_posts_created ON posts(created_at);
CREATE INDEX idx_interactions_actor ON interactions(actor_user_id);
CREATE INDEX idx_interactions_post ON interactions(target_post_id);
CREATE INDEX idx_interactions_time ON interactions(timestamp);
CREATE INDEX idx_trust_history_user ON trust_history(user_id);
CREATE INDEX idx_activity_log_user ON activity_log(user_id);
CREATE INDEX idx_activity_log_time ON activity_log(timestamp);

DELIMITER $$

CREATE PROCEDURE sp_update_user_status(IN p_user_id INT, IN p_status VARCHAR(20))
BEGIN
  UPDATE users SET status = p_status WHERE user_id = p_user_id;
END$$

CREATE PROCEDURE sp_override_scores(IN p_user_id INT, IN p_trust FLOAT, IN p_suspicion FLOAT)
BEGIN
  UPDATE users
  SET trust_score = ROUND(p_trust, 4),
      suspicion_score = ROUND(p_suspicion, 4)
  WHERE user_id = p_user_id;
END$$

CREATE PROCEDURE sp_clear_suspicious_user(IN p_user_id INT)
BEGIN
  DELETE FROM suspicious_users WHERE user_id = p_user_id;
END$$

CREATE TRIGGER after_user_insert
AFTER INSERT ON users
FOR EACH ROW
BEGIN
  INSERT INTO user_behavior (
    user_id,
    posts_per_day,
    avg_post_interval,
    burst_activity_score,
    interaction_entropy
  ) VALUES (NEW.user_id, 0, 0, 0, 0);
END$$

CREATE TRIGGER after_post_insert
AFTER INSERT ON posts
FOR EACH ROW
BEGIN
  INSERT INTO post_vote_summary (
    post_id, upvotes, downvotes,
    reports, trust_weighted_score
  ) VALUES (NEW.post_id, 0, 0, 0, 0.0);
END$$

CREATE TRIGGER after_interaction_insert
AFTER INSERT ON interactions
FOR EACH ROW
BEGIN
  IF NEW.interaction_type = 'upvote' THEN
    UPDATE post_vote_summary
    SET upvotes = upvotes + 1,
        trust_weighted_score = trust_weighted_score + NEW.interaction_weight
    WHERE post_id = NEW.target_post_id;
  ELSEIF NEW.interaction_type = 'downvote' THEN
    UPDATE post_vote_summary
    SET downvotes = downvotes + 1,
        trust_weighted_score = trust_weighted_score + NEW.interaction_weight
    WHERE post_id = NEW.target_post_id;
  ELSEIF NEW.interaction_type = 'report' THEN
    UPDATE post_vote_summary
    SET reports = reports + 1,
        trust_weighted_score = trust_weighted_score + NEW.interaction_weight
    WHERE post_id = NEW.target_post_id;
  END IF;
END$$

CREATE TRIGGER after_vote_summary_update
AFTER UPDATE ON post_vote_summary
FOR EACH ROW
BEGIN
  DECLARE author_trust FLOAT;
  DECLARE hours_since FLOAT;
  DECLARE recency FLOAT;
  DECLARE new_visibility FLOAT;

  SELECT u.trust_score INTO author_trust
  FROM posts p
  JOIN users u ON p.user_id = u.user_id
  WHERE p.post_id = NEW.post_id;

  SELECT TIMESTAMPDIFF(HOUR, p.created_at, NOW())
  INTO hours_since
  FROM posts p
  WHERE p.post_id = NEW.post_id;

  SET recency = 1.0 / (1.0 + hours_since);
  SET new_visibility = NEW.trust_weighted_score * author_trust * recency;

  IF new_visibility < 0 THEN SET new_visibility = 0; END IF;
  IF new_visibility > 1 THEN SET new_visibility = 1; END IF;

  UPDATE posts
  SET visibility_score = ROUND(new_visibility, 4)
  WHERE post_id = NEW.post_id;
END$$

CREATE TRIGGER after_trust_score_update
AFTER UPDATE ON users
FOR EACH ROW
BEGIN
  IF OLD.trust_score <> NEW.trust_score THEN
    INSERT INTO trust_history (
      user_id, old_score, new_score, updated_at
    ) VALUES (
      NEW.user_id,
      ROUND(OLD.trust_score, 4),
      ROUND(NEW.trust_score, 4),
      NOW()
    );
  END IF;
END$$

CREATE TRIGGER after_suspicion_update
AFTER UPDATE ON users
FOR EACH ROW
BEGIN
  DECLARE sev INT;

  IF NEW.suspicion_score > 0.7
     AND OLD.suspicion_score <= 0.7 THEN
    IF NEW.suspicion_score > 0.9 THEN SET sev = 5;
    ELSEIF NEW.suspicion_score > 0.8 THEN SET sev = 4;
    ELSE SET sev = 3;
    END IF;

    INSERT INTO suspicious_users (
      user_id, reason, severity, detection_time
    ) VALUES (
      NEW.user_id,
      CONCAT('Auto-flagged: suspicion_score = ', ROUND(NEW.suspicion_score, 4)),
      sev,
      NOW()
    )
    ON DUPLICATE KEY UPDATE
      severity = sev,
      reason = CONCAT('Auto-flagged: suspicion_score = ', ROUND(NEW.suspicion_score, 4)),
      detection_time = NOW();
  END IF;
END$$

CREATE TRIGGER before_user_delete
BEFORE DELETE ON users
FOR EACH ROW
BEGIN
  INSERT INTO activity_log (
    user_id, action_type, target_id, timestamp
  ) VALUES (
    OLD.user_id, 'view', OLD.user_id, NOW()
  );
END$$

CREATE TRIGGER after_interaction_trust_graph
AFTER INSERT ON interactions
FOR EACH ROW
BEGIN
  DECLARE post_author INT;
  DECLARE actor_trust FLOAT;

  SELECT user_id INTO post_author
  FROM posts
  WHERE post_id = NEW.target_post_id;

  SELECT trust_score INTO actor_trust
  FROM users
  WHERE user_id = NEW.actor_user_id;

  IF post_author IS NOT NULL AND post_author <> NEW.actor_user_id THEN
    INSERT INTO trust_graph (
      source_user,
      target_user,
      interaction_count,
      trust_weight,
      last_interaction
    ) VALUES (
      NEW.actor_user_id,
      post_author,
      1,
      ROUND(LEAST(1, actor_trust / 50), 4),
      NOW()
    )
    ON DUPLICATE KEY UPDATE
      interaction_count = interaction_count + 1,
      trust_weight = ROUND(
        LEAST(
          1,
          (interaction_count + 1) * actor_trust * EXP(-0.01 * DATEDIFF(NOW(), last_interaction)) / 50
        ),
        4
      ),
      last_interaction = NOW();
  END IF;
END$$

DELIMITER ;
