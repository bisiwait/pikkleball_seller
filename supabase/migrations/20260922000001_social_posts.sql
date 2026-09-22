-- Log automated SNS posts to avoid duplicate shares of the same product.
CREATE TABLE IF NOT EXISTS social_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gear_slug text NOT NULL,
  market text NOT NULL CHECK (market IN ('jp', 'intl')),
  platform text NOT NULL CHECK (platform IN ('x', 'rss')),
  post_text text NOT NULL,
  post_url text NOT NULL,
  external_post_id text,
  posted_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (gear_slug, market, platform)
);

CREATE INDEX IF NOT EXISTS social_posts_posted_at_idx ON social_posts (posted_at DESC);

ALTER TABLE social_posts ENABLE ROW LEVEL SECURITY;
