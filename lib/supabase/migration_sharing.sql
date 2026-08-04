-- =============================================
-- FilahaDzair — Migration: Partage coopérative
-- À exécuter dans Supabase SQL Editor
-- =============================================

-- Table des liens de partage
CREATE TABLE IF NOT EXISTS shared_links (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  token       TEXT NOT NULL UNIQUE,           -- slug URL-safe (ex: abc123xyz)
  label       TEXT NOT NULL DEFAULT 'Mon exploitation', -- nom affiché
  description TEXT,                           -- note optionnelle pour le destinataire

  -- Sections à exposer (granularité fine)
  share_parcelles  BOOLEAN DEFAULT TRUE,
  share_ruchers    BOOLEAN DEFAULT TRUE,
  share_elevage    BOOLEAN DEFAULT TRUE,
  share_stats      BOOLEAN DEFAULT TRUE,

  -- Contrôles d'accès
  expires_at  TIMESTAMPTZ,                    -- NULL = jamais
  is_active   BOOLEAN DEFAULT TRUE,
  password    TEXT,                           -- NULL = pas de mot de passe (bcrypt hash)
  max_views   INTEGER,                        -- NULL = illimité
  view_count  INTEGER DEFAULT 0,

  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS shared_links_user_idx  ON shared_links(user_id);
CREATE INDEX IF NOT EXISTS shared_links_token_idx ON shared_links(token);

-- RLS
ALTER TABLE shared_links ENABLE ROW LEVEL SECURITY;

-- Propriétaire : CRUD complet
CREATE POLICY "Owner can manage own shared links"
  ON shared_links FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Public (non authentifié) : lecture seule via token
-- Note: accès contrôlé par la fonction RPC get_shared_data()
CREATE POLICY "Public can read active links by token"
  ON shared_links FOR SELECT
  USING (
    is_active = TRUE
    AND (expires_at IS NULL OR expires_at > NOW())
  );

-- Trigger updated_at
CREATE TRIGGER update_shared_links_updated_at
  BEFORE UPDATE ON shared_links
  FOR EACH ROW EXECUTE PROCEDURE update_updated_at();

-- =============================================
-- Fonction RPC : récupère les données partagées
-- Incrémente le compteur de vues automatiquement
-- =============================================
CREATE OR REPLACE FUNCTION get_shared_data(p_token TEXT)
RETURNS JSON AS $$
DECLARE
  v_link    shared_links%ROWTYPE;
  v_result  JSON;
BEGIN
  -- Récupérer le lien
  SELECT * INTO v_link
  FROM shared_links
  WHERE token = p_token
    AND is_active = TRUE
    AND (expires_at IS NULL OR expires_at > NOW())
    AND (max_views IS NULL OR view_count < max_views);

  IF NOT FOUND THEN
    RETURN json_build_object('error', 'Lien invalide ou expiré');
  END IF;

  -- Incrémenter le compteur de vues
  UPDATE shared_links SET view_count = view_count + 1 WHERE id = v_link.id;

  -- Construire la réponse
  SELECT json_build_object(
    'link', json_build_object(
      'id',          v_link.id,
      'label',       v_link.label,
      'description', v_link.description,
      'share_parcelles', v_link.share_parcelles,
      'share_ruchers',   v_link.share_ruchers,
      'share_elevage',   v_link.share_elevage,
      'share_stats',     v_link.share_stats,
      'expires_at',  v_link.expires_at,
      'view_count',  v_link.view_count + 1
    ),
    'owner', (
      SELECT json_build_object(
        'full_name', full_name,
        'role',      role,
        'wilaya',    wilaya,
        'commune',   commune
      )
      FROM profiles WHERE id = v_link.user_id
    ),
    'parcelles', CASE WHEN v_link.share_parcelles THEN (
      SELECT json_agg(row_to_json(p))
      FROM (
        SELECT id, nom, proprietaire, type, culture_principale,
               superficie, wilaya, commune, notes, created_at
        FROM parcelles WHERE user_id = v_link.user_id
        ORDER BY created_at DESC
      ) p
    ) ELSE '[]'::JSON END,
    'ruchers', CASE WHEN v_link.share_ruchers THEN (
      SELECT json_agg(row_to_json(r))
      FROM (
        SELECT id, nom, proprietaire, nombre_ruches, type_miel,
               type_ruche, transhumance, wilaya, commune, notes, created_at,
               ST_Y(location::geometry) AS latitude,
               ST_X(location::geometry) AS longitude
        FROM ruchers WHERE user_id = v_link.user_id
        ORDER BY created_at DESC
      ) r
    ) ELSE '[]'::JSON END,
    'elevage', CASE WHEN v_link.share_elevage THEN (
      SELECT json_agg(row_to_json(e))
      FROM (
        SELECT id, nom, proprietaire, type, race, nombre_tetes,
               superficie_paturage, wilaya, commune, notes, created_at,
               ST_Y(location::geometry) AS latitude,
               ST_X(location::geometry) AS longitude
        FROM elevage WHERE user_id = v_link.user_id
        ORDER BY created_at DESC
      ) e
    ) ELSE '[]'::JSON END
  ) INTO v_result;

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Accorder l'exécution à tous (y compris anon)
GRANT EXECUTE ON FUNCTION get_shared_data(TEXT) TO anon, authenticated;
