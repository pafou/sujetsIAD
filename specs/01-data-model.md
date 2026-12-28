# Modèle de données (PostgreSQL)

```sql
CREATE TABLE themes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(120) NOT NULL,
  description VARCHAR(300),
  color       VARCHAR(9)   NOT NULL DEFAULT '#324B6B',
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE sujets (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  theme_id    UUID NOT NULL REFERENCES themes(id) ON DELETE CASCADE,
  title       VARCHAR(200) NOT NULL,
  description TEXT,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_sujets_theme ON sujets(theme_id);
CREATE INDEX idx_sujets_title ON sujets(title);
```

## Règles
- Suppression d'un thème supprime ses sujets (CASCADE).
- Validation côté API : name/title requis et longueurs max.
- Pas de soft-delete en v1.
