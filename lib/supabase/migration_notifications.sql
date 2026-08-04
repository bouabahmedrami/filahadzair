-- =============================================
-- FilahaDzair — Migration: Notifications
-- À exécuter dans Supabase SQL Editor
-- =============================================

CREATE TABLE IF NOT EXISTS notifications (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  type       TEXT NOT NULL CHECK (type IN (
    'info', 'success', 'warning', 'alert',
    'saison', 'sync', 'partage', 'system'
  )),
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  icon       TEXT,              -- emoji or icon key
  link       TEXT,              -- optional internal link
  is_read    BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS notifications_user_idx     ON notifications(user_id);
CREATE INDEX IF NOT EXISTS notifications_read_idx     ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS notifications_created_idx  ON notifications(created_at DESC);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own notifications"
  ON notifications FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ─── Function: mark all as read ──────────────────────────────────────────────
CREATE OR REPLACE FUNCTION mark_all_notifications_read(p_user_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE notifications SET is_read = TRUE
  WHERE user_id = p_user_id AND is_read = FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION mark_all_notifications_read(UUID) TO authenticated;

-- ─── Function: seed seasonal notifications for a user ────────────────────────
-- Called after registration or manually to populate initial notifications
CREATE OR REPLACE FUNCTION seed_notifications(p_user_id UUID, p_wilaya TEXT DEFAULT NULL)
RETURNS VOID AS $$
DECLARE
  v_month INT := EXTRACT(MONTH FROM NOW());
BEGIN
  -- Welcome notification
  INSERT INTO notifications (user_id, type, title, body, icon)
  VALUES (p_user_id, 'success', 'Bienvenue sur FilahaDzair !',
    'Votre compte est prêt. Commencez par ajouter vos parcelles sur la carte interactive.',
    '🌾');

  -- Seasonal reminders based on current month
  IF v_month BETWEEN 10 AND 12 THEN
    INSERT INTO notifications (user_id, type, title, body, icon, link)
    VALUES (p_user_id, 'saison', 'Saison des semis approche',
      'Octobre-Novembre : période idéale pour les semis de céréales (blé, orge) en Algérie.',
      '🌱', '/dashboard/parcelles');
  END IF;

  IF v_month BETWEEN 3 AND 5 THEN
    INSERT INTO notifications (user_id, type, title, body, icon)
    VALUES (p_user_id, 'saison', 'Période de floraison',
      'Printemps : surveillez vos vergers et ruchers. Activité apicole maximale en avril-mai.',
      '🌸');
  END IF;

  IF v_month BETWEEN 6 AND 8 THEN
    INSERT INTO notifications (user_id, type, title, body, icon, link)
    VALUES (p_user_id, 'saison', 'Saison des récoltes',
      'Juin-Août : récolte des céréales. Pensez à mettre à jour vos superficies et rendements.',
      '🌾', '/dashboard/parcelles');
  END IF;

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION seed_notifications(UUID, TEXT) TO authenticated;

-- ─── Realtime: enable for notifications ──────────────────────────────────────
-- Run this in Supabase Dashboard > Database > Replication
-- ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
-- (Can't be done in SQL editor, do it in the Replication UI)
